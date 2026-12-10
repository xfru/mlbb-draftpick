import React, { useEffect, useState } from 'react';
import {
  Video,
  ExternalLink,
  Volume2,
  VolumeX,
  Lock,
  Globe,
  EyeOff,
  Radio,
  Copy,
  Check,
  Headphones
} from 'lucide-react';
import { CAMERA_SLOTS, getCameraSlotConfig } from '../constants/cameras.js';
import { adminFetch } from '../utils/adminAuth.js';
import { playBroadcastSfx } from '../utils/sfx.js';
import PersistentCameraAudio from './PersistentCameraAudio.jsx';

const SOURCE_MODES = [
  { id: 'webrtc', label: 'WebRTC', icon: Video },
  { id: 'url', label: 'URL', icon: Globe },
  { id: 'obs-transparent', label: 'OBS', icon: EyeOff }
];

export default function CameraAudioHub({ state, camStatus, emit }) {
  const broadcast = state?.broadcast || {};
  const [netInfo, setNetInfo] = useState({ ips: [], httpsPort: null });
  const [copiedSlot, setCopiedSlot] = useState('');
  const [monitorAudioHere, setMonitorAudioHere] = useState(false);

  const activeAudioCount = CAMERA_SLOTS.filter((s) => {
    const c = getCameraSlotConfig(broadcast, s.id);
    return c.mode === 'webrtc' && c.audioEnabled === true;
  }).length;

  const muteAllCameras = () => {
    const cameras = {};
    CAMERA_SLOTS.forEach((s) => {
      cameras[s.id] = { ...getCameraSlotConfig(broadcast, s.id), audioEnabled: false };
    });
    emit('broadcast:update', { cameras });
  };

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
    if (!httpsLanBase) return;
    navigator.clipboard?.writeText(`${httpsLanBase}/cam/${slotId}`).catch(() => {});
    setCopiedSlot(slotId);
    setTimeout(() => setCopiedSlot(''), 1800);
  };

  const updateSlot = (slotId, patch) => {
    const current = getCameraSlotConfig(broadcast, slotId);
    const nextSlot = { ...current, ...patch };
    const payload = {
      cameras: {
        [slotId]: nextSlot
      }
    };
    // Keep legacy leftCamUrl / rightCamUrl synced for backward compatibility
    if (slotId === 'blue' && patch.url !== undefined) {
      payload.ingame = { leftCamUrl: patch.url };
    } else if (slotId === 'red' && patch.url !== undefined) {
      payload.ingame = { rightCamUrl: patch.url };
    }
    emit('broadcast:update', payload);
  };

  return (
    <div className="bg-[#0f1311] border border-white/[0.09] p-4 sm:p-5 space-y-5">
      {/* Optional Live Audio Monitor in Admin PC (OFF by default to avoid echo) */}
      {monitorAudioHere && <PersistentCameraAudio state={state} onlyWhenVisible={false} />}

      {/* ================= SIMPLE, CRYSTAL-CLEAR AUDIO MASTER BAR ================= */}
      <div className="bg-[#080b09] border border-white/[0.08] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="f-eyebrow">PENGATURAN AUDIO STUDIO (OTOMATIS IKUT KAMERA ON)</div>
            <p className="text-xs text-white/60 mt-1">
              Suara kamera yang di-<strong>AKTIFKAN</strong> hanya akan keluar di <strong>OBS (`/overlay`)</strong> saat kamera tersebut sedang tampil di layar — otomatis mati ketika pindah ke overlay tanpa kamera.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => playBroadcastSfx('pick', { enabled: true, volume: 0.7 })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-white transition"
              title="Bunyikan suara tes untuk cek speaker PC"
            >
              <Volume2 className="w-3.5 h-3.5 text-[#4be392]" />
              Tes Suara
            </button>

            <button
              type="button"
              onClick={() => setMonitorAudioHere((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 border text-xs font-semibold transition ${
                monitorAudioHere
                  ? 'bg-[#25c471]/20 border-[#25c471] text-[#4be392]'
                  : 'bg-white/[0.04] hover:bg-white/[0.1] border-white/15 text-white/75'
              }`}
              title="Dengarkan suara kamera aktif langsung di PC ini untuk tes mic"
            >
              <Headphones className="w-3.5 h-3.5" />
              {monitorAudioHere ? 'Sedang Didengar di PC Ini (ON)' : 'Dengar di PC Ini (Tes Mic)'}
            </button>

            {activeAudioCount > 0 && (
              <button
                type="button"
                onClick={muteAllCameras}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#d4b675]/15 hover:bg-[#d4b675]/25 border border-[#d4b675]/45 text-xs font-semibold text-[#d4b675] transition"
                title="Matikan semua suara kamera di web (gunakan jika mic Caster colok ke Mixer/OBS)"
              >
                <VolumeX className="w-3.5 h-3.5" />
                Matikan Semua ({activeAudioCount})
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-2 border-t border-white/[0.07] text-[11px] text-white/55">
          <div>
            <strong className="text-white/90">1. Di HP/PC Kamera (`/cam/...`):</strong> Pastikan izin <strong>Mikrofon = Izinkan</strong> &amp; tombol Mic menyala.
          </div>
          <div>
            <strong className="text-white/90">2. Di Kartu Kamera Bawah:</strong> Klik <strong>Suara: AKTIF</strong> khusus di kamera yang mau diambil suaranya.
          </div>
          <div>
            <strong className="text-white/90">3. Di OBS Studio:</strong> Buka Properties Browser Source `/overlay` → centang <strong>Control audio via OBS</strong>.
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="f-eyebrow">8 SLOT KAMERA ({CAMERA_SLOTS.length} SLOTS)</div>
          <h3 className="text-sm font-medium text-white mt-0.5">
            Pilih Sumber Kamera &amp; Suara per Slot
          </h3>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {CAMERA_SLOTS.map((slot) => {
          const cfg = getCameraSlotConfig(broadcast, slot.id);
          const isWebrtcOnline = Boolean(camStatus?.[slot.id]);
          const isLocked = Boolean(camStatus?.locks?.[slot.id]);
          const isOnline =
            cfg.mode === 'webrtc'
              ? isWebrtcOnline
              : cfg.mode === 'url'
                ? Boolean(cfg.url?.trim())
                : true;
          const volPct = Math.round((cfg.volume ?? 0.85) * 100);

          return (
            <div
              key={slot.id}
              className="rounded-[14px] bg-[#080b09] border border-white/[0.08] p-3.5 space-y-3 flex flex-col justify-between"
            >
              {/* Slot Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{
                        backgroundColor: isOnline ? slot.accent : 'rgba(255,255,255,0.2)'
                      }}
                    />
                    <span className="text-xs font-semibold text-white truncate">
                      {slot.label}
                    </span>
                  </div>
                  <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 bg-white/[0.04] border border-white/[0.08] font-mono text-[9.5px] text-[#d4b675] max-w-full truncate">
                    <span className="text-white/45">SCENE:</span> {slot.usage}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {cfg.mode === 'webrtc' && isWebrtcOnline && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#25c471]/15 border border-[#25c471]/40 text-[#4be392] font-mono text-[9px] font-bold">
                      <Radio className="w-2.5 h-2.5 animate-pulse" />
                      LIVE
                    </span>
                  )}
                  {cfg.mode === 'webrtc' && isLocked && (
                    <span
                      className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-[#d4b675]/15 border border-[#d4b675]/40 text-[#d4b675]"
                      title="Kamera terkunci (anti-putus)"
                    >
                      <Lock className="w-2.5 h-2.5" />
                    </span>
                  )}
                  {cfg.mode === 'obs-transparent' && (
                    <span className="px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/15 text-white/65 font-mono text-[9px]">
                      OBS
                    </span>
                  )}
                </div>
              </div>

              {/* 3-Mode Source Switcher */}
              <div className="grid grid-cols-3 gap-1 p-0.5 rounded-xl bg-black/50 border border-white/[0.07]">
                {SOURCE_MODES.map((m) => {
                  const Icon = m.icon;
                  const active = cfg.mode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => updateSlot(slot.id, { mode: m.id })}
                      className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[10.5px] font-semibold transition ${
                        active
                          ? 'bg-white/[0.12] text-white border border-white/20'
                          : 'text-white/45 hover:text-white/80 border border-transparent'
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Mode-Specific Action / URL Input */}
              {cfg.mode === 'webrtc' && (
                <div className="flex items-center gap-1.5">
                  <a
                    href={getDirectCamHref(slot.id)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 min-w-0 inline-flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.09] text-[11px] font-medium text-white/85 transition"
                  >
                    <span className="truncate font-mono text-[10.5px]">
                      /cam/{slot.id}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#d4b675] shrink-0">
                      {isWebrtcOnline ? 'Buka' : 'Hubungkan'}
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  </a>
                  {httpsLanBase && (
                    <button
                      type="button"
                      onClick={() => copyLanUrl(slot.id)}
                      title={`Salin link HTTPS WiFi/LAN untuk HP: ${httpsLanBase}/cam/${slot.id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[#25c471]/15 hover:bg-[#25c471]/25 border border-[#25c471]/40 text-[10.5px] font-semibold text-[#4be392] shrink-0 transition"
                    >
                      {copiedSlot === slot.id ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>HP</span>
                    </button>
                  )}
                </div>
              )}

              {cfg.mode === 'url' && (
                <input
                  type="text"
                  value={cfg.url || ''}
                  onChange={(e) => updateSlot(slot.id, { url: e.target.value })}
                  placeholder="https://vdo.ninja/?view=... atau URL MJPEG"
                  className="f-input w-full px-3 py-1.5 text-[11px]"
                />
              )}

              {cfg.mode === 'obs-transparent' && (
                <div className="px-3 py-2 rounded-xl bg-white/[0.02] border border-dashed border-white/10 text-[10.5px] text-white/45">
                  Frame kamera dibuat transparan. Pasang Capture Card / Webcam langsung di OBS di bawah Browser Source.
                </div>
              )}

              {/* Hybrid Audio Toggle + Volume Slider */}
              {cfg.mode !== 'obs-transparent' && (
                <div className="pt-2 border-t border-white/[0.07] flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      updateSlot(slot.id, { audioEnabled: !cfg.audioEnabled })
                    }
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10.5px] font-bold border shrink-0 transition ${
                      cfg.audioEnabled
                        ? 'bg-[#25c471]/15 border-[#25c471]/45 text-[#4be392]'
                        : 'bg-white/[0.03] border-white/10 text-white/45 hover:text-white/80'
                    }`}
                    title={
                      cfg.audioEnabled
                        ? 'Suara kamera aktif di Overlay OBS'
                        : 'Suara dimute di Aplikasi (aman untuk OBS Audio Mixer)'
                    }
                  >
                    {cfg.audioEnabled ? (
                      <Volume2 className="w-3 h-3" />
                    ) : (
                      <VolumeX className="w-3 h-3" />
                    )}
                    <span>{cfg.audioEnabled ? 'Suara: AKTIF' : 'Suara: MATI'}</span>
                  </button>

                  <input
                    type="range"
                    min={0}
                    max={100}
                    disabled={!cfg.audioEnabled}
                    value={volPct}
                    onChange={(e) =>
                      updateSlot(slot.id, { volume: Number(e.target.value) / 100 })
                    }
                    className="flex-1 accent-[#25c471] disabled:opacity-30"
                    aria-label={`Volume audio ${slot.label}`}
                  />

                  <span className="font-mono text-[10px] text-white/50 w-8 text-right tabular-nums">
                    {volPct}%
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
