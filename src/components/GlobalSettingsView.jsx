import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, Download, Upload, Database } from 'lucide-react';
import CustomThemeTab from './CustomThemeTab.jsx';
import HeroManagerTab from './HeroManagerTab.jsx';
import BroadcastTab from './BroadcastTab.jsx';
import LandingSettingsTab from './LandingSettingsTab.jsx';
import { useConfirm } from './ConfirmDialog.jsx';
import { useDraft } from '../context/DraftContext.jsx';
import { adminFetch, setAdminToken } from '../utils/adminAuth.js';

export default function GlobalSettingsView({
  state,
  heroes,
  heroMap,
  clockOffset,
  emit,
  onBack
}) {
  const confirm = useConfirm();
  const { authenticateSocket } = useDraft() || {};
  const [subTab, setSubTab] = useState('landing');
  const [authEnabled, setAuthEnabled] = useState(true);
  const [newPin, setNewPin] = useState('');
  const [savedMsg, setSavedMsg] = useState('');
  const [dbMsg, setDbMsg] = useState('');
  const [dbBusy, setDbBusy] = useState(false);

  const handleDownloadDb = async () => {
    setDbBusy(true);
    setDbMsg('');
    try {
      const res = await adminFetch('/api/backup/download');
      if (!res.ok) throw new Error('Gagal mengunduh database.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kg2-esports-db-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setDbMsg('Database berhasil diunduh (.json)!');
    } catch (err) {
      setDbMsg(err.message || 'Gagal mengunduh database.');
    } finally {
      setDbBusy(false);
    }
  };

  const handleRestoreDb = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const ok = await confirm({
      title: 'Restore Database dari File Backup?',
      message: `File "${file.name}" akan menimpa data turnamen, klasemen, tim, landing page, dan setting OBS saat ini.`,
      confirmText: 'Ya, Restore Database',
      variant: 'save'
    });
    if (!ok) return;
    setDbBusy(true);
    setDbMsg('');
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const res = await adminFetch('/api/backup/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(json)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Gagal restore database.');
      setDbMsg('Database berhasil di-restore & langsung sinkron!');
    } catch (err) {
      setDbMsg(err.message || 'File JSON tidak valid.');
    } finally {
      setDbBusy(false);
    }
  };

  useEffect(() => {
    adminFetch('/api/auth/status')
      .then((r) => r.json())
      .then((d) => setAuthEnabled(Boolean(d.enabled)))
      .catch(() => {});
  }, []);

  const saveSecurity = async (e) => {
    e.preventDefault();
    const ok = await confirm({
      title: 'Simpan Pengaturan PIN Admin?',
      message: authEnabled
        ? newPin.trim()
          ? 'Kunci PIN Admin akan diperbarui dengan PIN baru yang Anda masukkan.'
          : 'Pengaturan proteksi PIN Admin akan disimpan.'
        : 'Kunci PIN Admin akan dinonaktifkan sehingga halaman /admin dapat diakses tanpa PIN.',
      confirmText: 'Ya, Simpan Pengaturan',
      variant: 'save'
    });
    if (!ok) return;
    const res = await adminFetch('/api/auth/settings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        enabled: authEnabled,
        pin: newPin.trim() || undefined
      })
    });
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      if (data.token) {
        setAdminToken(data.token);
        await authenticateSocket?.(data.token);
      }
      setNewPin('');
      setSavedMsg('Tersimpan');
      setTimeout(() => setSavedMsg(''), 2500);
    }
  };

  return (
    <div className="max-w-[1220px] mx-auto px-5 sm:px-8 py-8 space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/[0.08]">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.09] flex items-center justify-center text-white/75 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="f-eyebrow">STUDIO PREFERENCES</div>
            <h1 className="text-2xl font-medium tracking-[-0.025em] text-white">
              Global <span className="font-editorial italic text-[#d4b675]">Settings</span>
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl border border-white/[0.08] bg-[#111416]">
          {[
            { id: 'landing', label: 'Landing Page' },
            { id: 'database', label: 'Database & Deploy' },
            { id: 'security', label: 'PIN Admin' },
            { id: 'theme', label: 'Tampilan OBS' },
            { id: 'sfx', label: 'Efek Suara' },
            { id: 'heroes', label: 'Katalog Hero' }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs transition-colors ${
                subTab === t.id
                  ? 'bg-white text-[#0b0d0e] font-semibold'
                  : 'text-white/60 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'landing' && <LandingSettingsTab />}

      {subTab === 'database' && (
        <div className="max-w-2xl bg-[#111416] border border-white/[0.08] rounded-xl p-6 space-y-5">
          <div className="space-y-1">
            <div className="f-eyebrow flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-[#25c471]" />
              DATABASE BACKUP &amp; DEPLOY
            </div>
            <h2 className="text-lg font-medium text-white">Download &amp; Restore Database</h2>
            <p className="text-xs text-white/55 leading-relaxed">
              Unduh seluruh data aplikasi (Turnamen, Klasemen Grup A–F, Bagan Playoff, Tim &amp; Roster,
              Landing Page, dan Katalog Hero) dalam 1 file JSON untuk dipindahkan saat deploy ke server/hosting.
              File PIN &amp; sertifikat lokal tidak ikut diekspor demi keamanan.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#0b0d0e] border border-white/[0.08] flex flex-col justify-between space-y-4">
              <div>
                <div className="font-mono text-[11px] font-bold uppercase text-[#25c471]">
                  1. DOWNLOAD BACKUP
                </div>
                <p className="text-[11.5px] text-white/55 mt-1">
                  Simpan snapshot database terbaru ke PC Anda dalam format <code>.json</code>.
                </p>
              </div>
              <button
                type="button"
                disabled={dbBusy}
                onClick={handleDownloadDb}
                className="w-full py-2.5 rounded-lg bg-[#25c471] hover:bg-[#2fd97f] disabled:opacity-40 text-[#070a08] font-mono text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition"
              >
                <Download className="w-4 h-4" />
                Download Database (.json)
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[#0b0d0e] border border-white/[0.08] flex flex-col justify-between space-y-4">
              <div>
                <div className="font-mono text-[11px] font-bold uppercase text-[#d4b675]">
                  2. RESTORE DI SERVER DEPLOY
                </div>
                <p className="text-[11.5px] text-white/55 mt-1">
                  Upload file backup <code>.json</code> di server baru untuk langsung memulihkan semua data.
                </p>
              </div>
              <label className="w-full py-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-white font-mono text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer transition">
                <Upload className="w-4 h-4" />
                Upload &amp; Restore (.json)
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={handleRestoreDb}
                  disabled={dbBusy}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {dbMsg && (
            <div className="p-3 rounded-lg bg-[#12a859]/15 border border-[#25c471]/40 text-xs text-[#4be392] flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              {dbMsg}
            </div>
          )}
        </div>
      )}

      {subTab === 'security' && (
        <form
          onSubmit={saveSecurity}
          className="max-w-lg bg-[#111416] border border-white/[0.08] rounded-xl p-6 space-y-5"
        >
          <div className="space-y-1">
            <div className="f-eyebrow">SINGLE ADMIN GATE</div>
            <h2 className="text-lg font-normal text-white">Akses 1 Admin Tunggal</h2>
            <p className="text-xs text-white/50">
              Tidak ada fitur pendaftaran akun baru. Gunakan 1 kunci PIN tunggal untuk mengamankan /admin.
            </p>
          </div>

          <label className="flex items-center justify-between p-4 rounded-[14px] bg-black/35 border border-white/[0.08] cursor-pointer">
            <div>
              <div className="text-xs text-white">Aktifkan Kunci PIN Admin</div>
              <div className="text-[11px] text-white/45">
                Matikan jika ingin membuka /admin langsung tanpa PIN
              </div>
            </div>
            <input
              type="checkbox"
              checked={authEnabled}
              onChange={(e) => setAuthEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#25c471]"
            />
          </label>

          {authEnabled && (
            <div className="space-y-1.5">
              <label className="text-xs text-white/65 block">
                Ubah PIN Admin (kosongkan jika tidak diubah)
              </label>
              <input
                type="text"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder="Masukkan PIN baru..."
                className="f-input w-full px-4 py-2.5 text-xs placeholder:text-white/30"
              />
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-[#4be392] flex items-center gap-1.5">
              {savedMsg && (
                <>
                  <Check className="w-3.5 h-3.5" /> {savedMsg}
                </>
              )}
            </span>
            <button type="submit" className="f-btn-light px-5 py-2 text-xs">
              Simpan Pengaturan
            </button>
          </div>
        </form>
      )}

      {subTab === 'theme' && state && (
        <CustomThemeTab
          state={state}
          heroMap={heroMap}
          clockOffset={clockOffset}
          emit={emit}
        />
      )}

      {subTab === 'sfx' && state && (
        <BroadcastTab
          state={state}
          heroMap={heroMap}
          clockOffset={clockOffset}
          emit={emit}
          initialPanel="sfx"
          hideRightPreview
        />
      )}

      {subTab === 'heroes' && <HeroManagerTab heroes={heroes || []} />}
    </div>
  );
}
