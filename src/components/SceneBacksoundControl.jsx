import React, { useRef, useState } from 'react';
import { Music, Upload, Volume2, VolumeX, Trash2, Youtube, Repeat } from 'lucide-react';
import { extractAudioYouTubeId } from './SceneBacksoundPlayer.jsx';

export default function SceneBacksoundControl({
  audioKey,
  padLabel,
  padKeyCode,
  sceneAudio = {},
  emit
}) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');

  const current = sceneAudio[audioKey] || {
    enabled: false,
    url: '',
    volume: 45,
    loop: true,
    label: ''
  };

  const ytId = extractAudioYouTubeId(current.url);
  const hasSource = Boolean(String(current.url || '').trim());

  const updateEntry = (patch) => {
    const nextEntry = { ...current, ...patch };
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
    emit('broadcast:update', { sceneAudio: nextMap });
    setErr('');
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
    <div className="bg-[#0f1311] border border-white/[0.09] px-5 py-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Music className="w-4 h-4 text-[#25c471]" />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-white">
                Backsound Stream Key
              </span>
              <span className="px-2 py-0.5 bg-white/[0.06] border border-white/10 font-mono text-[10px] font-bold uppercase text-[#d4b675]">
                {padKeyCode ? `${padKeyCode} · ` : ''}
                {padLabel || audioKey}
              </span>
              {hasSource && current.enabled && (
                <span className="px-2 py-0.5 bg-[#12a859]/20 border border-[#25c471]/40 font-mono text-[10px] font-bold uppercase text-[#4be392]">
                  {ytId ? 'YOUTUBE AKTIF' : 'FILE AUDIO AKTIF'}
                </span>
              )}
            </div>
            <p className="text-[11px] text-white/45">
              Otomatis diputar di OBS saat Stream Key ini tayang, dan otomatis berhenti saat pindah ke key lain (preview admin tetap senyap).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => updateEntry({ enabled: !current.enabled })}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] font-bold uppercase transition-colors ${
              current.enabled
                ? 'bg-[#25c471] text-[#070a08]'
                : 'bg-white/[0.06] text-white/65 hover:text-white'
            }`}
          >
            {current.enabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            {current.enabled ? 'ON' : 'OFF'}
          </button>

          {hasSource && (
            <button
              type="button"
              onClick={clearEntry}
              className="p-1.5 bg-white/[0.05] hover:bg-rose-500/20 text-white/55 hover:text-rose-300 border border-white/10"
              title="Hapus backsound key ini"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
        {/* Link YouTube / Direct URL Input */}
        <div className="lg:col-span-6 flex items-center gap-2">
          <div className="relative flex-1">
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
              placeholder="Tempel link YouTube (youtu.be/...) atau upload file MP3/WAV..."
              className="f-input w-full pl-8 pr-3 py-2 text-xs"
            />
            <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-white/40">
              {ytId ? <Youtube className="w-3.5 h-3.5 text-rose-400" /> : <Music className="w-3.5 h-3.5" />}
            </span>
          </div>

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
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 bg-white/[0.07] hover:bg-white/[0.14] border border-white/15 text-xs font-medium text-white disabled:opacity-40"
          >
            <Upload className="w-3.5 h-3.5 text-[#d4b675]" />
            {uploading ? 'Uploading...' : 'Upload Audio'}
          </button>
        </div>

        {/* Volume Slider & Loop Toggle */}
        <div className="lg:col-span-6 flex flex-wrap items-center justify-between gap-4 bg-[#080a09] border border-white/[0.08] px-3.5 py-2">
          <div className="flex items-center gap-2.5 flex-1 min-w-[160px]">
            <Volume2 className="w-3.5 h-3.5 text-[#4be392] shrink-0" />
            <span className="font-mono text-[10px] uppercase text-white/55 shrink-0">VOL</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Number(current.volume ?? 45)}
              onChange={(e) => updateEntry({ volume: Number(e.target.value) })}
              className="flex-1 accent-[#25c471] cursor-pointer"
            />
            <span className="font-mono text-[11px] font-bold text-white w-9 text-right tabular-nums">
              {Number(current.volume ?? 45)}%
            </span>
          </div>

          <button
            type="button"
            onClick={() => updateEntry({ loop: current.loop === false })}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 font-mono text-[10px] font-bold uppercase border ${
              current.loop !== false
                ? 'bg-[#12a859]/20 border-[#25c471]/40 text-[#4be392]'
                : 'bg-white/[0.04] border-white/10 text-white/50'
            }`}
          >
            <Repeat className="w-3 h-3" />
            Loop {current.loop !== false ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {current.label && hasSource && (
        <div className="font-mono text-[10px] text-white/45 truncate">
          Sumber aktif: <span className="text-white/75">{current.label}</span> ({current.url})
        </div>
      )}
      {err && <div className="font-mono text-[11px] text-rose-400">{err}</div>}
    </div>
  );
}
