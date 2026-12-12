import React, { useEffect, useRef, useState } from 'react';
import {
 Tv,
 Sparkles,
 Volume2,
 VolumeX,
 Play,
 ScanEye,
 StopCircle,
 RotateCcw,
 Plus,
 Minus,
 EyeOff,
 Clock,
 Video,
 ExternalLink,
 Upload
} from 'lucide-react';
import { useDraft } from '../context/DraftContext.jsx';
import OverlayCanvas from './OverlayCanvas.jsx';
import { adminFetch } from '../utils/adminAuth.js';
import { HEADER_STYLES } from './InGameHudScene.jsx';
import { playBroadcastSfx } from '../utils/sfx.js';
import { useConfirm } from './ConfirmDialog.jsx';

const SCENES = [
 { id: 'opening', label: '1. Opening', desc: 'Logo KG2 + Countdown' },
 { id: 'vs', label: '2. Match VS', desc: 'Tim A vs Tim B + Roster' },
 { id: 'draft', label: '3. Draft Pick', desc: 'Overlay Ban & Pick' },
 { id: 'ingame-clean', label: '4. Header Saja', desc: 'In-Game Tanpa Kamera' },
 { id: 'ingame', label: '5. Header + Cam', desc: 'In-Game + Kamera Kiri/Kanan' },
 { id: 'fullcam', label: '6. Full Kamera', desc: 'Tanpa Game (Dual / Single)' },
 { id: 'standings', label: '7. Klasemen Grup', desc: 'Tabel Group / Qual' },
 { id: 'bracket', label: '8. Playoff Bracket', desc: 'Upper / Lower / Final' },
 { id: 'hidden', label: '9. Sembunyikan', desc: 'Layar Bersih' }
];

// Normalized 16:9 MLBB Spectator Top HUD bounding boxes (x, y, w, h in 0..1)
// Pixel-calibrated directly to 16:9 MLBB Spectator Top Bar (digits only, skipping icons):
// [Lord B] [Turret B] [Gold B] [Kill B] [Time] [Kill R] [Gold R] [Turret R] [Lord R]
const DEFAULT_ROIS = {
  blueLords: { x: 0.303, y: 0.008, w: 0.022, h: 0.036, label: 'Lord B', color: '#a78bfa' },
  blueTurrets: { x: 0.346, y: 0.008, w: 0.022, h: 0.036, label: 'Turret B', color: '#38bdf8' },
  blueGold: { x: 0.386, y: 0.008, w: 0.044, h: 0.036, label: 'Gold B', color: '#facc15' },
  blueKills: { x: 0.440, y: 0.006, w: 0.036, h: 0.040, label: 'Kill B', color: '#60a5fa' },
  gameTime: { x: 0.476, y: 0.008, w: 0.048, h: 0.036, label: 'Waktu', color: '#e2e8f0' },
  redKills: { x: 0.530, y: 0.006, w: 0.036, h: 0.040, label: 'Kill R', color: '#fb7185' },
  redGold: { x: 0.590, y: 0.008, w: 0.044, h: 0.036, label: 'Gold R', color: '#facc15' },
  redTurrets: { x: 0.652, y: 0.008, w: 0.022, h: 0.036, label: 'Turret R', color: '#fb7185' },
  redLords: { x: 0.694, y: 0.008, w: 0.022, h: 0.036, label: 'Lord R', color: '#c084fc' }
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
  // MLBB early-game gold shows raw numbers like 1343 -> convert cleanly to 1.3K
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return `${(n / 1000).toFixed(1)}K`;
}

export default function BroadcastTab({
 state,
 heroMap,
 clockOffset,
 emit,
 initialPanel = 'scenes',
 hideRightPreview = false
}) {
 const { camStatus } = useDraft();
 const confirm = useConfirm();
 const broadcast = state.broadcast || {};
 const ingame = broadcast.ingame || {};
 const activeScene = broadcast.activeScene || 'draft';

 const [openingTitle, setOpeningTitle] = useState(
 broadcast.openingTitle || 'STARTING SOON'
 );
 const [openingSubtitle, setOpeningSubtitle] = useState(
 broadcast.openingSubtitle || 'SIAP MEREBUTKAN TAHTA TERTINGGI'
 );
 const [panelView, setPanelView] = useState(initialPanel); // 'scenes' | 'ingame' | 'sfx'

 // Auto-OCR Screen Capture state
 const [ocrActive, setOcrActive] = useState(false);
 const [ocrStatus, setOcrStatus] = useState('');
 const [roiOffsetY, setRoiOffsetY] = useState(0); // vertical fine tune (-0.03 .. +0.06)
 const [roiOffsetX, setRoiOffsetX] = useState(0); // horizontal fine tune (-0.08 .. +0.08)
 const [roiScaleX, setRoiScaleX] = useState(1); // horizontal spread around center (0.8 .. 1.2)
 const roiAdjustRef = useRef({ offsetX: 0, offsetY: 0, scaleX: 1 });
 const videoRef = useRef(null);

 useEffect(() => {
   roiAdjustRef.current = { offsetX: roiOffsetX, offsetY: roiOffsetY, scaleX: roiScaleX };
 }, [roiOffsetX, roiOffsetY, roiScaleX]);

 const getAdjustedRoi = (r, adj = roiAdjustRef.current) => {
   const cx = r.x + r.w / 2;
   const scaledCx = 0.5 + (cx - 0.5) * adj.scaleX + adj.offsetX;
   const scaledW = r.w * adj.scaleX;
   return {
     x: Math.max(0, Math.min(1 - scaledW, scaledCx - scaledW / 2)),
     y: Math.max(0, Math.min(1 - r.h, r.y + adj.offsetY)),
     w: scaledW,
     h: r.h
   };
 };
 const streamRef = useRef(null);
 const workerRef = useRef(null);
 const intervalRef = useRef(null);
 const busyRef = useRef(false);

 useEffect(() => {
 setOpeningTitle(broadcast.openingTitle || 'STARTING SOON');
 setOpeningSubtitle(
 broadcast.openingSubtitle || 'SIAP MEREBUTKAN TAHTA TERTINGGI'
 );
 }, [broadcast.openingTitle, broadcast.openingSubtitle]);

 const stopOcr = async () => {
 if (intervalRef.current) {
 clearInterval(intervalRef.current);
 intervalRef.current = null;
 }
 if (streamRef.current) {
 streamRef.current.getTracks().forEach((t) => t.stop());
 streamRef.current = null;
 }
 if (workerRef.current) {
 try {
 await workerRef.current.terminate();
 } catch {}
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
 setOcrStatus('Memilih layar / jendela game MLBB...');
 const stream = await navigator.mediaDevices.getDisplayMedia({
 video: { frameRate: 10 },
 audio: false
 });
 streamRef.current = stream;

 if (videoRef.current) {
 videoRef.current.srcObject = stream;
 await videoRef.current.play();
 }

 stream.getVideoTracks()[0].onended = () => {
 stopOcr();
 };

 setOcrActive(true);
 setOcrStatus('Memuat mesin OCR lokal (pertama kali ±3 detik)...');

 // Switch In-Game HUD to custom mode automatically so detected values display
 emit('broadcast:update', {
 ingame: { ...ingame, mode: 'custom' }
 });

      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('eng');
      await worker.setParameters({
        tessedit_char_whitelist: '0123456789.:Kk',
        tessedit_pageseg_mode: '7' // Single text line — essential for short HUD digits!
      });
      workerRef.current = worker;
      setOcrStatus('Auto-OCR Aktif — membaca skor tiap 1.8 detik...');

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
            const r = getAdjustedRoi(DEFAULT_ROIS[key]);
            const sx = Math.floor(r.x * vid.videoWidth);
            const sy = Math.max(0, Math.floor(r.y * vid.videoHeight));
            const sw = Math.max(10, Math.floor(r.w * vid.videoWidth));
            const sh = Math.max(10, Math.floor(r.h * vid.videoHeight));

            // Upscale 3x with 12px pure-white margin + adaptive binarization (BLACK digits on WHITE bg)
            const pad = 12;
            const dw = Math.floor(sw * 3);
            const dh = Math.floor(sh * 3);
            canvas.width = dw + pad * 2;
            canvas.height = dh + pad * 2;
            ctx.filter = 'none';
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
              // Bright text -> pure black (0), dark background -> pure white (255)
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
              if (!Number.isNaN(num) && num >= 0 && num <= 99) {
                patch[key] = num;
              }
            } else if (
              key === 'blueTurrets' ||
              key === 'redTurrets' ||
              key === 'blueLords' ||
              key === 'redLords'
            ) {
              const num = parseInt(raw.replace(/[^0-9]/g, ''), 10);
              if (!Number.isNaN(num) && num >= 0 && num <= 15) {
                patch[key] = num;
              }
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
              `Terdeteksi (${new Date().toLocaleTimeString()}): Kill ${
                patch.blueKills ?? '-'
              }:${patch.redKills ?? '-'} | Gold ${patch.blueGold ?? '-'}/${
                patch.redGold ?? '-'
              } | Turret ${patch.blueTurrets ?? '-'}:${patch.redTurrets ?? '-'} | Lord ${
                patch.blueLords ?? '-'
              }:${patch.redLords ?? '-'} | Waktu ${patch.gameTime ?? '-'}`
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
 setOcrStatus(`Dibatalkan / gagal akses layar: ${err.message}`);
 stopOcr();
 }
 };

 const updateIngame = (patch) => {
 emit('broadcast:update', { ingame: patch });
 };

 const stepStat = (key, delta) => {
 const cur = Number(ingame[key]) || 0;
 updateIngame({ [key]: Math.max(0, cur + delta) });
 };

 const sfxEnabled = broadcast.sfxEnabled !== false;
 const sfxVolume = broadcast.sfxVolume ?? 0.75;

 return (
 <div
 className={
 hideRightPreview
 ? 'w-full space-y-4'
 : 'max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 pb-10'
 }
 >
 {/* Left Controls */}
 <div className={hideRightPreview ? 'space-y-4' : 'lg:col-span-6 space-y-4'}>
 {/* Clean 3-Section Minimalist Sub-Nav */}
 <div className="flex items-center gap-1 admin-bg-surface border border-white/[0.09] p-1 rounded-[12px]">
 {[
 { id: 'scenes', label: 'Scene & Opening' },
 { id: 'ingame', label: 'Header, Kamera & OCR' },
 { id: 'sfx', label: 'Audio SFX' }
 ].map((sec) => (
 <button
 key={sec.id}
 type="button"
 onClick={() => setPanelView(sec.id)}
 className={`flex-1 py-1.5 px-3 rounded-[12px] text-xs font-semibold transition ${
 panelView === sec.id
 ? 'bg-white text-[#09090b] font-bold'
 : 'text-white/45 hover:text-white'
 }`}
 >
 {sec.label}
 </button>
 ))}
 </div>

 {/* 1. Broadcast Scene Switcher & Stinger Transition */}
 {panelView === 'scenes' && (
 <div className="admin-bg-surface border border-white/[0.09] rounded-[18px] p-5 space-y-3.5">
 <div className="flex items-center justify-between gap-2">
 <div className="flex items-center gap-2">
 <Tv className="w-4 h-4 text-[#f3f3f1]" />
 <h3 className="font-bold text-white text-sm uppercase tracking-wider">
 Kontrol Frame Siaran & Transisi OBS
 </h3>
 </div>
 <button
 type="button"
 onClick={() => emit('broadcast:triggerStinger')}
 className="inline-flex items-center gap-1.5 bg-white hover:bg-white text-slate-950 text-xs font-extrabold px-3 py-1.5 rounded-[12px] transition"
 >
 <Sparkles className="w-3.5 h-3.5" />
 Putar Stinger
 </button>
 </div>

 <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
 {SCENES.map((sc) => {
 const active = activeScene === sc.id;
 return (
 <button
 key={sc.id}
 type="button"
 onClick={() => emit('broadcast:setScene', { scene: sc.id })}
 className={`p-3 rounded-[12px] border text-left transition ${
 active
 ? 'bg-white/15 border-[#d4b675]/50 text-[#080a09] shadow'
 : 'admin-bg-canvas hover:admin-bg-surface border-white/[0.09] text-white/70'
 }`}
 >
 <div className="text-xs font-bold flex items-center justify-between">
 <span>{sc.label}</span>
 {sc.id === 'hidden' && <EyeOff className="w-3.5 h-3.5 text-white/45" />}
 </div>
 <div className="text-[10.5px] text-white/45 mt-0.5">
 {sc.desc}
 </div>
 </button>
 );
 })}
 </div>

 <button
 type="button"
 onClick={() =>
 emit('broadcast:update', {
 autoStinger: !(broadcast.autoStinger !== false)
 })
 }
 className="w-full admin-bg-canvas border border-white/[0.09] rounded-[12px] p-3 flex items-center justify-between text-left"
 >
 <div>
 <div className="text-xs font-semibold text-white">
 Otomatis Putar Stinger Transisi Saat Ganti Frame
 </div>
 <div className="text-[11px] text-white/45">
 Tirai emas-obsidian & Logo KG2 menyapu layar tiap pindah Opening / VS / Draft / In-Game
 </div>
 </div>
 <div
 className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
 broadcast.autoStinger !== false ? 'bg-white' : 'bg-white/[0.06]'
 }`}
 >
 <div
 className={`w-5 h-5 rounded-full bg-white transition-transform ${
 broadcast.autoStinger !== false ? 'translate-x-5' : 'translate-x-0'
 }`}
 />
 </div>
 </button>
 </div>
 )}

 {/* 2. Sound Effects (SFX) Control */}
 {panelView === 'sfx' && (
 <div className="admin-bg-surface border border-white/[0.09] rounded-[18px] p-5 space-y-3.5">
 <div className="flex items-center justify-between">
 <div className="flex items-center gap-2">
 {sfxEnabled ? (
 <Volume2 className="w-4 h-4 text-[#25c471]" />
 ) : (
 <VolumeX className="w-4 h-4 text-[#d4b675]" />
 )}
 <h3 className="font-bold text-white text-sm uppercase tracking-wider">
 Sound Effects (SFX) Broadcast
 </h3>
 </div>
 <button
 type="button"
 onClick={() =>
 emit('broadcast:update', { sfxEnabled: !sfxEnabled })
 }
 className={`px-3 py-1 rounded-[12px] text-xs font-bold border transition ${
 sfxEnabled
 ? 'bg-white/15 border-[#25c471]/60 text-[#25c471]'
 : 'admin-bg-canvas border-[#d4b675]/70 text-[#d4b675]'
 }`}
 >
 {sfxEnabled ? 'SFX AKTIF' : 'SFX MUTE'}
 </button>
 </div>

 <div className="admin-bg-canvas border border-white/[0.09] rounded-[12px] p-3 space-y-2">
 <div className="flex items-center justify-between text-xs">
 <span className="text-white/70 font-medium">Volume SFX di OBS</span>
 <span className="font-mono text-[#f3f3f1] font-bold">
 {Math.round(sfxVolume * 100)}%
 </span>
 </div>
 <input
 type="range"
 min={0}
 max={100}
 value={Math.round(sfxVolume * 100)}
 onChange={(e) =>
 emit('broadcast:update', {
 sfxVolume: Number(e.target.value) / 100
 })
 }
 className="w-full accent-amber-400 cursor-pointer"
 />
 </div>

 <div>
 <div className="text-[11px] text-white/45 mb-2">
 Tes Suara MLBB & Upload MP3/WAV Custom (opsional):
 </div>
 <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
 {[
 { id: 'pick', label: 'Pick Lock' },
 { id: 'ban', label: 'Ban Shatter' },
 { id: 'swap', label: 'Hero Swap' },
 { id: 'phase', label: 'Ganti Fase' },
 { id: 'stinger', label: 'Stinger' },
 { id: 'tick', label: 'Timer Tick' }
 ].map((s) => {
 const hasCustom = Boolean(broadcast.sfxCustomUrls?.[s.id]);
 return (
 <div
 key={s.id}
 className="admin-bg-canvas border border-white/[0.09] rounded-[12px] p-1.5 flex items-center justify-between gap-1"
 >
 <button
 type="button"
 onClick={() =>
 playBroadcastSfx(s.id, {
 enabled: true,
 volume: sfxVolume,
 customUrls: broadcast.sfxCustomUrls
 })
 }
 className="inline-flex items-center gap-1 text-[#f3f3f1] hover:text-[#f3f3f1] text-[11px] font-semibold px-1.5 py-0.5 truncate"
 >
 <Play className="w-3 h-3 text-[#f3f3f1] shrink-0" />
 <span className="truncate">{s.label}</span>
 </button>
 <label
 className={`cursor-pointer p-1 rounded hover:bg-white/[0.06] shrink-0 ${
 hasCustom ? 'text-[#25c471]' : 'text-white/45 hover:text-white'
 }`}
 title={
 hasCustom
 ? 'File MP3/WAV custom aktif (klik untuk ganti)'
 : 'Upload file MP3/WAV custom'
 }
 >
 <Upload className="w-3 h-3" />
 <input
 type="file"
 accept="audio/*"
 className="hidden"
 onChange={async (e) => {
 const file = e.target.files?.[0];
 if (!file) return;
 const fd = new FormData();
 fd.append('file', file);
 const res = await adminFetch('/api/upload', {
 method: 'POST',
 body: fd
 });
 const data = await res.json();
 if (res.ok && data.url) {
 emit('broadcast:update', {
 sfxCustomUrls: {
 ...(broadcast.sfxCustomUrls || {}),
 [s.id]: data.url
 }
 });
 }
 }}
 />
 </label>
 </div>
 );
 })}
 </div>
 </div>
 </div>
 )}

 {/* 3. Opening Frame Settings */}
 {panelView === 'scenes' && (
 <div className="admin-bg-surface border border-white/[0.09] rounded-[18px] p-5 space-y-3">
 <div className="flex items-center gap-2">
 <Clock className="w-4 h-4 text-[#f3f3f1]" />
 <h3 className="font-bold text-white text-sm uppercase tracking-wider">
 Pengaturan Frame Opening
 </h3>
 </div>
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 <div>
 <label className="block text-[11px] text-white/45 mb-1">
 Judul Besar Opening
 </label>
 <input
 type="text"
 value={openingTitle}
 onChange={(e) => setOpeningTitle(e.target.value)}
 onBlur={() => emit('broadcast:update', { openingTitle })}
 className="w-full admin-bg-canvas border border-white/[0.09] rounded-[12px] px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#d4b675]/50"
 />
 </div>
 <div>
 <label className="block text-[11px] text-white/45 mb-1">
 Subjudul / Slogan
 </label>
 <input
 type="text"
 value={openingSubtitle}
 onChange={(e) => setOpeningSubtitle(e.target.value)}
 onBlur={() => emit('broadcast:update', { openingSubtitle })}
 className="w-full admin-bg-canvas border border-white/[0.09] rounded-[12px] px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#d4b675]/50"
 />
 </div>
 </div>
 <div className="flex flex-wrap items-center gap-2">
 <span className="text-[11px] text-white/45">Countdown Lobby:</span>
 {[3, 5, 10].map((m) => (
 <button
 key={m}
 type="button"
 onClick={() =>
 emit('broadcast:update', {
 openingCountdownEndsAt: Date.now() + m * 60 * 1000
 })
 }
 className="px-2.5 py-1 rounded-[12px] admin-bg-canvas hover:bg-white/[0.06] border border-white/[0.09] text-xs font-semibold text-[#f3f3f1]"
 >
 Mulai {m} Menit
 </button>
 ))}
 <button
 type="button"
 onClick={() =>
 emit('broadcast:update', { openingCountdownEndsAt: null })
 }
 className="px-2.5 py-1 rounded-[12px] admin-bg-canvas hover:bg-white/[0.06] border border-white/[0.09] text-xs text-white/45"
 >
 Matikan Timer
 </button>
 </div>
 </div>
 )}

 {/* 4. In-Game Header HUD + Auto-OCR Deteksi Otomatis */}
 {panelView === 'ingame' && (
 <div className="admin-bg-surface border border-white/[0.09] rounded-[18px] p-5 space-y-4">
 <div className="flex items-center justify-between">
 <h3 className="font-bold text-white text-sm uppercase tracking-wider flex items-center gap-2">
 <ScanEye className="w-4 h-4 text-sky-400" />
 In-Game Header HUD & Auto-OCR
 </h3>
 <button
 type="button"
 onClick={async () => {
 const ok = await confirm({
 title: 'Reset Statistik In-Game?',
 message: 'Skor Kill, Gold, Turret, Lord, Turtle, dan Waktu In-Game akan dikembalikan ke 0.',
 confirmText: 'Ya, Reset Statistik',
 variant: 'reset'
 });
 if (ok) emit('broadcast:resetIngame');
 }}
 className="inline-flex items-center gap-1 text-[11px] text-white/45 hover:text-white bg-white/[0.06] px-2.5 py-1 rounded-[12px]"
 >
 <RotateCcw className="w-3 h-3" />
 Reset Statistik
 </button>
 </div>

 {/* 4 Pilihan Gaya Desain Header Skor In-Game */}
 <div className="space-y-2">
 <div className="text-[11px] font-bold uppercase tracking-wider text-white/45">
 Pilih Gaya Desain Header In-Game (4 Pilihan)
 </div>
 <div className="grid grid-cols-2 gap-2">
 {HEADER_STYLES.map((hs) => {
 const selected = (ingame.headerStyle || 'm7-lightning') === hs.id;
 return (
 <button
 key={hs.id}
 type="button"
 onClick={() => updateIngame({ headerStyle: hs.id, mode: 'custom' })}
 className={`p-2.5 rounded-[12px] border text-left transition ${
 selected
 ? 'bg-white/15 border-[#d4b675]/50 text-[#080a09]'
 : 'admin-bg-canvas hover:admin-bg-surface border-white/[0.09] text-white/70'
 }`}
 >
 <div className="text-xs font-bold">{hs.name}</div>
 <div className="text-[10px] text-white/45 mt-0.5">{hs.desc}</div>
 </button>
 );
 })}
 </div>
 </div>

 {/* Mode Toggle: Frame Transparent vs Custom Auto-OCR/Manual */}
 <div className="grid grid-cols-2 gap-2">
 <button
 type="button"
 onClick={() => updateIngame({ mode: 'frame' })}
 className={`p-3 rounded-[12px] border text-left transition ${
 (ingame.mode || 'frame') === 'frame'
 ? 'bg-white/15 border-[#d4b675]/50 text-[#080a09]'
 : 'admin-bg-canvas border-white/[0.09] text-white/45'
 }`}
 >
 <div className="text-xs font-bold">Mode Bingkai Transparan</div>
 <div className="text-[10.5px] text-white/45 mt-0.5">
 Kill & Gold asli MLBB otomatis tembus di tengah (0% salah baca)
 </div>
 </button>
 <button
 type="button"
 onClick={() => updateIngame({ mode: 'custom' })}
 className={`p-3 rounded-[12px] border text-left transition ${
 ingame.mode === 'custom'
 ? 'bg-white/15 border-[#d4b675]/50 text-[#080a09]'
 : 'admin-bg-canvas border-white/[0.09] text-white/45'
 }`}
 >
 <div className="text-xs font-bold">Mode Custom + Auto-OCR</div>
 <div className="text-[10.5px] text-white/45 mt-0.5">
 Header full KG2 dengan deteksi otomatis layar & koreksi manual
 </div>
 </button>
 </div>

 {/* Auto-OCR Screen Capture Control */}
 <div className="admin-bg-canvas border border-white/[0.09] rounded-[12px] p-3.5 space-y-3">
 <div className="flex flex-wrap items-center justify-between gap-2">
 <div>
 <div className="text-xs font-bold text-white">
 Deteksi Poin Otomatis dari Layar Game (Auto-OCR)
 </div>
 <div className="text-[11px] text-white/45">
 Pilih jendela MLBB / Capture Card / OBS untuk membaca Kill, Gold & Waktu otomatis.
 </div>
 </div>
 {!ocrActive ? (
 <button
 type="button"
 onClick={startOcr}
 className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold px-3.5 py-2 rounded-[12px] transition"
 >
 <ScanEye className="w-4 h-4" />
 Mulai Deteksi Layar
 </button>
 ) : (
 <button
 type="button"
 onClick={stopOcr}
 className="inline-flex items-center gap-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold px-3.5 py-2 rounded-[12px] transition"
 >
 <StopCircle className="w-4 h-4" />
 Hentikan OCR
 </button>
 )}
 </div>

 {ocrStatus && (
 <div className="text-[11px] text-sky-300 bg-sky-500/10 border border-sky-500/30 rounded-[12px] px-3 py-1.5">
 {ocrStatus}
 </div>
 )}

 {/* Captured Video + Visual ROI Alignment Guides */}
 <div className={ocrActive ? 'space-y-2' : 'hidden'}>
 <div className="relative w-full aspect-video bg-black rounded-[12px] overflow-hidden border border-white/[0.09]">
 <video
 ref={videoRef}
 muted
 playsInline
 className="w-full h-full object-contain"
 />
 {Object.entries(DEFAULT_ROIS).map(([k, r]) => {
 const adj = getAdjustedRoi(r, { offsetX: roiOffsetX, offsetY: roiOffsetY, scaleX: roiScaleX });
 return (
 <div
 key={k}
 className="absolute border border-dashed pointer-events-none"
 style={{
 left: `${adj.x * 100}%`,
 top: `${adj.y * 100}%`,
 width: `${adj.w * 100}%`,
 height: `${adj.h * 100}%`,
 borderColor: r.color
 }}
 title={r.label}
 />
 );
 })}
 </div>
 <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px] bg-black/40 border border-white/[0.07] p-2.5">
 <label className="flex flex-col gap-1">
 <span className="text-white/55">Geser Atas/Bawah (Y): {Math.round(roiOffsetY * 1000)}</span>
 <input
 type="range"
 min={-30}
 max={60}
 value={Math.round(roiOffsetY * 1000)}
 onChange={(e) => setRoiOffsetY(Number(e.target.value) / 1000)}
 className="w-full accent-sky-400"
 />
 </label>
 <label className="flex flex-col gap-1">
 <span className="text-white/55">Geser Kiri/Kanan (X): {Math.round(roiOffsetX * 1000)}</span>
 <input
 type="range"
 min={-80}
 max={80}
 value={Math.round(roiOffsetX * 1000)}
 onChange={(e) => setRoiOffsetX(Number(e.target.value) / 1000)}
 className="w-full accent-emerald-400"
 />
 </label>
 <label className="flex flex-col gap-1">
 <span className="text-white/55">Skala Lebar HUD: {Math.round(roiScaleX * 100)}%</span>
 <input
 type="range"
 min={75}
 max={125}
 value={Math.round(roiScaleX * 100)}
 onChange={(e) => setRoiScaleX(Number(e.target.value) / 100)}
 className="w-full accent-amber-400"
 />
 </label>
 </div>
 </div>
 </div>

 {/* Manual Quick Stats Override (for Custom Mode) */}
 <div className="grid grid-cols-2 gap-3 pt-1">
 {[
 { side: 'blue', label: state.teams.blue.name, color: 'text-blue-400' },
 { side: 'red', label: state.teams.red.name, color: 'text-[#d4b675]' }
 ].map(({ side, label, color }) => (
 <div
 key={side}
 className="admin-bg-canvas border border-white/[0.09] rounded-[12px] p-3 space-y-2"
 >
 <div className={`text-xs font-bold uppercase truncate ${color}`}>
 {label}
 </div>
 {[
 { key: `${side}Kills`, title: 'Kills' },
 { key: `${side}Turrets`, title: 'Turret' },
 { key: `${side}Lords`, title: 'Lord' },
 { key: `${side}Turtles`, title: 'Turtle' }
 ].map((row) => (
 <div
 key={row.key}
 className="flex items-center justify-between text-xs"
 >
 <span className="text-white/45">{row.title}</span>
 <div className="flex items-center gap-1.5">
 <button
 type="button"
 onClick={() => stepStat(row.key, -1)}
 className="p-1 admin-bg-surface rounded hover:bg-white/[0.06]"
 >
 <Minus className="w-3 h-3" />
 </button>
 <span className="w-7 text-center font-bold tabular-nums">
 {ingame[row.key] ?? 0}
 </span>
 <button
 type="button"
 onClick={() => stepStat(row.key, 1)}
 className="p-1 admin-bg-surface rounded hover:bg-white/[0.06]"
 >
 <Plus className="w-3 h-3" />
 </button>
 </div>
 </div>
 ))}
 <div className="flex items-center justify-between text-xs gap-2 pt-0.5">
 <span className="text-white/45">Gold</span>
 <input
 type="text"
 value={ingame[`${side}Gold`] || '0.0K'}
 onChange={(e) =>
 updateIngame({ [`${side}Gold`]: e.target.value })
 }
 className="w-20 admin-bg-surface border border-white/[0.09] rounded px-2 py-0.5 text-right text-xs text-[#f3f3f1] font-bold"
 />
 </div>
 </div>
 ))}
 </div>

 {/* Match Time & Caster Strip Input */}
 <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
 <div>
 <label className="block text-[11px] text-white/45 mb-1">
 Waktu Game
 </label>
 <input
 type="text"
 value={ingame.gameTime || '00:00'}
 onChange={(e) => updateIngame({ gameTime: e.target.value })}
 placeholder="00:43"
 className="w-full admin-bg-canvas border border-white/[0.09] rounded-[12px] px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-[#d4b675]/50"
 />
 </div>
 <div className="sm:col-span-2">
 <label className="block text-[11px] text-white/45 mb-1">
 Nama Caster (Kanan Atas Header — kosongkan jika tidak dipakai)
 </label>
 <input
 type="text"
 value={ingame.casters || ''}
 onChange={(e) => updateIngame({ casters: e.target.value })}
 placeholder="Contoh: CASTER A | CASTER B"
 className="w-full admin-bg-canvas border border-white/[0.09] rounded-[12px] px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#d4b675]/50"
 />
 </div>
 </div>

 {/* Bottom-Left & Bottom-Right Synchronized Team Camera Controls */}
 <div className="admin-bg-canvas border border-white/[0.09] rounded-[12px] p-3.5 space-y-3">
 <div className="flex items-center justify-between gap-2">
 <div>
 <div className="text-xs font-bold text-white flex items-center gap-1.5">
 <Video className="w-3.5 h-3.5 text-[#f3f3f1]" />
 Koneksi Kamera Tim Kiri & Kanan (Sinkron ke OBS)
 </div>
 <div className="text-[11px] text-white/45">
 Hanya tampil Logo & Nama Tim. Hubungkan webcam langsung atau tempel link VDO.Ninja.
 </div>
 </div>
 <button
 type="button"
 onClick={() =>
 updateIngame({ showCameras: !(ingame.showCameras !== false) })
 }
 className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
 ingame.showCameras !== false ? 'bg-white' : 'bg-white/[0.06]'
 }`}
 >
 <div
 className={`w-5 h-5 rounded-full bg-white transition-transform ${
 ingame.showCameras !== false ? 'translate-x-5' : 'translate-x-0'
 }`}
 />
 </button>
 </div>

 {ingame.showCameras !== false && (
 <div className="space-y-3 pt-1">
 {/* Layout Toggle for Scene 6: Full Kamera (Tanpa Game) */}
 <div className="flex items-center justify-between gap-2 admin-bg-surface border border-white/[0.09] rounded-[12px] px-3 py-2">
 <span className="text-[11px] font-semibold text-white/70">
 Layout Scene "Full Kamera":
 </span>
 <div className="flex items-center gap-1">
 {[
 { id: 'dual', label: 'Dual Cam (Kiri & Kanan)' },
 { id: 'single', label: '1 Kamera Penuh (Caster)' }
 ].map((opt) => (
 <button
 key={opt.id}
 type="button"
 onClick={() =>
 emit('broadcast:update', { fullCamLayout: opt.id })
 }
 className={`px-2 py-1 rounded text-[10px] font-bold transition ${
 (broadcast.fullCamLayout || 'dual') === opt.id
 ? 'bg-white text-slate-950'
 : 'admin-bg-canvas text-white/45 hover:text-white'
 }`}
 >
 {opt.label}
 </button>
 ))}
 </div>
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 {[
 {
 slot: 'blue',
 urlKey: 'leftCamUrl',
 title: `Kamera Kiri (${state.teams.blue.name})`,
 color: 'text-blue-400'
 },
 {
 slot: 'red',
 urlKey: 'rightCamUrl',
 title: `Kamera Kanan (${state.teams.red.name})`,
 color: 'text-[#d4b675]'
 }
 ].map((cam) => {
 const isLive = Boolean(camStatus?.[cam.slot]);
 return (
 <div
 key={cam.slot}
 className="admin-bg-surface border border-white/[0.09] rounded-[12px] p-3 space-y-2"
 >
 <div className="flex items-center justify-between gap-1">
 <span className={`text-[11px] font-bold truncate ${cam.color}`}>
 {cam.title}
 </span>
 <span
 className={`text-[9.5px] font-extrabold px-1.5 py-0.5 rounded-full ${
 isLive || ingame[cam.urlKey]
 ? 'bg-white/20 text-[#25c471]'
 : 'bg-white/[0.06] text-white/45'
 }`}
 >
 {isLive
 ? 'WEBCAM LIVE'
 : ingame[cam.urlKey]
 ? 'URL AKTIF'
 : 'OFFLINE'}
 </span>
 </div>

 <a
 href={`/cam/${cam.slot}`}
 target="_blank"
 rel="noreferrer"
 className="w-full inline-flex items-center justify-center gap-1.5 bg-white hover:bg-white text-slate-950 text-[11px] font-extrabold px-3 py-1.5 rounded-[12px] transition"
 >
 <Video className="w-3.5 h-3.5" />
 <span>Buka & Konekin Kamera</span>
 <ExternalLink className="w-3 h-3" />
 </a>

 <input
 type="text"
 value={ingame[cam.urlKey] || ''}
 onChange={(e) =>
 updateIngame({ [cam.urlKey]: e.target.value })
 }
 placeholder="Atau tempel URL VDO.Ninja / IP Cam..."
 className="w-full admin-bg-canvas border border-white/[0.09] rounded-[12px] px-2.5 py-1 text-[11px] text-[#f3f3f1] focus:outline-none focus:border-[#d4b675]/50"
 />
 </div>
 );
 })}
 </div>
 </div>
 )}
 </div>
 </div>
 )}
 </div>

 {/* Right Sticky Live Broadcast Preview */}
 {!hideRightPreview && (
 <div className="lg:col-span-6">
 <div className="lg:sticky lg:top-20 admin-bg-surface border border-white/[0.09] rounded-[18px] p-4 space-y-3">
 <div className="flex items-center justify-between">
 <span className="text-xs font-bold uppercase tracking-wider text-white/70">
 Live Broadcast Preview OBS —{' '}
 <span className="text-[#f3f3f1] uppercase">{activeScene}</span>
 </span>
 <span className="text-[11px] text-[#25c471] font-medium">
 1 URL: /overlay
 </span>
 </div>
 <div className="w-full aspect-video rounded-[12px] overflow-hidden border border-white/[0.09] ">
 <OverlayCanvas
 state={state}
 heroMap={heroMap}
 clockOffset={clockOffset}
 previewBackdrop={true}
 />
 </div>
 <p className="text-[11px] text-white/45 leading-relaxed">
 Tip OBS: Di properti <b>Browser Source</b> OBS Studio, centang <b>"Control audio via OBS"</b> agar volume Sound Effects (Pick, Ban, Stinger) bisa diatur langsung di Audio Mixer OBS.
 </p>
 </div>
 </div>
 )}
 </div>
 );
}

