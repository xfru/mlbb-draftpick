@echo off
title MLBB Draft Pick ^& OBS Server
cd /d "%~dp0"

echo ====================================================
echo   Menyiapkan MLBB Draft Pick ^& OBS Overlay...
echo ====================================================

if not exist "node_modules" (
  echo Menginstal paket pertama kali...
  call npm install
)

if not exist "dist\index.html" (
  echo Membangun tampilan website...
  call npm run build
)

echo Membuka Panel Operator di browser...
start "" "http://localhost:3000/admin"

node server/index.js
pause

