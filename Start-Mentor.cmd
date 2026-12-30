@echo off
cd /d "%~dp0"
if not exist mentor\.env copy mentor\.env.example mentor\.env >nul
if not exist mentor\index.json (
  echo Run python mentor/build.py first.
  pause
  exit /b 1
)
echo Once the server starts, open http://127.0.0.1:8765
node mentor\server.js
pause
