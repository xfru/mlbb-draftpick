import React, { useEffect, useState } from 'react';
import {
  Video,
  ExternalLink,
  Volume2,
  VolumeX,
  Lock,
  Globe,
  EyeOff,
  Copy,
  Check,
  QrCode,
  SlidersHorizontal,
  FlipHorizontal,
  FlipVertical,
  RotateCw,
  RotateCcw
} from 'lucide-react';
import { CAMERA_SLOTS, DEFAULT_CAMERA_SLOT_CONFIG, getCameraSlotConfig } from '../constants/cameras.js';
import { adminFetch } from '../utils/adminAuth.js';
import CameraQrCode from './CameraQrCode.jsx';
import { cameraSessionQuery, SHARED_CAMERA_SLOTS } from '../utils/cameraLinks.js';

const SOURCE_MODES = [
  { id: 'webrtc', label: 'WebRTC', icon: Video },
  { id: 'url', label: 'URL', icon: Globe },
  { id: 'obs-transparent', label: 'OBS', icon: EyeOff }
];

/**
 * Clean vMix / OBS Multiview Camera Input & Remote Framing/Audio Deck (8 Slots)
 */
export default function CameraAudioHub({ state, camStatus, emit }) {
  const broadcast = state?.broadcast || {};
  const [netInfo, setNetInfo] = useState({ ips: [], httpsPort: null });
  const [copiedSlot, setCopiedSlot] = useState('');
  const [qrSlot, setQrSlot] = useState(null);
  const [expandedSlot, setExpandedSlot] = useState(null);

  useEffect(() => {
    adminFetch('/api/network')
      .then((r) => (r.ok ? r.json() : null))
      .then((info) => {
        if (info) setNetInfo(info);
      })
      .catch(() => {});
  }, []);

  const httpsLanBase =
    netInfo.ips?.length > 0 && netInfo.httpsPort
      ? `https://${netInfo.ips[0]}:${netInfo.httpsPort}`
      : '';
  const cameraLanBase = httpsLanBase || (netInfo.ips?.length > 0
    ? `http://${netInfo.ips[0]}:${netInfo.port || 3000}`
    : window.location.origin);
  const isCurrentHttpLan =
    typeof window !== 'undefined' &&
    window.location.protocol === 'http:' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1';
  const getDirectCamHref = (slotId) =>
    isCurrentHttpLan && netInfo.httpsPort
      ? `https://${window.location.hostname}:${netInfo.httpsPort}/cam/${slotId}${cameraSessionQuery(slotId)}`
      : `/cam/${slotId}${cameraSessionQuery(slotId)}`;

  const copyLanUrl = (slotId) => {
    const target = `${cameraLanBase}/cam/${slotId}${cameraSessionQuery(slotId)}`;
    navigator.clipboard?.writeText(target).catch(() => {});
    setCopiedSlot(slotId);
    setTimeout(() => setCopiedSlot(''), 1800);
  };

  const updateSlot = (slotId, patch) => {
    // Send ONLY the changed fields so server deep-merge never overwrites concurrent Mirror/Zoom/Audio edits!
    const payload = { cameras: { [slotId]: patch } };
    if (slotId === 'blue' && patch.url !== undefined) {
      payload.ingame = { leftCamUrl: patch.url };
    } else if (slotId === 'red' && patch.url !== undefined) {
      payload.ingame = { rightCamUrl: patch.url };
    }
    emit('broadcast:update', payload);
  };

  const resetSlotVisual = (slotId) => {
    updateSlot(slotId, {
      mirror: DEFAULT_CAMERA_SLOT_CONFIG.mirror,
      flipY: DEFAULT_CAMERA_SLOT_CONFIG.flipY,
      rotate: DEFAULT_CAMERA_SLOT_CONFIG.rotate,
      zoom: DEFAULT_CAMERA_SLOT_CONFIG.zoom,
      brightness: DEFAULT_CAMERA_SLOT_CONFIG.brightness,
      contrast: DEFAULT_CAMERA_SLOT_CONFIG.contrast,
      saturate: DEFAULT_CAMERA_SLOT_CONFIG.saturate
    });
  };

  const onlineCount = CAMERA_SLOTS.filter((s) => Boolean(camStatus?.[s.id])).length;
  const audioOnCount = CAMERA_SLOTS.filter((s) => {
    const c = getCameraSlotConfig(broadcast, s.id);
    return c.mode === 'webrtc' && c.audioEnabled === true;
  }).length;

  return (
    <div className="admin-card border border-white/[0.08] p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
          <Video className="w-3.5 h-3.5 text-[#25c471]" />
          Input Kamera &amp; Audio
          <span className="text-[#4be392] font-mono text-[10.5px]">· {onlineCount}/{CAMERA_SLOTS.length} online</span>
          <span className="text-sky-300 font-mono text-[10.5px]">· {audioOnCount} mic ON</span>
        </span>
        <span className="text-[10.5px] text-white/45">
          Buka di HP/Laptop lewat Buka / Link HP · klik Atur untuk Mirror, Rotate &amp; Zoom
        </span>
      </div>

      <div className="divide-y divide-white/[0.07] border border-white/[0.08] rounded-lg overflow-hidden">
        {CAMERA_SLOTS.map((slot) => {
          const cfg = getCameraSlotConfig(broadcast, slot.id);
          const isOnline = Boolean(camStatus?.[slot.id]);
          const isLocked = Boolean(camStatus?.locks?.[slot.id]);
          const audioOn = cfg.mode === 'webrtc' && cfg.audioEnabled === true;
          const volPct = Math.round((cfg.volume ?? 0.85) * 100);
          const isCopied = copiedSlot === slot.id;
          const isExpanded = expandedSlot === slot.id;
          const searchParams = new URLSearchParams(window.location.search);
          const hasTournamentParam = Boolean(searchParams.get('tournamentId'));
          const needsMatch =
            !SHARED_CAMERA_SLOTS.has(slot.id) &&
            hasTournamentParam &&
            !searchParams.get('matchId');

          return (
            <div key={slot.id} className="px-2.5 py-1.5 space-y-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
                <div className="flex items-center gap-2 w-[134px] shrink-0 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      isOnline
                        ? 'bg-[#25c471] shadow-[0_0_6px_rgba(37,196,113,0.8)]'
                        : 'border border-dashed border-white/35'
                    }`}
                    title={isOnline ? 'Kamera Terhubung (ONLINE)' : 'Kamera Belum Terhubung'}
                  />
                  <span className="text-[11.5px] font-medium text-white truncate">
                    {slot.shortLabel || slot.label}
                  </span>
                  {isLocked && <Lock className="w-2.5 h-2.5 text-[#d4b675] shrink-0" title="Kamera terkunci di perangkat pengirim" />}
                </div>

                <div className="admin-steps inline-flex gap-0.5 p-0.5 rounded-md border border-white/[0.1] shrink-0">
                  {SOURCE_MODES.map((m) => {
                    const active = cfg.mode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => updateSlot(slot.id, { mode: m.id })}
                        className={`px-2 py-0.5 rounded text-[10.5px] ${active ? 'bg-white/[0.14] text-white font-medium' : 'text-white/55 hover:text-white'}`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex-1 min-w-[120px] flex items-center gap-1.5 flex-wrap">
                  {cfg.mode === 'webrtc' && needsMatch ? (
                    <span className="text-[10.5px] text-white/45">Pilih match untuk link kamera ini</span>
                  ) : cfg.mode === 'webrtc' ? (
                    <>
                      <a
                        href={getDirectCamHref(slot.id)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-white/[0.14] text-[10.5px] text-white/85 hover:bg-white/[0.08]"
                      >
                        Buka <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => copyLanUrl(slot.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-white/[0.14] text-[10.5px] text-white/85 hover:bg-white/[0.08]"
                      >
                        {isCopied ? <Check className="w-2.5 h-2.5 text-[#4be392]" /> : <Copy className="w-2.5 h-2.5" />}
                        {isCopied ? 'Tersalin' : 'Link HP'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setQrSlot(slot)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-white/[0.14] text-[10.5px] text-white/85 hover:bg-white/[0.08]"
                      >
                        <QrCode className="w-3 h-3" /> QR
                      </button>
                    </>
                  ) : cfg.mode === 'url' ? (
                    <input
                      type="text"
                      value={cfg.url || ''}
                      onChange={(e) => updateSlot(slot.id, { url: e.target.value })}
                      placeholder="https://vdo.ninja/..."
                      className="w-full min-w-0 px-2 py-1 text-[11px]"
                    />
                  ) : (
                    <span className="text-[10.5px] text-white/45">Area transparan, isi lewat OBS</span>
                  )}
                </div>

                {cfg.mode === 'webrtc' && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      aria-pressed={audioOn}
                      title={audioOn ? 'Audio ON — klik untuk Mute' : 'Audio Mute — klik untuk Nyalakan'}
                      onClick={() => updateSlot(slot.id, { audioEnabled: !audioOn })}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[10px] font-bold transition ${
                        audioOn
                          ? 'border-[#25c471]/60 text-[#4be392] bg-[#25c471]/15'
                          : 'border-white/[0.14] text-white/50 hover:text-white'
                      }`}
                    >
                      {audioOn ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                      <span>{audioOn ? 'ON' : 'Mute'}</span>
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={volPct}
                      aria-label={`Volume ${slot.shortLabel || slot.label}`}
                      onChange={(e) => updateSlot(slot.id, { volume: Number(e.target.value) / 100 })}
                      className="w-16 cursor-pointer accent-[#25c471]"
                    />
                    <span className="text-[10px] text-white/55 w-7 text-right tabular-nums">{volPct}%</span>
                  </div>
                )}

                {cfg.mode !== 'obs-transparent' && (
                  <button
                    type="button"
                    onClick={() => setExpandedSlot(isExpanded ? null : slot.id)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[10px] font-semibold shrink-0 transition ${
                      isExpanded
                        ? 'border-[#d4b675]/55 bg-[#d4b675]/15 text-[#d4b675]'
                        : 'border-white/[0.12] text-white/65 hover:text-white hover:bg-white/[0.06]'
                    }`}
                    title="Atur Mirror, Rotate, Zoom & Kecerahan kamera ini secara remote"
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    <span>Atur</span>
                  </button>
                )}
              </div>

              {/* Remote Camera Framing & Color Controls */}
              {isExpanded && (
                <div className="bg-black/35 border border-white/[0.08] rounded-lg p-2.5 space-y-2 text-[10.5px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateSlot(slot.id, { mirror: !cfg.mirror })}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded border ${
                          cfg.mirror
                            ? 'border-sky-400/55 bg-sky-500/20 text-sky-200 font-semibold'
                            : 'border-white/[0.12] text-white/70 hover:text-white'
                        }`}
                      >
                        <FlipHorizontal className="w-3 h-3" />
                        Mirror
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSlot(slot.id, { flipY: !cfg.flipY })}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded border ${
                          cfg.flipY
                            ? 'border-sky-400/55 bg-sky-500/20 text-sky-200 font-semibold'
                            : 'border-white/[0.12] text-white/70 hover:text-white'
                        }`}
                      >
                        <FlipVertical className="w-3 h-3" />
                        Flip Vertikal
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSlot(slot.id, { rotate: ((Number(cfg.rotate) || 0) + 90) % 360 })}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-white/[0.12] text-white/80 hover:bg-white/[0.08]"
                      >
                        <RotateCw className="w-3 h-3" />
                        Putar ({cfg.rotate || 0}°)
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => resetSlotVisual(slot.id)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-white/[0.1] text-white/60 hover:text-white"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reset Visual
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <label className="space-y-0.5">
                      <div className="flex justify-between text-[10px] text-white/60">
                        <span>Zoom</span>
                        <span className="font-mono text-white">{Number(cfg.zoom || 1).toFixed(2)}x</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={2.5}
                        step={0.05}
                        value={cfg.zoom ?? 1}
                        onChange={(e) => updateSlot(slot.id, { zoom: Number(e.target.value) })}
                        className="w-full accent-[#25c471]"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <div className="flex justify-between text-[10px] text-white/60">
                        <span>Kecerahan</span>
                        <span className="font-mono text-white">{cfg.brightness ?? 100}%</span>
                      </div>
                      <input
                        type="range"
                        min={60}
                        max={160}
                        step={2}
                        value={cfg.brightness ?? 100}
                        onChange={(e) => updateSlot(slot.id, { brightness: Number(e.target.value) })}
                        className="w-full accent-[#d4b675]"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <div className="flex justify-between text-[10px] text-white/60">
                        <span>Kontras</span>
                        <span className="font-mono text-white">{cfg.contrast ?? 100}%</span>
                      </div>
                      <input
                        type="range"
                        min={60}
                        max={160}
                        step={2}
                        value={cfg.contrast ?? 100}
                        onChange={(e) => updateSlot(slot.id, { contrast: Number(e.target.value) })}
                        className="w-full accent-sky-400"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <CameraQrCode
        label={qrSlot?.label}
        url={qrSlot ? `${cameraLanBase}/cam/${qrSlot.id}${cameraSessionQuery(qrSlot.id)}` : ''}
        onClose={() => setQrSlot(null)}
      />
    </div>
  );
}
