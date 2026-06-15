@echo off
title 扑克杀 - Server
echo Starting Poker Kill Server...
cd /d "%~dp0"
node node_modules\tsx\dist\cli.mjs server\src\index.ts
pause
