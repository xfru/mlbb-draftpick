import React, { useEffect, useState } from 'react';
import {
  Check,
  RotateCcw,
  ExternalLink,
  Upload,
  Plus,
  Trash2,
  Eye
} from 'lucide-react';
import { useDraft } from '../context/DraftContext.jsx';
import { useConfirm } from './ConfirmDialog.jsx';
import { adminFetch } from '../utils/adminAuth.js';

export default function LandingSettingsTab() {
  const { landingConfig, emit } = useDraft();
  const confirm = useConfirm();
  const [form, setForm] = useState(null);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (landingConfig) {
      setForm(JSON.parse(JSON.stringify(landingConfig)));
    }
  }, [landingConfig]);

  if (!form) {
    return (
      <div className="py-12 text-center font-mono text-xs text-white/45">
        MEMUAT PENGATURAN LANDING PAGE...
      </div>
    );
  }

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const updateComp = (idx, patch) => {
    setForm((prev) => ({
      ...prev,
      competitions: (prev.competitions || []).map((c, i) =>
        i === idx ? { ...c, ...patch } : c
      )
    }));
  };

  const handleUploadCompLogo = async (idx, file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await adminFetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (data.url) updateComp(idx, { logo: data.url });
    } catch {}
  };

  const handleAddComp = () => {
    setForm((prev) => ({
      ...prev,
      competitions: [
        ...(prev.competitions || []),
        {
          key: `comp-${Date.now()}`,
          code: 'NEW',
          scope: 'UMUM',
          tierBadge: 'S1',
          gameLabel: 'Mobile Legends',
          title: 'KG2 New Competition',
          handle: 'Terbuka Untuk Umum',
          desc: 'Deskripsi singkat kompetisi KG2 Esports.',
          crestBg: '#12a859',
          crestFg: '#ffffff',
          logo: '',
          tags: ['Umum', 'Season 1', 'MLBB']
        }
      ]
    }));
  };

  const handleRemoveComp = (idx) => {
    if ((form.competitions || []).length <= 1) return;
    setForm((prev) => ({
      ...prev,
      competitions: prev.competitions.filter((_, i) => i !== idx)
    }));
  };

  const handleSave = async (e) => {
    e?.preventDefault?.();
    const ok = await confirm({
      title: 'Simpan Perubahan Landing Page?',
      message: 'Seluruh perubahan teks, kartu kompetisi, dan pengaturan tampilan akan langsung dipublikasikan ke halaman utama (/).',
      confirmText: 'Ya, Simpan & Publikasikan',
      variant: 'save'
    });
    if (!ok) return;
    emit('landing:save', form, (res) => {
      if (res?.ok) {
        setSavedMsg('Landing Page tersimpan & langsung live!');
        setTimeout(() => setSavedMsg(''), 2500);
      }
    });
  };

  const handleReset = async () => {
    const ok = await confirm({
      title: 'Reset Landing Page ke Default KG2?',
      message: 'Seluruh teks, kartu kompetisi KIC/KIL/KSL, dan link sosial media akan dikembalikan ke bawaan awal KG2 Esports.',
      confirmText: 'Ya, Reset Default',
      variant: 'reset'
    });
    if (!ok) return;
    emit('landing:reset', () => {
      setSavedMsg('Direset ke default KG2.');
      setTimeout(() => setSavedMsg(''), 2500);
    });
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Sticky Action Bar */}
      <div className="admin-bg-surface border border-white/[0.09] rounded-[18px] p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="f-eyebrow">LANDING PAGE CMS</div>
          <p className="text-xs text-white/55 mt-0.5">
            Semua perubahan langsung tampil real-time di halaman utama publik (/).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedMsg && (
            <span className="inline-flex items-center gap-1 text-xs text-[#4be392] mr-2">
              <Check className="w-3.5 h-3.5" />
              {savedMsg}
            </span>
          )}
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="f-btn-dark inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs"
          >
            Preview Landing
            <ExternalLink className="w-3 h-3" />
          </a>
          <button
            type="button"
            onClick={handleReset}
            className="f-btn-dark inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs text-white/65"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
          <button type="submit" className="f-btn-light px-5 py-1.5 text-xs">
            Simpan Perubahan
          </button>
        </div>
      </div>

      {/* 1. Brand, Hero & Section Visibility */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 admin-bg-surface border border-white/[0.08] rounded-[18px] p-6 space-y-4">
          <div className="f-eyebrow">BRAND &amp; HERO UTAMA</div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] text-white/60">Brand Utama</label>
              <input
                type="text"
                value={form.brandMain || ''}
                onChange={(e) => updateField('brandMain', e.target.value)}
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-white/60">Brand Italic</label>
              <input
                type="text"
                value={form.brandAccent || ''}
                onChange={(e) => updateField('brandAccent', e.target.value)}
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-1 col-span-2 sm:col-span-1">
              <label className="text-[11px] text-white/60">Pill Atas Hero</label>
              <input
                type="text"
                value={form.heroPill || ''}
                onChange={(e) => updateField('heroPill', e.target.value)}
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] text-white/60">Baris 1 (Sans Putih)</label>
              <input
                type="text"
                value={form.heroLine1Prefix || ''}
                onChange={(e) => updateField('heroLine1Prefix', e.target.value)}
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-white/60">Baris 1 (Italic Emerald)</label>
              <input
                type="text"
                value={form.heroLine1Italic || ''}
                onChange={(e) => updateField('heroLine1Italic', e.target.value)}
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-white/60">Baris 2 (Italic Gold)</label>
              <input
                type="text"
                value={form.heroLine2Italic || ''}
                onChange={(e) => updateField('heroLine2Italic', e.target.value)}
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-white/60">Baris 2 (Sans Putih)</label>
              <input
                type="text"
                value={form.heroLine2Suffix || ''}
                onChange={(e) => updateField('heroLine2Suffix', e.target.value)}
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-white/60">Subjudul Hero</label>
            <textarea
              rows={2}
              value={form.heroSubtitle || ''}
              onChange={(e) => updateField('heroSubtitle', e.target.value)}
              className="f-input w-full px-3 py-2 text-xs"
            />
          </div>
        </div>

        {/* Section Visibility Toggles */}
        <div className="lg:col-span-5 admin-bg-surface border border-white/[0.08] rounded-[18px] p-6 space-y-4">
          <div className="f-eyebrow flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5" />
            TAMPILKAN / SEMBUNYIKAN SEKSI
          </div>
          <div className="space-y-2.5">
            {[
              { key: 'showCompetitions', label: '3 Kartu Penjelasan Kompetisi (KIC, KIL, KSL)' },
              { key: 'showGallery', label: 'Dinding Galeri Hero 3-Baris' },
              { key: 'showTournaments', label: 'Daftar Turnamen Berjalan & Link Bracket' },
              { key: 'showPartnerSection', label: 'Seksi Call Sponsor & Partner / Komunitas' }
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between p-3 rounded-[12px] bg-black/35 border border-white/[0.07] cursor-pointer"
              >
                <span className="text-xs text-white/85">{item.label}</span>
                <input
                  type="checkbox"
                  checked={form[item.key] !== false}
                  onChange={(e) => updateField(item.key, e.target.checked)}
                  className="w-4 h-4 accent-[#25c471]"
                />
              </label>
            ))}
          </div>

          <div className="pt-2 border-t border-white/[0.07] space-y-2.5">
            <div className="f-eyebrow">JUDUL SEKSI BRACKET</div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={form.tournamentsTitle || ''}
                onChange={(e) => updateField('tournamentsTitle', e.target.value)}
                placeholder="Turnamen Berjalan &"
                className="f-input px-3 py-1.5 text-xs"
              />
              <input
                type="text"
                value={form.tournamentsTitleItalic || ''}
                onChange={(e) => updateField('tournamentsTitleItalic', e.target.value)}
                placeholder="Link Bracket"
                className="f-input px-3 py-1.5 text-xs"
              />
            </div>
            <input
              type="text"
              value={form.tournamentsSubtitle || ''}
              onChange={(e) => updateField('tournamentsSubtitle', e.target.value)}
              placeholder="Subjudul daftar turnamen..."
              className="f-input w-full px-3 py-1.5 text-xs"
            />
          </div>
        </div>
      </div>

      {/* 2. Competition Info Cards (KIC, KIL, KSL) */}
      <div className="admin-bg-surface border border-white/[0.08] rounded-[18px] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="f-eyebrow">KARTU PENJELASAN KOMPETISI (KIC · KIL · KSL)</div>
            <p className="text-xs text-white/50 mt-0.5">
              Kartu pengenalan jenis kompetisi yang akan berjalan (Internal vs Umum).
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddComp}
            className="f-btn-dark inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Kartu
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(form.competitions || []).map((comp, idx) => (
            <div
              key={comp.key || idx}
              className="rounded-[16px] bg-black/35 border border-white/[0.08] p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={comp.crestBg || '#12a859'}
                    onChange={(e) => updateComp(idx, { crestBg: e.target.value })}
                    className="w-7 h-7 rounded cursor-pointer bg-transparent border border-white/15"
                    title="Warna Crest"
                  />
                  <select
                    value={comp.scope || 'INTERNAL'}
                    onChange={(e) => updateComp(idx, { scope: e.target.value })}
                    className="f-input px-2.5 py-1 text-[11px] font-mono uppercase"
                  >
                    <option value="INTERNAL">INTERNAL</option>
                    <option value="UMUM">UMUM</option>
                  </select>
                </div>

                <div className="flex items-center gap-1">
                  <label className="p-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 cursor-pointer text-white/70">
                    <Upload className="w-3 h-3" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadCompLogo(idx, e.target.files?.[0])}
                    />
                  </label>
                  {(form.competitions || []).length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveComp(idx)}
                      className="p-1.5 rounded-full bg-white/[0.05] hover:bg-rose-500/20 border border-white/10 text-white/55 hover:text-rose-300"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={comp.code || ''}
                  onChange={(e) => updateComp(idx, { code: e.target.value.toUpperCase() })}
                  placeholder="KIL"
                  className="f-input px-2.5 py-1.5 font-mono text-xs uppercase"
                />
                <input
                  type="text"
                  value={comp.tierBadge || ''}
                  onChange={(e) => updateComp(idx, { tierBadge: e.target.value })}
                  placeholder="S1"
                  className="f-input px-2.5 py-1.5 font-mono text-xs"
                />
                <input
                  type="text"
                  value={comp.gameLabel || ''}
                  onChange={(e) => updateComp(idx, { gameLabel: e.target.value })}
                  placeholder="MLBB"
                  className="f-input px-2.5 py-1.5 text-xs"
                />
              </div>

              <input
                type="text"
                value={comp.title || ''}
                onChange={(e) => updateComp(idx, { title: e.target.value })}
                placeholder="Nama Kompetisi"
                className="f-input w-full px-3 py-1.5 text-xs font-medium"
              />

              <input
                type="text"
                value={comp.handle || ''}
                onChange={(e) => updateComp(idx, { handle: e.target.value })}
                placeholder="Subjudul (misal: Khusus Internal KG2)"
                className="f-input w-full px-3 py-1.5 text-xs"
              />

              <textarea
                rows={3}
                value={comp.desc || ''}
                onChange={(e) => updateComp(idx, { desc: e.target.value })}
                placeholder="Penjelasan singkat kompetisi..."
                className="f-input w-full px-3 py-1.5 text-xs"
              />

              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase text-white/45">
                  3 Tag Bawah (pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={(comp.tags || []).join(', ')}
                  onChange={(e) =>
                    updateComp(idx, {
                      tags: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean)
                        .slice(0, 3)
                    })
                  }
                  className="f-input w-full px-3 py-1.5 text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Sponsor / Partner & Footer Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="admin-bg-surface border border-white/[0.08] rounded-[18px] p-6 space-y-3.5">
          <div className="f-eyebrow">SEKSI SPONSOR &amp; KOMUNITAS</div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] text-white/60">Label Oval Emas</label>
              <input
                type="text"
                value={form.partnerBadge || ''}
                onChange={(e) => updateField('partnerBadge', e.target.value)}
                className="f-input w-full px-3 py-1.5 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-white/60">Label Kiri [kg2]</label>
              <input
                type="text"
                value={form.partnerEyebrow || ''}
                onChange={(e) => updateField('partnerEyebrow', e.target.value)}
                className="f-input w-full px-3 py-1.5 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-white/60">Judul Baris 1</label>
              <input
                type="text"
                value={form.partnerTitleLine1 || ''}
                onChange={(e) => updateField('partnerTitleLine1', e.target.value)}
                className="f-input w-full px-3 py-1.5 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-white/60">Judul Italic Gold</label>
              <input
                type="text"
                value={form.partnerTitleItalic || ''}
                onChange={(e) => updateField('partnerTitleItalic', e.target.value)}
                className="f-input w-full px-3 py-1.5 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-white/60">Teks Tombol CTA</label>
              <input
                type="text"
                value={form.partnerCtaText || ''}
                onChange={(e) => updateField('partnerCtaText', e.target.value)}
                className="f-input w-full px-3 py-1.5 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-white/60">Link CTA (URL / #turnamen)</label>
              <input
                type="text"
                value={form.partnerCtaUrl || ''}
                onChange={(e) => updateField('partnerCtaUrl', e.target.value)}
                className="f-input w-full px-3 py-1.5 text-xs"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[11px] text-white/60">Teks Stempel Melingkar</label>
            <input
              type="text"
              value={form.partnerSealText || ''}
              onChange={(e) => updateField('partnerSealText', e.target.value)}
              className="f-input w-full px-3 py-1.5 font-mono text-xs"
            />
          </div>
        </div>

        <div className="admin-bg-surface border border-white/[0.08] rounded-[18px] p-6 space-y-3.5">
          <div className="f-eyebrow">FOOTER &amp; SOSIAL MEDIA</div>
          <div className="space-y-1">
            <label className="text-[11px] text-white/60">Deskripsi Footer</label>
            <textarea
              rows={2}
              value={form.footerDescription || ''}
              onChange={(e) => updateField('footerDescription', e.target.value)}
              className="f-input w-full px-3 py-1.5 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] text-white/60">Catatan Kiri</label>
              <input
                type="text"
                value={form.footerLeftNote || ''}
                onChange={(e) => updateField('footerLeftNote', e.target.value)}
                className="f-input w-full px-3 py-1.5 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-white/60">Catatan Kanan</label>
              <input
                type="text"
                value={form.footerRightNote || ''}
                onChange={(e) => updateField('footerRightNote', e.target.value)}
                className="f-input w-full px-3 py-1.5 text-xs"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[11px] text-white/60">Copyright</label>
            <input
              type="text"
              value={form.footerCopyright || ''}
              onChange={(e) => updateField('footerCopyright', e.target.value)}
              className="f-input w-full px-3 py-1.5 text-xs"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] text-white/50">Link Website</label>
              <input
                type="text"
                value={form.socialWebsite || ''}
                onChange={(e) => updateField('socialWebsite', e.target.value)}
                className="f-input w-full px-2.5 py-1.5 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] text-white/50">Link Instagram</label>
              <input
                type="text"
                value={form.socialInstagram || ''}
                onChange={(e) => updateField('socialInstagram', e.target.value)}
                className="f-input w-full px-2.5 py-1.5 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] text-white/50">Link YouTube</label>
              <input
                type="text"
                value={form.socialYoutube || ''}
                onChange={(e) => updateField('socialYoutube', e.target.value)}
                className="f-input w-full px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

