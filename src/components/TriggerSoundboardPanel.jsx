import React, { useState } from 'react';
import { Flame, Volume2, Upload, Trash2, QrCode, Newspaper, UserCheck } from 'lucide-react';
import { BUILTIN_SOUNDBOARD, playSoundboardSfx } from '../utils/soundboardSfx.js';
import { adminFetch } from '../utils/adminAuth.js';

const HYPE_PRESETS = [
  { type: 'first-blood', label: 'FIRST BLOOD!', accent: '#f43f5e' },
  { type: 'double-kill', label: 'DOUBLE KILL!', accent: '#38bdf8' },
  { type: 'maniac', label: 'MANIAC!', accent: '#c084fc' },
  { type: 'savage', label: 'SAVAGE!', accent: '#facc15' },
  { type: 'lord', label: 'LORD SECURED!', accent: '#25c471' },
  { type: 'wiped', label: 'WIPED OUT!', accent: '#fb7185' }
];

export default function TriggerSoundboardPanel({
  state,
  soundboard = [],
  emit,
  onToast
}) {
  const broadcast = state?.broadcast || {};
  const qt = broadcast.quickTriggers || {};
  const lt = qt.lowerThird || {};
  const ticker = qt.ticker || {};
  const qr = qt.qrCard || {};
  const sbVol = Math.round((broadcast.soundboardVolume ?? 0.85) * 100);

  const [hypeSub, setHypeSub] = useState('');
  const [testLocal, setTestLocal] = useState(false);
  const [uploadingSfx, setUploadingSfx] = useState(false);

  const updateQt = (key, patch) => {
    emit('broadcast:update', {
      quickTriggers: {
        [key]: patch
      }
    });
  };

  const triggerHype = (preset) => {
    updateQt('hypeBanner', {
      id: `hype-${Date.now()}`,
      type: preset.type,
      label: preset.label,
      sub: hypeSub.trim(),
      shownAt: Date.now(),
      durationMs: 4500
    });
    if (preset.type === 'savage' || preset.type === 'lord') {
      emit('sfx:trigger', { sfxId: 'hype-drop' });
    } else {
      emit('sfx:trigger', { sfxId: 'alert-ding' });
    }
    onToast?.(`Hype Banner "${preset.label}" tayang 4.5 dtk!`);
  };

  const fireSfx = ({ sfxId = '', customUrl = '' }) => {
    const vol = sbVol / 100;
    emit('sfx:trigger', { sfxId, customUrl, volume: vol });
    if (testLocal) {
      playSoundboardSfx({ sfxId, customUrl, volume: vol });
    }
  };

  const handleUploadSfx = async (file) => {
    if (!file) return;
    setUploadingSfx(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await adminFetch('/api/upload-media', { method: 'POST', body: fd });
      const json = await res.json();
      if (res.ok && json?.ok && json.url) {
        const cleanLabel = file.name.replace(/\.[^.]+$/, '').slice(0, 24);
        emit('soundboard:save', { label: cleanLabel, url: json.url }, () => {
          onToast?.(`SFX "${cleanLabel}" ditambahkan ke Soundboard!`);
        });
      } else {
        onToast?.(json?.error || 'Gagal upload file SFX');
      }
    } catch {
      onToast?.('Gagal upload file SFX');
    } finally {
      setUploadingSfx(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* 1. MLBB HYPE BANNER 1-KLIK */}
      <div className="admin-bg-canvas border border-white/[0.09] rounded-xl p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
            <Flame className="w-3.5 h-3.5 text-rose-400" />
            MLBB Hype Event Banner (Tampil 4.5 Detik di Atas Scene Aktif)
          </span>
          <input
            type="text"
            value={hypeSub}
            onChange={(e) => setHypeSub(e.target.value)}
            placeholder="Subjudul opsional (misal: BY SANZ · LING)"
            className="f-input px-2.5 py-1 text-[11px] w-60"
          />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
          {HYPE_PRESETS.map((p) => (
            <button
              key={p.type}
              type="button"
              onClick={() => triggerHype(p)}
              className="py-2 px-2 rounded-lg border font-mono text-[10.5px] font-black uppercase tracking-wider transition active:scale-95 hover:brightness-125"
              style={{
                borderColor: `${p.accent}66`,
                backgroundColor: `${p.accent}1a`,
                color: p.accent
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* 2. LOWER-THIRD, TICKER & QR MINI CARD */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
        {/* Lower-Third */}
        <div className="admin-bg-canvas border border-white/[0.09] rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
              <UserCheck className="w-3.5 h-3.5 text-[#4be392]" />
              Lower-Third Info
            </span>
            <button
              type="button"
              onClick={() => updateQt('lowerThird', { visible: !lt.visible })}
              className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold border ${
                lt.visible
                  ? 'bg-[#25c471] border-[#25c471] text-[#060908]'
                  : 'bg-white/[0.05] border-white/15 text-white/60'
              }`}
            >
              {lt.visible ? 'ON AIR' : 'OFF'}
            </button>
          </div>
          <input
            type="text"
            value={lt.title || ''}
            onChange={(e) => updateQt('lowerThird', { title: e.target.value })}
            placeholder="Judul Lower-Third"
            className="f-input w-full px-2.5 py-1 text-xs"
          />
          <div className="flex gap-1.5">
            <input
              type="text"
              value={lt.subtitle || ''}
              onChange={(e) => updateQt('lowerThird', { subtitle: e.target.value })}
              placeholder="Subjudul / Role"
              className="f-input flex-1 px-2.5 py-1 text-xs"
            />
            <select
              value={lt.position || 'left'}
              onChange={(e) => updateQt('lowerThird', { position: e.target.value })}
              className="f-input px-2 py-1 text-[11px]"
            >
              <option value="left" className="admin-bg-surface">Kiri</option>
              <option value="center" className="admin-bg-surface">Tengah</option>
            </select>
          </div>
        </div>

        {/* Breaking News Ticker */}
        <div className="admin-bg-canvas border border-white/[0.09] rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
              <Newspaper className="w-3.5 h-3.5 text-[#d4b675]" />
              Breaking News Ticker
            </span>
            <button
              type="button"
              onClick={() => updateQt('ticker', { visible: !ticker.visible })}
              className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold border ${
                ticker.visible
                  ? 'bg-[#25c471] border-[#25c471] text-[#060908]'
                  : 'bg-white/[0.05] border-white/15 text-white/60'
              }`}
            >
              {ticker.visible ? 'ON AIR' : 'OFF'}
            </button>
          </div>
          <input
            type="text"
            value={ticker.label || ''}
            onChange={(e) => updateQt('ticker', { label: e.target.value })}
            placeholder="Label Badge (BREAKING NEWS)"
            className="f-input w-full px-2.5 py-1 text-xs"
          />
          <input
            type="text"
            value={ticker.text || ''}
            onChange={(e) => updateQt('ticker', { text: e.target.value })}
            placeholder="Teks informasi bawah layar..."
            className="f-input w-full px-2.5 py-1 text-xs"
          />
        </div>

        {/* Mini QR Card */}
        <div className="admin-bg-canvas border border-white/[0.09] rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
              <QrCode className="w-3.5 h-3.5 text-sky-400" />
              Mini QR Vote / Giveaway
            </span>
            <button
              type="button"
              onClick={() => updateQt('qrCard', { visible: !qr.visible })}
              className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold border ${
                qr.visible
                  ? 'bg-[#25c471] border-[#25c471] text-[#060908]'
                  : 'bg-white/[0.05] border-white/15 text-white/60'
              }`}
            >
              {qr.visible ? 'ON AIR' : 'OFF'}
            </button>
          </div>
          <input
            type="text"
            value={qr.title || ''}
            onChange={(e) => updateQt('qrCard', { title: e.target.value })}
            placeholder="Judul QR (VOTE MVP)"
            className="f-input w-full px-2.5 py-1 text-xs"
          />
          <div className="flex gap-1.5">
            <input
              type="text"
              value={qr.url || ''}
              onChange={(e) => updateQt('qrCard', { url: e.target.value })}
              placeholder="https://..."
              className="f-input flex-1 px-2.5 py-1 text-xs"
            />
            <select
              value={qr.position || 'top-right'}
              onChange={(e) => updateQt('qrCard', { position: e.target.value })}
              className="f-input px-2 py-1 text-[11px]"
            >
              <option value="top-right" className="admin-bg-surface">Atas</option>
              <option value="bottom-right" className="admin-bg-surface">Bawah</option>
            </select>
          </div>
        </div>
      </div>

      {/* 3. SOUNDBOARD SFX PRO */}
      <div className="admin-bg-canvas border border-white/[0.09] rounded-xl p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
            <Volume2 className="w-3.5 h-3.5 text-[#d4b675]" />
            Soundboard SFX Live (Diputar di /overlay OBS)
          </span>
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <label className="inline-flex items-center gap-1.5 text-white/70">
              <span>Vol: {sbVol}%</span>
              <input
                type="range"
                min={0}
                max={100}
                value={sbVol}
                onChange={(e) =>
                  emit('broadcast:update', { soundboardVolume: Number(e.target.value) / 100 })
                }
                className="w-20 accent-[#d4b675]"
              />
            </label>
            <label className="inline-flex items-center gap-1 text-white/70 cursor-pointer">
              <input
                type="checkbox"
                checked={testLocal}
                onChange={(e) => setTestLocal(e.target.checked)}
              />
              Tes di PC ini
            </label>
            <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-[11px] font-semibold text-white cursor-pointer">
              <Upload className="w-3 h-3 text-[#4be392]" />
              <span>{uploadingSfx ? 'Upload...' : '+ Upload MP3'}</span>
              <input
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  handleUploadSfx(f);
                }}
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {BUILTIN_SOUNDBOARD.map((sfx) => (
            <button
              key={sfx.id}
              type="button"
              onClick={() => fireSfx({ sfxId: sfx.id })}
              className="p-2.5 rounded-lg border text-left transition active:scale-95 hover:brightness-125"
              style={{
                borderColor: `${sfx.accent}55`,
                backgroundColor: `${sfx.accent}15`
              }}
            >
              <div className="text-xs font-bold text-white truncate">{sfx.label}</div>
              <div className="text-[9.5px] text-white/55 truncate mt-0.5">{sfx.sub}</div>
            </button>
          ))}

          {soundboard.map((item) => (
            <div
              key={item.id}
              className="relative rounded-lg border border-[#d4b675]/40 bg-[#d4b675]/10 p-2.5 flex items-center justify-between gap-1"
            >
              <button
                type="button"
                onClick={() => fireSfx({ customUrl: item.url })}
                className="text-left min-w-0 flex-1"
              >
                <div className="text-xs font-bold text-white truncate">{item.label}</div>
                <div className="text-[9.5px] text-[#d4b675] truncate">Custom MP3</div>
              </button>
              <button
                type="button"
                onClick={() => emit('soundboard:delete', { id: item.id })}
                className="p-1 text-white/45 hover:text-rose-300 shrink-0"
                title="Hapus SFX"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
