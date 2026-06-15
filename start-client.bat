@echo off
title 扑克杀 - Client
echo Starting Poker Kill Client...
cd /d "%~dp0client"
node ..\node_modules\vite\bin\vite.js --host
pause
