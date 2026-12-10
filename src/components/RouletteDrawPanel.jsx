import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Dices,
  Shuffle,
  RotateCcw,
  Tv,
  CheckCircle2,
  Globe,
  Lock,
  Trophy
} from 'lucide-react';
import {
  buildEmptyGroups,
  generateRoundRobinMatches,
  generatePlayoffBracket,
  shuffleArray
} from '../../shared/tournamentEngine.js';
import { playBroadcastSfx } from '../utils/sfx.js';
import { useConfirm } from './ConfirmDialog.jsx';

export default function RouletteDrawPanel({
  tournament,
  state,
  emit,
  onSaveTournament,
  onPublishComplete
}) {
  const enableGroupStage = tournament?.config?.enableGroupStage !== false;
  const groupCount = Math.max(1, Math.min(12, Number(tournament?.config?.groupCount) || 4));
  const playoffSize = Number(tournament?.config?.playoffSize) === 4 ? 4 : 8;
  const playoffFormat = tournament?.config?.playoffFormat || 'double';

  const participants = tournament?.participants || [];
  const teamMap = useMemo(() => {
    const m = new Map();
    participants.forEach((t) => m.set(t.id, t));
    return m;
  }, [participants]);

  const [groups, setGroups] = useState(() => {
    if (!enableGroupStage) return [];
    if (Array.isArray(tournament?.groups) && tournament.groups.length === groupCount) {
      return tournament.groups;
    }
    return buildEmptyGroups(groupCount, 'grp', 'GROUP');
  });

  const [seeds, setSeeds] = useState(() => {
    if (enableGroupStage) return [];
    const existing = [];
    (tournament?.playoffMatches || []).forEach((m) => {
      if (m.blueId && !existing.includes(m.blueId)) existing.push(m.blueId);
      if (m.redId && !existing.includes(m.redId)) existing.push(m.redId);
    });
    return existing;
  });

  const [spinning, setSpinning] = useState(false);
  const [reelIndex, setReelIndex] = useState(0);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [lastWinner, setLastWinner] = useState(null);
  const [makePublicOnFinish, setMakePublicOnFinish] = useState(
    tournament?.visibility !== 'private'
  );
  const spinTimerRef = useRef(null);
  const confirm = useConfirm();

  useEffect(() => {
    if (enableGroupStage && groups.length !== groupCount) {
      setGroups(buildEmptyGroups(groupCount, 'grp', 'GROUP'));
    }
  }, [enableGroupStage, groupCount]);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current) clearInterval(spinTimerRef.current);
    };
  }, []);

  const assignedIds = useMemo(() => {
    const set = new Set();
    if (enableGroupStage) {
      groups.forEach((g) => (g.teamIds || []).forEach((id) => set.add(id)));
    } else {
      seeds.forEach((id) => set.add(id));
    }
    return set;
  }, [enableGroupStage, groups, seeds]);

  const remainingTeams = useMemo(
    () => participants.filter((t) => !assignedIds.has(t.id)),
    [participants, assignedIds]
  );

  const nextTargetGroupIndex = useMemo(() => {
    if (!enableGroupStage || groups.length === 0) return 0;
    let minIdx = 0;
    let minLen = Infinity;
    groups.forEach((g, idx) => {
      const len = (g.teamIds || []).length;
      if (len < minLen) {
        minLen = len;
        minIdx = idx;
      }
    });
    return minIdx;
  }, [enableGroupStage, groups]);

  const targetLabel = enableGroupStage
    ? groups[nextTargetGroupIndex]?.name || 'GROUP A'
    : `SEED #${seeds.length + 1}`;

  const isObsShowingDraw = state?.broadcast?.activeScene === 'draw';

  const toggleObsDrawScene = () => {
    const nextScene = isObsShowingDraw ? 'opening' : 'draw';
    emit('draw:update', {
      tournamentId: tournament.id,
      tournamentName: tournament.name,
      spinning: false,
      targetGroupIndex: nextTargetGroupIndex,
      targetGroupName: targetLabel,
      remainingTeamIds: remainingTeams.map((t) => t.id)
    });
    emit('broadcast:setScene', { scene: nextScene });
  };

  const handleSpinOne = () => {
    if (spinning || remainingTeams.length === 0) return;
    if (!enableGroupStage && seeds.length >= playoffSize) return;

    const chosen = remainingTeams[Math.floor(Math.random() * remainingTeams.length)];
    const targetIdx = nextTargetGroupIndex;
    const targetName = targetLabel;

    setSpinning(true);
    setWheelAngle((prev) => prev + 1080 + Math.floor(Math.random() * 360));

    emit('draw:update', {
      tournamentId: tournament.id,
      tournamentName: tournament.name,
      spinning: true,
      targetGroupIndex: targetIdx,
      targetGroupName: targetName,
      remainingTeamIds: remainingTeams.map((t) => t.id),
      spinNonce: Date.now()
    });

    if (state?.broadcast?.sfxEnabled !== false) {
      playBroadcastSfx('countdown', state?.broadcast?.sfxVolume ?? 0.65);
    }

    let ticks = 0;
    spinTimerRef.current = setInterval(() => {
      ticks += 1;
      setReelIndex((prev) => (prev + 1) % Math.max(1, remainingTeams.length));
      if (ticks >= 16) {
        clearInterval(spinTimerRef.current);
        spinTimerRef.current = null;
        setSpinning(false);
        setLastWinner({ team: chosen, targetName });

        if (state?.broadcast?.sfxEnabled !== false) {
          playBroadcastSfx('lock', state?.broadcast?.sfxVolume ?? 0.75);
        }

        const nextRemaining = remainingTeams
          .filter((t) => t.id !== chosen.id)
          .map((t) => t.id);

        if (enableGroupStage) {
          const nextGroups = groups.map((g, i) =>
            i === targetIdx ? { ...g, teamIds: [...(g.teamIds || []), chosen.id] } : g
          );
          setGroups(nextGroups);
          onSaveTournament({ groups: nextGroups, status: 'draw', wizardStep: 3 });
        } else {
          const nextSeeds = [...seeds, chosen.id];
          setSeeds(nextSeeds);
          const bracket = generatePlayoffBracket(nextSeeds, playoffFormat, playoffSize);
          onSaveTournament({ playoffMatches: bracket, status: 'draw', wizardStep: 3 });
        }

        emit('draw:update', {
          tournamentId: tournament.id,
          tournamentName: tournament.name,
          spinning: false,
          targetGroupIndex: targetIdx,
          targetGroupName: targetName,
          winnerTeamId: chosen.id,
          winnerTeamName: chosen.name,
          winnerTeamLogo: chosen.logo || '',
          remainingTeamIds: nextRemaining,
          lastAssigned: {
            teamId: chosen.id,
            teamName: chosen.name,
            groupName: targetName,
            at: Date.now()
          }
        });
      }
    }, 90);
  };

  const handleQuickDrawAll = async () => {
    if (spinning) return;
    const ok = await confirm({
      title: 'Acak Cepat Seluruh Tim Tersisa?',
      message: `Sebanyak ${remainingTeams.length} tim di pot undian akan langsung dibagikan secara acak dan merata.`,
      confirmText: 'Ya, Acak Semua',
      variant: 'save'
    });
    if (!ok) return;
    if (enableGroupStage) {
      const shuffled = shuffleArray(remainingTeams.map((t) => t.id));
      const nextGroups = groups.map((g) => ({ ...g, teamIds: [...(g.teamIds || [])] }));
      shuffled.forEach((tid) => {
        let minIdx = 0;
        let minLen = Infinity;
        nextGroups.forEach((g, idx) => {
          if (g.teamIds.length < minLen) {
            minLen = g.teamIds.length;
            minIdx = idx;
          }
        });
        nextGroups[minIdx].teamIds.push(tid);
      });
      setGroups(nextGroups);
      onSaveTournament({ groups: nextGroups, status: 'draw', wizardStep: 3 });
      emit('draw:update', {
        tournamentId: tournament.id,
        tournamentName: tournament.name,
        spinning: false,
        remainingTeamIds: [],
        lastAssigned: {
          teamId: null,
          teamName: 'SEMUA TIM',
          groupName: `${nextGroups.length} GRUP`,
          at: Date.now()
        }
      });
    } else {
      const needed = Math.max(0, playoffSize - seeds.length);
      const picked = shuffleArray(remainingTeams.map((t) => t.id)).slice(0, needed);
      const nextSeeds = [...seeds, ...picked];
      setSeeds(nextSeeds);
      const bracket = generatePlayoffBracket(nextSeeds, playoffFormat, playoffSize);
      onSaveTournament({ playoffMatches: bracket, status: 'draw', wizardStep: 3 });
    }
    if (state?.broadcast?.sfxEnabled !== false) {
      playBroadcastSfx('lock', state?.broadcast?.sfxVolume ?? 0.7);
    }
  };

  const handleResetDraw = async () => {
    if (spinning) return;
    const ok = await confirm({
      title: 'Reset Seluruh Hasil Undian?',
      message: 'Seluruh pembagian grup / seed yang sudah diundi akan dikosongkan dan semua tim dikembalikan ke pot undian.',
      confirmText: 'Ya, Reset Undian',
      variant: 'reset'
    });
    if (!ok) return;
    setLastWinner(null);
    if (enableGroupStage) {
      const empty = buildEmptyGroups(groupCount, 'grp', 'GROUP');
      setGroups(empty);
      onSaveTournament({ groups: empty, status: 'draw', wizardStep: 3 });
    } else {
      setSeeds([]);
      onSaveTournament({ playoffMatches: [], status: 'draw', wizardStep: 3 });
    }
    emit('draw:update', {
      tournamentId: tournament.id,
      tournamentName: tournament.name,
      spinning: false,
      winnerTeamId: null,
      winnerTeamName: '',
      remainingTeamIds: participants.map((t) => t.id),
      lastAssigned: null
    });
  };

  const moveTeamToGroup = (teamId, fromGroupIdx, toGroupIdx) => {
    if (fromGroupIdx === toGroupIdx) return;
    const nextGroups = groups.map((g, i) => {
      if (i === fromGroupIdx) {
        return { ...g, teamIds: (g.teamIds || []).filter((id) => id !== teamId) };
      }
      if (i === toGroupIdx) {
        return { ...g, teamIds: [...(g.teamIds || []), teamId] };
      }
      return g;
    });
    setGroups(nextGroups);
    onSaveTournament({ groups: nextGroups, status: 'draw', wizardStep: 3 });
  };

  const allAssigned = enableGroupStage
    ? remainingTeams.length === 0 && participants.length >= 2
    : seeds.length >= Math.min(playoffSize, participants.length);

  const handleFinishAndPublish = async () => {
    const ok = await confirm({
      title: 'Simpan Hasil Undian & Mulai Turnamen?',
      message: makePublicOnFinish
        ? `Jadwal pertandingan akan dibuat dan turnamen langsung dipublikasikan ke umum (/t/${tournament.slug}).`
        : 'Jadwal pertandingan akan dibuat dan disimpan dalam mode Private (Hanya Admin).',
      confirmText: 'Ya, Simpan & Mulai',
      variant: 'save'
    });
    if (!ok) return;
    let payload = {
      status: 'live',
      visibility: makePublicOnFinish ? 'public' : 'private',
      wizardStep: 3
    };
    if (enableGroupStage) {
      const finalizedGroups = groups.map((g) => ({
        ...g,
        matches:
          Array.isArray(g.matches) && g.matches.length > 0
            ? g.matches
            : generateRoundRobinMatches(g.id, g.teamIds || [])
      }));
      payload.groups = finalizedGroups;
    } else {
      payload.playoffMatches = generatePlayoffBracket(seeds, playoffFormat, playoffSize);
    }
    onSaveTournament(payload);
    onPublishComplete?.(payload);
  };

  const displayTeam = spinning
    ? remainingTeams[reelIndex % Math.max(1, remainingTeams.length)]
    : lastWinner?.team || null;

  return (
    <div className="space-y-6">
      {/* Control Strip */}
      <div className="bg-[#0f1311] border border-white/[0.09] rounded-[18px] p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="f-eyebrow">
            {enableGroupStage ? 'GROUP DRAW CEREMONY' : 'PLAYOFF SEED DRAW'}
          </div>
          <div className="text-xs text-white/70 mt-0.5">
            Sisa <span className="font-mono text-[#f3f3f1]">{remainingTeams.length}</span> dari{' '}
            <span className="font-mono text-[#f3f3f1]">{participants.length}</span> tim di pot undian.
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleObsDrawScene}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] font-mono text-[11px] uppercase tracking-[0.06em] border transition-colors ${
              isObsShowingDraw
                ? 'bg-[#080a09] border-[#d4b675] text-[#d4b675]'
                : 'bg-white/[0.05] hover:bg-white/[0.11] border-white/[0.09] text-[#f3f3f1]'
            }`}
          >
            <Tv className="w-3.5 h-3.5" />
            {isObsShowingDraw ? 'OBS LIVE: ON' : 'TAYANGKAN DI OBS'}
          </button>

          <button
            type="button"
            onClick={handleQuickDrawAll}
            disabled={spinning || remainingTeams.length === 0}
            className="f-btn-dark inline-flex items-center gap-1.5 px-3 py-1.5 text-xs disabled:opacity-40"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Acak Cepat Semua
          </button>

          <button
            type="button"
            onClick={handleResetDraw}
            disabled={spinning}
            className="f-btn-dark inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-white/45 hover:text-[#f3f3f1]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Minimalist Instrument Roulette */}
        <div className="lg:col-span-5 bg-[#0f1311] border border-white/[0.09] rounded-[18px] p-6 flex flex-col items-center gap-5">
          <div className="text-center space-y-1">
            <div className="f-eyebrow">TARGET SLOT</div>
            <div className="font-mono text-base uppercase tracking-[0.12em] text-[#f3f3f1]">
              {targetLabel}
            </div>
          </div>

          <div className="relative w-60 h-60 flex items-center justify-center">
            <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[8px] border-r-[8px] border-t-[14px] border-l-transparent border-r-transparent border-t-[#d4b675]" />

            <div
              className="absolute inset-0 rounded-full border border-white/[0.09] transition-transform duration-[1400ms] ease-out"
              style={{
                transform: `rotate(${wheelAngle}deg)`,
                background:
                  'repeating-conic-gradient(from 0deg, rgba(200,171,106,0.22) 0deg 15deg, rgba(15,22,18,0.96) 15deg 30deg)'
              }}
            />

            <div className="relative z-10 w-44 h-44 rounded-full bg-[#080a09] border border-white/[0.09] flex flex-col items-center justify-center p-4 text-center">
              {displayTeam ? (
                <>
                  {displayTeam.logo ? (
                    <img
                      src={displayTeam.logo}
                      alt=""
                      className="w-10 h-10 object-contain mb-2"
                    />
                  ) : (
                    <Trophy className="w-6 h-6 text-white/70 mb-2" />
                  )}
                  <div className="text-sm text-[#f3f3f1] uppercase line-clamp-2">
                    {displayTeam.name}
                  </div>
                  <div
                    className="font-mono text-[10px] uppercase tracking-[0.08em] mt-1"
                    style={{ color: spinning ? '#d4b675' : '#25c471' }}
                  >
                    {spinning ? 'SPINNING...' : `→ ${lastWinner?.targetName || targetLabel}`}
                  </div>
                </>
              ) : (
                <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-white/45">
                  {remainingTeams.length === 0 ? 'UNDIAN SELESAI' : 'SIAP DIPUTAR'}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleSpinOne}
            disabled={
              spinning ||
              remainingTeams.length === 0 ||
              (!enableGroupStage && seeds.length >= playoffSize)
            }
            className="f-btn-light w-full py-2.5 text-xs disabled:opacity-40 flex items-center justify-center gap-2"
          >
            <Dices className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`} />
            {spinning
              ? 'Memutar Roulette...'
              : remainingTeams.length === 0
                ? 'Semua Tim Sudah Diundi'
                : `Putar Roulette → ${targetLabel}`}
          </button>

          {remainingTeams.length > 0 && (
            <div className="w-full pt-4 border-t border-white/[0.09] space-y-2">
              <div className="f-eyebrow">POT TIM TERSISA ({remainingTeams.length})</div>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                {remainingTeams.map((t) => (
                  <span
                    key={t.id}
                    className="px-2 py-0.5 rounded-[8px] bg-[#080a09] border border-white/[0.09] text-[11px] text-white/70"
                  >
                    {t.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Allocation Board */}
        <div className="lg:col-span-7 space-y-4">
          {enableGroupStage ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {groups.map((g, gIdx) => (
                <div
                  key={g.id}
                  className={`bg-[#0f1311] border rounded-[18px] overflow-hidden ${
                    gIdx === nextTargetGroupIndex && remainingTeams.length > 0
                      ? 'border-[#d4b675]/50'
                      : 'border-white/[0.09]'
                  }`}
                >
                  <div className="px-3.5 py-2 bg-[#0c100e] border-b border-white/[0.09] flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.08em]">
                    <span className="text-[#f3f3f1]">{g.name}</span>
                    <span className="text-white/45">{(g.teamIds || []).length} TIM</span>
                  </div>
                  <div className="p-2.5 space-y-1.5 min-h-[110px]">
                    {(g.teamIds || []).length === 0 ? (
                      <div className="h-[88px] flex items-center justify-center font-mono text-[10px] uppercase text-white/45">
                        KOSONG
                      </div>
                    ) : (
                      g.teamIds.map((tid, idx) => {
                        const team = teamMap.get(tid);
                        return (
                          <div
                            key={tid}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[12px] bg-[#080a09] border border-white/[0.09]"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono text-[10px] text-white/45 w-4">
                                {idx + 1}.
                              </span>
                              {team?.logo && (
                                <img
                                  src={team.logo}
                                  alt=""
                                  className="w-4 h-4 object-contain shrink-0"
                                />
                              )}
                              <span className="text-xs text-[#f3f3f1] truncate">
                                {team?.name || tid}
                              </span>
                            </div>
                            <select
                              value={gIdx}
                              onChange={(e) =>
                                moveTeamToGroup(tid, gIdx, Number(e.target.value))
                              }
                              className="bg-[#0f1311] border border-white/[0.09] rounded-[8px] px-1.5 py-0.5 font-mono text-[10px] text-white/70 focus:outline-none"
                            >
                              {groups.map((opt, oi) => (
                                <option key={opt.id} value={oi}>
                                  {opt.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-[#0f1311] border border-white/[0.09] rounded-[18px] p-4 space-y-3">
              <div className="flex items-center justify-between font-mono text-[11px] uppercase">
                <span className="text-[#f3f3f1]">
                  SEED PLAYOFF ({seeds.length}/{playoffSize})
                </span>
                <span className="text-white/45">
                  {playoffFormat === 'double' ? 'UPPER & LOWER' : 'SINGLE ELIM'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {Array.from({ length: playoffSize }, (_, idx) => {
                  const tid = seeds[idx];
                  const team = tid ? teamMap.get(tid) : null;
                  return (
                    <div
                      key={idx}
                      className="px-3 py-2 rounded-[12px] bg-[#080a09] border border-white/[0.09] flex items-center gap-2.5"
                    >
                      <span className="font-mono text-[10px] text-white/45 w-14">
                        SEED #{idx + 1}
                      </span>
                      {team?.logo && (
                        <img src={team.logo} alt="" className="w-4 h-4 object-contain" />
                      )}
                      <span className="text-xs text-[#f3f3f1] truncate">
                        {team?.name || 'Menunggu...'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Finish & Publish Bar */}
          <div className="bg-[#0f1311] border border-white/[0.09] rounded-[18px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={makePublicOnFinish}
                onChange={(e) => setMakePublicOnFinish(e.target.checked)}
                className="w-4 h-4 accent-[#25c471]"
              />
              <div className="text-xs">
                <div className="text-[#f3f3f1] flex items-center gap-1.5">
                  {makePublicOnFinish ? (
                    <Globe className="w-3.5 h-3.5 text-[#25c471]" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-white/45" />
                  )}
                  {makePublicOnFinish
                    ? 'Publikasikan ke Umum (Tampil di Landing Page)'
                    : 'Simpan sebagai Private (Hanya Admin)'}
                </div>
                <div className="font-mono text-[10px] text-white/45 mt-0.5">
                  /t/{tournament.slug}
                </div>
              </div>
            </label>

            <button
              type="button"
              onClick={handleFinishAndPublish}
              disabled={!allAssigned || spinning}
              className="f-btn-light inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs disabled:opacity-40 shrink-0"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Selesai Undian & Mulai Turnamen
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
