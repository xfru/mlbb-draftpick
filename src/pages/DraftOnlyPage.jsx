import React, { useEffect } from 'react';
import { Radio } from 'lucide-react';
import { useDraft } from '../context/DraftContext.jsx';
import DraftConsolePanel from '../components/DraftConsolePanel.jsx';
import AdminLoginGate from '../components/AdminLoginGate.jsx';

export default function DraftOnlyPage() {
  return (
    <AdminLoginGate
      title="Draft"
      accentTitle="Operator"
      subtitle="Konsol Draft Pick khusus Admin / Operator Ke-2. Masukkan PIN Admin untuk melanjutkan."
    >
      <DraftOnlyContent />
    </AdminLoginGate>
  );
}

function DraftOnlyContent() {
  const { connected, state, heroes, heroMap, clockOffset, emit } = useDraft();

  useEffect(() => {
    document.title = 'Operator Draft Ke-2 — KG2 Esports';
  }, []);

  if (!state) {
    return (
      <div className="min-h-screen bg-[#080a09] text-white/45 flex items-center justify-center font-mono text-xs uppercase tracking-widest">
        MENGHUBUNGKAN KE SERVER DRAFT PICK...
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#080a09] text-[#f3f3f1] flex flex-col overflow-x-hidden">
      <div
        className="pointer-events-none absolute -top-36 left-1/2 -translate-x-1/2 w-[800px] h-[300px] rounded-full opacity-25 blur-3xl"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(22,168,92,0.3) 0%, rgba(202,171,104,0.16) 50%, transparent 75%)'
        }}
      />

      <header className="sticky top-0 z-30 h-16 bg-[#080a09]/85 backdrop-blur-md border-b border-white/[0.08] px-6">
        <div className="max-w-[1460px] h-full mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex items-baseline gap-1 pr-3 border-r border-white/10">
              <span className="text-[18px] font-semibold tracking-[-0.03em] text-white">
                KG2
              </span>
              <span className="font-editorial italic text-[20px] text-[#c8ab6a]">
                esports
              </span>
            </div>
            <span className="text-xs font-medium text-white">
              Draft Console
            </span>
            <span className="text-xs text-white/45 hidden sm:inline">
              · {state.teams.blue.name} vs {state.teams.red.name} ({state.match.matchLabel})
            </span>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10.5px] font-medium ${
              connected
                ? 'bg-[#12a859]/20 border-[#25c471]/40 text-[#4be392]'
                : 'bg-white/[0.05] border-white/15 text-[#d4b675]'
            }`}
          >
            <Radio className="w-3 h-3 animate-pulse" />
            {connected ? 'Live Sync OBS' : 'Reconnecting'}
          </span>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-[1460px] w-full mx-auto p-4 sm:p-6">
        <DraftConsolePanel
          state={state}
          heroes={heroes}
          heroMap={heroMap}
          clockOffset={clockOffset}
          emit={emit}
        />
      </main>
    </div>
  );
}
