@echo off
title 扑克杀 - Poker Kill
cd /d "%~dp0"

echo ========================================
echo   Starting Poker Kill Server...
echo ========================================
start "" /B node node_modules\tsx\dist\cli.mjs server\src\index.ts
timeout /t 2 /nobreak >nul

echo ========================================
echo   Starting Poker Kill Client...
echo ========================================
cd /d "%~dp0client"
start "" /B node ..\node_modules\vite\bin\vite.js --host --port 3000
timeout /t 3 /nobreak >nul

echo.
echo   Opening browser...
start http://localhost:3000
echo.
echo   Server: http://localhost:3001
echo   Client: http://localhost:3000
echo.
echo   Press Ctrl+C to stop.
echo ========================================
pause >nul
