import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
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
    <div className="max-w-[1200px] mx-auto px-6 sm:px-10 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/[0.08]">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 flex items-center justify-center text-white/80 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="f-eyebrow">STUDIO PREFERENCES</div>
            <h1 className="text-2xl font-normal tracking-[-0.025em] text-white">
              Global <span className="font-editorial italic text-[#d4b675]">Settings</span>
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-full border border-white/15 bg-white/[0.03]">
          {[
            { id: 'landing', label: 'Landing Page' },
            { id: 'security', label: 'PIN Admin' },
            { id: 'theme', label: 'Tampilan OBS' },
            { id: 'sfx', label: 'Efek Suara' },
            { id: 'heroes', label: 'Katalog Hero' }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-4 py-1.5 rounded-full text-xs transition-colors ${
                subTab === t.id
                  ? 'bg-white text-[#080a09] font-medium'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'landing' && <LandingSettingsTab />}

      {subTab === 'security' && (
        <form
          onSubmit={saveSecurity}
          className="max-w-lg bg-[#0f1311] border border-white/[0.08] rounded-[20px] p-7 space-y-5"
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
