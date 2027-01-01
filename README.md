# CorteAI — 10 Shorts reales, gratis y de forma legal (sin cookies ni pagos)

Pega un enlace público de **Google Drive**, un archivo **`.mp4` directo** (propio o libre de derechos) o un enlace de **YouTube**. **Google Gemini** analiza el video real, localiza los **10 mejores momentos** y te ayuda a cortarlos en **16:9 o 9:16 (vertical para Shorts/Reels/TikTok)** sin pagar y sin usar cookies de tu cuenta.

**Demo en vivo (GitHub Pages):** https://dpepe8515-cpu.github.io/corteai/

## Cómo descargar Shorts 100% legal y gratis

CorteAI **no utiliza `yt-dlp` ni cookies personales** para descargar videos de YouTube sin permiso, respetando sus Términos de Servicio. En su lugar ofrece las vías legales y gratuitas:

1. **Tus propios videos (YouTube Studio):** Descarga gratis el MP4 original desde **YouTube Studio → Contenido → ⋮ → Descargar** y súbelo al cortador MP4 integrado en el navegador (**`ffmpeg.wasm`**). El archivo nunca sale de tu dispositivo y descarga los 10 clips 1 por 1 en **16:9** (instantáneo) o **9:16 vertical**.
2. **Enlaces directos `.mp4` / Google Drive / Dropbox:** Pega el enlace público de tu video o de un archivo autorizado; CorteAI lo analiza y corta los 10 MP4 1 por 1 automáticamente.
3. **Videos gratis y libres de derechos (Creative Commons / Dominio Público):** Usa fuentes legales con descarga directa como **Internet Archive**, **Wikimedia Commons**, **Pexels Video** o **Pixabay Video**. Para enlaces de YouTube, CorteAI detecta automáticamente si tienen licencia **Creative Commons (CC BY)** o **Licencia estándar de YouTube** y genera el texto de crédito listo para copiar.
4. **Clips / Remix oficiales de YouTube:** Para videos de terceros en YouTube, abre el enlace en el segundo exacto para usar el botón oficial **Clip** o **Remix en Shorts**, o exporta **capítulos `.txt`**, **tabla `.csv`**, **JSON** y links con minuto exacto.

## Modos de uso

### 1. Directamente en GitHub Pages (sin instalar nada)
Abre https://dpepe8515-cpu.github.io/corteai/, pega tu enlace y usa el cortador MP4 integrado en tu navegador (16:9 o 9:16) o las opciones legales de exportación.

### 2. En tu computadora (opcional, con FFmpeg local)
```bash
git clone https://github.com/dpepe8515-cpu/corteai.git
cd corteai
npm install
npm start
```
Abre `http://localhost:8080`. Para usar los scripts locales `.sh`/`.bat` sobre un archivo `mi_video.mp4` que ya tengas legalmente, instala solo `ffmpeg`:

- **macOS:** `brew install ffmpeg`
- **Ubuntu/Debian:** `sudo apt install ffmpeg`
- **Windows:** `winget install Gyan.FFmpeg`

Opcionalmente, define tu clave por entorno:
```bash
export GEMINI_API_KEY="TU_CLAVE_AQUI"
npm start
```
