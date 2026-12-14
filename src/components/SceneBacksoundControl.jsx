import React, { useEffect, useRef, useState } from 'react';
import {
  Music,
  Upload,
  Volume2,
  VolumeX,
  Trash2,
  Youtube,
  Repeat,
  Mic,
  Sparkles,
  Swords,
  Headphones
} from 'lucide-react';
import { extractAudioYouTubeId } from './SceneBacksoundPlayer.jsx';
import { CAMERA_SLOTS, getCameraSlotConfig } from '../constants/cameras.js';
import PersistentCameraAudio from './PersistentCameraAudio.jsx';
import { resolveSceneAudioEntry } from '../utils/sceneAudio.js';
import { useDraft } from '../context/DraftContext.jsx';
import { subscribeCameraStream } from '../utils/webrtcPool.js';

const SEGMENTS = 24;

/**
 * OBS / vMix-Style Segmented Horizontal VU Meter Bar (Green -> Yellow -> Red with dB Scale)
 */
function VuMeterBar({ active, volume = 50, pulseSeed = 0, compact = false, level = null }) {
  const [jitter, setJitter] = useState(0);

  useEffect(() => {
    if (level !== null || !active || volume <= 0) {
      setJitter(0);
      return;
    }
    const id = setInterval(() => {
      const wave =
        Math.sin(Date.now() / 160 + pulseSeed) * 0.14 +
        (Math.random() - 0.5) * 0.16;
      setJitter(wave);
    }, 110);
    return () => clearInterval(id);
  }, [active, volume, pulseSeed, level]);

  const normalized = level !== null
    ? Math.max(0, Math.min(1, level / 100))
    : active ? Math.max(0, Math.min(1, (volume / 100) * 0.88 + jitter)) : 0;
  const litCount = Math.round(normalized * SEGMENTS);

  return (
    <div className={compact ? '' : 'space-y-1'}>
      <div className={`flex items-center gap-[2px] ${compact ? 'h-2 p-[1px]' : 'h-3.5 p-[2px]'} admin-bg-canvas border border-white/[0.08] rounded-[2px]`}>
        {Array.from({ length: SEGMENTS }, (_, i) => {
          const isLit = i < litCount;
          const pct = (i + 1) / SEGMENTS;
          const color =
            pct > 0.85
              ? '#f43f5e' // Red peak (-3 to 0 dB)
              : pct > 0.65
                ? '#facc15' // Yellow (-12 to -3 dB)
                : '#25c471'; // Emerald (-40 to -12 dB)
          return (
            <span
              key={i}
              className="flex-1 h-full transition-opacity duration-75"
              style={{
                backgroundColor: color,
                opacity: isLit ? 1 : 0.12
              }}
            />
          );
        })}
      </div>
      {!compact && (
        <div className="flex items-center justify-between font-mono text-[8.5px] text-white/35 px-0.5 select-none">
          <span>-60</span>
          <span>-40</span>
          <span>-20</span>
          <span>-10</span>
          <span>-6</span>
          <span className="text-rose-400/70">0 dB</span>
        </div>
      )}
    </div>
  );
}

function toDbLabel(vol, enabled) {
  if (!enabled || vol <= 0) return '-∞ dB';
  if (vol >= 100) return '0.0 dB';
  const db = 20 * Math.log10(vol / 100);
  return `${db.toFixed(1)} dB`;
}

export default function SceneBacksoundControl({
  audioKey,
  padLabel,
  padKeyCode,
  sceneAudio = {},
  padOptions = [],
  state,
  camStatus,
  emit,
  compact = false
}) {
  const { socket } = useDraft();
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');
  const [monitorHere, setMonitorHere] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState([]);
  const [micLevel, setMicLevel] = useState(0);
  const [connectedMicCount, setConnectedMicCount] = useState(0);

  const broadcast = state?.broadcast || {};
  const sfxEnabled = broadcast.sfxEnabled !== false;
  const stingerSfxOn = sfxEnabled && broadcast.stingerSfxEnabled !== false;
  const draftSfxOn = sfxEnabled && broadcast.draftSfxEnabled === true;
  const sfxVolPct = Math.round((broadcast.sfxVolume ?? 0.65) * 100);

  const linkedFrom = sceneAudio[audioKey]?.sharedFrom || '';
  const current = resolveSceneAudioEntry(sceneAudio, audioKey).entry || {
    enabled: false,
    url: '',
    volume: 45,
    loop: true,
    label: ''
  };

  const ytId = extractAudioYouTubeId(current.url);
  const hasSource = Boolean(String(current.url || '').trim());
  const bgmActive = hasSource && Boolean(current.enabled);
  const bgmVol = Number(current.volume ?? 45);

  const onlineCamsWithAudio = CAMERA_SLOTS.filter((s) => {
    const c = getCameraSlotConfig(broadcast, s.id);
    return Boolean(camStatus?.[s.id]) && c.mode === 'webrtc' && c.audioEnabled === true;
  });
  const onlineMicKey = onlineCamsWithAudio.map((slot) => slot.id).join(',');

  useEffect(() => {
    const slots = onlineMicKey ? onlineMicKey.split(',') : [];
    setConnectedMicCount(0);
    setMicLevel(0);
    if (!socket || slots.length === 0) {
      return undefined;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return undefined;
    let ctx = null;
    const analysers = new Map();
    const resumeMeterCtx = () => {
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    };
    window.addEventListener('pointerdown', resumeMeterCtx, { passive: true });
    window.addEventListener('keydown', resumeMeterCtx, { passive: true });
    const unsubscribers = slots.map((slotId) => subscribeCameraStream(socket, slotId, (stream) => {
      const previous = analysers.get(slotId);
      if (previous) {
        previous.source.disconnect();
        analysers.delete(slotId);
      }
      if (stream?.getAudioTracks().some((track) => track.readyState === 'live')) {
        try {
          ctx ||= new AudioContextClass();
          resumeMeterCtx();
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          analysers.set(slotId, { source, analyser, data: new Uint8Array(analyser.fftSize) });
        } catch {}
      }
      setConnectedMicCount(analysers.size);
      if (analysers.size === 0) setMicLevel(0);
    }));
    const timer = setInterval(() => {
      if (analysers.size === 0) return;
      resumeMeterCtx();
      let peak = 0;
      analysers.forEach(({ analyser, data }) => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (const sample of data) {
          const value = (sample - 128) / 128;
          sum += value * value;
        }
        peak = Math.max(peak, Math.min(100, Math.round(Math.sqrt(sum / data.length) * 320)));
      });
      setMicLevel(peak);
    }, 100);
    return () => {
      clearInterval(timer);
      window.removeEventListener('pointerdown', resumeMeterCtx);
      window.removeEventListener('keydown', resumeMeterCtx);
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      analysers.forEach(({ source }) => source.disconnect());
      ctx?.close().catch(() => {});
    };
  }, [socket, onlineMicKey]);

  const updateEntry = (patch) => {
    const nextEntry = { ...current, ...patch };
    delete nextEntry.sharedFrom;
    emit('broadcast:update', {
      sceneAudio: {
        ...sceneAudio,
        [audioKey]: nextEntry
      }
    });
  };

  const clearEntry = () => {
    const nextMap = { ...sceneAudio };
    delete nextMap[audioKey];
    if (!linkedFrom) {
      Object.keys(nextMap).forEach((key) => {
        if (nextMap[key]?.sharedFrom === audioKey) delete nextMap[key];
      });
    }
    emit('broadcast:update', { sceneAudio: nextMap });
    setErr('');
  };

  const applySharedKeys = () => {
    if (!hasSource || linkedFrom) return;
    const nextMap = { ...sceneAudio };
    for (const pad of padOptions) {
      if (pad.id === audioKey) continue;
      if (selectedKeys.includes(pad.id)) {
        nextMap[pad.id] = { sharedFrom: audioKey };
      } else if (nextMap[pad.id]?.sharedFrom === audioKey) {
        delete nextMap[pad.id];
      }
    }
    emit('broadcast:update', { sceneAudio: nextMap });
    setShareOpen(false);
  };

  const toggleCamAudio = (slotId) => {
    const cur = getCameraSlotConfig(broadcast, slotId);
    const nextAudio = !cur.audioEnabled;
    emit('broadcast:update', {
      cameras: {
        [slotId]: {
          ...cur,
          mode: cur.mode === 'obs-transparent' ? 'webrtc' : cur.mode,
          audioEnabled: nextAudio
        }
      }
    });
  };

  const muteAllCams = () => {
    const cameras = {};
    CAMERA_SLOTS.forEach((s) => {
      cameras[s.id] = { ...getCameraSlotConfig(broadcast, s.id), audioEnabled: false };
    });
    emit('broadcast:update', { cameras });
  };

  const handleUploadFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErr('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const token = localStorage.getItem('kg2_admin_token') || '';
      const res = await fetch('/api/upload-audio', {
        method: 'POST',
        headers: token ? { 'x-admin-token': token } : {},
        body: fd
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        setErr(data.error || 'Gagal mengupload file audio.');
      } else {
        updateEntry({
          url: data.url,
          label: data.name || file.name,
          enabled: true
        });
      }
    } catch {
      setErr('Koneksi gagal saat upload audio.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className={compact ? 'space-y-2' : 'admin-bg-surface border border-white/[0.09] p-4 space-y-4'}>
      {monitorHere && <PersistentCameraAudio state={state} onlyWhenVisible={false} />}

      {/* Mixer Header (hidden in compact dock mode since parent dock already shows title) */}
      {!compact && (
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
        <div className="flex items-center gap-2">
          <Music className="w-4 h-4 text-[#25c471]" />
          <span className="font-mono text-xs font-black uppercase tracking-wider text-white">
            AUDIO MIXER (OBS / vMix)
          </span>
          <span className="px-2 py-0.5 bg-white/[0.06] border border-white/10 font-mono text-[10px] font-bold text-[#d4b675]">
            KEY: {padKeyCode ? `${padKeyCode} · ` : ''}
            {padLabel || audioKey}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setMonitorHere((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 font-mono text-[10px] font-bold uppercase border transition ${
            monitorHere
              ? 'bg-[#d4b675]/20 border-[#d4b675]/55 text-[#f0dca4]'
              : 'bg-black/40 border-white/10 text-white/55 hover:text-white'
          }`}
          title="Dengar audio kamera di speaker PC Admin (matikan saat live agar tidak echo)"
        >
          <Headphones className="w-3.5 h-3.5" />
          Monitor PC: {monitorHere ? 'ON' : 'OFF'}
        </button>
      </div>
      )}

      {/* 3-Channel OBS / vMix Audio Mixer Strips */}
      <div className={`grid grid-cols-1 lg:grid-cols-3 ${compact ? 'gap-2' : 'gap-3.5'}`}>
        {/* ================= CHANNEL 1: BGM BACKSOUND STREAM KEY ================= */}
        <div className={`admin-bg-canvas border border-white/[0.08] rounded-lg flex flex-col justify-between ${compact ? 'p-1.5 gap-1.5' : 'p-3.5 gap-3'}`}>
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              {ytId ? (
                <Youtube className={`${compact ? 'w-3 h-3' : 'w-4 h-4'} text-rose-400 shrink-0`} />
              ) : (
                <Music className={`${compact ? 'w-3 h-3' : 'w-4 h-4'} text-[#4be392] shrink-0`} />
              )}
              <span className={`${compact ? 'text-[10.5px]' : 'text-xs'} font-bold text-white truncate`}>
                BGM · {padLabel || audioKey}
              </span>
            </div>
            <span className={`font-mono ${compact ? 'text-[9.5px]' : 'text-[11px]'} font-bold text-[#4be392] tabular-nums shrink-0`}>
              {toDbLabel(bgmVol, bgmActive)}
            </span>
          </div>

          <VuMeterBar active={bgmActive} volume={bgmVol} pulseSeed={1.1} compact={compact} />

          {/* Volume Fader + Mute + Loop */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => updateEntry({ enabled: !current.enabled })}
              className={`${compact ? 'w-6 h-6 rounded' : 'w-8 h-8'} flex items-center justify-center border shrink-0 transition ${
                current.enabled
                  ? 'bg-[#25c471]/20 border-[#25c471]/60 text-[#4be392]'
                  : 'bg-rose-500/20 border-rose-500/50 text-rose-300'
              }`}
              title={current.enabled ? 'Mute Backsound' : 'Unmute Backsound'}
            >
              {current.enabled ? (
                <Volume2 className={compact ? 'w-3 h-3' : 'w-4 h-4'} />
              ) : (
                <VolumeX className={compact ? 'w-3 h-3' : 'w-4 h-4'} />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={bgmVol}
              onChange={(e) => updateEntry({ volume: Number(e.target.value) })}
              className="flex-1 min-w-0 accent-[#25c471] cursor-pointer"
            />
            <button
              type="button"
              onClick={() => updateEntry({ loop: current.loop === false })}
              className={`${compact ? 'w-6 h-6 rounded flex items-center justify-center' : 'px-2 h-8'} border font-mono text-[10px] font-bold shrink-0 ${
                current.loop !== false
                  ? 'bg-[#12a859]/20 border-[#25c471]/45 text-[#4be392]'
                  : 'bg-white/[0.04] border-white/10 text-white/45'
              }`}
              title="Ulang terus-menerus (Loop)"
            >
              <Repeat className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
            </button>
          </div>

          {/* YouTube Link / Upload MP3 */}
          <div className={`flex items-center gap-1 ${compact ? 'pt-1' : 'pt-2'} border-t border-white/[0.07]`}>
            <input
              type="text"
              value={current.url || ''}
              onChange={(e) => {
                const v = e.target.value;
                updateEntry({
                  url: v,
                  enabled: v.trim() ? true : current.enabled,
                  label: extractAudioYouTubeId(v) ? 'YouTube Audio' : current.label
                });
              }}
              placeholder="Link YT / Upload MP3..."
              className={`f-input flex-1 min-w-0 ${compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-[11px]'}`}
            />
            <input
              ref={fileRef}
              type="file"
              accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac"
              onChange={handleUploadFile}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className={`${compact ? 'px-1.5 py-1 rounded' : 'px-2.5 py-1.5'} bg-white/[0.07] hover:bg-white/[0.15] border border-white/15 text-[10px] font-semibold text-[#d4b675] shrink-0`}
              title="Upload file MP3/WAV/OGG"
            >
              <Upload className="w-3.5 h-3.5" />
            </button>
            {hasSource && (
              <button
                type="button"
                onClick={clearEntry}
                className="p-1.5 bg-white/[0.05] hover:bg-rose-500/20 text-white/50 hover:text-rose-300 border border-white/10 shrink-0"
                title="Hapus Backsound"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {err && <div className="font-mono text-[10px] text-rose-400">{err}</div>}
          {linkedFrom ? (
            <div className="flex items-center justify-between gap-2 text-[10px] text-sky-200">
              <span className="truncate">Mengikuti BGM {padOptions.find((pad) => pad.id === linkedFrom)?.label || linkedFrom}</span>
              <button type="button" onClick={() => updateEntry({})} className="shrink-0 underline hover:text-white">Lepas</button>
            </div>
          ) : hasSource && padOptions.length > 1 ? (
            <div className="space-y-1.5 border-t border-white/[0.07] pt-1.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedKeys(padOptions.filter((pad) => sceneAudio[pad.id]?.sharedFrom === audioKey).map((pad) => pad.id));
                  setShareOpen((open) => !open);
                }}
                className="text-[10px] font-semibold text-sky-200 hover:text-white"
              >
                {shareOpen ? 'Tutup pilihan' : 'Gunakan BGM ini di beberapa Stream Key'}
              </button>
              {shareOpen && (
                <div className="space-y-1.5">
                  <div className="max-h-28 overflow-y-auto grid grid-cols-2 gap-x-2 gap-y-1">
                    {padOptions.filter((pad) => pad.id !== audioKey).map((pad) => (
                      <label key={pad.id} className="flex items-center gap-1 text-[9.5px] text-white/75 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedKeys.includes(pad.id)}
                          onChange={(e) => setSelectedKeys((keys) => e.target.checked ? [...keys, pad.id] : keys.filter((key) => key !== pad.id))}
                        />
                        <span className="truncate">{pad.key} · {pad.label}</span>
                      </label>
                    ))}
                  </div>
                  <button type="button" onClick={applySharedKeys} className="px-2 py-1 rounded bg-sky-500/20 border border-sky-400/40 text-[10px] font-semibold text-sky-100 hover:bg-sky-500/30">
                    Terapkan ke {selectedKeys.length} Key
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* ================= CHANNEL 2: SFX STINGER & DRAFT ================= */}
        <div className={`admin-bg-canvas border border-white/[0.08] rounded-lg flex flex-col justify-between ${compact ? 'p-1.5 gap-1.5' : 'p-3.5 gap-3'}`}>
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <Sparkles className={`${compact ? 'w-3 h-3' : 'w-4 h-4'} text-[#d4b675] shrink-0`} />
              <span className={`${compact ? 'text-[10.5px]' : 'text-xs'} font-bold text-white truncate`}>
                SFX Stinger &amp; Draft
              </span>
            </div>
            <span className={`font-mono ${compact ? 'text-[9.5px]' : 'text-[11px]'} font-bold text-[#d4b675] tabular-nums shrink-0`}>
              {toDbLabel(sfxVolPct, stingerSfxOn || draftSfxOn)}
            </span>
          </div>

          <VuMeterBar active={stingerSfxOn} volume={sfxVolPct} pulseSeed={2.7} compact={compact} />

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => emit('broadcast:update', { sfxEnabled: !sfxEnabled })}
              className={`${compact ? 'w-6 h-6 rounded' : 'w-8 h-8'} flex items-center justify-center border shrink-0 ${
                sfxEnabled
                  ? 'bg-[#25c471]/20 border-[#25c471]/60 text-[#4be392]'
                  : 'bg-rose-500/20 border-rose-500/50 text-rose-300'
              }`}
              title="Master Mute SFX"
            >
              {sfxEnabled ? (
                <Volume2 className={compact ? 'w-3 h-3' : 'w-4 h-4'} />
              ) : (
                <VolumeX className={compact ? 'w-3 h-3' : 'w-4 h-4'} />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={sfxVolPct}
              onChange={(e) =>
                emit('broadcast:update', { sfxVolume: Number(e.target.value) / 100 })
              }
              className="flex-1 min-w-0 accent-[#d4b675] cursor-pointer"
            />
          </div>

          <div className={`grid grid-cols-2 gap-1 ${compact ? 'pt-1' : 'pt-2'} border-t border-white/[0.07]`}>
            <button
              type="button"
              onClick={() =>
                emit('broadcast:update', {
                  sfxEnabled: true,
                  stingerSfxEnabled: broadcast.stingerSfxEnabled === false
                })
              }
              className={`inline-flex items-center justify-center gap-1 ${compact ? 'py-1 text-[9.5px] rounded' : 'py-1.5 text-[11px]'} font-bold border ${
                stingerSfxOn
                  ? 'bg-[#12a859]/20 border-[#25c471]/50 text-[#4be392]'
                  : 'bg-black/50 border-white/10 text-white/45'
              }`}
            >
              <Sparkles className="w-2.5 h-2.5" />
              Stinger: {stingerSfxOn ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={() =>
                emit('broadcast:update', {
                  sfxEnabled: true,
                  draftSfxEnabled: broadcast.draftSfxEnabled !== true
                })
              }
              className={`inline-flex items-center justify-center gap-1 ${compact ? 'py-1 text-[9.5px] rounded' : 'py-1.5 text-[11px]'} font-bold border ${
                draftSfxOn
                  ? 'bg-[#d4b675]/20 border-[#d4b675]/50 text-[#f0dca4]'
                  : 'bg-black/50 border-white/10 text-white/45'
              }`}
            >
              <Swords className="w-2.5 h-2.5" />
              Draft: {draftSfxOn ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* ================= CHANNEL 3: MIC KAMERA LIVE ================= */}
        <div className={`admin-bg-canvas border border-white/[0.08] rounded-lg flex flex-col justify-between ${compact ? 'p-1.5 gap-1.5' : 'p-3.5 gap-3'}`}>
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <Mic className={`${compact ? 'w-3 h-3' : 'w-4 h-4'} text-sky-400 shrink-0`} />
              <span className={`${compact ? 'text-[10.5px]' : 'text-xs'} font-bold text-white truncate`}>
                Mic ({connectedMicCount} Aktif)
              </span>
            </div>
            <button
              type="button"
              onClick={muteAllCams}
              className={`px-1.5 py-0.5 rounded bg-rose-500/15 hover:bg-rose-500/30 border border-rose-400/40 font-mono ${compact ? 'text-[8.5px]' : 'text-[9.5px]'} font-bold uppercase text-rose-300 shrink-0`}
            >
              Mute All
            </button>
          </div>

          <VuMeterBar
            active={connectedMicCount > 0}
            level={micLevel}
            compact={compact}
          />

          <div className={`grid ${compact ? 'grid-cols-3 gap-1 pt-0.5' : 'grid-cols-2 gap-1.5 pt-1 max-h-[96px] overflow-y-auto'}`}>
            {CAMERA_SLOTS.map((slot) => {
              const cfg = getCameraSlotConfig(broadcast, slot.id);
              const isOnline = Boolean(camStatus?.[slot.id]);
              const audioOn = cfg.mode === 'webrtc' && cfg.audioEnabled === true;
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => toggleCamAudio(slot.id)}
                  className={`flex items-center justify-between gap-1 ${compact ? 'px-1.5 py-0.5 text-[9px] rounded' : 'px-2 py-1 text-[10.5px]'} font-semibold border transition ${
                    audioOn && isOnline
                      ? 'bg-[#12a859]/20 border-[#25c471]/50 text-[#4be392]'
                      : audioOn
                        ? 'bg-amber-500/10 border-amber-400/25 text-amber-200/70'
                      : 'bg-black/45 border-white/[0.08] text-white/50 hover:text-white'
                  }`}
                  title={`${isOnline ? 'Kamera online' : 'Kamera belum tersambung'} · klik untuk ${audioOn ? 'Mute' : 'Unmute'} audio ${slot.shortLabel || slot.label}`}
                >
                  <span className="truncate flex items-center gap-1">
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        isOnline ? 'bg-[#25c471]' : 'bg-white/25'
                      }`}
                    />
                    {slot.shortLabel || slot.id}
                  </span>
                  {audioOn ? (
                    <Volume2 className="w-2.5 h-2.5 shrink-0" />
                  ) : (
                    <VolumeX className="w-2.5 h-2.5 shrink-0 opacity-60" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
