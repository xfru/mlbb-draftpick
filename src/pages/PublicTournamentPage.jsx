import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  Trophy,
  Lock,
  ArrowLeft,
  Radio,
  Users,
  Printer,
  FileDown,
  CalendarDays,
  X,
  Clock,
  Swords
} from 'lucide-react';
import { useDraft } from '../context/DraftContext.jsx';
import { computeGroupStandings, getGroupTieBreakerNotes } from '../../shared/tournamentEngine.js';
import PlayoffBracketTree from '../components/PlayoffBracketTree.jsx';
import BattleRoyaleManager from '../components/BattleRoyaleManager.jsx';
import { DEFAULT_PLAYER_ROLES, getRoleDisplayIndices } from '../components/RoleIcon.jsx';

export default function PublicTournamentPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const { state, tournament: activeTournament, connected } = useDraft();
  const initialSection = searchParams.get('section');
  const [section, setSection] = useState(
    initialSection === 'qual' || initialSection === 'bracket' || initialSection === 'schedule'
      ? initialSection
      : 'groups'
  );
  const [scheduleFilter, setScheduleFilter] = useState('all'); // 'all' | 'upcoming' | 'completed' | 'group' | 'qual' | 'playoff'
  const [selectedTeamId, setSelectedTeamId] = useState(null);
  const [printMode, setPrintMode] = useState(null); // null | 'current' | 'all'
  const autoPrintedRef = useRef(false);
  const [loadedTournament, setLoadedTournament] = useState(null);
  const [accessState, setAccessState] = useState('loading');
  const [privateTitle, setPrivateTitle] = useState('');

  const targetSlug = slug || 'latest';

  const fetchTournament = () => {
    const token = localStorage.getItem('kg2_admin_token') || '';
    fetch(`/api/public/tournaments/${encodeURIComponent(targetSlug)}`, {
      headers: token ? { 'x-admin-token': token } : {}
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (res.status === 403 && data.private) {
          setPrivateTitle(data.name || '');
          setAccessState('private');
          return;
        }
        if (!res.ok || !data.tournament) {
          setAccessState('not_found');
          return;
        }
        setLoadedTournament(data.tournament);
        setAccessState('ok');
      })
      .catch(() => setAccessState('not_found'));
  };

  useEffect(() => {
    setAccessState('loading');
    fetchTournament();
  }, [targetSlug]);

  useEffect(() => {
    if (!activeTournament || !loadedTournament) return;
    if (activeTournament.id === loadedTournament.id) {
      if (activeTournament.visibility === 'private' && !localStorage.getItem('kg2_admin_token')) {
        setPrivateTitle(activeTournament.name || '');
        setAccessState('private');
        return;
      }
      setLoadedTournament(activeTournament);
    }
  }, [activeTournament]);

  const tournament = loadedTournament;

  useEffect(() => {
    if (tournament?.name) {
      document.title = `${tournament.name} — KG2 Esports SMK Karya Guna 2 Bekasi`;
      if (tournament.config?.enableGroupStage === false && section === 'groups') {
        setSection('bracket');
      }
    }
  }, [tournament?.name, tournament?.config?.enableGroupStage]);

  useEffect(() => {
    const onAfterPrint = () => setPrintMode(null);
    window.addEventListener('afterprint', onAfterPrint);
    return () => window.removeEventListener('afterprint', onAfterPrint);
  }, []);

  const triggerPdfPrint = (mode = 'current') => {
    setPrintMode(mode);
    setTimeout(() => {
      window.print();
    }, 180);
  };

  useEffect(() => {
    if (autoPrintedRef.current || accessState !== 'ok' || !loadedTournament) return;
    const p = searchParams.get('print');
    if (p === '1' || p === 'true' || p === 'all') {
      autoPrintedRef.current = true;
      triggerPdfPrint(p === 'all' ? 'all' : 'current');
    }
  }, [accessState, loadedTournament, searchParams]);

  const teamMap = useMemo(() => {
    const m = new Map();
    (tournament?.participants || []).forEach((t) => m.set(t.id, t));
    return m;
  }, [tournament?.participants]);

  const playoffPots = useMemo(() => {
    const gList = tournament?.groups || [];
    const qList = tournament?.qualGroups || [];
    const winners = [];
    gList.forEach((g) => {
      const st = computeGroupStandings(g);
      if (st[0]?.teamId && st[0].points > 0) {
        winners.push({
          teamId: st[0].teamId,
          points: st[0].points,
          winDurationSec: st[0].winDurationSec || 99999,
          winDurationStr: st[0].winDurationStr || '—',
          groupName: g.name
        });
      }
    });
    winners.sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      return a.winDurationSec - b.winDurationSec;
    });
    const qWinners = [];
    qList.forEach((qg) => {
      const st = computeGroupStandings(qg);
      if (st[0]?.teamId && st[0].points > 0) {
        qWinners.push({
          teamId: st[0].teamId,
          points: st[0].points,
          winDurationStr: st[0].winDurationStr || '—',
          groupName: qg.name
        });
      }
    });
    return {
      pot1: winners.slice(0, 4),
      pot2Group: winners.slice(4, 6),
      pot2Qual: qWinners
    };
  }, [tournament?.groups, tournament?.qualGroups]);

  // Unified Match Center list across Group Stage, Runner-Up Qual, and Playoff
  const allPublicMatches = useMemo(() => {
    if (!tournament) return [];
    const list = [];
    const cfg = tournament.config || {};
    (tournament.groups || []).forEach((g) => {
      (g.matches || []).forEach((m, idx) => {
        if (!m.blueId && !m.redId) return;
        list.push({
          uid: `group:${g.id}:${m.id}`,
          source: 'group',
          groupId: g.id,
          matchId: m.id,
          stage: g.name,
          label: `${g.name} · MATCH ${idx + 1}`,
          bestOf: Number(m.bestOf) || Number(cfg.groupBestOf) || 1,
          ...m
        });
      });
    });
    (tournament.qualGroups || []).forEach((g) => {
      (g.matches || []).forEach((m, idx) => {
        if (!m.blueId && !m.redId) return;
        list.push({
          uid: `qual:${g.id}:${m.id}`,
          source: 'qual',
          groupId: g.id,
          matchId: m.id,
          stage: g.name,
          label: `${g.name} · MATCH ${idx + 1}`,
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

  const filteredPublicMatches = useMemo(() => {
    return allPublicMatches.filter((m) => {
      if (scheduleFilter === 'upcoming') return !m.completed;
      if (scheduleFilter === 'completed') return Boolean(m.completed);
      if (scheduleFilter === 'group') return m.source === 'group';
      if (scheduleFilter === 'qual') return m.source === 'qual';
      if (scheduleFilter === 'playoff') return m.source === 'playoff';
      return true;
    });
  }, [allPublicMatches, scheduleFilter]);

  const selectedTeamProfile = useMemo(() => {
    if (!selectedTeamId) return null;
    const team = teamMap.get(selectedTeamId);
    if (!team) return null;
    const teamMatches = allPublicMatches.filter(
      (m) => m.blueId === selectedTeamId || m.redId === selectedTeamId
    );
    let wins = 0;
    let losses = 0;
    let kills = 0;
    let deaths = 0;
    teamMatches.forEach((m) => {
      if (!m.completed) return;
      const isBlue = m.blueId === selectedTeamId;
      const myScore = Number(isBlue ? m.blueScore : m.redScore) || 0;
      const oppScore = Number(isBlue ? m.redScore : m.blueScore) || 0;
      if (myScore > oppScore) wins += 1;
      else if (oppScore > myScore) losses += 1;
      kills += Number(isBlue ? m.blueKills : m.redKills) || 0;
      deaths += Number(isBlue ? m.redKills : m.blueKills) || 0;
    });
    return {
      team,
      matches: teamMatches,
      wins,
      losses,
      kills,
      deaths,
      played: wins + losses
    };
  }, [selectedTeamId, teamMap, allPublicMatches]);

  if (accessState === 'private') {
    return (
      <div className="relative min-h-screen bg-[#080a09] text-[#f3f3f1] flex items-center justify-center p-6 overflow-hidden">
        <div
          className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[640px] h-[340px] rounded-full opacity-30 blur-3xl"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(22,168,92,0.32) 0%, rgba(202,171,104,0.16) 50%, transparent 75%)'
          }}
        />
        <div className="relative z-10 max-w-md w-full bg-[#0f1311] border border-white/[0.08] rounded-[20px] p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-white/[0.05] border border-white/15 flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5 text-[#d4b675]" />
          </div>
          <div className="space-y-1.5">
            <div className="f-eyebrow">PRIVATE COMPETITION</div>
            <h1 className="text-2xl font-normal tracking-[-0.025em] text-white">
              Turnamen Bersifat <span className="font-editorial italic text-[#d4b675]">Privat</span>
            </h1>
            {privateTitle && (
              <p className="font-mono text-xs text-white/70">{privateTitle}</p>
            )}
            <p className="text-xs text-white/50 pt-1 leading-relaxed">
              Admin mengatur turnamen ini ke mode Private sehingga klasemen dan bracket belum dibuka untuk publik.
            </p>
          </div>
          <Link
            to="/"
            className="f-btn-light inline-flex items-center gap-2 px-5 py-2.5 text-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Beranda KG2
          </Link>
        </div>
      </div>
    );
  }

  if (accessState === 'not_found') {
    return (
      <div className="min-h-screen bg-[#080a09] text-[#f3f3f1] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#0f1311] border border-white/[0.08] rounded-[20px] p-8 text-center space-y-5">
          <Trophy className="w-7 h-7 text-[#d4b675] mx-auto" />
          <div className="space-y-1">
            <div className="f-eyebrow">404 NOT FOUND</div>
            <h1 className="text-2xl font-normal tracking-[-0.025em] text-white">
              Turnamen Tidak Ditemukan
            </h1>
            <p className="text-xs text-white/50">
              Link tidak valid atau turnamen sudah dihapus oleh Admin.
            </p>
          </div>
          <Link
            to="/"
            className="f-btn-light inline-flex items-center gap-2 px-5 py-2.5 text-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Lihat Semua Turnamen KG2
          </Link>
        </div>
      </div>
    );
  }

  if (!tournament || !state) {
    return (
      <div className="min-h-screen bg-[#080a09] text-white/50 flex items-center justify-center font-mono text-xs uppercase tracking-widest">
        MEMUAT BRACKET KG2 ESPORTS...
      </div>
    );
  }

  const { config = {}, groups = [], qualGroups = [], playoffMatches = [] } = tournament;
  const { match, teams } = state;

  const activeRef = state?.match?.activeMatchRef || null;
  const isThisTournamentStreaming =
    Boolean(activeRef) &&
    activeRef.source !== 'quick' &&
    (activeRef.tournamentId
      ? activeRef.tournamentId === tournament.id
      : activeTournament?.id === tournament.id);

  const gf = playoffMatches.find((m) => m.id === 'gf');
  const champId =
    gf?.completed && gf.blueScore !== gf.redScore
      ? gf.blueScore > gf.redScore
        ? gf.blueId
        : gf.redId
      : null;
  const champTeam = champId ? teamMap.get(champId) : null;

  const renderGroupCards = (list, isQual = false) => {
    if (!list || list.length === 0) {
      return (
        <div className="border border-white/[0.08] rounded-[20px] py-16 text-center font-mono text-xs text-white/45 bg-[#0f1311]">
          {isQual
            ? 'BABAK RUNNER-UP QUALIFICATION BELUM DIMULAI.'
            : 'PEMBAGIAN GRUP BELUM DIUMUMKAN.'}
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {/* Clean Color Legend Note + Phase Format BO */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[#0f1311] border border-white/[0.08] font-mono text-[11px] text-white/75">
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-white/45 uppercase tracking-wider">Keterangan Warna:</span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 bg-[#12a859]/35 border-l-2 border-[#25c471]" />
              <span className="text-[#4be392] font-semibold">
                {isQual ? 'Peringkat #1 — Lolos ke Playoff' : 'Peringkat #1 — Juara Grup (Lolos Playoff)'}
              </span>
            </span>
            {!isQual && config.enableRunnerUpQual && (
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 bg-[#c8ab6a]/25 border-l-2 border-[#d4b675]" />
                <span className="text-[#d4b675] font-semibold">
                  Peringkat #2 — Runner-Up (Kualifikasi Runner-Up)
                </span>
              </span>
            )}
          </div>
          <span className="px-2.5 py-0.5 bg-[#12a859]/15 border border-[#25c471]/40 text-[#4be392] font-bold uppercase tracking-wider">
            FORMAT: BO {isQual ? config.qualBestOf || 1 : config.groupBestOf || 1}
          </span>
        </div>

        <div className={`grid grid-cols-1 md:grid-cols-2 ${isQual ? 'lg:grid-cols-2 print-grid-2' : 'lg:grid-cols-3 print-grid-3'} gap-5`}>
        {list.map((g) => {
          const standings = computeGroupStandings(g);
          const tieNotes = getGroupTieBreakerNotes(g, standings, teamMap);
          const hasAnyDuration = standings.some((r) => r.winDurationSec > 0);
          const completedMatches = (g.matches || []).filter((m) => m.completed);
          return (
            <div
              key={g.id}
              className="print-break-avoid bg-[#0f1311] border border-white/[0.08] hover:border-white/[0.16] overflow-hidden flex flex-col transition-colors"
            >
              <div className="px-5 py-3.5 bg-white/[0.02] border-b border-white/[0.07] flex items-center justify-between">
                <span className="text-sm font-medium tracking-[-0.01em] text-white">
                  {g.name}
                </span>
                <span className="px-2.5 py-0.5 bg-white/[0.05] border border-white/10 font-mono text-[10px] uppercase text-[#d4b675]">
                  {isQual ? 'Top 1 → Playoff' : 'Pos 1 Juara · Pos 2 Runner-Up'}
                </span>
              </div>

              <div className="p-4">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="font-mono text-[10px] text-white/40 uppercase border-b border-white/[0.07]">
                      <th className="py-1.5 text-left w-6 font-normal">#</th>
                      <th className="py-1.5 text-left font-normal">TIM</th>
                      <th className="py-1.5 text-center w-10 font-normal">W-L</th>
                      <th className="py-1.5 text-center w-12 font-normal">K/D</th>
                      <th className="py-1.5 text-center w-14 font-normal">
                        {hasAnyDuration ? 'DUR WIN' : 'DIFF'}
                      </th>
                      <th className="py-1.5 text-right w-9 font-normal">PTS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {standings.map((r, idx) => {
                      const team = teamMap.get(r.teamId);
                      const isTop1 = idx === 0 && r.points > 0;
                      const isQualSlot = !isQual && idx === 1 && r.points > 0 && config.enableRunnerUpQual;
                      return (
                        <tr
                          key={r.teamId}
                          className={`border-b border-white/[0.04] last:border-0 ${
                            isTop1
                              ? 'bg-[#12a859]/[0.1]'
                              : isQualSlot
                                ? 'bg-[#c8ab6a]/[0.07]'
                                : ''
                          }`}
                        >
                          <td className="py-2 font-mono text-[11px] text-white/55 pl-1.5 align-middle">
                            {idx + 1}
                          </td>
                          <td className="py-2 text-white align-middle max-w-[165px]">
                            <button
                              type="button"
                              onClick={() => setSelectedTeamId(r.teamId)}
                              className="flex items-center gap-2 flex-nowrap min-w-0 text-left hover:text-[#4be392] transition-colors group"
                              title="Klik untuk melihat Profil & Roster Tim"
                            >
                              {team?.logo && (
                                <img
                                  src={team.logo}
                                  alt=""
                                  className="w-4 h-4 object-contain shrink-0"
                                />
                              )}
                              <span className="truncate font-medium whitespace-nowrap group-hover:underline">
                                {team?.name || r.teamId}
                              </span>
                            </button>
                          </td>
                          <td className="py-2 text-center font-mono text-[11px] text-white/75 tabular-nums align-top">
                            {r.wins}-{r.losses}
                          </td>
                          <td className="py-2 text-center font-mono text-[11px] tabular-nums align-top">
                            {r.kills === 0 && r.deaths === 0 ? (
                              <span className="text-white/35">—</span>
                            ) : (
                              <span
                                className={
                                  r.killDiff > 0
                                    ? 'text-emerald-300'
                                    : r.killDiff < 0
                                      ? 'text-rose-400'
                                      : 'text-white/60'
                                }
                              >
                                {r.killDiff > 0 ? `+${r.killDiff}` : r.killDiff}
                              </span>
                            )}
                          </td>
                          <td className="py-2 text-center font-mono text-[11px] text-white/60 tabular-nums align-top">
                            {hasAnyDuration
                              ? r.winDurationStr
                              : r.gameDiff > 0
                                ? `+${r.gameDiff}`
                                : r.gameDiff}
                          </td>
                          <td
                            className="py-2 text-right font-mono text-xs font-bold tabular-nums pr-1 align-top"
                            style={{ color: isTop1 ? '#4be392' : '#d4b675' }}
                          >
                            {r.points}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {/* Short & Clean Tie-Breaker Box whenever points are tied */}
                {tieNotes.length > 0 && (
                  <div className="mt-3 p-3 bg-amber-500/[0.08] border border-amber-400/35 space-y-1.5">
                    {tieNotes.map((n, ni) => (
                      <div key={ni} className="space-y-1.5">
                        <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                          ⚡ {n.title}
                        </div>
                        <div className="text-[11px] text-white/65">{n.detail}</div>
                        {Array.isArray(n.items) && n.items.length > 0 && (
                          <div className="space-y-1 pt-0.5">
                            {n.items.map((it) => (
                              <div
                                key={it.rank}
                                className="flex items-center justify-between font-mono text-[11px] px-2 py-1 bg-black/35"
                              >
                                <span className="text-white font-medium">
                                  #{it.rank} {it.name}
                                </span>
                                <span className="text-amber-300">{it.stat}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {completedMatches.length > 0 && (
                <div className="px-5 py-3 bg-black/25 border-t border-white/[0.06] space-y-1.5">
                  <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-white/40">
                    HASIL MATCH ({completedMatches.length}/{(g.matches || []).length})
                  </div>
                  {completedMatches.map((m) => {
                    const b = teamMap.get(m.blueId);
                    const r = teamMap.get(m.redId);
                    const bWon = (Number(m.blueScore) || 0) > (Number(m.redScore) || 0);
                    const rWon = (Number(m.redScore) || 0) > (Number(m.blueScore) || 0);
                    return (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-2 text-[11px] text-white/65"
                      >
                        <span className={`truncate flex-1 ${bWon ? 'text-white font-semibold' : ''}`}>
                          {b?.shortName || b?.name}
                        </span>
                        <span className="font-mono text-[#d4b675] px-1.5 tabular-nums shrink-0">
                          {m.blueScore}-{m.redScore}
                          {m.isWo ? ' (WO)' : m.durationStr ? ` · ${m.durationStr}` : ''}
                        </span>
                        <span className={`truncate flex-1 text-right ${rWon ? 'text-white font-semibold' : ''}`}>
                          {r?.shortName || r?.name}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
        </div>
      </div>
    );
  };

  return (
    <div className="relative min-h-screen w-full bg-[#080a09] text-[#f3f3f1] overflow-x-hidden">
      {/* Top Ambient Emerald + Gold Stage Light */}
      <div
        className="pointer-events-none absolute -top-36 left-1/2 -translate-x-1/2 w-[900px] h-[380px] rounded-full opacity-30 blur-3xl"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(22,168,92,0.3) 0%, rgba(202,171,104,0.16) 48%, transparent 75%)'
        }}
      />

      {/* Top Header Matching Landing Page */}
      <header className="no-print sticky top-0 z-30 bg-[#080a09]/85 backdrop-blur-md border-b border-white/[0.07] px-6 sm:px-10 py-4">
        <div className="max-w-[1200px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="w-9 h-9 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 flex items-center justify-center text-white/80 hover:text-white transition-colors"
              title="Kembali ke Beranda KG2"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>

            <Link to="/" className="hidden sm:flex items-baseline gap-1 pr-3 border-r border-white/10">
              <span className="text-[17px] font-semibold tracking-[-0.03em] text-white">
                KG2
              </span>
              <span className="font-editorial italic text-[19px] text-[#c8ab6a]">
                esports
              </span>
            </Link>

            <div>
              <h1 className="text-sm sm:text-base font-medium tracking-[-0.015em] text-white">
                {tournament.name}
              </h1>
              <div className="flex items-center gap-2 text-[11px] text-white/45">
                <span className="inline-flex items-center gap-1.5 text-[#4be392]">
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: connected ? '#25c471' : '#c8ab6a' }}
                  />
                  {connected ? 'Live Sync' : 'Reconnecting'}
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Users className="w-3 h-3" />
                  {tournament.participants?.length || 0} Tim
                </span>
              </div>
            </div>
          </div>

          {/* Pill Phase Switcher + PDF Print Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <nav className="flex items-center gap-1 p-1 rounded-full border border-white/15 bg-white/[0.03]">
              {config.enableGroupStage !== false && (
                <button
                  type="button"
                  onClick={() => setSection('groups')}
                  className={`px-4 py-1.5 rounded-full text-xs transition-colors ${
                    section === 'groups'
                      ? 'bg-white text-[#080a09] font-medium'
                      : 'text-white/65 hover:text-white'
                  }`}
                >
                  Group Stage
                </button>
              )}
              {config.enableGroupStage !== false && config.enableRunnerUpQual && (
                <button
                  type="button"
                  onClick={() => setSection('qual')}
                  className={`px-4 py-1.5 rounded-full text-xs transition-colors ${
                    section === 'qual'
                      ? 'bg-white text-[#080a09] font-medium'
                      : 'text-white/65 hover:text-white'
                  }`}
                >
                  Runner-Up Qual
                </button>
              )}
              <button
                type="button"
                onClick={() => setSection('bracket')}
                className={`px-4 py-1.5 rounded-full text-xs transition-colors ${
                  section === 'bracket'
                    ? 'bg-white text-[#080a09] font-medium'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                Playoff Bracket
              </button>
              <button
                type="button"
                onClick={() => setSection('schedule')}
                className={`px-4 py-1.5 rounded-full text-xs transition-colors inline-flex items-center gap-1.5 ${
                  section === 'schedule'
                    ? 'bg-white text-[#080a09] font-medium'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5" />
                Jadwal &amp; Hasil
              </button>
            </nav>

            <button
              type="button"
              onClick={() => triggerPdfPrint('current')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#12a859]/20 hover:bg-[#12a859]/35 border border-[#25c471]/45 text-[#4be392] text-xs font-medium transition-colors"
              title="Cetak / Simpan PDF halaman aktif sesuai desain"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak PDF</span>
            </button>

            <button
              type="button"
              onClick={() => triggerPdfPrint('all')}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#c8ab6a]/15 hover:bg-[#c8ab6a]/28 border border-[#c8ab6a]/40 text-[#d4b675] text-xs font-medium transition-colors"
              title="Cetak semua babak (Group Stage, Runner-Up Qual, Playoff Bracket) dalam 1 PDF"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">PDF Semua</span>
            </button>
          </div>
        </div>
      </header>

      <main className="print-main relative z-10 max-w-[1200px] mx-auto px-6 sm:px-10 py-10 space-y-8">
        {/* Official Print-Only Championship Header */}
        <div className="hidden print-only items-center justify-between pb-4 border-b border-white/15">
          <div className="flex items-center gap-3.5">
            <img
              src={tournament.logo || '/brand/kg2-esports-logo.png'}
              alt=""
              className="w-11 h-11 object-contain"
            />
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#d4b675]">
                KG2 ESPORTS · SMK KARYA GUNA 2 BEKASI
              </div>
              <div className="text-xl font-semibold text-white tracking-[-0.02em]">
                {tournament.name}
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="inline-block px-3 py-1 bg-[#12a859]/25 border border-[#25c471]/50 font-mono text-[11px] font-bold uppercase tracking-widest text-[#4be392]">
              {printMode === 'all'
                ? 'DOKUMEN LENGKAP (3 BABAK)'
                : section === 'groups'
                  ? 'GROUP STAGE'
                  : section === 'qual'
                    ? 'RUNNER-UP QUALIFICATION'
                    : 'PLAYOFF BRACKET'}
            </div>
            <div className="font-mono text-[10px] text-white/45 mt-1">
              esport.smkkg2.sch.id · {new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}
            </div>
          </div>
        </div>

        {/* Hero Title Banner */}
        <div className="no-print flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/[0.08]">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full border border-white/15 bg-white/[0.04] text-[10.5px] text-[#d4b675] mb-3">
              {tournament.subtitle || 'SEASON 1 · OFFICIAL BRACKET'}
            </div>
            <h2 className="text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-white">
              {tournament.name}{' '}
              <span className="font-editorial italic text-[#25c471]">
                Standings
              </span>
            </h2>
          </div>
          <div className="font-mono text-xs text-white/45">
            /t/{tournament.slug}
          </div>
        </div>

        {/* Live Match Highlight (when actively streaming) */}
        {isThisTournamentStreaming && (
          <div
            className="rounded-[20px] border border-[#38b877]/45 px-6 py-4 flex flex-wrap items-center justify-between gap-4"
            style={{
              background:
                'radial-gradient(120% 100% at 50% 100%, rgba(29, 138, 82, 0.35) 0%, rgba(164, 138, 78, 0.2) 50%, rgba(15, 20, 17, 0.96) 100%)'
            }}
          >
            <div className="flex items-center gap-2 text-xs text-[#4be392]">
              <Radio className="w-4 h-4 animate-pulse" />
              <span className="font-mono uppercase tracking-wider">
                ON STREAM · {match?.matchLabel} (BO{match?.bestOf || 3})
              </span>
            </div>

            <div className="flex items-center gap-4">
              <span className="text-sm font-medium text-white">{teams.blue.name}</span>
              <span className="font-mono text-lg px-3.5 py-1 rounded-full bg-black/50 border border-white/15 text-[#d4b675] tabular-nums">
                {teams.blue.score ?? 0} : {teams.red.score ?? 0}
              </span>
              <span className="text-sm font-medium text-white">{teams.red.name}</span>
            </div>
          </div>
        )}

        {/* Champion Banner */}
        {champTeam && (
          <div
            className="rounded-[20px] border border-[#d4b675]/50 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            style={{
              background:
                'radial-gradient(120% 100% at 50% 100%, rgba(200,171,106,0.32) 0%, rgba(18,168,89,0.18) 55%, rgba(15,19,17,0.96) 100%)'
            }}
          >
            <div className="space-y-1">
              <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#d4b675]">
                TOURNAMENT CHAMPION
              </div>
              <div className="text-3xl font-normal tracking-[-0.03em] text-white">
                {champTeam.name}
              </div>
            </div>
            <Trophy className="w-9 h-9 text-[#d4b675]" />
          </div>
        )}

        {/* Active Section (or Battle Royale Standings if BR format) */}
        {tournament.format === 'battle-royale' ? (
          <section className="space-y-4">
            <BattleRoyaleManager
              tournament={tournament}
              isPublic
              onSelectTeam={setSelectedTeamId}
            />
          </section>
        ) : (
          <>
        {(printMode === 'all' ? config.enableGroupStage !== false : section === 'groups') && (
          <section className="space-y-4">
            {printMode === 'all' && (
              <div className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#4be392] border-l-2 border-[#25c471] pl-3">
                01 · GROUP STAGE STANDINGS
              </div>
            )}
            {renderGroupCards(groups, false)}
          </section>
        )}

        {(printMode === 'all'
          ? config.enableGroupStage !== false && config.enableRunnerUpQual
          : section === 'qual') && (
          <section className={`space-y-4 ${printMode === 'all' ? 'print-page-break' : ''}`}>
            {printMode === 'all' && (
              <div className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#d4b675] border-l-2 border-[#c8ab6a] pl-3">
                02 · RUNNER-UP QUALIFICATION
              </div>
            )}
            {renderGroupCards(qualGroups, true)}
          </section>
        )}

        {(printMode === 'all' || section === 'bracket') && (
          <section className={`space-y-4 ${printMode === 'all' ? 'print-page-break' : ''}`}>
            {printMode === 'all' && (
              <div className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#4be392] border-l-2 border-[#25c471] pl-3">
                03 · PLAYOFF BRACKET
              </div>
            )}

            {/* Penjelasan Sistem Playoff & Pembagian 2-Pot */}
            {config.enableGroupStage !== false && (
              <div className="print-break-avoid bg-[#0e1311] border border-white/[0.1] p-4 sm:p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
                  <div>
                    <div className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#d4b675]">
                      REGULASI PLAYOFF · 8 TIM DOUBLE ELIMINATION (2-POT SEEDED DRAW)
                    </div>
                    <p className="text-xs text-white/65 mt-0.5">
                      Tim <b>Pot 1 (Unggulan)</b> diundi di sisi Blue dan tidak saling bertemu di Ronde 1 (<span className="font-mono text-white/85">UB QF 1–4</span>), lalu menghadapi tim <b>Pot 2 (Penantang)</b> di sisi Red. Kalah di Upper Bracket turun ke Lower Bracket; kalah di Lower Bracket gugur.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* POT 1 */}
                  <div className="bg-black/35 border border-[#25c471]/35 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#4be392]">
                        POT 1 · UNGGULAN (BLUE SIDE)
                      </span>
                      <span className="font-mono text-[9.5px] text-white/45 uppercase">
                        TOP 4 JUARA GRUP · POIN → DURASI MENANG
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {playoffPots.pot1.length > 0 ? (
                        playoffPots.pot1.map((w, idx) => {
                          const t = teamMap.get(w.teamId);
                          return (
                            <span
                              key={w.teamId}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#12a859]/15 border border-[#25c471]/35 font-mono text-[10.5px] text-white"
                            >
                              <span className="text-[#4be392] font-bold">#{idx + 1}</span>
                              {t?.logo && (
                                <img src={t.logo} alt="" className="w-3.5 h-3.5 object-contain" />
                              )}
                              <span className="font-semibold">{t?.name || w.teamId}</span>
                              <span className="text-white/50 text-[9.5px]">
                                ({w.points} PTS{w.winDurationStr !== '—' ? ` · ${w.winDurationStr}` : ''})
                              </span>
                            </span>
                          );
                        })
                      ) : (
                        <span className="font-mono text-[10.5px] text-white/40">
                          Menunggu hasil klasemen Group Stage
                        </span>
                      )}
                    </div>
                  </div>

                  {/* POT 2 */}
                  <div className="bg-black/35 border border-[#d4b675]/35 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#d4b675]">
                        POT 2 · PENANTANG (RED SIDE)
                      </span>
                      <span className="font-mono text-[9.5px] text-white/45 uppercase">
                        2 JUARA GRUP SISA + 2 JUARA RUNNER-UP QUAL
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {playoffPots.pot2Group.map((w) => {
                        const t = teamMap.get(w.teamId);
                        return (
                          <span
                            key={w.teamId}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#d4b675]/12 border border-[#d4b675]/35 font-mono text-[10.5px] text-white"
                          >
                            {t?.logo && (
                              <img src={t.logo} alt="" className="w-3.5 h-3.5 object-contain" />
                            )}
                            <span className="font-semibold">{t?.name || w.teamId}</span>
                            <span className="text-white/50 text-[9.5px]">
                              ({w.points} PTS{w.winDurationStr !== '—' ? ` · ${w.winDurationStr}` : ''})
                            </span>
                          </span>
                        );
                      })}
                      {playoffPots.pot2Qual.map((w) => {
                        const t = teamMap.get(w.teamId);
                        return (
                          <span
                            key={w.teamId}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/[0.06] border border-[#d4b675]/35 font-mono text-[10.5px] text-white"
                          >
                            <span className="text-[#d4b675] font-bold text-[9.5px]">QUAL</span>
                            {t?.logo && (
                              <img src={t.logo} alt="" className="w-3.5 h-3.5 object-contain" />
                            )}
                            <span className="font-semibold">{t?.name || w.teamId}</span>
                          </span>
                        );
                      })}
                      {Array.from({ length: Math.max(0, 2 - playoffPots.pot2Qual.length) }).map((_, i) => (
                        <span
                          key={`tbd-q-${i}`}
                          className="inline-flex items-center px-2.5 py-1 bg-white/[0.03] border border-dashed border-white/20 font-mono text-[10.5px] text-white/45"
                        >
                          JUARA QUAL {playoffPots.pot2Qual.length + i + 1} (TBD)
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="print-bracket-fit">
              <PlayoffBracketTree
                playoffMatches={playoffMatches}
                teamMap={teamMap}
                activeRef={activeRef}
                isStreaming={isThisTournamentStreaming}
                config={config}
              />
            </div>
          </section>
        )}

        {/* Match Center: Jadwal & Hasil Pertandingan */}
        {section === 'schedule' && printMode !== 'all' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0f1311] border border-white/[0.08] p-4">
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#4be392]">
                  MATCH CENTER · JADWAL &amp; HASIL PERTANDINGAN
                </div>
                <p className="text-xs text-white/55 mt-0.5">
                  Klik nama tim untuk melihat profil lengkap, roster 5 pemain, dan riwayat match.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all', label: `Semua (${allPublicMatches.length})` },
                  {
                    id: 'upcoming',
                    label: `Akan Datang (${allPublicMatches.filter((m) => !m.completed).length})`
                  },
                  {
                    id: 'completed',
                    label: `Selesai (${allPublicMatches.filter((m) => m.completed).length})`
                  },
                  { id: 'group', label: 'Group' },
                  { id: 'qual', label: 'Qual' },
                  { id: 'playoff', label: 'Playoff' }
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setScheduleFilter(f.id)}
                    className={`px-3 py-1 font-mono text-[10.5px] uppercase border transition-colors ${
                      scheduleFilter === f.id
                        ? 'bg-[#25c471]/20 border-[#25c471]/55 text-[#4be392] font-bold'
                        : 'bg-white/[0.03] border-white/10 text-white/60 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredPublicMatches.length === 0 ? (
              <div className="bg-[#0f1311] border border-white/[0.08] py-12 text-center font-mono text-xs text-white/45 uppercase">
                Belum ada pertandingan pada filter ini.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredPublicMatches.map((m) => {
                  const blue = m.blueId ? teamMap.get(m.blueId) : null;
                  const red = m.redId ? teamMap.get(m.redId) : null;
                  const bWin = m.completed && (Number(m.blueScore) || 0) > (Number(m.redScore) || 0);
                  const rWin = m.completed && (Number(m.redScore) || 0) > (Number(m.blueScore) || 0);
                  const isLive =
                    isThisTournamentStreaming &&
                    activeRef?.matchId === m.matchId &&
                    activeRef?.source === m.source;
                  const hasKills = (Number(m.blueKills) || 0) > 0 || (Number(m.redKills) || 0) > 0;

                  return (
                    <div
                      key={m.uid}
                      className={`bg-[#0f1311] border p-4 space-y-3 ${
                        isLive
                          ? 'border-[#25c471]/60 bg-[#12a859]/[0.08]'
                          : 'border-white/[0.08]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.06] font-mono text-[10px] uppercase">
                        <span className="text-[#d4b675] font-bold truncate">
                          {m.label} · BO{m.bestOf}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          {m.scheduleTime && (
                            <span className="inline-flex items-center gap-1 text-white/60">
                              <Clock className="w-3 h-3" />
                              {m.scheduleTime} WIB
                            </span>
                          )}
                          {isLive ? (
                            <span className="px-2 py-0.5 bg-[#25c471] text-[#060a08] font-black inline-flex items-center gap-1">
                              <Radio className="w-2.5 h-2.5 animate-pulse" /> LIVE
                            </span>
                          ) : m.completed ? (
                            <span className="px-2 py-0.5 bg-white/[0.06] text-white/65">
                              {m.isWo ? 'WO' : 'FINAL'}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 bg-[#d4b675]/15 text-[#d4b675]">
                              UPCOMING
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <button
                          type="button"
                          disabled={!blue}
                          onClick={() => blue && setSelectedTeamId(blue.id)}
                          className={`flex items-center gap-2.5 min-w-0 flex-1 text-left group ${
                            bWin ? 'text-white font-semibold' : 'text-white/75'
                          }`}
                        >
                          {blue?.logo && (
                            <img src={blue.logo} alt="" className="w-6 h-6 object-contain shrink-0" />
                          )}
                          <span className="truncate text-sm group-hover:text-[#4be392] group-hover:underline">
                            {blue?.name || 'TBD'}
                          </span>
                        </button>

                        <div className="px-3 py-1 bg-black/50 border border-white/10 font-mono text-base font-black text-[#d4b675] tabular-nums shrink-0">
                          {m.blueScore ?? 0} : {m.redScore ?? 0}
                        </div>

                        <button
                          type="button"
                          disabled={!red}
                          onClick={() => red && setSelectedTeamId(red.id)}
                          className={`flex items-center justify-end gap-2.5 min-w-0 flex-1 text-right group ${
                            rWin ? 'text-white font-semibold' : 'text-white/75'
                          }`}
                        >
                          <span className="truncate text-sm group-hover:text-[#4be392] group-hover:underline">
                            {red?.name || 'TBD'}
                          </span>
                          {red?.logo && (
                            <img src={red.logo} alt="" className="w-6 h-6 object-contain shrink-0" />
                          )}
                        </button>
                      </div>

                      {(hasKills || m.durationStr) && (
                        <div className="flex items-center justify-center gap-4 pt-2 border-t border-white/[0.05] font-mono text-[10.5px] text-white/50">
                          {hasKills && (
                            <span className="inline-flex items-center gap-1">
                              <Swords className="w-3 h-3 text-[#4be392]" />
                              KILL: <b className="text-sky-300">{m.blueKills ?? 0}</b> -{' '}
                              <b className="text-rose-300">{m.redKills ?? 0}</b>
                            </span>
                          )}
                          {m.durationStr && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3 text-[#d4b675]" />
                              DURASI: <b className="text-white/80">{m.durationStr}</b>
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
          </>
        )}
      </main>

      {/* Public Team Profile & Roster Modal */}
      {selectedTeamProfile && (
        <div
          className="no-print fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedTeamId(null)}
        >
          <div
            className="w-full max-w-xl bg-[#0e1311] border border-white/15 shadow-2xl max-h-[88vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-5 border-b border-white/10 flex items-center justify-between gap-4 bg-black/40">
              <div className="flex items-center gap-3.5 min-w-0">
                {selectedTeamProfile.team.logo ? (
                  <img
                    src={selectedTeamProfile.team.logo}
                    alt={selectedTeamProfile.team.name}
                    className="w-12 h-12 object-contain shrink-0 bg-black/40 border border-white/10 p-1.5"
                  />
                ) : (
                  <div className="w-12 h-12 bg-[#12a859]/20 border border-[#25c471]/40 flex items-center justify-center font-mono text-sm font-black text-[#4be392] shrink-0">
                    {selectedTeamProfile.team.shortName || 'TM'}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#d4b675]">
                    PROFIL &amp; ROSTER TIM · {tournament.name}
                  </div>
                  <h3 className="text-xl font-semibold text-white truncate">
                    {selectedTeamProfile.team.name}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTeamId(null)}
                className="p-2 bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-white/70 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Stats Summary */}
            <div className="grid grid-cols-3 gap-px bg-white/10 border-b border-white/10">
              <div className="bg-[#0b100e] p-3.5 text-center">
                <div className="font-mono text-[10px] uppercase text-white/45">REKOR W-L</div>
                <div className="font-mono text-lg font-black text-[#4be392] mt-0.5 tabular-nums">
                  {selectedTeamProfile.wins} - {selectedTeamProfile.losses}
                </div>
              </div>
              <div className="bg-[#0b100e] p-3.5 text-center">
                <div className="font-mono text-[10px] uppercase text-white/45">KILL / DEATH</div>
                <div className="font-mono text-lg font-black text-white mt-0.5 tabular-nums">
                  {selectedTeamProfile.kills} / {selectedTeamProfile.deaths}
                </div>
              </div>
              <div className="bg-[#0b100e] p-3.5 text-center">
                <div className="font-mono text-[10px] uppercase text-white/45">WIN RATE</div>
                <div className="font-mono text-lg font-black text-[#d4b675] mt-0.5 tabular-nums">
                  {selectedTeamProfile.played > 0
                    ? `${Math.round((selectedTeamProfile.wins / selectedTeamProfile.played) * 100)}%`
                    : '—'}
                </div>
              </div>
            </div>

            {/* Roster 5 Pemain */}
            <div className="p-5 space-y-4">
              <div className="space-y-2">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-white/50">
                  ROSTER RESMI
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                  {getRoleDisplayIndices(selectedTeamProfile.team.roles || DEFAULT_PLAYER_ROLES).map(
                    (idx) => {
                      const pName = selectedTeamProfile.team.players?.[idx];
                      const role =
                        (selectedTeamProfile.team.roles || DEFAULT_PLAYER_ROLES)[idx] ||
                        'PLAYER';
                      return (
                        <div
                          key={idx}
                          className="p-2.5 bg-black/40 border border-white/10 text-center"
                        >
                          <div className="font-mono text-[9.5px] font-bold uppercase text-[#4be392]">
                            {role}
                          </div>
                          <div className="text-xs font-medium text-white truncate mt-0.5">
                            {pName || `Player ${idx + 1}`}
                          </div>
                        </div>
                      );
                    }
                  )}
                </div>
              </div>

              {/* Match History */}
              <div className="space-y-2">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-white/50">
                  RIWAYAT &amp; JADWAL MATCH ({selectedTeamProfile.matches.length})
                </div>
                <div className="space-y-1.5">
                  {selectedTeamProfile.matches.map((m) => {
                    const isBlue = m.blueId === selectedTeamId;
                    const opp = teamMap.get(isBlue ? m.redId : m.blueId);
                    const myScore = Number(isBlue ? m.blueScore : m.redScore) || 0;
                    const oppScore = Number(isBlue ? m.redScore : m.blueScore) || 0;
                    const won = m.completed && myScore > oppScore;
                    const lost = m.completed && oppScore > myScore;
                    return (
                      <div
                        key={m.uid}
                        className="px-3 py-2 bg-black/35 border border-white/[0.08] flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-mono text-[9.5px] uppercase text-white/45">
                            {m.label} {m.durationStr ? `· ${m.durationStr}` : ''}
                          </div>
                          <div className="text-white/90 truncate">
                            vs <span className="font-semibold">{opp?.name || 'TBD'}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 font-mono">
                          <span className="font-bold text-[#d4b675] tabular-nums">
                            {myScore} - {oppScore}
                          </span>
                          <span
                            className={`px-2 py-0.5 text-[9.5px] font-bold uppercase ${
                              won
                                ? 'bg-[#12a859]/25 text-[#4be392]'
                                : lost
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : 'bg-white/10 text-white/60'
                            }`}
                          >
                            {won ? 'WIN' : lost ? 'LOSS' : 'NEXT'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
