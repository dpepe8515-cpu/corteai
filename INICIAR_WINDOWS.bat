@echo off
chcp 65001 >nul
title CorteAI - Shorts gratis y legales (sin cookies)
echo Verificando Node.js y ffmpeg (modo legal, sin yt-dlp ni cookies)...
where node >nul 2>nul || (echo Falta Node.js. Descargalo en https://nodejs.org & pause & exit /b 1)
where ffmpeg >nul 2>nul || (echo Instalando ffmpeg con winget... & winget install -e --id Gyan.FFmpeg)
if not exist node_modules call npm install
echo.
echo Iniciando CorteAI en http://localhost:8080 ...
start "" http://localhost:8080
node server.js
pause
