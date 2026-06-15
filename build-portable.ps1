param(
  [string]$OutputDir = "poker-kill-portable"
)

$ErrorActionPreference = "Stop"
$Root = "C:\Users\Administrator\poker-kill"

Write-Host "=== Building poker-kill portable package ==="

Write-Host "`n[1/4] Building shared..."
Push-Location $Root
npm run build -w shared
if (-not $?) { throw "shared build failed" }

Write-Host "[2/4] Building client..."
npm run build -w client
if (-not $?) { throw "client build failed" }

Write-Host "[3/4] Building & bundling server..."
npm run build -w server
if (-not $?) { throw "server build failed" }
& "npx.cmd" esbuild server/dist/index.js --bundle --platform=node --target=node18 --outfile=poker-kill-bundle.js
if (-not $?) { throw "esbuild bundle failed" }

# Create output directory
$Out = Join-Path $Root $OutputDir
if (Test-Path $Out) { Remove-Item -Recurse -Force $Out }
New-Item -ItemType Directory -Path $Out | Out-Null

# Copy bundle
Write-Host "[4/4] Copying files..."
Copy-Item (Join-Path $Root "poker-kill-bundle.js") (Join-Path $Out "poker-kill-server.js")

# Copy client-dist (remove sourcemaps to save space)
$ClientDist = Join-Path $Root "client-dist"
$OutClientDist = Join-Path $Out "client-dist"
Copy-Item -Recurse $ClientDist $OutClientDist
Get-ChildItem $OutClientDist -Recurse -Filter "*.map" | Remove-Item -Force

# Create start.bat
@"
@echo off
title Poker Kill Server
echo Starting Poker Kill server...
echo.
echo Share this IP with friends:
ipconfig | findstr /i "IPv4"
echo.
node "%%~dp0poker-kill-server.js"
pause
"@ | Out-File -FilePath (Join-Path $Out "start.bat") -Encoding ASCII

# Clean up bundle
Remove-Item (Join-Path $Root "poker-kill-bundle.js") -Force

Write-Host "`n=== Done! Package at: $Out ==="
$size = (Get-ChildItem $Out -Recurse -File | Measure-Object -Property Length -Sum).Sum
Write-Host "$($size/1MB) MB"
Write-Host "`nHost: run start.bat, share the IP shown."
Write-Host "Players: open http://IP:3001 in browser."
