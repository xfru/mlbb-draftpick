import React, { useEffect, useMemo, useState } from 'react';
import { Trophy, Sparkles } from 'lucide-react';
import { MlbbStageBackdrop } from './MlbbOrnaments.jsx';

// 1920x1080 OBS Live Broadcast Scene for Group / Seed Roulette Draw Ceremony
export default function DrawCeremonyScene({ state, tournament }) {
  const draw = state?.draw || {};
  const goldHex = state?.theme?.accentColor || '#d6bd7c';
  const bgHex = state?.theme?.bgColor || '#110d07';
  const mainLogo = tournament?.logo || state?.match?.tournamentLogo || '/brand/kg2-main-logo.png';
  const accentWheel = state?.match?.accentGraphic || '/brand/kg2-accent-wheel.png';

  const teamMap = useMemo(() => {
    const m = new Map();
    (tournament?.participants || []).forEach((t) => m.set(t.id, t));
    return m;
  }, [tournament?.participants]);

  // Animated reel / ticker while draw.spinning is true
  const remainingTeams = useMemo(() => {
    const ids = Array.isArray(draw.remainingTeamIds) ? draw.remainingTeamIds : [];
    return ids.map((id) => teamMap.get(id)).filter(Boolean);
  }, [draw.remainingTeamIds, teamMap]);

  const [spinIdx, setSpinIdx] = useState(0);
  useEffect(() => {
    if (!draw.spinning || remainingTeams.length === 0) return;
    const id = setInterval(() => {
      setSpinIdx((prev) => (prev + 1) % remainingTeams.length);
    }, 85);
    return () => clearInterval(id);
  }, [draw.spinning, remainingTeams.length, draw.spinNonce]);

  const displayedTeam = draw.spinning
    ? remainingTeams[spinIdx % Math.max(1, remainingTeams.length)]
    : draw.winnerTeamId
      ? teamMap.get(draw.winnerTeamId) || {
          name: draw.winnerTeamName,
          logo: draw.winnerTeamLogo
        }
      : null;

  const drawMode = draw.mode || 'group'; // 'group' | 'runnerup' | 'playoff'
  const groups =
    drawMode === 'runnerup'
      ? Array.isArray(draw.qualGroups) && draw.qualGroups.length > 0
        ? draw.qualGroups
        : tournament?.qualGroups || []
      : tournament?.groups || [];
  const qfSlots = Array.isArray(draw.qfSlots) ? draw.qfSlots : [];
  const enableGroupStage = drawMode === 'runnerup' || tournament?.config?.enableGroupStage !== false;
  const ceremonySubtitle =
    draw.subtitle ||
    (drawMode === 'runnerup'
      ? 'OFFICIAL RUNNER-UP QUALIFICATION DRAW'
      : drawMode === 'playoff'
        ? 'OFFICIAL PLAYOFF 2-POT BRACKET DRAW'
        : 'OFFICIAL GROUP DRAW CEREMONY');

  return (
    <div className="w-[1920px] h-[1080px] relative overflow-hidden flex flex-col justify-between px-[88px] py-[68px] select-none">
      <MlbbStageBackdrop theme={state?.theme} showFrame={true} showClashBeams={true} />
      {/* Subtle Spinning Background Wheel */}
      <img
        src={accentWheel}
        alt=""
        className="absolute -left-48 top-1/2 -translate-y-1/2 w-[920px] h-[920px] object-contain opacity-[0.07] pointer-events-none animate-spin-slow"
      />

      {/* Top Header */}
      <div className="relative z-10 flex items-center justify-between border-b pb-6" style={{ borderColor: `${goldHex}35` }}>
        <div className="flex items-center gap-6">
          <img src={mainLogo} alt="Logo" className="h-20 object-contain" />
          <div>
            <div
              className="text-sm font-extrabold tracking-[0.34em] uppercase flex items-center gap-2"
              style={{ color: goldHex }}
            >
              <Sparkles className="w-4 h-4" />
              {ceremonySubtitle}
            </div>
            <h1 className="font-display text-5xl font-bold tracking-wider text-[#f8f4eb] uppercase mt-1">
              {tournament?.name || draw.tournamentName || state?.match?.tournamentName}
            </h1>
          </div>
        </div>

        <div className="text-right">
          <div className="text-xs font-bold tracking-[0.25em] uppercase text-stone-400">
            SISA TIM DI POT UNDIAN
          </div>
          <div className="font-display text-5xl font-bold tabular-nums" style={{ color: goldHex }}>
            {remainingTeams.length}
          </div>
        </div>
      </div>

      {/* Main Split: Left Roulette Stage, Right Group Board */}
      <div className="relative z-10 flex-1 grid grid-cols-12 gap-10 py-8 items-center min-h-0">
        {/* Left: Roulette Display Stage */}
        <div className="col-span-5 flex flex-col items-center justify-center gap-6">
          <div className="text-center">
            <div className="text-xs font-extrabold tracking-[0.3em] uppercase text-stone-400">
              TARGET SLOT UNDIAN
            </div>
            <div
              className="font-display text-4xl font-bold tracking-widest uppercase mt-1"
              style={{ color: goldHex }}
            >
              {draw.targetGroupName || (enableGroupStage ? 'GROUP A' : 'PLAYOFF SEED')}
            </div>
          </div>

          {/* Illuminated Roulette Ring */}
          <div
            className="relative w-[460px] h-[460px] rounded-full flex items-center justify-center shadow-2xl"
            style={{
              background: `radial-gradient(circle, rgba(22,18,12,0.96) 55%, ${goldHex}24 100%)`,
              border: `4px solid ${goldHex}`,
              boxShadow: draw.spinning
                ? `0 0 90px ${goldHex}66, inset 0 0 50px ${goldHex}30`
                : `0 0 45px ${goldHex}30`
            }}
          >
            {/* Top Pointer */}
            <div
              className="absolute -top-6 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[18px] border-r-[18px] border-t-[30px] border-l-transparent border-r-transparent"
              style={{ borderTopColor: goldHex }}
            />

            {/* Rotating Inner Accent Ring */}
            <div
              className={`absolute inset-4 rounded-full border-2 border-dashed ${
                draw.spinning ? 'animate-spin' : ''
              }`}
              style={{
                borderColor: `${goldHex}55`,
                animationDuration: draw.spinning ? '0.6s' : '20s'
              }}
            />

            {/* Selected / Spinning Team Display */}
            <div className="relative z-10 text-center px-10 space-y-4">
              {displayedTeam ? (
                <>
                  <div className="w-28 h-28 rounded-2xl bg-black/50 border border-white/10 mx-auto flex items-center justify-center p-3">
                    {displayedTeam.logo ? (
                      <img
                        src={displayedTeam.logo}
                        alt=""
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <Trophy className="w-12 h-12" style={{ color: goldHex }} />
                    )}
                  </div>
                  <div className="font-display text-4xl font-bold text-[#f8f4eb] uppercase tracking-wider leading-tight">
                    {displayedTeam.name}
                  </div>
                  <div
                    className="inline-block px-4 py-1 rounded-full text-xs font-extrabold tracking-[0.22em] uppercase"
                    style={{
                      backgroundColor: draw.spinning ? `${goldHex}22` : goldHex,
                      color: draw.spinning ? goldHex : '#110d07'
                    }}
                  >
                    {draw.spinning ? 'MEMUTAR UNDIAN...' : `MASUK ${draw.targetGroupName || 'GRUP'}`}
                  </div>
                </>
              ) : (
                <div className="space-y-2">
                  <Trophy className="w-14 h-14 mx-auto opacity-60" style={{ color: goldHex }} />
                  <div className="font-display text-3xl font-bold text-stone-300 uppercase tracking-wider">
                    SIAP UNDIAN
                  </div>
                  <div className="text-xs tracking-[0.2em] uppercase text-stone-500">
                    MENUNGGU PUTARAN ROULETTE
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Live Group Allocation Board OR Playoff 2-Pot Matchup Board */}
        <div className="col-span-7 h-full flex flex-col justify-center">
          {drawMode === 'playoff' && qfSlots.length > 0 ? (
            <div className="grid grid-cols-2 gap-5">
              {qfSlots.map((q, qIdx) => {
                const isTarget = qIdx === draw.targetGroupIndex;
                const blueTeam = q.blueId ? teamMap.get(q.blueId) : null;
                const redTeam = q.redId ? teamMap.get(q.redId) : null;
                const isBlueLatest = draw.lastAssigned?.teamId && draw.lastAssigned.teamId === q.blueId;
                const isRedLatest = draw.lastAssigned?.teamId && draw.lastAssigned.teamId === q.redId;
                return (
                  <div
                    key={q.id}
                    className="overflow-hidden border transition-all"
                    style={{
                      backgroundColor: 'rgba(12, 16, 14, 0.94)',
                      borderColor: isTarget ? goldHex : 'rgba(255,255,255,0.12)',
                      boxShadow: isTarget ? `0 0 30px ${goldHex}40` : 'none'
                    }}
                  >
                    <div
                      className="px-5 py-3 flex items-center justify-between"
                      style={{
                        backgroundColor: isTarget ? `${goldHex}30` : `${goldHex}14`,
                        borderBottom: `1px solid ${goldHex}35`
                      }}
                    >
                      <span
                        className="font-display text-2xl font-black tracking-wider uppercase"
                        style={{ color: goldHex }}
                      >
                        {q.label}
                      </span>
                      <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-white/60">
                        UPPER BRACKET QF
                      </span>
                    </div>

                    <div className="p-4 space-y-3">
                      <div
                        className="px-4 py-3.5 border flex items-center justify-between gap-3"
                        style={{
                          backgroundColor: isBlueLatest ? `${goldHex}28` : 'rgba(18, 168, 89, 0.12)',
                          borderColor: isBlueLatest ? goldHex : 'rgba(37, 196, 113, 0.4)'
                        }}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono text-[11px] font-black uppercase px-2 py-0.5 bg-[#25c471] text-[#070a08] shrink-0">
                            POT 1
                          </span>
                          {blueTeam?.logo && (
                            <img src={blueTeam.logo} alt="" className="w-7 h-7 object-contain shrink-0" />
                          )}
                          <span className="font-display text-2xl font-bold uppercase text-white truncate">
                            {blueTeam ? blueTeam.name : 'MENUNGGU UNDIAN...'}
                          </span>
                        </div>
                      </div>

                      <div className="text-center font-display text-sm font-black italic tracking-[0.3em] text-white/40">
                        VS
                      </div>

                      <div
                        className="px-4 py-3.5 border flex items-center justify-between gap-3"
                        style={{
                          backgroundColor: isRedLatest ? `${goldHex}28` : 'rgba(200, 171, 106, 0.1)',
                          borderColor: isRedLatest ? goldHex : 'rgba(212, 182, 117, 0.4)'
                        }}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="font-mono text-[11px] font-black uppercase px-2 py-0.5 shrink-0"
                            style={{ backgroundColor: goldHex, color: '#070a08' }}
                          >
                            POT 2
                          </span>
                          {redTeam?.logo && (
                            <img src={redTeam.logo} alt="" className="w-7 h-7 object-contain shrink-0" />
                          )}
                          <span className="font-display text-2xl font-bold uppercase text-white truncate">
                            {redTeam ? redTeam.name : 'MENUNGGU UNDIAN...'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : enableGroupStage && groups.length > 0 ? (
            <div
              className={`grid gap-4 ${
                groups.length <= 2
                  ? 'grid-cols-2'
                  : groups.length <= 4
                    ? 'grid-cols-2'
                    : 'grid-cols-3'
              }`}
            >
              {groups.map((g, gIdx) => {
                const isTarget = gIdx === draw.targetGroupIndex;
                return (
                  <div
                    key={g.id}
                    className="rounded-2xl overflow-hidden border transition-all"
                    style={{
                      backgroundColor: 'rgba(18, 14, 9, 0.92)',
                      borderColor: isTarget ? goldHex : 'rgba(255,255,255,0.1)',
                      boxShadow: isTarget ? `0 0 28px ${goldHex}35` : 'none'
                    }}
                  >
                    <div
                      className="px-4 py-2.5 flex items-center justify-between"
                      style={{
                        backgroundColor: isTarget ? `${goldHex}30` : `${goldHex}14`,
                        borderBottom: `1px solid ${goldHex}30`
                      }}
                    >
                      <span
                        className="font-display text-2xl font-bold tracking-wider uppercase"
                        style={{ color: goldHex }}
                      >
                        {g.name}
                      </span>
                      <span className="text-xs font-bold text-stone-300">
                        {g.teamIds?.length || 0} Tim
                      </span>
                    </div>

                    <div className="p-3 space-y-1.5 min-h-[180px]">
                      {(g.teamIds || []).length === 0 ? (
                        <div className="h-[150px] flex items-center justify-center text-xs uppercase tracking-widest text-stone-600">
                          Menunggu Undian
                        </div>
                      ) : (
                        g.teamIds.map((tid, idx) => {
                          const team = teamMap.get(tid);
                          const isLatest = draw.lastAssigned?.teamId === tid;
                          return (
                            <div
                              key={tid}
                              className="px-3 py-2 rounded-lg flex items-center gap-2.5 border transition-all"
                              style={{
                                backgroundColor: isLatest
                                  ? `${goldHex}28`
                                  : 'rgba(255,255,255,0.03)',
                                borderColor: isLatest
                                  ? goldHex
                                  : 'rgba(255,255,255,0.05)'
                              }}
                            >
                              <span className="text-xs font-bold text-stone-500 w-4">
                                {idx + 1}.
                              </span>
                              {team?.logo && (
                                <img
                                  src={team.logo}
                                  alt=""
                                  className="w-5 h-5 object-contain shrink-0"
                                />
                              )}
                              <span className="text-sm font-bold text-stone-100 uppercase truncate">
                                {team?.name || tid}
                              </span>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-black/40 p-6">
              <div
                className="font-display text-2xl font-bold uppercase tracking-wider mb-4"
                style={{ color: goldHex }}
              >
                URUTAN SEEDING PLAYOFF BRACKET
              </div>
              <div className="grid grid-cols-2 gap-3">
                {(tournament?.playoffMatches || [])
                  .filter((m) => m.bracket === 'upper')
                  .slice(0, 4)
                  .map((m) => {
                    const b = m.blueId ? teamMap.get(m.blueId) : null;
                    const r = m.redId ? teamMap.get(m.redId) : null;
                    return (
                      <div
                        key={m.id}
                        className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 space-y-2"
                      >
                        <div className="text-xs font-bold uppercase tracking-wider text-stone-400">
                          {m.label}
                        </div>
                        <div className="text-base font-bold text-white uppercase">
                          {b?.name || 'TBD'}
                        </div>
                        <div className="text-xs text-stone-500">VS</div>
                        <div className="text-base font-bold text-white uppercase">
                          {r?.name || 'TBD'}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Ticker */}
      <div className="relative z-10 flex items-center justify-between text-xs font-bold tracking-[0.24em] uppercase text-stone-500 pt-3 border-t border-white/10">
        <span>LIVE ROULETTE GROUP DRAW</span>
        <span style={{ color: goldHex }}>
          {draw.lastAssigned
            ? `TERAKHIR MASUK: ${draw.lastAssigned.teamName} → ${draw.lastAssigned.groupName}`
            : 'KG2 CLASH OFFICIAL BROADCAST'}
        </span>
      </div>
    </div>
  );
}

