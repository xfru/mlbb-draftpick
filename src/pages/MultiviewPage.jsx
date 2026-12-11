import React, { useEffect } from 'react';
import { useDraft } from '../context/DraftContext.jsx';
import AdminLoginGate from '../components/AdminLoginGate.jsx';
import MultiviewStudio from '../components/MultiviewStudio.jsx';

export default function MultiviewPage() {
  const { state, heroMap, clockOffset, camStatus, emit } = useDraft();

  useEffect(() => {
    document.title = 'KG2 Esports — OBS Multiview Monitor';
  }, []);

  return (
    <AdminLoginGate
      title="KG2 OBS Multiview"
      subtitle="Masukkan PIN Admin untuk membuka layar Multiview Monitor."
    >
      {!state ? (
        <div className="h-screen bg-[#07090b] text-white/45 flex items-center justify-center font-mono text-xs uppercase tracking-widest">
          MENGHUBUNGKAN KE MULTIVIEW...
        </div>
      ) : (
        <MultiviewStudio
          state={state}
          heroMap={heroMap}
          clockOffset={clockOffset}
          camStatus={camStatus}
          emit={emit}
          isStandalone={true}
        />
      )}
    </AdminLoginGate>
  );
}
