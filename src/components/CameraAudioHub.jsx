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
  Radio
} from 'lucide-react';
import { CAMERA_SLOTS, getCameraSlotConfig } from '../constants/cameras.js';
import { adminFetch } from '../utils/adminAuth.js';

const SOURCE_MODES = [
  { id: 'webrtc', label: 'WebRTC', icon: Video },
  { id: 'url', label: 'URL', icon: Globe },
  { id: 'obs-transparent', label: 'OBS', icon: EyeOff }
];

/**
 * Clean vMix / OBS Multiview Camera Input Deck (8 Slots)
 */
export default function CameraAudioHub({ state, camStatus, emit }) {
  const broadcast = state?.broadcast || {};
  const [netInfo, setNetInfo] = useState({ ips: [], httpsPort: null });
  const [copiedSlot, setCopiedSlot] = useState('');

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
  const isCurrentHttpLan =
    typeof window !== 'undefined' &&
    window.location.protocol === 'http:' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1';
  const getDirectCamHref = (slotId) =>
    isCurrentHttpLan && netInfo.httpsPort
      ? `https://${window.location.hostname}:${netInfo.httpsPort}/cam/${slotId}`
      : `/cam/${slotId}`;

  const copyLanUrl = (slotId) => {
    const target = httpsLanBase
      ? `${httpsLanBase}/cam/${slotId}`
      : `${window.location.origin}/cam/${slotId}`;
    navigator.clipboard?.writeText(target).catch(() => {});
    setCopiedSlot(slotId);
    setTimeout(() => setCopiedSlot(''), 1800);
  };

  const updateSlot = (slotId, patch) => {
    const current = getCameraSlotConfig(broadcast, slotId);
    const nextSlot = { ...current, ...patch };
    const payload = { cameras: { [slotId]: nextSlot } };
    if (slotId === 'blue' && patch.url !== undefined) {
      payload.ingame = { leftCamUrl: patch.url };
    } else if (slotId === 'red' && patch.url !== undefined) {
      payload.ingame = { rightCamUrl: patch.url };
    }
    emit('broadcast:update', payload);
  };

  const onlineCount = CAMERA_SLOTS.filter((s) => Boolean(camStatus?.[s.id])).length;

  return (
    <div className="admin-bg-surface border border-white/[0.08] p-4 space-y-3.5">
      {/* Compact vMix Multiview Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
        <div className="flex items-center gap-2.5">
          <Video className="w-4 h-4 text-[#25c471]" />
          <span className="font-mono text-xs font-black uppercase tracking-wider text-white">
            INPUT KAMERA MULTIVIEW
          </span>
          <span className="px-2 py-0.5 bg-[#12a859]/20 border border-[#25c471]/45 font-mono text-[10px] font-bold text-[#4be392]">
            {onlineCount}/{CAMERA_SLOTS.length} ONLINE
          </span>
        </div>

        <span className="font-mono text-[10px] text-white/45">
          Buka di HP/Laptop via tombol Kamera atau Salin Link HTTPS
        </span>
      </div>

      {/* 4-Column vMix / OBS Camera Input Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {CAMERA_SLOTS.map((slot, idx) => {
          const cfg = getCameraSlotConfig(broadcast, slot.id);
          const status = camStatus?.[slot.id];
          const isOnline = Boolean(status);
          const isLocked = Boolean(status?.locked);
          const audioOn = cfg.mode === 'webrtc' && cfg.audioEnabled === true;
          const volPct = Math.round((cfg.volume ?? 0.85) * 100);
          const isCopied = copiedSlot === slot.id;

          return (
            <div
              key={slot.id}
              className={`admin-bg-canvas border flex flex-col justify-between transition ${
                isOnline ? 'border-[#25c471]/60' : 'border-white/[0.08]'
              }`}
            >
              {/* Tile Top Tally Header */}
              <div
                className={`px-3 py-2 border-b flex items-center justify-between gap-2 ${
                  isOnline
                    ? 'bg-[#12a859]/15 border-[#25c471]/35'
                    : 'bg-white/[0.02] border-white/[0.07]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[9.5px] font-black text-white/45">
                      CAM 0{idx + 1}
                    </span>
                    {isLocked && (
                      <Lock className="w-2.5 h-2.5 text-[#d4b675]" title="Kamera terkunci" />
                    )}
                  </div>
                  <div className="text-xs font-bold text-white truncate">
                    {slot.shortLabel || slot.label}
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 font-mono text-[9px] font-black uppercase shrink-0 ${
                    isOnline
                      ? 'bg-[#25c471] text-[#060807]'
                      : 'bg-white/[0.06] text-white/40'
                  }`}
                >
                  {isOnline && <Radio className="w-2.5 h-2.5 animate-pulse" />}
                  {isOnline ? 'LIVE' : 'OFF'}
                </span>
              </div>

              {/* Tile Body: Source Mode + Action */}
              <div className="p-3 space-y-2.5">
                {/* Compact Source Mode Pill */}
                <div className="grid grid-cols-3 gap-1 bg-black/50 p-0.5 border border-white/[0.07]">
                  {SOURCE_MODES.map((m) => {
                    const active = cfg.mode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => updateSlot(slot.id, { mode: m.id })}
                        className={`py-1 font-mono text-[10px] font-bold uppercase transition ${
                          active
                            ? 'bg-white/[0.14] text-white'
                            : 'text-white/45 hover:text-white'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>

                {/* Source-Specific Action */}
                {cfg.mode === 'webrtc' ? (
                  <div className="grid grid-cols-2 gap-1.5">
                    <a
                      href={getDirectCamHref(slot.id)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1 py-1.5 px-2 bg-[#d4b675]/15 hover:bg-[#d4b675]/28 border border-[#d4b675]/45 text-[#f0dca4] text-[11px] font-bold transition"
                    >
                      Buka Cam
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() => copyLanUrl(slot.id)}
                      className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 border text-[11px] font-bold transition ${
                        isCopied
                          ? 'bg-[#25c471] border-[#25c471] text-[#060807]'
                          : 'bg-white/[0.05] hover:bg-white/[0.12] border-white/15 text-white/80'
                      }`}
                    >
                      {isCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {isCopied ? 'Tersalin' : 'Link HP'}
                    </button>
                  </div>
                ) : cfg.mode === 'url' ? (
                  <input
                    type="text"
                    value={cfg.url || ''}
                    onChange={(e) => updateSlot(slot.id, { url: e.target.value })}
                    placeholder="https://vdo.ninja/..."
                    className="f-input w-full px-2.5 py-1.5 text-[11px] font-mono"
                  />
                ) : (
                  <div className="py-1.5 px-2.5 bg-white/[0.03] border border-white/[0.07] font-mono text-[10px] text-white/45 text-center">
                    Area transparan (isi lewat OBS)
                  </div>
                )}

                {/* Mini Channel Audio Strip (WebRTC) */}
                {cfg.mode === 'webrtc' && (
                  <div className="flex items-center gap-2 pt-2 border-t border-white/[0.07]">
                    <button
                      type="button"
                      onClick={() => updateSlot(slot.id, { audioEnabled: !audioOn })}
                      className={`px-2 py-1 inline-flex items-center gap-1 font-mono text-[10px] font-bold border shrink-0 transition ${
                        audioOn
                          ? 'bg-[#12a859]/20 border-[#25c471]/55 text-[#4be392]'
                          : 'bg-black/45 border-white/10 text-white/45 hover:text-white'
                      }`}
                    >
                      {audioOn ? (
                        <Volume2 className="w-3 h-3" />
                      ) : (
                        <VolumeX className="w-3 h-3" />
                      )}
                      {audioOn ? 'MIC' : 'OFF'}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={volPct}
                      onChange={(e) =>
                        updateSlot(slot.id, { volume: Number(e.target.value) / 100 })
                      }
                      className="flex-1 min-w-0 accent-[#25c471] cursor-pointer"
                    />
                    <span className="font-mono text-[10px] text-white/55 w-7 text-right tabular-nums">
                      {volPct}%
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
