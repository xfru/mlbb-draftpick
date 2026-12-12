import React, { useMemo, useState } from 'react';
import { Flame, Plus, Trash2, CheckCircle2, Trophy, MapPin } from 'lucide-react';
import {
  BR_POINT_PRESETS,
  computeBrStandings,
  createDefaultBrRounds,
  getBrPlacementPoints
} from '../../shared/tournamentEngine.js';

export default function BattleRoyaleManager({
  tournament,
  onSavePatch,
  isPublic = false,
  onSelectTeam
}) {
  const participants = tournament?.participants || [];
  const preset = tournament?.brPreset === 'pubgm' ? 'pubgm' : 'ff';
  const presetCfg = BR_POINT_PRESETS[preset] || BR_POINT_PRESETS.ff;
  const brRounds = useMemo(() => {
    if (Array.isArray(tournament?.brRounds) && tournament.brRounds.length > 0) {
      return tournament.brRounds;
    }
    return createDefaultBrRounds(participants, 4);
  }, [tournament?.brRounds, participants]);

  const [activeRoundIdx, setActiveRoundIdx] = useState(0);
  const safeRoundIdx = Math.min(activeRoundIdx, Math.max(0, brRounds.length - 1));
  const activeRound = brRounds[safeRoundIdx];

  const teamMap = useMemo(() => {
    const m = new Map();
    participants.forEach((t) => m.set(t.id, t));
    return m;
  }, [participants]);

  const standings = useMemo(
    () => computeBrStandings(brRounds, participants, preset),
    [brRounds, participants, preset]
  );

  const commitRounds = (nextRounds) => {
    if (isPublic || !onSavePatch) return;
    onSavePatch({ brRounds: nextRounds });
  };

  const handleAddRound = () => {
    const maps = ['BERMUDA', 'PURGATORY', 'KALAHARI', 'ALPINE', 'NEXTERRA', 'SOLARA'];
    const idx = brRounds.length;
    const next = [
      ...brRounds,
      {
        id: `br-r${Date.now().toString(36)}`,
        name: `MATCH ${idx + 1}`,
        map: maps[idx % maps.length],
        completed: false,
        entries: participants.map((t) => ({ teamId: t.id, rank: 0, kills: 0 }))
      }
    ];
    commitRounds(next);
    setActiveRoundIdx(next.length - 1);
  };

  const handleDeleteRound = (idx) => {
    if (brRounds.length <= 1) return;
    const next = brRounds.filter((_, i) => i !== idx);
    commitRounds(next);
    setActiveRoundIdx(Math.max(0, idx - 1));
  };

  const updateRoundMeta = (idx, patch) => {
    const next = brRounds.map((r, i) => (i === idx ? { ...r, ...patch } : r));
    commitRounds(next);
  };

  const updateEntry = (roundIdx, teamId, patch) => {
    const next = brRounds.map((r, i) => {
      if (i !== roundIdx) return r;
      const existing = r.entries || [];
      const found = existing.some((e) => e.teamId === teamId);
      const nextEntries = found
        ? existing.map((e) => (e.teamId === teamId ? { ...e, ...patch } : e))
        : [...existing, { teamId, rank: 0, kills: 0, ...patch }];
      return { ...r, entries: nextEntries };
    });
    commitRounds(next);
  };

  return (
    <div className="space-y-6">
      {/* Header & Scoring Rule Legend */}
      <div className="print-break-avoid admin-bg-canvas border border-white/[0.1] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400 inline-flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5" />
            BATTLE ROYALE STANDINGS · {presetCfg.name}
          </div>
          <p className="text-xs text-white/60 mt-1">
            Poin Placement (#1 = <b>{presetCfg.placement[0]}</b>, #2 = <b>{presetCfg.placement[1]}</b>, #3 = <b>{presetCfg.placement[2]}</b>, dst.) + <b>{presetCfg.killPoint} Poin per Kill</b>. Tie-breaker: Total Poin → {presetCfg.winLabel} → Placement Pts → Kill Pts.
          </p>
        </div>

        {!isPublic && onSavePatch && (
          <div className="flex items-center gap-2">
            <select
              value={preset}
              onChange={(e) => onSavePatch({ brPreset: e.target.value })}
              className="admin-bg-canvas border border-white/15 text-amber-300 font-mono text-xs px-3 py-1.5 focus:outline-none"
            >
              <option value="ff" className="admin-bg-surface">
                Free Fire (FFWS: 12-9-8-7...)
              </option>
              <option value="pubgm" className="admin-bg-surface">
                PUBG Mobile (PMGC: 10-6-5-4...)
              </option>
            </select>
          </div>
        )}
      </div>

      {/* Overall Leaderboard Table */}
      <div className="print-break-avoid admin-bg-surface border border-white/[0.09] overflow-hidden">
        <div className="px-5 py-3.5 bg-white/[0.03] border-b border-white/[0.08] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#d4b675]" />
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-white">
              OVERALL LEADERBOARD ({standings.length} TIM)
            </span>
          </div>
          <span className="font-mono text-[10.5px] text-white/45 uppercase">
            {brRounds.filter((r) => r.completed).length} / {brRounds.length} MATCH SELESAI
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="font-mono text-[10px] text-white/45 uppercase border-b border-white/[0.08] bg-black/25">
                <th className="py-2.5 px-4 text-left w-10">#</th>
                <th className="py-2.5 px-3 text-left">TIM / SQUAD</th>
                <th className="py-2.5 px-3 text-center w-16">MATCH</th>
                <th className="py-2.5 px-3 text-center w-20 text-amber-300">{presetCfg.winLabel}</th>
                <th className="py-2.5 px-3 text-center w-20">PLACE PTS</th>
                <th className="py-2.5 px-3 text-center w-20">KILL PTS</th>
                <th className="py-2.5 px-4 text-right w-24 text-[#4be392]">TOTAL PTS</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((row, idx) => {
                const team = teamMap.get(row.teamId);
                const isTop1 = idx === 0 && row.totalPts > 0;
                const isTop3 = idx < 3 && row.totalPts > 0;
                return (
                  <tr
                    key={row.teamId}
                    className={`border-b border-white/[0.05] last:border-0 ${
                      isTop1
                        ? 'bg-[#12a859]/[0.12]'
                        : isTop3
                          ? 'bg-[#d4b675]/[0.06]'
                          : ''
                    }`}
                  >
                    <td className="py-2.5 px-4 font-mono font-bold text-white/60">{idx + 1}</td>
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => onSelectTeam?.(row.teamId)}
                        className="flex items-center gap-2.5 text-left hover:text-[#4be392] transition-colors"
                      >
                        {team?.logo && (
                          <img src={team.logo} alt="" className="w-5 h-5 object-contain shrink-0" />
                        )}
                        <span className="font-semibold text-white">
                          {team?.name || row.teamId}
                        </span>
                      </button>
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono text-white/65 tabular-nums">
                      {row.played}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono font-bold text-amber-300 tabular-nums">
                      {row.booyah}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono text-white/80 tabular-nums">
                      {row.placementPts}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono text-sky-300 tabular-nums">
                      {row.killPts}
                    </td>
                    <td
                      className="py-2.5 px-4 text-right font-mono text-sm font-black tabular-nums"
                      style={{ color: isTop1 ? '#4be392' : '#d4b675' }}
                    >
                      {row.totalPts}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Per-Match Score Input (Admin) or Match Breakdown (Public) */}
      <div className="no-print admin-bg-surface border border-white/[0.09] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
          <div className="flex flex-wrap items-center gap-1.5">
            {brRounds.map((r, idx) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setActiveRoundIdx(idx)}
                className={`px-3 py-1.5 font-mono text-[11px] uppercase border transition-colors ${
                  idx === safeRoundIdx
                    ? 'bg-[#25c471]/20 border-[#25c471]/55 text-[#4be392] font-bold'
                    : 'bg-white/[0.03] border-white/10 text-white/60 hover:text-white'
                }`}
              >
                {r.name} {r.map ? `· ${r.map}` : ''} {r.completed ? '✓' : ''}
              </button>
            ))}
            {!isPublic && (
              <button
                type="button"
                onClick={handleAddRound}
                className="px-3 py-1.5 font-mono text-[11px] uppercase bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 text-[#d4b675] inline-flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                Match
              </button>
            )}
          </div>

          {!isPublic && activeRound && (
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-white/55">
                <MapPin className="w-3.5 h-3.5 text-[#d4b675]" />
                <input
                  type="text"
                  value={activeRound.map || ''}
                  onChange={(e) => updateRoundMeta(safeRoundIdx, { map: e.target.value.toUpperCase() })}
                  placeholder="MAP"
                  className="w-28 px-2 py-1 admin-bg-canvas border border-white/15 text-white font-mono text-[11px] uppercase"
                />
              </label>
              <button
                type="button"
                onClick={() =>
                  updateRoundMeta(safeRoundIdx, { completed: !activeRound.completed })
                }
                className={`px-3 py-1 font-mono text-[10.5px] uppercase border inline-flex items-center gap-1 ${
                  activeRound.completed
                    ? 'bg-[#12a859]/25 border-[#25c471]/50 text-[#4be392] font-bold'
                    : 'bg-white/[0.04] border-white/15 text-white/65'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {activeRound.completed ? 'Selesai' : 'Tandai Selesai'}
              </button>
              {brRounds.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDeleteRound(safeRoundIdx)}
                  className="p-1.5 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-300"
                  title="Hapus Match ini"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {activeRound && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {participants.map((team) => {
              const entry = (activeRound.entries || []).find((e) => e.teamId === team.id) || {
                teamId: team.id,
                rank: 0,
                kills: 0
              };
              const pPts = getBrPlacementPoints(entry.rank, preset);
              const kPts = (Number(entry.kills) || 0) * presetCfg.killPoint;
              const tot = pPts + kPts;

              return (
                <div
                  key={team.id}
                  className={`px-3.5 py-2.5 admin-bg-canvas border flex items-center justify-between gap-3 ${
                    Number(entry.rank) === 1
                      ? 'border-amber-400/55 bg-amber-500/[0.08]'
                      : 'border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    {team.logo && (
                      <img src={team.logo} alt="" className="w-5 h-5 object-contain shrink-0" />
                    )}
                    <span className="text-xs font-semibold text-white truncate">{team.name}</span>
                    {Number(entry.rank) === 1 && (
                      <span className="px-1.5 py-0.5 bg-amber-400 text-[#070a08] font-mono text-[9px] font-black uppercase shrink-0">
                        {presetCfg.winLabel}
                      </span>
                    )}
                  </div>

                  {isPublic ? (
                    <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums shrink-0">
                      <span className="text-white/60">
                        RANK <b className="text-white">#{entry.rank || '—'}</b>
                      </span>
                      <span className="text-sky-300">
                        KILL <b>{entry.kills || 0}</b>
                      </span>
                      <span className="text-[#4be392] font-bold w-12 text-right">
                        +{tot} PTS
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 font-mono text-[10.5px] shrink-0">
                      <label className="inline-flex items-center gap-1 text-white/50">
                        <span>#</span>
                        <input
                          type="number"
                          min={0}
                          max={24}
                          value={entry.rank || 0}
                          onChange={(e) =>
                            updateEntry(safeRoundIdx, team.id, {
                              rank: Math.max(0, Math.min(24, Number(e.target.value) || 0))
                            })
                          }
                          title="Placement Rank (1 = Booyah/WWCD, 0 = belum main)"
                          className="w-12 px-1.5 py-1 admin-bg-surface border border-white/15 text-amber-300 text-center font-bold"
                        />
                      </label>
                      <label className="inline-flex items-center gap-1 text-white/50">
                        <span>KILL</span>
                        <input
                          type="number"
                          min={0}
                          value={entry.kills || 0}
                          onChange={(e) =>
                            updateEntry(safeRoundIdx, team.id, {
                              kills: Math.max(0, Number(e.target.value) || 0)
                            })
                          }
                          title="Total Kill Match ini"
                          className="w-12 px-1.5 py-1 admin-bg-surface border border-white/15 text-sky-300 text-center font-bold"
                        />
                      </label>
                      <span className="w-14 text-right font-bold text-[#4be392] tabular-nums">
                        {tot} PTS
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
