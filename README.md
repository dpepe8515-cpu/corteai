# CorteAI — 10 clips reales de cualquier video de YouTube con Google Gemini (API gratuita)

Pega **solo el enlace de YouTube** (no necesitas subir el MP4). **Google Gemini** analiza el video real, localiza los **10 mejores momentos** y reproduce **fragmentos reales sacados del mismo video**.

**Demo en vivo (GitHub Pages):** https://dpepe8515-cpu.github.io/corteai/

## Cómo funciona (solo pasando el link)

1. **Pega tu enlace de YouTube** (`youtube.com/watch?v=...`, `youtu.be/...`, `shorts/...` o `live/...`).
2. **Conecta tu API Key gratuita** de [Google AI Studio](https://aistudio.google.com/apikey) (sin tarjeta de crédito; se guarda solo en tu navegador).
3. **Pulsa "Buscar clips"**: CorteAI envía el enlace a Gemini y aplica **respaldos automáticos** si un modelo alcanza su límite gratuito:
   - Prueba automáticamente entre `gemini-helium` → `gemini-4-hydrogen` → `gemini-3.8-flash` → `gemini-3.5-flash-lite`.
   - Si algún modelo cambia de nombre o no está habilitado para tu clave, descubre modelos disponibles en `/v1beta/models`.
   - En modo servidor (`npm start`), si el video directo falla, intenta extraer automáticamente los subtítulos con tiempos de YouTube y analizarlos con Gemini **usando solo el enlace**.
4. **Reproduce, ajusta y descarga clips reales**:
   - Reproductor real de YouTube acotado al segundo exacto de cada clip (con bucle y vista previa **16:9 / 9:16**).
   - Recorte fino (`-5s / -1s / +1s / +5s`) para inicio y fin.
   - Exportación de **scripts `.sh` (Mac/Linux) y `.bat` (Windows)** con `yt-dlp` + `ffmpeg` para descargar y cortar los clips reales en `.mp4` en tu propia PC.
   - Exportación de capítulos `.txt`, `.csv`, `.json` y copia de links con minuto exacto.

## Modos de uso

### 1. Directamente en GitHub Pages (sin instalar nada)
Abre https://dpepe8515-cpu.github.io/corteai/, configura tu API Key gratis de Google AI Studio, pega el link de YouTube y listo.

### 2. En tu computadora (con descarga directa de MP4 reales)
```bash
git clone https://github.com/dpepe8515-cpu/corteai.git
cd corteai
npm install
npm start
```
Abre `http://localhost:8080`. Para activar el botón de descarga directa de `.mp4` reales, instala `yt-dlp` y `ffmpeg`:

- **macOS:** `brew install yt-dlp ffmpeg`
- **Ubuntu/Debian:** `sudo apt install ffmpeg && pip install -U yt-dlp`
- **Windows:** `winget install Gyan.FFmpeg yt-dlp.yt-dlp`

Opcionalmente, puedes definir tu clave por entorno:
```bash
export GEMINI_API_KEY="TU_CLAVE_AQUI"
npm start
```
