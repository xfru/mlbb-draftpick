import React, { useEffect, useMemo, useState } from 'react';
import {
  Radio,
  Swords,
  BarChart3,
  ListChecks,
  Plus,
  Minus,
  CheckCircle2,
  Tv,
  Play
} from 'lucide-react';
import { useDraft } from '../context/DraftContext.jsx';
import DraftConsolePanel from '../components/DraftConsolePanel.jsx';
import InGameStatsPanel from '../components/InGameStatsPanel.jsx';
import AdminLoginGate from '../components/AdminLoginGate.jsx';
import ThemeButton from '../components/ThemeButton.jsx';

const SCENE_LABELS = {
  'brand-splash': 'K0 · KG2 Showcase',
  'ff-soon': 'K0B · FF Coming Soon',
  opening: 'K1 · Opening Split',
  countdown: 'K2 · Countdown',
  'live-now': 'K3 · LIVE NOW',
  schedule: 'K4 · Match Schedule',
  'next-match': 'K4B · Jadwal Next',
  vs: 'K5 · Match VS',
  draft: 'K6 · Draft Pick',
  'lineup-blue': 'K7 · Lineup Blue',
  'lineup-red': 'K8 · Lineup Red',
  'lineup-both': 'K9 · Lineup 2 Tim',
  ingame: 'K10 · Header In-Game',
  'ingame-cam': 'K11 · Header + Cam',
  'ingame-caster': 'K11B · Header + Caster',
  'caster-dual': 'K12 · UI Caster (2)',
  'caster-full': 'K13 · Caster Full',
  audience: 'K14 · Penonton',
  'tech-pause': 'K15 · Tech Pause',
  brb: 'K16 · Break / BRB',
  victory: 'K17 · Victory',
  mvp: 'K18 · MVP Match',
  'break-center': 'K19 · Skor Tengah',
  'break-left': 'K20 · Skor Kiri',
  'break-caster': 'K21 · Skor + Caster',
  standings: 'K22 · Klasemen',
  bracket: 'K23 · Bracket',
  draw: 'K24 · Undian Live',
  champion: 'K25 · Champion #1',
  closing: 'K26 · Closing'
};

export default function DraftOnlyPage() {
  const [adminTheme, setAdminTheme] = useState(() => {
    try {
      return window.localStorage.getItem('kg2_admin_theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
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
      title="Draft"
      accentTitle="Operator"
      subtitle="Konsol Operator Ke-2 (Draft Pick, Skor & Statistik In-Game). Masukkan PIN Admin untuk melanjutkan."
    >
      <DraftOnlyContent adminTheme={adminTheme} onToggleTheme={toggleTheme} />
    </AdminLoginGate>
  );
}

function DraftOnlyContent({ adminTheme = 'dark', onToggleTheme }) {
  const { connected, state, tournament, heroes, heroMap, clockOffset, emit } = useDraft();
  const [activeTab, setActiveTab] = useState('draft'); // 'draft' | 'ingame' | 'matches'
  const [matchFilter, setMatchFilter] = useState('upcoming'); // 'upcoming' | 'all'
  const [toast, setToast] = useState('');

  useEffect(() => {
    document.title = 'Operator Ke-2 (Draft & Skor) — KG2 Esports';
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

  const teamMap = useMemo(() => {
    const m = new Map();
    (tournament?.participants || []).forEach((t) => m.set(t.id, t));
    return m;
  }, [tournament?.participants]);

  const allMatches = useMemo(() => {
    if (!tournament) return [];
    const list = [];
    const cfg = tournament.config || {};
    (tournament.groups || []).forEach((g) => {
      (g.matches || []).forEach((m) => {
        if (!m.blueId && !m.redId) return;
        list.push({
          uid: `group:${g.id}:${m.id}`,
          source: 'group',
          groupId: g.id,
          matchId: m.id,
          stage: g.name,
          label: `${g.name} · ${m.label || 'MATCH'}`,
          bestOf: Number(m.bestOf) || Number(cfg.groupBestOf) || 1,
          ...m
        });
      });
    });
    (tournament.qualGroups || []).forEach((g) => {
      (g.matches || []).forEach((m) => {
        if (!m.blueId && !m.redId) return;
        list.push({
          uid: `qual:${g.id}:${m.id}`,
          source: 'qual',
          groupId: g.id,
          matchId: m.id,
          stage: g.name,
          label: `${g.name} · ${m.label || 'MATCH'}`,
          bestOf: Number(m.bestOf) || Number(cfg.qualBestOf) || 1,
          ...m
        });
      });
    });
    (tournament.playoffMatches || []).forEach((m) => {
      if (!m.blueId && !m.redId) return;
      const isFinal = m.bracket === 'final';
      list.push({
        uid: `playoff::${m.id}`,
        source: 'playoff',
        groupId: null,
        matchId: m.id,
        stage: m.round || 'PLAYOFF',
        label: m.label || m.round || 'PLAYOFF',
        bestOf:
          Number(m.bestOf) ||
          (isFinal ? Number(cfg.grandFinalBestOf) || 5 : Number(cfg.playoffBestOf) || 3),
        ...m
      });
    });
    return list;
  }, [tournament]);

  const filteredMatches = useMemo(() => {
    if (matchFilter === 'upcoming') {
      return allMatches.filter((m) => !m.completed && m.blueId && m.redId);
    }
    return allMatches;
  }, [allMatches, matchFilter]);

  if (!state) {
    return (
      <div data-theme={adminTheme} className="admin-studio-ui min-h-screen admin-bg-canvas text-white/60 flex items-center justify-center text-sm">
        Menghubungkan ke server Draft Pick...
      </div>
    );
  }

  const activeScene = state.broadcast?.activeScene || 'draft';
  const activeSceneLabel = SCENE_LABELS[activeScene] || activeScene.toUpperCase();
  const isDraftOrIngameLive =
    activeScene === 'draft' ||
    activeScene === 'ingame' ||
    activeScene === 'ingame-cam' ||
    activeScene === 'ingame-caster';

  const adjustScore = (side, delta) => {
    const cur = Number(state.teams?.[side]?.score) || 0;
    const next = Math.max(0, cur + delta);
    emit('team:update', { side, score: next });
  };

  const handleLoadMatch = (item) => {
    const blue = teamMap.get(item.blueId);
    const red = teamMap.get(item.redId);
    if (!blue || !red) return;
    emit('team:update', {
      side: 'blue',
      name: blue.name,
      shortName: blue.shortName || blue.name.slice(0, 4).toUpperCase(),
      logo: blue.logo || '',
      score: Number(item.blueScore) || 0,
      players: blue.players || ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5'],
      roles: blue.roles || ['EXP', 'JUNGLE', 'MID', 'GOLD', 'ROAM']
    });
    emit('team:update', {
      side: 'red',
      name: red.name,
      shortName: red.shortName || red.name.slice(0, 4).toUpperCase(),
      logo: red.logo || '',
      score: Number(item.redScore) || 0,
      players: red.players || ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5'],
      roles: red.roles || ['EXP', 'JUNGLE', 'MID', 'GOLD', 'ROAM']
    });
    emit('match:update', {
      tournamentName: tournament?.name || state.match?.tournamentName,
      matchLabel: item.label,
      bestOf: item.bestOf,
      activeMatchRef: {
        source: item.source,
        tournamentId: tournament?.id || null,
        groupId: item.groupId,
        matchId: item.matchId
      }
    });
    setActiveTab('draft');
    showToast(`Match "${blue.name} vs ${red.name}" dimuat & Draft direset otomatis!`);
  };

  const handleCommitScore = () => {
    emit('tournament:commitActiveMatch', { completed: true });
    showToast('Skor match saat ini disimpan ke klasemen/bracket turnamen!');
  };

  return (
    <div data-theme={adminTheme} className="admin-studio-ui relative min-h-screen admin-bg-canvas text-[#f3f3f1] flex flex-col overflow-x-hidden">
      {/* Sticky Multi-Operator Top Bar */}
      <header className="admin-header sticky top-0 z-30 backdrop-blur-md border-b border-white/[0.08] px-4 sm:px-6 py-3">
        <div className="max-w-[1520px] mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Left: Identity + OBS Live Scene Indicator */}
          <div className="flex flex-wrap items-center gap-3">
            <ThemeButton theme={adminTheme} onToggle={onToggleTheme} />
            <div className="flex items-baseline gap-1 pr-3 border-r border-white/10">
              <span className="text-[17px] font-semibold tracking-[-0.03em] text-white">KG2</span>
              <span className="font-editorial italic text-[19px] text-[#c8ab6a]">esports</span>
            </div>
            <span className="font-mono text-[10.5px] font-bold uppercase tracking-widest text-white/75">
              OPERATOR KE-2
            </span>

            {/* Live OBS Scene Sync Badge */}
            <div
              className={`inline-flex items-center gap-2 px-3 py-1 border font-mono text-[10.5px] font-bold uppercase tracking-wider ${
                isDraftOrIngameLive
                  ? 'bg-[#12a859]/20 border-[#25c471]/50 text-[#4be392]'
                  : 'bg-[#d4b675]/12 border-[#d4b675]/40 text-[#d4b675]'
              }`}
              title="Scene yang sedang ditayangkan Operator 1 di OBS"
            >
              <Tv className="w-3.5 h-3.5 shrink-0" />
              <span>OBS LIVE: {activeSceneLabel}</span>
            </div>
          </div>

          {/* Center: Quick Scoreboard Control */}
          <div className="flex items-center gap-2 bg-[#0f1311] border border-white/12 px-3 py-1.5">
            <span className="font-mono text-[11px] font-bold text-sky-300 max-w-[110px] truncate">
              {state.teams.blue.shortName || state.teams.blue.name}
            </span>
            <button
              type="button"
              onClick={() => adjustScore('blue', -1)}
              className="w-6 h-6 flex items-center justify-center bg-white/[0.06] hover:bg-white/[0.14] text-white/80"
              title="Kurangi Skor Blue"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="font-mono text-sm font-black text-white tabular-nums min-w-[20px] text-center">
              {state.teams.blue.score ?? 0}
            </span>
            <button
              type="button"
              onClick={() => adjustScore('blue', 1)}
              className="w-6 h-6 flex items-center justify-center bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/35 text-sky-200"
              title="Tambah Skor Blue"
            >
              <Plus className="w-3 h-3" />
            </button>

            <span className="font-mono text-xs text-white/30 px-1">:</span>

            <button
              type="button"
              onClick={() => adjustScore('red', 1)}
              className="w-6 h-6 flex items-center justify-center bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/35 text-rose-200"
              title="Tambah Skor Red"
            >
              <Plus className="w-3 h-3" />
            </button>
            <span className="font-mono text-sm font-black text-white tabular-nums min-w-[20px] text-center">
              {state.teams.red.score ?? 0}
            </span>
            <button
              type="button"
              onClick={() => adjustScore('red', -1)}
              className="w-6 h-6 flex items-center justify-center bg-white/[0.06] hover:bg-white/[0.14] text-white/80"
              title="Kurangi Skor Red"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="font-mono text-[11px] font-bold text-rose-300 max-w-[110px] truncate">
              {state.teams.red.shortName || state.teams.red.name}
            </span>

            {state.match?.activeMatchRef && state.match.activeMatchRef.source !== 'quick' && (
              <button
                type="button"
                onClick={handleCommitScore}
                className="ml-2 px-2.5 py-1 bg-[#25c471]/20 hover:bg-[#25c471]/35 border border-[#25c471]/45 text-[#4be392] font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1"
                title="Simpan skor saat ini ke klasemen/bracket turnamen"
              >
                <CheckCircle2 className="w-3 h-3" />
                Simpan Skor
              </button>
            )}
          </div>

          {/* Right: Connection Status */}
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 border font-mono text-[10.5px] font-bold uppercase ${
              connected
                ? 'bg-[#12a859]/20 border-[#25c471]/40 text-[#4be392]'
                : 'bg-rose-500/20 border-rose-400/40 text-rose-300'
            }`}
          >
            <Radio className="w-3 h-3 animate-pulse" />
            {connected ? 'Sync Aktif' : 'Reconnecting'}
          </span>
        </div>
      </header>

      {/* Sub-Tab Bar */}
      <div className="bg-[#0c100e] border-b border-white/[0.08] px-4 sm:px-6">
        <div className="max-w-[1520px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1">
            {[
              { id: 'draft', label: '1. Draft Pick', icon: Swords },
              { id: 'ingame', label: '2. Skor & Statistik In-Game', icon: BarChart3 },
              {
                id: 'matches',
                label: `3. Pilih Match Aktif (${allMatches.filter((m) => !m.completed && m.blueId && m.redId).length})`,
                icon: ListChecks
              }
            ].map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`px-4 py-3 font-mono text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 border-b-2 transition-colors ${
                    active
                      ? 'border-[#25c471] text-[#4be392] bg-[#12a859]/10'
                      : 'border-transparent text-white/55 hover:text-white hover:bg-white/[0.03]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="font-mono text-[11px] text-white/45 py-2">
            Match Aktif:{' '}
            <span className="text-white/85 font-semibold">
              {state.teams.blue.name} vs {state.teams.red.name}
            </span>{' '}
            · {state.match?.matchLabel} (BO{state.match?.bestOf || 3})
          </div>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-3 bg-[#101914] border border-[#25c471]/60 text-[#4be392] font-mono text-xs shadow-2xl">
          ✓ {toast}
        </div>
      )}

      {/* Main Content */}
      <main className="relative z-10 flex-1 max-w-[1520px] w-full mx-auto p-4 sm:p-6">
        {activeTab === 'draft' && (
          <DraftConsolePanel
            state={state}
            heroes={heroes}
            heroMap={heroMap}
            clockOffset={clockOffset}
            emit={emit}
          />
        )}

        {activeTab === 'ingame' && (
          <InGameStatsPanel state={state} controlScene={activeScene} emit={emit} />
        )}

        {activeTab === 'matches' && (
          <div className="bg-[#0f1311] border border-white/[0.09] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
              <div>
                <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-white">
                  Pilih Match Turnamen ({tournament?.name || 'Aktif'})
                </h2>
                <p className="text-[11px] text-white/45 mt-0.5">
                  Klik &quot;Muat ke Draft&quot; untuk mengganti tim aktif &amp; otomatis mereset Draft Pick untuk pertandingan baru.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMatchFilter('upcoming')}
                  className={`px-3 py-1.5 font-mono text-[10.5px] uppercase border ${
                    matchFilter === 'upcoming'
                      ? 'bg-[#25c471]/20 border-[#25c471]/50 text-[#4be392] font-bold'
                      : 'bg-white/[0.03] border-white/12 text-white/60 hover:text-white'
                  }`}
                >
                  Belum Selesai
                </button>
                <button
                  type="button"
                  onClick={() => setMatchFilter('all')}
                  className={`px-3 py-1.5 font-mono text-[10.5px] uppercase border ${
                    matchFilter === 'all'
                      ? 'bg-[#d4b675]/20 border-[#d4b675]/50 text-[#d4b675] font-bold'
                      : 'bg-white/[0.03] border-white/12 text-white/60 hover:text-white'
                  }`}
                >
                  Semua Match ({allMatches.length})
                </button>
              </div>
            </div>

            {filteredMatches.length === 0 ? (
              <div className="py-12 text-center font-mono text-xs text-white/40 uppercase">
                Tidak ada match yang tersedia di filter ini.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredMatches.map((m) => {
                  const blue = teamMap.get(m.blueId);
                  const red = teamMap.get(m.redId);
                  const isCurrent =
                    state.match?.activeMatchRef?.matchId === m.matchId &&
                    state.match?.activeMatchRef?.source === m.source;
                  return (
                    <div
                      key={m.uid}
                      className={`p-3.5 border flex flex-col justify-between gap-3 ${
                        isCurrent
                          ? 'bg-[#12a859]/12 border-[#25c471]/55'
                          : 'bg-[#080a09] border-white/[0.09]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#d4b675] truncate">
                          {m.label} · BO{m.bestOf}
                        </span>
                        <span className="font-mono text-[9.5px] text-white/45 shrink-0">
                          {m.scheduleTime ? `${m.scheduleTime} WIB` : m.completed ? 'SELESAI' : 'READY'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-white truncate flex-1">
                          {blue?.name || 'TBD'}
                        </span>
                        <span className="font-mono text-xs font-black text-[#d4b675] px-2 py-0.5 bg-white/[0.05] tabular-nums">
                          {m.blueScore ?? 0} - {m.redScore ?? 0}
                        </span>
                        <span className="font-semibold text-white truncate flex-1 text-right">
                          {red?.name || 'TBD'}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={!blue || !red}
                        onClick={() => handleLoadMatch(m)}
                        className="w-full py-1.5 bg-[#25c471]/20 hover:bg-[#25c471]/35 disabled:opacity-35 border border-[#25c471]/45 text-[#4be392] font-mono text-[10.5px] font-bold uppercase inline-flex items-center justify-center gap-1.5"
                      >
                        <Play className="w-3 h-3" />
                        {isCurrent ? 'Muat Ulang & Reset Draft' : 'Muat ke Draft & OBS'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
