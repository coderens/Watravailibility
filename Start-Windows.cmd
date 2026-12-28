@echo off
setlocal
cd /d "%~dp0"
if exist ".venv\Scripts\python.exe" goto deps
where py >nul 2>&1
if errorlevel 1 (
  python -m venv .venv
) else (
  py -3 -m venv .venv
)
if not exist ".venv\Scripts\python.exe" goto error
:deps
".venv\Scripts\python.exe" -c "import fastapi, uvicorn, pydantic" >nul 2>&1
if errorlevel 1 (
  ".venv\Scripts\python.exe" -m pip install -r requirements-local.txt
  if errorlevel 1 goto error
)
".venv\Scripts\python.exe" start_local.py
if errorlevel 1 goto error
exit /b 0
:error
echo Classroom launch failed. Check Python 3.11 or newer, internet for setup, and port 8000.
pause
exit /b 1
