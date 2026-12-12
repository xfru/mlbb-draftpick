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
  StopCircle
} from 'lucide-react';
import { HEADER_STYLES } from './InGameHudScene.jsx';
import { useDraft } from '../context/DraftContext.jsx';
import { subscribeCameraStream } from '../utils/webrtcPool.js';

// Normalized 16:9 MLBB Spectator Top HUD bounding boxes (x, y, w, h in 0..1)
const DEFAULT_ROIS = {
  blueLords: { x: 0.303, y: 0.008, w: 0.022, h: 0.036 },
  blueTurrets: { x: 0.346, y: 0.008, w: 0.022, h: 0.036 },
  blueGold: { x: 0.386, y: 0.008, w: 0.044, h: 0.036 },
  blueKills: { x: 0.440, y: 0.006, w: 0.036, h: 0.040 },
  gameTime: { x: 0.476, y: 0.008, w: 0.048, h: 0.036 },
  redKills: { x: 0.530, y: 0.006, w: 0.036, h: 0.040 },
  redGold: { x: 0.590, y: 0.008, w: 0.044, h: 0.036 },
  redTurrets: { x: 0.652, y: 0.008, w: 0.022, h: 0.036 },
  redLords: { x: 0.694, y: 0.008, w: 0.022, h: 0.036 }
};

function formatDetectedGold(raw) {
  const clean = String(raw || '').trim().toUpperCase();
  const withK = clean.match(/(\d+(?:\.\d)?)\s*K/);
  if (withK) return `${withK[1]}K`;
  const dec = clean.match(/\d+\.\d/);
  if (dec) return `${dec[0]}K`;
  const digits = clean.replace(/[^0-9]/g, '');
  if (!digits) return null;
  const n = parseInt(digits, 10);
  if (Number.isNaN(n)) return null;
  return `${(n / 1000).toFixed(1)}K`;
}

export default function InGameStatsPanel({ state, controlScene, emit }) {
  const { socket, camStatus } = useDraft();
  const { teams, broadcast } = state;
  const ingame = broadcast?.ingame || {};

  // Auto-OCR State
  const [ocrActive, setOcrActive] = useState(false);
  const [ocrStatus, setOcrStatus] = useState('');
  const [roiOffsetY, setRoiOffsetY] = useState(0); // fine-tune vertical offset (-0.05 .. +0.08)
  const roiOffsetYRef = useRef(0);
  const videoRef = useRef(null);
  const ownedStreamRef = useRef(null);
  const unsubGameplayRef = useRef(null);
  const workerRef = useRef(null);
  const intervalRef = useRef(null);
  const busyRef = useRef(false);

  useEffect(() => {
    roiOffsetYRef.current = roiOffsetY;
  }, [roiOffsetY]);

  const stopOcr = async () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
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
    setOcrActive(false);
    setOcrStatus('');
  };

  useEffect(() => {
    return () => {
      stopOcr();
    };
  }, []);

  const startOcr = async () => {
    try {
      let stream = null;

      // Auto-reuse active Share Gameplay stream if already running (0 extra pop-ups!)
      if (camStatus?.gameplay && socket) {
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
      setOcrStatus('Memuat mesin OCR lokal (±3 dtk)...');

      emit('broadcast:update', { ingame: { ...ingame, mode: 'custom' } });

      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('eng');
      await worker.setParameters({
        tessedit_char_whitelist: '0123456789.:Kk',
        tessedit_pageseg_mode: '7'
      });
      workerRef.current = worker;
      setOcrStatus('Auto-OCR Aktif — membaca Kill, Gold, Turret, Lord & Waktu...');

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });

      const scanFrame = async () => {
        if (busyRef.current || !videoRef.current || !workerRef.current) return;
        const vid = videoRef.current;
        if (!vid.videoWidth || !vid.videoHeight) return;
        busyRef.current = true;
        try {
          const patch = {};
          const keys = Object.keys(DEFAULT_ROIS);
          for (const key of keys) {
            const base = DEFAULT_ROIS[key];
            const sx = Math.floor(base.x * vid.videoWidth);
            const sy = Math.max(0, Math.floor((base.y + roiOffsetYRef.current) * vid.videoHeight));
            const sw = Math.max(10, Math.floor(base.w * vid.videoWidth));
            const sh = Math.max(8, Math.floor(base.h * vid.videoHeight));

            const pad = 12;
            const dw = Math.floor(sw * 3);
            const dh = Math.floor(sh * 3);
            canvas.width = dw + pad * 2;
            canvas.height = dh + pad * 2;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(vid, sx, sy, sw, sh, pad, pad, dw, dh);

            const imgData = ctx.getImageData(pad, pad, dw, dh);
            const px = imgData.data;
            const isColoredKill = key === 'blueKills' || key === 'redKills';
            let maxVal = 0;
            let minVal = 255;
            for (let i = 0; i < px.length; i += 4) {
              const v = isColoredKill
                ? Math.max(px[i], px[i + 1], px[i + 2])
                : px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
              if (v > maxVal) maxVal = v;
              if (v < minVal) minVal = v;
            }
            const thresh = Math.max(110, Math.min(205, minVal + (maxVal - minVal) * 0.56));
            for (let i = 0; i < px.length; i += 4) {
              const v = isColoredKill
                ? Math.max(px[i], px[i + 1], px[i + 2])
                : px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
              const out = v >= thresh ? 0 : 255;
              px[i] = out;
              px[i + 1] = out;
              px[i + 2] = out;
              px[i + 3] = 255;
            }
            ctx.putImageData(imgData, pad, pad);

            const { data } = await workerRef.current.recognize(canvas);
            const raw = String(data?.text || '').trim().replace(/\s+/g, '');

            if (key === 'blueKills' || key === 'redKills') {
              const num = parseInt(raw.replace(/[^0-9]/g, ''), 10);
              if (!Number.isNaN(num) && num >= 0 && num <= 99) patch[key] = num;
            } else if (
              key === 'blueTurrets' ||
              key === 'redTurrets' ||
              key === 'blueLords' ||
              key === 'redLords'
            ) {
              const num = parseInt(raw.replace(/[^0-9]/g, ''), 10);
              if (!Number.isNaN(num) && num >= 0 && num <= 15) patch[key] = num;
            } else if (key === 'blueGold' || key === 'redGold') {
              const formatted = formatDetectedGold(raw);
              if (formatted) patch[key] = formatted;
            } else if (key === 'gameTime') {
              const m = raw.match(/\d{1,2}:\d{2}/);
              if (m) patch[key] = m[0];
            }
          }

          if (Object.keys(patch).length > 0) {
            emit('broadcast:update', { ingame: patch });
            setOcrStatus(
              `Live OCR: Kill ${patch.blueKills ?? '-'}:${patch.redKills ?? '-'} · Gold ${
                patch.blueGold ?? '-'
              }/${patch.redGold ?? '-'} · Turret ${patch.blueTurrets ?? '-'}:${
                patch.redTurrets ?? '-'
              } · Waktu ${patch.gameTime ?? '-'}`
            );
          }
        } catch (err) {
          setOcrStatus(`OCR warning: ${err.message}`);
        } finally {
          busyRef.current = false;
        }
      };

      intervalRef.current = setInterval(scanFrame, 1800);
      scanFrame();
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

  return (
    <div className="space-y-2">
      <video ref={videoRef} muted playsInline className="hidden" />

      {/* Compact 1-Row Toolbar: Header Style + Auto-OCR + Clock + Reset */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 admin-bg-canvas border border-white/[0.08] rounded-lg px-2 py-1.5">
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
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#25c471]/20 hover:bg-[#25c471]/35 border border-[#25c471]/50 text-[#4be392] text-[10.5px] font-bold transition"
              title="Deteksi otomatis Kill, Gold, Turret, Lord & Waktu dari layar game MLBB (Auto-OCR)"
            >
              <ScanEye className="w-3.5 h-3.5" />
              <span>Auto-OCR</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopOcr}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-500/25 hover:bg-rose-500/40 border border-rose-400/55 text-rose-200 text-[10.5px] font-bold animate-pulse transition"
              title="Hentikan Auto-OCR"
            >
              <StopCircle className="w-3.5 h-3.5" />
              <span>Stop OCR</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1">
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
            onClick={() => emit('broadcast:resetIngame')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-[10.5px] text-white/75"
            title="Reset semua statistik In-Game"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Live Auto-OCR Status Strip (only visible when OCR is active or showing status) */}
      {(ocrActive || ocrStatus) && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#25c471]/10 border border-[#25c471]/35 text-[10.5px]">
          <span className="font-mono text-[#4be392] truncate flex-1 min-w-[180px]">
            {ocrStatus || 'Auto-OCR Aktif...'}
          </span>
          {ocrActive && (
            <label className="inline-flex items-center gap-1.5 font-mono text-[9.5px] text-white/65 shrink-0">
              <span>Geser Y:</span>
              <input
                type="range"
                min={-0.03}
                max={0.08}
                step={0.005}
                value={roiOffsetY}
                onChange={(e) => setRoiOffsetY(Number(e.target.value))}
                className="w-16 accent-[#25c471]"
                title="Geser posisi baca OCR ke atas/bawah jika jendela ada title bar"
              />
              <span className="w-8 text-right">{(roiOffsetY * 100).toFixed(1)}%</span>
            </label>
          )}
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
