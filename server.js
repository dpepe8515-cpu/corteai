const express = require('express');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const { execFile } = require('child_process');
const { promisify } = require('util');
const { Readable } = require('stream');
const dns = require('dns').promises;
const net = require('net');

const execFileAsync = promisify(execFile);

// Load local .env safely without external deps (never overrides existing env vars)
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (k && !(k in process.env)) process.env[k] = v;
  }
}

const app = express();
const PORT = parseInt(process.env.PORT || '8080', 10);
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

// Allow GitHub Pages frontend and local previews to call this API securely
const ALLOWED_ORIGIN_RE = /^https:\/\/([a-z0-9-]+\.)?github\.io$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGIN_RE.test(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Gemini-Key');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// Simple in-memory rate limiter for /api/analyze (protects shared server API key)
const rateBuckets = new Map();
function checkRateLimit(req, res, next) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'anon').split(',')[0].trim();
  const now = Date.now();
  const windowMs = 60_000;
  const maxReqs = parseInt(process.env.RATE_LIMIT_PER_MIN || '6', 10);
  const hits = (rateBuckets.get(ip) || []).filter((t) => now - t < windowMs);
  if (hits.length >= maxReqs) {
    return res.status(429).json({
      error: 'Demasiadas solicitudes seguidas. Espera un minuto antes de analizar otro video.'
    });
  }
  hits.push(now);
  rateBuckets.set(ip, hits);
  next();
}

app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Supported free-tier Gemini models (ordered fastest-first to prevent timeouts on long videos)
const FREE_MODELS = [
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Ultra rápido · Gratis)', tier: 'free' },
  { id: 'gemini-4-hydrogen', label: 'Gemini Hydrogen (Rápido · Gratis)', tier: 'free' },
  { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (Gratis)', tier: 'free' },
  { id: 'gemini-helium', label: 'Gemini Helium (Gratis)', tier: 'free' }
];

// Models where thinkingLevel='minimal' is rejected by the API
const NO_MINIMAL_THINKING = new Set(['gemini-4-hydrogen', 'gemini-3.8-flash']);

// Models that support explicit thinkingLevel vs legacy config
const GEMINI_4_FAMILY = new Set(['gemini-helium', 'gemini-4-hydrogen']);

// Cache local tool detection (ffmpeg only — no unauthorized YouTube scraping)
let toolCaps = {
  ffmpeg: false,
  checkedAt: 0,
  ffmpegVersion: null
};

async function checkBinary(cmd, args = ['--version']) {
  try {
    const { stdout } = await execFileAsync(cmd, args, { timeout: 5000 });
    return { available: true, version: (stdout || '').split('\n')[0].trim().slice(0, 80) };
  } catch {
    return { available: false, version: null };
  }
}

async function detectCapabilities(force = false) {
  const now = Date.now();
  if (!force && toolCaps.checkedAt && now - toolCaps.checkedAt < 60_000) {
    return toolCaps;
  }
  const ffmpeg = await checkBinary('ffmpeg', ['-version']);
  toolCaps = {
    ffmpeg: ffmpeg.available,
    ffmpegVersion: ffmpeg.version,
    checkedAt: now
  };
  return toolCaps;
}

function extractYouTubeId(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  // Plain 11-char ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com' || host === 'youtube-nocookie.com') {
      const v = url.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = url.pathname.split('/').filter(Boolean);
      const markers = ['shorts', 'embed', 'live', 'v', 'clip'];
      for (const m of markers) {
        const idx = parts.indexOf(m);
        if (idx !== -1 && parts[idx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[idx + 1])) {
          return parts[idx + 1];
        }
      }
    }
  } catch {
    // Fallback regex
    const match = trimmed.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([a-zA-Z0-9_-]{11})/);
    if (match) return match[1];
  }
  return null;
}

function extractGoogleDriveId(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = url.hostname.toLowerCase();
    if (!['drive.google.com', 'docs.google.com', 'drive.usercontent.google.com'].includes(host)) {
      return null;
    }
    const idParam = url.searchParams.get('id');
    if (idParam && /^[a-zA-Z0-9_-]{10,}$/.test(idParam)) return idParam;
    const match = url.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/)
      || url.pathname.match(/\/d\/([a-zA-Z0-9_-]{10,})/);
    if (match) return match[1];
  } catch {
    return null;
  }
  return null;
}

function isPrivateIp(ip) {
  if (!ip) return true;
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::' || lower.startsWith('fe80:') || lower.startsWith('fc') || lower.startsWith('fd')) {
      return true;
    }
    if (lower.startsWith('::ffff:')) {
      return isPrivateIp(lower.slice(7));
    }
  }
  return false;
}

async function assertPublicHttpUrl(rawUrl) {
  const parsed = new URL(rawUrl);
  if (!['https:', 'http:'].includes(parsed.protocol)) {
    throw new Error('Solo se permiten enlaces http/https.');
  }
  const hostname = parsed.hostname;
  if (hostname === 'localhost' || hostname.endsWith('.local') || hostname.endsWith('.internal')) {
    throw new Error('Enlace no permitido.');
  }
  if (net.isIP(hostname)) {
    if (isPrivateIp(hostname)) throw new Error('Dirección IP privada no permitida.');
  } else {
    const addrs = await dns.lookup(hostname, { all: true });
    if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) {
      throw new Error('El host del enlace apunta a una red privada no permitida.');
    }
  }
  return parsed.toString();
}

async function resolveVideoSource(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  const ytId = extractYouTubeId(trimmed);
  if (ytId) {
    return { type: 'youtube', id: ytId, canonicalUrl: `https://www.youtube.com/watch?v=${ytId}` };
  }
  const driveId = extractGoogleDriveId(trimmed);
  if (driveId) {
    return {
      type: 'gdrive',
      id: `gdrive_${driveId.slice(0, 12)}`,
      fileId: driveId,
      canonicalUrl: trimmed,
      downloadUrl: `https://drive.usercontent.google.com/download?id=${encodeURIComponent(driveId)}&export=download&confirm=t`
    };
  }
  if (/^https?:\/\//i.test(trimmed)) {
    let target = trimmed;
    try {
      const u = new URL(trimmed);
      if (/(^|\.)dropbox\.com$/i.test(u.hostname)) {
        u.searchParams.set('dl', '1');
        u.searchParams.delete('raw');
        target = u.toString();
      }
      await assertPublicHttpUrl(target);
      const hash = crypto.createHash('sha1').update(trimmed).digest('hex').slice(0, 10);
      return { type: 'direct', id: `video_${hash}`, canonicalUrl: trimmed, downloadUrl: target };
    } catch {
      return null;
    }
  }
  return null;
}

async function fetchExternalVideoResponse(source, rangeHeader = null) {
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
  };
  if (rangeHeader) headers.Range = rangeHeader;
  if (source.accessToken) headers.Authorization = `Bearer ${source.accessToken}`;

  let res = await fetch(source.downloadUrl, {
    headers,
    redirect: 'follow',
    signal: AbortSignal.timeout(45_000)
  });

  if (source.accessToken && res.status === 401) {
    const err = new Error('Tu sesión de Google Drive expiró. Vuelve a pulsar "Conectar Google Drive".');
    err.status = 401;
    throw err;
  }

  // Handle Google Drive large-file confirmation HTML form automatically
  if (source.type === 'gdrive' && (res.headers.get('content-type') || '').includes('text/html')) {
    const html = await res.text();
    const actionMatch = html.match(/action="([^"]+)"/);
    const uuidMatch = html.match(/name="uuid"\s+value="([^"]+)"/);
    const confirmMatch = html.match(/name="confirm"\s+value="([^"]+)"/);
    if (/accounts\.google\.com|ServiceLogin/i.test(html)) {
      throw new Error('Ese archivo de Google Drive es privado. Cambia el permiso a "Cualquier persona con el enlace" y vuelve a intentar.');
    }
    if (actionMatch && (uuidMatch || confirmMatch)) {
      const nextUrl = new URL(actionMatch[1].replace(/&amp;/g, '&'));
      nextUrl.searchParams.set('id', source.fileId);
      nextUrl.searchParams.set('export', 'download');
      nextUrl.searchParams.set('confirm', confirmMatch ? confirmMatch[1] : 't');
      if (uuidMatch) nextUrl.searchParams.set('uuid', uuidMatch[1]);
      res = await fetch(nextUrl.toString(), {
        headers,
        redirect: 'follow',
        signal: AbortSignal.timeout(45_000)
      });
    } else {
      throw new Error('No se pudo obtener el video de Google Drive. Asegúrate de que el archivo sea un video público ("Cualquier persona con el enlace").');
    }
  }

  if (!res.ok) {
    throw new Error(`No se pudo descargar el video desde el enlace (HTTP ${res.status}). Verifica que sea público.`);
  }
  const ctype = (res.headers.get('content-type') || '').toLowerCase();
  if (ctype.includes('text/html')) {
    throw new Error('El enlace devolvió una página web en lugar de un archivo de video. Asegúrate de compartir el video como público en Google Drive o usar un enlace directo .mp4.');
  }
  return res;
}

const MAX_DIRECT_VIDEO_BYTES = 260 * 1024 * 1024; // 260 MB safety cap for Cloud Run

async function uploadToGeminiFilesApi(apiKey, filePath, mimeType, displayName) {
  const stat = fs.statSync(filePath);
  const startRes = await fetch('https://generativelanguage.googleapis.com/upload/v1beta/files', {
    method: 'POST',
    headers: {
      'x-goog-api-key': apiKey,
      'X-Goog-Upload-Protocol': 'resumable',
      'X-Goog-Upload-Command': 'start',
      'X-Goog-Upload-Header-Content-Length': String(stat.size),
      'X-Goog-Upload-Header-Content-Type': mimeType,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ file: { display_name: displayName } }),
    signal: AbortSignal.timeout(30_000)
  });

  if (!startRes.ok) {
    const errText = await startRes.text();
    throw new Error(`Error iniciando subida a Gemini (${startRes.status}): ${errText.slice(0, 200)}`);
  }
  const uploadUrl = startRes.headers.get('x-goog-upload-url');
  if (!uploadUrl) throw new Error('No se obtuvo URL de subida de Gemini.');

  const fileStream = fs.createReadStream(filePath);
  const uploadRes = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      'Content-Length': String(stat.size),
      'X-Goog-Upload-Offset': '0',
      'X-Goog-Upload-Command': 'upload, finalize'
    },
    body: fileStream,
    duplex: 'half',
    signal: AbortSignal.timeout(120_000)
  });

  if (!uploadRes.ok) {
    const errText = await uploadRes.text();
    throw new Error(`Error subiendo video a Gemini (${uploadRes.status}): ${errText.slice(0, 200)}`);
  }
  const uploadData = await uploadRes.json();
  let fileObj = uploadData.file || uploadData;

  // Poll until ACTIVE (max ~75s)
  const pollStart = Date.now();
  while (fileObj?.state === 'PROCESSING' && Date.now() - pollStart < 75_000) {
    await new Promise((r) => setTimeout(r, 2500));
    const checkRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/${fileObj.name}`, {
      headers: { 'x-goog-api-key': apiKey },
      signal: AbortSignal.timeout(15_000)
    });
    if (checkRes.ok) {
      fileObj = await checkRes.json();
    }
  }
  if (fileObj?.state === 'FAILED') {
    throw new Error('Gemini no pudo procesar este archivo de video.');
  }
  if (fileObj?.state !== 'ACTIVE') {
    throw new Error('El video tardó demasiado en procesarse. Prueba con un archivo más corto o ligero.');
  }
  return fileObj;
}

async function deleteGeminiFile(apiKey, fileName) {
  if (!fileName) return;
  try {
    await fetch(`https://generativelanguage.googleapis.com/v1beta/${fileName}`, {
      method: 'DELETE',
      headers: { 'x-goog-api-key': apiKey },
      signal: AbortSignal.timeout(8000)
    });
  } catch { /* best effort cleanup */ }
}

function parseTimestampToSeconds(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, Math.round(value));
  if (typeof value !== 'string') return 0;
  const clean = value.trim().replace(/[^\d:.,]/g, '').replace(',', '.');
  if (!clean) return 0;
  if (!clean.includes(':')) {
    const n = parseFloat(clean);
    return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
  }
  const parts = clean.split(':').map((p) => parseFloat(p));
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 3) return Math.max(0, Math.round(parts[0] * 3600 + parts[1] * 60 + parts[2]));
  if (parts.length === 2) return Math.max(0, Math.round(parts[0] * 60 + parts[1]));
  return 0;
}

function formatTime(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds || 0));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatFfmpegTime(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds || 0));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function sanitizeFileSlug(name) {
  return String(name || 'clip')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'clip';
}

function buildClipsPrompt({ clipCount, durationRange, focus, language, customInstructions }) {
  const focusMap = {
    viral: 'los momentos más virales, impactantes, memorables o con mayor retención para TikTok, Reels y YouTube Shorts',
    value: 'los mejores consejos prácticos, aprendizajes claros, pasos accionables y explicaciones de alto valor',
    humor: 'los momentos más divertidos, reacciones espontáneas, anécdotas entretenidas y chistes',
    quotes: 'las frases más contundentes, reflexiones profundas, opiniones fuertes o citas memorables',
    balanced: 'una selección variada cubriendo los momentos más interesantes de todo el video de principio a fin'
  };
  const focusDesc = focusMap[focus] || focusMap.viral;

  const durationMap = {
    short: 'entre 15 y 45 segundos cada uno',
    medium: 'entre 30 y 60 segundos cada uno',
    long: 'entre 60 y 90 segundos cada uno',
    auto: 'la duración natural que mejor funcione para cada momento (normalmente entre 20 y 75 segundos)'
  };
  const durationDesc = durationMap[durationRange] || durationMap.medium;

  const langLabel = language === 'en' ? 'inglés' : 'español';

  return `Analiza el video completo de YouTube adjunto (audio, voz, tono, cambios visuales y contenido real).
Tu trabajo es seleccionar exactamente ${clipCount} clips REALES extraídos del propio video, priorizando ${focusDesc}.

Reglas estrictas:
1. Cada clip debe empezar y terminar en un momento natural (donde inicia una idea/escena y donde cierra), con duración ${durationDesc}.
2. NO inventes marcas de tiempo que superen la duración real del video. Verifica cuidadosamente el tiempo exacto en formato MM:SS (o HH:MM:SS si el video dura 1 hora o más) y en segundos enteros exactos.
3. No superpongas clips idénticos; cubre partes distintas e interesantes a lo largo del video.
4. Escribe los títulos, ganchos, explicaciones, citas y captions en ${langLabel}.
5. Asigna un puntaje de potencial viral/interés (viralScore) como entero entre 65 y 99 (NO uses escala de 1 a 10).
6. En "quote", incluye una frase breve o resumen fiel de lo que realmente se dice o sucede en ese fragmento.
7. En "category", usa una sola etiqueta corta (ej: "Gancho", "Consejo", "Momento clave", "Humor", "Reacción", "Polémica", "Historia", "Dato clave").
8. Devuelve el "videoDurationSeconds" real en segundos totales (ej: si dura 13:18 son 798 segundos, NO 1318).${customInstructions ? `\nInstrucción adicional del usuario: ${customInstructions}` : ''}`;
}

function getResponseSchema() {
  return {
    type: 'OBJECT',
    properties: {
      videoTitle: { type: 'STRING', description: 'Título o tema principal detectado del video' },
      videoDurationSeconds: { type: 'INTEGER', description: 'Duración total aproximada del video en segundos reales' },
      summary: { type: 'STRING', description: 'Resumen conciso del video en 1-2 oraciones' },
      clips: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            title: { type: 'STRING', description: 'Título llamativo del clip (máx 65 caracteres)' },
            startTime: { type: 'STRING', description: 'Tiempo inicial en formato MM:SS o HH:MM:SS' },
            endTime: { type: 'STRING', description: 'Tiempo final en formato MM:SS o HH:MM:SS' },
            startSeconds: { type: 'INTEGER', description: 'Segundo exacto de inicio' },
            endSeconds: { type: 'INTEGER', description: 'Segundo exacto de finalización' },
            hook: { type: 'STRING', description: 'Frase gancho corta para abrir el clip en redes' },
            reason: { type: 'STRING', description: 'Por qué esta parte es interesante o viral' },
            quote: { type: 'STRING', description: 'Frase textual o resumen fiel de lo que ocurre en este segmento' },
            category: { type: 'STRING', description: 'Etiqueta corta de categoría' },
            viralScore: { type: 'INTEGER', description: 'Puntuación entera de 65 a 99 según potencial de retención' },
            caption: { type: 'STRING', description: 'Texto listo para publicar el clip' },
            hashtags: {
              type: 'ARRAY',
              items: { type: 'STRING' },
              description: '3 a 5 hashtags relevantes'
            }
          },
          required: ['title', 'startTime', 'endTime', 'startSeconds', 'endSeconds', 'hook', 'reason', 'category', 'viralScore', 'caption', 'hashtags']
        }
      }
    },
    required: ['videoTitle', 'videoDurationSeconds', 'summary', 'clips']
  };
}

function normalizeClipsResult(parsed, videoId, source = null) {
  const rawClips = Array.isArray(parsed?.clips) ? parsed.clips : [];
  let maxEnd = 0;

  const clips = rawClips.map((c, idx) => {
    const startSec = Number.isFinite(Number(c.startSeconds)) && Number(c.startSeconds) >= 0
      ? Math.round(Number(c.startSeconds))
      : parseTimestampToSeconds(c.startTime);
    let endSec = Number.isFinite(Number(c.endSeconds)) && Number(c.endSeconds) > startSec
      ? Math.round(Number(c.endSeconds))
      : parseTimestampToSeconds(c.endTime);
    if (endSec <= startSec) endSec = startSec + 30;
    if (endSec > maxEnd) maxEnd = endSec;
    let rawScore = Math.round(Number(c.viralScore) || 82);
    // Normalize 1-10 scores returned by lightweight models up to 1-100 scale
    if (rawScore > 0 && rawScore <= 10) rawScore *= 10;
    const score = Math.min(100, Math.max(1, rawScore));
    const hashtags = Array.isArray(c.hashtags)
      ? c.hashtags.map((h) => (String(h).startsWith('#') ? String(h) : `#${String(h).replace(/\s+/g, '')}`)).slice(0, 6)
      : [];
    return {
      id: `clip-${idx + 1}`,
      rank: idx + 1,
      title: String(c.title || `Clip ${idx + 1}`).trim(),
      startSeconds: startSec,
      endSeconds: endSec,
      startTime: formatTime(startSec),
      endTime: formatTime(endSec),
      durationSeconds: endSec - startSec,
      hook: String(c.hook || '').trim(),
      reason: String(c.reason || '').trim(),
      quote: String(c.quote || '').trim(),
      category: String(c.category || 'Destacado').trim(),
      viralScore: score,
      caption: String(c.caption || c.title || '').trim(),
      hashtags,
      youtubeUrl: source && source.type !== 'youtube'
        ? source.canonicalUrl
        : `https://youtu.be/${videoId}?t=${startSec}`
    };
  });

  const reportedDur = Number(parsed?.videoDurationSeconds) || 0;
  // Guard against MMSS mistakenly returned as integer (e.g., 13:17 -> 1317 when clips end near 780)
  const finalDuration = reportedDur > 0 && reportedDur <= Math.max(maxEnd * 1.4, maxEnd + 180)
    ? Math.max(reportedDur, maxEnd)
    : maxEnd;

  const byScore = [...clips].sort((a, b) => b.viralScore - a.viralScore);
  byScore.forEach((clip, i) => {
    clip.rank = i + 1;
  });

  return {
    videoId,
    videoTitle: String(parsed?.videoTitle || '').trim(),
    videoDurationSeconds: finalDuration,
    summary: String(parsed?.summary || '').trim(),
    clips
  };
}

// Read-only public license detection (NO cookies, NO auth bypass)
async function fetchYouTubeLicense(videoId) {
  const unknown = {
    licenseType: 'unknown',
    licenseLabel: 'Licencia no verificada',
    licenseNote: 'Si el video es tuyo, descárgalo gratis desde YouTube Studio y córtalo aquí en tu navegador.'
  };
  try {
    const watchRes = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8'
      },
      signal: AbortSignal.timeout(8000)
    });
    if (!watchRes.ok) return unknown;
    const html = await watchRes.text();
    const isCC = /"simpleText":\s*"(?:Creative Commons Attribution license|Licencia de atribuci[oó]n de Creative Commons)/i.test(html)
      || /creativecommons\.org\/licenses\/by/i.test(html)
      || /"license":\s*"Creative Commons/i.test(html);
    if (isCC) {
      return {
        licenseType: 'creative_commons',
        licenseLabel: 'Creative Commons (CC BY)',
        licenseNote: 'Reutilizable con crédito al autor. Para obtener el archivo MP4 sin infringir los términos de YouTube, pide el original al creador o usa un enlace directo / tu archivo local.'
      };
    }
    if (/"playabilityStatus"/i.test(html)) {
      return {
        licenseType: 'standard',
        licenseLabel: 'Licencia estándar de YouTube',
        licenseNote: 'Descarga permitida solo si es tu propio video (YouTube Studio), si tienes permiso del creador o usando Clips / Remix oficiales de YouTube.'
      };
    }
    return unknown;
  } catch {
    return unknown;
  }
}

// Routes
const DEFAULT_GOOGLE_CLIENT_ID = '350488177332-aqmn19o83uh6clo3siefi68fra7911lg.apps.googleusercontent.com';

app.get('/api/capabilities', async (_req, res) => {
  const caps = await detectCapabilities(false);
  const googleClientId = String(process.env.GOOGLE_CLIENT_ID || DEFAULT_GOOGLE_CLIENT_ID).trim();
  res.json({
    ok: true,
    hasServerGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    googleClientId,
    driveEnabled: Boolean(googleClientId),
    canCutMp4: false,
    canCutDirectMp4: caps.ffmpeg,
    ytdlp: false,
    ffmpeg: caps.ffmpeg,
    ffmpegVersion: caps.ffmpegVersion,
    legalOnly: true,
    models: FREE_MODELS
  });
});

app.get('/api/metadata', async (req, res) => {
  const rawUrl = String(req.query.url || '').trim();
  const source = await resolveVideoSource(rawUrl);
  if (!source) {
    return res.status(400).json({ error: 'Enlace no válido. Pega un enlace público de YouTube, Google Drive o un archivo .mp4 directo.' });
  }

  if (source.type === 'gdrive') {
    return res.json({
      videoId: source.id,
      sourceType: 'gdrive',
      canonicalUrl: source.canonicalUrl,
      title: 'Video de Google Drive listo',
      author: 'Google Drive',
      embeddable: true,
      licenseType: 'direct',
      licenseLabel: 'Archivo directo / propio',
      licenseNote: 'Asegúrate de tener derechos o permiso para editar y reutilizar este video.',
      proxyUrl: `/api/video-proxy?url=${encodeURIComponent(source.canonicalUrl)}`,
      thumbnailUrl: null
    });
  }
  if (source.type === 'direct') {
    let label = 'Video MP4 directo';
    try {
      const u = new URL(source.canonicalUrl);
      const last = u.pathname.split('/').filter(Boolean).pop();
      if (last) label = decodeURIComponent(last).slice(0, 80);
    } catch { /* noop */ }
    return res.json({
      videoId: source.id,
      sourceType: 'direct',
      canonicalUrl: source.canonicalUrl,
      title: label,
      author: 'Enlace directo MP4',
      embeddable: true,
      licenseType: 'direct',
      licenseLabel: 'Enlace MP4 directo',
      licenseNote: 'Verifica que el enlace sea público, propio o libre de derechos (CC / dominio público).',
      proxyUrl: `/api/video-proxy?url=${encodeURIComponent(source.canonicalUrl)}`,
      thumbnailUrl: null
    });
  }

  const videoId = source.id;
  const canonicalUrl = source.canonicalUrl;
  const [oembedResult, license] = await Promise.all([
    fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`, {
      signal: AbortSignal.timeout(7000)
    }).catch(() => null),
    fetchYouTubeLicense(videoId)
  ]);

  try {
    if (!oembedResult || !oembedResult.ok) {
      return res.json({
        videoId,
        sourceType: 'youtube',
        canonicalUrl,
        title: null,
        author: null,
        embeddable: oembedResult ? (oembedResult.status !== 401 && oembedResult.status !== 403) : true,
        ...license,
        thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        thumbnailMaxUrl: `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`
      });
    }
    const data = await oembedResult.json();
    res.json({
      videoId,
      sourceType: 'youtube',
      canonicalUrl,
      title: data.title || null,
      author: data.author_name || null,
      authorUrl: data.author_url || null,
      embeddable: true,
      ...license,
      thumbnailUrl: data.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      thumbnailMaxUrl: `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`
    });
  } catch {
    res.json({
      videoId,
      sourceType: 'youtube',
      canonicalUrl,
      title: null,
      author: null,
      embeddable: true,
      ...license,
      thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      thumbnailMaxUrl: `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`
    });
  }
});

// Streaming proxy for public Google Drive / Dropbox / direct MP4 URLs (enables HTML5 playback & browser ffmpeg.wasm 1-by-1 MP4 cutting)
app.get('/api/video-proxy', async (req, res) => {
  const rawUrl = String(req.query.url || '').trim();
  const source = await resolveVideoSource(rawUrl);
  if (!source || source.type === 'youtube') {
    return res.status(400).json({ error: 'Enlace inválido para descarga directa (usa un enlace público de Google Drive o un archivo .mp4 directo).' });
  }
  try {
    const upstream = await fetchExternalVideoResponse(source, req.headers.range || null);
    const contentType = upstream.headers.get('content-type') || 'video/mp4';
    const contentLength = upstream.headers.get('content-length');
    const contentRange = upstream.headers.get('content-range');
    const acceptRanges = upstream.headers.get('accept-ranges') || 'bytes';

    res.status(upstream.status);
    res.setHeader('Content-Type', contentType.includes('octet-stream') ? 'video/mp4' : contentType);
    if (contentLength) res.setHeader('Content-Length', contentLength);
    if (contentRange) res.setHeader('Content-Range', contentRange);
    res.setHeader('Accept-Ranges', acceptRanges);
    res.setHeader('Cache-Control', 'no-store');

    if (!upstream.body) return res.end();
    const nodeStream = Readable.fromWeb(upstream.body);
    nodeStream.on('error', () => {
      if (!res.headersSent) res.status(502).end();
      else res.end();
    });
    nodeStream.pipe(res);
  } catch (err) {
    res.status(502).json({ error: err.message || 'No se pudo acceder al video.' });
  }
});

async function fetchYouTubeCaptions(videoId) {
  try {
    const watchRes = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8'
      },
      signal: AbortSignal.timeout(12_000)
    });
    if (!watchRes.ok) return null;
    const html = await watchRes.text();
    const match = html.match(/"captions":\s*(\{[\s\S]*?"captionTracks":\s*\[[\s\S]*?\]\s*[\s\S]*?\})\s*,\s*"videoDetails"/);
    if (!match) return null;
    let captionsObj;
    try {
      captionsObj = JSON.parse(match[1]);
    } catch {
      return null;
    }
    const tracks = captionsObj?.playerCaptionsTracklistRenderer?.captionTracks;
    if (!Array.isArray(tracks) || !tracks.length) return null;
    const preferred = tracks.find((t) => /^es/i.test(t.languageCode))
      || tracks.find((t) => /^en/i.test(t.languageCode))
      || tracks[0];
    if (!preferred?.baseUrl) return null;
    const capUrl = preferred.baseUrl.includes('fmt=') ? preferred.baseUrl : `${preferred.baseUrl}&fmt=json3`;
    const capRes = await fetch(capUrl, { signal: AbortSignal.timeout(12_000) });
    if (!capRes.ok) return null;
    const capData = await capRes.json();
    const events = Array.isArray(capData?.events) ? capData.events : [];
    const lines = [];
    for (const ev of events) {
      if (!Array.isArray(ev.segs)) continue;
      const text = ev.segs.map((s) => s.utf8 || '').join('').replace(/\s+/g, ' ').trim();
      if (!text) continue;
      const sec = Math.floor((Number(ev.tStartMs) || 0) / 1000);
      lines.push(`${formatTime(sec)} ${text}`);
    }
    return lines.length >= 3 ? lines.join('\n').slice(0, 120_000) : null;
  } catch {
    return null;
  }
}

async function callGeminiOnce({ apiKey, model, parts, useThinking = true, useSchema = true }) {
  const generationConfig = {};
  if (useSchema) {
    generationConfig.responseMimeType = 'application/json';
    generationConfig.responseSchema = getResponseSchema();
  }
  if (useThinking && GEMINI_4_FAMILY.has(model)) {
    generationConfig.thinkingConfig = { thinkingLevel: 'LOW' };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const apiRes = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey
    },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig
    }),
    signal: AbortSignal.timeout(55_000)
  });

  const rawText = await apiRes.text();
  let json = null;
  try { json = JSON.parse(rawText); } catch { /* noop */ }

  if (!apiRes.ok) {
    const apiMsg = json?.error?.message || rawText.slice(0, 300) || `HTTP ${apiRes.status}`;
    const err = new Error(apiMsg);
    err.status = apiRes.status;
    err.apiMsg = apiMsg;
    throw err;
  }

  const resParts = json?.candidates?.[0]?.content?.parts || [];
  const textPart = resParts.find((p) => typeof p.text === 'string' && !p.thought)?.text
    || resParts.map((p) => p.text || '').join('');
  if (!textPart) {
    const blockReason = json?.promptFeedback?.blockReason || json?.candidates?.[0]?.finishReason || 'respuesta vacía';
    const err = new Error(`Gemini no devolvió clips (${blockReason}).`);
    err.status = 502;
    throw err;
  }

  const cleaned = textPart.replace(/```json\s*/gi, '').replace(/```\s*$/g, '').trim();
  const parsed = JSON.parse(cleaned);
  return { parsed, usage: json?.usageMetadata || null };
}

async function discoverAvailableModels(apiKey) {
  try {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models', {
      headers: { 'x-goog-api-key': apiKey },
      signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) return [];
    const data = await res.json();
    const models = Array.isArray(data?.models) ? data.models : [];
    return models
      .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
      .map((m) => String(m.name || '').replace(/^models\//, ''))
      .filter((name) => /^gemini-/i.test(name) && !/embedding|imagen|veo|tts|live|audio|robotics|nano-banana|lyria|genie/i.test(name));
  } catch {
    return [];
  }
}

app.post('/api/analyze', checkRateLimit, async (req, res) => {
  const {
    url,
    driveFileId,
    driveName,
    driveMimeType,
    apiKey: clientApiKey,
    model: requestedModel = 'gemini-3.5-flash-lite',
    clipCount = 10,
    durationRange = 'medium',
    focus = 'viral',
    language = 'es',
    customInstructions = '',
    transcript = ''
  } = req.body || {};

  // Private Google Drive file chosen via official Google Picker (token forwarded in Authorization header, never stored)
  const authHeader = String(req.headers.authorization || '');
  const driveAccessToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const hasDriveOAuth = Boolean(driveFileId && /^[a-zA-Z0-9_-]{10,}$/.test(String(driveFileId)) && driveAccessToken);

  const source = hasDriveOAuth
    ? {
        type: 'gdrive',
        id: `gdrive_${String(driveFileId).slice(0, 12)}`,
        fileId: String(driveFileId),
        canonicalUrl: `https://drive.google.com/file/d/${encodeURIComponent(String(driveFileId))}/view`,
        downloadUrl: `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(String(driveFileId))}?alt=media`,
        displayName: String(driveName || 'video-drive.mp4').slice(0, 120),
        mimeType: String(driveMimeType || 'video/mp4').split(';')[0].trim().toLowerCase(),
        accessToken: driveAccessToken
      }
    : await resolveVideoSource(url);

  if (!source) {
    return res.status(400).json({ error: 'Pega un enlace válido de Google Drive, un archivo .mp4 directo, YouTube, o conecta tu Google Drive.' });
  }

  const apiKey = (clientApiKey && String(clientApiKey).trim()) || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(400).json({
      error: 'Falta tu API Key de Google Gemini.'
    });
  }

  const safeCount = Math.min(20, Math.max(3, parseInt(clipCount, 10) || 10));
  const preferredModel = String(requestedModel || 'gemini-3.5-flash-lite').trim().replace(/^models\//, '');
  const videoId = source.id;
  const canonicalUrl = source.canonicalUrl;

  const prompt = buildClipsPrompt({
    clipCount: safeCount,
    durationRange,
    focus,
    language,
    customInstructions: String(customInstructions || '').slice(0, 400)
  });

  // Always try the ultra-fast model first on server requests to avoid Cloud Run 504 timeouts
  const modelQueue = [
    'gemini-3.5-flash-lite',
    preferredModel,
    ...FREE_MODELS.map((m) => m.id)
  ].filter((id, idx, arr) => id && arr.indexOf(id) === idx);

  const deadlineAt = Date.now() + 180_000;

  const tryWithQueue = async (parts, modeLabel) => {
    let lastError = null;
    const tried = new Set();
    const queue = [...modelQueue];

    for (let i = 0; i < queue.length; i += 1) {
      if (Date.now() > deadlineAt) break;
      const m = queue[i];
      if (tried.has(m)) continue;
      tried.add(m);
      try {
        const result = await callGeminiOnce({ apiKey, model: m, parts, useThinking: true, useSchema: true });
        return { ...result, model: m, analysisMode: modeLabel };
      } catch (err) {
        lastError = err;
        // Invalid API key: fail immediately
        if (err.status === 400 && /API key/i.test(err.apiMsg || err.message)) {
          throw err;
        }
        // Retry without thinkingConfig if rejected
        if (err.status === 400 && /thinking/i.test(err.apiMsg || err.message)) {
          try {
            const result = await callGeminiOnce({ apiKey, model: m, parts, useThinking: false, useSchema: true });
            return { ...result, model: m, analysisMode: modeLabel };
          } catch (e2) {
            lastError = e2;
          }
        }
        // If 404, try discovering models dynamically once
        if (err.status === 404 && queue.length === modelQueue.length) {
          const found = await discoverAvailableModels(apiKey);
          for (const fm of found) {
            if (!tried.has(fm)) queue.push(fm);
          }
        }
      }
    }
    throw lastError || new Error('Ningún modelo respondió correctamente.');
  };

  let tempFilePath = null;
  let geminiFileName = null;
  try {
    let outcome;
    const cleanTranscript = String(transcript || '').trim();
    if (cleanTranscript.length > 40) {
      const txPrompt = `${prompt}\n\nTRANSCRIPCIÓN REAL CON MARCAS DE TIEMPO DEL VIDEO (${canonicalUrl}):\n${cleanTranscript.slice(0, 120_000)}`;
      outcome = await tryWithQueue([{ text: txPrompt }], 'transcript-manual');
    } else if (source.type === 'gdrive' || source.type === 'direct') {
      // Download video temporarily -> upload to Gemini Files API -> analyze real audio+video
      const videoRes = await fetchExternalVideoResponse(source);
      const contentLength = Number(videoRes.headers.get('content-length') || 0);
      if (contentLength && contentLength > MAX_DIRECT_VIDEO_BYTES) {
        throw new Error('El video supera el límite de 260 MB para análisis en la nube. Comprímelo o usa un archivo más ligero.');
      }
      const rawType = (videoRes.headers.get('content-type') || 'video/mp4').split(';')[0].trim().toLowerCase();
      const mimeType = rawType.startsWith('video/') ? rawType : 'video/mp4';

      const tmpDir = path.join(os.tmpdir(), 'corteai-src');
      fs.mkdirSync(tmpDir, { recursive: true });
      tempFilePath = path.join(tmpDir, `${crypto.randomBytes(6).toString('hex')}.mp4`);

      const writer = fs.createWriteStream(tempFilePath);
      let written = 0;
      const bodyStream = Readable.fromWeb(videoRes.body);
      await new Promise((resolve, reject) => {
        bodyStream.on('data', (chunk) => {
          written += chunk.length;
          if (written > MAX_DIRECT_VIDEO_BYTES) {
            bodyStream.destroy(new Error('El video supera el límite de 260 MB para análisis en la nube.'));
          }
        });
        bodyStream.on('error', reject);
        writer.on('error', reject);
        writer.on('finish', resolve);
        bodyStream.pipe(writer);
      });

      const uploaded = await uploadToGeminiFilesApi(apiKey, tempFilePath, mimeType, `${source.id}.mp4`);
      geminiFileName = uploaded.name;

      outcome = await tryWithQueue([
        { file_data: { file_uri: uploaded.uri, mime_type: mimeType } },
        { text: prompt }
      ], source.type === 'gdrive' ? 'gdrive-direct' : 'mp4-direct');
    } else {
      try {
        outcome = await tryWithQueue([
          { file_data: { file_uri: canonicalUrl } },
          { text: prompt }
        ], 'video-direct');
      } catch (videoErr) {
        if (videoErr.status === 400 && /API key/i.test(videoErr.apiMsg || videoErr.message)) {
          throw videoErr;
        }
        // Automatic link-only fallback: fetch YouTube captions and analyze via Gemini text
        const autoCaptions = await fetchYouTubeCaptions(videoId);
        if (!autoCaptions) throw videoErr;
        const capPrompt = `${prompt}\n\nTRANSCRIPCIÓN AUTOMÁTICA REAL CON MARCAS DE TIEMPO DEL VIDEO (${canonicalUrl}):\n${autoCaptions}`;
        outcome = await tryWithQueue([{ text: capPrompt }], 'transcript-auto');
      }
    }

    const normalized = normalizeClipsResult(outcome.parsed, videoId, source);
    res.json({
      ok: true,
      sourceType: hasDriveOAuth ? 'gdrive-oauth' : source.type,
      driveFileId: hasDriveOAuth ? source.fileId : null,
      canonicalUrl,
      proxyUrl: (source.type === 'youtube' || hasDriveOAuth) ? null : `/api/video-proxy?url=${encodeURIComponent(canonicalUrl)}`,
      model: outcome.model,
      analysisMode: outcome.analysisMode,
      usage: outcome.usage,
      ...normalized
    });
  } catch (err) {
    const apiMsg = err.apiMsg || err.message || 'Error desconocido';
    let friendly = apiMsg;
    if (err.status === 400 && /API key/i.test(apiMsg)) {
      friendly = 'La API Key de Google no es válida. Revísala en Google AI Studio (aistudio.google.com/apikey).';
    } else if (err.status === 429) {
      friendly = 'Todos los modelos gratuitos alcanzaron su límite temporal (429). Espera ~30 segundos e intenta de nuevo.';
    } else if (err.status === 503) {
      friendly = 'Los modelos gratuitos están con alta demanda (503). Intenta de nuevo en unos segundos.';
    } else if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      friendly = 'El análisis tardó demasiado tiempo. Intenta de nuevo o prueba con un video más corto.';
    }
    res.status(err.status && err.status >= 400 && err.status < 600 ? err.status : 500).json({
      error: friendly,
      details: apiMsg
    });
  } finally {
    if (tempFilePath) fs.unlink(tempFilePath, () => {});
    if (geminiFileName) deleteGeminiFile(apiKey, geminiFileName);
  }
});

// Shared helper to run Gemini model fallback queue
async function analyzeGeminiPartsWithQueue({ apiKey, preferredModel, parts, modeLabel }) {
  const modelQueue = [
    'gemini-3.5-flash-lite',
    preferredModel,
    ...FREE_MODELS.map((m) => m.id)
  ].filter((id, idx, arr) => id && arr.indexOf(id) === idx);
  const deadlineAt = Date.now() + 180_000;
  let lastError = null;
  const tried = new Set();
  const queue = [...modelQueue];

  for (let i = 0; i < queue.length; i += 1) {
    if (Date.now() > deadlineAt) break;
    const m = queue[i];
    if (tried.has(m)) continue;
    tried.add(m);
    try {
      const result = await callGeminiOnce({ apiKey, model: m, parts, useThinking: true, useSchema: true });
      return { ...result, model: m, analysisMode: modeLabel };
    } catch (err) {
      lastError = err;
      if (err.status === 400 && /API key/i.test(err.apiMsg || err.message)) throw err;
      if (err.status === 400 && /thinking/i.test(err.apiMsg || err.message)) {
        try {
          const result = await callGeminiOnce({ apiKey, model: m, parts, useThinking: false, useSchema: true });
          return { ...result, model: m, analysisMode: modeLabel };
        } catch (e2) {
          lastError = e2;
        }
      }
      if (err.status === 404 && queue.length === modelQueue.length) {
        const found = await discoverAvailableModels(apiKey);
        for (const fm of found) {
          if (!tried.has(fm)) queue.push(fm);
        }
      }
    }
  }
  throw lastError || new Error('Ningún modelo respondió correctamente.');
}

// Streaming local video upload endpoint (zero extra deps — works for MP4/WebM/MOV files straight from phone/PC)
app.post('/api/analyze-upload', checkRateLimit, async (req, res) => {
  const apiKey = String(req.headers['x-gemini-key'] || '').trim() || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(400).json({ error: 'Falta tu API Key de Google Gemini.' });
  }
  const fileName = String(req.query.fileName || 'video.mp4').slice(0, 120);
  const safeCount = Math.min(20, Math.max(3, parseInt(req.query.clipCount, 10) || 10));
  const durationRange = String(req.query.durationRange || 'medium');
  const focus = String(req.query.focus || 'viral');
  const language = String(req.query.language || 'es');
  const customInstructions = String(req.query.customInstructions || '').slice(0, 400);
  const preferredModel = String(req.query.model || 'gemini-3.5-flash-lite').trim().replace(/^models\//, '');
  const rawType = String(req.headers['content-type'] || 'video/mp4').split(';')[0].trim().toLowerCase();
  const mimeType = rawType.startsWith('video/') ? rawType : 'video/mp4';

  const contentLength = Number(req.headers['content-length'] || 0);
  if (contentLength && contentLength > MAX_DIRECT_VIDEO_BYTES) {
    return res.status(413).json({ error: 'El video supera el límite de 260 MB. Comprímelo o usa Google Drive.' });
  }

  const tmpDir = path.join(os.tmpdir(), 'corteai-src');
  fs.mkdirSync(tmpDir, { recursive: true });
  const tempFilePath = path.join(tmpDir, `${crypto.randomBytes(6).toString('hex')}.mp4`);
  let geminiFileName = null;

  try {
    const writer = fs.createWriteStream(tempFilePath);
    let written = 0;
    await new Promise((resolve, reject) => {
      req.on('data', (chunk) => {
        written += chunk.length;
        if (written > MAX_DIRECT_VIDEO_BYTES) {
          req.destroy(new Error('El video supera el límite de 260 MB.'));
        }
      });
      req.on('error', reject);
      writer.on('error', reject);
      writer.on('finish', resolve);
      req.pipe(writer);
    });

    if (written < 1024) {
      return res.status(400).json({ error: 'El archivo de video está vacío o no es válido.' });
    }

    const uploaded = await uploadToGeminiFilesApi(apiKey, tempFilePath, mimeType, fileName);
    geminiFileName = uploaded.name;

    const prompt = buildClipsPrompt({ clipCount: safeCount, durationRange, focus, language, customInstructions });
    const outcome = await analyzeGeminiPartsWithQueue({
      apiKey,
      preferredModel,
      parts: [
        { file_data: { file_uri: uploaded.uri, mime_type: mimeType } },
        { text: prompt }
      ],
      modeLabel: 'local-upload'
    });

    const videoId = `local_${crypto.createHash('sha1').update(fileName + Date.now()).digest('hex').slice(0, 10)}`;
    const normalized = normalizeClipsResult(outcome.parsed, videoId, { type: 'local', canonicalUrl: '' });
    res.json({
      ok: true,
      sourceType: 'local',
      canonicalUrl: '',
      proxyUrl: null,
      videoTitle: fileName.replace(/\.(mp4|webm|mov|mkv)$/i, ''),
      model: outcome.model,
      analysisMode: outcome.analysisMode,
      usage: outcome.usage,
      ...normalized
    });
  } catch (err) {
    res.status(err.status && err.status >= 400 && err.status < 600 ? err.status : 500).json({
      error: err.apiMsg || err.message || 'No se pudo analizar el video subido.'
    });
  } finally {
    fs.unlink(tempFilePath, () => {});
    if (geminiFileName) deleteGeminiFile(apiKey, geminiFileName);
  }
});

// Create resumable Gemini Files API upload URL for large local videos (>25 MB, avoids Cloud Run 32 MB request limit)
app.post('/api/upload-session', checkRateLimit, async (req, res) => {
  const apiKey = String(req.headers['x-gemini-key'] || '').trim() || process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(400).json({ error: 'Falta tu API Key de Google Gemini.' });
  const { fileName = 'video.mp4', mimeType = 'video/mp4', size = 0 } = req.body || {};
  const safeSize = Math.max(0, Number(size) || 0);
  if (!safeSize || safeSize > MAX_DIRECT_VIDEO_BYTES) {
    return res.status(400).json({ error: 'Tamaño de video no válido (máx 260 MB).' });
  }
  const safeMime = String(mimeType).startsWith('video/') ? String(mimeType).split(';')[0].trim() : 'video/mp4';
  try {
    const startRes = await fetch('https://generativelanguage.googleapis.com/upload/v1beta/files', {
      method: 'POST',
      headers: {
        'x-goog-api-key': apiKey,
        'X-Goog-Upload-Protocol': 'resumable',
        'X-Goog-Upload-Command': 'start',
        'X-Goog-Upload-Header-Content-Length': String(safeSize),
        'X-Goog-Upload-Header-Content-Type': safeMime,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ file: { display_name: String(fileName).slice(0, 120) } }),
      signal: AbortSignal.timeout(20_000)
    });
    if (!startRes.ok) {
      return res.status(startRes.status).json({ error: `No se pudo iniciar la subida (HTTP ${startRes.status}).` });
    }
    const uploadUrl = startRes.headers.get('x-goog-upload-url');
    if (!uploadUrl) return res.status(502).json({ error: 'No se recibió URL de subida.' });
    res.json({ ok: true, uploadUrl, mimeType: safeMime });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Error iniciando subida.' });
  }
});

// Analyze an already-uploaded Gemini Files API file URI (from resumable browser upload)
app.post('/api/analyze-file-uri', checkRateLimit, async (req, res) => {
  const apiKey = String(req.headers['x-gemini-key'] || '').trim() || process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(400).json({ error: 'Falta tu API Key de Google Gemini.' });
  const {
    fileUri = '',
    fileName = 'video.mp4',
    geminiName = '',
    mimeType = 'video/mp4',
    model: requestedModel = 'gemini-3.5-flash-lite',
    clipCount = 10,
    durationRange = 'medium',
    focus = 'viral',
    language = 'es',
    customInstructions = ''
  } = req.body || {};

  if (!String(fileUri).startsWith('https://generativelanguage.googleapis.com/v1beta/files/')) {
    return res.status(400).json({ error: 'Referencia de video no válida.' });
  }
  const safeName = String(geminiName || '').startsWith('files/') ? String(geminiName) : '';
  const safeMime = String(mimeType).startsWith('video/') ? String(mimeType).split(';')[0].trim() : 'video/mp4';

  try {
    if (safeName) {
      const pollStart = Date.now();
      let state = 'PROCESSING';
      while (state === 'PROCESSING' && Date.now() - pollStart < 75_000) {
        const checkRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/${safeName}`, {
          headers: { 'x-goog-api-key': apiKey },
          signal: AbortSignal.timeout(15_000)
        });
        if (checkRes.ok) {
          const obj = await checkRes.json();
          state = obj?.state || 'ACTIVE';
          if (state === 'FAILED') throw new Error('Gemini no pudo procesar este archivo de video.');
        } else {
          break;
        }
        if (state === 'PROCESSING') await new Promise((r) => setTimeout(r, 2500));
      }
    }

    const prompt = buildClipsPrompt({
      clipCount: Math.min(20, Math.max(3, parseInt(clipCount, 10) || 10)),
      durationRange,
      focus,
      language,
      customInstructions: String(customInstructions || '').slice(0, 400)
    });
    const preferredModel = String(requestedModel || 'gemini-3.5-flash-lite').trim().replace(/^models\//, '');
    const outcome = await analyzeGeminiPartsWithQueue({
      apiKey,
      preferredModel,
      parts: [
        { file_data: { file_uri: fileUri, mime_type: safeMime } },
        { text: prompt }
      ],
      modeLabel: 'local-upload'
    });
    const videoId = `local_${crypto.createHash('sha1').update(fileName + Date.now()).digest('hex').slice(0, 10)}`;
    const normalized = normalizeClipsResult(outcome.parsed, videoId, { type: 'local', canonicalUrl: '' });
    res.json({
      ok: true,
      sourceType: 'local',
      canonicalUrl: '',
      proxyUrl: null,
      videoTitle: String(fileName).replace(/\.(mp4|webm|mov|mkv)$/i, ''),
      model: outcome.model,
      analysisMode: outcome.analysisMode,
      usage: outcome.usage,
      ...normalized
    });
  } catch (err) {
    res.status(err.status && err.status >= 400 && err.status < 600 ? err.status : 500).json({
      error: err.apiMsg || err.message || 'No se pudo analizar el video.'
    });
  } finally {
    if (safeName) deleteGeminiFile(apiKey, safeName);
  }
});

// Legal MP4 cutting endpoint (only for authorized direct MP4 / Google Drive links — no YouTube scraping or cookies)
app.post('/api/cut-clip', async (req, res) => {
  const { url, startSeconds, endSeconds, title = 'clip', aspect = '16:9' } = req.body || {};
  const source = await resolveVideoSource(url);
  if (!source) {
    return res.status(400).json({ error: 'Enlace de video no válido.' });
  }
  if (source.type === 'youtube') {
    return res.status(403).json({
      error: 'CorteAI no descarga videos directamente desde YouTube para respetar sus Términos de Servicio y no requerir cookies ni pagos. Si el video es tuyo, descárgalo gratis desde YouTube Studio y córtalo aquí en el navegador; o usa un enlace directo MP4 / Google Drive / fuente Creative Commons.',
      legalOnly: true
    });
  }

  const caps = await detectCapabilities(false);
  if (!caps.ffmpeg) {
    return res.status(501).json({
      error: 'Este servidor no tiene ffmpeg instalado; usa el cortador MP4 integrado en el navegador (gratis y sin subir nada).',
      missing: { ffmpeg: true },
      canCutDirectMp4: false
    });
  }

  const start = Math.max(0, Math.round(Number(startSeconds) || 0));
  const end = Math.max(start + 1, Math.round(Number(endSeconds) || start + 30));
  if (end - start > 300) {
    return res.status(400).json({ error: 'El clip no puede superar los 5 minutos (300 segundos).' });
  }
  const duration = Math.max(1, end - start);

  const jobId = crypto.randomBytes(6).toString('hex');
  const tmpDir = path.join(os.tmpdir(), 'corteai-clips');
  fs.mkdirSync(tmpDir, { recursive: true });
  const srcFile = path.join(tmpDir, `${jobId}-src.mp4`);
  const finalFile = path.join(tmpDir, `${jobId}-final.mp4`);
  const slug = sanitizeFileSlug(title);
  const downloadName = `${slug}_${formatTime(start).replace(/:/g, '-')}_${aspect === '9:16' ? 'vertical' : '16x9'}.mp4`;

  const cleanup = () => {
    for (const f of [srcFile, finalFile]) {
      fs.unlink(f, () => {});
    }
  };

  try {
    const videoRes = await fetchExternalVideoResponse(source);
    const contentLength = Number(videoRes.headers.get('content-length') || 0);
    if (contentLength && contentLength > MAX_DIRECT_VIDEO_BYTES) {
      cleanup();
      return res.status(413).json({ error: 'El video supera el límite de 260 MB en el servidor. Usa el cortador local del navegador.' });
    }
    const writer = fs.createWriteStream(srcFile);
    let written = 0;
    const bodyStream = Readable.fromWeb(videoRes.body);
    await new Promise((resolve, reject) => {
      bodyStream.on('data', (chunk) => {
        written += chunk.length;
        if (written > MAX_DIRECT_VIDEO_BYTES) {
          bodyStream.destroy(new Error('El video supera el límite de 260 MB en el servidor.'));
        }
      });
      bodyStream.on('error', reject);
      writer.on('error', reject);
      writer.on('finish', resolve);
      bodyStream.pipe(writer);
    });

    const args = aspect === '9:16'
      ? [
          '-y',
          '-ss', formatFfmpegTime(start),
          '-i', srcFile,
          '-t', String(duration),
          '-vf', "crop='min(iw,ih*9/16)':'min(ih,iw*16/9)',scale=1080:1920",
          '-c:v', 'libx264',
          '-preset', 'veryfast',
          '-crf', '22',
          '-c:a', 'aac',
          '-b:a', '128k',
          '-movflags', '+faststart',
          finalFile
        ]
      : [
          '-y',
          '-ss', formatFfmpegTime(start),
          '-i', srcFile,
          '-t', String(duration),
          '-c', 'copy',
          '-avoid_negative_ts', 'make_zero',
          '-movflags', '+faststart',
          finalFile
        ];

    await execFileAsync('ffmpeg', args, { timeout: 120_000 });

    if (!fs.existsSync(finalFile)) {
      cleanup();
      return res.status(500).json({ error: 'No se pudo generar el archivo MP4.' });
    }

    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
    const stream = fs.createReadStream(finalFile);
    stream.on('close', cleanup);
    stream.on('error', () => {
      cleanup();
      if (!res.headersSent) res.status(500).end();
    });
    stream.pipe(res);
  } catch (err) {
    cleanup();
    res.status(500).json({
      error: 'No se pudo cortar este enlace MP4 en el servidor. Prueba usando el cortador integrado en tu navegador.',
      details: String(err.stderr || err.message || '').slice(0, 300)
    });
  }
});

// Fallback SPA route
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`CorteAI listo en http://localhost:${PORT}`);
});
