#!/usr/bin/env bash
set -e
echo "Verificando Node.js, yt-dlp y ffmpeg..."
if ! command -v node >/dev/null 2>&1; then
  echo "Falta Node.js. Instálalo desde https://nodejs.org"
  exit 1
fi
if command -v brew >/dev/null 2>&1; then
  command -v yt-dlp >/dev/null 2>&1 || brew install yt-dlp
  command -v ffmpeg >/dev/null 2>&1 || brew install ffmpeg
elif command -v apt-get >/dev/null 2>&1; then
  command -v ffmpeg >/dev/null 2>&1 || sudo apt-get install -y ffmpeg
  command -v yt-dlp >/dev/null 2>&1 || pip3 install -U yt-dlp
fi
[ -d node_modules ] || npm install
echo "Iniciando CorteAI en http://localhost:8080 ..."
(sleep 2 && (open http://localhost:8080 2>/dev/null || xdg-open http://localhost:8080 2>/dev/null || true)) &
node server.js
