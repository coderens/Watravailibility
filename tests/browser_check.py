"""Optional integration test. Install Playwright + Chromium or set CHROMIUM."""

import os
import sys
import tempfile
import threading
import socket
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from playwright.sync_api import sync_playwright
from backend import main
import uvicorn


def click(pg, tag):
    pg.locator(f'button[data-go="{tag}"]:visible').last.click(timeout=3000)


def wait(pg, check):
    for i in range(100):
        if pg.evaluate(check):
            return
        pg.wait_for_timeout(50)
    raise AssertionError(check + " " + pg.locator("body").inner_text()[:600])


def login(pg, user):
    click(pg, "demo")
    click(pg, "connection")
    pg.locator("#code").fill(user["code"])
    click(pg, "join")
    wait(pg, "auth!==null && !busy")


def report(pg, kind):
    click(pg, "report")
    click(pg, "choose:" + kind)
    click(pg, "send")
    wait(pg, "!dlg.open && !busy")


def run(url, accounts):
    errors = []
    with sync_playwright() as p:
        b = p.chromium.launch(
            headless=True, executable_path=os.getenv("CHROMIUM"), args=["--no-sandbox"]
        )

        def new(w=393):
            pg = b.new_page(viewport={"width": w, "height": 852})
            pg.on("pageerror", lambda e: errors.append(str(e)))
            pg.set_default_timeout(4000)
            pg.goto(url)
            return pg

        pg = new()
        assert pg.locator(".hero h2").inner_text() == "Normal flow"
        click(pg, "mode:list")
        assert not pg.locator(".map").count()
        click(pg, "mode:map")
        click(pg, "expand")
        click(pg, "zone:B")
        click(pg, "setzone:B")
        assert pg.locator(".hero h2").inner_text() == "Weak flow"
        report(pg, "none")
        assert pg.locator(".hero h2").inner_text() == "Mixed reports"
        pg.reload()
        assert pg.locator(".hero h2").inner_text() == "Mixed reports"
        click(pg, "demo")
        click(pg, "sim:none")
        click(pg, "demo")
        click(pg, "sim:normal")
        assert pg.evaluate("data.inbox[0].zone") == "B"
        count = pg.evaluate("data.inbox.length")
        click(pg, "demo")
        click(pg, "sim:normal")
        assert pg.evaluate("data.inbox.length") == count
        click(pg, "go:alerts")
        click(pg, "toggle")
        assert pg.evaluate("data.user.alerts") == 0
        click(pg, "go:history")
        pg.select_option("#zoneFilter", "B")
        pg.select_option("#resultFilter", "restored")
        assert "Zone A" not in pg.locator(".narrow .panel").inner_text()
        click(pg, "lang")
        assert "Kasaysayan" in pg.locator("h1").inner_text()
        click(pg, "go:home")
        for w in [320, 360, 393, 430, 768, 980, 1024, 1366]:
            pg.set_viewport_size(dict(width=w, height=829))
            assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), w
        pg.close()
        print("PASS Demo, persistence, language, filters, repeated recovery, 8 widths")
        reporters = [new(390) for i in range(3)]
        observer = new(412)
        admin = new(1280)
        for pg, account in zip(reporters + [observer, admin], accounts):
            login(pg, account)
        click(reporters[0], "go:alerts")
        click(reporters[0], "toggle")
        wait(reporters[0], "data.user.alerts>0 && !busy")
        click(reporters[0], "go:home")
        for pg in reporters:
            report(pg, "none")
        assert reporters[-1].locator(".hero h2").inner_text() == "No flow"
        assert not observer.locator(".hero").count()
        report(observer, "weak")
        assert observer.evaluate("data.checks.length") == 1
        for pg in reporters:
            report(pg, "normal")
        reporters[0].evaluate("sync()")
        assert reporters[0].evaluate("data.inbox.length") == 1
        assert reporters[-1].evaluate("data.inbox.length") == 0
        click(reporters[0], "go:alerts")
        reporters[0].locator('[data-go^="event:"]').first.click()
        assert "Restored" in reporters[0].locator("dialog").inner_text()
        click(reporters[0], "close")
        click(admin, "snapshot")
        wait(admin, "data.snapshots.length===2 && !busy")
        click(admin, "invite")
        admin.locator("#area").select_option("B")
        click(admin, "create")
        admin.wait_for_selector(".code")
        assert len(admin.locator(".code").inner_text()) >= 20
        wait(admin, "!busy")
        click(admin, "close")
        with admin.expect_download() as d:
            click(admin, "export")
        assert "snapshots" in d.value.path().read_text()
        print(
            "PASS Three reporters, separate observer, alert opt-in, coordinator invite, snapshot and export"
        )
        user = reporters[0]
        click(user, "go:home")
        user.context.set_offline(True)
        wait(user, "offline===true")
        click(user, "retry")
        assert not user.locator("dialog[open]").count()
        user.context.set_offline(False)
        wait(user, "offline===false && !busy")
        click(user, "go:settings")
        click(user, "connection")
        click(user, "logout")
        assert user.evaluate('auth===null && load("cache")===null')
        print("PASS Offline protection, reconnect, sign-out")
        assert not errors, errors
        b.close()


if __name__ == "__main__":
    os.environ.pop("ADMIN_CODE", None)
    with tempfile.TemporaryDirectory() as tmp:
        main.DB = tmp + "/temp.db"
        main.init()
        with main.transaction() as q:
            accts = [
                main.add(q, r, "A") for r in ["reporter"] * 3 + ["observer", "admin"]
            ]
        sock = socket.socket()
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
        server = uvicorn.Server(uvicorn.Config(main.app, log_level="warning"))
        thread = threading.Thread(
            target=server.run, kwargs={"sockets": [sock]}, daemon=True
        )
        thread.start()
        for _ in range(100):
            if server.started:
                break
            time.sleep(0.05)
        try:
            run(f"http://127.0.0.1:{port}/", accts)
        finally:
            server.should_exit = True
            thread.join(timeout=5)
