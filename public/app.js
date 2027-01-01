(() => {
  'use strict';

  const STORAGE_KEY_API = 'corteai_gemini_api_key';
  const STORAGE_KEY_MODEL = 'corteai_gemini_model';

  const FREE_MODEL_IDS = [
    'gemini-3.5-flash-lite',
    'gemini-4-hydrogen',
    'gemini-3.8-flash',
    'gemini-helium'
  ];
  const GEMINI_4_FAMILY = new Set(['gemini-helium', 'gemini-4-hydrogen']);

  // Live Cloud Run backend URL (so GitHub Pages visitors don't need an API key)
  const DEFAULT_BACKEND_URL = 'https://corteai-350488177332.us-west2.run.app';

  // Public Google OAuth Web Client ID (non-secret) & Picker least-privilege scopes
  const DEFAULT_GOOGLE_CLIENT_ID = '350488177332-aqmn19o83uh6clo3siefi68fra7911lg.apps.googleusercontent.com';
  const DRIVE_SCOPES = [
    'https://www.googleapis.com/auth/drive.file',
    'https://www.googleapis.com/auth/drive.metadata.readonly'
  ];

  // Detect static hosting (e.g. GitHub Pages)
  const IS_STATIC_HOST = /\.github\.io$/i.test(location.hostname) || location.protocol === 'file:';
  const API_BASE = IS_STATIC_HOST ? DEFAULT_BACKEND_URL.replace(/\/+$/, '') : '';
  const apiUrl = (path) => `${API_BASE}${path}`;

  // Verified Creative Commons public video (Big Buck Bunny 10:34) for UI preview
  const DEMO_VIDEO = {
    videoId: 'aqz-KE-bpKQ',
    videoTitle: 'Big Buck Bunny 60fps 4K (Vista previa de demostración)',
    videoDurationSeconds: 634,
    summary: 'Ejemplo ilustrativo sobre un video real público de YouTube para probar el reproductor de clips, el recorte fino y las opciones legales de descarga.',
    licenseType: 'creative_commons',
    licenseLabel: 'Creative Commons (CC BY 3.0)',
    licenseNote: 'Big Buck Bunny tiene licencia CC BY 3.0 (© Blender Foundation). Puedes reutilizarlo dando crédito al autor.',
    isDemo: true,
    clips: [
      {
        title: 'El despertar tranquilo en el bosque',
        startSeconds: 22,
        endSeconds: 58,
        hook: 'Todo parece en paz... hasta que aparece el protagonista.',
        reason: 'Establece el escenario y presenta visualmente el contraste del corto.',
        quote: 'Escena de apertura donde el bosque cobra vida y sale Bunny de su madriguera.',
        category: 'Gancho',
        viralScore: 86,
        caption: 'Así comienza una de las animaciones libres más famosas de internet.',
        hashtags: ['#Animacion', '#Cortometraje', '#BigBuckBunny']
      },
      {
        title: 'Encuentro con la mariposa',
        startSeconds: 70,
        endSeconds: 105,
        hook: 'Un momento tierno que dura muy poco.',
        reason: 'Ritmo suave con un remate visual perfecto para captar atención.',
        quote: 'Bunny huele flores y sigue a una mariposa por el prado.',
        category: 'Historia',
        viralScore: 82,
        caption: 'Cuando la calma del bosque se vuelve pura comedia.',
        hashtags: ['#HumorVisual', '#Corto', '#Animacion3D']
      },
      {
        title: 'Entran en escena las tres ardillas',
        startSeconds: 122,
        endSeconds: 162,
        hook: 'Los tres personajes que arruinarán un día perfecto.',
        reason: 'Presentación clara de los antagonistas con expresiones cómicas.',
        quote: 'El trío travieso aparece sobre las ramas observando al conejo.',
        category: 'Humor',
        viralScore: 91,
        caption: 'Siempre hay alguien listo para molestar.',
        hashtags: ['#Comedia', '#Ardillas', '#Clips']
      },
      {
        title: 'La broma de la manzana',
        startSeconds: 175,
        endSeconds: 215,
        hook: 'Lo que empieza como una pequeña broma escala rápido.',
        reason: 'Acción rápida, reacción inmediata y gran claridad sin diálogo.',
        quote: 'Las ardillas lanzan frutas y provocan una reacción inesperada.',
        category: 'Reacción',
        viralScore: 94,
        caption: 'El instante exacto en que todo se salió de control.',
        hashtags: ['#Reaccion', '#Humor', '#Viral']
      },
      {
        title: 'El accidente con la mariposa',
        startSeconds: 235,
        endSeconds: 274,
        hook: 'Aquí es donde el protagonista pierde la paciencia.',
        reason: 'Punto de giro narrativo central con fuerte impacto emocional.',
        quote: 'La provocación cruza el límite y cambia el tono de la historia.',
        category: 'Momento clave',
        viralScore: 96,
        caption: 'El giro que nadie esperaba en un corto tan tranquilo.',
        hashtags: ['#PlotTwist', '#MomentoClave', '#Animacion']
      },
      {
        title: 'Construyendo el plan de venganza',
        startSeconds: 300,
        endSeconds: 342,
        hook: 'Nunca subestimes la paciencia de alguien callado.',
        reason: 'Montaje rápido ideal para formato vertical 9:16.',
        quote: 'Bunny prepara trampas ingeniosas usando el propio bosque.',
        category: 'Gancho',
        viralScore: 93,
        caption: 'Ingeniería natural nivel experto.',
        hashtags: ['#Creatividad', '#PlanMaestro', '#Shorts']
      },
      {
        title: 'Primera trampa en el tronco',
        startSeconds: 365,
        endSeconds: 405,
        hook: 'El primer intento sale exactamente como planeó.',
        reason: 'Tensión y recompensa en menos de 40 segundos.',
        quote: 'Una de las ardillas cae directamente en la trampa preparada.',
        category: 'Humor',
        viralScore: 90,
        caption: 'Karma instantáneo en versión animada.',
        hashtags: ['#Karma', '#Humor', '#ClipsVirales']
      },
      {
        title: 'Persecución por los árboles',
        startSeconds: 425,
        endSeconds: 470,
        hook: 'Ritmo acelerado y cámara dinámica entre las ramas.',
        reason: 'Alta energía visual ideal para retención en redes.',
        quote: 'La persecución se vuelve más caótica con cada segundo.',
        category: 'Momento clave',
        viralScore: 92,
        caption: 'Uno de los tramos con más ritmo de todo el corto.',
        hashtags: ['#Accion', '#60fps', '#Animacion']
      },
      {
        title: 'El despegue de la ardilla voladora',
        startSeconds: 492,
        endSeconds: 536,
        hook: 'Cuando el plan funciona demasiado bien.',
        reason: 'Clímax cómico memorable y fácil de compartir.',
        quote: 'El contragolpe final lanza a la ardilla por los aires.',
        category: 'Reacción',
        viralScore: 98,
        caption: 'El pico máximo de todo el video.',
        hashtags: ['#Epico', '#Climax', '#Viral']
      },
      {
        title: 'El cierre con sorpresa final',
        startSeconds: 560,
        endSeconds: 605,
        hook: 'Quédate hasta los últimos segundos.',
        reason: 'Desenlace redondo con humor clásico.',
        quote: 'La calma regresa al bosque con una última broma inesperada.',
        category: 'Dato clave',
        viralScore: 88,
        caption: 'Un final impecable para cerrar la historia.',
        hashtags: ['#Final', '#Clasico', '#BigBuckBunny']
      }
    ]
  };

  const state = {
    apiKey: localStorage.getItem(STORAGE_KEY_API) || '',
    model: localStorage.getItem(STORAGE_KEY_MODEL) || 'gemini-3.5-flash-lite',
    hasBackend: false,
    hasServerGeminiKey: false,
    googleClientId: DEFAULT_GOOGLE_CLIENT_ID,
    canCutMp4: false,
    canCutDirectMp4: false,
    embeddable: true,
    sourceType: 'youtube',
    driveFileId: null,
    driveFileName: '',
    localBlobUrl: null,
    localFile: null,
    licenseType: 'unknown',
    licenseLabel: '',
    licenseNote: '',
    proxyUrl: null,
    cachedSourceUrl: null,
    cachedSourceBytes: null,
    videoId: null,
    canonicalUrl: '',
    videoTitle: '',
    videoAuthor: '',
    videoDurationSeconds: 0,
    summary: '',
    isDemo: false,
    clips: [],
    activeClipId: null,
    selectedIds: new Set(),
    sortBy: 'score',
    categoryFilter: 'ALL',
    loopClip: true,
    aspect: '16:9',
    ytPlayer: null,
    ytApiReady: false,
    playerReady: false,
    isPlaying: false,
    pollTimer: null,
    elapsedTimer: null
  };

  const $ = (id) => document.getElementById(id);

  const els = {
    form: $('analyze-form'),
    urlInput: $('youtube-url'),
    btnClearUrl: $('btn-clear-url'),
    btnAnalyze: $('btn-analyze'),
    optCount: $('opt-count'),
    optDuration: $('opt-duration'),
    optFocus: $('opt-focus'),
    optLang: $('opt-lang'),
    optCustom: $('opt-custom'),
    optAutoDownload: $('opt-auto-download'),
    optTranscript: $('opt-transcript'),
    transcriptWrap: $('transcript-wrap'),
    btnCloseTranscript: $('btn-close-transcript'),
    btnToggleCustom: $('btn-toggle-custom'),
    customPromptWrap: $('custom-prompt-wrap'),
    sourcePreview: $('source-preview'),
    sourceThumb: $('source-thumb'),
    sourceAuthor: $('source-author'),
    sourceTitle: $('source-title'),
    sourceId: $('source-id'),
    alertBar: $('alert-bar'),
    alertText: $('alert-text'),
    alertActions: $('alert-actions'),
    btnAlertKey: $('btn-alert-key'),
    btnAlertTranscript: $('btn-alert-transcript'),
    alertClose: $('alert-close'),
    analyzingPanel: $('analyzing-panel'),
    analyzingTitle: $('analyzing-title'),
    analyzingSub: $('analyzing-sub'),
    elapsedTimer: $('elapsed-timer'),
    emptyGuide: $('empty-guide'),
    btnLoadDemo: $('btn-load-demo'),
    composer: document.querySelector('.composer'),
    heroCopy: $('hero-copy'),
    studio: $('studio'),
    resultModeTag: $('result-mode-tag'),
    resultVideoTitle: $('result-video-title'),
    resultVideoSummary: $('result-video-summary'),
    statCount: $('stat-count'),
    statDuration: $('stat-duration'),
    statSelected: $('stat-selected'),
    playerShell: $('player-shell'),
    html5Player: $('html5-player'),
    overlayClipNum: $('overlay-clip-num'),
    overlayClipTime: $('overlay-clip-time'),
    timeCurrent: $('time-current'),
    timeClipDuration: $('time-clip-duration'),
    playbackStateLabel: $('playback-state-label'),
    clipProgressTrack: $('clip-progress-track'),
    clipProgressFill: $('clip-progress-fill'),
    btnPrevClip: $('btn-prev-clip'),
    btnNextClip: $('btn-next-clip'),
    btnPlayToggle: $('btn-play-toggle'),
    iconPlay: $('icon-play'),
    iconPause: $('icon-pause'),
    playToggleLabel: $('play-toggle-label'),
    btnLoopToggle: $('btn-loop-toggle'),
    timelineTotalLabel: $('timeline-total-label'),
    timelineTrack: $('timeline-track'),
    inspCategory: $('insp-category'),
    inspScore: $('insp-score'),
    inspDuration: $('insp-duration'),
    inspTitle: $('insp-title'),
    trimStartVal: $('trim-start-val'),
    trimEndVal: $('trim-end-val'),
    inspHookBlock: $('insp-hook-block'),
    inspHook: $('insp-hook'),
    inspQuoteBlock: $('insp-quote-block'),
    inspQuote: $('insp-quote'),
    inspReason: $('insp-reason'),
    inspCaption: $('insp-caption'),
    inspHashtags: $('insp-hashtags'),
    btnCopyCaption: $('btn-copy-caption'),
    btnDownloadMp4: $('btn-download-mp4'),
    btnDownloadMp4Label: $('btn-download-mp4-label'),
    btnCopyYtLink: $('btn-copy-yt-link'),
    btnOpenYt: $('btn-open-yt'),
    chkSelectAll: $('chk-select-all'),
    filterCategory: $('filter-category'),
    clipsList: $('clips-list'),
    dlProgressBox: $('dl-progress-box'),
    dlProgressText: $('dl-progress-text'),
    dlProgressFill: $('dl-progress-fill'),
    btnDownloadAll: $('btn-download-all'),
    btnDownloadAllLabel: $('btn-download-all-label'),
    btnTopDownloadAll: $('btn-top-download-all'),
    btnTopDownloadAllLabel: $('btn-top-download-all-label'),
    btnBatchScript: $('btn-batch-script'),
    btnExportOpen: $('btn-export-open'),
    btnKeyOpen: $('btn-key-open'),
    keyStatusDot: $('key-status-dot'),
    keyStatusLabel: $('key-status-label'),
    modalKey: $('modal-key'),
    inputApiKey: $('input-api-key'),
    btnToggleKeyVis: $('btn-toggle-key-vis'),
    serverKeyHint: $('server-key-hint'),
    selectModel: $('select-model'),
    btnClearKey: $('btn-clear-key'),
    btnSaveKey: $('btn-save-key'),
    modalExport: $('modal-export'),
    mp4StatusBanner: $('mp4-status-banner'),
    mp4StatusTitle: $('mp4-status-title'),
    mp4StatusDesc: $('mp4-status-desc'),
    cmdClipName: $('cmd-clip-name'),
    cmdAspect: $('cmd-aspect'),
    singleCmdOutput: $('single-cmd-output'),
    btnCopySingleCmd: $('btn-copy-single-cmd'),
    localMp4Input: $('local-mp4-input'),
    localCutterAspect: $('local-cutter-aspect'),
    localCutterLabel: $('local-cutter-label'),
    wasmProgressBox: $('wasm-progress-box'),
    wasmProgressText: $('wasm-progress-text'),
    wasmProgressFill: $('wasm-progress-fill'),
    btnOpenYtRemix: $('btn-open-yt-remix'),
    btnCopyCredit: $('btn-copy-credit'),
    btnConnectDrive: $('btn-connect-drive'),
    btnConnectDriveLabel: $('btn-connect-drive-label'),
    btnDisconnectDrive: $('btn-disconnect-drive'),
    btnModalConnectDrive: $('btn-modal-connect-drive'),
    btnModalConnectDriveLabel: $('btn-modal-connect-drive-label'),
    modalDriveStatus: $('modal-drive-status'),
    heroMp4Input: $('hero-mp4-input'),
    btnSaveToDrive: $('btn-save-to-drive'),
    modalDriveConfirm: $('modal-drive-confirm'),
    driveConfirmSummary: $('drive-confirm-summary'),
    driveConfirmAction: $('drive-confirm-action'),
    driveConfirmCount: $('drive-confirm-count'),
    driveConfirmList: $('drive-confirm-list'),
    btnConfirmDriveUpload: $('btn-confirm-drive-upload'),
    btnDlSh: $('btn-dl-sh'),
    btnDlBat: $('btn-dl-bat'),
    btnDlChapters: $('btn-dl-chapters'),
    btnDlCsv: $('btn-dl-csv'),
    btnDlJson: $('btn-dl-json'),
    btnCopyAllLinks: $('btn-copy-all-links'),
    toast: $('toast')
  };

  // Utilities
  function extractYouTubeId(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return null;
    const trimmed = rawUrl.trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
    try {
      const u = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
      const host = u.hostname.replace(/^www\./, '').toLowerCase();
      if (host === 'youtu.be') {
        const id = u.pathname.split('/').filter(Boolean)[0];
        return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
      }
      if (['youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com'].includes(host)) {
        const v = u.searchParams.get('v');
        if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
        const parts = u.pathname.split('/').filter(Boolean);
        for (const m of ['shorts', 'embed', 'live', 'v', 'clip']) {
          const i = parts.indexOf(m);
          if (i !== -1 && parts[i + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[i + 1])) return parts[i + 1];
        }
      }
    } catch {
      const match = trimmed.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([a-zA-Z0-9_-]{11})/);
      if (match) return match[1];
    }
    return null;
  }

  function extractGoogleDriveId(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return null;
    try {
      const u = new URL(rawUrl.trim().startsWith('http') ? rawUrl.trim() : `https://${rawUrl.trim()}`);
      if (!['drive.google.com', 'docs.google.com', 'drive.usercontent.google.com'].includes(u.hostname.toLowerCase())) {
        return null;
      }
      const idParam = u.searchParams.get('id');
      if (idParam && /^[a-zA-Z0-9_-]{10,}$/.test(idParam)) return idParam;
      const m = u.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/) || u.pathname.match(/\/d\/([a-zA-Z0-9_-]{10,})/);
      return m ? m[1] : null;
    } catch {
      return null;
    }
  }

  function detectVideoSource(rawUrl) {
    const trimmed = String(rawUrl || '').trim();
    if (!trimmed) return null;
    const ytId = extractYouTubeId(trimmed);
    if (ytId) return { type: 'youtube', id: ytId };
    const driveId = extractGoogleDriveId(trimmed);
    if (driveId) return { type: 'gdrive', id: `gdrive_${driveId.slice(0, 12)}` };
    if (/^https?:\/\/.+/i.test(trimmed)) return { type: 'direct', id: 'direct' };
    return null;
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
    const s = Math.max(0, Math.round(Number(totalSeconds) || 0));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    if (hrs > 0) return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function formatFfmpegTime(totalSeconds) {
    const s = Math.max(0, Math.round(Number(totalSeconds) || 0));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function slugify(str) {
    return String(str || 'clip')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 44) || 'clip';
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  let toastTimer = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 2800);
  }

  function showAlert(msg, { showRecovery = false, showKeyBtn = false } = {}) {
    els.alertText.textContent = msg;
    els.alertActions.hidden = !(showRecovery || showKeyBtn);
    els.btnAlertKey.hidden = !showKeyBtn;
    els.btnAlertTranscript.hidden = !showRecovery;
    els.alertBar.hidden = false;
  }

  function hideAlert() {
    els.alertBar.hidden = true;
  }

  function openModal(el) { el.hidden = false; }
  function closeModal(el) { el.hidden = true; }

  function updateKeyIndicator() {
    if (state.hasServerGeminiKey) {
      els.btnKeyOpen.hidden = true;
      els.serverKeyHint.hidden = false;
      return;
    }
    const configured = Boolean(state.apiKey);
    els.btnKeyOpen.hidden = false;
    els.keyStatusDot.classList.toggle('ready', configured);
    els.keyStatusLabel.textContent = configured ? 'API conectada' : 'Configurar API';
    els.serverKeyHint.hidden = true;
  }

  async function copyText(text, successMsg = 'Copiado al portapapeles') {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast(successMsg);
    }
  }

  function downloadFile(filename, content, mime = 'text/plain;charset=utf-8') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Dual-mode Gemini API helpers (works directly in browser on GitHub Pages!)
  function buildClipsPrompt({ clipCount, durationRange, focus, language, customInstructions }) {
    const focusMap = {
      viral: 'los momentos más virales, impactantes, memorables o con mayor retención para TikTok, Reels y YouTube Shorts',
      value: 'los mejores consejos prácticos, aprendizajes claros, pasos accionables y explicaciones de alto valor',
      humor: 'los momentos más divertidos, reacciones espontáneas, anécdotas entretenidas y chistes',
      quotes: 'las frases más contundentes, reflexiones profundas, opiniones fuertes o citas memorables',
      balanced: 'una selección variada cubriendo los momentos más interesantes de todo el video de principio a fin'
    };
    const durationMap = {
      short: 'entre 15 y 45 segundos cada uno',
      medium: 'entre 30 y 60 segundos cada uno',
      long: 'entre 60 y 90 segundos cada uno',
      auto: 'la duración natural que mejor funcione para cada momento (normalmente entre 20 y 75 segundos)'
    };
    const langLabel = language === 'en' ? 'inglés' : 'español';

    return `Analiza el video completo de YouTube adjunto (audio, voz, tono, cambios visuales y contenido real).
Tu trabajo es seleccionar exactamente ${clipCount} clips REALES extraídos del propio video, priorizando ${focusMap[focus] || focusMap.viral}.

Reglas estrictas:
1. Cada clip debe empezar y terminar en un momento natural (donde inicia una idea/escena y donde cierra), con duración ${durationMap[durationRange] || durationMap.medium}.
2. NO inventes marcas de tiempo que superen la duración real del video. Verifica cuidadosamente el tiempo exacto en formato MM:SS (o HH:MM:SS si el video dura 1 hora o más) y en segundos enteros exactos.
3. No superpongas clips idénticos; cubre partes distintas e interesantes a lo largo del video.
4. Escribe los títulos, ganchos, explicaciones, citas y captions en ${langLabel}.
5. Asigna un puntaje de potencial viral/interés (viralScore) realista entre 65 y 99.
6. En "quote", incluye una frase breve o resumen fiel de lo que realmente se dice o sucede en ese fragmento.
7. En "category", usa una sola etiqueta corta (ej: "Gancho", "Consejo", "Momento clave", "Humor", "Reacción", "Polémica", "Historia", "Dato clave").
8. Devuelve el "videoDurationSeconds" estimado real del video completo.${customInstructions ? `\nInstrucción adicional del usuario: ${customInstructions}` : ''}`;
  }

  function getResponseSchema() {
    return {
      type: 'OBJECT',
      properties: {
        videoTitle: { type: 'STRING' },
        videoDurationSeconds: { type: 'INTEGER' },
        summary: { type: 'STRING' },
        clips: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              title: { type: 'STRING' },
              startTime: { type: 'STRING' },
              endTime: { type: 'STRING' },
              startSeconds: { type: 'INTEGER' },
              endSeconds: { type: 'INTEGER' },
              hook: { type: 'STRING' },
              reason: { type: 'STRING' },
              quote: { type: 'STRING' },
              category: { type: 'STRING' },
              viralScore: { type: 'INTEGER' },
              caption: { type: 'STRING' },
              hashtags: { type: 'ARRAY', items: { type: 'STRING' } }
            },
            required: ['title', 'startTime', 'endTime', 'startSeconds', 'endSeconds', 'hook', 'reason', 'category', 'viralScore', 'caption', 'hashtags']
          }
        }
      },
      required: ['videoTitle', 'videoDurationSeconds', 'summary', 'clips']
    };
  }

  function normalizeClipsResult(parsed, videoId) {
    const rawClips = Array.isArray(parsed?.clips) ? parsed.clips : [];
    let maxEnd = Number(parsed?.videoDurationSeconds) || 0;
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
      if (rawScore > 0 && rawScore <= 10) rawScore *= 10;
      const score = Math.min(100, Math.max(1, rawScore));
      const hashtags = Array.isArray(c.hashtags)
        ? c.hashtags.map((h) => (String(h).startsWith('#') ? String(h) : `#${String(h).replace(/\s+/g, '')}`)).slice(0, 6)
        : [];
      return {
        id: `clip-${idx + 1}`,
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
        youtubeUrl: `https://youtu.be/${videoId}?t=${startSec}`
      };
    });
    return {
      videoId,
      videoTitle: String(parsed?.videoTitle || '').trim(),
      videoDurationSeconds: maxEnd,
      summary: String(parsed?.summary || '').trim(),
      clips
    };
  }

  async function callGeminiDirectOnce({ apiKey, model, parts, useThinking = true }) {
    const generationConfig = {
      responseMimeType: 'application/json',
      responseSchema: getResponseSchema()
    };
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
      })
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
      const reason = json?.promptFeedback?.blockReason || json?.candidates?.[0]?.finishReason || 'respuesta vacía';
      const err = new Error(`Gemini no devolvió clips (${reason}). Asegúrate de que el video sea público.`);
      err.status = 502;
      throw err;
    }
    const cleaned = textPart.replace(/```json\s*/gi, '').replace(/```\s*$/g, '').trim();
    return JSON.parse(cleaned);
  }

  async function discoverModelsBrowser(apiKey) {
    try {
      const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models', {
        headers: { 'x-goog-api-key': apiKey }
      });
      if (!res.ok) return [];
      const data = await res.json();
      return (data?.models || [])
        .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
        .map((m) => String(m.name || '').replace(/^models\//, ''))
        .filter((name) => /^gemini-/i.test(name) && !/embedding|imagen|veo|tts|live|audio|robotics|nano-banana|lyria|genie/i.test(name));
    } catch {
      return [];
    }
  }

  async function analyzeDirectInBrowser({ videoId, apiKey, primaryModel, prompt, transcript }) {
    const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const parts = transcript
      ? [{ text: `${prompt}\n\nTRANSCRIPCIÓN REAL CON MARCAS DE TIEMPO DEL VIDEO (${canonicalUrl}):\n${transcript.slice(0, 120_000)}` }]
      : [{ file_data: { file_uri: canonicalUrl } }, { text: prompt }];

    const queue = [primaryModel, ...FREE_MODEL_IDS.filter((m) => m !== primaryModel)];
    const tried = new Set();
    let lastError = null;
    let discovered = false;

    for (let i = 0; i < queue.length; i += 1) {
      const m = queue[i];
      if (tried.has(m)) continue;
      tried.add(m);
      els.analyzingTitle.textContent = i === 0
        ? `Analizando el video real con ${m}...`
        : `Reintentando automáticamente con ${m} (respaldo gratis)...`;
      try {
        const parsed = await callGeminiDirectOnce({ apiKey, model: m, parts, useThinking: true });
        return {
          ...normalizeClipsResult(parsed, videoId),
          model: m,
          analysisMode: transcript ? 'transcript-manual' : 'video-direct'
        };
      } catch (err) {
        lastError = err;
        if (err.status === 400 && /API key/i.test(err.apiMsg || err.message)) {
          throw new Error('La API Key de Google no es válida. Revísala en Google AI Studio (aistudio.google.com/apikey).');
        }
        if (err.status === 400 && /thinking/i.test(err.apiMsg || err.message)) {
          try {
            const parsed = await callGeminiDirectOnce({ apiKey, model: m, parts, useThinking: false });
            return {
              ...normalizeClipsResult(parsed, videoId),
              model: m,
              analysisMode: transcript ? 'transcript-manual' : 'video-direct'
            };
          } catch (e2) {
            lastError = e2;
          }
        }
        if (err.status === 404 && !discovered) {
          discovered = true;
          const found = await discoverModelsBrowser(apiKey);
          for (const fm of found) {
            if (!tried.has(fm)) queue.push(fm);
          }
        }
      }
    }

    const msg = lastError?.apiMsg || lastError?.message || 'Error desconocido';
    if (lastError?.status === 429) {
      throw new Error('Los modelos gratuitos alcanzaron su límite temporal (429). Espera unos 30 segundos y vuelve a intentar.');
    }
    if (lastError?.status === 503) {
      throw new Error('Los servidores gratuitos de Gemini están saturados (503). Intenta de nuevo en unos segundos.');
    }
    throw new Error(`No se pudo analizar el enlace directamente: ${msg}`);
  }

  function updateSourceBadge() {
    if (!els.sourceBadge) return;
    els.sourceBadge.classList.remove('cc', 'std');
    if (isDirectSource() || state.licenseType === 'direct') {
      els.sourceBadge.textContent = 'MP4 directo · Legal';
      els.sourceBadge.classList.add('cc');
    } else if (state.licenseType === 'creative_commons') {
      els.sourceBadge.textContent = state.licenseLabel || 'Creative Commons (CC BY)';
      els.sourceBadge.classList.add('cc');
    } else if (state.licenseType === 'standard') {
      els.sourceBadge.textContent = 'Licencia estándar YouTube';
      els.sourceBadge.classList.add('std');
    } else {
      els.sourceBadge.textContent = 'Listo para analizar';
    }
  }

  // Backend capabilities probe (uses Cloud Run backend on GitHub Pages when configured)
  async function loadCapabilities() {
    if (IS_STATIC_HOST && !API_BASE) {
      state.hasBackend = false;
      state.canCutMp4 = false;
      state.canCutDirectMp4 = false;
      updateKeyIndicator();
      updateMp4StatusBanner();
      return;
    }
    try {
      const res = await fetch(apiUrl('/api/capabilities'), { signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error('no backend');
      const data = await res.json();
      state.hasBackend = true;
      state.hasServerGeminiKey = Boolean(data.hasServerGeminiKey);
      if (data.googleClientId) state.googleClientId = data.googleClientId;
      state.canCutMp4 = false;
      state.canCutDirectMp4 = Boolean(data.canCutDirectMp4);
    } catch {
      state.hasBackend = false;
      state.canCutMp4 = false;
      state.canCutDirectMp4 = false;
    }
    updateKeyIndicator();
    updateMp4StatusBanner();
  }

  function updateMp4StatusBanner() {
    if (isDirectSource()) {
      els.mp4StatusBanner.classList.add('ok');
      els.mp4StatusTitle.textContent = 'Enlace directo MP4 / Drive · Descarga 1 por 1 activa';
      els.mp4StatusDesc.textContent = 'Este video se corta directamente en tu navegador (16:9 instantáneo o 9:16 vertical para Shorts), gratis, sin cookies y sin pagar.';
      els.btnDownloadMp4Label.textContent = 'Descargar MP4 real';
      return;
    }
    if (state.licenseType === 'creative_commons') {
      els.mp4StatusBanner.classList.add('ok');
      els.mp4StatusTitle.textContent = `${state.licenseLabel || 'Creative Commons (CC BY)'} · Reutilizable con crédito`;
      els.mp4StatusDesc.textContent = state.licenseNote || 'Este video permite reutilización dando crédito al autor. Descarga el archivo original autorizado (o el tuyo desde YouTube Studio) y córtalo aquí en 16:9 o 9:16 gratis.';
      els.btnDownloadMp4Label.textContent = 'Opciones legales MP4';
      return;
    }
    els.mp4StatusBanner.classList.remove('ok');
    els.mp4StatusTitle.textContent = 'Manera 100% legal y gratis (sin cookies ni pagos)';
    els.mp4StatusDesc.textContent = 'YouTube no permite descargas de terceros de sus videos. Si el video es tuyo, bájalo gratis desde YouTube Studio (Contenido → ⋮ → Descargar) y córtalo aquí abajo en 16:9 o 9:16. Si es de otra persona, usa Clip/Remix oficial o el crédito/enlaces.';
    els.btnDownloadMp4Label.textContent = 'Opciones legales MP4';
  }

  // Metadata preview (supports YouTube, Google Drive, and direct MP4 links)
  let metaDebounce = null;
  async function previewYouTubeUrl(rawUrl) {
    const detected = detectVideoSource(rawUrl);
    els.btnClearUrl.hidden = !rawUrl.trim();
    if (!detected) {
      els.sourcePreview.hidden = true;
      return;
    }
    if (detected.type === 'gdrive' || detected.type === 'direct') {
      state.licenseType = 'direct';
      state.licenseLabel = 'Archivo directo / propio';
      state.licenseNote = 'Asegúrate de tener derechos o permiso para editar y reutilizar este video.';
      els.sourceThumb.hidden = true;
      els.sourceThumb.removeAttribute('src');
      els.sourceId.textContent = detected.type === 'gdrive' ? 'Google Drive (público)' : 'Enlace directo MP4';
      els.sourceAuthor.textContent = detected.type === 'gdrive' ? 'Google Drive' : 'Video directo';
      els.sourceTitle.textContent = detected.type === 'gdrive'
        ? 'Video de Google Drive listo · bajará los 10 MP4 1 por 1'
        : 'Video MP4 directo listo · bajará los 10 MP4 1 por 1';
      updateSourceBadge();
      els.sourcePreview.hidden = false;
      return;
    }

    const id = detected.id;
    const canonical = `https://www.youtube.com/watch?v=${id}`;
    state.licenseType = 'unknown';
    state.licenseLabel = '';
    state.licenseNote = '';
    els.sourceThumb.hidden = false;
    els.sourceThumb.style.background = '#000';
    els.sourceThumb.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
    els.sourceId.textContent = `ID: ${id}`;
    els.sourceTitle.textContent = 'Obteniendo información del video...';
    els.sourceAuthor.textContent = 'YouTube';
    updateSourceBadge();
    els.sourcePreview.hidden = false;

    clearTimeout(metaDebounce);
    metaDebounce = setTimeout(async () => {
      try {
        if (state.hasBackend) {
          const res = await fetch(apiUrl(`/api/metadata?url=${encodeURIComponent(canonical)}`));
          if (res.ok) {
            const meta = await res.json();
            if (meta.videoId !== extractYouTubeId(els.urlInput.value)) return;
            state.embeddable = meta.embeddable !== false;
            state.licenseType = meta.licenseType || 'unknown';
            state.licenseLabel = meta.licenseLabel || '';
            state.licenseNote = meta.licenseNote || '';
            state.videoAuthor = meta.author || '';
            els.sourceTitle.textContent = meta.title || 'Video de YouTube listo';
            if (meta.author) els.sourceAuthor.textContent = meta.author;
            if (meta.thumbnailUrl) els.sourceThumb.src = meta.thumbnailUrl;
            updateSourceBadge();
            updateMp4StatusBanner();
            return;
          }
        }
        const res = await fetch(`https://noembed.com/embed?url=${encodeURIComponent(canonical)}`);
        if (!res.ok) {
          els.sourceTitle.textContent = 'Video de YouTube listo';
          return;
        }
        const meta = await res.json();
        if (id !== extractYouTubeId(els.urlInput.value)) return;
        els.sourceTitle.textContent = meta.title || 'Video de YouTube listo';
        if (meta.author_name) {
          state.videoAuthor = meta.author_name;
          els.sourceAuthor.textContent = meta.author_name;
        }
        if (meta.thumbnail_url) els.sourceThumb.src = meta.thumbnail_url;
      } catch {
        els.sourceTitle.textContent = 'Video de YouTube listo';
      }
    }, 260);
  }

  // YouTube IFrame API loader
  function ensureYouTubeApi() {
    if (window.YT && window.YT.Player) {
      state.ytApiReady = true;
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (prev) prev();
        state.ytApiReady = true;
        resolve();
      };
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(tag);
      }
    });
  }

  function getActiveClip() {
    return state.clips.find((c) => c.id === state.activeClipId) || null;
  }

  function isDirectSource() {
    return state.sourceType === 'gdrive' || state.sourceType === 'gdrive-oauth' || state.sourceType === 'direct' || state.sourceType === 'local';
  }

  function hasCuttableSource() {
    return Boolean((isDirectSource() && state.proxyUrl) || state.cachedSourceBytes || state.localFile);
  }

  function playerGetTime() {
    if (isDirectSource()) return els.html5Player.currentTime || 0;
    if (state.ytPlayer && state.playerReady && typeof state.ytPlayer.getCurrentTime === 'function') {
      return state.ytPlayer.getCurrentTime() || 0;
    }
    return 0;
  }

  function playerSeekTo(sec) {
    if (isDirectSource()) {
      els.html5Player.currentTime = Math.max(0, sec);
      return;
    }
    if (state.ytPlayer && state.playerReady && typeof state.ytPlayer.seekTo === 'function') {
      state.ytPlayer.seekTo(sec, true);
    }
  }

  function playerPlay() {
    if (isDirectSource()) {
      els.html5Player.play().catch(() => {});
      return;
    }
    if (state.ytPlayer && state.playerReady && typeof state.ytPlayer.playVideo === 'function') {
      state.ytPlayer.playVideo();
    }
  }

  function playerPause() {
    if (isDirectSource()) {
      els.html5Player.pause();
      return;
    }
    if (state.ytPlayer && state.playerReady && typeof state.ytPlayer.pauseVideo === 'function') {
      state.ytPlayer.pauseVideo();
    }
  }

  async function mountOrLoadPlayer(videoId, startSec, autoplay = false) {
    const ytEl = document.getElementById('yt-player');
    const html5Src = state.localBlobUrl || (state.proxyUrl ? (state.proxyUrl.startsWith('http') ? state.proxyUrl : apiUrl(state.proxyUrl)) : null);
    if (isDirectSource() && html5Src) {
      if (ytEl) ytEl.hidden = true;
      els.html5Player.hidden = false;
      if (els.html5Player.dataset.src !== html5Src) {
        els.html5Player.dataset.src = html5Src;
        els.html5Player.src = html5Src;
        els.html5Player.onloadedmetadata = () => {
          const d = els.html5Player.duration;
          if (Number.isFinite(d) && d > 0) {
            state.videoDurationSeconds = Math.round(d);
            updateStudioStats();
            renderTimelineMarkers();
          }
          els.html5Player.currentTime = Math.max(0, startSec || 0);
          if (autoplay) els.html5Player.play().catch(() => {});
        };
        els.html5Player.onplay = () => { state.isPlaying = true; syncPlayButton(); };
        els.html5Player.onpause = () => { state.isPlaying = false; syncPlayButton(); };
      } else {
        els.html5Player.currentTime = Math.max(0, startSec || 0);
        if (autoplay) els.html5Player.play().catch(() => {});
      }
      startProgressLoop();
      return;
    }

    // YouTube source
    els.html5Player.pause();
    els.html5Player.hidden = true;
    if (ytEl) ytEl.hidden = false;

    await ensureYouTubeApi();
    if (state.ytPlayer && typeof state.ytPlayer.loadVideoById === 'function' && state.playerReady) {
      if (autoplay) {
        state.ytPlayer.loadVideoById({ videoId, startSeconds: startSec });
      } else {
        state.ytPlayer.cueVideoById({ videoId, startSeconds: startSec });
      }
      startProgressLoop();
      return;
    }
    if (state.ytPlayer && typeof state.ytPlayer.destroy === 'function') {
      state.ytPlayer.destroy();
    }
    state.playerReady = false;
    state.ytPlayer = new window.YT.Player('yt-player', {
      videoId,
      playerVars: {
        autoplay: autoplay ? 1 : 0,
        start: Math.floor(startSec || 0),
        rel: 0,
        modestbranding: 1,
        playsinline: 1,
        controls: 1
      },
      events: {
        onReady: (ev) => {
          state.playerReady = true;
          const dur = ev.target.getDuration();
          if (dur && dur > state.videoDurationSeconds) {
            state.videoDurationSeconds = Math.round(dur);
            updateStudioStats();
            renderTimelineMarkers();
          }
          startProgressLoop();
        },
        onStateChange: (ev) => {
          const YT = window.YT.PlayerState;
          state.isPlaying = ev.data === YT.PLAYING;
          syncPlayButton();
          if (ev.data === YT.PLAYING) {
            const dur = ev.target.getDuration();
            if (dur && Math.abs(dur - state.videoDurationSeconds) > 5) {
              state.videoDurationSeconds = Math.round(dur);
              updateStudioStats();
              renderTimelineMarkers();
            }
          }
        }
      }
    });
  }

  function syncPlayButton() {
    els.iconPlay.hidden = state.isPlaying;
    els.iconPause.hidden = !state.isPlaying;
    els.playToggleLabel.textContent = state.isPlaying ? 'Pausar clip' : 'Reproducir clip';
    const label = isDirectSource() ? 'Video real de Google Drive' : 'Segmento real de YouTube';
    els.playbackStateLabel.textContent = state.isPlaying
      ? 'Reproduciendo segmento real del video'
      : label;
  }

  function startProgressLoop() {
    clearInterval(state.pollTimer);
    state.pollTimer = setInterval(() => {
      const clip = getActiveClip();
      if (!clip) return;
      if (!isDirectSource() && (!state.ytPlayer || !state.playerReady)) return;
      const current = playerGetTime();
      const clipDur = Math.max(1, clip.endSeconds - clip.startSeconds);

      if (state.isPlaying && current >= clip.endSeconds - 0.15) {
        if (state.loopClip) {
          playerSeekTo(clip.startSeconds);
        } else {
          playerPause();
          playerSeekTo(clip.startSeconds);
        }
        return;
      }

      const rel = Math.min(clipDur, Math.max(0, current - clip.startSeconds));
      const pct = Math.min(100, Math.max(0, (rel / clipDur) * 100));
      els.clipProgressFill.style.width = `${pct}%`;
      els.timeCurrent.textContent = formatTime(rel);
      els.timeClipDuration.textContent = formatTime(clipDur);
    }, 180);
  }

  function getSortedFilteredClips() {
    let list = [...state.clips];
    if (state.categoryFilter !== 'ALL') {
      list = list.filter((c) => c.category === state.categoryFilter);
    }
    if (state.sortBy === 'score') {
      list.sort((a, b) => b.viralScore - a.viralScore || a.startSeconds - b.startSeconds);
    } else {
      list.sort((a, b) => a.startSeconds - b.startSeconds);
    }
    return list;
  }

  function updateStudioStats() {
    const selectedCount = state.selectedIds.size || state.clips.length;
    const dlLabel = `Descargar los ${selectedCount} archivos`;
    els.statCount.textContent = String(state.clips.length);
    els.statDuration.textContent = formatTime(state.videoDurationSeconds);
    els.statSelected.textContent = String(state.selectedIds.size);
    els.timelineTotalLabel.textContent = formatTime(state.videoDurationSeconds);
    els.chkSelectAll.checked = state.clips.length > 0 && state.selectedIds.size === state.clips.length;
    els.btnExportOpen.disabled = state.clips.length === 0;
    els.btnTopDownloadAll.hidden = state.clips.length === 0;
    els.btnTopDownloadAllLabel.textContent = dlLabel;
    els.btnDownloadAllLabel.textContent = dlLabel;
  }

  function populateCategoryFilter() {
    const cats = [...new Set(state.clips.map((c) => c.category))];
    els.filterCategory.innerHTML = '<option value="ALL">Todas las categorías</option>' +
      cats.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    state.categoryFilter = 'ALL';
  }

  function renderTimelineMarkers() {
    const maxClipEnd = state.clips.reduce((acc, c) => Math.max(acc, c.endSeconds), 60);
    const total = Math.max(state.videoDurationSeconds || 0, maxClipEnd, 1);
    els.timelineTrack.innerHTML = state.clips.map((clip, i) => {
      const left = (clip.startSeconds / total) * 100;
      const width = Math.max(1.2, ((clip.endSeconds - clip.startSeconds) / total) * 100);
      const active = clip.id === state.activeClipId ? 'active' : '';
      return `<button type="button" class="timeline-marker ${active}" data-clip-id="${clip.id}" style="left:${left}%;width:${width}%" title="Clip ${i + 1}: ${escapeHtml(clip.title)} (${clip.startTime} – ${clip.endTime})" aria-label="Ir al clip ${i + 1}"></button>`;
    }).join('');
  }

  function renderClipsList() {
    const list = getSortedFilteredClips();
    const isDirect = isDirectSource();
    const thumb = isDirect ? null : `https://i.ytimg.com/vi/${state.videoId}/mqdefault.jpg`;
    els.clipsList.innerHTML = list.map((clip, idx) => {
      const active = clip.id === state.activeClipId ? 'active' : '';
      const checked = state.selectedIds.has(clip.id) ? 'checked' : '';
      const dur = clip.endSeconds - clip.startSeconds;
      const num = String(idx + 1).padStart(2, '0');
      return `
        <div class="clip-card ${active}" role="listitem" data-clip-id="${clip.id}">
          <div class="clip-check-wrap">
            <input type="checkbox" class="clip-check" data-check-id="${clip.id}" ${checked} aria-label="Seleccionar ${escapeHtml(clip.title)}" />
          </div>
          <div class="clip-thumb-box">
            ${thumb ? `<img src="${thumb}" alt="" loading="lazy" />` : `<div class="clip-thumb-placeholder mono">CLIP ${num}</div>`}
            <span class="clip-thumb-dur mono">${dur}s</span>
          </div>
          <div class="clip-info">
            <div class="clip-card-meta mono">
              <span class="clip-time-badge">${clip.startTime}–${clip.endTime}</span>
              <span class="clip-score-mini">${clip.viralScore}/100</span>
            </div>
            <h4 class="clip-card-title">${idx + 1}. ${escapeHtml(clip.title)}</h4>
            <span class="clip-card-cat">${escapeHtml(clip.category)}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderInspector() {
    const clip = getActiveClip();
    if (!clip) return;
    const index = state.clips.findIndex((c) => c.id === clip.id);
    const dur = Math.max(1, clip.endSeconds - clip.startSeconds);

    els.overlayClipNum.textContent = `CLIP ${index + 1}`;
    els.overlayClipTime.textContent = `${clip.startTime} – ${clip.endTime}`;
    els.timeClipDuration.textContent = formatTime(dur);

    els.inspCategory.textContent = clip.category;
    els.inspScore.textContent = `${clip.viralScore}/100`;
    els.inspDuration.textContent = `${dur}s`;
    els.inspTitle.textContent = clip.title;
    els.trimStartVal.textContent = clip.startTime;
    els.trimEndVal.textContent = clip.endTime;

    els.inspHookBlock.hidden = !clip.hook;
    els.inspHook.textContent = clip.hook;
    els.inspQuoteBlock.hidden = !clip.quote;
    els.inspQuote.textContent = clip.quote;
    els.inspReason.textContent = clip.reason || 'Momento destacado detectado por la IA.';
    els.inspCaption.textContent = clip.caption || clip.title;
    els.inspHashtags.innerHTML = (clip.hashtags || [])
      .map((h) => `<span class="hashtag">${escapeHtml(h)}</span>`)
      .join('');

    if (isDirectSource()) {
      els.btnOpenYt.hidden = !state.canonicalUrl;
      if (state.canonicalUrl) {
        els.btnOpenYt.href = state.canonicalUrl;
        els.btnOpenYt.textContent = 'Abrir enlace original ↗';
        if (els.btnOpenYtRemix) els.btnOpenYtRemix.href = state.canonicalUrl;
      }
    } else {
      els.btnOpenYt.hidden = false;
      const exactUrl = `https://youtu.be/${state.videoId}?t=${clip.startSeconds}`;
      els.btnOpenYt.href = exactUrl;
      els.btnOpenYt.textContent = 'Abrir en YouTube ↗';
      if (els.btnOpenYtRemix) els.btnOpenYtRemix.href = exactUrl;
    }
    updateSingleCommandBox();
  }

  function selectClip(clipId, autoplay = true) {
    const clip = state.clips.find((c) => c.id === clipId);
    if (!clip) return;
    state.activeClipId = clip.id;
    renderClipsList();
    renderTimelineMarkers();
    renderInspector();

    if (isDirectSource() && els.html5Player.dataset.src) {
      playerSeekTo(clip.startSeconds);
      if (autoplay) playerPlay();
    } else if (!isDirectSource() && state.ytPlayer && state.playerReady && typeof state.ytPlayer.seekTo === 'function') {
      playerSeekTo(clip.startSeconds);
      if (autoplay) playerPlay();
    } else {
      mountOrLoadPlayer(state.videoId, clip.startSeconds, autoplay);
    }
    els.clipProgressFill.style.width = '0%';
    els.timeCurrent.textContent = '00:00';
  }

  function loadResultsIntoStudio(data) {
    state.sourceType = data.sourceType || 'youtube';
    state.proxyUrl = data.proxyUrl || null;
    if (data.licenseType) state.licenseType = data.licenseType;
    if (data.licenseLabel !== undefined) state.licenseLabel = data.licenseLabel;
    if (data.licenseNote !== undefined) state.licenseNote = data.licenseNote;
    if (state.sourceType !== 'local' && state.sourceType !== 'gdrive-oauth') {
      if (state.cachedSourceUrl !== (data.canonicalUrl || data.videoId)) {
        state.cachedSourceUrl = null;
        state.cachedSourceBytes = null;
      }
      if (state.localBlobUrl) {
        try { URL.revokeObjectURL(state.localBlobUrl); } catch { /* noop */ }
        state.localBlobUrl = null;
      }
    }
    state.videoId = data.videoId;
    state.canonicalUrl = data.canonicalUrl || (state.sourceType === 'local' ? '' : `https://www.youtube.com/watch?v=${data.videoId}`);
    state.videoTitle = data.videoTitle || els.sourceTitle.textContent || 'Video';
    state.videoDurationSeconds = data.videoDurationSeconds || 0;
    state.summary = data.summary || '';
    state.isDemo = Boolean(data.isDemo);

    state.clips = (data.clips || []).map((c, idx) => {
      const startSec = Math.max(0, Math.round(Number(c.startSeconds) || 0));
      const endSec = Math.max(startSec + 1, Math.round(Number(c.endSeconds) || startSec + 30));
      return {
        ...c,
        id: c.id || `clip-${idx + 1}`,
        startSeconds: startSec,
        endSeconds: endSec,
        startTime: formatTime(startSec),
        endTime: formatTime(endSec),
        durationSeconds: endSec - startSec,
        youtubeUrl: isDirectSource() ? state.canonicalUrl : `https://youtu.be/${data.videoId}?t=${startSec}`
      };
    });

    state.selectedIds = new Set(state.clips.map((c) => c.id));
    const topClip = [...state.clips].sort((a, b) => b.viralScore - a.viralScore)[0];
    state.activeClipId = topClip ? topClip.id : null;

    els.composer.classList.add('compact');
    els.heroCopy.hidden = true;
    els.emptyGuide.hidden = true;
    els.studio.hidden = false;

    els.resultModeTag.textContent = state.isDemo
      ? 'Vista previa · CC BY 3.0'
      : isDirectSource()
        ? 'MP4 directo · Descarga 1 por 1'
        : state.licenseType === 'creative_commons'
          ? 'Creative Commons (CC BY)'
          : 'Clips reales listos';
    els.resultModeTag.classList.toggle('demo', state.isDemo);
    els.resultVideoTitle.textContent = state.videoTitle;
    els.resultVideoSummary.textContent = state.summary;

    populateCategoryFilter();
    updateStudioStats();
    updateSourceBadge();
    renderTimelineMarkers();
    renderClipsList();
    renderInspector();
    updateMp4StatusBanner();

    if (topClip) {
      mountOrLoadPlayer(state.videoId, topClip.startSeconds, false);
    }
    els.studio.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // Legal FFmpeg-only local command builders (for mi_video.mp4 downloaded legally from YouTube Studio, CC, or Drive)
  function buildClipCommand(clip, aspect = '16:9', shell = 'sh') {
    const start = formatFfmpegTime(clip.startSeconds);
    const duration = Math.max(1, Math.round(clip.endSeconds - clip.startSeconds));
    const outName = `${slugify(clip.title)}_${formatTime(clip.startSeconds).replace(/:/g, '-')}_${aspect === '9:16' ? '9x16' : '16x9'}.mp4`;
    const inputArg = shell === 'bat' ? '"%INPUT%"' : '"$INPUT"';
    const fallbackInput = 'mi_video.mp4';
    const inFile = shell ? inputArg : `"${fallbackInput}"`;

    if (aspect === '9:16') {
      return `ffmpeg -y -ss ${start} -i ${inFile} -t ${duration} -vf "crop='min(iw,ih*9/16)':'min(ih,iw*16/9)',scale=1080:1920" -c:v libx264 -preset veryfast -crf 22 -c:a aac -b:a 128k -movflags +faststart "${outName}"`;
    }
    return `ffmpeg -y -ss ${start} -i ${inFile} -t ${duration} -c copy -avoid_negative_ts make_zero -movflags +faststart "${outName}"`;
  }

  function updateSingleCommandBox() {
    const clip = getActiveClip();
    if (!clip) return;
    els.cmdClipName.textContent = clip.title;
    const start = formatFfmpegTime(clip.startSeconds);
    const duration = Math.max(1, Math.round(clip.endSeconds - clip.startSeconds));
    const aspect = els.cmdAspect.value;
    const outName = `${slugify(clip.title)}_${formatTime(clip.startSeconds).replace(/:/g, '-')}_${aspect === '9:16' ? '9x16' : '16x9'}.mp4`;
    els.singleCmdOutput.textContent = aspect === '9:16'
      ? `ffmpeg -y -ss ${start} -i "mi_video.mp4" -t ${duration} -vf "crop='min(iw,ih*9/16)':'min(ih,iw*16/9)',scale=1080:1920" -c:v libx264 -preset veryfast -crf 22 -c:a aac -b:a 128k -movflags +faststart "${outName}"`
      : `ffmpeg -y -ss ${start} -i "mi_video.mp4" -t ${duration} -c copy -avoid_negative_ts make_zero -movflags +faststart "${outName}"`;
  }

  function getSelectedClipsForExport() {
    const list = state.clips.filter((c) => state.selectedIds.has(c.id));
    return list.length ? list : state.clips;
  }

  function generateBatchScript(shell = 'sh') {
    const clips = getSelectedClipsForExport();
    const aspect = els.cmdAspect.value;
    const folder = `clips_${state.videoId}`;
    if (shell === 'bat') {
      const lines = [
        '@echo off',
        'chcp 65001 >nul',
        'set "INPUT=%~1"',
        'if "%INPUT%"=="" set "INPUT=mi_video.mp4"',
        'if not exist "%INPUT%" (',
        '  echo Coloca tu video legal como mi_video.mp4 en esta carpeta o arrastralo sobre este archivo .bat',
        '  pause',
        '  exit /b 1',
        ')',
        `echo Cortando ${clips.length} Shorts desde "%INPUT%"...`,
        `mkdir "${folder}" 2>nul`,
        ''
      ];
      clips.forEach((c, idx) => {
        const out = `${folder}\\${String(idx + 1).padStart(2, '0')}_${slugify(c.title)}_${aspect === '9:16' ? '9x16' : '16x9'}.mp4`;
        const start = formatFfmpegTime(c.startSeconds);
        const dur = Math.max(1, Math.round(c.endSeconds - c.startSeconds));
        lines.push(`echo [${idx + 1}/${clips.length}] ${c.title} (${c.startTime} - ${c.endTime})`);
        if (aspect === '9:16') {
          lines.push(`ffmpeg -y -ss ${start} -i "%INPUT%" -t ${dur} -vf "crop='min(iw,ih*9/16)':'min(ih,iw*16/9)',scale=1080:1920" -c:v libx264 -preset veryfast -crf 22 -c:a aac -b:a 128k -movflags +faststart "${out}"`);
        } else {
          lines.push(`ffmpeg -y -ss ${start} -i "%INPUT%" -t ${dur} -c copy -avoid_negative_ts make_zero -movflags +faststart "${out}"`);
        }
        lines.push('');
      });
      lines.push(`echo Listo! Todos los MP4 estan en la carpeta "${folder}".`);
      lines.push('pause');
      return lines.join('\r\n');
    }
    const lines = [
      '#!/usr/bin/env bash',
      'set -e',
      'INPUT="${1:-mi_video.mp4}"',
      'if [ ! -f "$INPUT" ]; then',
      '  echo "Uso: bash cortar_clips.sh ruta/a/tu_video.mp4 (o guarda tu video como mi_video.mp4)"',
      '  exit 1',
      'fi',
      `echo "Cortando ${clips.length} Shorts desde $INPUT..."`,
      `mkdir -p "${folder}"`,
      ''
    ];
    clips.forEach((c, idx) => {
      const out = `${folder}/${String(idx + 1).padStart(2, '0')}_${slugify(c.title)}_${aspect === '9:16' ? '9x16' : '16x9'}.mp4`;
      const start = formatFfmpegTime(c.startSeconds);
      const dur = Math.max(1, Math.round(c.endSeconds - c.startSeconds));
      lines.push(`echo "[${idx + 1}/${clips.length}] ${c.title.replace(/"/g, "'")} (${c.startTime} - ${c.endTime})"`);
      if (aspect === '9:16') {
        lines.push(`ffmpeg -y -ss ${start} -i "$INPUT" -t ${dur} -vf "crop='min(iw,ih*9/16)':'min(ih,iw*16/9)',scale=1080:1920" -c:v libx264 -preset veryfast -crf 22 -c:a aac -b:a 128k -movflags +faststart "${out}"`);
      } else {
        lines.push(`ffmpeg -y -ss ${start} -i "$INPUT" -t ${dur} -c copy -avoid_negative_ts make_zero -movflags +faststart "${out}"`);
      }
      lines.push('');
    });
    lines.push(`echo "Listo! Todos los MP4 estan en: $(pwd)/${folder}"`);
    return lines.join('\n');
  }

  // Lazy-loaded single-threaded FFmpeg WASM cutter (NO COOP/COEP needed, keeps YouTube iframe working)
  let ffmpegInstance = null;
  async function loadFfmpegWasm() {
    if (ffmpegInstance) return ffmpegInstance;
    const [{ FFmpeg }, { toBlobURL, fetchFile }] = await Promise.all([
      import('https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.10/dist/esm/index.js'),
      import('https://cdn.jsdelivr.net/npm/@ffmpeg/util@0.12.1/dist/esm/index.js')
    ]);
    const ff = new FFmpeg();
    const baseURL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/esm';
    await ff.load({
      coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
      wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm')
    });
    ffmpegInstance = { ff, fetchFile };
    return ffmpegInstance;
  }

  async function runWasmClipCut(ff, inputName, clip, outName, aspect) {
    const start = formatFfmpegTime(clip.startSeconds);
    const duration = String(Math.max(1, Math.round(clip.endSeconds - clip.startSeconds)));
    if (aspect === '9:16') {
      try {
        await ff.exec([
          '-ss', start,
          '-i', inputName,
          '-t', duration,
          '-vf', "crop='min(iw,ih*9/16)':'min(ih,iw*16/9)',scale=720:1280",
          '-c:v', 'libx264',
          '-preset', 'ultrafast',
          '-crf', '24',
          '-c:a', 'aac',
          '-b:a', '128k',
          '-movflags', '+faststart',
          '-y',
          outName
        ]);
        return '9:16';
      } catch {
        // Fallback to ultra-fast copy if browser/codec cannot re-encode
      }
    }
    await ff.exec([
      '-ss', start,
      '-i', inputName,
      '-t', duration,
      '-c', 'copy',
      '-avoid_negative_ts', 'make_zero',
      '-movflags', '+faststart',
      '-y',
      outName
    ]);
    return '16:9';
  }

  async function handleLocalMp4Cut(file) {
    const clips = getSelectedClipsForExport();
    if (!file || !clips.length) return;
    const aspect = els.localCutterAspect ? els.localCutterAspect.value : state.aspect;
    els.wasmProgressBox.hidden = false;
    els.wasmProgressFill.style.width = '5%';
    els.wasmProgressText.textContent = 'Cargando motor de corte MP4 (solo la primera vez)...';
    els.localCutterLabel.textContent = 'Cortando...';

    try {
      const { ff, fetchFile } = await loadFfmpegWasm();
      const inputExt = (file.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4';
      const inputName = `source.${inputExt}`;
      els.wasmProgressText.textContent = 'Leyendo tu archivo de video en el navegador...';
      els.wasmProgressFill.style.width = '18%';
      await ff.writeFile(inputName, await fetchFile(file));

      let done = 0;
      let usedFallback = false;
      for (let i = 0; i < clips.length; i += 1) {
        const clip = clips[i];
        const tag = aspect === '9:16' ? '9x16' : '16x9';
        const outName = `${String(i + 1).padStart(2, '0')}_${slugify(clip.title)}_${tag}.mp4`;
        const pct = 20 + Math.round((i / clips.length) * 78);
        els.wasmProgressFill.style.width = `${pct}%`;
        els.wasmProgressText.textContent = aspect === '9:16'
          ? `Recortando Short vertical ${i + 1} de ${clips.length}: ${clip.title}`
          : `Cortando clip ${i + 1} de ${clips.length}: ${clip.title}`;

        const actualAspect = await runWasmClipCut(ff, inputName, clip, outName, aspect);
        if (aspect === '9:16' && actualAspect !== '9:16') usedFallback = true;

        const data = await ff.readFile(outName);
        const blob = new Blob([data.buffer], { type: 'video/mp4' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = outName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        try { await ff.deleteFile(outName); } catch { /* noop */ }
        done += 1;
        await new Promise((r) => setTimeout(r, 450));
      }
      try { await ff.deleteFile(inputName); } catch { /* noop */ }

      els.wasmProgressFill.style.width = '100%';
      els.wasmProgressText.textContent = usedFallback
        ? `¡Listo! Se descargaron ${done} videos MP4 (en formato original por límite del navegador).`
        : `¡Listo! Se descargaron ${done} videos MP4 por separado (1 por 1, 100% gratis).`;
      showToast(`${done} videos MP4 descargados`);
    } catch (err) {
      els.wasmProgressText.textContent = `Error cortando el video: ${err.message || 'formato no compatible'}`;
      showToast('No se pudo cortar ese archivo de video');
    } finally {
      els.localCutterLabel.textContent = 'Elegir MP4 y cortar';
      els.localMp4Input.value = '';
    }
  }

  async function ensureProxyVideoBytes(progressTextEl, progressFillEl) {
    if (state.cachedSourceBytes && (state.sourceType === 'local' || state.sourceType === 'gdrive-oauth' || state.cachedSourceUrl === state.canonicalUrl)) {
      return state.cachedSourceBytes;
    }
    if (state.localFile) {
      progressTextEl.textContent = 'Leyendo tu archivo de video local...';
      progressFillEl.style.width = '10%';
      const bytes = new Uint8Array(await state.localFile.arrayBuffer());
      state.cachedSourceBytes = bytes;
      return bytes;
    }
    if (!state.proxyUrl) {
      throw new Error('No hay un archivo MP4 directo cargado para cortar.');
    }
    const absProxy = state.proxyUrl.startsWith('http') ? state.proxyUrl : apiUrl(state.proxyUrl);
    progressTextEl.textContent = 'Descargando video original desde enlace directo...';
    progressFillEl.style.width = '10%';
    const res = await fetch(absProxy);
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `No se pudo descargar el video (HTTP ${res.status}).`);
    }
    const buf = await res.arrayBuffer();
    const bytes = new Uint8Array(buf);
    state.cachedSourceUrl = state.canonicalUrl;
    state.cachedSourceBytes = bytes;
    return bytes;
  }

  async function cutClipsFromProxyUrl(clips, progressBox, progressText, progressFill) {
    const aspect = state.aspect === '9:16' ? '9:16' : '16:9';
    progressBox.hidden = false;
    progressFill.style.width = '6%';
    const bytes = await ensureProxyVideoBytes(progressText, progressFill);
    progressText.textContent = 'Cargando motor de corte MP4 (solo la primera vez)...';
    progressFill.style.width = '18%';
    const { ff } = await loadFfmpegWasm();
    const inputName = 'drive_source.mp4';
    await ff.writeFile(inputName, bytes);

    let done = 0;
    for (let i = 0; i < clips.length; i += 1) {
      const clip = clips[i];
      const tag = aspect === '9:16' ? '9x16' : '16x9';
      const outName = `${String(i + 1).padStart(2, '0')}_${slugify(clip.title)}_${tag}.mp4`;
      progressFill.style.width = `${20 + Math.round((i / clips.length) * 78)}%`;
      progressText.textContent = aspect === '9:16'
        ? `Recortando Short vertical ${i + 1} de ${clips.length}: ${clip.title}`
        : `Descargando MP4 ${i + 1} de ${clips.length}: ${clip.title}`;
      await runWasmClipCut(ff, inputName, clip, outName, aspect);
      const data = await ff.readFile(outName);
      const blob = new Blob([data.buffer], { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = outName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      try { await ff.deleteFile(outName); } catch { /* noop */ }
      done += 1;
      await new Promise((r) => setTimeout(r, 450));
    }
    try { await ff.deleteFile(inputName); } catch { /* noop */ }
    progressFill.style.width = '100%';
    progressText.textContent = `¡Listo! Se descargaron ${done} videos MP4 por separado (1 por 1).`;
    showToast(`${done} videos MP4 descargados`);
    return done;
  }

  let isBatchDownloading = false;
  async function downloadAllClips(autoTriggered = false) {
    const clips = getSelectedClipsForExport();
    if (!clips.length || isBatchDownloading) return;

    // Local MP4 / Google Drive OAuth / direct MP4 source: cut & download ALL real MP4 files 1-by-1 in browser!
    if (hasCuttableSource()) {
      isBatchDownloading = true;
      els.btnDownloadAll.disabled = true;
      els.btnTopDownloadAll.disabled = true;
      try {
        await cutClipsFromProxyUrl(clips, els.dlProgressBox, els.dlProgressText, els.dlProgressFill);
      } catch (err) {
        els.dlProgressText.textContent = err.message || 'No se pudo cortar el video.';
        showAlert(err.message || 'No se pudo cortar el video.');
      } finally {
        isBatchDownloading = false;
        els.btnDownloadAll.disabled = false;
        els.btnTopDownloadAll.disabled = false;
        setTimeout(() => { els.dlProgressBox.hidden = true; }, 6500);
      }
      return;
    }

    // YouTube source: always open legal & free export modal (connect Google Drive or pick local MP4)
    updateMp4StatusBanner();
    openModal(els.modalExport);
    if (autoTriggered) {
      showToast(`${clips.length} clips listos — conecta Google Drive o elige tu MP4`);
    }
  }

  // Analyze submit (supports Google Drive, direct MP4, and YouTube)
  let elapsedSeconds = 0;
  function startElapsed() {
    elapsedSeconds = 0;
    els.elapsedTimer.textContent = '00:00';
    clearInterval(state.elapsedTimer);
    state.elapsedTimer = setInterval(() => {
      elapsedSeconds += 1;
      els.elapsedTimer.textContent = formatTime(elapsedSeconds);
    }, 1000);
  }
  function stopElapsed() { clearInterval(state.elapsedTimer); }

  async function handleAnalyzeSubmit(e) {
    e.preventDefault();
    hideAlert();
    const rawUrl = els.urlInput.value.trim();
    const detected = detectVideoSource(rawUrl);
    if (!detected) {
      showAlert('Pega un enlace válido y público de Google Drive, un archivo .mp4 directo o YouTube.');
      els.urlInput.focus();
      return;
    }

    if (!state.apiKey && !state.hasServerGeminiKey) {
      openModal(els.modalKey);
      return;
    }

    const clipCount = Number(els.optCount.value) || 10;
    const durationRange = els.optDuration.value;
    const focus = els.optFocus.value;
    const language = els.optLang.value;
    const customInstructions = els.optCustom.value.trim();
    const transcript = els.transcriptWrap.hidden ? '' : els.optTranscript.value.trim();

    els.btnAnalyze.disabled = true;
    els.emptyGuide.hidden = true;
    els.studio.hidden = true;
    els.analyzingPanel.hidden = false;
    els.analyzingTitle.textContent = detected.type === 'gdrive'
      ? 'Analizando video de Google Drive...'
      : `Analizando ${els.sourceTitle.textContent && !els.sourcePreview.hidden ? `"${els.sourceTitle.textContent}"` : 'el video'}...`;
    els.analyzingSub.textContent = detected.type === 'gdrive' || detected.type === 'direct'
      ? 'Procesando el video real (puede tardar 20–60s). Al terminar, se descargarán los 10 MP4 1 por 1 automáticamente.'
      : 'Buscando los mejores momentos del video real.';
    startElapsed();

    try {
      let data;
      if (state.hasBackend) {
        const res = await fetch(apiUrl('/api/analyze'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: rawUrl,
            apiKey: state.apiKey || undefined,
            model: state.model,
            clipCount,
            durationRange,
            focus,
            language,
            customInstructions,
            transcript
          })
        });
        const rawBody = await res.text();
        let body = null;
        try { body = JSON.parse(rawBody); } catch { /* noop */ }
        if (!res.ok) {
          const fallbackMsg = res.status === 504
            ? 'El servidor tardó demasiado en responder (504). Intenta con un video más corto o ligero.'
            : `Error del servidor (HTTP ${res.status}). Intenta de nuevo.`;
          throw new Error(body?.error || fallbackMsg);
        }
        if (!body) throw new Error('Respuesta inesperada del servidor. Intenta de nuevo.');
        data = body;
      } else if (detected.type === 'youtube') {
        const prompt = buildClipsPrompt({ clipCount, durationRange, focus, language, customInstructions });
        data = await analyzeDirectInBrowser({
          videoId: detected.id,
          apiKey: state.apiKey,
          primaryModel: state.model,
          prompt,
          transcript
        });
      } else {
        throw new Error('Para enlaces de Google Drive o .mp4 directo, abre la versión web completa en Cloud Run.');
      }

      if (!els.sourcePreview.hidden && els.sourceTitle.textContent && !/Obteniendo|listo|bajará los/i.test(els.sourceTitle.textContent)) {
        data.videoTitle = els.sourceTitle.textContent;
      }
      els.transcriptWrap.hidden = true;
      loadResultsIntoStudio(data);
      if (state.sourceType === 'youtube' && state.embeddable === false) {
        els.playbackStateLabel.textContent = 'Video sin insertado en webs externas · usa "Abrir en YouTube ↗"';
      }
      if (els.optAutoDownload && els.optAutoDownload.checked) {
        await downloadAllClips(true);
      } else {
        showToast(`${data.clips.length} clips reales detectados`);
      }
    } catch (err) {
      const msg = err.message || 'No se pudo analizar el video.';
      const isKeyErr = /API Key/i.test(msg);
      showAlert(msg, { showRecovery: !isKeyErr && detected.type === 'youtube', showKeyBtn: isKeyErr });
      if (state.clips.length) els.studio.hidden = false;
      else els.emptyGuide.hidden = false;
    } finally {
      stopElapsed();
      els.analyzingPanel.hidden = true;
      els.btnAnalyze.disabled = false;
    }
  }

  async function handleDownloadCurrentMp4() {
    const clip = getActiveClip();
    if (!clip) return;
    if (hasCuttableSource()) {
      const origText = els.btnDownloadMp4Label.textContent;
      els.btnDownloadMp4.disabled = true;
      els.btnDownloadMp4Label.textContent = 'Cortando MP4...';
      try {
        await cutClipsFromProxyUrl([clip], els.dlProgressBox, els.dlProgressText, els.dlProgressFill);
      } catch (err) {
        showAlert(err.message || 'No se pudo cortar este MP4.');
      } finally {
        els.btnDownloadMp4.disabled = false;
        els.btnDownloadMp4Label.textContent = origText;
        setTimeout(() => { els.dlProgressBox.hidden = true; }, 5000);
      }
      return;
    }
    updateMp4StatusBanner();
    openModal(els.modalExport);
  }

  // ---- Official Google Drive GSI OAuth 2.0 (in-memory only, NO localStorage/sessionStorage/IndexedDB) ----
  let cachedDriveToken = null;
  let driveTokenExpiry = 0;
  let driveTokenClient = null;
  let driveAuthInit = false;
  let driveInFlight = null;
  let drivePendingResolve = null;
  let drivePendingReject = null;
  let pickerApiLoaded = false;

  function hasValidDriveToken() {
    return Boolean(cachedDriveToken && Date.now() < driveTokenExpiry);
  }

  function updateDriveButtonsUi() {
    const connected = hasValidDriveToken();
    if (els.btnConnectDriveLabel) {
      els.btnConnectDriveLabel.textContent = connected
        ? 'Elegir otro video de Google Drive'
        : 'Conectar Google Drive y elegir video';
    }
    if (els.btnModalConnectDriveLabel) {
      els.btnModalConnectDriveLabel.textContent = connected
        ? 'Elegir video de Google Drive'
        : 'Conectar Google Drive';
    }
    if (els.modalDriveStatus) {
      els.modalDriveStatus.textContent = connected
        ? 'Google Drive conectado en esta sesión (token solo en memoria). Puedes elegir un video o guardar tus 10 Shorts en Drive.'
        : 'Elige cualquier video privado o propio desde tu Google Drive para verlo, analizarlo y descargar los 10 Shorts sin comandos.';
    }
    if (els.btnDisconnectDrive) {
      els.btnDisconnectDrive.hidden = !connected;
    }
  }

  function clearDriveToken() {
    cachedDriveToken = null;
    driveTokenExpiry = 0;
    const rej = drivePendingReject;
    drivePendingResolve = null;
    drivePendingReject = null;
    driveInFlight = null;
    updateDriveButtonsUi();
    if (rej) rej(new Error('Sesión de Google Drive cerrada.'));
  }

  function revokeDriveToken() {
    const tok = cachedDriveToken;
    clearDriveToken();
    if (tok && window.google?.accounts?.oauth2) {
      window.google.accounts.oauth2.revoke(tok, () => {});
    }
    showToast('Google Drive desconectado');
  }

  function initDriveAuth() {
    if (driveAuthInit) return;
    if (!window.google?.accounts?.oauth2) return;
    const clientId = state.googleClientId || DEFAULT_GOOGLE_CLIENT_ID;
    if (!clientId) return;
    driveTokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPES.join(' '),
      callback: (res) => {
        const resolve = drivePendingResolve;
        const reject = drivePendingReject;
        drivePendingResolve = null;
        drivePendingReject = null;
        if (res.error) {
          if (reject) reject(new Error(res.error_description || res.error));
          return;
        }
        if (!res.access_token) {
          if (reject) reject(new Error('Google no devolvió un token de acceso.'));
          return;
        }
        cachedDriveToken = res.access_token;
        const expiresS = Number(res.expires_in) || 3599;
        driveTokenExpiry = Date.now() + (expiresS - 300) * 1000;
        updateDriveButtonsUi();
        if (resolve) resolve(res.access_token);
      },
      error_callback: (err) => {
        const reject = drivePendingReject;
        drivePendingResolve = null;
        drivePendingReject = null;
        if (reject) reject(new Error(err?.message || err?.type || 'popup_closed_or_blocked'));
      }
    });
    driveAuthInit = true;
  }

  function requestDriveToken(interactive = true) {
    if (hasValidDriveToken()) return Promise.resolve(cachedDriveToken);
    if (!interactive) return Promise.reject(new Error('Not authenticated'));
    if (!driveAuthInit) initDriveAuth();
    if (!driveTokenClient) {
      return Promise.reject(new Error('El servicio de Google Sign-In aún está cargando. Espera 2 segundos e intenta de nuevo.'));
    }
    if (driveInFlight) return driveInFlight;
    driveInFlight = new Promise((resolve, reject) => {
      const tid = setTimeout(() => {
        if (!drivePendingReject) return;
        drivePendingResolve = null;
        drivePendingReject = null;
        driveInFlight = null;
        reject(new Error('Se agotó el tiempo de espera de la ventana de Google.'));
      }, 60_000);
      drivePendingResolve = (t) => { clearTimeout(tid); driveInFlight = null; resolve(t); };
      drivePendingReject = (e) => { clearTimeout(tid); driveInFlight = null; reject(e); };
      try {
        driveTokenClient.requestAccessToken({});
      } catch (err) {
        clearTimeout(tid);
        drivePendingResolve = null;
        drivePendingReject = null;
        driveInFlight = null;
        reject(err);
      }
    });
    return driveInFlight;
  }

  function ensureGooglePickerLoaded() {
    if (pickerApiLoaded && window.google?.picker) return Promise.resolve();
    return new Promise((resolve, reject) => {
      if (!window.gapi) {
        reject(new Error('Google Picker aún está cargando. Recarga la página e intenta de nuevo.'));
        return;
      }
      window.gapi.load('picker', {
        callback: () => { pickerApiLoaded = true; resolve(); },
        onerror: () => reject(new Error('No se pudo cargar Google Picker.'))
      });
    });
  }

  function setLocalBlobUrl(blob) {
    if (state.localBlobUrl) {
      try { URL.revokeObjectURL(state.localBlobUrl); } catch { /* noop */ }
    }
    state.localBlobUrl = URL.createObjectURL(blob);
    els.html5Player.dataset.src = '';
    return state.localBlobUrl;
  }

  async function handlePickedDriveFile(doc, accessToken) {
    closeModal(els.modalExport);
    hideAlert();
    const fileId = doc.id;
    const fileName = doc.name || 'video-drive.mp4';
    const mimeType = doc.mimeType || 'video/mp4';

    state.driveFileId = fileId;
    state.driveFileName = fileName;
    state.sourceType = 'gdrive-oauth';
    state.licenseType = 'direct';
    state.licenseLabel = 'Tu Google Drive';
    state.localFile = null;
    state.cachedSourceBytes = null;
    state.proxyUrl = null;
    state.canonicalUrl = `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/view`;

    els.sourceThumb.hidden = true;
    els.sourceAuthor.textContent = 'Google Drive (tu cuenta)';
    els.sourceTitle.textContent = fileName;
    els.sourceId.textContent = 'Listo para ver y cortar';
    updateSourceBadge();
    els.sourcePreview.hidden = false;

    els.btnAnalyze.disabled = true;
    els.emptyGuide.hidden = true;
    els.studio.hidden = true;
    els.analyzingPanel.hidden = false;
    els.analyzingTitle.textContent = `Cargando "${fileName}" desde tu Google Drive...`;
    els.analyzingSub.textContent = 'Descargando tu video en memoria para reproducirlo y cortarlo en Shorts (16:9 o 9:16), sin comandos.';
    startElapsed();

    try {
      const mediaRes = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (mediaRes.status === 401) {
        clearDriveToken();
        throw new Error('401 Unauthorized: Tu sesión de Google Drive expiró. Pulsa "Conectar Google Drive" de nuevo.');
      }
      if (!mediaRes.ok) {
        throw new Error(`No se pudo leer el video de Google Drive (HTTP ${mediaRes.status}).`);
      }
      const videoBlob = await mediaRes.blob();
      const bytes = new Uint8Array(await videoBlob.arrayBuffer());
      state.cachedSourceBytes = bytes;
      state.cachedSourceUrl = state.canonicalUrl;
      setLocalBlobUrl(videoBlob);

      els.analyzingTitle.textContent = `Analizando "${fileName}" con Gemini...`;
      els.analyzingSub.textContent = 'Buscando los mejores momentos reales para tus Shorts.';

      const res = await fetch(apiUrl('/api/analyze'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          driveFileId: fileId,
          driveName: fileName,
          driveMimeType: mimeType,
          apiKey: state.apiKey || undefined,
          model: state.model,
          clipCount: Number(els.optCount.value) || 10,
          durationRange: els.optDuration.value,
          focus: els.optFocus.value,
          language: els.optLang.value,
          customInstructions: els.optCustom.value.trim()
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        clearDriveToken();
        throw new Error(data.error || 'Tu sesión de Google Drive expiró. Vuelve a conectarla.');
      }
      if (!res.ok) throw new Error(data.error || `Error del servidor (HTTP ${res.status}).`);

      data.sourceType = 'gdrive-oauth';
      data.videoTitle = fileName.replace(/\.(mp4|webm|mov|mkv)$/i, '');
      loadResultsIntoStudio(data);
      if (els.optAutoDownload && els.optAutoDownload.checked) {
        await downloadAllClips(true);
      } else {
        showToast(`${data.clips.length} Shorts listos desde tu Google Drive`);
      }
    } catch (err) {
      showAlert(err.message || 'No se pudo procesar el video de Google Drive.');
      if (state.clips.length) els.studio.hidden = false;
      else els.emptyGuide.hidden = false;
    } finally {
      stopElapsed();
      els.analyzingPanel.hidden = true;
      els.btnAnalyze.disabled = false;
    }
  }

  async function openGoogleDrivePicker() {
    hideAlert();
    try {
      const [token] = await Promise.all([
        requestDriveToken(true),
        ensureGooglePickerLoaded()
      ]);
      const pickerOrigin = (window.location.ancestorOrigins && window.location.ancestorOrigins.length)
        ? window.location.ancestorOrigins[window.location.ancestorOrigins.length - 1]
        : window.location.origin;

      const view = new window.google.picker.DocsView(window.google.picker.ViewId.DOCS)
        .setMimeTypes('video/mp4,video/webm,video/quicktime,video/x-matroska,video/mpeg');

      // Starter Tier: omit setDeveloperKey (works with OAuth token + origin alone)
      const picker = new window.google.picker.PickerBuilder()
        .addView(view)
        .setOAuthToken(token)
        .setOrigin(pickerOrigin)
        .setTitle('Elige un video de tu Google Drive')
        .setCallback((data) => {
          if (data.action === window.google.picker.Action.PICKED && data.docs?.[0]) {
            handlePickedDriveFile(data.docs[0], token);
          }
        })
        .build();
      picker.setVisible(true);
    } catch (err) {
      showAlert(err.message || 'No se pudo abrir Google Drive.');
    }
  }

  // ---- Local MP4 Pick: Watch immediately + Analyze with Gemini + Cut 10 Shorts in browser ----
  async function handleHeroLocalVideoSelect(file) {
    if (!file) return;
    hideAlert();
    state.sourceType = 'local';
    state.localFile = file;
    state.driveFileId = null;
    state.proxyUrl = null;
    state.licenseType = 'direct';
    state.licenseLabel = 'Tu dispositivo';
    state.canonicalUrl = '';
    const bytes = new Uint8Array(await file.arrayBuffer());
    state.cachedSourceBytes = bytes;
    state.cachedSourceUrl = file.name;
    setLocalBlobUrl(file);

    els.sourceThumb.hidden = true;
    els.sourceAuthor.textContent = 'Archivo local';
    els.sourceTitle.textContent = file.name;
    els.sourceId.textContent = `${(file.size / (1024 * 1024)).toFixed(1)} MB · Listo para ver y cortar`;
    updateSourceBadge();
    els.sourcePreview.hidden = false;

    els.btnAnalyze.disabled = true;
    els.emptyGuide.hidden = true;
    els.studio.hidden = true;
    els.analyzingPanel.hidden = false;
    els.analyzingTitle.textContent = `Analizando "${file.name}" con Gemini...`;
    els.analyzingSub.textContent = 'Subiendo temporalmente para detectar los 10 mejores momentos y luego cortarlos aquí mismo en tu dispositivo.';
    startElapsed();

    try {
      const headers = {};
      if (state.apiKey) headers['X-Gemini-Key'] = state.apiKey;
      const clipCount = Number(els.optCount.value) || 10;
      const durationRange = els.optDuration.value;
      const focus = els.optFocus.value;
      const language = els.optLang.value;
      const customInstructions = els.optCustom.value.trim();

      let data;
      // Files <= 25 MB stream cleanly straight through Cloud Run; larger files use resumable Gemini upload session
      if (file.size <= 25 * 1024 * 1024) {
        const qs = new URLSearchParams({
          fileName: file.name,
          clipCount: String(clipCount),
          durationRange,
          focus,
          language,
          model: state.model,
          customInstructions
        });
        const res = await fetch(apiUrl(`/api/analyze-upload?${qs.toString()}`), {
          method: 'POST',
          headers: { ...headers, 'Content-Type': file.type || 'video/mp4' },
          body: file
        });
        data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `Error analizando el video (HTTP ${res.status}).`);
      } else {
        els.analyzingSub.textContent = 'Video grande detectado (>25 MB): iniciando subida directa segura...';
        const sessRes = await fetch(apiUrl('/api/upload-session'), {
          method: 'POST',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileName: file.name, mimeType: file.type || 'video/mp4', size: file.size })
        });
        const sess = await sessRes.json().catch(() => ({}));
        if (!sessRes.ok || !sess.uploadUrl) {
          throw new Error(sess.error || 'Este video pesa más de 25 MB. Súbelo a Google Drive y elígelo con "Conectar Google Drive".');
        }
        const upRes = await fetch(sess.uploadUrl, {
          method: 'POST',
          headers: {
            'X-Goog-Upload-Offset': '0',
            'X-Goog-Upload-Command': 'upload, finalize'
          },
          body: file
        });
        if (!upRes.ok) {
          throw new Error('La subida directa falló. Súbelo a Google Drive y elígelo con "Conectar Google Drive".');
        }
        const upJson = await upRes.json();
        const fileObj = upJson.file || upJson;
        const finRes = await fetch(apiUrl('/api/analyze-file-uri'), {
          method: 'POST',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileUri: fileObj.uri,
            geminiName: fileObj.name,
            fileName: file.name,
            mimeType: sess.mimeType || file.type || 'video/mp4',
            model: state.model,
            clipCount,
            durationRange,
            focus,
            language,
            customInstructions
          })
        });
        data = await finRes.json().catch(() => ({}));
        if (!finRes.ok) throw new Error(data.error || 'No se pudo analizar el video.');
      }

      data.sourceType = 'local';
      loadResultsIntoStudio(data);
      if (els.optAutoDownload && els.optAutoDownload.checked) {
        await downloadAllClips(true);
      } else {
        showToast(`${data.clips.length} Shorts listos para ver y descargar`);
      }
    } catch (err) {
      showAlert(err.message || 'No se pudo analizar ese archivo.');
      if (state.clips.length) els.studio.hidden = false;
      else els.emptyGuide.hidden = false;
    } finally {
      stopElapsed();
      els.analyzingPanel.hidden = true;
      els.btnAnalyze.disabled = false;
      if (els.heroMp4Input) els.heroMp4Input.value = '';
    }
  }

  // ---- Save Cut Shorts directly to user's Google Drive (with explicit confirmation dialog!) ----
  function openDriveSaveConfirm() {
    if (!hasCuttableSource()) {
      openModal(els.modalExport);
      showToast('Primero elige tu video desde Google Drive o tu dispositivo');
      return;
    }
    const clips = getSelectedClipsForExport();
    const aspect = state.aspect === '9:16' ? '9x16' : '16x9';
    const names = clips.map((c, i) => `${String(i + 1).padStart(2, '0')}_${slugify(c.title)}_${aspect}.mp4`);
    els.driveConfirmCount.textContent = String(clips.length);
    els.driveConfirmAction.textContent = `Cortar y subir ${clips.length} archivo(s) MP4 (${state.aspect}) a tu Google Drive.`;
    els.driveConfirmList.textContent = names.join('\n');
    openModal(els.modalDriveConfirm);
  }

  async function uploadCutShortsToDrive() {
    closeModal(els.modalDriveConfirm);
    const clips = getSelectedClipsForExport();
    if (!clips.length) return;
    let token;
    try {
      token = await requestDriveToken(true);
    } catch (err) {
      showAlert(err.message || 'Conecta tu cuenta de Google Drive primero.');
      return;
    }

    isBatchDownloading = true;
    els.btnSaveToDrive.disabled = true;
    els.dlProgressBox.hidden = false;
    els.dlProgressFill.style.width = '6%';
    try {
      const bytes = await ensureProxyVideoBytes(els.dlProgressText, els.dlProgressFill);
      els.dlProgressText.textContent = 'Cargando motor de corte MP4...';
      els.dlProgressFill.style.width = '16%';
      const { ff } = await loadFfmpegWasm();
      const inputName = 'drive_upload_src.mp4';
      await ff.writeFile(inputName, bytes);

      const aspect = state.aspect === '9:16' ? '9:16' : '16:9';
      const tag = aspect === '9:16' ? '9x16' : '16x9';
      let uploaded = 0;

      for (let i = 0; i < clips.length; i += 1) {
        const clip = clips[i];
        const outName = `${String(i + 1).padStart(2, '0')}_${slugify(clip.title)}_${tag}.mp4`;
        els.dlProgressFill.style.width = `${18 + Math.round((i / clips.length) * 80)}%`;
        els.dlProgressText.textContent = `Cortando y subiendo a Drive (${i + 1}/${clips.length}): ${clip.title}`;
        await runWasmClipCut(ff, inputName, clip, outName, aspect);
        const data = await ff.readFile(outName);
        const mp4Blob = new Blob([data.buffer], { type: 'video/mp4' });
        const metaBlob = new Blob([JSON.stringify({ name: outName, mimeType: 'video/mp4' })], { type: 'application/json' });
        const form = new FormData();
        form.append('metadata', metaBlob);
        form.append('file', mp4Blob, outName);

        const upRes = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: form
        });
        if (upRes.status === 401) {
          clearDriveToken();
          throw new Error('401 Unauthorized: Tu sesión de Google Drive expiró. Vuelve a conectarla.');
        }
        if (!upRes.ok) {
          throw new Error(`Error subiendo ${outName} a Drive (HTTP ${upRes.status}).`);
        }
        try { await ff.deleteFile(outName); } catch { /* noop */ }
        uploaded += 1;
      }
      try { await ff.deleteFile(inputName); } catch { /* noop */ }
      els.dlProgressFill.style.width = '100%';
      els.dlProgressText.textContent = `¡Listo! Se guardaron ${uploaded} Shorts MP4 en tu Google Drive.`;
      showToast(`${uploaded} Shorts guardados en Google Drive`);
    } catch (err) {
      els.dlProgressText.textContent = err.message || 'No se pudieron subir los Shorts a Drive.';
      showAlert(err.message || 'No se pudieron subir los Shorts a Drive.');
    } finally {
      isBatchDownloading = false;
      els.btnSaveToDrive.disabled = false;
      setTimeout(() => { els.dlProgressBox.hidden = true; }, 6500);
    }
  }

  // Event listeners
  els.form.addEventListener('submit', handleAnalyzeSubmit);
  els.urlInput.addEventListener('input', () => previewYouTubeUrl(els.urlInput.value));
  els.btnClearUrl.addEventListener('click', () => {
    els.urlInput.value = '';
    els.btnClearUrl.hidden = true;
    els.sourcePreview.hidden = true;
    els.urlInput.focus();
  });

  els.btnToggleCustom.addEventListener('click', () => {
    const isHidden = els.customPromptWrap.hidden;
    els.customPromptWrap.hidden = !isHidden;
    els.btnToggleCustom.textContent = isHidden ? '− Ocultar indicación' : '+ Indicación extra';
  });

  els.btnAlertKey.addEventListener('click', () => openModal(els.modalKey));
  els.btnAlertTranscript.addEventListener('click', () => {
    els.transcriptWrap.hidden = false;
    els.optTranscript.focus();
    hideAlert();
  });
  els.btnCloseTranscript.addEventListener('click', () => {
    els.transcriptWrap.hidden = true;
    els.optTranscript.value = '';
  });

  els.alertClose.addEventListener('click', hideAlert);

  els.btnLoadDemo.addEventListener('click', () => {
    state.videoAuthor = 'Blender Foundation';
    els.urlInput.value = `https://www.youtube.com/watch?v=${DEMO_VIDEO.videoId}`;
    els.btnClearUrl.hidden = false;
    els.sourceThumb.hidden = false;
    els.sourceThumb.src = `https://i.ytimg.com/vi/${DEMO_VIDEO.videoId}/hqdefault.jpg`;
    els.sourceId.textContent = `ID: ${DEMO_VIDEO.videoId}`;
    els.sourceAuthor.textContent = 'Blender Foundation';
    els.sourceTitle.textContent = DEMO_VIDEO.videoTitle;
    els.sourcePreview.hidden = false;
    loadResultsIntoStudio(DEMO_VIDEO);
    showToast('Vista previa cargada (CC BY 3.0)');
  });

  // Playback controls
  els.btnPlayToggle.addEventListener('click', () => {
    if (!isDirectSource() && (!state.ytPlayer || !state.playerReady)) return;
    if (state.isPlaying) {
      playerPause();
    } else {
      const clip = getActiveClip();
      if (clip) {
        const cur = playerGetTime();
        if (cur < clip.startSeconds || cur >= clip.endSeconds - 0.5) {
          playerSeekTo(clip.startSeconds);
        }
      }
      playerPlay();
    }
  });

  els.btnPrevClip.addEventListener('click', () => {
    const list = getSortedFilteredClips();
    const idx = list.findIndex((c) => c.id === state.activeClipId);
    if (idx > 0) selectClip(list[idx - 1].id, true);
    else if (list.length) selectClip(list[list.length - 1].id, true);
  });

  els.btnNextClip.addEventListener('click', () => {
    const list = getSortedFilteredClips();
    const idx = list.findIndex((c) => c.id === state.activeClipId);
    if (idx !== -1 && idx < list.length - 1) selectClip(list[idx + 1].id, true);
    else if (list.length) selectClip(list[0].id, true);
  });

  els.btnLoopToggle.addEventListener('click', () => {
    state.loopClip = !state.loopClip;
    els.btnLoopToggle.setAttribute('aria-pressed', String(state.loopClip));
    showToast(state.loopClip ? 'Bucle del clip activado' : 'Bucle desactivado');
  });

  document.querySelectorAll('.aspect-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.aspect = btn.dataset.aspect;
      els.playerShell.dataset.aspect = state.aspect;
      els.cmdAspect.value = state.aspect;
      if (els.localCutterAspect) els.localCutterAspect.value = state.aspect;
      document.querySelectorAll('.aspect-btn').forEach((b) => b.classList.toggle('active', b === btn));
      updateSingleCommandBox();
    });
  });

  els.clipProgressTrack.addEventListener('click', (e) => {
    const clip = getActiveClip();
    if (!clip) return;
    if (!isDirectSource() && (!state.ytPlayer || !state.playerReady)) return;
    const rect = els.clipProgressTrack.getBoundingClientRect();
    const pct = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const target = clip.startSeconds + pct * (clip.endSeconds - clip.startSeconds);
    playerSeekTo(target);
  });

  els.timelineTrack.addEventListener('click', (e) => {
    const marker = e.target.closest('.timeline-marker');
    if (marker?.dataset.clipId) selectClip(marker.dataset.clipId, true);
  });

  // Fine trim buttons
  document.querySelectorAll('.trim-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const clip = getActiveClip();
      if (!clip) return;
      const target = btn.dataset.target;
      const delta = Number(btn.dataset.delta);
      const maxDur = state.videoDurationSeconds || 36000;
      if (target === 'start') {
        const next = Math.max(0, Math.min(clip.endSeconds - 3, clip.startSeconds + delta));
        clip.startSeconds = next;
        clip.startTime = formatTime(next);
        playerSeekTo(next);
      } else {
        const next = Math.min(maxDur, Math.max(clip.startSeconds + 3, clip.endSeconds + delta));
        clip.endSeconds = next;
        clip.endTime = formatTime(next);
      }
      clip.durationSeconds = clip.endSeconds - clip.startSeconds;
      clip.youtubeUrl = isDirectSource() ? state.canonicalUrl : `https://youtu.be/${state.videoId}?t=${clip.startSeconds}`;
      renderInspector();
      renderClipsList();
      renderTimelineMarkers();
    });
  });

  // Queue interactions
  els.clipsList.addEventListener('click', (e) => {
    const check = e.target.closest('.clip-check');
    if (check) {
      e.stopPropagation();
      const id = check.dataset.checkId;
      if (check.checked) state.selectedIds.add(id);
      else state.selectedIds.delete(id);
      updateStudioStats();
      return;
    }
    const card = e.target.closest('.clip-card');
    if (card?.dataset.clipId) selectClip(card.dataset.clipId, true);
  });

  els.chkSelectAll.addEventListener('change', () => {
    if (els.chkSelectAll.checked) state.selectedIds = new Set(state.clips.map((c) => c.id));
    else state.selectedIds.clear();
    updateStudioStats();
    renderClipsList();
  });

  document.querySelectorAll('.sort-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.sortBy = btn.dataset.sort;
      document.querySelectorAll('.sort-btn').forEach((b) => b.classList.toggle('active', b === btn));
      renderClipsList();
    });
  });

  els.filterCategory.addEventListener('change', () => {
    state.categoryFilter = els.filterCategory.value;
    renderClipsList();
  });

  // Inspector actions
  els.btnCopyCaption.addEventListener('click', () => {
    const clip = getActiveClip();
    if (!clip) return;
    const text = `${clip.caption || clip.title}\n\n${(clip.hashtags || []).join(' ')}`.trim();
    copyText(text, 'Caption y hashtags copiados');
  });

  els.btnCopyYtLink.addEventListener('click', () => {
    const clip = getActiveClip();
    if (!clip) return;
    copyText(`https://youtu.be/${state.videoId}?t=${clip.startSeconds}`, 'Enlace con minuto exacto copiado');
  });

  els.btnDownloadMp4.addEventListener('click', handleDownloadCurrentMp4);
  els.btnDownloadAll.addEventListener('click', () => downloadAllClips(false));
  els.btnTopDownloadAll.addEventListener('click', () => downloadAllClips(false));
  els.btnBatchScript.addEventListener('click', () => openModal(els.modalExport));
  els.btnExportOpen.addEventListener('click', () => openModal(els.modalExport));

  // Key modal
  els.btnKeyOpen.addEventListener('click', () => {
    els.inputApiKey.value = state.apiKey;
    els.selectModel.value = state.model;
    openModal(els.modalKey);
  });

  els.btnToggleKeyVis.addEventListener('click', () => {
    const isPwd = els.inputApiKey.type === 'password';
    els.inputApiKey.type = isPwd ? 'text' : 'password';
    els.btnToggleKeyVis.textContent = isPwd ? 'Ocultar' : 'Mostrar';
  });

  els.btnSaveKey.addEventListener('click', () => {
    state.apiKey = els.inputApiKey.value.trim();
    state.model = els.selectModel.value;
    if (state.apiKey) localStorage.setItem(STORAGE_KEY_API, state.apiKey);
    else localStorage.removeItem(STORAGE_KEY_API);
    localStorage.setItem(STORAGE_KEY_MODEL, state.model);
    updateKeyIndicator();
    closeModal(els.modalKey);
    showToast('Configuración guardada');
  });

  els.btnClearKey.addEventListener('click', () => {
    state.apiKey = '';
    els.inputApiKey.value = '';
    localStorage.removeItem(STORAGE_KEY_API);
    updateKeyIndicator();
    showToast('API Key eliminada del navegador');
  });

  // Export modal actions
  els.cmdAspect.addEventListener('change', () => {
    if (els.localCutterAspect) els.localCutterAspect.value = els.cmdAspect.value;
    updateSingleCommandBox();
  });
  if (els.localCutterAspect) {
    els.localCutterAspect.addEventListener('change', () => {
      els.cmdAspect.value = els.localCutterAspect.value;
      updateSingleCommandBox();
    });
  }
  els.btnCopySingleCmd.addEventListener('click', () => {
    copyText(els.singleCmdOutput.textContent, 'Comando FFmpeg copiado');
  });

  els.localMp4Input.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) handleLocalMp4Cut(file);
  });

  if (els.btnCopyCredit) {
    els.btnCopyCredit.addEventListener('click', () => {
      const clip = getActiveClip();
      const author = state.videoAuthor || els.sourceAuthor.textContent || 'Autor original';
      const title = state.videoTitle || 'Video';
      const sourceUrl = isDirectSource()
        ? state.canonicalUrl
        : `https://youtu.be/${state.videoId}${clip ? `?t=${clip.startSeconds}` : ''}`;
      const licenseText = state.licenseType === 'creative_commons'
        ? `Licencia: ${state.licenseLabel || 'Creative Commons (CC BY)'}`
        : 'Fuente original (verifica permiso antes de resubir)';
      const credit = `Créditos: "${title}" por ${author}\nEnlace original: ${sourceUrl}\n${licenseText}`;
      copyText(credit, 'Texto de crédito / atribución copiado');
    });
  }

  els.btnDlSh.addEventListener('click', () => {
    downloadFile(`cortar_clips_${state.videoId}.sh`, generateBatchScript('sh'), 'text/x-shellscript');
    showToast('Script FFmpeg .sh descargado (ejecuta: bash archivo.sh mi_video.mp4)');
  });

  els.btnDlBat.addEventListener('click', () => {
    downloadFile(`cortar_clips_${state.videoId}.bat`, generateBatchScript('bat'), 'application/x-bat');
    showToast('Script .bat descargado');
  });

  els.btnDlChapters.addEventListener('click', () => {
    const clips = [...getSelectedClipsForExport()].sort((a, b) => a.startSeconds - b.startSeconds);
    const lines = clips.map((c) => `${c.startTime} ${c.title} (${c.endTime})`);
    downloadFile(`capitulos_${state.videoId}.txt`, lines.join('\n'));
    showToast('Capítulos .txt descargados');
  });

  els.btnDlCsv.addEventListener('click', () => {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['N°', 'Título', 'Inicio', 'Fin', 'Duración (s)', 'Categoría', 'Puntaje', 'Gancho', 'Caption', 'Hashtags', 'Link'].join(',');
    const rows = getSelectedClipsForExport().map((c, i) => [
      i + 1, c.title, c.startTime, c.endTime, c.endSeconds - c.startSeconds,
      c.category, c.viralScore, c.hook, c.caption, (c.hashtags || []).join(' '),
      `https://youtu.be/${state.videoId}?t=${c.startSeconds}`
    ].map(esc).join(','));
    downloadFile(`clips_${state.videoId}.csv`, [header, ...rows].join('\n'), 'text/csv;charset=utf-8');
    showToast('Archivo CSV descargado');
  });

  els.btnDlJson.addEventListener('click', () => {
    const payload = {
      videoId: state.videoId,
      videoUrl: state.canonicalUrl,
      videoTitle: state.videoTitle,
      summary: state.summary,
      clips: getSelectedClipsForExport()
    };
    downloadFile(`clips_${state.videoId}.json`, JSON.stringify(payload, null, 2), 'application/json');
    showToast('Archivo JSON descargado');
  });

  els.btnCopyAllLinks.addEventListener('click', () => {
    const text = getSelectedClipsForExport()
      .map((c, i) => `${i + 1}. ${c.title} (${c.startTime}–${c.endTime}): https://youtu.be/${state.videoId}?t=${c.startSeconds}`)
      .join('\n');
    copyText(text, 'Todos los links copiados');
  });

  // Google Drive & Local MP4 direct flow listeners
  if (els.btnConnectDrive) els.btnConnectDrive.addEventListener('click', openGoogleDrivePicker);
  if (els.btnModalConnectDrive) els.btnModalConnectDrive.addEventListener('click', openGoogleDrivePicker);
  if (els.btnDisconnectDrive) els.btnDisconnectDrive.addEventListener('click', revokeDriveToken);
  if (els.heroMp4Input) {
    els.heroMp4Input.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) handleHeroLocalVideoSelect(file);
    });
  }
  if (els.btnSaveToDrive) els.btnSaveToDrive.addEventListener('click', openDriveSaveConfirm);
  if (els.btnConfirmDriveUpload) els.btnConfirmDriveUpload.addEventListener('click', uploadCutShortsToDrive);

  // Modal close handlers
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal($(btn.dataset.closeModal)));
  });

  [els.modalKey, els.modalExport, els.modalDriveConfirm].forEach((backdrop) => {
    if (!backdrop) return;
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal(backdrop);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal(els.modalKey);
      closeModal(els.modalExport);
      closeModal(els.modalDriveConfirm);
    }
  });

  // Init (keep key badge hidden until capabilities confirms a client key is actually needed)
  els.selectModel.value = state.model;
  els.btnKeyOpen.hidden = true;
  updateDriveButtonsUi();
  loadCapabilities();
})();
