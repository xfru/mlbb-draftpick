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
 Lock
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
 }
 };
 window.addEventListener('keydown', onKeyDown);
 return () => window.removeEventListener('keydown', onKeyDown);
 }, []);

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
 message: 'Semua hero yang sudah di-Ban dan di-Pick oleh kedua tim akan dikosongkan kembali ke awal fase Draft.',
 confirmText: 'Ya, Reset Draft',
 variant: 'reset'
 });
 if (!ok) return;
 emit('draft:resetDraft');
 setSwapSource(null);
 };

 const renderTeamColumn = (side) => {
 const isBlue = side === 'blue';
 const team = teams[side];
 const sideAccent = isBlue ? state.theme.blueColor : state.theme.redColor;

 return (
 <div className="bg-[#0f1311] border border-white/[0.09] rounded-[4px] p-3.5 flex flex-col gap-3">
 <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.09]">
 <div className="flex items-center gap-2 min-w-0">
 <span
 className="w-2 h-2 rounded-full shrink-0"
 style={{ backgroundColor: sideAccent }}
 />
 <span className="font-bold text-white text-xs uppercase tracking-wider truncate">
 {team.name}
 </span>
 </div>
 <span className="text-[10px] font-bold uppercase text-white/45">
 {isBlue ? 'BLUE' : 'RED'}
 </span>
 </div>

 {/* Bans */}
 <div className="grid grid-cols-5 gap-1.5">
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
 className={`group relative aspect-square rounded-[4px] overflow-hidden cursor-pointer flex items-center justify-center border transition bg-[#080a09] ${
 isTarget
 ? 'border-[#d4b675]/50'
 : 'border-white/[0.09] hover:border-white/25'
 }`}
 style={
 isTarget
 ? { borderColor: sideAccent, boxShadow: `0 0 12px ${sideAccent}55` }
 : undefined
 }
 >
 {hero ? (
 <>
 <img
 src={hero.icon}
 alt={hero.name}
 className="w-full h-full object-cover grayscale"
 />
 <button
 type="button"
 onClick={(e) => {
 e.stopPropagation();
 emit('draft:clearSlot', { side, type: 'ban', index: idx });
 }}
 className="absolute top-0.5 right-0.5 w-4 h-4 rounded bg-[#080a09] text-[#d4b675] opacity-0 group-hover:opacity-100 flex items-center justify-center transition"
 >
 <X className="w-2.5 h-2.5" />
 </button>
 </>
 ) : (
 <span className="text-[10px] font-bold text-stone-600">
 B{idx + 1}
 </span>
 )}
 </div>
 );
 })}
 </div>

 {/* 5 Pick Slots */}
 <div className="space-y-1.5">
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
 className={`rounded-[4px] p-2 bg-[#080a09] border transition flex items-center gap-2 ${
 isSwapOrigin
 ? 'border-[#d4b675]/50 bg-white'
 : isSwapCandidate
 ? 'border-dashed border-[#d4b675]/50 hover:border-[#d4b675]/50'
 : isTarget
 ? 'border-[#d4b675]/50'
 : 'border-white/[0.09] hover:border-white/[0.09]'
 }`}
 style={
 isTarget
 ? {
 borderColor: sideAccent,
 boxShadow: `0 0 12px ${sideAccent}30`
 }
 : undefined
 }
 >
 <div
 onClick={() =>
 emit('draft:selectSlot', { side, type: 'pick', index: idx })
 }
 className="group relative w-10 h-10 rounded-[4px] bg-[#18181c] border border-white/[0.09] overflow-hidden shrink-0 cursor-pointer flex items-center justify-center"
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
 className="absolute inset-0 bg-[#080a09] text-[#d4b675] opacity-0 group-hover:opacity-100 flex items-center justify-center transition"
 >
 <X className="w-4 h-4" />
 </button>
 </>
 ) : (
 <RoleIcon role={slotRole} className="w-5 h-5 text-[#f3f3f1]/75" />
 )}
 </div>

 <div className="flex-1 min-w-0">
 <input
 type="text"
 value={team.players[idx] || ''}
 onChange={(e) =>
 updateInlinePlayerName(side, idx, e.target.value)
 }
 placeholder={`Player ${idx + 1}`}
 className="w-full bg-transparent text-xs font-semibold text-white focus:outline-none focus:bg-white/[0.05] rounded px-1 py-0.5 truncate"
 />
 <div
 onClick={() =>
 emit('draft:selectSlot', { side, type: 'pick', index: idx })
 }
 className="px-1 text-[10.5px] text-white/45 truncate cursor-pointer"
 >
 {hero ? (
 <span className="text-[#f3f3f1] font-medium">{hero.name}</span>
 ) : isTarget ? (
 <span style={{ color: sideAccent }} className="font-semibold">
 • Memilih...
 </span>
 ) : (
 <span>{roleMeta.label}</span>
 )}
 </div>
 </div>

 <button
 type="button"
 onClick={() => cyclePlayerRole(side, idx)}
 className="px-1.5 py-1 rounded-[12px] bg-white/[0.04] hover:bg-white/[0.09] text-[#f3f3f1] text-[10px] font-bold shrink-0"
 >
 {roleMeta.short}
 </button>

 <button
 type="button"
 onClick={() => handleSwapClick(side, idx)}
 className={`p-1.5 rounded-[12px] text-[10px] font-bold transition shrink-0 ${
 isSwapOrigin
 ? 'bg-white text-[#09090b]'
 : isSwapCandidate
 ? 'bg-white text-[#f3f3f1] hover:bg-white hover:text-[#09090b]'
 : 'bg-white/[0.04] text-white/45 hover:text-white'
 }`}
 title="Tukar Hero (Swap)"
 >
 <ArrowLeftRight className="w-3 h-3" />
 </button>
 </div>
 );
 })}
 </div>
 </div>
 );
 };

 return (
 <div className="space-y-3">
 {/* Post-Draft Final Lineup Prompt Banner (appears automatically when all picks finish!) */}
 {isDraftComplete && (
 <div
 className="rounded-[16px] border border-[#38b877]/55 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
 style={{
 background:
 'radial-gradient(120% 100% at 50% 100%, rgba(29,138,82,0.32) 0%, rgba(200,171,106,0.18) 55%, rgba(15,19,17,0.96) 100%)'
 }}
 >
 <div>
 <div className="font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#4be392]">
 DRAFT PICK SELESAI · SIAP TAMPILKAN SUSUNAN HERO
 </div>
 <p className="text-xs text-white/75 mt-0.5">
 Tampilkan layar utama susunan hero (1 Tim penuh atau Full 2 Tim lengkap dengan nama tim &amp; 10 hero):
 </p>
 </div>

 <div className="flex flex-wrap items-center gap-2">
 <button
 type="button"
 onClick={() => {
 emit('broadcast:update', { lineup: { mode: 'blue' } });
 emit('broadcast:setScene', { scene: 'lineup', withStinger: true });
 }}
 className="px-3.5 py-1.5 rounded-full bg-[#12a859]/25 hover:bg-[#25c471] border border-[#25c471]/60 text-xs font-bold text-white hover:text-[#07100c] transition"
 >
 1 Tim: {teams.blue.shortName || teams.blue.name}
 </button>
 <button
 type="button"
 onClick={() => {
 emit('broadcast:update', { lineup: { mode: 'red' } });
 emit('broadcast:setScene', { scene: 'lineup', withStinger: true });
 }}
 className="px-3.5 py-1.5 rounded-full bg-[#c8ab6a]/25 hover:bg-[#d4b675] border border-[#d4b675]/60 text-xs font-bold text-white hover:text-[#07100c] transition"
 >
 1 Tim: {teams.red.shortName || teams.red.name}
 </button>
 <button
 type="button"
 onClick={() => {
 emit('broadcast:update', { lineup: { mode: 'both' } });
 emit('broadcast:setScene', { scene: 'lineup', withStinger: true });
 }}
 className="px-4 py-1.5 rounded-full bg-white hover:bg-[#d4b675] text-[#080a09] text-xs font-extrabold transition"
 >
 Full 2 Tim (10 Hero) →
 </button>
 </div>
 </div>
 )}

 {/* Compact Draft Action Bar */}
 <div className="bg-[#0f1311] border border-white/[0.09] rounded-[4px] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
 <div className="flex items-center gap-2.5">
 <div
 className="px-3 py-1 rounded-[4px] text-[11px] font-bold uppercase tracking-wider flex items-center gap-2 border"
 style={{
 backgroundColor: 'rgba(214,189,124,0.1)',
 borderColor: activeTarget
 ? activeTarget.side === 'blue'
 ? state.theme.blueColor
 : state.theme.redColor
 : '#10b981',
 color: '#f5f5f4'
 }}
 >
 <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
 <span>
 {isDraftComplete
 ? 'Draft Selesai • Fase Swap'
 : activeTarget
 ? `${activeTarget.isManual ? 'Edit: ' : ''}${activeTarget.label}`
 : 'Siap'}
 </span>
 </div>

 {activeTarget?.isManual && (
 <button
 type="button"
 onClick={() => emit('draft:selectSlot', null)}
 className="text-[11px] text-white/45 hover:text-white underline"
 >
 Otomatis
 </button>
 )}

 {selectionMode === 'preview' && previewHero && (
 <div className="flex items-center gap-1.5">
 <button
 type="button"
 onClick={() => emit('draft:lockPreview')}
 className="inline-flex items-center gap-1.5 bg-white hover:bg-white text-[#080a09] text-xs font-bold px-3.5 py-1 rounded-[4px] transition"
 >
 <Lock className="w-3 h-3" />
 LOCK: {previewHero.name}
 </button>
 <button
 type="button"
 onClick={() => emit('draft:cancelPreview')}
 className="p-1 rounded bg-white/[0.06] text-white/45 hover:text-white"
 >
 <X className="w-3.5 h-3.5" />
 </button>
 </div>
 )}
 </div>

 <div className="flex flex-wrap items-center gap-1.5">
 <div className="flex items-center bg-[#080a09] border border-white/[0.09] rounded-[4px] p-0.5 text-[11px]">
 <button
 type="button"
 onClick={() => emit('draft:setConfig', { selectionMode: 'instant' })}
 className={`px-2 py-1 rounded-[12px] transition ${
 selectionMode === 'instant'
 ? 'bg-white text-[#09090b] font-bold'
 : 'text-white/45 hover:text-white'
 }`}
 >
 Instant
 </button>
 <button
 type="button"
 onClick={() => emit('draft:setConfig', { selectionMode: 'preview' })}
 className={`px-2 py-1 rounded-[12px] transition ${
 selectionMode === 'preview'
 ? 'bg-white text-[#09090b] font-bold'
 : 'text-white/45 hover:text-white'
 }`}
 >
 Preview
 </button>
 </div>

 <div className="flex items-center bg-[#080a09] border border-white/[0.09] rounded-[4px] p-0.5 text-[11px]">
 {[5, 3].map((b) => (
 <button
 key={b}
 type="button"
 onClick={() => emit('draft:setConfig', { banMode: b })}
 className={`px-2 py-1 rounded-[12px] transition ${
 Number(banMode) === b
 ? 'bg-white/[0.12] text-white font-bold'
 : 'text-white/45 hover:text-[#f3f3f1]'
 }`}
 >
 {b}B
 </button>
 ))}
 </div>

 <div className="flex items-center gap-1 bg-[#080a09] border border-white/[0.09] rounded-[4px] px-2 py-1 text-[11px]">
 <button
 type="button"
 onClick={() => emit('timer:action', { enabled: !timer?.enabled })}
 className={`inline-flex items-center gap-1 font-bold ${
 timer?.enabled ? 'text-[#25c471]' : 'text-white/45'
 }`}
 >
 <Timer className="w-3.5 h-3.5" />
 <span className="tabular-nums">
 {timer?.enabled ? `${String(remainingSec).padStart(2, '0')}s` : 'Off'}
 </span>
 </button>
 {timer?.enabled && (
 <button
 type="button"
 onClick={() => emit('timer:action', { action: 'togglePause' })}
 className="p-0.5 text-white/45 hover:text-white"
 >
 {timer.paused ? (
 <Play className="w-3 h-3 text-[#25c471]" />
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
 className="inline-flex items-center gap-1 bg-white/[0.04] hover:bg-white/[0.08] disabled:opacity-30 text-[#f3f3f1] text-xs font-medium px-2.5 py-1.5 rounded-[4px] transition"
 >
 <Undo2 className="w-3.5 h-3.5" />
 <span>Undo</span>
 </button>

 <button
 type="button"
 onClick={() => emit('draft:swapSides')}
 className="p-1.5 rounded-[4px] bg-white/[0.04] hover:bg-white/[0.08] text-[#f3f3f1]"
 title="Tukar Side (Blue ↔ Red)"
 >
 <ArrowLeftRight className="w-3.5 h-3.5" />
 </button>

 <button
 type="button"
 onClick={handleResetDraftClick}
 className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-[4px] transition bg-[#080a09] hover:bg-white/[0.08] text-[#d4b675] border border-[#d4b675]/70"
 >
 <RotateCcw className="w-3.5 h-3.5" />
 <span>Reset</span>
 </button>
 </div>
 </div>

 {/* 3-Column Draft Grid */}
 <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
 <div className="xl:col-span-3">{renderTeamColumn('blue')}</div>

 <div className="xl:col-span-6 bg-[#0f1311] border border-white/[0.09] rounded-[4px] p-3.5 flex flex-col gap-3">
 <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
 <div className="relative flex-1">
 <Search className="w-3.5 h-3.5 text-white/45 absolute left-3 top-1/2 -translate-y-1/2" />
 <input
 ref={searchInputRef}
 type="text"
 value={search}
 onChange={(e) => setSearch(e.target.value)}
 onKeyDown={(e) => {
 if (e.key === 'Enter' && filteredHeroes.length === 1) {
 const only = filteredHeroes[0];
 if (!usedHeroes.has(only.id) && activeTarget) {
 emit('draft:clickHero', { heroId: only.id });
 setSearch('');
 }
 } else if (e.key === 'Escape') {
 setSearch('');
 }
 }}
 placeholder='Cari hero (tekan "/")...'
 className="w-full bg-[#080a09] border border-white/[0.09] rounded-[4px] pl-8 pr-7 py-1.5 text-xs text-white focus:outline-none focus:border-[#d4b675]/50"
 />
 {search && (
 <button
 type="button"
 onClick={() => setSearch('')}
 className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/45 hover:text-white"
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
 className={`px-2 py-1 rounded-[4px] text-[10.5px] font-semibold whitespace-nowrap transition ${
 roleFilter === role
 ? 'bg-white text-[#09090b]'
 : 'bg-[#080a09] text-white/45 hover:text-white'
 }`}
 >
 {role}
 </button>
 ))}
 </div>
 </div>

 <div className="grid grid-cols-5 sm:grid-cols-7 md:grid-cols-8 gap-1.5 max-h-[420px] overflow-y-auto pr-1">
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
 className={`group relative rounded-[4px] p-1 flex flex-col items-center gap-1 border transition text-center ${
 isUsed
 ? 'bg-[#080a09] border-transparent opacity-30 cursor-not-allowed'
 : isPreviewed
 ? 'bg-white border-[#d4b675]/50'
 : !activeTarget
 ? 'bg-[#080a09] border-white/[0.09] opacity-55 cursor-not-allowed'
 : 'bg-[#080a09] border-white/[0.09] hover:border-[#d4b675]/50 hover:bg-white/[0.04] cursor-pointer'
 }`}
 >
 <div className="relative w-12 h-12 rounded-[4px] overflow-hidden bg-[#080a09]">
 <img
 src={hero.icon}
 alt={hero.name}
 loading="lazy"
 className={`w-full h-full object-cover transition-transform duration-200 ${
 isUsed ? 'grayscale' : 'group-hover:scale-105'
 }`}
 />
 </div>
 <span className="text-[10px] font-medium text-white/70 truncate w-full leading-tight">
 {hero.name}
 </span>
 </button>
 );
 })}
 </div>
 </div>

 <div className="xl:col-span-3">{renderTeamColumn('red')}</div>
 </div>
 </div>
 );
}

