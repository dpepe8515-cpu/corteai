@echo off
chcp 65001 >nul
title CorteAI - Descarga directa de 10 MP4 reales
echo Verificando Node.js, yt-dlp y ffmpeg...
where node >nul 2>nul || (echo Falta Node.js. Descargalo en https://nodejs.org & pause & exit /b 1)
where yt-dlp >nul 2>nul || (echo Instalando yt-dlp con winget... & winget install -e --id yt-dlp.yt-dlp)
where ffmpeg >nul 2>nul || (echo Instalando ffmpeg con winget... & winget install -e --id Gyan.FFmpeg)
if not exist node_modules call npm install
echo.
echo Iniciando CorteAI en http://localhost:8080 ...
start "" http://localhost:8080
node server.js
pause
