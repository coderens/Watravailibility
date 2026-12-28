"""Watravailibility pilot API. Times are integer Unix seconds, assigned by the server."""

import os
import time
import uuid
import secrets
import hashlib
import sqlite3
import json
import argparse
import asyncio
from pathlib import Path
from contextlib import contextmanager, asynccontextmanager
from typing import Literal
from fastapi import FastAPI, HTTPException, Header, Depends
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

ROOT = Path(__file__).resolve().parent.parent
DB = os.getenv("DATABASE_URL") or str(ROOT / "pilot.sqlite3")
ZONES = ("A", "B")
WINDOW = 900
LIFETIME = 21600


def now():
    return int(time.time())


def uid():
    return uuid.uuid4().hex


def fingerprint(s):
    return hashlib.sha256(s.encode()).hexdigest()


def new_code():
    return secrets.token_urlsafe(20)


@contextmanager
def transaction():
    postgres = DB.startswith(("postgresql://", "postgres://"))
    if postgres:
        import psycopg
        from psycopg.rows import dict_row

        conn = psycopg.connect(DB, row_factory=dict_row)
    else:
        conn = sqlite3.connect(DB, timeout=10, check_same_thread=False)
        conn.row_factory = sqlite3.Row
    try:
        # This small pilot serializes writes, including incident transitions.
        if postgres:
            conn.execute("SELECT pg_advisory_xact_lock(7023402)")
            conn.execute("SET LOCAL search_path TO watr_private")
        else:
            conn.execute("BEGIN IMMEDIATE")

        def q(sql, *params):
            c = conn.execute(sql.replace("?", "%s") if postgres else sql, params)
            return [dict(row) for row in c.fetchall()] if c.description else []

        yield q
        conn.commit()
    except BaseException:
        conn.rollback()
        raise
    finally:
        conn.close()


def init():
    with transaction() as q:
        if DB.startswith(("postgresql://", "postgres://")):
            q("CREATE SCHEMA IF NOT EXISTS watr_private")
        for spec in [
            "prompts(event TEXT PRIMARY KEY, zone TEXT, stamp BIGINT, local_day BIGINT, UNIQUE(zone,local_day))",
            "members(id TEXT PRIMARY KEY, digest TEXT UNIQUE, role TEXT, zone TEXT, active INTEGER, joined BIGINT, alerts BIGINT)",
            "readings(id TEXT PRIMARY KEY, member TEXT, zone TEXT, flow TEXT, stamp BIGINT, current_vote INTEGER, removed INTEGER)",
            "checks(id TEXT PRIMARY KEY, member TEXT, zone TEXT, flow TEXT, stamp BIGINT)",
            "events(id TEXT PRIMARY KEY, zone TEXT, started BIGINT, ended BIGINT, outcome TEXT, votes INTEGER)",
            "snapshots(id TEXT PRIMARY KEY, stamp BIGINT, zone TEXT, state TEXT, votes INTEGER)",
            "audit(id TEXT PRIMARY KEY, actor TEXT, action TEXT, subject TEXT, reason TEXT, stamp BIGINT)",
            "inbox(id TEXT PRIMARY KEY, member TEXT, event TEXT, zone TEXT, stamp BIGINT, votes INTEGER, UNIQUE(member,event))",
        ]:
            q("CREATE TABLE IF NOT EXISTS " + spec)
        q("CREATE INDEX IF NOT EXISTS reading_zone ON readings(zone,stamp)")
        q(
            "CREATE UNIQUE INDEX IF NOT EXISTS one_open ON events(zone) WHERE outcome='open'"
        )
        if os.getenv("ADMIN_CODE"):
            if len(os.environ["ADMIN_CODE"]) < 20:
                raise ValueError("Use a long, randomly generated ADMIN_CODE")
            q("DELETE FROM members WHERE role='admin' AND id='env_admin'")
            q(
                "INSERT INTO members VALUES(?,?,?, ?,1,?,0)",
                "env_admin",
                fingerprint(os.environ["ADMIN_CODE"]),
                "admin",
                "A",
                now(),
            )


def add(q, role, zone):
    code = new_code()
    key = uid()
    q(
        "INSERT INTO members VALUES(?,?,?,?,1,?,0)",
        key,
        fingerprint(code),
        role,
        zone,
        now(),
    )
    return dict(id=key, code=code, role=role, zone=zone)


def member(q, authorization):
    scheme, _, code = authorization.partition(" ")
    if scheme == "Bearer" and 16 <= len(code) <= 120:
        rows = q(
            "SELECT id,role,zone,alerts FROM members WHERE digest=? AND active=1",
            fingerprint(code),
        )
        if rows:
            return rows[0]
    raise HTTPException(401, "Invalid or disabled code")


def session(authorization: str = Header(default="")):
    with transaction() as q:
        yield q, member(q, authorization)


def admin(s=Depends(session)):
    if s[1]["role"] != "admin":
        raise HTTPException(403)
    return s


def audit(q, a, action, target, reason=""):
    q(
        "INSERT INTO audit VALUES(?,?,?,?,?,?)",
        uid(),
        a["id"],
        action,
        target,
        reason,
        now(),
    )


def summary(q, zone, t):
    rows = q(
        """SELECT r.flow, r.stamp FROM readings r JOIN members m ON r.member=m.id
        WHERE r.zone=? AND r.stamp>? AND r.current_vote=1 AND r.removed=0 AND m.active=1
        ORDER BY r.stamp DESC""",
        zone,
        t - WINDOW,
    )
    n = len(rows)
    kinds = {x["flow"] for x in rows}
    status = "few" if n < 3 else "mixed" if len(kinds) > 1 else rows[0]["flow"]
    return dict(
        zone=zone,
        state=status,
        count=n,
        updated=rows[0]["stamp"] if n >= 3 else None,
        expires=rows[-1]["stamp"] + WINDOW if rows else None,
    )


def advance(q, zone, t, fresh=False):
    s = summary(q, zone, t)
    opened = q("SELECT * FROM events WHERE zone=? AND outcome='open'", zone)
    e = opened[0] if opened else None
    if e and t >= e["started"] + LIFETIME:
        q(
            "UPDATE events SET ended=?,outcome='unresolved' WHERE id=?",
            e["started"] + LIFETIME,
            e["id"],
        )
        e = None
    if not e and s["state"] == "none":
        q("INSERT INTO events VALUES(?,?,?,NULL,'open',?)", uid(), zone, t, s["count"])
    if e and fresh and s["state"] == "normal":
        q(
            "UPDATE events SET ended=?,outcome='restored',votes=? WHERE id=?",
            t,
            s["count"],
            e["id"],
        )
        # Observers get a neutral five-minute prompt, at most once per local day.
        local = t + 8 * 3600
        if 7 * 3600 <= local % 86400 < 20 * 3600:
            q(
                "INSERT INTO prompts VALUES(?,?,?,?) ON CONFLICT(zone,local_day) DO NOTHING",
                e["id"],
                zone,
                t,
                local // 86400,
            )
        for user in q(
            "SELECT id FROM members WHERE zone=? AND active=1 AND role='reporter' AND alerts>0",
            zone,
        ):
            q(
                "INSERT INTO inbox VALUES(?,?,?,?,?,?) ON CONFLICT(member,event) DO NOTHING",
                uid(),
                user["id"],
                e["id"],
                zone,
                t,
                s["count"],
            )
    return s


def state(q, m, t):
    out = dict(user=m, time=t)
    if m["role"] == "observer":
        prompt = q(
            "SELECT stamp FROM prompts WHERE zone=? AND stamp>?", m["zone"], t - 300
        )
        if prompt and not q(
            "SELECT id FROM checks WHERE member=? AND stamp>=?",
            m["id"],
            prompt[0]["stamp"],
        ):
            out["promptUntil"] = prompt[0]["stamp"] + 300
        out["checks"] = q(
            "SELECT flow,stamp FROM checks WHERE member=? ORDER BY stamp DESC LIMIT 20",
            m["id"],
        )
        return out
    out["zones"] = {z: advance(q, z, t) for z in ZONES}
    out["events"] = q("SELECT * FROM events ORDER BY started DESC LIMIT 150")
    if m["role"] == "admin":
        out["prompts"] = q(
            "SELECT zone,stamp FROM prompts ORDER BY stamp DESC LIMIT 50"
        )
        out.update(
            members=q(
                "SELECT id,role,zone,active FROM members WHERE role<>'admin' ORDER BY joined DESC"
            ),
            reports=q(
                "SELECT id,zone,flow,stamp FROM readings WHERE removed=0 ORDER BY stamp DESC LIMIT 40"
            ),
            snapshots=q("SELECT * FROM snapshots ORDER BY stamp DESC LIMIT 48"),
            checks=q("SELECT zone,flow,stamp FROM checks ORDER BY stamp DESC LIMIT 48"),
            audit=q(
                "SELECT action,stamp,reason FROM audit ORDER BY stamp DESC LIMIT 20"
            ),
        )
    else:
        mine = q(
            "SELECT flow,stamp FROM readings WHERE member=? AND current_vote=1 AND removed=0 AND stamp>?",
            m["id"],
            t - WINDOW,
        )
        out["mine"] = mine[0] if mine else None
        out["inbox"] = q(
            "SELECT event AS id,zone,stamp,votes FROM inbox WHERE member=? ORDER BY stamp DESC LIMIT 50",
            m["id"],
        )
    return out


def tick():
    with transaction() as q:
        for z in ZONES:
            advance(q, z, now())


@asynccontextmanager
async def lifespan(app):
    init()

    async def worker():
        while True:
            await asyncio.sleep(10)
            try:
                await asyncio.to_thread(tick)
            except Exception:
                import logging

                logging.exception("Status refresh failed")

    task = asyncio.create_task(worker())
    try:
        yield
    finally:
        task.cancel()
        await asyncio.gather(task, return_exceptions=True)


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://appassets.androidplatform.net"],
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def nocache(req, call):
    res = await call(req)
    res.headers["Cache-Control"] = "no-store"
    res.headers["X-Content-Type-Options"] = "nosniff"
    res.headers["X-Frame-Options"] = "DENY"
    return res


@app.get("/")
def home():
    return FileResponse(ROOT / "android/app/src/main/assets/index.html")


@app.get("/api/state")
def get(s=Depends(session)):
    return state(*s, now())


class Report(BaseModel):
    flow: Literal["normal", "weak", "intermittent", "none"]
    observed: int


@app.post("/api/report")
def report(b: Report, s=Depends(session)):
    q, m = s
    t = now()
    z = m["zone"]
    if not -5 <= t - b.observed <= 60:
        raise HTTPException(409, "Check again")
    if m["role"] == "observer":
        q("INSERT INTO checks VALUES(?,?,?,?,?)", uid(), m["id"], z, b.flow, t)
    elif m["role"] == "reporter":
        advance(q, z, t)
        q(
            "UPDATE readings SET current_vote=0 WHERE member=? AND current_vote=1",
            m["id"],
        )
        q("INSERT INTO readings VALUES(?,?,?,?,?,1,0)", uid(), m["id"], z, b.flow, t)
        advance(q, z, t, fresh=b.flow == "normal")
    else:
        raise HTTPException(403)
    return state(q, m, t)


class Opt(BaseModel):
    enabled: bool


@app.post("/api/alerts")
def subscribe(b: Opt, s=Depends(session)):
    q, m = s
    if m["role"] != "reporter":
        raise HTTPException(403)
    m["alerts"] = now() if b.enabled else 0
    q("UPDATE members SET alerts=? WHERE id=?", m["alerts"], m["id"])
    return state(q, m, now())


class Invite(BaseModel):
    zone: Literal["A", "B"]
    role: Literal["reporter", "observer"]


@app.post("/api/invite")
def invite(b: Invite, s=Depends(admin)):
    q, a = s
    result = add(q, b.role, b.zone)
    audit(q, a, "invite", result["id"])
    return result


class Action(BaseModel):
    action: Literal["disable", "remove", "snapshot"]
    id: str = ""
    reason: str = ""


@app.post("/api/manage")
def manage(b: Action, s=Depends(admin)):
    q, a = s
    t = now()
    if b.action == "disable":
        q("UPDATE members SET active=0,alerts=0 WHERE id=? AND role<>'admin'", b.id)
    elif b.action == "remove":
        if len(b.reason.strip()) < 3:
            raise HTTPException(422)
        q("UPDATE readings SET removed=1 WHERE id=?", b.id)
    else:
        for z in ZONES:
            u = advance(q, z, t)
            q(
                "INSERT INTO snapshots VALUES(?,?,?,?,?)",
                uid(),
                t,
                z,
                u["state"],
                u["count"],
            )
    audit(q, a, b.action, b.id, b.reason[:150])
    return state(q, a, t)


@app.get("/api/export")
def export(s=Depends(admin)):
    q, _ = s

    # For each reference window keep the last response per observer. No IDs in export.
    def reference(zone, start, stop):
        observations = q(
            "SELECT member,flow FROM checks WHERE zone=? AND stamp>=? AND stamp<=? ORDER BY stamp,id",
            zone,
            start,
            stop,
        )
        votes = list({r["member"]: r["flow"] for r in observations}.values())
        result = next((v for v in votes if votes.count(v) >= 2), "inconclusive")
        return {"reference": result, "responses": len(votes)}

    samples = q("SELECT stamp,zone,state,votes FROM snapshots ORDER BY stamp")
    for row in samples:
        row.update(reference(row["zone"], row["stamp"] - 120, row["stamp"] + 120))
    prompts = q("SELECT zone,stamp FROM prompts ORDER BY stamp")
    for row in prompts:
        row.update(reference(row["zone"], row["stamp"], row["stamp"] + 300))
    return dict(
        comparisons=samples,
        alert_checks=prompts,
        snapshots=q("SELECT stamp,zone,state,votes FROM snapshots ORDER BY stamp"),
        episodes=q(
            "SELECT zone,started,ended,outcome,votes FROM events ORDER BY started"
        ),
        observations=q("""SELECT zone,CAST(stamp/300 AS BIGINT)*300 AS bucket,flow,COUNT(DISTINCT member) AS households
                FROM checks GROUP BY zone,CAST(stamp/300 AS BIGINT),flow ORDER BY bucket"""),
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("role", choices=("admin", "reporter", "observer"))
    parser.add_argument("--zone", choices=ZONES, default="A")
    args = parser.parse_args()
    init()
    with transaction() as q:
        print(json.dumps(add(q, args.role, args.zone)))
