import React from 'react';
import {
 Palette,
 Upload,
 RotateCcw,
 Eye,
 Sparkles,
 LayoutTemplate,
 Check
} from 'lucide-react';
import OverlayCanvas from './OverlayCanvas.jsx';
import { OVERLAY_TEMPLATES, COLOR_PRESETS, MLBB_THEME_PACKS } from '../constants/templates.js';
import { useConfirm } from './ConfirmDialog.jsx';
import { adminFetch } from '../utils/adminAuth.js';

export default function CustomThemeTab({ state, heroMap, clockOffset, emit }) {
 const confirm = useConfirm();
 const { theme, match } = state;
 const activeTemplate = theme.template || 'kg2-grid';
 const activePackId = theme.packId || 'kg2-mythic-emerald';

 const updateTheme = (patch) => {
 emit('theme:update', patch);
 };

 const applyFullPack = async (pack) => {
 const ok = await confirm({
 title: `Terapkan Paket Tema "${pack.name}"?`,
 message: 'Seluruh 20 Key Stream Deck & Overlay OBS akan diubah serentak mengikuti paket tema ini.',
 confirmText: 'Ya, Terapkan Paket',
 variant: 'save'
 });
 if (!ok) return;
 emit('theme:update', {
 packId: pack.id,
 template: pack.template,
 bgColor: pack.bgColor,
 bgOpacity: pack.bgOpacity,
 accentColor: pack.accentColor,
 secondaryColor: pack.secondaryColor,
 blueColor: pack.blueColor,
 redColor: pack.redColor
 });
 emit('broadcast:update', {
 ingame: { headerStyle: pack.headerStyle, mode: 'custom' }
 });
 };

 const handleBrandUpload = async (fieldKey, e) => {
 const file = e.target.files?.[0];
 if (!file) return;
 const fd = new FormData();
 fd.append('file', file);
 const res = await adminFetch('/api/upload', { method: 'POST', body: fd });
 const data = await res.json();
 if (res.ok && data.url) {
 emit('match:update', {
 match: { ...match, [fieldKey]: data.url }
 });
 }
 };

 const renderColorInput = (label, key, desc) => (
 <div className="admin-bg-canvas border border-white/[0.09] rounded-[12px] p-3.5 flex items-center justify-between gap-3">
 <div>
 <div className="text-xs font-semibold text-white">{label}</div>
 <div className="text-[11px] text-white/45">{desc}</div>
 </div>
 <div className="flex items-center gap-2">
 <span className="text-xs font-mono text-white/45 uppercase">
 {theme[key]}
 </span>
 <input
 type="color"
 value={theme[key]}
 onChange={(e) => updateTheme({ [key]: e.target.value })}
 className="w-9 h-9 rounded-[12px] cursor-pointer bg-transparent border-0"
 />
 </div>
 </div>
 );

 const renderToggle = (label, desc, key, defaultTrue = false) => {
 const active = defaultTrue ? theme[key] !== false : Boolean(theme[key]);
 return (
 <button
 type="button"
 onClick={() => updateTheme({ [key]: !active })}
 className="w-full admin-bg-canvas border border-white/[0.09] hover:border-white/[0.09] rounded-[12px] p-3.5 flex items-center justify-between gap-4 text-left transition"
 >
 <div>
 <div className="text-xs font-semibold text-white">{label}</div>
 <div className="text-[11px] text-white/45">{desc}</div>
 </div>
 <div
 className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
 active ? 'bg-white' : 'bg-white/[0.06]'
 }`}
 >
 <div
 className={`w-5 h-5 rounded-full bg-white transition-transform ${
 active ? 'translate-x-5' : 'translate-x-0'
 }`}
 />
 </div>
 </button>
 );
 };

 return (
 <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 pb-10">
 {/* Left Controls */}
 <div className="lg:col-span-6 space-y-5">
 {/* 1-Packet Unified MLBB Theme Pack Picker (Applies to ALL 15 Stream Deck Keys!) */}
 <div className="admin-bg-surface border border-[#d4b675]/35 rounded-[18px] p-5 space-y-3.5">
 <div className="flex items-center justify-between">
 <div className="flex items-center gap-2">
 <Sparkles className="w-4 h-4 text-[#d4b675]" />
 <h3 className="font-bold text-white text-sm uppercase tracking-wider">
 Paket Tema MLBB (1 Paket Semua Key)
 </h3>
 </div>
 <span className="text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-[#12a859]/20 border border-[#25c471]/40 text-[#4be392]">
 15 Keys Sync
 </span>
 </div>
 <p className="text-xs text-white/55">
 Pilih 1 paket tema Mobile Legends — otomatis mengubah seluruh 15 Key (Opening, VS, Draft, Header In-Game, Kamera, Jeda Skor, Klasemen, Bracket, &amp; Stinger).
 </p>

 <div className="space-y-2.5">
 {MLBB_THEME_PACKS.map((pack) => {
 const isSel = activePackId === pack.id;
 return (
 <button
 key={pack.id}
 type="button"
 onClick={() => applyFullPack(pack)}
 className={`w-full text-left p-3.5 rounded-[14px] border transition-all flex items-start justify-between gap-3 ${
 isSel
 ? 'bg-[#13221a] border-[#25c471] text-white'
 : 'admin-bg-canvas hover:bg-white/[0.04] border-white/[0.09] text-white/80'
 }`}
 >
 <div className="space-y-1 min-w-0">
 <div className="flex items-center gap-2 flex-wrap">
 <span className="text-xs font-bold text-white">{pack.name}</span>
 <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.07] text-[#d4b675]">
 {pack.badge}
 </span>
 </div>
 <p className="text-[11px] text-white/50 leading-relaxed">
 {pack.description}
 </p>
 </div>

 <div className="flex items-center gap-1 shrink-0 pt-1">
 {[pack.bgMid, pack.accentColor, pack.secondaryColor, pack.blueColor, pack.redColor].map(
 (hex, i) => (
 <span
 key={i}
 className="w-3.5 h-3.5 rounded-full border border-white/20"
 style={{ backgroundColor: hex }}
 />
 )
 )}
 </div>
 </button>
 );
 })}
 </div>
 </div>

 {/* 5 Template Layout Picker */}
 <div className="admin-bg-surface border border-white/[0.09] rounded-[18px] p-5 space-y-3.5">
 <div className="flex items-center justify-between">
 <div className="flex items-center gap-2">
 <LayoutTemplate className="w-4 h-4 text-[#f3f3f1]" />
 <h3 className="font-bold text-white text-sm uppercase tracking-wider">
 Pilih Template Overlay OBS ({OVERLAY_TEMPLATES.length} Desain)
 </h3>
 </div>
 <button
 type="button"
 onClick={async () => {
 const ok = await confirm({
 title: 'Reset Tema OBS ke Default KG2?',
 message: 'Seluruh kustomisasi warna, template, dan opsi tampilan overlay akan dikembalikan ke pengaturan awal KG2.',
 confirmText: 'Ya, Reset Tema',
 variant: 'reset'
 });
 if (ok) emit('theme:reset');
 }}
 className="inline-flex items-center gap-1.5 text-xs text-white/45 hover:text-white bg-white/[0.06] px-2.5 py-1.5 rounded-[12px] transition"
 >
 <RotateCcw className="w-3.5 h-3.5" />
 Reset Default KG2
 </button>
 </div>

 <div className="space-y-2.5">
 {OVERLAY_TEMPLATES.map((tpl) => {
 const isSelected = activeTemplate === tpl.id;
 return (
 <button
 key={tpl.id}
 type="button"
 onClick={() => updateTheme({ template: tpl.id })}
 className={`w-full rounded-[12px] p-3.5 text-left border transition flex items-start justify-between gap-3 ${
 isSelected
 ? 'bg-white/12 border-[#d4b675]/50 shadow-amber-500/10'
 : 'admin-bg-canvas hover:admin-bg-surface border-white/[0.09] hover:border-white/[0.09]'
 }`}
 >
 <div className="space-y-1 min-w-0">
 <div className="flex flex-wrap items-center gap-2">
 <span className="text-xs font-bold text-white">
 {tpl.name}
 </span>
 <span
 className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
 isSelected
 ? 'bg-white text-slate-950'
 : 'bg-white/[0.06] text-white/70'
 }`}
 >
 {tpl.badge}
 </span>
 </div>
 <p className="text-[11px] text-white/45 leading-relaxed">
 {tpl.description}
 </p>
 </div>

 <div
 className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 border ${
 isSelected
 ? 'bg-white border-[#d4b675]/50 text-slate-950'
 : 'border-white/[0.09] text-transparent'
 }`}
 >
 <Check className="w-3 h-3 stroke-[3]" />
 </div>
 </button>
 );
 })}
 </div>
 </div>

 {/* Preset Tone Warna KG2 */}
 <div className="admin-bg-surface border border-white/[0.09] rounded-[18px] p-5 space-y-3">
 <div className="flex items-center gap-2">
 <Sparkles className="w-4 h-4 text-[#f3f3f1]" />
 <h3 className="font-bold text-white text-sm uppercase tracking-wider">
 Preset Tone Warna
 </h3>
 </div>
 <div className="grid grid-cols-1 gap-2">
 {COLOR_PRESETS.map((p) => (
 <button
 key={p.name}
 type="button"
 onClick={() => updateTheme(p)}
 className="admin-bg-canvas hover:admin-bg-surface border border-white/[0.09] rounded-[12px] p-3 flex items-center justify-between gap-2 text-left transition"
 >
 <span className="text-xs font-medium text-[#f3f3f1] truncate">
 {p.name}
 </span>
 <div className="flex items-center gap-1.5 shrink-0">
 <span
 className="w-4 h-4 rounded-full border border-white/25"
 style={{ backgroundColor: p.bgColor }}
 title="Background"
 />
 <span
 className="w-4 h-4 rounded-full"
 style={{ backgroundColor: p.accentColor }}
 title="Accent Gold"
 />
 <span
 className="w-4 h-4 rounded-full"
 style={{ backgroundColor: p.blueColor }}
 title="Tim Kiri"
 />
 <span
 className="w-4 h-4 rounded-full"
 style={{ backgroundColor: p.redColor }}
 title="Tim Kanan"
 />
 </div>
 </button>
 ))}
 </div>
 </div>

 {/* Custom Colors & Opacity */}
 <div className="admin-bg-surface border border-white/[0.09] rounded-[18px] p-5 space-y-3">
 <div className="flex items-center gap-2 mb-1">
 <Palette className="w-4 h-4 text-[#f3f3f1]" />
 <h3 className="font-bold text-white text-sm uppercase tracking-wider">
 Custom Warna Manual & Transparansi
 </h3>
 </div>

 {renderColorInput(
 'Warna Dasar Bar Overlay',
 'bgColor',
 'Warna background utama (Default Obsidian #110D07)'
 )}
 {renderColorInput(
 'Warna Aksen Utama Turnamen (Gold)',
 'accentColor',
 'Garis bingkai, skor, dan highlight (Champagne Gold #D6BD7C)'
 )}
 {renderColorInput(
 'Warna Aksen Tim Kiri (Blue Side)',
 'blueColor',
 'Blok header, garis kartu, dan indikator giliran tim kiri'
 )}
 {renderColorInput(
 'Warna Aksen Tim Kanan (Red Side)',
 'redColor',
 'Blok header, garis kartu, dan indikator giliran tim kanan'
 )}

 <div className="admin-bg-canvas border border-white/[0.09] rounded-[12px] p-3.5 space-y-2">
 <div className="flex items-center justify-between">
 <span className="text-xs font-semibold text-white">
 Tingkat Ketebalan / Opacity Bar
 </span>
 <span className="text-xs font-mono text-[#f3f3f1] font-bold">
 {theme.bgOpacity}%
 </span>
 </div>
 <input
 type="range"
 min={30}
 max={100}
 value={theme.bgOpacity}
 onChange={(e) => updateTheme({ bgOpacity: Number(e.target.value) })}
 className="w-full accent-amber-400 cursor-pointer"
 />
 </div>
 </div>

 {/* Logo Turnamen, Aksen & Visual Toggles */}
 <div className="admin-bg-surface border border-white/[0.09] rounded-[18px] p-5 space-y-3">
 <div className="flex items-center gap-2 mb-1">
 <Eye className="w-4 h-4 text-[#25c471]" />
 <h3 className="font-bold text-white text-sm uppercase tracking-wider">
 Logo, Aksen Bergerak & Elemen Visual
 </h3>
 </div>

 {[
 {
 key: 'tournamentLogo',
 fallback: '/brand/kg2-tournament-logo.png',
 title: 'Logo Turnamen / Kompetisi',
 desc: 'Tampil sebagai logo utama kompetisi di Opening, Match VS, Schedule, Draft & Bracket'
 },
 {
 key: 'organizerLogo',
 fallback: '/brand/kg2-esports-logo.png',
 title: 'Logo KG2 Esports (Penyelenggara)',
 desc: 'Tampil terpisah di slot penyelenggara (pojok organizer, footer KG2 Esports & badge studio)'
 },
 {
 key: 'accentGraphic',
 fallback: '/brand/kg2-accent-wheel.png',
 title: 'Aksen Roda Emas Bergerak',
 desc: 'Berputar halus di belakang scoreboard, bar tim & slot aktif',
 spinPreview: true
 }
 ].map((asset) => {
 const currentUrl = match[asset.key] || asset.fallback;
 return (
 <div
 key={asset.key}
 className="admin-bg-canvas border border-white/[0.09] rounded-[12px] p-3.5 flex items-center justify-between gap-4"
 >
 <div className="flex items-center gap-3 min-w-0">
 <div className="w-14 h-12 rounded-[12px] admin-bg-surface border border-[#d4b675]/50 flex items-center justify-center overflow-hidden shrink-0">
 <img
 src={currentUrl}
 alt={asset.title}
 className={`w-full h-full object-contain p-1 ${
 asset.spinPreview && theme.animateOverlay !== false
 ? 'animate-wheel-slow'
 : ''
 }`}
 />
 </div>
 <div className="min-w-0">
 <div className="text-xs font-semibold text-white truncate">
 {asset.title}
 </div>
 <div className="text-[11px] text-white/45 truncate">
 {asset.desc}
 </div>
 </div>
 </div>
 <div className="flex items-center gap-2 shrink-0">
 <label className="cursor-pointer inline-flex items-center gap-1.5 bg-white hover:bg-white text-slate-950 text-xs font-bold px-3 py-1.5 rounded-[12px] transition">
 <Upload className="w-3.5 h-3.5" />
 <span>Ganti</span>
 <input
 type="file"
 accept="image/*"
 className="hidden"
 onChange={(e) => handleBrandUpload(asset.key, e)}
 />
 </label>
 {match[asset.key] && match[asset.key] !== asset.fallback && (
 <button
 type="button"
 onClick={() =>
 emit('match:update', {
 match: { ...match, [asset.key]: asset.fallback }
 })
 }
 className="text-xs text-white/45 hover:text-[#f3f3f1] px-2 py-1.5"
 >
 Default
 </button>
 )}
 </div>
 </div>
 );
 })}

 {renderToggle(
 'Aktifkan Animasi Bergerak (Hero Floating, Roda Emas, Logo & Kilau)',
 'Gambar hero melayang halus, roda emas berputar, logo mengambang, dan sapuan cahaya emas',
 'animateOverlay',
 true
 )}
 {renderToggle(
 'Border Kartu Hero Zig-zag Petir',
 'Garis batas antar kartu hero berbentuk zig-zag petir halus (matikan untuk garis lurus)',
 'zigzagCards',
 true
 )}
 {renderToggle(
 'Tampilkan Logo Brand di Pojok Kiri & Kanan Atas OBS',
 'Menampilkan Logo KG2 Clash di kiri atas & Emblem Api-2 berputar di kanan atas',
 'showCornerLogos',
 true
 )}
 {renderToggle(
 'Tampilkan Nama Hero di Kartu Pick',
 'Menampilkan teks kecil nama hero berwarna emas di atas nama pemain',
 'showHeroNames'
 )}
 {renderToggle(
 'Efek Pop-up Spotlight Tengah Saat Pick',
 'Munculkan kartu besar hero selama 2.5 detik di tengah layar saat dikunci',
 'showSpotlight'
 )}
 {renderToggle(
 'Tampilkan Bar Info Turnamen di Atas Layar',
 'Menampilkan judul turnamen & babak match di bagian atas OBS',
 'showTopHeader'
 )}
 </div>
 </div>

 {/* Right Sticky Live Preview */}
 <div className="lg:col-span-6">
 <div className="lg:sticky lg:top-20 admin-bg-surface border border-white/[0.09] rounded-[18px] p-4 space-y-3">
 <div className="flex items-center justify-between">
 <span className="text-xs font-bold uppercase tracking-wider text-white/70">
 Live Preview OBS —{' '}
 <span className="text-[#f3f3f1]">
 {OVERLAY_TEMPLATES.find((t) => t.id === activeTemplate)?.name}
 </span>
 </span>
 <span className="text-[11px] text-[#25c471] font-medium">
 Real-Time Sync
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
 <p className="text-[11px] text-white/45">
 Klik salah satu dari 5 template di sebelah kiri untuk langsung mengganti bentuk overlay di OBS secara real-time.
 </p>
 </div>
 </div>
 </div>
 );
}
