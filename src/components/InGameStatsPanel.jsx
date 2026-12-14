import React, { useEffect, useRef, useState } from 'react';
import {
  RotateCcw,
  Plus,
  Minus,
  Swords,
  Coins,
  Shield,
  Flame,
  Crown,
  Clock,
  ScanEye,
  StopCircle,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Monitor,
  ShieldCheck
} from 'lucide-react';
import { HEADER_STYLES } from './InGameHudScene.jsx';
import { useDraft } from '../context/DraftContext.jsx';
import { subscribeCameraStream } from '../utils/webrtcPool.js';

const OCR_STORAGE_KEY = 'kg2_ocr_calibration_v2';

// Normalized 16:9 MLBB Spectator Top HUD bounding boxes (x, y, w, h in 0..1)
const DEFAULT_ROIS = {
  blueLords: { x: 0.303, y: 0.008, w: 0.022, h: 0.036, label: 'B.Lord', group: 'lords', channel: 'white', color: '#38bdf8' },
  blueTurrets: { x: 0.346, y: 0.008, w: 0.022, h: 0.036, label: 'B.Turret', group: 'turrets', channel: 'white', color: '#60a5fa' },
  blueGold: { x: 0.386, y: 0.008, w: 0.044, h: 0.036, label: 'B.Gold', group: 'gold', channel: 'gold', color: '#facc15' },
  blueKills: { x: 0.440, y: 0.006, w: 0.036, h: 0.040, label: 'B.Kill', group: 'kills', channel: 'blue', color: '#0ea5e9' },
  gameTime: { x: 0.476, y: 0.008, w: 0.048, h: 0.036, label: 'Waktu', group: 'time', channel: 'white', color: '#25c471' },
  redKills: { x: 0.530, y: 0.006, w: 0.036, h: 0.040, label: 'R.Kill', group: 'kills', channel: 'red', color: '#f43f5e' },
  redGold: { x: 0.590, y: 0.008, w: 0.044, h: 0.036, label: 'R.Gold', group: 'gold', channel: 'gold', color: '#fbbf24' },
  redTurrets: { x: 0.652, y: 0.008, w: 0.022, h: 0.036, label: 'R.Turret', group: 'turrets', channel: 'white', color: '#fb7185' },
  redLords: { x: 0.694, y: 0.008, w: 0.022, h: 0.036, label: 'R.Lord', group: 'lords', channel: 'white', color: '#fda4af' }
};

const DEFAULT_OCR_SETTINGS = {
  offsetX: 0,
  offsetY: 0,
  scaleX: 1,
  scaleY: 1,
  thresholdRatio: 0.55,
  intervalMs: 1500,
  sourceMode: 'auto', // 'auto' | 'display'
  stabilityFilter: true, // require plausible delta or 2 consistent reads
  showCropDebug: true, // show exact binarized crops fed to Tesseract
  fields: {
    kills: true,
    gold: true,
    turrets: true,
    lords: true,
    time: true
  }
};

const OCR_PRESETS = [
  { id: 'fullscreen', label: '16:9 Fullscreen', offsetX: 0, offsetY: 0, scaleX: 1, scaleY: 1 },
  { id: 'windowed', label: 'Windowed (Title Bar)', offsetX: 0, offsetY: 0.025, scaleX: 1, scaleY: 1 },
  { id: 'emulator', label: 'Emulator (LD/BS)', offsetX: 0, offsetY: 0.035, scaleX: 0.96, scaleY: 1 }
];

function loadSavedOcrSettings() {
  try {
    const raw = window.localStorage.getItem(OCR_STORAGE_KEY);
    if (!raw) return DEFAULT_OCR_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_OCR_SETTINGS,
      ...parsed,
      fields: {
        ...DEFAULT_OCR_SETTINGS.fields,
        ...(parsed?.fields || {})
      }
    };
  } catch {
    return DEFAULT_OCR_SETTINGS;
  }
}

function getAdjustedRoi(base, { offsetX = 0, offsetY = 0, scaleX = 1, scaleY = 1 }) {
  const centerX = 0.5;
  const x = centerX + (base.x - centerX) * scaleX + offsetX;
  const w = base.w * scaleX;
  const y = Math.max(0, Math.min(0.95, base.y * scaleY + offsetY));
  const h = Math.max(0.012, Math.min(0.2, base.h * scaleY));
  return {
    x: Math.max(0, Math.min(0.98, x)),
    y,
    w: Math.max(0.01, Math.min(0.3, w)),
    h
  };
}

function parseGoldValue(val) {
  const s = String(val || '').trim().toUpperCase();
  const m = s.match(/(\d+(?:\.\d)?)/);
  if (!m) return null;
  const n = parseFloat(m[1]);
  return Number.isNaN(n) ? null : n;
}

/**
 * Smart MLBB Gold parser:
 * - Handles "32.1K", "43K", "4.5", and missing decimal dots like "321" -> "32.1K" when current gold > 2K
 * - Rejects impossible garbage values (> 150K)
 */
function formatDetectedGold(raw, currentGoldStr = '') {
  const clean = String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/,/g, '.')
    .replace(/[Oo]/g, '0')
    .replace(/[Il|]/g, '1');

  const withDecK = clean.match(/(\d{1,3}\.\d)\s*K?/);
  if (withDecK) {
    const num = parseFloat(withDecK[1]);
    if (!Number.isNaN(num) && num >= 0 && num <= 150) {
      return `${num.toFixed(1)}K`;
    }
  }

  const intWithK = clean.match(/(\d{1,3})\s*K/);
  if (intWithK) {
    const num = parseInt(intWithK[1], 10);
    if (!Number.isNaN(num) && num >= 0 && num <= 150) {
      return `${num.toFixed(1)}K`;
    }
  }

  const digits = clean.replace(/[^0-9]/g, '');
  if (!digits) return null;
  const curK = parseGoldValue(currentGoldStr) ?? 0;

  // Missing decimal dot heuristic (e.g. "321" when actual is "32.1K", or "45" when actual is "4.5K")
  if (digits.length === 3) {
    const asDec = parseInt(digits, 10) / 10; // 321 -> 32.1K
    const asRaw = parseInt(digits, 10) / 1000; // 850 -> 0.9K
    if (curK >= 2.0 || (asDec >= 10 && asDec <= 120 && Math.abs(asDec - curK) < Math.abs(asRaw - curK))) {
      return `${asDec.toFixed(1)}K`;
    }
    return `${asRaw.toFixed(1)}K`;
  }
  if (digits.length === 2) {
    const asInt = parseInt(digits, 10);
    const asDec = asInt / 10; // 45 -> 4.5K
    if (curK > 0 && Math.abs(asDec - curK) <= Math.abs(asInt - curK)) {
      return `${asDec.toFixed(1)}K`;
    }
    if (asInt <= 120) return `${asInt.toFixed(1)}K`;
  }
  return null;
}

function parseValidGameTime(raw) {
  const clean = String(raw || '')
    .trim()
    .replace(/[Oo]/g, '0')
    .replace(/[Il|]/g, '1')
    .replace(/[.;]/g, ':');
  const m = clean.match(/(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const mm = parseInt(m[1], 10);
  const ss = parseInt(m[2], 10);
  if (Number.isNaN(mm) || Number.isNaN(ss) || mm < 0 || mm > 59 || ss < 0 || ss > 59) {
    return null;
  }
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

function timeToSec(t) {
  const m = String(t || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
}

function extractChannelValue(r, g, b, channel) {
  if (channel === 'blue') {
    // Cyan/Sky blue kill text pops strongly in B+G vs R
    return Math.min(255, Math.max(b, g) * 0.85 + Math.max(0, b - r) * 0.35);
  }
  if (channel === 'red') {
    // Crimson/Red kill text pops strongly in R vs G/B
    return Math.min(255, r * 0.9 + Math.max(0, r - (g + b) * 0.45) * 0.45);
  }
  if (channel === 'gold') {
    // Warm yellow gold numbers pop in R+G
    return Math.min(255, r * 0.55 + g * 0.45);
  }
  // White digits (Time, Turret, Lord)
  return r * 0.299 + g * 0.587 + b * 0.114;
}

export default function InGameStatsPanel({ state, controlScene, emit }) {
  const { socket, camStatus } = useDraft();
  const { teams, broadcast } = state;
  const ingame = broadcast?.ingame || {};
  const ingameRef = useRef(ingame);
  useEffect(() => {
    ingameRef.current = ingame;
  }, [ingame]);

  // Auto-OCR State & Persistent Calibration Settings
  const [ocrActive, setOcrActive] = useState(false);
  const [ocrSettingsOpen, setOcrSettingsOpen] = useState(false);
  const [ocrStatus, setOcrStatus] = useState('');
  const [ocrLastRead, setOcrLastRead] = useState(null);
  const [cropPreviews, setCropPreviews] = useState({});
  const [ocrSettings, setOcrSettings] = useState(loadSavedOcrSettings);
  const [previewZoomTop, setPreviewZoomTop] = useState(true);

  const ocrSettingsRef = useRef(ocrSettings);
  const videoRef = useRef(null);
  const ownedStreamRef = useRef(null);
  const unsubGameplayRef = useRef(null);
  const workerRef = useRef(null);
  const intervalRef = useRef(null);
  const busyRef = useRef(false);
  const pendingVoteRef = useRef({}); // key -> { value, count }

  useEffect(() => {
    ocrSettingsRef.current = ocrSettings;
    try {
      window.localStorage.setItem(OCR_STORAGE_KEY, JSON.stringify(ocrSettings));
    } catch {}
  }, [ocrSettings]);

  const updateOcrSettings = (patch) => {
    setOcrSettings((prev) => ({
      ...prev,
      ...patch,
      fields: patch.fields ? { ...prev.fields, ...patch.fields } : prev.fields
    }));
  };

  const stopOcr = async () => {
    if (intervalRef.current) {
      clearTimeout(intervalRef.current);
      intervalRef.current = null;
    }
    if (unsubGameplayRef.current) {
      try { unsubGameplayRef.current(); } catch {}
      unsubGameplayRef.current = null;
    }
    if (ownedStreamRef.current) {
      ownedStreamRef.current.getTracks().forEach((t) => t.stop());
      ownedStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (workerRef.current) {
      try { await workerRef.current.terminate(); } catch {}
      workerRef.current = null;
    }
    pendingVoteRef.current = {};
    setOcrActive(false);
    setOcrStatus('');
    setOcrLastRead(null);
    setCropPreviews({});
  };

  useEffect(() => {
    return () => {
      stopOcr();
    };
  }, []);

  const acceptWithStability = (key, candidate) => {
    const cfg = ocrSettingsRef.current;
    if (!cfg.stabilityFilter) return true;

    const cur = ingameRef.current?.[key];
    // If identical to current live value, no need to emit
    if (cur === candidate) {
      pendingVoteRef.current[key] = { value: candidate, count: 2 };
      return false;
    }

    // Check plausibility against current value
    let plausible = false;
    if (key === 'blueKills' || key === 'redKills') {
      const curNum = Number(cur) || 0;
      plausible = candidate >= curNum && candidate - curNum <= 4;
    } else if (key === 'blueTurrets' || key === 'redTurrets') {
      const curNum = Number(cur) || 0;
      plausible = candidate >= curNum && candidate - curNum <= 2 && candidate <= 9;
    } else if (key === 'blueLords' || key === 'redLords') {
      const curNum = Number(cur) || 0;
      plausible = candidate >= curNum && candidate - curNum <= 1 && candidate <= 10;
    } else if (key === 'blueGold' || key === 'redGold') {
      const curK = parseGoldValue(cur) ?? 0;
      const nextK = parseGoldValue(candidate);
      plausible = nextK !== null && nextK >= curK - 0.5 && nextK - curK <= 4.5;
    } else if (key === 'gameTime') {
      const curSec = timeToSec(cur);
      const nextSec = timeToSec(candidate);
      plausible =
        nextSec !== null &&
        (curSec === null || curSec === 0 || (nextSec >= curSec && nextSec - curSec <= 25));
    }

    if (plausible) {
      pendingVoteRef.current[key] = { value: candidate, count: 2 };
      return true;
    }

    // For larger jumps (e.g. joining mid-match or resetting), require 2 consecutive identical reads!
    const prevVote = pendingVoteRef.current[key];
    if (prevVote && prevVote.value === candidate) {
      prevVote.count += 1;
      if (prevVote.count >= 2) {
        return true;
      }
      return false;
    }
    pendingVoteRef.current[key] = { value: candidate, count: 1 };
    return false;
  };

  const startOcr = async () => {
    try {
      let stream = null;
      const preferAutoGameplay = ocrSettingsRef.current.sourceMode !== 'display';

      if (preferAutoGameplay && camStatus?.gameplay && socket) {
        setOcrStatus('Menghubungkan ke stream Share Gameplay...');
        stream = await new Promise((resolve) => {
          let settled = false;
          const timer = setTimeout(() => {
            if (!settled) {
              settled = true;
              resolve(null);
            }
          }, 1200);
          unsubGameplayRef.current = subscribeCameraStream(socket, 'gameplay', (s) => {
            if (s && !settled) {
              settled = true;
              clearTimeout(timer);
              resolve(s);
            }
          });
        });
        if (!stream && unsubGameplayRef.current) {
          unsubGameplayRef.current();
          unsubGameplayRef.current = null;
        }
      }

      if (!stream) {
        setOcrStatus('Pilih jendela/layar Mobile Legends...');
        stream = await navigator.mediaDevices.getDisplayMedia({
          video: { frameRate: 10 },
          audio: false
        });
        ownedStreamRef.current = stream;
        stream.getVideoTracks()[0].onended = () => {
          stopOcr();
        };
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }

      setOcrActive(true);
      setOcrSettingsOpen(true);
      setOcrStatus('Memuat mesin OCR lokal (±3 dtk)...');

      emit('broadcast:update', { ingame: { ...ingameRef.current, mode: 'custom' } });

      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('eng');
      await worker.setParameters({
        tessedit_char_whitelist: '0123456789.:Kk',
        tessedit_pageseg_mode: '7'
      });
      workerRef.current = worker;
      setOcrStatus('Auto-OCR Aktif — cek strip kotak hitam-putih di bawah agar angka terlihat tajam.');

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });

      const scanFrame = async () => {
        if (busyRef.current || !videoRef.current || !workerRef.current) return;
        const vid = videoRef.current;
        if (!vid.videoWidth || !vid.videoHeight) return;
        busyRef.current = true;
        try {
          const cfg = ocrSettingsRef.current;
          const patch = {};
          const nextCrops = {};
          const keys = Object.keys(DEFAULT_ROIS);

          for (const key of keys) {
            const base = DEFAULT_ROIS[key];
            if (!cfg.fields?.[base.group]) continue;

            const adj = getAdjustedRoi(base, cfg);
            const sx = Math.floor(adj.x * vid.videoWidth);
            const sy = Math.floor(adj.y * vid.videoHeight);
            const sw = Math.max(10, Math.floor(adj.w * vid.videoWidth));
            const sh = Math.max(8, Math.floor(adj.h * vid.videoHeight));

            const pad = 14;
            const scale = 4;
            const dw = Math.floor(sw * scale);
            const dh = Math.floor(sh * scale);
            canvas.width = dw + pad * 2;
            canvas.height = dh + pad * 2;
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(vid, sx, sy, sw, sh, pad, pad, dw, dh);

            const imgData = ctx.getImageData(pad, pad, dw, dh);
            const px = imgData.data;
            let maxVal = 0;
            let minVal = 255;
            const vals = new Float32Array(dw * dh);
            for (let i = 0, p = 0; i < px.length; i += 4, p += 1) {
              const v = extractChannelValue(px[i], px[i + 1], px[i + 2], base.channel);
              vals[p] = v;
              if (v > maxVal) maxVal = v;
              if (v < minVal) minVal = v;
            }

            const ratio = Number(cfg.thresholdRatio) || 0.55;
            const dynamicRange = maxVal - minVal;
            const thresh =
              dynamicRange < 35
                ? 255 // flat background with no bright text -> all white (blank)
                : Math.max(90, Math.min(225, minVal + dynamicRange * ratio));

            for (let i = 0, p = 0; i < px.length; i += 4, p += 1) {
              const out = vals[p] >= thresh ? 0 : 255;
              px[i] = out;
              px[i + 1] = out;
              px[i + 2] = out;
              px[i + 3] = 255;
            }
            ctx.putImageData(imgData, pad, pad);

            const { data } = await workerRef.current.recognize(canvas);
            const raw = String(data?.text || '').trim().replace(/\s+/g, '');
            const conf = Math.round(Number(data?.confidence) || 0);

            let parsedVal = null;
            if (key === 'blueKills' || key === 'redKills') {
              const num = parseInt(raw.replace(/[^0-9]/g, ''), 10);
              if (!Number.isNaN(num) && num >= 0 && num <= 99) parsedVal = num;
            } else if (key === 'blueTurrets' || key === 'redTurrets') {
              const num = parseInt(raw.replace(/[^0-9]/g, ''), 10);
              if (!Number.isNaN(num) && num >= 0 && num <= 9) parsedVal = num;
            } else if (key === 'blueLords' || key === 'redLords') {
              const num = parseInt(raw.replace(/[^0-9]/g, ''), 10);
              if (!Number.isNaN(num) && num >= 0 && num <= 10) parsedVal = num;
            } else if (key === 'blueGold' || key === 'redGold') {
              parsedVal = formatDetectedGold(raw, ingameRef.current?.[key]);
            } else if (key === 'gameTime') {
              parsedVal = parseValidGameTime(raw);
            }

            if (parsedVal !== null && acceptWithStability(key, parsedVal)) {
              patch[key] = parsedVal;
            }

            if (cfg.showCropDebug) {
              nextCrops[key] = {
                img: canvas.toDataURL('image/png'),
                raw: raw || '—',
                parsed: parsedVal !== null ? String(parsedVal) : '—',
                conf
              };
            }
          }

          if (cfg.showCropDebug) {
            setCropPreviews(nextCrops);
          }

          if (Object.keys(patch).length > 0) {
            emit('broadcast:update', { ingame: patch });
            setOcrLastRead((prev) => ({ ...(prev || {}), ...patch }));
            setOcrStatus('Auto-OCR Aktif — data tersinkron ke Header HUD');
          }
        } catch (err) {
          setOcrStatus(`OCR warning: ${err.message}`);
        } finally {
          busyRef.current = false;
        }
      };

      // Self-rescheduling loop: zero overlapping OCR ticks & instant reaction to intervalMs slider changes
      const runLoop = async () => {
        if (!workerRef.current) return;
        await scanFrame();
        if (!workerRef.current) return;
        const delay = Math.max(800, Number(ocrSettingsRef.current.intervalMs) || 1500);
        intervalRef.current = setTimeout(runLoop, delay);
      };
      runLoop();
    } catch (err) {
      setOcrStatus(`Dibatalkan: ${err?.message || 'akses layar dibatalkan'}`);
      stopOcr();
    }
  };

  const updateIngame = (patch) => {
    emit('broadcast:update', { ingame: { ...ingame, ...patch } });
  };

  const adjustNum = (field, delta, step = 1, min = 0) => {
    const raw = String(ingame[field] ?? 0).replace(/[^0-9.-]/g, '');
    const cur = parseFloat(raw) || 0;
    const next = Math.max(min, Number((cur + delta * step).toFixed(1)));
    updateIngame({ [field]: field.includes('Gold') ? `${next.toFixed(1)}K` : next });
  };

  const statRows = [
    { label: 'Kill', icon: Swords, blueKey: 'blueKills', redKey: 'redKills', step: 1 },
    { label: 'Gold (K)', icon: Coins, blueKey: 'blueGold', redKey: 'redGold', step: 0.5, isText: true },
    { label: 'Turret', icon: Shield, blueKey: 'blueTurrets', redKey: 'redTurrets', step: 1 },
    { label: 'Turtle', icon: Flame, blueKey: 'blueTurtles', redKey: 'redTurtles', step: 1 },
    { label: 'Lord', icon: Crown, blueKey: 'blueLords', redKey: 'redLords', step: 1 }
  ];

  const fieldToggles = [
    { key: 'kills', label: 'Kill' },
    { key: 'gold', label: 'Gold' },
    { key: 'turrets', label: 'Turret' },
    { key: 'lords', label: 'Lord' },
    { key: 'time', label: 'Waktu' }
  ];

  return (
    <div className="space-y-2.5">
      {/* Compact 1-Row Toolbar: Header Style + Auto-OCR + Pengaturan OCR + Clock + Reset */}
      <div className="flex flex-wrap items-center justify-between gap-2 admin-bg-canvas border border-white/[0.08] rounded-lg px-2.5 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={ingame.headerStyle || 'm7-lightning'}
            onChange={(e) => updateIngame({ headerStyle: e.target.value, mode: 'custom' })}
            className="admin-bg-surface border border-white/[0.12] rounded-md text-white text-[11px] font-medium px-2 py-1 focus:outline-none"
          >
            {HEADER_STYLES.map((h) => (
              <option key={h.id} value={h.id} className="admin-bg-surface text-white">
                {h.name}
              </option>
            ))}
          </select>

          {controlScene === 'ingame-caster' && (
            <select
              value={ingame.casterCamSlot || 'caster1'}
              onChange={(e) => updateIngame({ casterCamSlot: e.target.value })}
              className="admin-bg-surface border border-[#d4b675]/45 rounded-md text-[#d4b675] text-[11px] font-medium px-2 py-1 focus:outline-none"
            >
              <option value="caster1" className="admin-bg-surface text-white">
                Cam: Caster 1
              </option>
              <option value="caster2" className="admin-bg-surface text-white">
                Cam: Caster 2
              </option>
              <option value="dual" className="admin-bg-surface text-white">
                Cam: 2 Caster
              </option>
              <option value="casterFull" className="admin-bg-surface text-white">
                Cam: Caster Full
              </option>
            </select>
          )}

          {!ocrActive ? (
            <button
              type="button"
              onClick={startOcr}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#25c471]/20 hover:bg-[#25c471]/35 border border-[#25c471]/50 text-[#4be392] text-[11px] font-bold transition"
              title="Mulai deteksi otomatis Kill, Gold, Turret, Lord & Waktu dari layar game MLBB"
            >
              <ScanEye className="w-3.5 h-3.5" />
              <span>Mulai Auto-OCR</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopOcr}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-500/25 hover:bg-rose-500/40 border border-rose-400/55 text-rose-200 text-[11px] font-bold animate-pulse transition"
              title="Hentikan Auto-OCR"
            >
              <StopCircle className="w-3.5 h-3.5" />
              <span>Stop OCR</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setOcrSettingsOpen((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-semibold transition ${
              ocrSettingsOpen
                ? 'bg-[#d4b675]/20 border-[#d4b675]/55 text-[#d4b675]'
                : 'bg-white/[0.04] hover:bg-white/[0.1] border-white/[0.12] text-white/80'
            }`}
            title="Buka pengaturan, kalibrasi posisi kotak ROI & preview Auto-OCR"
          >
            <SlidersHorizontal className="w-3 h-3" />
            <span>Pengaturan OCR</span>
            {ocrSettingsOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-[#4be392] shrink-0" />
          <input
            type="text"
            value={ingame.gameTime || '00:00'}
            onChange={(e) => updateIngame({ gameTime: e.target.value })}
            placeholder="00:00"
            className="admin-bg-surface border border-white/[0.12] rounded-md w-16 px-1.5 py-1 text-center font-mono text-[11px] font-bold text-white focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              pendingVoteRef.current = {};
              setOcrLastRead(null);
              emit('broadcast:resetIngame');
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-[10.5px] text-white/75"
            title="Reset semua statistik In-Game"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Persistent video mount inside OCR Settings Drawer */}
      <div className={ocrSettingsOpen ? 'block' : 'hidden'}>
        <div className="admin-bg-canvas border border-white/[0.1] rounded-lg p-3 space-y-3">
          {/* OCR Settings Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/[0.07]">
            <div className="flex items-center gap-2">
              <ScanEye className="w-4 h-4 text-[#4be392]" />
              <div>
                <div className="text-xs font-bold text-white">
                  Pengaturan &amp; Kalibrasi Auto-OCR MLBB (Pro Channel)
                </div>
                <div className="text-[10.5px] text-white/50">
                  {ocrStatus || 'Atur posisi kotak baca (ROI), skala X/Y, dan filter anti-salah baca.'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => updateOcrSettings({ stabilityFilter: !ocrSettings.stabilityFilter })}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[10.5px] font-semibold ${
                  ocrSettings.stabilityFilter
                    ? 'bg-[#25c471]/15 border-[#25c471]/50 text-[#4be392]'
                    : 'bg-white/[0.04] border-white/[0.1] text-white/55'
                }`}
                title="Cegah angka loncat acak akibat efek skill/bayangan"
              >
                <ShieldCheck className="w-3 h-3" />
                <span>Filter Akurasi: {ocrSettings.stabilityFilter ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => setOcrSettings(DEFAULT_OCR_SETTINGS)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-[10.5px] text-white/75"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Kalibrasi</span>
              </button>
            </div>
          </div>

          {/* Source, Scan Interval & Quick HUD Presets */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px]">
            <label className="space-y-1">
              <span className="block text-[10px] font-mono uppercase tracking-wider text-white/50">
                Sumber Video OCR
              </span>
              <select
                value={ocrSettings.sourceMode}
                onChange={(e) => updateOcrSettings({ sourceMode: e.target.value })}
                className="w-full admin-bg-surface border border-white/[0.12] rounded-md px-2 py-1.5 text-[11px] text-white focus:outline-none"
              >
                <option value="auto" className="admin-bg-surface text-white">
                  Otomatis (Share Gameplay / Layar)
                </option>
                <option value="display" className="admin-bg-surface text-white">
                  Selalu Pilih Jendela / Layar Baru
                </option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="block text-[10px] font-mono uppercase tracking-wider text-white/50">
                Interval Baca
              </span>
              <select
                value={ocrSettings.intervalMs}
                onChange={(e) => updateOcrSettings({ intervalMs: Number(e.target.value) })}
                className="w-full admin-bg-surface border border-white/[0.12] rounded-md px-2 py-1.5 text-[11px] text-white focus:outline-none"
              >
                <option value={1000} className="admin-bg-surface text-white">Cepat (1.0 detik)</option>
                <option value={1500} className="admin-bg-surface text-white">Standar (1.5 detik)</option>
                <option value={2500} className="admin-bg-surface text-white">Hemat CPU (2.5 detik)</option>
              </select>
            </label>

            <div className="space-y-1">
              <span className="block text-[10px] font-mono uppercase tracking-wider text-white/50">
                Preset Posisi HUD
              </span>
              <div className="flex flex-wrap gap-1">
                {OCR_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      updateOcrSettings({
                        offsetX: p.offsetX,
                        offsetY: p.offsetY,
                        scaleX: p.scaleX,
                        scaleY: p.scaleY
                      })
                    }
                    className="px-2 py-1 rounded-md bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.1] text-[10px] text-white/85"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Visual Video Preview + Color-Coded ROI Alignment Boxes */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="inline-flex items-center gap-1.5 text-white/70 font-medium">
                <Monitor className="w-3.5 h-3.5 text-[#d4b675]" />
                <span>Preview Area Baca (ROI)</span>
                {!ocrActive && (
                  <span className="text-white/40 font-normal">
                    — klik &quot;Mulai Auto-OCR&quot; untuk melihat layar game secara live
                  </span>
                )}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateOcrSettings({ showCropDebug: !ocrSettings.showCropDebug })}
                  className={`px-2 py-0.5 rounded border text-[10px] ${
                    ocrSettings.showCropDebug
                      ? 'border-sky-400/45 bg-sky-400/15 text-sky-200'
                      : 'border-white/[0.12] bg-white/[0.04] text-white/60'
                  }`}
                >
                  Debug Kotak: {ocrSettings.showCropDebug ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewZoomTop((v) => !v)}
                  className="px-2 py-0.5 rounded border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.1] text-[10px] text-white/75"
                >
                  {previewZoomTop ? 'Full 16:9' : 'Zoom Header Atas'}
                </button>
              </div>
            </div>

            <div
              className={`relative w-full bg-black rounded-lg overflow-hidden border border-white/[0.12] ${
                previewZoomTop ? 'h-[110px]' : 'aspect-video'
              }`}
            >
              <div className="relative w-full aspect-video">
                <video
                  ref={videoRef}
                  muted
                  playsInline
                  className="w-full h-full object-fill"
                />
                {!ocrActive && (
                  <div className="absolute inset-0 bg-gradient-to-b from-white/[0.04] to-transparent flex items-end justify-center pb-3 pointer-events-none">
                    <span className="font-mono text-[10px] text-white/40">
                      Garis putus-putus di atas menunjukkan posisi kotak baca MLBB Top HUD
                    </span>
                  </div>
                )}
                {Object.entries(DEFAULT_ROIS).map(([k, r]) => {
                  if (!ocrSettings.fields?.[r.group]) return null;
                  const adj = getAdjustedRoi(r, ocrSettings);
                  return (
                    <div
                      key={k}
                      className="absolute border border-dashed pointer-events-none"
                      style={{
                        left: `${adj.x * 100}%`,
                        top: `${adj.y * 100}%`,
                        width: `${adj.w * 100}%`,
                        height: `${adj.h * 100}%`,
                        borderColor: r.color,
                        backgroundColor: `${r.color}18`
                      }}
                      title={r.label}
                    >
                      <span
                        className="absolute -bottom-3.5 left-0 text-[8px] font-mono font-bold px-0.5 leading-none bg-black/80 whitespace-nowrap"
                        style={{ color: r.color }}
                      >
                        {r.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Live Binarized Crop Debug Strip (shows EXACT black-on-white image Tesseract reads!) */}
          {ocrActive && ocrSettings.showCropDebug && Object.keys(cropPreviews).length > 0 && (
            <div className="space-y-1">
              <div className="text-[10px] font-mono uppercase tracking-wider text-white/45">
                Tangkapan Biner Mesin OCR (Pastikan angka terlihat hitam pekat &amp; tidak terpotong)
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-1.5">
                {Object.entries(DEFAULT_ROIS).map(([k, r]) => {
                  const item = cropPreviews[k];
                  if (!item) return null;
                  return (
                    <div
                      key={k}
                      className="rounded border border-white/[0.1] bg-black/50 p-1 flex flex-col items-center gap-1"
                    >
                      <span className="font-mono text-[8.5px] font-bold" style={{ color: r.color }}>
                        {r.label}
                      </span>
                      <img
                        src={item.img}
                        alt={r.label}
                        className="h-6 w-full object-contain bg-white rounded-sm"
                      />
                      <span className="font-mono text-[9.5px] font-bold text-white truncate max-w-full">
                        {item.parsed}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5 Precision Calibration Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 bg-black/35 border border-white/[0.07] rounded-lg p-2.5 text-[11px]">
            <label className="space-y-1">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-white/65">Geser Y (Atas/Bawah)</span>
                <span className="font-mono text-[#4be392]">{(ocrSettings.offsetY * 100).toFixed(1)}%</span>
              </div>
              <input
                type="range"
                min={-0.05}
                max={0.1}
                step={0.002}
                value={ocrSettings.offsetY}
                onChange={(e) => updateOcrSettings({ offsetY: Number(e.target.value) })}
                className="w-full accent-[#25c471]"
              />
            </label>

            <label className="space-y-1">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-white/65">Geser X (Kiri/Kanan)</span>
                <span className="font-mono text-sky-300">{(ocrSettings.offsetX * 100).toFixed(1)}%</span>
              </div>
              <input
                type="range"
                min={-0.1}
                max={0.1}
                step={0.002}
                value={ocrSettings.offsetX}
                onChange={(e) => updateOcrSettings({ offsetX: Number(e.target.value) })}
                className="w-full accent-sky-400"
              />
            </label>

            <label className="space-y-1">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-white/65">Skala Lebar (X)</span>
                <span className="font-mono text-[#d4b675]">{Math.round(ocrSettings.scaleX * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.75}
                max={1.25}
                step={0.01}
                value={ocrSettings.scaleX}
                onChange={(e) => updateOcrSettings({ scaleX: Number(e.target.value) })}
                className="w-full accent-[#d4b675]"
              />
            </label>

            <label className="space-y-1">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-white/65">Skala Tinggi (Y)</span>
                <span className="font-mono text-purple-300">{Math.round((ocrSettings.scaleY ?? 1) * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.75}
                max={1.35}
                step={0.01}
                value={ocrSettings.scaleY ?? 1}
                onChange={(e) => updateOcrSettings({ scaleY: Number(e.target.value) })}
                className="w-full accent-purple-400"
              />
            </label>

            <label className="space-y-1">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-white/65">Kontras Angka</span>
                <span className="font-mono text-white/85">{Math.round(ocrSettings.thresholdRatio * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.35}
                max={0.75}
                step={0.01}
                value={ocrSettings.thresholdRatio}
                onChange={(e) => updateOcrSettings({ thresholdRatio: Number(e.target.value) })}
                className="w-full accent-white"
              />
            </label>
          </div>

          {/* Toggle Fields to Read + Clean Last-Read Badges */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-mono uppercase text-white/45 mr-1">
                Baca Otomatis:
              </span>
              {fieldToggles.map((f) => {
                const enabled = Boolean(ocrSettings.fields?.[f.key]);
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() =>
                      updateOcrSettings({
                        fields: { [f.key]: !enabled }
                      })
                    }
                    className={`px-2 py-0.5 rounded-md border text-[10.5px] font-semibold transition ${
                      enabled
                        ? 'bg-[#25c471]/15 border-[#25c471]/50 text-[#4be392]'
                        : 'bg-white/[0.03] border-white/[0.1] text-white/40 hover:text-white/70'
                    }`}
                  >
                    {enabled ? '✓ ' : ''}{f.label}
                  </button>
                );
              })}
            </div>

            {ocrLastRead && (
              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                <span className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-400/30 text-sky-200">
                  Kill {ocrLastRead.blueKills ?? '-'}:{ocrLastRead.redKills ?? '-'}
                </span>
                <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/30 text-amber-200">
                  Gold {ocrLastRead.blueGold ?? '-'}/{ocrLastRead.redGold ?? '-'}
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/30 text-emerald-200">
                  Waktu {ocrLastRead.gameTime ?? '-'}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Compact Status Indicator when OCR is Active while Settings Drawer is Collapsed */}
      {ocrActive && !ocrSettingsOpen && (
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#25c471]/10 border border-[#25c471]/35 text-[10.5px]">
          <span className="font-mono text-[#4be392] truncate">
            {ocrStatus || 'Auto-OCR Aktif...'}
          </span>
          <button
            type="button"
            onClick={() => setOcrSettingsOpen(true)}
            className="text-[10px] font-semibold text-[#d4b675] hover:underline shrink-0"
          >
            Kalibrasi ROI
          </button>
        </div>
      )}

      {/* Compact Blue vs Red Stat Counters */}
      <div className="space-y-1">
        <div className="grid grid-cols-11 gap-1.5 px-2 font-mono text-[9.5px] uppercase tracking-wider text-white/45">
          <div className="col-span-4 text-sky-300 font-bold truncate">{teams.blue.name}</div>
          <div className="col-span-3 text-center">STAT</div>
          <div className="col-span-4 text-right text-rose-300 font-bold truncate">
            {teams.red.name}
          </div>
        </div>

        {statRows.map((row) => {
          const Icon = row.icon;
          return (
            <div
              key={row.label}
              className="grid grid-cols-11 items-center gap-1.5 px-2 py-1 rounded-lg admin-bg-canvas border border-white/[0.07]"
            >
              {/* Blue Counter */}
              <div className="col-span-4 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => adjustNum(row.blueKey, -1, row.step)}
                  className="w-6 h-6 rounded flex items-center justify-center bg-white/[0.05] hover:bg-white/[0.12] text-white/75 shrink-0"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <input
                  type={row.isText ? 'text' : 'number'}
                  step={row.step}
                  value={ingame[row.blueKey] ?? (row.isText ? '0.0K' : 0)}
                  onChange={(e) =>
                    updateIngame({
                      [row.blueKey]: row.isText ? e.target.value : Number(e.target.value) || 0
                    })
                  }
                  className="admin-bg-surface border border-white/[0.1] rounded w-14 px-1 py-0.5 text-center font-mono text-[11px] font-bold text-sky-300 tabular-nums focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => adjustNum(row.blueKey, 1, row.step)}
                  className="w-6 h-6 rounded flex items-center justify-center bg-sky-500/20 hover:bg-sky-500/35 text-sky-200 shrink-0"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              {/* Stat Label */}
              <div className="col-span-3 flex items-center justify-center gap-1 font-mono text-[10px] font-bold uppercase text-white/75">
                <Icon className="w-3 h-3 text-[#d4b675] shrink-0" />
                <span className="truncate">{row.label}</span>
              </div>

              {/* Red Counter */}
              <div className="col-span-4 flex items-center justify-end gap-1">
                <button
                  type="button"
                  onClick={() => adjustNum(row.redKey, -1, row.step)}
                  className="w-6 h-6 rounded flex items-center justify-center bg-white/[0.05] hover:bg-white/[0.12] text-white/75 shrink-0"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <input
                  type={row.isText ? 'text' : 'number'}
                  step={row.step}
                  value={ingame[row.redKey] ?? (row.isText ? '0.0K' : 0)}
                  onChange={(e) =>
                    updateIngame({
                      [row.redKey]: row.isText ? e.target.value : Number(e.target.value) || 0
                    })
                  }
                  className="admin-bg-surface border border-white/[0.1] rounded w-14 px-1 py-0.5 text-center font-mono text-[11px] font-bold text-rose-300 tabular-nums focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => adjustNum(row.redKey, 1, row.step)}
                  className="w-6 h-6 rounded flex items-center justify-center bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 shrink-0"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
