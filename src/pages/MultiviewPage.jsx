import React, { useEffect, useState } from 'react';
import { useDraft } from '../context/DraftContext.jsx';
import AdminLoginGate from '../components/AdminLoginGate.jsx';
import MultiviewStudio from '../components/MultiviewStudio.jsx';

export default function MultiviewPage() {
  const { state, heroMap, clockOffset, camStatus, emit } = useDraft();
  const [adminTheme, setAdminTheme] = useState(() => {
    try {
      return window.localStorage.getItem('kg2_admin_theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.title = 'KG2 Esports — OBS Multiview Monitor';
  }, []);

  const toggleTheme = () => {
    setAdminTheme((cur) => {
      const next = cur === 'dark' ? 'light' : 'dark';
      try { window.localStorage.setItem('kg2_admin_theme', next); } catch { /* ignore */ }
      return next;
    });
  };

  return (
    <AdminLoginGate
      theme={adminTheme}
      onToggleTheme={toggleTheme}
      title="KG2 OBS Multiview"
      subtitle="Masukkan PIN Admin untuk membuka layar Multiview Monitor."
    >
      {!state ? (
        <div data-theme={adminTheme} className="admin-studio-ui h-screen admin-bg-canvas text-white/60 flex items-center justify-center text-sm">
          Menghubungkan ke Multiview...
        </div>
      ) : (
        <div data-theme={adminTheme} className="admin-studio-ui h-screen w-screen overflow-hidden">
          <MultiviewStudio
            state={state}
            heroMap={heroMap}
            clockOffset={clockOffset}
            camStatus={camStatus}
            emit={emit}
            isStandalone={true}
          />
        </div>
      )}
    </AdminLoginGate>
  );
}
