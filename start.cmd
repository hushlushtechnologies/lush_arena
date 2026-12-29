@echo off
setlocal
cd /d "%~dp0"
title Nexora Gaming

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get version 22 or later from https://nodejs.org and run this again.
  pause
  exit /b 1
)
node -e "process.exit(+process.versions.node.split('.')[0] >= 22 ? 0 : 1)"
if errorlevel 1 (
  echo This needs Node.js 22 or later. Update it from https://nodejs.org and run this again.
  pause
  exit /b 1
)
if not exist "node_modules\next" (
  echo Installing. This happens once and takes a few minutes.
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo The install did not finish. Check your internet connection and run this again.
    pause
    exit /b 1
  )
)
node tests\tools\open-when-ready.mjs --once
if not errorlevel 1 (
  echo   It was already running, so only the browser was opened.
  "%SystemRoot%\System32\timeout.exe" /t 6 >nul
  exit /b 0
)
echo.
echo   Website        http://localhost:3000
echo   Player area    http://localhost:3000/lobby
echo   Admin portal   http://localhost:3001
echo   API explorer   http://localhost:4000/docs
echo.
echo   Your browser opens when everything is ready. Keep this window open. Press Ctrl+C to stop.
echo.
start "" /b node tests\tools\open-when-ready.mjs
call npm run dev
pause
