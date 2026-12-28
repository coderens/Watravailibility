"""Repeatable API tests, including the twelve proposal cases. No production database needed."""

import os
import tempfile
import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
from backend import main as app


class Pilot(unittest.TestCase):
    def setUp(self):
        self.env = patch.dict(os.environ, {"ADMIN_CODE": ""})
        self.env.start()
        self.temp = tempfile.TemporaryDirectory()
        self.db = patch.object(app, "DB", self.temp.name + "/test.sqlite3")
        self.db.start()
        self.t = 1780000000
        self.clock = patch.object(app, "now", lambda: self.t)
        self.clock.start()
        self.c = TestClient(app.app)
        self.c.__enter__()
        with app.transaction() as q:
            self.hh = [app.add(q, "reporter", "A" if i < 4 else "B") for i in range(7)]
            self.ob = app.add(q, "observer", "A")
            self.ad = app.add(q, "admin", "A")
        self.post(0, "alerts", {"enabled": True})

    def tearDown(self):
        self.c.__exit__(None, None, None)
        self.clock.stop()
        self.db.stop()
        self.temp.cleanup()
        self.env.stop()

    def hdr(self, who):
        m = self.hh[who] if isinstance(who, int) else who
        return {"Authorization": "Bearer " + m["code"]}

    def post(self, who, url, body, status=200):
        r = self.c.post("/api/" + url, json=body, headers=self.hdr(who))
        self.assertEqual(r.status_code, status, r.text)
        return r.json()

    def get(self, who=0):
        r = self.c.get("/api/state", headers=self.hdr(who))
        self.assertEqual(r.status_code, 200, r.text)
        return r.json()

    def submit(self, i, k="normal"):
        return self.post(i, "report", dict(flow=k, observed=self.t))

    def triple(self, k):
        for i in range(3):
            self.submit(i, k)
        return self.get()

    def status(self):
        return self.get()["zones"]["A"]["state"]

    def test_01_empty(self):
        self.assertEqual(self.status(), "few")
        self.assertEqual(self.get()["inbox"], [])

    def test_02_two(self):
        self.submit(0)
        self.submit(1)
        self.assertEqual(self.status(), "few")

    def test_03_one_vote(self):
        for f in ["normal", "weak", "none"]:
            self.submit(0, f)
        self.assertEqual(self.get()["zones"]["A"]["count"], 1)
        self.assertEqual(self.get()["mine"]["flow"], "none")

    def test_04_weak(self):
        self.triple("weak")
        self.assertEqual(self.status(), "weak")
        self.assertFalse(self.get()["events"])

    def test_05_outage(self):
        self.triple("none")
        self.submit(3, "none")
        self.assertEqual(self.status(), "none")
        self.assertEqual([x["outcome"] for x in self.get()["events"]], ["open"])

    def test_06_mixed(self):
        self.triple("none")
        self.submit(3, "none")
        self.triple("normal")
        self.assertEqual(self.status(), "mixed")
        self.assertFalse(self.get()["inbox"])

    def test_07_zones(self):
        for i in [0, 1, 4]:
            self.submit(i)
        self.assertTrue(all(v["state"] == "few" for v in self.get()["zones"].values()))

    def test_08_expiry(self):
        self.submit(0)
        self.t += 10
        self.submit(1)
        self.submit(2)
        self.t += 889
        self.assertEqual(self.status(), "normal")
        self.t += 1
        self.assertEqual(self.status(), "few")
        self.assertEqual(self.get()["zones"]["A"]["count"], 2)

    def test_09_no_prior_outage(self):
        self.triple("normal")
        self.assertEqual(self.status(), "normal")
        self.assertFalse(self.get()["inbox"])

    def test_10_alert_once(self):
        self.triple("none")
        self.t += 1200
        self.triple("normal")
        self.triple("normal")
        self.assertEqual(len(self.get()["inbox"]), 1)
        self.assertEqual(self.get()["events"][0]["outcome"], "restored")
        self.assertFalse(self.get(2)["inbox"])
        self.assertFalse(self.get(4)["inbox"])

    def test_11_six_hours(self):
        self.triple("none")
        self.t += 21600
        self.triple("normal")
        self.assertEqual(self.get()["events"][0]["outcome"], "unresolved")
        self.assertFalse(self.get()["inbox"])

    def test_12_stale(self):
        self.post(0, "report", dict(observed=self.t - 61, flow="weak"), 409)
        self.assertIsNone(self.get()["mine"])

    def test_expiration_alone_never_alerts(self):
        self.triple("none")
        self.submit(3, "none")
        self.t += 100
        self.triple("normal")
        self.t += 800
        self.assertEqual(self.status(), "normal")
        self.assertFalse(self.get()["inbox"])
        self.submit(0)
        self.assertEqual(len(self.get()["inbox"]), 1)

    def test_observer_isolation(self):
        self.triple("normal")
        s = self.submit(self.ob, "none")
        self.assertEqual(set(s), {"user", "time", "checks"})
        self.assertEqual(self.status(), "normal")
        self.post(self.ob, "alerts", dict(enabled=True), 403)

    def test_privacy(self):
        self.assertEqual(self.c.get("/api/state").status_code, 401)
        self.assertEqual(
            self.c.get("/api/export", headers=self.hdr(1)).status_code, 403
        )
        self.post(0, "manage", dict(action="snapshot"), 403)
        self.post(self.ad, "report", dict(flow="weak", observed=self.t), 403)
        self.triple("normal")
        s = self.get(1)
        self.assertNotIn(self.hh[0]["id"], str(s))
        self.assertNotIn(self.hh[1]["code"], str(s))

    def test_administration(self):
        i = self.post(self.ad, "invite", dict(role="reporter", zone="B"))
        self.assertEqual(self.get(i)["user"]["zone"], "B")
        self.triple("weak")
        s = self.post(self.ad, "manage", dict(action="snapshot"))
        self.assertEqual(len(s["snapshots"]), 2)
        self.post(
            self.ad,
            "manage",
            dict(action="remove", id=s["reports"][0]["id"], reason="test"),
        )
        self.assertEqual(self.status(), "few")
        self.post(self.ad, "manage", dict(action="disable", id=i["id"]))
        self.assertEqual(self.c.get("/api/state", headers=self.hdr(i)).status_code, 401)
        res = self.c.get("/api/export", headers=self.hdr(self.ad))
        self.assertEqual(res.status_code, 200)
        self.assertNotIn(i["id"], res.text)

    def test_opt_out(self):
        self.post(0, "alerts", dict(enabled=False))
        self.triple("none")
        self.triple("normal")
        self.assertFalse(self.get()["inbox"])

    def test_reference_checks_and_prompt(self):
        # 10 am in Quezon City, followed by an outage and a restoration.
        self.t = (self.t // 86400) * 86400 + 2 * 3600
        with app.transaction() as q:
            second = app.add(q, "observer", "A")
        self.triple("none")
        self.t += 100
        self.triple("normal")
        prompt = self.get(self.ob)
        self.assertEqual(prompt["promptUntil"], self.t + 300)
        self.assertNotIn("events", prompt)
        self.post(self.ad, "manage", dict(action="snapshot"))
        self.submit(self.ob, "weak")
        self.submit(self.ob, "normal")
        self.assertNotIn("promptUntil", self.get(self.ob))
        self.submit(second, "normal")
        result = self.c.get("/api/export", headers=self.hdr(self.ad)).json()
        self.assertEqual(result["alert_checks"][0]["reference"], "normal")
        self.assertEqual(result["alert_checks"][0]["responses"], 2)
        self.assertEqual(result["comparisons"][0]["reference"], "normal")
        self.t += 3600
        self.triple("none")
        self.triple("normal")
        self.assertNotIn("promptUntil", self.get(self.ob))

    def test_alert_outside_prompt_hours(self):
        self.t = (self.t // 86400) * 86400 + 16 * 3600
        self.triple("none")
        self.triple("normal")
        self.assertNotIn("promptUntil", self.get(self.ob))
        self.assertEqual(len(self.get()["inbox"]), 1)

    def test_android_cors(self):
        r = self.c.options(
            "/api/state",
            headers={
                "Origin": "https://appassets.androidplatform.net",
                "Access-Control-Request-Method": "GET",
                "Access-Control-Request-Headers": "authorization",
            },
        )
        self.assertEqual(r.status_code, 200)
        self.assertEqual(
            r.headers["access-control-allow-origin"],
            "https://appassets.androidplatform.net",
        )


if __name__ == "__main__":
    unittest.main()
