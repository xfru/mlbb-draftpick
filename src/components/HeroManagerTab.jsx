import React, { useState } from 'react';
import { Plus, RefreshCw, Trash2, Upload, Search, Check } from 'lucide-react';
import { useConfirm } from './ConfirmDialog.jsx';
import { adminFetch } from '../utils/adminAuth.js';

const ROLES = ['Tank', 'Fighter', 'Assassin', 'Mage', 'Marksman', 'Support'];

export default function HeroManagerTab({ heroes }) {
 const confirm = useConfirm();
 const [name, setName] = useState('');
 const [selectedRoles, setSelectedRoles] = useState(['Fighter']);
 const [iconFile, setIconFile] = useState(null);
 const [portraitFile, setPortraitFile] = useState(null);
 const [submitting, setSubmitting] = useState(false);
 const [syncing, setSyncing] = useState(false);
 const [search, setSearch] = useState('');
 const [statusMsg, setStatusMsg] = useState('');

 const toggleRole = (role) => {
 setSelectedRoles((prev) =>
 prev.includes(role)
 ? prev.length > 1
 ? prev.filter((r) => r !== role)
 : prev
 : [...prev, role]
 );
 };

 const handleAddHero = async (e) => {
 e.preventDefault();
 if (!name.trim()) return;
 if (!iconFile && !portraitFile) {
 setStatusMsg('Pilih minimal 1 file gambar (Icon atau Portrait)');
 return;
 }
 const ok = await confirm({
 title: `Simpan Hero Baru "${name.trim()}"?`,
 message: 'Hero ini akan disimpan ke database lokal dan langsung tersedia di Draft Pick.',
 confirmText: 'Ya, Simpan Hero',
 variant: 'save'
 });
 if (!ok) return;
 setSubmitting(true);
 setStatusMsg('');
 try {
 const fd = new FormData();
 fd.append('name', name.trim());
 fd.append('roles', JSON.stringify(selectedRoles));
 if (iconFile) fd.append('icon', iconFile);
 if (portraitFile) fd.append('portrait', portraitFile);

 const res = await adminFetch('/api/heroes/custom', {
 method: 'POST',
 body: fd
 });
 const data = await res.json();
 if (!res.ok) throw new Error(data.error || 'Gagal menambah hero');
 setName('');
 setIconFile(null);
 setPortraitFile(null);
 setStatusMsg(`Hero "${data.name}" berhasil ditambahkan ke penyimpanan lokal!`);
 } catch (err) {
 setStatusMsg(err.message);
 } finally {
 setSubmitting(false);
 }
 };

 const handleSyncOfficial = async () => {
 const ok = await confirm({
 title: 'Sinkronisasi Update Hero Resmi MLBB?',
 message: 'Server akan mengunduh pembaruan daftar & gambar hero resmi terbaru dari database MLBB ke folder lokal.',
 confirmText: 'Ya, Mulai Sync',
 variant: 'save'
 });
 if (!ok) return;
 setSyncing(true);
 setStatusMsg('Mengunduh update hero terbaru dari server resmi MLBB...');
 try {
 const res = await adminFetch('/api/heroes/sync', { method: 'POST' });
 const data = await res.json();
 if (!res.ok) throw new Error(data.error || 'Sync gagal');
 setStatusMsg(`Sinkronisasi selesai! Total ${data.total} hero tersimpan lokal.`);
 } catch (err) {
 setStatusMsg(`Gagal sync (cek internet): ${err.message}`);
 } finally {
 setSyncing(false);
 }
 };

 const handleDeleteHero = async (hero) => {
 const ok = await confirm({
 title: `Hapus Hero Custom "${hero.name}"?`,
 message: 'Hero custom ini akan dihapus dari katalog Draft Pick.',
 confirmText: 'Ya, Hapus Hero',
 variant: 'danger'
 });
 if (!ok) return;
 await adminFetch(`/api/heroes/${hero.id}`, { method: 'DELETE' });
 setStatusMsg(`Hero "${hero.name}" dihapus.`);
 };

 const filtered = heroes.filter((h) =>
 h.name.toLowerCase().includes(search.toLowerCase())
 );

 return (
 <div className="max-w-6xl mx-auto space-y-6 pb-10">
 {statusMsg && (
 <div className="bg-blue-500/15 border border-blue-500/40 text-blue-200 text-xs font-medium px-4 py-3 rounded-[12px] flex items-center justify-between">
 <span>{statusMsg}</span>
 <button
 type="button"
 onClick={() => setStatusMsg('')}
 className="text-blue-300 hover:text-white text-xs font-bold"
 >
 Tutup
 </button>
 </div>
 )}

 <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
 {/* Form Tambah Hero Baru */}
 <form
 onSubmit={handleAddHero}
 className="lg:col-span-5 admin-bg-surface border border-white/[0.09] rounded-[18px] p-5 space-y-4 h-fit"
 >
 <div className="flex items-center justify-between border-b border-white/[0.09] pb-3">
 <h3 className="font-bold text-white text-sm uppercase tracking-wider flex items-center gap-2">
 <Plus className="w-4 h-4 text-blue-400" />
 Tambah / Upload Hero Baru
 </h3>
 </div>

 <div>
 <label className="block text-[11px] font-medium text-white/45 mb-1">
 Nama Hero Baru
 </label>
 <input
 type="text"
 required
 value={name}
 onChange={(e) => setName(e.target.value)}
 placeholder="Masukkan nama hero..."
 className="w-full admin-bg-canvas border border-white/[0.09] rounded-[12px] px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
 />
 </div>

 <div>
 <label className="block text-[11px] font-medium text-white/45 mb-1.5">
 Role Hero
 </label>
 <div className="flex flex-wrap gap-1.5">
 {ROLES.map((r) => {
 const active = selectedRoles.includes(r);
 return (
 <button
 key={r}
 type="button"
 onClick={() => toggleRole(r)}
 className={`px-2.5 py-1 rounded-[12px] text-xs font-medium border transition ${
 active
 ? 'bg-blue-600/25 border-blue-500 text-blue-300'
 : 'admin-bg-canvas border-white/[0.09] text-white/45 hover:text-white'
 }`}
 >
 {r}
 </button>
 );
 })}
 </div>
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 <label className="cursor-pointer admin-bg-canvas border border-dashed border-white/[0.09] hover:border-blue-500 rounded-[12px] p-3 flex flex-col items-center justify-center text-center gap-1.5">
 <Upload className="w-4 h-4 text-white/45" />
 <span className="text-xs font-semibold text-[#f3f3f1]">
 Icon Kotak (1:1)
 </span>
 <span className="text-[10px] text-white/45 truncate max-w-full">
 {iconFile ? iconFile.name : 'Untuk list & slot Ban'}
 </span>
 <input
 type="file"
 accept="image/*"
 className="hidden"
 onChange={(e) => setIconFile(e.target.files?.[0] || null)}
 />
 </label>

 <label className="cursor-pointer admin-bg-canvas border border-dashed border-white/[0.09] hover:border-blue-500 rounded-[12px] p-3 flex flex-col items-center justify-center text-center gap-1.5">
 <Upload className="w-4 h-4 text-white/45" />
 <span className="text-xs font-semibold text-[#f3f3f1]">
 Portrait Vertikal
 </span>
 <span className="text-[10px] text-white/45 truncate max-w-full">
 {portraitFile ? portraitFile.name : 'Untuk kartu Pick OBS'}
 </span>
 <input
 type="file"
 accept="image/*"
 className="hidden"
 onChange={(e) => setPortraitFile(e.target.files?.[0] || null)}
 />
 </label>
 </div>

 <button
 type="submit"
 disabled={submitting}
 className="w-full py-2.5 rounded-[12px] bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider transition flex items-center justify-center gap-2"
 >
 <Check className="w-4 h-4" />
 {submitting ? 'Menyimpan...' : 'Simpan Hero Baru'}
 </button>

 <div className="pt-3 border-t border-white/[0.09] space-y-2">
 <p className="text-[11px] text-white/45">
 Atau unduh otomatis hero baru langsung dari database resmi Mobile Legends (butuh koneksi internet saat klik tombol ini saja):
 </p>
 <button
 type="button"
 disabled={syncing}
 onClick={handleSyncOfficial}
 className="w-full py-2 rounded-[12px] bg-white/[0.06] hover:bg-white/[0.12] disabled:opacity-50 text-[#f3f3f1] text-xs font-semibold transition flex items-center justify-center gap-2"
 >
 <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
 {syncing ? 'Sedang Mengunduh...' : 'Sync Update Hero Resmi MLBB'}
 </button>
 </div>
 </form>

 {/* Daftar Hero Lokal */}
 <div className="lg:col-span-7 admin-bg-surface border border-white/[0.09] rounded-[18px] p-5 flex flex-col gap-4">
 <div className="flex flex-wrap items-center justify-between gap-3">
 <div>
 <h3 className="font-bold text-white text-sm uppercase tracking-wider">
 Database Hero Lokal ({heroes.length} Hero Tersimpan)
 </h3>
 <p className="text-[11px] text-white/45">
 Semua gambar di bawah sudah tersimpan offline di dalam folder proyek.
 </p>
 </div>
 <div className="relative w-52">
 <Search className="w-3.5 h-3.5 text-white/45 absolute left-3 top-1/2 -translate-y-1/2" />
 <input
 type="text"
 value={search}
 onChange={(e) => setSearch(e.target.value)}
 placeholder="Cari hero..."
 className="w-full admin-bg-canvas border border-white/[0.09] rounded-[12px] pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
 />
 </div>
 </div>

 <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2.5 max-h-[540px] overflow-y-auto pr-1">
 {filtered.map((hero) => (
 <div
 key={hero.id}
 className="group relative admin-bg-canvas border border-white/[0.09] rounded-[12px] p-2 flex flex-col items-center gap-1.5"
 >
 <img
 src={hero.icon}
 alt={hero.name}
 loading="lazy"
 className="w-12 h-12 rounded-[12px] object-cover"
 />
 <span className="text-[11px] font-semibold text-[#f3f3f1] truncate max-w-full">
 {hero.name}
 </span>
 <span className="text-[9px] text-white/45 truncate max-w-full">
 {hero.roles.join(' / ')}
 </span>
 {hero.isCustom && (
 <button
 type="button"
 onClick={() => handleDeleteHero(hero)}
 className="absolute top-1.5 right-1.5 p-1 rounded bg-rose-600 text-white opacity-0 group-hover:opacity-100 transition"
 title="Hapus Hero Custom"
 >
 <Trash2 className="w-3 h-3" />
 </button>
 )}
 </div>
 ))}
 </div>
 </div>
 </div>
 </div>
 );
}

