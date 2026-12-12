import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Dices, Shuffle, RotateCcw, Tv, CheckCircle2, Trophy, Sparkles } from 'lucide-react';
import {
  computeGroupStandings,
  generateRoundRobinMatches,
  generatePlayoffBracket,
  shuffleArray
} from '../../shared/tournamentEngine.js';
import { playBroadcastSfx } from '../utils/sfx.js';

export default function StageRouletteDrawPanel({
  tournament,
  state,
  emit,
  onSavePatch,
  onFinishTab
}) {
  const [mode, setMode] = useState('runnerup'); // 'runnerup' | 'playoff'
  const [spinning, setSpinning] = useState(false);
  const [reelIdx, setReelIdx] = useState(0);
  const [lastPicked, setLastPicked] = useState(null);
  const timerRef = useRef(null);

  const groups = tournament?.groups || [];
  const qualGroups = tournament?.qualGroups || [];
  const participants = tournament?.participants || [];
  const teamMap = useMemo(() => {
    const m = new Map();
    participants.forEach((t) => m.set(t.id, t));
    return m;
  }, [participants]);

  // Compute 6 Group Winners & 6 Runner-Ups dynamically from live Group Standings
  const { groupWinnersRanked, runnerUpIds, qualWinnerIds } = useMemo(() => {
    const winners = [];
    const runners = [];
    groups.forEach((g) => {
      const st = computeGroupStandings(g);
      if (st[0]?.teamId && st[0].points > 0) {
        winners.push({
          teamId: st[0].teamId,
          points: st[0].points,
          winDurationSec: st[0].winDurationSec || 99999,
          groupName: g.name
        });
      }
      if (st[1]?.teamId && st[1].points > 0) {
        runners.push(st[1].teamId);
      }
    });
    // Sort Group Winners by Points desc, then Fastest Win Duration asc for Pot 1 seeding
    winners.sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      return a.winDurationSec - b.winDurationSec;
    });

    const qWinners = [];
    qualGroups.forEach((qg) => {
      const st = computeGroupStandings(qg);
      if (st[0]?.teamId && st[0].points > 0) {
        qWinners.push(st[0].teamId);
      }
    });

    return {
      groupWinnersRanked: winners,
      runnerUpIds: runners,
      qualWinnerIds: qWinners
    };
  }, [groups, qualGroups]);

  // Runner-Up Draw state: 2 groups (3 teams each)
  const [qualDraft, setQualDraft] = useState(() => [
    { id: 'qual-1', name: 'QUAL GROUP 1', teamIds: [] },
    { id: 'qual-2', name: 'QUAL GROUP 2', teamIds: [] }
  ]);

  // Playoff 2-Pot Draw state: 4 UB QF matches (Blue = Pot 1, Red = Pot 2)
  const [qfSlots, setQfSlots] = useState(() => [
    { id: 'ub-qf1', label: 'UB QF 1', blueId: null, redId: null },
    { id: 'ub-qf2', label: 'UB QF 2', blueId: null, redId: null },
    { id: 'ub-qf3', label: 'UB QF 3', blueId: null, redId: null },
    { id: 'ub-qf4', label: 'UB QF 4', blueId: null, redId: null }
  ]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Pot 1 = Top 4 Group Winners; Pot 2 = Remaining 2 Group Winners + 2 Runner-Up Qual Winners
  const pot1Ids = useMemo(() => groupWinnersRanked.slice(0, 4).map((w) => w.teamId), [groupWinnersRanked]);
  const pot2Ids = useMemo(
    () => [...groupWinnersRanked.slice(4, 6).map((w) => w.teamId), ...qualWinnerIds],
    [groupWinnersRanked, qualWinnerIds]
  );

  // Remaining pool for active mode
  const { remainingIds, nextTargetLabel, nextSlotInfo, isComplete } = useMemo(() => {
    if (mode === 'runnerup') {
      const assigned = new Set(qualDraft.flatMap((g) => g.teamIds));
      const rem = runnerUpIds.filter((id) => !assigned.has(id));
      const targetIdx = qualDraft[0].teamIds.length <= qualDraft[1].teamIds.length ? 0 : 1;
      return {
        remainingIds: rem,
        nextTargetLabel: qualDraft[targetIdx].name,
        nextSlotInfo: { type: 'qual', groupIdx: targetIdx },
        isComplete: rem.length === 0 && runnerUpIds.length >= 2
      };
    }

    // Playoff 2-Pot mode: fill all Pot 1 (blueId) first, then Pot 2 (redId)
    const assignedBlue = new Set(qfSlots.map((q) => q.blueId).filter(Boolean));
    const remPot1 = pot1Ids.filter((id) => !assignedBlue.has(id));
    if (remPot1.length > 0) {
      const nextQfIdx = qfSlots.findIndex((q) => !q.blueId);
      return {
        remainingIds: remPot1,
        nextTargetLabel: `${qfSlots[nextQfIdx]?.label || 'UB QF'} · POT 1 (BLUE)`,
        nextSlotInfo: { type: 'qf', qfIdx: nextQfIdx, side: 'blueId' },
        isComplete: false
      };
    }

    const assignedRed = new Set(qfSlots.map((q) => q.redId).filter(Boolean));
    const remPot2 = pot2Ids.filter((id) => !assignedRed.has(id));
    const nextQfIdx = qfSlots.findIndex((q) => !q.redId);
    return {
      remainingIds: remPot2,
      nextTargetLabel:
        nextQfIdx >= 0 ? `${qfSlots[nextQfIdx].label} · POT 2 (RED)` : 'SELESAI',
      nextSlotInfo: { type: 'qf', qfIdx: nextQfIdx, side: 'redId' },
      isComplete: remPot1.length === 0 && remPot2.length === 0 && qfSlots.some((q) => q.blueId)
    };
  }, [mode, qualDraft, runnerUpIds, qfSlots, pot1Ids, pot2Ids]);

  const isObsDraw = state?.broadcast?.activeScene === 'draw';

  const syncObsDraw = (overrides = {}) => {
    const activeMode = overrides.mode || mode;
    emit('draw:update', {
      mode: activeMode,
      subtitle:
        activeMode === 'runnerup'
          ? 'OFFICIAL RUNNER-UP QUALIFICATION DRAW'
          : 'OFFICIAL PLAYOFF 2-POT BRACKET DRAW',
      tournamentId: tournament.id,
      tournamentName: tournament.name,
      spinning: false,
      targetGroupIndex: nextSlotInfo.groupIdx ?? nextSlotInfo.qfIdx ?? 0,
      targetGroupName: nextTargetLabel,
      remainingTeamIds: remainingIds,
      qualGroups: overrides.qualGroups ?? qualDraft,
      qfSlots: overrides.qfSlots ?? qfSlots,
      ...overrides
    });
  };

  const toggleObsDraw = () => {
    const nextScene = isObsDraw ? 'opening' : 'draw';
    syncObsDraw();
    emit('broadcast:setScene', { scene: nextScene });
  };

  const handleSpinOne = () => {
    if (spinning || remainingIds.length === 0) return;
    const chosenId = remainingIds[Math.floor(Math.random() * remainingIds.length)];
    const chosenTeam = teamMap.get(chosenId);

    setSpinning(true);
    syncObsDraw({
      spinning: true,
      spinNonce: Date.now()
    });

    if (state?.broadcast?.sfxEnabled !== false) {
      playBroadcastSfx('countdown', state?.broadcast?.sfxVolume ?? 0.65);
    }

    let ticks = 0;
    timerRef.current = setInterval(() => {
      ticks += 1;
      setReelIdx((prev) => (prev + 1) % Math.max(1, remainingIds.length));
      if (ticks >= 16) {
        clearInterval(timerRef.current);
        timerRef.current = null;
        setSpinning(false);
        setLastPicked({ team: chosenTeam, target: nextTargetLabel });

        let nextQual = qualDraft;
        let nextQf = qfSlots;
        if (mode === 'runnerup') {
          nextQual = qualDraft.map((g, i) =>
            i === nextSlotInfo.groupIdx
              ? { ...g, teamIds: [...g.teamIds, chosenId] }
              : g
          );
          setQualDraft(nextQual);
        } else {
          nextQf = qfSlots.map((q, i) =>
            i === nextSlotInfo.qfIdx ? { ...q, [nextSlotInfo.side]: chosenId } : q
          );
          setQfSlots(nextQf);
        }

        syncObsDraw({
          spinning: false,
          winnerTeamId: chosenId,
          winnerTeamName: chosenTeam?.name || chosenId,
          winnerTeamLogo: chosenTeam?.logo || '',
          lastAssigned: { teamId: chosenId, target: nextTargetLabel },
          remainingTeamIds: remainingIds.filter((id) => id !== chosenId),
          qualGroups: nextQual,
          qfSlots: nextQf
        });

        if (state?.broadcast?.sfxEnabled !== false) {
          playBroadcastSfx('lock', state?.broadcast?.sfxVolume ?? 0.7);
        }
      }
    }, 85);
  };

  const handleAutoDrawAll = () => {
    if (spinning) return;
    if (mode === 'runnerup') {
      const shuf = shuffleArray(runnerUpIds);
      const half = Math.ceil(shuf.length / 2);
      const nextQual = [
        { id: 'qual-1', name: 'QUAL GROUP 1', teamIds: shuf.slice(0, half) },
        { id: 'qual-2', name: 'QUAL GROUP 2', teamIds: shuf.slice(half) }
      ];
      setQualDraft(nextQual);
      syncObsDraw({ qualGroups: nextQual, remainingTeamIds: [], winnerTeamId: null });
    } else {
      const p1 = shuffleArray(pot1Ids);
      const p2 = shuffleArray(pot2Ids);
      const nextQf = [
        { id: 'ub-qf1', label: 'UB QF 1', blueId: p1[0] || null, redId: p2[0] || null },
        { id: 'ub-qf2', label: 'UB QF 2', blueId: p1[1] || null, redId: p2[1] || null },
        { id: 'ub-qf3', label: 'UB QF 3', blueId: p1[2] || null, redId: p2[2] || null },
        { id: 'ub-qf4', label: 'UB QF 4', blueId: p1[3] || null, redId: p2[3] || null }
      ];
      setQfSlots(nextQf);
      syncObsDraw({ qfSlots: nextQf, remainingTeamIds: [], winnerTeamId: null });
    }
    setLastPicked(null);
  };

  const handleReset = () => {
    if (spinning) return;
    setLastPicked(null);
    if (mode === 'runnerup') {
      const emptyQual = [
        { id: 'qual-1', name: 'QUAL GROUP 1', teamIds: [] },
        { id: 'qual-2', name: 'QUAL GROUP 2', teamIds: [] }
      ];
      setQualDraft(emptyQual);
      syncObsDraw({ qualGroups: emptyQual, remainingTeamIds: runnerUpIds, winnerTeamId: null, lastAssigned: null });
    } else {
      const emptyQf = [
        { id: 'ub-qf1', label: 'UB QF 1', blueId: null, redId: null },
        { id: 'ub-qf2', label: 'UB QF 2', blueId: null, redId: null },
        { id: 'ub-qf3', label: 'UB QF 3', blueId: null, redId: null },
        { id: 'ub-qf4', label: 'UB QF 4', blueId: null, redId: null }
      ];
      setQfSlots(emptyQf);
      syncObsDraw({ qfSlots: emptyQf, remainingTeamIds: pot1Ids, winnerTeamId: null, lastAssigned: null });
    }
  };

  const handleCommitDraw = () => {
    if (mode === 'runnerup') {
      const finalQual = qualDraft.map((g) => ({
        ...g,
        matches: generateRoundRobinMatches(g.id, g.teamIds)
      }));
      onSavePatch({ qualGroups: finalQual });
      if (onFinishTab) onFinishTab('qual');
    } else {
      // Map qfSlots directly into 8-team Double Elimination Playoff Bracket
      const base = generatePlayoffBracket([null, null, null, null, null, null, null, null], 'double', 8);
      const mapped = base.map((m) => {
        const hit = qfSlots.find((q) => q.id === m.id);
        return hit ? { ...m, blueId: hit.blueId, redId: hit.redId } : m;
      });
      onSavePatch({ playoffMatches: mapped });
      if (onFinishTab) onFinishTab('bracket');
    }
  };

  const reelTeam = teamMap.get(remainingIds[reelIdx % Math.max(1, remainingIds.length)]);

  return (
    <div className="space-y-5">
      {/* Mode Switcher + OBS Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 admin-bg-surface border border-white/[0.1] p-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setMode('runnerup');
              setLastPicked(null);
              syncObsDraw({ mode: 'runnerup', winnerTeamId: null, lastAssigned: null });
            }}
            className={`px-4 py-2 text-xs font-mono uppercase tracking-wider border transition-colors ${
              mode === 'runnerup'
                ? 'bg-[#25c471] text-[#070a08] border-[#25c471] font-bold'
                : 'bg-white/[0.03] text-white/65 border-white/15 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 inline mr-1.5" />
            1. Undi Runner-Up Qual (6 Tim)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('playoff');
              setLastPicked(null);
              syncObsDraw({ mode: 'playoff', winnerTeamId: null, lastAssigned: null });
            }}
            className={`px-4 py-2 text-xs font-mono uppercase tracking-wider border transition-colors ${
              mode === 'playoff'
                ? 'bg-[#d4b675] text-[#070a08] border-[#d4b675] font-bold'
                : 'bg-white/[0.03] text-white/65 border-white/15 hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 inline mr-1.5" />
            2. Undi Playoff 2-Pot (8 Tim)
          </button>
        </div>

        <button
          type="button"
          onClick={toggleObsDraw}
          className={`px-4 py-2 text-xs font-mono uppercase tracking-wider border inline-flex items-center gap-2 ${
            isObsDraw
              ? 'bg-rose-500/20 border-rose-400 text-rose-200'
              : 'bg-white/[0.05] border-white/20 text-white hover:bg-white/[0.12]'
          }`}
        >
          <Tv className="w-4 h-4" />
          {isObsDraw ? 'OBS: UNDIAN LIVE AKTIF (TUTUP)' : 'TAYANGKAN DI OBS'}
        </button>
      </div>

      {/* Penjelasan Pembagian Pot 1 vs Pot 2 (Khusus Mode Playoff) */}
      {mode === 'playoff' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 admin-bg-surface border border-white/[0.1] p-4">
          <div className="p-3 bg-black/40 border border-[#25c471]/35 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#4be392]">
                POT 1 · UNGGULAN (BLUE SIDE)
              </span>
              <span className="font-mono text-[9.5px] text-white/45 uppercase">
                TOP 4 JUARA GRUP (POIN → DURASI TERCEPAT)
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {groupWinnersRanked.slice(0, 4).map((w, idx) => {
                const t = teamMap.get(w.teamId);
                return (
                  <span
                    key={w.teamId}
                    className="px-2 py-1 bg-[#12a859]/15 border border-[#25c471]/35 font-mono text-[10.5px] text-white"
                  >
                    <b className="text-[#4be392]">#{idx + 1}</b> {t?.name || w.teamId}{' '}
                    <span className="text-white/50">({w.points} PTS)</span>
                  </span>
                );
              })}
            </div>
            <div className="text-[10.5px] text-white/50">
              Diundi lebih dulu ke 4 slot Blue (UB QF 1–4) agar 4 tim terkuat tidak saling bertemu di ronde pertama.
            </div>
          </div>

          <div className="p-3 bg-black/40 border border-[#d4b675]/35 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#d4b675]">
                POT 2 · PENANTANG (RED SIDE)
              </span>
              <span className="font-mono text-[9.5px] text-white/45 uppercase">
                2 JUARA GRUP SISA + 2 JUARA QUAL
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {groupWinnersRanked.slice(4, 6).map((w) => {
                const t = teamMap.get(w.teamId);
                return (
                  <span
                    key={w.teamId}
                    className="px-2 py-1 bg-[#d4b675]/12 border border-[#d4b675]/35 font-mono text-[10.5px] text-white"
                  >
                    {t?.name || w.teamId} <span className="text-white/50">({w.points} PTS)</span>
                  </span>
                );
              })}
              {qualWinnerIds.map((id) => {
                const t = teamMap.get(id);
                return (
                  <span
                    key={id}
                    className="px-2 py-1 bg-white/[0.06] border border-[#d4b675]/35 font-mono text-[10.5px] text-white"
                  >
                    <b className="text-[#d4b675]">QUAL</b> {t?.name || id}
                  </span>
                );
              })}
              {Array.from({ length: Math.max(0, 2 - qualWinnerIds.length) }).map((_, i) => (
                <span
                  key={`tbd-${i}`}
                  className="px-2 py-1 bg-white/[0.03] border border-dashed border-white/20 font-mono text-[10.5px] text-white/45"
                >
                  JUARA QUAL {qualWinnerIds.length + i + 1} (TBD)
                </span>
              ))}
            </div>
            <div className="text-[10.5px] text-white/50">
              Diundi ke 4 slot Red (UB QF 1–4) untuk menentukan lawan masing-masing tim unggulan Pot 1.
            </div>
          </div>
        </div>
      )}

      {/* Roulette Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 admin-bg-surface border border-white/[0.1] p-6 flex flex-col justify-between space-y-5">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#25c471]">
              TARGET SLOT BERIKUTNYA
            </div>
            <div className="font-display text-2xl font-black uppercase text-white mt-1">
              {isComplete ? 'UNDIAN SELESAI' : nextTargetLabel}
            </div>
          </div>

          <div className="py-8 px-4 bg-black/60 border border-[#d4b675]/40 text-center">
            {spinning ? (
              <div className="font-display text-3xl font-black uppercase text-[#d4b675] animate-pulse">
                {reelTeam?.name || 'MENGACAK...'}
              </div>
            ) : lastPicked ? (
              <div>
                <div className="font-mono text-[10px] uppercase tracking-widest text-[#25c471]">
                  MASUK KE {lastPicked.target}
                </div>
                <div className="font-display text-3xl font-black uppercase text-white mt-1">
                  {lastPicked.team?.name}
                </div>
              </div>
            ) : (
              <div className="font-mono text-xs uppercase text-white/45">
                {remainingIds.length > 0
                  ? `${remainingIds.length} TIM MENUNGGU DIUNDI`
                  : 'SIAP DIKUNCI KE BAGAN'}
              </div>
            )}
          </div>

          {mode === 'playoff' && qualWinnerIds.length < 2 && (
            <div className="p-3 bg-amber-500/10 border border-amber-400/35 text-[11px] text-amber-200 leading-relaxed">
              Info: Pemenang Runner-Up Qual baru terisi <b>{qualWinnerIds.length}/2</b>. Anda tetap bisa mengundi 6 Juara Grup dulu sekarang, lalu 2 slot TBD sisanya otomatis menunggu hasil Runner-Up Qual.
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSpinOne}
              disabled={spinning || remainingIds.length === 0}
              className="flex-1 px-4 py-2.5 bg-[#25c471] hover:bg-[#2ed97f] disabled:opacity-40 text-[#070a08] font-mono text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2"
            >
              <Dices className="w-4 h-4" />
              Putar 1 Tim
            </button>
            <button
              type="button"
              onClick={handleAutoDrawAll}
              disabled={spinning}
              className="px-3.5 py-2.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white font-mono text-xs uppercase inline-flex items-center gap-1.5"
            >
              <Shuffle className="w-3.5 h-3.5" />
              Acak Semua
            </button>
            <button
              type="button"
              onClick={handleReset}
              disabled={spinning}
              className="px-3 py-2.5 bg-white/[0.04] hover:bg-white/[0.1] border border-white/15 text-white/70 font-mono text-xs uppercase"
              title="Reset Undian"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleCommitDraw}
            disabled={spinning || !isComplete}
            className="w-full py-3 bg-[#d4b675] hover:bg-[#e2c686] disabled:opacity-35 text-[#070a08] font-mono text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            Kunci &amp; Simpan ke Bagan Publik
          </button>
        </div>

        {/* Live Result Preview */}
        <div className="lg:col-span-7 admin-bg-surface border border-white/[0.1] p-5 space-y-4">
          {mode === 'runnerup' ? (
            <>
              <div className="font-mono text-[11px] uppercase tracking-wider text-white/60">
                HASIL UNDIAN RUNNER-UP QUALIFICATION (6 TIM → 2 GRUP)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {qualDraft.map((g) => (
                  <div key={g.id} className="bg-black/45 border border-white/10 p-4 space-y-2.5">
                    <div className="font-mono text-xs font-bold uppercase text-[#d4b675] border-b border-white/10 pb-2">
                      {g.name}
                    </div>
                    {[0, 1, 2].map((slotIdx) => {
                      const id = g.teamIds[slotIdx];
                      const team = id ? teamMap.get(id) : null;
                      return (
                        <div
                          key={slotIdx}
                          className="px-3 py-2 bg-white/[0.03] border border-white/[0.07] flex items-center justify-between text-xs"
                        >
                          <span className="font-mono text-white/40">#{slotIdx + 1}</span>
                          <span className={team ? 'text-white font-semibold' : 'text-white/30'}>
                            {team ? team.name : 'MENUNGGU UNDIAN...'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="font-mono text-[11px] uppercase tracking-wider text-white/60">
                HASIL UNDIAN PLAYOFF 2-POT (UPPER BRACKET QUARTERFINAL)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {qfSlots.map((q) => {
                  const b = q.blueId ? teamMap.get(q.blueId) : null;
                  const r = q.redId ? teamMap.get(q.redId) : null;
                  return (
                    <div key={q.id} className="bg-black/45 border border-white/10 p-3.5 space-y-2">
                      <div className="font-mono text-[10px] font-bold uppercase text-[#d4b675]">
                        {q.label}
                      </div>
                      <div className="px-3 py-2 bg-[#12a859]/10 border border-[#25c471]/35 flex items-center justify-between text-xs">
                        <span className="font-mono text-[9.5px] text-[#4be392]">POT 1</span>
                        <span className={b ? 'text-white font-semibold' : 'text-white/35'}>
                          {b ? b.name : 'TBD'}
                        </span>
                      </div>
                      <div className="px-3 py-2 bg-[#c8ab6a]/10 border border-[#d4b675]/35 flex items-center justify-between text-xs">
                        <span className="font-mono text-[9.5px] text-[#d4b675]">POT 2</span>
                        <span className={r ? 'text-white font-semibold' : 'text-white/35'}>
                          {r ? r.name : 'TBD'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* Remaining Pool Chips */}
          <div className="pt-2 border-t border-white/10">
            <div className="font-mono text-[10px] uppercase tracking-wider text-white/45 mb-2">
              POOL TIM BELUM DIUNDI ({remainingIds.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {remainingIds.length === 0 ? (
                <span className="font-mono text-[11px] text-[#25c471]">
                  Semua tim di pool sudah terundi!
                </span>
              ) : (
                remainingIds.map((id) => (
                  <span
                    key={id}
                    className="px-2.5 py-1 bg-white/[0.05] border border-white/15 font-mono text-[11px] text-white/85"
                  >
                    {teamMap.get(id)?.name || id}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
