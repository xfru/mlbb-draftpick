import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Undo2,
  RotateCcw,
  ArrowLeftRight,
  Timer,
  Pause,
  Play,
  Search,
  X,
  Lock,
  CheckCircle2
} from 'lucide-react';
import {
  getActiveTarget,
  getSequence,
  getUsedHeroIds
} from '../../shared/draftSequence.js';
import RoleIcon, {
  DEFAULT_PLAYER_ROLES,
  getNextRole,
  getRoleMeta
} from './RoleIcon.jsx';
import { useConfirm } from './ConfirmDialog.jsx';

const ROLE_FILTERS = [
  'Semua',
  'Tank',
  'Fighter',
  'Assassin',
  'Mage',
  'Marksman',
  'Support'
];

export default function DraftConsolePanel({
  state,
  heroes,
  heroMap,
  clockOffset,
  emit
}) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('Semua');
  const [swapSource, setSwapSource] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const confirm = useConfirm();
  const searchInputRef = useRef(null);

  // Auto-clear local swap & search UI whenever the active match changes
  const matchSignature = `${state?.match?.activeMatchRef?.matchId || ''}:${state?.teams?.blue?.name || ''}:${state?.teams?.red?.name || ''}`;
  useEffect(() => {
    setSwapSource(null);
    setSearch('');
  }, [matchSignature]);

  useEffect(() => {
    const id = setInterval(() => {
      setNow(Date.now() + clockOffset);
    }, 200);
    return () => clearInterval(id);
  }, [clockOffset]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape' && swapSource) {
        setSwapSource(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [swapSource]);

  const activeTarget = useMemo(() => getActiveTarget(state), [state]);
  const usedHeroes = useMemo(
    () => getUsedHeroIds(state?.teams, state?.banMode),
    [state?.teams, state?.banMode]
  );

  const filteredHeroes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return heroes.filter((h) => {
      if (roleFilter !== 'Semua' && !h.roles.includes(roleFilter)) return false;
      if (q && !h.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [heroes, search, roleFilter]);

  if (!state) return null;

  const { teams, timer, banMode, selectionMode, previewHeroId } = state;
  const maxBans = Number(banMode) === 3 ? 3 : 5;
  const seq = getSequence(banMode);
  const isDraftComplete = !activeTarget && state.currentStepIndex >= seq.length;
  const previewHero = previewHeroId ? heroMap.get(previewHeroId) : null;
  const completedSteps = Math.min(state.currentStepIndex || 0, seq.length);

  let remainingSec = 0;
  if (timer?.enabled) {
    if (timer.paused) {
      remainingSec = Math.max(0, timer.remainingWhenPaused || 0);
    } else if (timer.endsAt) {
      remainingSec = Math.max(0, Math.ceil((timer.endsAt - now) / 1000));
    }
  }

  const updateInlinePlayerName = (side, idx, val) => {
    const nextPlayers = [...teams[side].players];
    nextPlayers[idx] = val;
    emit('match:update', {
      [side]: { ...teams[side], players: nextPlayers }
    });
  };

  const cyclePlayerRole = (side, idx) => {
    const currentRoles = Array.from(
      { length: 5 },
      (_, i) => teams[side].roles?.[i] || DEFAULT_PLAYER_ROLES[i]
    );
    currentRoles[idx] = getNextRole(currentRoles[idx]);
    emit('match:update', {
      [side]: { ...teams[side], roles: currentRoles }
    });
  };

  const handleSwapClick = (side, idx) => {
    if (!swapSource || swapSource.side !== side) {
      setSwapSource({ side, index: idx });
      return;
    }
    if (swapSource.index === idx) {
      setSwapSource(null);
      return;
    }
    emit('draft:swapPicks', {
      side,
      fromIndex: swapSource.index,
      toIndex: idx
    });
    setSwapSource(null);
  };

  const handleResetDraftClick = async () => {
    const ok = await confirm({
      title: 'Reset Seluruh Ban & Pick Draft?',
      message:
        'Semua hero yang sudah di-Ban dan di-Pick oleh kedua tim akan dikosongkan kembali ke Ban 1.',
      confirmText: 'Ya, Reset Draft',
      variant: 'reset'
    });
    if (!ok) return;
    emit('draft:resetDraft');
    setSwapSource(null);
    setSearch('');
  };

  const renderTeamCard = (side) => {
    const isBlue = side === 'blue';
    const team = teams[side];
    const sideAccent = isBlue ? state.theme.blueColor || '#38bdf8' : state.theme.redColor || '#fb7185';

    return (
      <div className="admin-bg-surface border border-white/[0.09] p-3.5 flex flex-col gap-3">
        {/* Team Header */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.08]">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-2.5 h-2.5 shrink-0"
              style={{ backgroundColor: sideAccent }}
            />
            <span className="font-bold text-white text-xs uppercase tracking-wider truncate">
              {team.name}
            </span>
          </div>
          <span
            className="font-mono text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 bg-white/[0.05]"
            style={{ color: sideAccent }}
          >
            {isBlue ? 'BLUE SIDE' : 'RED SIDE'}
          </span>
        </div>

        {/* Bans Row */}
        <div>
          <div className="font-mono text-[9.5px] uppercase tracking-wider text-white/40 mb-1.5">
            BANS ({maxBans})
          </div>
          <div className={`grid gap-1.5 ${maxBans === 3 ? 'grid-cols-3' : 'grid-cols-5'}`}>
            {Array.from({ length: maxBans }, (_, idx) => {
              const heroId = team.bans[idx];
              const hero = heroId ? heroMap.get(heroId) : null;
              const isTarget =
                activeTarget &&
                activeTarget.side === side &&
                activeTarget.type === 'ban' &&
                activeTarget.index === idx;

              return (
                <div
                  key={idx}
                  onClick={() =>
                    emit('draft:selectSlot', { side, type: 'ban', index: idx })
                  }
                  className={`group relative aspect-square overflow-hidden cursor-pointer flex items-center justify-center border transition admin-bg-canvas ${
                    isTarget ? 'border-2' : 'border-white/[0.1] hover:border-white/30'
                  }`}
                  style={
                    isTarget
                      ? { borderColor: sideAccent, boxShadow: `0 0 12px ${sideAccent}55` }
                      : undefined
                  }
                  title={hero ? `Ban ${idx + 1}: ${hero.name} (klik untuk ubah)` : `Pilih Ban ${idx + 1}`}
                >
                  {hero ? (
                    <>
                      <img
                        src={hero.icon}
                        alt={hero.name}
                        className="w-full h-full object-cover grayscale opacity-80"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          emit('draft:clearSlot', { side, type: 'ban', index: idx });
                        }}
                        className="absolute top-0.5 right-0.5 w-4 h-4 bg-black/90 text-rose-300 hover:text-white opacity-0 group-hover:opacity-100 flex items-center justify-center transition"
                        title="Hapus Ban"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </>
                  ) : (
                    <span
                      className="font-mono text-[10px] font-bold"
                      style={{ color: isTarget ? sideAccent : 'rgba(255,255,255,0.3)' }}
                    >
                      B{idx + 1}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 5 Pick Slots */}
        <div className="space-y-1.5">
          <div className="font-mono text-[9.5px] uppercase tracking-wider text-white/40">
            PICKS (5 HERO)
          </div>
          {Array.from({ length: 5 }, (_, idx) => {
            const heroId = team.picks[idx];
            const hero = heroId ? heroMap.get(heroId) : null;
            const slotRole = team.roles?.[idx] || DEFAULT_PLAYER_ROLES[idx] || 'exp';
            const roleMeta = getRoleMeta(slotRole);
            const isTarget =
              activeTarget &&
              activeTarget.side === side &&
              activeTarget.type === 'pick' &&
              activeTarget.index === idx;
            const isSwapOrigin =
              swapSource?.side === side && swapSource?.index === idx;
            const isSwapCandidate =
              swapSource?.side === side && swapSource?.index !== idx;

            return (
              <div
                key={idx}
                className={`p-2 border transition flex items-center gap-2.5 ${
                  isSwapOrigin
                    ? 'bg-[#d4b675]/20 border-[#d4b675]'
                    : isSwapCandidate
                      ? 'bg-[#12a859]/10 border-dashed border-[#25c471]/70 cursor-pointer'
                      : isTarget
                        ? 'admin-bg-raised border-2'
                        : 'admin-bg-canvas border-white/[0.08] hover:border-white/20'
                }`}
                style={
                  isTarget && !isSwapOrigin && !isSwapCandidate
                    ? { borderColor: sideAccent, boxShadow: `0 0 12px ${sideAccent}30` }
                    : undefined
                }
                onClick={isSwapCandidate ? () => handleSwapClick(side, idx) : undefined}
              >
                {/* Hero Avatar / Clear */}
                <div
                  onClick={(e) => {
                    if (isSwapCandidate) return;
                    e.stopPropagation();
                    emit('draft:selectSlot', { side, type: 'pick', index: idx });
                  }}
                  className="group relative w-10 h-10 admin-bg-raised border border-white/10 overflow-hidden shrink-0 cursor-pointer flex items-center justify-center"
                >
                  {hero ? (
                    <>
                      <img
                        src={hero.icon}
                        alt={hero.name}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          emit('draft:clearSlot', { side, type: 'pick', index: idx });
                        }}
                        className="absolute inset-0 bg-black/80 text-rose-300 opacity-0 group-hover:opacity-100 flex items-center justify-center transition"
                        title="Hapus Hero ini"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <RoleIcon role={slotRole} className="w-5 h-5 text-white/60" />
                  )}
                </div>

                {/* Player Name & Hero Label */}
                <div className="flex-1 min-w-0">
                  <input
                    type="text"
                    value={team.players[idx] || ''}
                    onChange={(e) => updateInlinePlayerName(side, idx, e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                    placeholder={`Player ${idx + 1}`}
                    className="w-full bg-transparent text-xs font-semibold text-white focus:outline-none focus:bg-white/[0.07] px-1 py-0.5 truncate"
                  />
                  <div
                    onClick={(e) => {
                      if (isSwapCandidate) return;
                      e.stopPropagation();
                      emit('draft:selectSlot', { side, type: 'pick', index: idx });
                    }}
                    className="px-1 text-[11px] truncate cursor-pointer"
                  >
                    {hero ? (
                      <span className="text-[#4be392] font-semibold">{hero.name}</span>
                    ) : isTarget ? (
                      <span style={{ color: sideAccent }} className="font-bold">
                        ● Klik hero di bawah...
                      </span>
                    ) : (
                      <span className="text-white/40">{roleMeta.label}</span>
                    )}
                  </div>
                </div>

                {/* Role Cycle Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    cyclePlayerRole(side, idx);
                  }}
                  className="px-2 py-1 bg-white/[0.06] hover:bg-white/[0.14] text-white/85 font-mono text-[10px] font-bold shrink-0"
                  title="Klik untuk ganti role"
                >
                  {roleMeta.short}
                </button>

                {/* Swap Hero Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSwapClick(side, idx);
                  }}
                  className={`p-1.5 transition shrink-0 ${
                    isSwapOrigin
                      ? 'bg-[#d4b675] text-[#080a09]'
                      : isSwapCandidate
                        ? 'bg-[#25c471] text-[#080a09]'
                        : 'bg-white/[0.05] text-white/50 hover:text-white'
                  }`}
                  title={isSwapOrigin ? 'Batal tukar' : isSwapCandidate ? 'Tukar ke slot ini' : 'Tukar hero antar pemain'}
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-3.5">
      {/* Post-Draft Complete Quick Lineup Banner */}
      {isDraftComplete && (
        <div className="border border-[#25c471]/55 bg-[#0e2017] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-[#4be392] shrink-0" />
            <div>
              <div className="font-mono text-[11px] font-black uppercase tracking-wider text-[#4be392]">
                DRAFT PICK SELESAI · SIAP TAMPILKAN LINEUP
              </div>
              <p className="text-xs text-white/70">
                Swap hero jika diperlukan, lalu tampilkan Lineup 1 Tim atau Full 2 Tim ke OBS.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                emit('broadcast:update', { lineup: { mode: 'blue' } });
                emit('broadcast:setScene', { scene: 'lineup', withStinger: true });
              }}
              className="px-3 py-1.5 bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-xs font-bold text-white"
            >
              Lineup {teams.blue.shortName || 'Blue'}
            </button>
            <button
              type="button"
              onClick={() => {
                emit('broadcast:update', { lineup: { mode: 'red' } });
                emit('broadcast:setScene', { scene: 'lineup', withStinger: true });
              }}
              className="px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/50 text-xs font-bold text-white"
            >
              Lineup {teams.red.shortName || 'Red'}
            </button>
            <button
              type="button"
              onClick={() => {
                emit('broadcast:update', { lineup: { mode: 'both' } });
                emit('broadcast:setScene', { scene: 'lineup', withStinger: true });
              }}
              className="px-3.5 py-1.5 bg-[#25c471] hover:bg-[#34d982] text-[#070a08] text-xs font-extrabold"
            >
              Full 2 Tim →
            </button>
          </div>
        </div>
      )}

      {/* Active Swap Mode Helper Banner */}
      {swapSource && (
        <div className="bg-[#231d0f] border border-[#d4b675]/60 px-4 py-2.5 flex items-center justify-between gap-3">
          <span className="text-xs text-[#f5e3b0]">
            Mode Swap aktif: Klik slot tujuan di tim{' '}
            <strong className="uppercase">{swapSource.side}</strong> untuk menukar hero.
          </span>
          <button
            type="button"
            onClick={() => setSwapSource(null)}
            className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-xs font-semibold text-white"
          >
            Batal (Esc)
          </button>
        </div>
      )}

      {/* Top Draft Command Bar */}
      <div className="admin-bg-surface border border-white/[0.09] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Active Turn Pill */}
          <div
            className="px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 border"
            style={{
              backgroundColor: activeTarget
                ? activeTarget.side === 'blue'
                  ? 'rgba(56,189,248,0.16)'
                  : 'rgba(251,113,133,0.16)'
                : 'rgba(37,196,113,0.16)',
              borderColor: activeTarget
                ? activeTarget.side === 'blue'
                  ? state.theme.blueColor || '#38bdf8'
                  : state.theme.redColor || '#fb7185'
                : '#25c471',
              color: '#ffffff'
            }}
          >
            <span className="w-2 h-2 bg-current animate-pulse" />
            <span>
              {isDraftComplete
                ? 'Draft Selesai · Fase Swap'
                : activeTarget
                  ? `${activeTarget.isManual ? 'Edit Manual: ' : 'Giliran: '}${activeTarget.label}`
                  : 'Siap'}
            </span>
            <span className="font-mono text-[10px] opacity-70 pl-1 border-l border-white/20">
              {completedSteps}/{seq.length}
            </span>
          </div>

          {activeTarget?.isManual && (
            <button
              type="button"
              onClick={() => emit('draft:selectSlot', null)}
              className="px-2.5 py-1 bg-white/[0.07] hover:bg-white/[0.14] text-[11px] font-semibold text-[#d4b675]"
            >
              Kembali ke Urutan Otomatis
            </button>
          )}

          {selectionMode === 'preview' && previewHero && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => emit('draft:lockPreview')}
                className="inline-flex items-center gap-1.5 bg-[#25c471] hover:bg-[#34d982] text-[#070a08] text-xs font-extrabold px-3.5 py-1.5 transition"
              >
                <Lock className="w-3.5 h-3.5" />
                LOCK: {previewHero.name}
              </button>
              <button
                type="button"
                onClick={() => emit('draft:cancelPreview')}
                className="p-1.5 bg-white/[0.07] text-white/65 hover:text-white"
                title="Batal preview"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Quick Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center admin-bg-canvas border border-white/10 p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => emit('draft:setConfig', { selectionMode: 'instant' })}
              className={`px-2.5 py-1 transition ${
                selectionMode === 'instant'
                  ? 'bg-[#25c471] text-[#070a08] font-bold'
                  : 'text-white/55 hover:text-white'
              }`}
              title="1 klik langsung mengunci hero"
            >
              1-Klik Instant
            </button>
            <button
              type="button"
              onClick={() => emit('draft:setConfig', { selectionMode: 'preview' })}
              className={`px-2.5 py-1 transition ${
                selectionMode === 'preview'
                  ? 'bg-[#d4b675] text-[#070a08] font-bold'
                  : 'text-white/55 hover:text-white'
              }`}
              title="Klik hero untuk preview dulu lalu klik LOCK"
            >
              Preview + Lock
            </button>
          </div>

          <div className="flex items-center admin-bg-canvas border border-white/10 p-0.5 text-[11px] font-mono">
            {[5, 3].map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => emit('draft:setConfig', { banMode: b })}
                className={`px-2 py-1 transition ${
                  Number(banMode) === b
                    ? 'bg-white/15 text-white font-bold'
                    : 'text-white/45 hover:text-white'
                }`}
              >
                {b} Ban
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 admin-bg-canvas border border-white/10 px-2.5 py-1 text-[11px]">
            <button
              type="button"
              onClick={() => emit('timer:action', { enabled: !timer?.enabled })}
              className={`inline-flex items-center gap-1 font-bold ${
                timer?.enabled ? 'text-[#4be392]' : 'text-white/45'
              }`}
            >
              <Timer className="w-3.5 h-3.5" />
              <span className="tabular-nums">
                {timer?.enabled ? `${String(remainingSec).padStart(2, '0')}s` : 'Timer Off'}
              </span>
            </button>
            {timer?.enabled && (
              <button
                type="button"
                onClick={() => emit('timer:action', { action: 'togglePause' })}
                className="p-0.5 text-white/55 hover:text-white"
              >
                {timer.paused ? (
                  <Play className="w-3 h-3 text-[#4be392]" />
                ) : (
                  <Pause className="w-3 h-3" />
                )}
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={!state.canUndo}
            onClick={() => emit('draft:undo')}
            className="inline-flex items-center gap-1 bg-white/[0.06] hover:bg-white/[0.12] disabled:opacity-30 text-white text-xs font-semibold px-2.5 py-1.5 border border-white/10"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Undo
          </button>

          <button
            type="button"
            onClick={() => emit('draft:swapSides')}
            className="inline-flex items-center gap-1 bg-white/[0.06] hover:bg-white/[0.12] text-white text-xs font-semibold px-2.5 py-1.5 border border-white/10"
            title="Tukar Sisi Blue ↔ Red"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            Tukar Side
          </button>

          <button
            type="button"
            onClick={handleResetDraftClick}
            className="inline-flex items-center gap-1 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-400/45 text-xs font-bold px-2.5 py-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Draft
          </button>
        </div>
      </div>

      {/* ROW 1: SIDE-BY-SIDE SPACIOUS BLUE & RED TEAM BOARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {renderTeamCard('blue')}
        {renderTeamCard('red')}
      </div>

      {/* ROW 2: FULL-WIDTH FAST HERO PICKER */}
      <div className="admin-bg-surface border border-white/[0.09] p-4 space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-white/45 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && search.trim() && activeTarget) {
                  const firstAvail = filteredHeroes.find((h) => !usedHeroes.has(h.id));
                  if (firstAvail) {
                    emit('draft:clickHero', { heroId: firstAvail.id });
                    setSearch('');
                  }
                } else if (e.key === 'Escape') {
                  setSearch('');
                }
              }}
              placeholder='Ketik nama hero lalu tekan Enter (shortcut "/")...'
              className="w-full admin-bg-canvas border border-white/15 pl-9 pr-8 py-2 text-xs text-white focus:outline-none focus:border-[#25c471]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 sm:pb-0">
            {ROLE_FILTERS.map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setRoleFilter(role)}
                className={`px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap transition border ${
                  roleFilter === role
                    ? 'bg-[#25c471] border-[#25c471] text-[#070a08] font-bold'
                    : 'admin-bg-canvas border-white/10 text-white/60 hover:text-white'
                }`}
              >
                {role}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-5 sm:grid-cols-7 md:grid-cols-9 lg:grid-cols-10 gap-1.5 max-h-[340px] overflow-y-auto pr-1">
          {filteredHeroes.map((hero) => {
            const isUsed = usedHeroes.has(hero.id);
            const isPreviewed = previewHeroId === hero.id;
            const disabled = isUsed || !activeTarget;

            return (
              <button
                key={hero.id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  emit('draft:clickHero', { heroId: hero.id });
                  if (selectionMode === 'instant' && search) {
                    setSearch('');
                  }
                }}
                className={`group relative p-1.5 flex flex-col items-center gap-1 border transition text-center ${
                  isUsed
                    ? 'admin-bg-canvas border-transparent opacity-25 cursor-not-allowed'
                    : isPreviewed
                      ? 'bg-[#d4b675]/25 border-[#d4b675]'
                      : !activeTarget
                        ? 'admin-bg-canvas border-white/[0.08] opacity-50 cursor-not-allowed'
                        : 'admin-bg-canvas border-white/[0.08] hover:border-[#25c471] hover:bg-[#122019] cursor-pointer'
                }`}
              >
                <div className="relative w-12 h-12 overflow-hidden admin-bg-canvas">
                  <img
                    src={hero.icon}
                    alt={hero.name}
                    loading="lazy"
                    className={`w-full h-full object-cover transition-transform duration-150 ${
                      isUsed ? 'grayscale' : 'group-hover:scale-105'
                    }`}
                  />
                </div>
                <span
                  className={`text-[10px] font-semibold truncate w-full leading-tight ${
                    isPreviewed ? 'text-[#f5e3b0]' : 'text-white/80'
                  }`}
                >
                  {hero.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
