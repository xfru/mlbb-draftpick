import React, { useState } from 'react';
import {
  Plus,
  Image as ImageIcon,
  Film,
  Type,
  Globe,
  Trash2,
  Edit3,
  Copy,
  Upload,
  X,
  Check
} from 'lucide-react';
import { adminFetch } from '../utils/adminAuth.js';
import { useConfirm } from './ConfirmDialog.jsx';

const TYPE_META = {
  image: { label: 'Gambar / Poster', icon: ImageIcon, accent: '#38bdf8' },
  video: { label: 'Video MP4/WebM', icon: Film, accent: '#f59e0b' },
  text: { label: 'Poster Teks KG2', icon: Type, accent: '#25c471' },
  iframe: { label: 'Embed URL / Iframe', icon: Globe, accent: '#a78bfa' }
};

const EMPTY_FORM = {
  id: '',
  keyCode: '',
  label: '',
  sub: '',
  type: 'image',
  mediaUrl: '',
  fit: 'cover',
  loop: true,
  muted: false,
  volume: 80,
  badge: 'KG2 STUDIO',
  title: '',
  subtitle: '',
  bulletsText: '',
  qrUrl: '',
  accent: '#25c471'
};

export default function CustomKeysPanel({
  customKeys = [],
  activeScene,
  activeCustomKeyId,
  queuedCustomKeyId,
  onSelectCustomKey,
  emit,
  onToast
}) {
  const confirm = useConfirm();
  const [editing, setEditing] = useState(null);
  const [uploading, setUploading] = useState(false);

  const openNew = () => {
    setEditing({
      ...EMPTY_FORM,
      keyCode: `C${customKeys.length + 1}`,
      label: `Custom Key ${customKeys.length + 1}`
    });
  };

  const openEdit = (item) => {
    setEditing({
      ...EMPTY_FORM,
      ...item,
      bulletsText: Array.isArray(item.bullets) ? item.bullets.join('\n') : ''
    });
  };

  const handleUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await adminFetch('/api/upload-media', { method: 'POST', body: fd });
      const json = await res.json();
      if (res.ok && json?.ok && json.url) {
        const isVideo = /\.(mp4|webm|mov)$/i.test(json.url);
        setEditing((prev) => ({
          ...prev,
          mediaUrl: json.url,
          type: isVideo ? 'video' : 'image'
        }));
        onToast?.('Media berhasil di-upload!');
      } else {
        onToast?.(json?.error || 'Gagal upload media');
      }
    } catch {
      onToast?.('Gagal upload media ke server');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = () => {
    if (!editing) return;
    const payload = {
      ...editing,
      bullets: String(editing.bulletsText || '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
    };
    delete payload.bulletsText;
    emit('customKeys:save', payload, (res) => {
      if (res?.ok) {
        onToast?.(`Custom Key "${res.item.label}" tersimpan!`);
        setEditing(null);
      }
    });
  };

  const handleDuplicate = (item) => {
    const copy = {
      ...item,
      id: '',
      keyCode: `C${customKeys.length + 1}`,
      label: `${item.label} Copy`
    };
    emit('customKeys:save', copy, (res) => {
      if (res?.ok) onToast?.(`Custom Key diduplikasi!`);
    });
  };

  const handleDelete = async (item) => {
    const ok = await confirm({
      title: `Hapus Custom Key "${item.label}"?`,
      message: 'Custom Stream Key ini akan dihapus permanen dari daftar.',
      confirmText: 'Ya, Hapus',
      variant: 'danger'
    });
    if (!ok) return;
    emit('customKeys:delete', { id: item.id }, () => {
      onToast?.(`Custom Key "${item.label}" dihapus.`);
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] text-white/60">
          Buat Stream Key sendiri (Gambar, Video MP4/WebM, Poster Teks KG2, atau Iframe). Klik key untuk masuk Preview (PVW) → TAKE.
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#25c471] hover:bg-[#34d982] text-[#060908] text-xs font-bold transition shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Tambah Custom Key</span>
        </button>
      </div>

      {editing && (
        <div className="admin-bg-canvas border border-[#d4b675]/45 rounded-xl p-3.5 space-y-3">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
            <span className="font-mono text-xs font-bold uppercase text-[#d4b675]">
              {editing.id ? `Edit Custom Key (${editing.keyCode})` : 'Buat Custom Stream Key Baru'}
            </span>
            <button type="button" onClick={() => setEditing(null)} className="text-white/50 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div>
              <label className="block text-[10px] text-white/50 mb-1">Kode Key</label>
              <input
                type="text"
                value={editing.keyCode}
                onChange={(e) => setEditing({ ...editing, keyCode: e.target.value })}
                placeholder="C1"
                className="f-input w-full px-2.5 py-1.5 text-xs font-mono uppercase"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-[10px] text-white/50 mb-1">Nama Key</label>
              <input
                type="text"
                value={editing.label}
                onChange={(e) => setEditing({ ...editing, label: e.target.value })}
                placeholder="Bumper Iklan / Info Jadwal"
                className="f-input w-full px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] text-white/50 mb-1">Tipe Konten</label>
              <select
                value={editing.type}
                onChange={(e) => setEditing({ ...editing, type: e.target.value })}
                className="f-input w-full px-2 py-1.5 text-xs"
              >
                {Object.entries(TYPE_META).map(([k, m]) => (
                  <option key={k} value={k} className="admin-bg-surface">
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {(editing.type === 'image' || editing.type === 'video') && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-xs font-semibold text-white cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#4be392]" />
                  <span>{uploading ? 'Mengupload...' : 'Upload Gambar / Video (Maks 60MB)'}</span>
                  <input
                    type="file"
                    accept="image/*,video/mp4,video/webm,video/quicktime"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      handleUpload(f);
                    }}
                  />
                </label>
                <input
                  type="text"
                  value={editing.mediaUrl}
                  onChange={(e) => setEditing({ ...editing, mediaUrl: e.target.value })}
                  placeholder="Atau tempel URL gambar / video (/uploads/...)"
                  className="f-input flex-1 min-w-[200px] px-2.5 py-1.5 text-xs"
                />
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-white/75">
                <label className="inline-flex items-center gap-1.5">
                  <span>Fit:</span>
                  <select
                    value={editing.fit}
                    onChange={(e) => setEditing({ ...editing, fit: e.target.value })}
                    className="f-input px-2 py-0.5 text-[11px]"
                  >
                    <option value="cover" className="admin-bg-surface">Full Cover</option>
                    <option value="contain" className="admin-bg-surface">Contain (Utuh)</option>
                  </select>
                </label>
                {editing.type === 'video' && (
                  <>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editing.loop !== false}
                        onChange={(e) => setEditing({ ...editing, loop: e.target.checked })}
                      />
                      Loop
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editing.muted)}
                        onChange={(e) => setEditing({ ...editing, muted: e.target.checked })}
                      />
                      Mute Video
                    </label>
                  </>
                )}
              </div>
            </div>
          )}

          {editing.type === 'iframe' && (
            <div>
              <label className="block text-[10px] text-white/50 mb-1">URL Embed / Iframe</label>
              <input
                type="text"
                value={editing.mediaUrl}
                onChange={(e) => setEditing({ ...editing, mediaUrl: e.target.value })}
                placeholder="https://..."
                className="f-input w-full px-2.5 py-1.5 text-xs"
              />
            </div>
          )}

          {editing.type === 'text' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-[10px] text-white/50 mb-1">Badge Atas</label>
                <input
                  type="text"
                  value={editing.badge}
                  onChange={(e) => setEditing({ ...editing, badge: e.target.value })}
                  className="f-input w-full px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] text-white/50 mb-1">Judul Utama</label>
                <input
                  type="text"
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="f-input w-full px-2.5 py-1.5 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] text-white/50 mb-1">Subjudul / Deskripsi</label>
                <input
                  type="text"
                  value={editing.subtitle}
                  onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                  className="f-input w-full px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] text-white/50 mb-1">Daftar Poin (1 baris = 1 poin)</label>
                <textarea
                  rows={3}
                  value={editing.bulletsText}
                  onChange={(e) => setEditing({ ...editing, bulletsText: e.target.value })}
                  placeholder="Poin 1&#10;Poin 2"
                  className="f-input w-full px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] text-white/50 mb-1">URL QR Code (Opsional)</label>
                <input
                  type="text"
                  value={editing.qrUrl}
                  onChange={(e) => setEditing({ ...editing, qrUrl: e.target.value })}
                  placeholder="https://kg2esports.id"
                  className="f-input w-full px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-white/70 hover:text-white"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#25c471] hover:bg-[#34d982] text-[#060908] text-xs font-bold"
            >
              <Check className="w-3.5 h-3.5" />
              Simpan Custom Key
            </button>
          </div>
        </div>
      )}

      {customKeys.length === 0 ? (
        <div className="admin-bg-canvas border border-dashed border-white/15 rounded-xl py-8 text-center text-xs text-white/45">
          Belum ada Custom Stream Key. Klik <b>+ Tambah Custom Key</b> untuk membuat poster iklan, video bumper, atau info custom!
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {customKeys.map((item) => {
            const meta = TYPE_META[item.type] || TYPE_META.text;
            const Icon = meta.icon;
            const isLive = activeScene === 'custom-key' && activeCustomKeyId === item.id;
            const isQueued = queuedCustomKeyId === item.id;
            return (
              <div
                key={item.id}
                className={`rounded-xl border p-2.5 flex flex-col justify-between gap-2 transition ${
                  isLive
                    ? 'bg-[#122a1e] border-[#25c471] ring-1 ring-[#25c471]/40'
                    : isQueued
                      ? 'bg-[#261f10] border-[#d4b675] ring-1 ring-[#d4b675]/40'
                      : 'admin-bg-canvas border-white/[0.09] hover:border-white/25'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectCustomKey(item)}
                  className="text-left space-y-1.5 w-full"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="w-6 h-6 rounded-md flex items-center justify-center border border-white/10"
                      style={{ color: meta.accent, backgroundColor: `${meta.accent}18` }}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <span
                      className={`font-mono text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase ${
                        isLive
                          ? 'bg-[#25c471] text-[#060908]'
                          : isQueued
                            ? 'bg-[#d4b675] text-[#060908]'
                            : 'bg-white/[0.06] text-white/55'
                      }`}
                    >
                      {isLive ? 'LIVE' : isQueued ? 'PVW' : item.keyCode}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-white truncate">{item.label}</div>
                  <div className="text-[10px] text-white/45 truncate">{meta.label}</div>
                </button>

                <div className="flex items-center justify-end gap-1 pt-1 border-t border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="p-1 rounded hover:bg-white/10 text-white/55 hover:text-white"
                    title="Edit"
                  >
                    <Edit3 className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(item)}
                    className="p-1 rounded hover:bg-white/10 text-white/55 hover:text-white"
                    title="Duplikat"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="p-1 rounded hover:bg-rose-500/20 text-white/55 hover:text-rose-300"
                    title="Hapus"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
