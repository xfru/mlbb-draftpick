import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Globe,
  Lock,
  Copy,
  Check,
  ExternalLink,
  Radio,
  Trophy,
  Sparkles,
  CheckCircle2,
  Sliders,
  Plus,
  Minus,
  Printer,
  Download,
  X
} from 'lucide-react';
import {
  GAME_PRESETS,
  computeBrStandings,
  computeGroupStandings,
  drawGroups,
  generatePlayoffBracket,
  propagatePlayoffBracket,
  resolveTournamentGame
} from '../../shared/tournamentEngine.js';
import { useConfirm } from './ConfirmDialog.jsx';
import ExcelSyncBar from './ExcelSyncBar.jsx';
import StageRouletteDrawPanel from './StageRouletteDrawPanel.jsx';
import BattleRoyaleManager from './BattleRoyaleManager.jsx';
import TournamentWizardView from './TournamentWizardView.jsx';
import { adminFetch } from '../utils/adminAuth.js';

export default function TournamentManageView({
  tournament,
  state,
  liveSessions = [],
  emit,
  onBackToHub,
  onOpenWizard,
  onStreamMatch
}) {
  const enableGroupStage = tournament?.config?.enableGroupStage !== false;
  const [tab, setTab] = useState(() => {
    try {
      const saved = window.localStorage.getItem('kg2_manage_tab');
      if (saved && ['setup', 'draw', 'groups', 'qual', 'bracket', 'br'].includes(saved)) return saved;
    } catch {
      // ignore
    }
    return enableGroupStage ? 'groups' : 'bracket';
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('kg2_manage_tab', tab);
    } catch {
      // ignore
    }
  }, [tab]);
  const [copied, setCopied] = useState(false);
  const [brSynced, setBrSynced] = useState(false);
  const [detailTarget, setDetailTarget] = useState(null);
  const confirm = useConfirm();

  const teamMap = useMemo(() => {
    const m = new Map();
    (tournament?.participants || []).forEach((t) => m.set(t.id, t));
    return m;
  }, [tournament?.participants]);

  if (!tournament) return null;

  const gameId = resolveTournamentGame(tournament);
  const gameMeta = GAME_PRESETS[gameId] || GAME_PRESETS.mlbb;
  const isBattleRoyale =
    tournament.format === 'battle-royale' || gameId === 'freefire' || gameId === 'pubgm';

  const syncBrToOverlay = () => {
    const preset = tournament.brPreset === 'pubgm' || gameId === 'pubgm' ? 'pubgm' : 'ff';
    const standings = computeBrStandings(
      tournament.brRounds || [],
      tournament.participants || [],
      preset
    );
    const topRows = standings.slice(0, 12).map((row) => {
      const team = teamMap.get(row.teamId);
      return {
        team: team?.name || row.teamId,
        wwcd: row.booyahs || 0,
        kills: row.kills || 0,
        placePts: row.placementPts || 0
      };
    });
    const winner = standings[0];
    const winnerTeam = winner ? teamMap.get(winner.teamId) : null;
    const completedRounds = (tournament.brRounds || []).filter((r) => r.completed).length;
    const totalRounds = (tournament.brRounds || []).length || 4;
    const latestRound =
      (tournament.brRounds || []).slice().reverse().find((r) => r.completed) ||
      (tournament.brRounds || [])[0];

    emit('broadcast:update', {
      proScenes: {
        brLeaderboard: {
          title: `${tournament.name} · OVERALL STANDINGS`,
          subtitle: `${gameMeta.label.toUpperCase()} · MATCH ${completedRounds}/${totalRounds}`,
          rows: topRows
        },
        brBooyah: {
          badge: preset === 'pubgm' ? 'WINNER WINNER CHICKEN DINNER!' : 'BOOYAH!',
          teamName: winnerTeam?.name || 'SQUAD CHAMPION',
          matchLabel: `${latestRound?.name || 'MATCH 1'} · ${latestRound?.map || 'BERMUDA'}`,
          kills: String(winner?.kills || 0),
          totalPts: String(winner?.totalPts || 0)
        }
      }
    });
    setBrSynced(true);
    setTimeout(() => setBrSynced(false), 2000);
  };

  const { config = {}, groups = [], qualGroups = [], playoffMatches = [] } = tournament;
  const activeRef = state?.match?.activeMatchRef || null;

  const savePatch = (patch) => {
    emit('tournaments:update', { id: tournament.id, ...patch });
  };

  const copyPublicUrl = () => {
    const url = `${window.location.origin}/t/${tournament.slug}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const updateGroupMatch = (isQual, groupId, matchId, patch) => {
    const key = isQual ? 'qualGroups' : 'groups';
    const nextGroups = (tournament[key] || []).map((g) => {
      if (g.id !== groupId) return g;
      return {
        ...g,
        matches: (g.matches || []).map((m) =>
          m.id === matchId ? { ...m, ...patch } : m
        )
      };
    });
    savePatch({ [key]: nextGroups });
  };

  const updatePlayoffMatch = (matchId, patch) => {
    const updated = playoffMatches.map((m) =>
      m.id === matchId ? { ...m, ...patch } : m
    );
    const propagated = propagatePlayoffBracket(updated);
    const gf = propagated.find((m) => m.id === 'gf');
    const isFinished = Boolean(gf?.completed && gf.blueScore !== gf.redScore);
    savePatch({
      playoffMatches: propagated,
      status: isFinished ? 'completed' : tournament.status
    });
  };

  const handleGenerateRunnerUpQual = async () => {
    const runnerUps = [];
    groups.forEach((g) => {
      const st = computeGroupStandings(g);
      if (st[1]?.teamId) runnerUps.push(st[1].teamId);
    });
    if (runnerUps.length < 2) {
      window.alert('Minimal 2 grup harus memiliki runner-up terlebih dahulu.');
      return;
    }
    const ok = await confirm({
      title: 'Generate & Simpan Grup Kualifikasi Runner-Up?',
      message: `${runnerUps.length} tim peringkat #2 dari Group Stage akan diundi ke babak Kualifikasi Runner-Up.`,
      confirmText: 'Ya, Generate Kualifikasi',
      variant: 'save'
    });
    if (!ok) return;
    const qGroups = drawGroups(
      runnerUps,
      config.qualGroupCount || 2,
      'qual',
      'QUAL GROUP'
    );
    savePatch({ qualGroups: qGroups });
    setTab('qual');
  };

  const handleGeneratePlayoff = async () => {
    const ok = await confirm({
      title: 'Generate & Simpan Playoff Bracket?',
      message:
        playoffMatches.length > 0
          ? 'Playoff Bracket yang sudah ada akan dibuat ulang (di-reset) berdasarkan peringkat klasemen grup saat ini.'
          : 'Playoff Bracket baru akan dibuat berdasarkan peringkat teratas klasemen saat ini.',
      confirmText: 'Ya, Generate Bracket',
      variant: playoffMatches.length > 0 ? 'reset' : 'save'
    });
    if (!ok) return;
    const seeds = [];
    groups.forEach((g) => {
      const st = computeGroupStandings(g);
      if (st[0]?.teamId) seeds.push(st[0].teamId);
    });
    if (config.enableRunnerUpQual && qualGroups.length > 0) {
      qualGroups.forEach((qg) => {
        const st = computeGroupStandings(qg);
        if (st[0]?.teamId) seeds.push(st[0].teamId);
      });
    } else if (seeds.length < (config.playoffSize || 8)) {
      groups.forEach((g) => {
        const st = computeGroupStandings(g);
        if (st[1]?.teamId && !seeds.includes(st[1].teamId)) {
          seeds.push(st[1].teamId);
        }
      });
    }
    const bracket = generatePlayoffBracket(
      seeds,
      config.playoffFormat || 'double',
      config.playoffSize || 8
    );
    savePatch({ playoffMatches: bracket });
    setTab('bracket');
  };

  // Atomic synced load into OBS & Stream Deck (exact server payload!)
  const handleSendToStream = async ({ source, groupId, match }) => {
    if (!match?.blueId || !match?.redId) return;
    const ok = await confirm({
      title: 'Buka Live Studio pertandingan ini?',
      message: 'Studio dan overlay pertandingan ini memiliki pengaturan sendiri. Siaran pertandingan lain tetap berjalan.',
      confirmText: 'Buka Live Studio',
      variant: 'save'
    });
    if (!ok) return;
    const params = new URLSearchParams({ view: 'stream', tournamentId: tournament.id, matchId: match.id });
    window.location.assign(`/admin?${params.toString()}`);
  };

  const isMatchStreaming = (source, matchId) =>
    liveSessions.some((session) => session.tournamentId === tournament.id && session.matchId === matchId) ||
    (Boolean(activeRef) && activeRef.source === source && activeRef.matchId === matchId &&
      (!activeRef.tournamentId || activeRef.tournamentId === tournament.id));

  const parseDurationSec = (str) => {
    const s = String(str || '').trim();
    const m = s.match(/^(\d{1,2})[:.](\d{1,2})$/);
    if (!m) return 0;
    return Number(m[1]) * 60 + Number(m[2]);
  };

  const renderGroupSection = (list, isQual = false) => {
    if (!list || list.length === 0) {
      return (
        <div className="border border-white/[0.09] rounded-[18px] py-16 text-center space-y-4 admin-bg-surface">
          <p className="font-mono text-xs uppercase text-white/45">
            {isQual ? 'KUALIFIKASI RUNNER-UP BELUM DIBUAT.' : 'GRUP BELUM DIUNDI.'}
          </p>
          {isQual ? (
            <button
              type="button"
              onClick={handleGenerateRunnerUpQual}
              className="f-btn-light px-4 py-2 text-xs"
            >
              Undi Kualifikasi Runner-Up
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenWizard(3)}
              className="f-btn-light px-4 py-2 text-xs"
            >
              Buka Roulette Undian Grup
            </button>
          )}
        </div>
      );
    }

    const source = isQual ? 'qual' : 'group';
    const bo = isQual ? Number(config.qualBestOf) || 1 : Number(config.groupBestOf) || 1;
    const setPhaseBo = (nextBo) => {
      savePatch({
        config: {
          ...config,
          ...(isQual ? { qualBestOf: nextBo } : { groupBestOf: nextBo })
        }
      });
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 admin-bg-surface border border-white/[0.1]">
              <span className="font-mono text-[10px] uppercase tracking-wider text-white/55">
                Format {isQual ? 'Runner-Up Qual' : 'Group Stage'}:
              </span>
              {[1, 2, 3, 5].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setPhaseBo(opt)}
                  className={`px-2 py-0.5 font-mono text-[11px] font-bold transition-colors ${
                    bo === opt
                      ? 'bg-[#25c471] text-[#070a08]'
                      : 'bg-white/[0.05] text-white/65 hover:text-white'
                  }`}
                >
                  BO{opt}
                </button>
              ))}
            </div>
            <div className="text-xs text-white/45">
              Setting 1x berlaku untuk seluruh match di babak ini · klik{' '}
              <span className="font-mono text-[#f3f3f1]">STREAM</span> untuk menayangkan.
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!isQual && config.enableRunnerUpQual && (
              <button
                type="button"
                onClick={handleGenerateRunnerUpQual}
                className="f-btn-dark inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
              >
                <Sparkles className="w-3.5 h-3.5 text-white/70" />
                Generate Runner-Up Qual
              </button>
            )}
            <button
              type="button"
              onClick={handleGeneratePlayoff}
              className="f-btn-light inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs"
            >
              <Trophy className="w-3.5 h-3.5" />
              Generate Playoff Bracket
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {list.map((g) => {
            const standings = computeGroupStandings(g);
            return (
              <div
                key={g.id}
                className="admin-bg-surface border border-white/[0.08] rounded-xl overflow-hidden flex flex-col"
              >
                <div className="px-4 py-2.5 admin-bg-surface border-b border-white/[0.08] flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.08em]">
                  <span className="text-[#f3f3f1]">{g.name}</span>
                  <span className="text-white/45">
                    {(g.matches || []).filter((m) => m.completed).length}/
                    {(g.matches || []).length} SELESAI
                  </span>
                </div>

                {/* Standings */}
                <div className="p-4 border-b border-white/[0.09]">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="font-mono text-[10px] text-white/45 uppercase border-b border-white/[0.09]">
                        <th className="py-1 text-left w-6 font-normal">#</th>
                        <th className="py-1 text-left font-normal">TIM</th>
                        <th className="py-1 text-center w-10 font-normal">W-L</th>
                        <th className="py-1 text-center w-11 font-normal">K/D</th>
                        <th className="py-1 text-center w-14 font-normal">DUR WIN</th>
                        <th className="py-1 text-right w-9 font-normal">PTS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {standings.map((row, idx) => {
                        const team = teamMap.get(row.teamId);
                        return (
                          <tr
                            key={row.teamId}
                            className="border-b border-white/[0.09] last:border-0"
                          >
                            <td className="py-1.5 font-mono text-[11px] text-white/45">
                              {idx + 1}
                            </td>
                            <td className="py-1.5 text-[#f3f3f1] flex items-center gap-2">
                              {team?.logo && (
                                <img
                                  src={team.logo}
                                  alt=""
                                  className="w-4 h-4 object-contain shrink-0"
                                />
                              )}
                              <span className="truncate">{team?.name || row.teamId}</span>
                            </td>
                            <td className="py-1.5 text-center font-mono text-[11px] text-white/70 tabular-nums">
                              {row.wins}-{row.losses}
                            </td>
                            <td className="py-1.5 text-center font-mono text-[11px] tabular-nums">
                              {row.kills === 0 && row.deaths === 0 ? (
                                <span className="text-white/35">—</span>
                              ) : (
                                <span
                                  className={
                                    row.killDiff > 0
                                      ? 'text-emerald-300'
                                      : row.killDiff < 0
                                        ? 'text-rose-400'
                                        : 'text-white/55'
                                  }
                                >
                                  {row.killDiff > 0 ? `+${row.killDiff}` : row.killDiff}
                                </span>
                              )}
                            </td>
                            <td className="py-1.5 text-center font-mono text-[11px] text-white/60 tabular-nums">
                              {row.winDurationStr || '—'}
                            </td>
                            <td
                              className="py-1.5 text-right font-mono text-xs font-bold tabular-nums"
                              style={{ color: idx === 0 ? '#25c471' : '#d4b675' }}
                            >
                              {row.points}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Matches with Complete Detailed Inputs (Score, Kill Blue/Red, Duration, Time, WO) */}
                <div className="p-3 space-y-2.5 max-h-[420px] overflow-y-auto">
                  {(g.matches || []).map((m, mIdx) => {
                    const b = teamMap.get(m.blueId);
                    const r = teamMap.get(m.redId);
                    const onStream = isMatchStreaming(source, m.id);
                    return (
                      <div
                        key={m.id}
                        className={`px-3 py-2.5 rounded-[10px] border space-y-2 transition-colors ${
                          onStream
                            ? 'admin-bg-canvas border-[#d4b675]'
                            : m.completed
                              ? 'admin-bg-surface border-white/[0.09]'
                              : 'admin-bg-canvas border-white/[0.09]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-1 min-w-[190px]">
                            <span className="text-xs font-medium text-sky-200 truncate flex-1 text-right">
                              {b?.shortName || b?.name || 'TBD'}
                            </span>

                            <div className="flex items-center gap-1 admin-bg-surface border border-white/[0.09] px-1 py-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updateGroupMatch(isQual, g.id, m.id, {
                                    blueScore: Math.max(0, (Number(m.blueScore) || 0) - 1)
                                  })
                                }
                                className="p-0.5 text-white/45 hover:text-[#f3f3f1]"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="font-mono text-xs font-bold text-[#f3f3f1] w-4 text-center tabular-nums">
                                {m.blueScore ?? 0}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateGroupMatch(isQual, g.id, m.id, {
                                    blueScore: (Number(m.blueScore) || 0) + 1
                                  })
                                }
                                className="p-0.5 text-white/45 hover:text-[#f3f3f1]"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>

                            <span className="font-mono text-[10px] text-white/45">:</span>

                            <div className="flex items-center gap-1 admin-bg-surface border border-white/[0.09] px-1 py-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updateGroupMatch(isQual, g.id, m.id, {
                                    redScore: Math.max(0, (Number(m.redScore) || 0) - 1)
                                  })
                                }
                                className="p-0.5 text-white/45 hover:text-[#f3f3f1]"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="font-mono text-xs font-bold text-[#f3f3f1] w-4 text-center tabular-nums">
                                {m.redScore ?? 0}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateGroupMatch(isQual, g.id, m.id, {
                                    redScore: (Number(m.redScore) || 0) + 1
                                  })
                                }
                                className="p-0.5 text-white/45 hover:text-[#f3f3f1]"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>

                            <span className="text-xs font-medium text-rose-200 truncate flex-1">
                              {r?.shortName || r?.name || 'TBD'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setDetailTarget({
                                  kind: 'group',
                                  isQual,
                                  groupId: g.id,
                                  matchId: m.id,
                                  label: `${g.name} · MATCH ${mIdx + 1}`
                                })
                              }
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg font-mono text-[10px] border transition-colors ${
                                (m.blueKills || m.redKills || m.durationStr || m.scheduleTime || m.isWo)
                                  ? 'bg-[#d4b675]/10 border-[#d4b675]/35 text-[#d4b675] hover:bg-[#d4b675]/20'
                                  : 'admin-bg-surface border-white/[0.09] text-white/55 hover:text-white'
                              }`}
                              title="Edit Detail Match (Kill, Durasi, Jam, WO)"
                            >
                              <Sliders className="w-3 h-3" />
                              <span>Detail</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                updateGroupMatch(isQual, g.id, m.id, {
                                  completed: !m.completed
                                })
                              }
                              className="p-1.5 rounded-lg border border-white/[0.09] admin-bg-surface transition-colors"
                              style={{ color: m.completed ? '#25c471' : '#8a8380' }}
                              title={m.completed ? 'Tandai Belum Selesai' : 'Tandai Selesai'}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleSendToStream({
                                  source,
                                  groupId: g.id,
                                  match: m,
                                  label: `${g.name} · MATCH ${mIdx + 1}`,
                                  bestOf: bo
                                })
                              }
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono text-[10px] uppercase tracking-[0.06em] border transition-colors ${
                                onStream
                                  ? 'admin-bg-canvas border-[#d4b675] text-[#d4b675]'
                                  : 'bg-white hover:bg-[#d4b675] border-white text-[#0b0d0e] font-semibold'
                              }`}
                            >
                              <Radio className="w-3 h-3" />
                              {onStream ? 'ON STREAM' : 'STREAM'}
                            </button>
                          </div>
                        </div>

                        {/* Clean compact summary badges (only shown if detail metadata exists) */}
                        {(m.blueKills > 0 || m.redKills > 0 || m.durationStr || m.scheduleTime || m.isWo) && (
                          <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-white/[0.06] font-mono text-[10px] text-white/55">
                            {(m.blueKills > 0 || m.redKills > 0) && (
                              <span>
                                KILL <strong className="text-sky-300">{m.blueKills ?? 0}</strong>/
                                <strong className="text-rose-300">{m.redKills ?? 0}</strong>
                              </span>
                            )}
                            {m.durationStr && (
                              <span>
                                DUR <strong className="text-white/85">{m.durationStr}</strong>
                              </span>
                            )}
                            {m.scheduleTime && (
                              <span>
                                JAM <strong className="text-white/80">{m.scheduleTime}</strong>
                              </span>
                            )}
                            {m.isWo && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 font-bold">
                                WO
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-[1220px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Top Bar */}
      <div className="admin-card admin-bg-surface border border-white/[0.08] rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onBackToHub}
            className="p-2 rounded-lg admin-bg-canvas hover:bg-white/[0.08] border border-white/[0.08] text-white/70 hover:text-white transition"
            title="Kembali ke Semua Turnamen"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>

          {tournament.logo && (
            <img
              src={tournament.logo}
              alt=""
              className="w-9 h-9 object-contain rounded-lg admin-bg-canvas p-1 border border-white/[0.08]"
            />
          )}

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-[-0.02em] text-white leading-tight">
                {tournament.name}
              </h1>
              <span
                className="px-2 py-0.5 rounded-full font-mono text-[10px] font-bold uppercase border"
                style={{
                  backgroundColor: `${gameMeta.accent}18`,
                  borderColor: `${gameMeta.accent}55`,
                  color: gameMeta.accent
                }}
              >
                {gameMeta.shortLabel}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-white/45 mt-0.5">
              <span>
                {tournament.participants?.length || 0} {isBattleRoyale ? 'squad' : 'tim'}
              </span>
              <span>·</span>
              <span className="text-white/70">/t/{tournament.slug}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              savePatch({
                visibility: tournament.visibility === 'public' ? 'private' : 'public'
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg admin-bg-canvas border border-white/[0.08] hover:border-white/20 text-xs font-medium transition"
            style={{
              color: tournament.visibility === 'public' ? '#25c471' : '#8a8380'
            }}
          >
            {tournament.visibility === 'public' ? (
              <>
                <Globe className="w-3.5 h-3.5" /> PUBLIC
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" /> PRIVATE
              </>
            )}
          </button>

          <button
            type="button"
            onClick={copyPublicUrl}
            className="f-btn-dark inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#25c471]" /> Tersalin
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-white/45" /> Salin Link
              </>
            )}
          </button>

          <button
            type="button"
            onClick={async () => {
              try {
                const res = await adminFetch('/api/backup/download');
                if (!res.ok) return;
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `kg2-esports-db-${new Date().toISOString().slice(0, 10)}.json`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                URL.revokeObjectURL(url);
              } catch {}
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 text-white/80 text-xs font-medium transition-colors"
            title="Unduh Backup Full Database (.json) sebelum/sesudah update skor"
          >
            <Download className="w-3.5 h-3.5 text-[#d4b675]" />
            Backup JSON
          </button>

          <a
            href={`/t/${tournament.slug}?section=${tab === 'draw' ? 'groups' : tab}&print=1`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#12a859]/20 hover:bg-[#12a859]/35 border border-[#25c471]/45 text-[#4be392] text-xs font-medium transition-colors"
            title="Cetak PDF langsung sesuai desain babak aktif"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak PDF
          </a>

          <a
            href={`/t/${tournament.slug}`}
            target="_blank"
            rel="noreferrer"
            className="f-btn-dark p-1.5 text-white/70 hover:text-[#f3f3f1]"
            title="Buka Halaman Publik"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>

      {/* Excel Template & Auto-Sync Bar (hidden on Setup step which already has it) */}
      {tab !== 'setup' && <ExcelSyncBar />}

      {/* Unified 4-Step Linear Tournament Pipeline */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {tournament.format === 'battle-royale' ? (
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl border border-white/[0.08] admin-bg-surface">
            {[
              { id: 'setup', step: '1', label: 'Setup & Tim' },
              { id: 'br', step: '2', label: 'Klasemen Battle Royale' }
            ].map((item) => {
              const active = tab === item.id || (item.id === 'br' && tab !== 'setup');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs transition-colors ${
                    active
                      ? 'bg-white text-[#0b0d0e] font-semibold'
                      : 'text-white/60 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <span className={`font-mono text-[10px] font-bold ${active ? 'text-[#0b0d0e]/70' : 'text-amber-300'}`}>
                    {item.step}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl border border-white/[0.08] admin-bg-surface">
            {[
              { id: 'setup', step: '1', label: 'Setup & Tim', show: true },
              { id: 'draw', step: '2', label: 'Undian', show: true },
              { id: 'groups', step: '3', label: 'Klasemen & Jadwal', show: enableGroupStage },
              { id: 'qual', step: '3B', label: 'Runner-Up Qual', show: enableGroupStage && Boolean(config.enableRunnerUpQual) },
              { id: 'bracket', step: '4', label: 'Playoff & Juara', show: true }
            ]
              .filter((x) => x.show)
              .map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs transition-colors ${
                      active
                        ? 'bg-white text-[#0b0d0e] font-semibold'
                        : 'text-white/60 hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    <span className={`font-mono text-[10px] font-bold ${active ? 'text-[#0b0d0e]/70' : 'text-[#4be392]'}`}>
                      {item.step}
                    </span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {isBattleRoyale && (
            <>
              <button
                type="button"
                onClick={syncBrToOverlay}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/45 text-amber-300 text-xs font-semibold transition"
                title="Sinkronkan klasemen & juara Booyah/WWCD ke scene Overlay BR1 & BR2"
              >
                {brSynced ? <Check className="w-3.5 h-3.5 text-[#4be392]" /> : <Sparkles className="w-3.5 h-3.5" />}
                {brSynced ? 'Terkirim ke Overlay BR!' : 'Kirim Klasemen ke Overlay BR'}
              </button>
              <button
                type="button"
                onClick={() => {
                  syncBrToOverlay();
                  onStreamMatch?.();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#25c471] hover:bg-[#34d982] text-[#060807] text-xs font-bold transition"
              >
                <Radio className="w-3.5 h-3.5" />
                Buka Stream Deck {gameMeta.label}
              </button>
            </>
          )}

          <select
            value={gameId}
            onChange={(e) => {
              const nextGame = e.target.value;
              const nextMeta = GAME_PRESETS[nextGame] || GAME_PRESETS.mlbb;
              const nextIsBr = nextMeta.format === 'battle-royale';
              savePatch({
                game: nextGame,
                format: nextMeta.format,
                brPreset: nextMeta.brPreset,
                subtitle: nextMeta.subtitle
              });
              if (nextIsBr) setTab('br');
              else if (tab === 'br') setTab('groups');
            }}
            className="f-input px-3 py-1.5 font-mono text-[11px] uppercase"
            title="Pilih cabang game turnamen"
          >
            <option value="mlbb">GAME: MOBILE LEGENDS (5V5)</option>
            <option value="freefire">GAME: FREE FIRE (BR)</option>
            <option value="pubgm">GAME: PUBG MOBILE (BR)</option>
          </select>

          <select
            value={tournament.status || 'live'}
            onChange={(e) => savePatch({ status: e.target.value })}
            className="f-input px-3 py-1.5 font-mono text-[11px] uppercase"
          >
            <option value="setup">STATUS: SETUP</option>
            <option value="draw">STATUS: UNDIAN</option>
            <option value="live">STATUS: BERLANGSUNG</option>
            <option value="completed">STATUS: SELESAI</option>
          </select>
        </div>
      </div>

      {/* Content */}
      {tab === 'setup' && (
        <div className="-mx-4 sm:-mx-6">
          <TournamentWizardView
            tournament={tournament}
            state={state}
            emit={emit}
            onBackToHub={onBackToHub}
            onFinishWizard={() =>
              setTab(tournament.format === 'battle-royale' ? 'br' : enableGroupStage ? 'groups' : 'bracket')
            }
          />
        </div>
      )}
      {tab !== 'setup' && (tab === 'br' || tournament.format === 'battle-royale') && (
        <BattleRoyaleManager tournament={tournament} onSavePatch={savePatch} />
      )}
      {tab === 'groups' && tournament.format !== 'battle-royale' && renderGroupSection(groups, false)}
      {tab === 'qual' && tournament.format !== 'battle-royale' && renderGroupSection(qualGroups, true)}
      {tab === 'draw' && tournament.format !== 'battle-royale' && (
        <StageRouletteDrawPanel
          tournament={tournament}
          state={state}
          emit={emit}
          onSavePatch={savePatch}
          onFinishTab={(next) => setTab(next)}
        />
      )}
      {tab === 'bracket' && tournament.format !== 'battle-royale' && (
        <div className="space-y-8">
          {playoffMatches.length === 0 ? (
            <div className="border border-white/[0.09] rounded-[18px] py-16 text-center space-y-4 admin-bg-surface">
              <div className="font-mono text-xs uppercase text-white/45">
                PLAYOFF BRACKET BELUM DIBUAT.
              </div>
              <button
                type="button"
                onClick={handleGeneratePlayoff}
                className="f-btn-light px-4 py-2 text-xs"
              >
                Generate Playoff Bracket
              </button>
            </div>
          ) : (
            [
              { key: 'upper', title: 'UPPER BRACKET' },
              { key: 'lower', title: 'LOWER BRACKET' },
              { key: 'final', title: 'GRAND FINAL' }
            ].map((sec) => {
              const items = playoffMatches.filter((m) => m.bracket === sec.key);
              if (items.length === 0) return null;
              return (
                <div key={sec.key} className="space-y-3">
                  <div className="f-eyebrow">{sec.title}</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {items.map((m) => {
                      const b = m.blueId ? teamMap.get(m.blueId) : null;
                      const r = m.redId ? teamMap.get(m.redId) : null;
                      const onStream = isMatchStreaming('playoff', m.id);
                      const bo =
                        Number(m.bestOf) ||
                        (m.bracket === 'final'
                          ? Number(config.grandFinalBestOf) || 5
                          : Number(config.playoffBestOf) || 3);
                      return (
                        <div
                          key={m.id}
                          className={`admin-bg-surface border rounded-[18px] overflow-hidden ${
                            onStream
                              ? 'border-[#d4b675]'
                              : m.bracket === 'final'
                                ? 'border-[#d4b675]/50'
                                : 'border-white/[0.09]'
                          }`}
                        >
                          <div className="px-3.5 py-2 admin-bg-surface border-b border-white/[0.09] flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-white/80 truncate">
                                {m.label}
                              </span>
                              <select
                                value={bo}
                                onChange={(e) =>
                                  updatePlayoffMatch(m.id, { bestOf: Number(e.target.value) })
                                }
                                title="Atur Best Of khusus match bracket ini"
                                className="px-1.5 py-0.5 bg-[#12a859]/15 border border-[#25c471]/40 text-[#4be392] font-mono text-[10px] font-bold uppercase focus:outline-none cursor-pointer"
                              >
                                <option value={1} className="admin-bg-surface text-white">BO 1</option>
                                <option value={3} className="admin-bg-surface text-white">BO 3</option>
                                <option value={5} className="admin-bg-surface text-white">BO 5</option>
                                <option value={7} className="admin-bg-surface text-white">BO 7</option>
                              </select>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updatePlayoffMatch(m.id, { completed: !m.completed })
                                }
                                className="px-2 py-0.5 rounded-[8px] font-mono text-[10px] uppercase border border-white/[0.09] admin-bg-canvas"
                                style={{ color: m.completed ? '#25c471' : '#8a8380' }}
                              >
                                {m.completed ? 'SELESAI' : 'TANDAI'}
                              </button>
                              <button
                                type="button"
                                disabled={!b || !r}
                                onClick={() =>
                                  handleSendToStream({
                                    source: 'playoff',
                                    match: m,
                                    label: `${m.round} · ${m.label}`,
                                    bestOf: bo
                                  })
                                }
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[8px] font-mono text-[10px] uppercase border disabled:opacity-30 ${
                                  onStream
                                    ? 'admin-bg-canvas border-[#d4b675] text-[#d4b675]'
                                    : 'bg-white border-white text-[#080a09] font-medium'
                                }`}
                              >
                                <Radio className="w-3 h-3" />
                                {onStream ? 'LIVE' : 'STREAM'}
                              </button>
                            </div>
                          </div>

                          <div className="p-3 space-y-2">
                            {[
                              { side: 'blue', team: b, score: m.blueScore, key: 'blueScore' },
                              { side: 'red', team: r, score: m.redScore, key: 'redScore' }
                            ].map((row) => (
                              <div
                                key={row.side}
                                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[12px] admin-bg-canvas border border-white/[0.09]"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  {row.team?.logo && (
                                    <img
                                      src={row.team.logo}
                                      alt=""
                                      className="w-4 h-4 object-contain shrink-0"
                                    />
                                  )}
                                  <span
                                    className={`text-xs truncate ${
                                      row.team ? 'text-[#f3f3f1]' : 'text-white/45'
                                    }`}
                                  >
                                    {row.team?.name || 'TBD'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={!row.team}
                                    onClick={() =>
                                      updatePlayoffMatch(m.id, {
                                        [row.key]: Math.max(0, (Number(row.score) || 0) - 1)
                                      })
                                    }
                                    className="p-1 text-white/45 hover:text-[#f3f3f1] disabled:opacity-30"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="font-mono text-sm text-[#f3f3f1] w-5 text-center tabular-nums">
                                    {row.score ?? 0}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={!row.team}
                                    onClick={() =>
                                      updatePlayoffMatch(m.id, {
                                        [row.key]: (Number(row.score) || 0) + 1
                                      })
                                    }
                                    className="p-1 text-white/45 hover:text-[#f3f3f1] disabled:opacity-30"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            ))}

                            {/* Clean compact Playoff Detail footer */}
                            <div className="pt-2 border-t border-white/[0.07] flex items-center justify-between gap-2 font-mono text-[10px]">
                              <div className="flex flex-wrap items-center gap-2 text-white/50">
                                {(m.blueKills > 0 || m.redKills > 0) && (
                                  <span>
                                    KILL <strong className="text-sky-300">{m.blueKills ?? 0}</strong>/
                                    <strong className="text-rose-300">{m.redKills ?? 0}</strong>
                                  </span>
                                )}
                                {m.durationStr && <span>DUR {m.durationStr}</span>}
                                {m.scheduleTime && <span>JAM {m.scheduleTime}</span>}
                                {m.isWo && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                                    WO
                                  </span>
                                )}
                                {!(m.blueKills || m.redKills || m.durationStr || m.scheduleTime || m.isWo) && (
                                  <span className="text-white/30">Belum ada detail</span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setDetailTarget({
                                    kind: 'playoff',
                                    matchId: m.id,
                                    label: `${m.round} · ${m.label}`
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg admin-bg-canvas hover:bg-white/[0.08] border border-white/[0.09] text-white/70 hover:text-white transition shrink-0"
                              >
                                <Sliders className="w-3 h-3" />
                                Detail
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ================= MODAL: EDIT DETAIL MATCH (KILL, DURASI, JAM, WO) ================= */}
      {detailTarget && (() => {
        const matchObj =
          detailTarget.kind === 'playoff'
            ? playoffMatches.find((x) => x.id === detailTarget.matchId)
            : (detailTarget.isQual ? qualGroups : groups)
                .find((g) => g.id === detailTarget.groupId)
                ?.matches?.find((x) => x.id === detailTarget.matchId);
        if (!matchObj) return null;
        const bTeam = matchObj.blueId ? teamMap.get(matchObj.blueId) : null;
        const rTeam = matchObj.redId ? teamMap.get(matchObj.redId) : null;
        const patchMatch = (patch) => {
          if (detailTarget.kind === 'playoff') {
            updatePlayoffMatch(detailTarget.matchId, patch);
          } else {
            updateGroupMatch(detailTarget.isQual, detailTarget.groupId, detailTarget.matchId, patch);
          }
        };

        return (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
            <div className="w-full max-w-md admin-bg-surface border border-white/[0.1] rounded-2xl p-5 space-y-4 shadow-2xl">
              <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-3">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#d4b675]">
                    {detailTarget.label}
                  </div>
                  <h3 className="text-sm font-semibold text-white mt-0.5">
                    {bTeam?.name || 'TBD'} vs {rTeam?.name || 'TBD'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailTarget(null)}
                  className="p-1.5 rounded-lg text-white/45 hover:text-white hover:bg-white/[0.06] transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1.5">
                  <span className="block text-[11px] text-sky-300 font-medium">
                    Total Kill ({bTeam?.shortName || 'Blue'})
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={matchObj.blueKills ?? 0}
                    onChange={(e) =>
                      patchMatch({ blueKills: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-full px-3 py-2 rounded-lg admin-bg-canvas border border-white/[0.1] text-sm font-mono font-bold text-sky-300 text-center"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="block text-[11px] text-rose-300 font-medium">
                    Total Kill ({rTeam?.shortName || 'Red'})
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={matchObj.redKills ?? 0}
                    onChange={(e) =>
                      patchMatch({ redKills: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-full px-3 py-2 rounded-lg admin-bg-canvas border border-white/[0.1] text-sm font-mono font-bold text-rose-300 text-center"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="block text-[11px] text-white/60 font-medium">
                    Durasi Kemenangan (MM:SS)
                  </span>
                  <input
                    type="text"
                    value={matchObj.durationStr || ''}
                    onChange={(e) =>
                      patchMatch({
                        durationStr: e.target.value,
                        durationSec: parseDurationSec(e.target.value)
                      })
                    }
                    placeholder="14:30"
                    className="w-full px-3 py-2 rounded-lg admin-bg-canvas border border-white/[0.1] text-sm font-mono text-white text-center"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="block text-[11px] text-white/60 font-medium">
                    Jam Jadwal (WIB)
                  </span>
                  <input
                    type="text"
                    value={matchObj.scheduleTime || ''}
                    onChange={(e) => patchMatch({ scheduleTime: e.target.value })}
                    placeholder="09:00"
                    className="w-full px-3 py-2 rounded-lg admin-bg-canvas border border-white/[0.1] text-sm font-mono text-white text-center"
                  />
                </label>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl admin-bg-canvas border border-white/[0.08]">
                <div>
                  <div className="text-xs font-medium text-white">Walk Out (WO)</div>
                  <div className="text-[10.5px] text-white/45">
                    Otomatis set Durasi 15:00 &amp; Kill 10–0 untuk pemenang
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextWo = !matchObj.isWo;
                    const bWon = (Number(matchObj.blueScore) || 0) >= (Number(matchObj.redScore) || 0);
                    patchMatch({
                      isWo: nextWo,
                      ...(nextWo && detailTarget.kind === 'group'
                        ? {
                            durationStr: '15:00',
                            durationSec: 900,
                            blueKills: bWon ? 10 : 0,
                            redKills: bWon ? 0 : 10,
                            completed: true
                          }
                        : {})
                    });
                  }}
                  className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold uppercase border transition ${
                    matchObj.isWo
                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                      : 'bg-white/[0.04] border-white/[0.1] text-white/55 hover:text-white'
                  }`}
                >
                  {matchObj.isWo ? 'WO: ON' : 'WO: OFF'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="w-full py-2.5 rounded-lg bg-white hover:bg-white/90 text-[#0b0d0e] text-xs font-semibold transition"
              >
                Selesai &amp; Tutup
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
