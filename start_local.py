"""Private, local-only classroom server with a fresh coordinator code for every run."""

import os
import secrets
import threading
import webbrowser
from pathlib import Path

import uvicorn

if __name__ == "__main__":
    os.chdir(Path(__file__).parent)
    os.environ["DATABASE_URL"] = str(Path("classroom.sqlite3").resolve())
    os.environ["ADMIN_CODE"] = secrets.token_urlsafe(22)
    print("\nWatravailibility classroom pilot")
    print("Open http://127.0.0.1:8000, then Demo > Connect to pilot.")
    print("Coordinator access code for this run (keep private):")
    print(os.environ["ADMIN_CODE"])
    print("Press Ctrl+C to stop the server.\n", flush=True)
    threading.Timer(2, lambda: webbrowser.open("http://127.0.0.1:8000")).start()
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, access_log=False)
