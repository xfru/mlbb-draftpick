import React, { useMemo, useState } from 'react';
import {
  Trophy,
  Shuffle,
  Users,
  Settings2,
  Play,
  Check,
  Plus,
  Trash2,
  Upload,
  Tv,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import {
  drawGroups,
  computeGroupStandings,
  generatePlayoffBracket,
  generateRoundRobinMatches,
  shuffleArray
} from '../../shared/tournamentEngine.js';
import { adminFetch } from '../utils/adminAuth.js';

async function uploadLogo(file) {
  const fd = new FormData();
  fd.append('file', file);
  const res = await adminFetch('/api/upload', { method: 'POST', body: fd });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Upload gagal');
  return data.url;
}

export default function TournamentTab({
  tournament,
  savedTeams = [],
  emit,
  onSendMatchToDraft,
  hideSetupTab = false
}) {
  const [subTab, setSubTab] = useState(hideSetupTab ? 'draw' : 'setup'); // setup | draw | groups | qual | playoff
  const [bulkText, setBulkText] = useState('');
  const [newTeamName, setNewTeamName] = useState('');
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const teamMap = useMemo(() => {
    const map = new Map();
    (tournament?.participants || []).forEach((t) => map.set(t.id, t));
    return map;
  }, [tournament?.participants]);

  if (!tournament) {
    return (
      <div className="text-center py-16 text-xs text-slate-500">
        Memuat data turnamen...
      </div>
    );
  }

  const { config, participants, groups, qualGroups, playoffMatches } = tournament;

  const saveTournament = (patch) => {
    emit('tournament:save', {
      ...tournament,
      ...patch
    });
  };

  const updateConfig = (cfgPatch) => {
    saveTournament({ config: { ...config, ...cfgPatch } });
  };

  // Send any tournament match straight into Live Mode & OBS with activeMatchRef for auto-commit!
  const sendMatchToObs = (blueId, redId, stageLabel, bestOf, ref = null) => {
    const bTeam = teamMap.get(blueId);
    const rTeam = teamMap.get(redId);
    if (!bTeam || !rTeam) {
      showToast('Kedua tim harus terisi dulu!');
      return;
    }

    const defaultPlayersB = ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5'];
    const defaultPlayersR = ['Player 6', 'Player 7', 'Player 8', 'Player 9', 'Player 10'];
    const defaultRoles = ['exp', 'jungle', 'mid', 'gold', 'roam'];

    emit('match:update', {
      match: {
        matchLabel: stageLabel,
        bestOf: Number(bestOf) || 3,
        activeMatchRef: ref
      },
      blue: {
        teamId: bTeam.id,
        name: bTeam.name,
        shortName: bTeam.shortName || bTeam.name.slice(0, 4).toUpperCase(),
        logo: bTeam.logo || '',
        score: 0,
        players: Array.isArray(bTeam.players) && bTeam.players.length === 5 ? bTeam.players : defaultPlayersB,
        roles: Array.isArray(bTeam.roles) && bTeam.roles.length === 5 ? bTeam.roles : defaultRoles
      },
      red: {
        teamId: rTeam.id,
        name: rTeam.name,
        shortName: rTeam.shortName || rTeam.name.slice(0, 4).toUpperCase(),
        logo: rTeam.logo || '',
        score: 0,
        players: Array.isArray(rTeam.players) && rTeam.players.length === 5 ? rTeam.players : defaultPlayersR,
        roles: Array.isArray(rTeam.roles) && rTeam.roles.length === 5 ? rTeam.roles : defaultRoles
      }
    });
    emit('draft:resetDraft');
    emit('broadcast:resetIngame');
    emit('broadcast:setScene', { scene: 'vs' });
    showToast(`Match "${bTeam.name} vs ${rTeam.name}" dimuat ke Mode Live!`);
    if (onSendMatchToDraft) onSendMatchToDraft();
  };

  // Bulk import teams (1 line = 1 team name)
  const handleBulkImport = () => {
    const lines = bulkText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      showToast('Masukkan minimal 2 nama tim (1 baris per tim)');
      return;
    }
    const next = lines.map((name, i) => ({
      id: `t-${Date.now()}-${i + 1}`,
      name,
      shortName: name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || `T${i + 1}`,
      logo: ''
    }));
    saveTournament({
      participants: next,
      groups: [],
      qualGroups: [],
      playoffMatches: []
    });
    setBulkText('');
    showToast(`${next.length} tim berhasil diimport!`);
  };

  const handleAddTeam = () => {
    if (!newTeamName.trim()) return;
    const name = newTeamName.trim();
    const next = [
      ...participants,
      {
        id: `t-${Date.now()}`,
        name,
        shortName: name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'TIM',
        logo: ''
      }
    ];
    saveTournament({ participants: next });
    setNewTeamName('');
  };

  const handleDrawGroups = () => {
    if (participants.length < 2) {
      showToast('Tambahkan minimal 2 tim dulu');
      return;
    }
    const drawn = drawGroups(
      participants.map((p) => p.id),
      config.groupCount,
      'grp',
      'GROUP'
    );
    saveTournament({ groups: drawn, qualGroups: [], playoffMatches: [] });
    showToast(`Undian ${drawn.length} Grup berhasil untuk ${participants.length} tim!`);
  };

  const handleMoveTeamToGroup = (teamId, fromGroupId, toGroupId) => {
    if (fromGroupId === toGroupId) return;
    const nextGroups = groups.map((g) => {
      let ids = [...g.teamIds];
      if (g.id === fromGroupId) ids = ids.filter((id) => id !== teamId);
      if (g.id === toGroupId && !ids.includes(teamId)) ids.push(teamId);
      return {
        ...g,
        teamIds: ids,
        matches: generateRoundRobinMatches(g.id, ids)
      };
    });
    saveTournament({ groups: nextGroups });
  };

  const updateGroupMatch = (isQual, groupId, matchId, patch) => {
    const src = isQual ? qualGroups : groups;
    const next = src.map((g) => {
      if (g.id !== groupId) return g;
      return {
        ...g,
        matches: g.matches.map((m) => (m.id === matchId ? { ...m, ...patch } : m))
      };
    });
    saveTournament(isQual ? { qualGroups: next } : { groups: next });
  };

  const handleDrawRunnerUpQual = () => {
    if (groups.length === 0) {
      showToast('Lakukan undian & isi Group Stage dulu!');
      return;
    }
    const runnerUps = groups
      .map((g) => computeGroupStandings(g)[1]?.teamId)
      .filter(Boolean);
    if (runnerUps.length < 2) {
      showToast('Belum cukup tim Runner-Up untuk diundi');
      return;
    }
    const drawnQual = drawGroups(
      runnerUps,
      config.qualGroupCount || 2,
      'qual',
      'QUAL GROUP'
    );
    saveTournament({ qualGroups: drawnQual });
    showToast(`${runnerUps.length} Runner-Up berhasil diundi ke ${drawnQual.length} Grup Kualifikasi!`);
  };

  const handleGeneratePlayoffs = (randomize = false) => {
    const groupWinners = groups
      .map((g) => computeGroupStandings(g)[0]?.teamId)
      .filter(Boolean);

    const qualWinners = config.enableRunnerUpQual
      ? qualGroups.map((g) => computeGroupStandings(g)[0]?.teamId).filter(Boolean)
      : [];

    // If Runner-Up Qual is disabled and we need more seeds to fill 8/4 playoff slots, pull best runner-ups
    let seeds = [...groupWinners, ...qualWinners];
    const targetSize = Number(config.playoffSize) === 4 ? 4 : 8;

    if (seeds.length < targetSize && groups.length > 0) {
      const extraRunners = groups
        .map((g) => computeGroupStandings(g)[1]?.teamId)
        .filter((id) => id && !seeds.includes(id));
      seeds = [...seeds, ...extraRunners];
    }
    if (seeds.length < targetSize) {
      const fallback = participants
        .map((p) => p.id)
        .filter((id) => !seeds.includes(id));
      seeds = [...seeds, ...fallback];
    }

    seeds = seeds.slice(0, targetSize);
    if (randomize) seeds = shuffleArray(seeds);

    const bracket = generatePlayoffBracket(
      seeds,
      config.playoffFormat || 'double',
      targetSize
    );
    saveTournament({ playoffMatches: bracket });
    showToast(`Playoff Bracket (${targetSize} Tim, ${config.playoffFormat === 'double' ? 'Upper/Lower' : 'Single Elim'}) berhasil dibuat!`);
  };

  const updatePlayoffMatch = (matchId, patch) => {
    const next = playoffMatches.map((m) =>
      m.id === matchId ? { ...m, ...patch } : m
    );
    saveTournament({ playoffMatches: next });
  };

  const renderGroupBoard = (list, isQual = false) => {
    const bo = isQual ? config.qualBestOf : config.groupBestOf;
    return (
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {list.map((g) => {
          const standings = computeGroupStandings(g);
          return (
            <div
              key={g.id}
              className="admin-bg-surface border border-white/[0.07] rounded-2xl p-4 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-white/[0.07] pb-2.5">
                <h3 className="font-bold text-amber-300 text-sm uppercase tracking-wider">
                  {g.name} ({g.teamIds.length} Tim)
                </h3>
                <span className="text-[10px] text-slate-400">
                  {isQual
                    ? 'Rank 1 → Lolos Playoff'
                    : config.enableRunnerUpQual
                      ? 'Rank 1 → Playoff • Rank 2 → Qual'
                      : 'Rank 1-2 → Playoff'}
                </span>
              </div>

              {/* Standings Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-[10px] text-slate-500 uppercase border-b border-white/[0.07]">
                      <th className="py-1.5 text-left w-7">#</th>
                      <th className="py-1.5 text-left">Tim</th>
                      <th className="py-1.5 text-center w-9">M</th>
                      <th className="py-1.5 text-center w-12">W-L</th>
                      <th className="py-1.5 text-center w-10">Diff</th>
                      <th className="py-1.5 text-right w-10">Pts</th>
                    </tr>
                  </thead>
                  <tbody>
                    {standings.map((row, idx) => {
                      const team = teamMap.get(row.teamId);
                      const isWinner = idx === 0;
                      const isRunnerUp = !isQual && idx === 1 && config.enableRunnerUpQual;
                      return (
                        <tr
                          key={row.teamId}
                          className={`border-b border-white/[0.07]/60 ${
                            isWinner
                              ? 'bg-amber-500/12'
                              : isRunnerUp
                                ? 'bg-sky-500/10'
                                : ''
                          }`}
                        >
                          <td className="py-2 font-bold text-slate-400">{idx + 1}</td>
                          <td className="py-2 font-semibold text-white flex items-center gap-2">
                            {team?.logo && (
                              <img
                                src={team.logo}
                                alt=""
                                className="w-5 h-5 rounded object-contain bg-black/40 p-0.5"
                              />
                            )}
                            <span className="truncate">{team?.name || row.teamId}</span>
                            {isWinner && (
                              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-amber-400 text-slate-950">
                                PLAYOFF
                              </span>
                            )}
                            {isRunnerUp && (
                              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-sky-500/25 text-sky-300">
                                QUAL
                              </span>
                            )}
                          </td>
                          <td className="py-2 text-center text-slate-400 tabular-nums">
                            {row.played}
                          </td>
                          <td className="py-2 text-center text-slate-300 tabular-nums">
                            {row.wins}-{row.losses}
                          </td>
                          <td className="py-2 text-center text-slate-400 tabular-nums">
                            {row.gameDiff > 0 ? `+${row.gameDiff}` : row.gameDiff}
                          </td>
                          <td className="py-2 text-right font-extrabold text-amber-300 tabular-nums">
                            {row.points}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Group Matches */}
              <div className="space-y-1.5 max-h-[240px] overflow-y-auto pr-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Jadwal Pertandingan ({g.matches.length} Match)
                </div>
                {g.matches.map((m, mi) => {
                  const b = teamMap.get(m.blueId);
                  const r = teamMap.get(m.redId);
                  return (
                    <div
                      key={m.id}
                      className={`p-2 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs ${
                        m.completed
                          ? 'bg-black/40/60 border-emerald-500/30'
                          : 'bg-black/40 border-white/[0.07]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 flex-1 min-w-[180px]">
                        <span className="font-semibold text-slate-200 truncate max-w-[90px]">
                          {b?.shortName || b?.name}
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={9}
                          value={m.blueScore}
                          onChange={(e) =>
                            updateGroupMatch(isQual, g.id, m.id, {
                              blueScore: Number(e.target.value) || 0
                            })
                          }
                          className="w-10 bg-slate-900 border border-white/[0.12] rounded px-1.5 py-0.5 text-center font-bold text-white"
                        />
                        <span className="text-slate-500">:</span>
                        <input
                          type="number"
                          min={0}
                          max={9}
                          value={m.redScore}
                          onChange={(e) =>
                            updateGroupMatch(isQual, g.id, m.id, {
                              redScore: Number(e.target.value) || 0
                            })
                          }
                          className="w-10 bg-slate-900 border border-white/[0.12] rounded px-1.5 py-0.5 text-center font-bold text-white"
                        />
                        <span className="font-semibold text-slate-200 truncate max-w-[90px]">
                          {r?.shortName || r?.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            updateGroupMatch(isQual, g.id, m.id, {
                              completed: !m.completed
                            })
                          }
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold transition ${
                            m.completed
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white/[0.06] text-slate-300 hover:bg-white/[0.12]'
                          }`}
                        >
                          {m.completed ? 'Selesai ✓' : 'Selesai'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            sendMatchToObs(
                              m.blueId,
                              m.redId,
                              `${g.name} • MATCH ${mi + 1}`,
                              bo,
                              {
                                source: isQual ? 'qual' : 'group',
                                groupId: g.id,
                                matchId: m.id,
                                blueId: m.blueId,
                                redId: m.redId
                              }
                            )
                          }
                          className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 text-[10px] font-bold transition inline-flex items-center gap-1"
                          title="Kirim match ini langsung ke Draft Pick & OBS"
                        >
                          <Play className="w-3 h-3" />
                          OBS
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const gfMatch = playoffMatches.find((m) => m.id === 'gf');
  const championId =
    gfMatch?.completed && gfMatch.blueScore !== gfMatch.redScore
      ? gfMatch.blueScore > gfMatch.redScore
        ? gfMatch.blueId
        : gfMatch.redId
      : null;
  const championTeam = championId ? teamMap.get(championId) : null;

  return (
    <div className="max-w-7xl mx-auto space-y-5 pb-12">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-emerald-600 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2">
          <Check className="w-4 h-4" />
          {toast}
        </div>
      )}

      {/* Sub-Navigation Flow Bar */}
      <div className="admin-bg-surface border border-white/[0.07] rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            ...(!hideSetupTab
              ? [{ id: 'setup', label: `1. Setup & Tim (${participants.length})`, icon: Settings2 }]
              : []),
            { id: 'draw', label: 'Undian Grup', icon: Shuffle },
            { id: 'groups', label: `Group Stage (${groups.length})`, icon: Users },
            ...(config.enableRunnerUpQual
              ? [{ id: 'qual', label: `Runner-Up Qual (${qualGroups.length})`, icon: Sparkles }]
              : []),
            { id: 'playoff', label: 'Playoff & Grand Final', icon: Trophy }
          ].map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  active
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'bg-black/40 text-slate-300 hover:text-white border border-white/[0.07]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Quick Push Tournament Graphics to OBS */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              saveTournament({
                overlayGroupPage: subTab === 'qual' ? 'qual' : 'groups'
              });
              emit('broadcast:setScene', { scene: 'standings' });
              showToast('Klasemen Grup ditampilkan di OBS!');
            }}
            className="inline-flex items-center gap-1.5 bg-white/[0.06] hover:bg-white/[0.12] text-amber-300 text-xs font-bold px-3 py-1.5 rounded-xl border border-amber-500/30"
          >
            <Tv className="w-3.5 h-3.5" />
            Tampilkan Klasemen di OBS
          </button>
          <button
            type="button"
            onClick={() => {
              emit('broadcast:setScene', { scene: 'bracket' });
              showToast('Playoff Bracket ditampilkan di OBS!');
            }}
            className="inline-flex items-center gap-1.5 bg-white/[0.06] hover:bg-white/[0.12] text-amber-300 text-xs font-bold px-3 py-1.5 rounded-xl border border-amber-500/30"
          >
            <Trophy className="w-3.5 h-3.5" />
            Tampilkan Bracket di OBS
          </button>
        </div>
      </div>

      {/* ================= SUBTAB 1: SETUP & DAFTAR TIM ================= */}
      {subTab === 'setup' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Custom Flow Settings */}
          <div className="lg:col-span-5 space-y-4">
            <div className="admin-bg-surface border border-white/[0.07] rounded-2xl p-5 space-y-4">
              <h3 className="font-bold text-white text-sm uppercase tracking-wider flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-amber-400" />
                Pengaturan Alur Turnamen (Bisa Custom)
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Jumlah Grup Stage 1
                  </label>
                  <select
                    value={config.groupCount}
                    onChange={(e) => updateConfig({ groupCount: Number(e.target.value) })}
                    className="w-full bg-black/40 border border-white/[0.07] rounded-lg px-3 py-2 text-xs text-white"
                  >
                    {[2, 4, 6, 8].map((n) => (
                      <option key={n} value={n}>
                        {n} Grup (Default KG2: 6)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Format Playoff Bracket
                  </label>
                  <select
                    value={config.playoffFormat}
                    onChange={(e) => updateConfig({ playoffFormat: e.target.value })}
                    className="w-full bg-black/40 border border-white/[0.07] rounded-lg px-3 py-2 text-xs text-white"
                  >
                    <option value="double">Double Elim (Upper & Lower)</option>
                    <option value="single">Single Elim (Gugur Langsung)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Jumlah Tim Playoff
                  </label>
                  <select
                    value={config.playoffSize}
                    onChange={(e) => updateConfig({ playoffSize: Number(e.target.value) })}
                    className="w-full bg-black/40 border border-white/[0.07] rounded-lg px-3 py-2 text-xs text-white"
                  >
                    <option value={8}>8 Tim (Default KG2)</option>
                    <option value={4}>4 Tim</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Grup Kualifikasi Runner-Up
                  </label>
                  <select
                    value={config.qualGroupCount}
                    onChange={(e) => updateConfig({ qualGroupCount: Number(e.target.value) })}
                    disabled={!config.enableRunnerUpQual}
                    className="w-full bg-black/40 border border-white/[0.07] rounded-lg px-3 py-2 text-xs text-white disabled:opacity-40"
                  >
                    {[1, 2, 4].map((n) => (
                      <option key={n} value={n}>
                        {n} Grup Kualifikasi
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  updateConfig({ enableRunnerUpQual: !config.enableRunnerUpQual })
                }
                className="w-full bg-black/40 border border-white/[0.07] rounded-xl p-3 flex items-center justify-between text-left"
              >
                <div>
                  <div className="text-xs font-bold text-white">
                    Aktifkan Babak Runner-Up Qualification
                  </div>
                  <div className="text-[11px] text-slate-500">
                    6 Runner-Up diundi lagi ke 2 grup untuk merebut 2 tiket Playoff
                  </div>
                </div>
                <div
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                    config.enableRunnerUpQual ? 'bg-amber-500' : 'bg-white/[0.06]'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      config.enableRunnerUpQual ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </div>
              </button>

              {/* Bulk Import Box */}
              <div className="pt-2 border-t border-white/[0.07] space-y-2">
                <label className="block text-[11px] font-bold text-slate-300">
                  Import Massal Nama Tim (1 baris = 1 tim, ganti seluruh daftar):
                </label>
                <textarea
                  rows={5}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={'TIM ALPHA\nTIM BRAVO\nTIM CHARLIE\n... (paste 26 nama tim sekaligus)'}
                  className="w-full bg-black/40 border border-white/[0.07] rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  onClick={handleBulkImport}
                  className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition"
                >
                  Terapkan Daftar Tim dari Teks di Atas
                </button>
              </div>
            </div>
          </div>

          {/* Participants Editor */}
          <div className="lg:col-span-7 admin-bg-surface border border-white/[0.07] rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-white text-sm uppercase tracking-wider">
                Daftar Tim Peserta ({participants.length} Tim)
              </h3>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddTeam()}
                  placeholder="Tambah tim baru..."
                  className="bg-black/40 border border-white/[0.07] rounded-lg px-3 py-1.5 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={handleAddTeam}
                  className="inline-flex items-center gap-1 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[520px] overflow-y-auto pr-1">
              {participants.map((team, idx) => (
                <div
                  key={team.id}
                  className="bg-black/40 border border-white/[0.07] rounded-xl p-2 flex items-center gap-2"
                >
                  <span className="text-[10px] font-bold text-slate-500 w-5 text-center">
                    {idx + 1}
                  </span>
                  <label className="w-8 h-8 rounded-lg bg-slate-900 border border-white/[0.07] flex items-center justify-center overflow-hidden cursor-pointer shrink-0">
                    {team.logo ? (
                      <img
                        src={team.logo}
                        alt=""
                        className="w-full h-full object-contain p-0.5"
                      />
                    ) : (
                      <Upload className="w-3.5 h-3.5 text-slate-500" />
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const url = await uploadLogo(file);
                        const next = participants.map((p) =>
                          p.id === team.id ? { ...p, logo: url } : p
                        );
                        saveTournament({ participants: next });
                      }}
                    />
                  </label>
                  <input
                    type="text"
                    value={team.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      const next = participants.map((p) =>
                        p.id === team.id
                          ? {
                              ...p,
                              name: val,
                              shortName:
                                val.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() ||
                                p.shortName
                            }
                          : p
                      );
                      saveTournament({ participants: next });
                    }}
                    className="flex-1 min-w-0 bg-transparent text-xs font-semibold text-white focus:outline-none focus:bg-slate-900 rounded px-1.5 py-1"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      saveTournament({
                        participants: participants.filter((p) => p.id !== team.id)
                      })
                    }
                    className="p-1 text-slate-600 hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= SUBTAB 2: UNDIAN GRUP ================= */}
      {subTab === 'draw' && (
        <div className="space-y-5">
          <div className="admin-bg-surface border border-white/[0.07] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-white text-sm uppercase tracking-wider">
                Pengundian & Pembagian {config.groupCount} Grup ({participants.length} Tim)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Klik tombol undi acak untuk membagi seluruh tim secara merata ke {config.groupCount} grup dan otomatis membuat jadwal pertandingan. Kamu tetap bisa memindah tim antar grup secara manual di bawah.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDrawGroups}
              className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold px-5 py-2.5 rounded-xl transition shadow-lg"
            >
              <Shuffle className="w-4 h-4" />
              Undi Acak {config.groupCount} Grup Sekarang
            </button>
          </div>

          {groups.length === 0 ? (
            <div className="bg-slate-900/50 border border-dashed border-white/[0.07] rounded-2xl py-16 text-center text-xs text-slate-400">
              Belum ada hasil undian grup. Klik tombol <b>"Undi Acak {config.groupCount} Grup Sekarang"</b> di atas.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {groups.map((g) => (
                <div
                  key={g.id}
                  className="admin-bg-surface border border-white/[0.07] rounded-2xl p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between border-b border-white/[0.07] pb-2">
                    <span className="font-bold text-amber-300 text-xs uppercase tracking-wider">
                      {g.name}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {g.teamIds.length} Tim
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {g.teamIds.map((tid, idx) => {
                      const team = teamMap.get(tid);
                      return (
                        <div
                          key={tid}
                          className="bg-black/40 border border-white/[0.07] rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2"
                        >
                          <span className="text-xs font-semibold text-white truncate">
                            {idx + 1}. {team?.name || tid}
                          </span>
                          <select
                            value={g.id}
                            onChange={(e) =>
                              handleMoveTeamToGroup(tid, g.id, e.target.value)
                            }
                            className="bg-slate-900 border border-white/[0.12] rounded text-[10px] text-slate-300 px-1.5 py-0.5"
                            title="Pindah tim ke grup lain"
                          >
                            {groups.map((og) => (
                              <option key={og.id} value={og.id}>
                                {og.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================= SUBTAB 3: GROUP STAGE ================= */}
      {subTab === 'groups' && (
        <div className="space-y-4">
          {groups.length === 0 ? (
            <div className="bg-slate-900/50 border border-dashed border-white/[0.07] rounded-2xl py-16 text-center text-xs text-slate-400">
              Lakukan <b>Undian Grup</b> di tab <b>2. Undian Grup</b> terlebih dahulu.
            </div>
          ) : (
            renderGroupBoard(groups, false)
          )}
        </div>
      )}

      {/* ================= SUBTAB 4: RUNNER-UP QUALIFICATION ================= */}
      {subTab === 'qual' && (
        <div className="space-y-5">
          <div className="admin-bg-surface border border-white/[0.07] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-white text-sm uppercase tracking-wider">
                Runner-Up Qualification ({config.qualGroupCount} Grup)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Menarik otomatis seluruh <b>Peringkat 2 (Runner-Up)</b> dari Group Stage lalu mengundinya ke {config.qualGroupCount} Grup Kualifikasi. Juara tiap grup otomatis lolos ke Playoff Bracket!
              </p>
            </div>
            <button
              type="button"
              onClick={handleDrawRunnerUpQual}
              className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold px-5 py-2.5 rounded-xl transition"
            >
              <Shuffle className="w-4 h-4" />
              Ambil Runner-Up & Undi Grup Qual
            </button>
          </div>

          {qualGroups.length === 0 ? (
            <div className="bg-slate-900/50 border border-dashed border-white/[0.07] rounded-2xl py-16 text-center text-xs text-slate-400">
              Klik tombol di atas setelah Group Stage selesai untuk mengundi 6 Runner-Up ke 2 Grup Kualifikasi.
            </div>
          ) : (
            renderGroupBoard(qualGroups, true)
          )}
        </div>
      )}

      {/* ================= SUBTAB 5: PLAYOFF BRACKET (UPPER / LOWER / GRAND FINAL) ================= */}
      {subTab === 'playoff' && (
        <div className="space-y-5">
          <div className="admin-bg-surface border border-white/[0.07] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-white text-sm uppercase tracking-wider">
                Playoff Bracket ({config.playoffSize} Tim —{' '}
                {config.playoffFormat === 'double'
                  ? 'Upper & Lower Bracket + Grand Final'
                  : 'Single Elimination + Grand Final'}
                )
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Otomatis mengambil Juara Grup + Juara Runner-Up Qualification. Saat match dikunci <b>Selesai</b>, pemenang & tim yang turun ke Lower Bracket otomatis lanjut ke babak berikutnya.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleGeneratePlayoffs(false)}
                className="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold px-4 py-2 rounded-xl transition"
              >
                <ArrowRight className="w-4 h-4" />
                Buat Bracket dari Klasemen
              </button>
              <button
                type="button"
                onClick={() => handleGeneratePlayoffs(true)}
                className="inline-flex items-center gap-1.5 bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 text-xs font-bold px-3.5 py-2 rounded-xl border border-white/[0.12] transition"
              >
                <Shuffle className="w-3.5 h-3.5 text-amber-400" />
                Acak Seeding
              </button>
            </div>
          </div>

          {/* Champion Celebration Card */}
          {championTeam && (
            <div className="bg-gradient-to-r from-amber-500/20 via-amber-400/25 to-amber-500/20 border border-amber-400 rounded-2xl p-5 flex items-center justify-center gap-4 text-center">
              <Trophy className="w-8 h-8 text-amber-400" />
              <div>
                <div className="text-[11px] font-extrabold tracking-[0.26em] uppercase text-amber-300">
                  TOURNAMENT CHAMPION
                </div>
                <div className="text-2xl font-extrabold text-white uppercase tracking-wider">
                  {championTeam.name}
                </div>
              </div>
              <Trophy className="w-8 h-8 text-amber-400" />
            </div>
          )}

          {playoffMatches.length === 0 ? (
            <div className="bg-slate-900/50 border border-dashed border-white/[0.07] rounded-2xl py-16 text-center text-xs text-slate-400">
              Klik <b>"Buat Bracket dari Klasemen"</b> untuk membentuk bagan Playoff {config.playoffSize} Tim.
            </div>
          ) : (
            <div className="space-y-6">
              {[
                { key: 'upper', title: 'UPPER BRACKET', badge: 'text-amber-300' },
                { key: 'lower', title: 'LOWER BRACKET', badge: 'text-sky-300' },
                { key: 'final', title: 'GRAND FINAL', badge: 'text-emerald-300' }
              ].map((sec) => {
                const items = playoffMatches.filter((m) => m.bracket === sec.key);
                if (items.length === 0) return null;
                return (
                  <div key={sec.key} className="space-y-3">
                    <h4 className={`text-xs font-extrabold uppercase tracking-[0.2em] ${sec.badge}`}>
                      {sec.title}
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {items.map((m) => (
                        <div
                          key={m.id}
                          className={`admin-bg-surface border rounded-2xl p-3.5 space-y-2.5 ${
                            m.bracket === 'final'
                              ? 'border-amber-400/70'
                              : m.completed
                                ? 'border-emerald-500/40'
                                : 'border-white/[0.07]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                              {m.label} ({m.round})
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                sendMatchToObs(
                                  m.blueId,
                                  m.redId,
                                  `${m.round} • ${m.label}`,
                                  m.bracket === 'final'
                                    ? config.grandFinalBestOf
                                    : config.playoffBestOf,
                                  {
                                    source: 'playoff',
                                    groupId: null,
                                    matchId: m.id,
                                    blueId: m.blueId,
                                    redId: m.redId
                                  }
                                )
                              }
                              className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 text-[10px] font-bold inline-flex items-center gap-1"
                            >
                              <Play className="w-2.5 h-2.5" />
                              Draft/OBS
                            </button>
                          </div>

                          {/* Blue Slot */}
                          <div className="flex items-center gap-2">
                            <select
                              value={m.blueId || ''}
                              onChange={(e) =>
                                updatePlayoffMatch(m.id, { blueId: e.target.value || null })
                              }
                              className="flex-1 bg-black/40 border border-white/[0.07] rounded-lg px-2 py-1.5 text-xs text-white"
                            >
                              <option value="">-- TBD (Blue) --</option>
                              {participants.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name}
                                </option>
                              ))}
                            </select>
                            <input
                              type="number"
                              min={0}
                              max={9}
                              value={m.blueScore}
                              onChange={(e) =>
                                updatePlayoffMatch(m.id, {
                                  blueScore: Number(e.target.value) || 0
                                })
                              }
                              className="w-12 bg-black/40 border border-white/[0.12] rounded-lg px-2 py-1.5 text-center text-xs font-bold text-white"
                            />
                          </div>

                          {/* Red Slot */}
                          <div className="flex items-center gap-2">
                            <select
                              value={m.redId || ''}
                              onChange={(e) =>
                                updatePlayoffMatch(m.id, { redId: e.target.value || null })
                              }
                              className="flex-1 bg-black/40 border border-white/[0.07] rounded-lg px-2 py-1.5 text-xs text-white"
                            >
                              <option value="">-- TBD (Red) --</option>
                              {participants.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name}
                                </option>
                              ))}
                            </select>
                            <input
                              type="number"
                              min={0}
                              max={9}
                              value={m.redScore}
                              onChange={(e) =>
                                updatePlayoffMatch(m.id, {
                                  redScore: Number(e.target.value) || 0
                                })
                              }
                              className="w-12 bg-black/40 border border-white/[0.12] rounded-lg px-2 py-1.5 text-center text-xs font-bold text-white"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              updatePlayoffMatch(m.id, { completed: !m.completed })
                            }
                            className={`w-full py-1.5 rounded-xl text-[11px] font-bold transition ${
                              m.completed
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white/[0.06] hover:bg-white/[0.12] text-slate-200'
                            }`}
                          >
                            {m.completed
                              ? 'Match Selesai ✓ (Pemenang Lanjut)'
                              : 'Kunci Hasil & Lanjutkan Pemenang'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

