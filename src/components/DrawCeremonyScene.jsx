import React, { useEffect, useMemo, useState } from 'react';
import { Trophy, Sparkles, Dices } from 'lucide-react';
import { resolveThemePalette, resolveBrandLogos } from '../constants/templates.js';

const DRAW_EMBERS = [
  { left: '6%', bottom: '8%', size: 7, delay: '0s', dur: '5.2s' },
  { left: '18%', bottom: '14%', size: 6, delay: '1.2s', dur: '5.8s' },
  { left: '34%', bottom: '6%', size: 8, delay: '2.4s', dur: '4.9s' },
  { left: '54%', bottom: '10%', size: 6, delay: '0.8s', dur: '5.5s' },
  { left: '76%', bottom: '8%', size: 8, delay: '1.9s', dur: '5.1s' },
  { left: '91%', bottom: '12%', size: 7, delay: '2.8s', dur: '5.6s' }
];

/**
 * 1920x1080 OBS Live Broadcast Scene for Official Roulette Draw Ceremony
 * Unified M6 / KIL S1 Zero-Radius Championship Design:
 * - Supports Group Stage (A-F), Runner-Up Qualification (2 Groups), and Playoff 2-Pot (UB QF 1-4)
 * - Kinetic 3-Row Vertical Slot Reel (prev / ACTIVE / next) + Metallic Gold Framing
 * - Continuous Living Animations (Ken Burns backdrop, embers, scan beam, scrolling ticker)
 */
export default function DrawCeremonyScene({ state, tournament }) {
  const draw = state?.draw || {};
  const { bg, bgMid, primary, accent } = resolveThemePalette(state?.theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(state?.match, tournament);
  const isAnimated = state?.theme?.animateOverlay !== false;

  const teamMap = useMemo(() => {
    const m = new Map();
    (tournament?.participants || []).forEach((t) => m.set(t.id, t));
    return m;
  }, [tournament?.participants]);

  const remainingTeams = useMemo(() => {
    const ids = Array.isArray(draw.remainingTeamIds) ? draw.remainingTeamIds : [];
    return ids.map((id) => teamMap.get(id)).filter(Boolean);
  }, [draw.remainingTeamIds, teamMap]);

  const [spinIdx, setSpinIdx] = useState(0);
  useEffect(() => {
    if (!draw.spinning || remainingTeams.length === 0) return;
    const id = setInterval(() => {
      setSpinIdx((prev) => (prev + 1) % remainingTeams.length);
    }, 80);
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

  const prevReelTeam =
    draw.spinning && remainingTeams.length > 1
      ? remainingTeams[(spinIdx - 1 + remainingTeams.length) % remainingTeams.length]
      : null;
  const nextReelTeam =
    draw.spinning && remainingTeams.length > 1
      ? remainingTeams[(spinIdx + 1) % remainingTeams.length]
      : null;

  const drawMode = draw.mode || 'group'; // 'group' | 'runnerup' | 'playoff'
  const groups =
    drawMode === 'runnerup'
      ? Array.isArray(draw.qualGroups) && draw.qualGroups.length > 0
        ? draw.qualGroups
        : tournament?.qualGroups || []
      : tournament?.groups || [];
  const qfSlots = Array.isArray(draw.qfSlots) ? draw.qfSlots : [];
  const tournamentName =
    tournament?.name || draw.tournamentName || state?.match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE';

  const modeBadge =
    drawMode === 'runnerup'
      ? 'RUNNER-UP QUAL'
      : drawMode === 'playoff'
        ? 'PLAYOFF 2-POT'
        : 'GROUP STAGE';

  const ceremonySubtitle =
    draw.subtitle ||
    (drawMode === 'runnerup'
      ? 'OFFICIAL RUNNER-UP QUALIFICATION DRAW'
      : drawMode === 'playoff'
        ? 'OFFICIAL PLAYOFF 2-POT BRACKET DRAW'
        : 'OFFICIAL GROUP STAGE DRAW CEREMONY');

  const verticalRailText = `${tournamentName} ⚡ ${ceremonySubtitle} ⚡ KG2 ESPORTS ⚡ `.repeat(3);
  const tickerItems = [
    tournamentName,
    ceremonySubtitle,
    'ESPORT SMK KARYA GUNA 2 BEKASI',
    'LIVE ROULETTE DRAW CEREMONY',
    'OFFICIAL BROADCAST'
  ];

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden flex flex-col justify-between select-none animate-scene-enter"
      style={{ backgroundColor: bg }}
    >
      {/* ==================== ATMOSPHERIC 4K BACKDROP & LIVING MOTION ==================== */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 75% 70% at 32% 48%, ${primary}26 0%, ${bgMid}dd 48%, ${bg} 100%)`
        }}
      />
      <img
        src="/heroes/splash/109-aamon.jpg"
        alt=""
        className={`pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-[0.11] ${
          isAnimated ? 'animate-ken-burns' : ''
        }`}
        style={{ filter: 'saturate(0.7) contrast(1.15)' }}
      />
      <div
        className={`pointer-events-none absolute inset-0 opacity-[0.05] ${
          isAnimated ? 'animate-mlbb-grid' : ''
        }`}
        style={{
          backgroundImage: `repeating-linear-gradient(-45deg, ${accent} 0px, ${accent} 1px, transparent 1px, transparent 28px)`
        }}
      />
      {isAnimated && (
        <>
          <div
            className="pointer-events-none absolute inset-x-0 h-[120px] opacity-20 animate-mlbb-scan"
            style={{
              background: `linear-gradient(180deg, transparent, ${primary}66, transparent)`
            }}
          />
          {DRAW_EMBERS.map((e, i) => (
            <span
              key={i}
              className="pointer-events-none absolute animate-mlbb-ember"
              style={{
                left: e.left,
                bottom: e.bottom,
                width: `${e.size}px`,
                height: `${e.size}px`,
                backgroundColor: i % 2 === 0 ? primary : accent,
                boxShadow: `0 0 12px ${i % 2 === 0 ? primary : accent}`,
                animationDelay: e.delay,
                animationDuration: e.dur
              }}
            />
          ))}
        </>
      )}

      {/* Left & Right Vertical Micro-Text Rails */}
      <div
        className="pointer-events-none absolute top-0 bottom-0 left-[12px] flex items-center overflow-hidden opacity-25 font-mono text-[9.5px] font-bold uppercase tracking-[0.26em] text-white whitespace-nowrap z-20"
        style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
      >
        {verticalRailText}
      </div>
      <div
        className="pointer-events-none absolute top-0 bottom-0 right-[12px] flex items-center overflow-hidden opacity-25 font-mono text-[9.5px] font-bold uppercase tracking-[0.26em] text-white whitespace-nowrap z-20"
        style={{ writingMode: 'vertical-rl' }}
      >
        {verticalRailText}
      </div>

      {/* ==================== 1. TOP CHAMPIONSHIP HEADER BAR ==================== */}
      <div
        className="relative z-20 px-[64px] pt-[36px] pb-[22px] flex items-center justify-between gap-6 border-b"
        style={{ borderColor: `${accent}38` }}
      >
        <div className="flex items-center gap-6 min-w-0">
          <img
            src={tournamentLogo}
            alt="Tournament Logo"
            className={`h-[78px] max-w-[240px] w-auto object-contain drop-shadow-[0_8px_22px_rgba(0,0,0,0.85)] ${
              isAnimated ? 'animate-logo-float' : ''
            }`}
          />
          <span className="w-[2px] h-[58px] shrink-0" style={{ backgroundColor: `${accent}55` }} />
          <div className="min-w-0">
            <div
              className="font-mono text-[12px] font-extrabold uppercase tracking-[0.3em] flex items-center gap-2.5"
              style={{ color: primary }}
            >
              <span className="w-2.5 h-2.5 animate-pulse" style={{ backgroundColor: primary }} />
              <Sparkles className="w-3.5 h-3.5" />
              <span>{ceremonySubtitle}</span>
            </div>
            <h1
              className="font-display text-[54px] font-black uppercase tracking-[0.04em] leading-[0.94] truncate mt-1"
              style={{
                backgroundImage: `linear-gradient(180deg, #fff9e6 0%, ${accent} 65%, #9a7a3a 100%)`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}
            >
              {tournamentName}
            </h1>
          </div>
        </div>

        {/* Top-Right Telemetry Strip */}
        <div className="flex items-stretch gap-3 shrink-0">
          <div
            className="px-6 py-2.5 bg-black/75 border flex flex-col justify-center text-center min-w-[170px]"
            style={{ borderColor: `${primary}55` }}
          >
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-white/50">
              TAHAP UNDIAN
            </span>
            <span
              className="font-display text-[26px] font-black uppercase tracking-[0.06em] leading-none mt-1"
              style={{ color: primary }}
            >
              {modeBadge}
            </span>
          </div>

          <div
            className="px-6 py-2.5 bg-black/75 border flex flex-col justify-center text-center min-w-[140px]"
            style={{ borderColor: `${accent}66` }}
          >
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-white/50">
              SISA DI POT
            </span>
            <span
              className="font-display text-[38px] font-black leading-none tabular-nums mt-0.5"
              style={{ color: accent }}
            >
              {remainingTeams.length}
            </span>
          </div>
        </div>
      </div>

      {/* ==================== 2. MAIN 12-COL STAGE: LEFT ROULETTE MONOLITH | RIGHT BOARD ==================== */}
      <div className="relative z-10 flex-1 px-[64px] py-[28px] grid grid-cols-12 gap-8 items-stretch min-h-0">
        {/* ---------- LEFT (5 COLS): KINETIC SLOT REEL MONOLITH ---------- */}
        <div className="col-span-5 flex flex-col justify-between gap-4 min-h-0">
          {/* Target Slot Header Strip */}
          <div className="px-6 py-4 bg-black/80 border border-white/12 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="font-mono text-[10.5px] font-extrabold uppercase tracking-[0.28em] text-white/50">
                TARGET SLOT UNDIAN
              </div>
              <div
                className="font-display text-[38px] font-black uppercase tracking-[0.04em] leading-none truncate mt-1"
                style={{ color: accent }}
              >
                {draw.targetGroupName ||
                  (drawMode === 'playoff'
                    ? 'UB QF 1 · POT 1'
                    : drawMode === 'runnerup'
                      ? 'QUAL GROUP 1'
                      : 'GROUP A')}
              </div>
            </div>
            <div
              className="w-12 h-12 shrink-0 flex items-center justify-center border"
              style={{
                borderColor: draw.spinning ? primary : `${accent}66`,
                backgroundColor: draw.spinning ? `${primary}22` : '#050a08',
                color: draw.spinning ? primary : accent
              }}
            >
              <Dices className={`w-6 h-6 ${draw.spinning ? 'animate-spin' : ''}`} />
            </div>
          </div>

          {/* Main Kinetic Roulette Monolith Box */}
          <div
            className="relative flex-1 bg-black/82 border-2 flex flex-col items-center justify-center overflow-hidden px-10 py-8 shadow-[0_24px_70px_rgba(0,0,0,0.9)]"
            style={{
              borderColor: draw.spinning ? primary : `${accent}88`,
              boxShadow: draw.spinning
                ? `0 0 60px ${primary}44, inset 0 0 60px ${primary}18`
                : `0 0 40px ${accent}22`
            }}
          >
            {/* Sharp Corner Brackets */}
            <span className="absolute top-0 left-0 w-7 h-7 border-t-[4px] border-l-[4px]" style={{ borderColor: primary }} />
            <span className="absolute top-0 right-0 w-7 h-7 border-t-[4px] border-r-[4px]" style={{ borderColor: accent }} />
            <span className="absolute bottom-0 left-0 w-7 h-7 border-b-[4px] border-l-[4px]" style={{ borderColor: accent }} />
            <span className="absolute bottom-0 right-0 w-7 h-7 border-b-[4px] border-r-[4px]" style={{ borderColor: primary }} />

            {/* Horizontal Laser Center Track */}
            <div
              className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] opacity-30"
              style={{
                background: `linear-gradient(90deg, ${primary}, transparent 22%, transparent 78%, ${accent})`
              }}
            />

            {draw.spinning && displayedTeam ? (
              /* SPINNING 3-ROW KINETIC SLOT REEL */
              <div className="relative z-10 w-full flex flex-col items-center text-center gap-4">
                {/* Previous Reel Item (Faded) */}
                <div className="font-display text-[28px] font-bold uppercase tracking-[0.06em] text-white/20 truncate max-w-full">
                  {prevReelTeam?.name || '···'}
                </div>

                {/* Active Highlighted Reel Frame */}
                <div
                  className="w-full py-6 px-6 bg-black/90 border-y-2 flex flex-col items-center gap-3"
                  style={{
                    borderColor: primary,
                    boxShadow: `0 0 36px ${primary}35`
                  }}
                >
                  <div className="w-[88px] h-[88px] bg-black/70 border border-white/15 p-2 flex items-center justify-center">
                    {displayedTeam.logo ? (
                      <img src={displayedTeam.logo} alt="" className="w-full h-full object-contain" />
                    ) : (
                      <Trophy className="w-10 h-10" style={{ color: primary }} />
                    )}
                  </div>
                  <div className="font-display text-[52px] font-black uppercase tracking-[0.04em] text-white leading-none truncate max-w-full">
                    {displayedTeam.name}
                  </div>
                </div>

                {/* Next Reel Item (Faded) */}
                <div className="font-display text-[28px] font-bold uppercase tracking-[0.06em] text-white/20 truncate max-w-full">
                  {nextReelTeam?.name || '···'}
                </div>

                <div
                  className="mt-2 px-5 py-1.5 font-mono text-[12px] font-black uppercase tracking-[0.28em] animate-pulse"
                  style={{ backgroundColor: `${primary}25`, color: primary, border: `1px solid ${primary}66` }}
                >
                  MEMUTAR ROULETTE UNDIAN...
                </div>
              </div>
            ) : displayedTeam ? (
              /* REVEALED WINNER SPOTLIGHT */
              <div className="relative z-10 w-full flex flex-col items-center text-center gap-5 animate-opening-2">
                <div
                  className="w-[148px] h-[148px] bg-black/85 border-2 p-4 flex items-center justify-center shadow-2xl"
                  style={{
                    borderColor: accent,
                    boxShadow: `0 0 42px ${accent}44`
                  }}
                >
                  {displayedTeam.logo ? (
                    <img src={displayedTeam.logo} alt="" className="w-full h-full object-contain" />
                  ) : (
                    <Trophy className="w-16 h-16" style={{ color: accent }} />
                  )}
                </div>

                <div className="space-y-1 max-w-full">
                  <div
                    className="font-mono text-[12px] font-extrabold uppercase tracking-[0.3em]"
                    style={{ color: primary }}
                  >
                    TIM TERPILIH
                  </div>
                  <div
                    className="font-display text-[64px] font-black uppercase tracking-[0.04em] leading-[0.9] truncate"
                    style={{
                      backgroundImage: `linear-gradient(180deg, #ffffff 0%, ${accent} 100%)`,
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent'
                    }}
                  >
                    {displayedTeam.name}
                  </div>
                </div>

                <div
                  className="px-7 py-2.5 font-mono text-[14px] font-black uppercase tracking-[0.24em]"
                  style={{ backgroundColor: accent, color: '#050a08' }}
                >
                  MASUK {draw.targetGroupName || 'SLOT'}
                </div>
              </div>
            ) : (
              /* STANDBY STATE */
              <div className="relative z-10 flex flex-col items-center text-center gap-4">
                <img
                  src={esportsLogo}
                  alt="KG2 Esports"
                  className={`h-[148px] w-auto object-contain opacity-90 drop-shadow-[0_12px_32px_rgba(0,0,0,0.9)] ${
                    isAnimated ? 'animate-logo-float' : ''
                  }`}
                />
                <div
                  className="font-display text-[48px] font-black uppercase tracking-[0.06em] leading-none"
                  style={{
                    backgroundImage: `linear-gradient(180deg, #fff9e6 0%, ${accent} 100%)`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent'
                  }}
                >
                  SIAP UNDIAN LIVE
                </div>
                <div className="font-mono text-[12px] font-bold uppercase tracking-[0.28em] text-white/55">
                  MENUNGGU PUTARAN ROULETTE OPERATOR
                </div>
              </div>
            )}
          </div>

          {/* Bottom Remaining Pot Chips */}
          <div className="px-5 py-3.5 bg-black/75 border border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-[10px] font-extrabold uppercase tracking-[0.24em] text-white/50">
                TIM MENUNGGU DI POT
              </span>
              <span className="font-mono text-[10px] font-bold uppercase" style={{ color: primary }}>
                {remainingTeams.length} TIM
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 min-h-[28px]">
              {remainingTeams.length === 0 ? (
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider" style={{ color: primary }}>
                  SEMUA TIM SUDAH TERUNDI
                </span>
              ) : (
                <>
                  {remainingTeams.slice(0, 7).map((t) => (
                    <span
                      key={t.id}
                      className="px-2.5 py-1 bg-white/[0.05] border border-white/12 font-mono text-[10.5px] font-bold uppercase text-white/85"
                    >
                      {t.shortName || t.name}
                    </span>
                  ))}
                  {remainingTeams.length > 7 && (
                    <span className="px-2.5 py-1 font-mono text-[10.5px] font-bold text-white/50">
                      +{remainingTeams.length - 7} LAINNYA
                    </span>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* ---------- RIGHT (7 COLS): LIVE ALLOCATION BOARD ---------- */}
        <div className="col-span-7 flex flex-col justify-center min-h-0">
          {drawMode === 'playoff' && qfSlots.length > 0 ? (
            /* MODE: PLAYOFF 2-POT (EXPLANATION BAR + 4 UPPER BRACKET QUARTERFINAL CARDS) */
            <div className="flex flex-col justify-center gap-4 h-full">
              {/* 2-POT SEEDING EXPLANATION BAR */}
              <div className="grid grid-cols-2 gap-4">
                <div
                  className="px-4 py-2.5 bg-black/80 border flex items-center justify-between gap-3"
                  style={{ borderColor: `${primary}55` }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="px-2 py-0.5 font-mono text-[10px] font-black uppercase shrink-0"
                      style={{ backgroundColor: primary, color: '#050a08' }}
                    >
                      POT 1
                    </span>
                    <span className="font-mono text-[11px] font-extrabold uppercase tracking-[0.12em] text-white truncate">
                      TOP 4 JUARA GRUP (UNGGULAN)
                    </span>
                  </div>
                  <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-white/50 shrink-0">
                    POIN → DURASI TERCEPAT
                  </span>
                </div>

                <div
                  className="px-4 py-2.5 bg-black/80 border flex items-center justify-between gap-3"
                  style={{ borderColor: `${accent}55` }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="px-2 py-0.5 font-mono text-[10px] font-black uppercase shrink-0"
                      style={{ backgroundColor: accent, color: '#050a08' }}
                    >
                      POT 2
                    </span>
                    <span className="font-mono text-[11px] font-extrabold uppercase tracking-[0.12em] text-white truncate">
                      2 JUARA GRUP + 2 JUARA QUAL
                    </span>
                  </div>
                  <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-white/50 shrink-0">
                    PENANTANG (RED)
                  </span>
                </div>
              </div>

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
                      className="bg-black/82 border flex flex-col justify-between overflow-hidden transition-all"
                      style={{
                        borderColor: isTarget ? accent : 'rgba(255,255,255,0.14)',
                        boxShadow: isTarget ? `0 0 32px ${accent}38` : 'none'
                      }}
                    >
                      <div
                        className="px-5 py-2.5 flex items-center justify-between border-b"
                        style={{
                          backgroundColor: isTarget ? `${accent}26` : 'rgba(255,255,255,0.03)',
                          borderColor: isTarget ? `${accent}66` : 'rgba(255,255,255,0.08)'
                        }}
                      >
                        <span
                          className="font-display text-[26px] font-black uppercase tracking-[0.06em] leading-none"
                          style={{ color: accent }}
                        >
                          {q.label}
                        </span>
                        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-white/55">
                          UPPER BRACKET QF
                        </span>
                      </div>

                      <div className="p-4 space-y-2.5">
                        {/* POT 1 SLOT */}
                        <div
                          className="h-[62px] px-4 border flex items-center gap-3.5 transition-all"
                          style={{
                            backgroundColor: isBlueLatest ? `${primary}32` : 'rgba(18,168,89,0.1)',
                            borderColor: isBlueLatest ? primary : `${primary}50`
                          }}
                        >
                          <span
                            className="px-2 py-1 font-mono text-[10px] font-black uppercase shrink-0"
                            style={{ backgroundColor: primary, color: '#050a08' }}
                          >
                            POT 1
                          </span>
                          {blueTeam?.logo && (
                            <img src={blueTeam.logo} alt="" className="w-8 h-8 object-contain shrink-0" />
                          )}
                          <span
                            className={`font-display text-[26px] font-black uppercase truncate leading-none ${
                              blueTeam ? 'text-white' : 'text-white/25'
                            }`}
                          >
                            {blueTeam ? blueTeam.name : 'MENUNGGU UNDIAN...'}
                          </span>
                        </div>

                        <div className="flex items-center justify-center gap-3">
                          <span className="flex-1 h-[1px] bg-white/10" />
                          <span
                            className="font-display text-[16px] font-black italic tracking-[0.2em]"
                            style={{ color: accent }}
                          >
                            VS
                          </span>
                          <span className="flex-1 h-[1px] bg-white/10" />
                        </div>

                        {/* POT 2 SLOT */}
                        <div
                          className="h-[62px] px-4 border flex items-center gap-3.5 transition-all"
                          style={{
                            backgroundColor: isRedLatest ? `${accent}32` : 'rgba(200,171,106,0.08)',
                            borderColor: isRedLatest ? accent : `${accent}50`
                          }}
                        >
                          <span
                            className="px-2 py-1 font-mono text-[10px] font-black uppercase shrink-0"
                            style={{ backgroundColor: accent, color: '#050a08' }}
                          >
                            POT 2
                          </span>
                          {redTeam?.logo && (
                            <img src={redTeam.logo} alt="" className="w-8 h-8 object-contain shrink-0" />
                          )}
                          <span
                            className={`font-display text-[26px] font-black uppercase truncate leading-none ${
                              redTeam ? 'text-white' : 'text-white/25'
                            }`}
                          >
                            {redTeam ? redTeam.name : 'MENUNGGU UNDIAN...'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : drawMode === 'runnerup' ? (
            /* MODE: RUNNER-UP QUALIFICATION (2 LARGE EDITORIAL GROUP CARDS, 3 SLOTS EACH) */
            <div className="grid grid-cols-2 gap-6 h-full content-center">
              {(groups.length > 0
                ? groups
                : [
                    { id: 'qual-1', name: 'QUAL GROUP 1', teamIds: [] },
                    { id: 'qual-2', name: 'QUAL GROUP 2', teamIds: [] }
                  ]
              ).map((g, gIdx) => {
                const isTarget = gIdx === draw.targetGroupIndex;
                const cardAccent = gIdx === 0 ? primary : accent;
                return (
                  <div
                    key={g.id}
                    className="bg-black/82 border-2 flex flex-col overflow-hidden transition-all"
                    style={{
                      borderColor: isTarget ? cardAccent : 'rgba(255,255,255,0.14)',
                      boxShadow: isTarget ? `0 0 36px ${cardAccent}38` : 'none'
                    }}
                  >
                    <div
                      className="px-6 py-4 flex items-center justify-between border-b"
                      style={{
                        backgroundColor: isTarget ? `${cardAccent}28` : 'rgba(255,255,255,0.03)',
                        borderColor: `${cardAccent}55`
                      }}
                    >
                      <span
                        className="font-display text-[36px] font-black uppercase tracking-[0.05em] leading-none"
                        style={{ color: cardAccent }}
                      >
                        {g.name}
                      </span>
                      <span className="font-mono text-[12px] font-extrabold uppercase tracking-widest text-white/75">
                        {g.teamIds?.length || 0} / 3 TIM
                      </span>
                    </div>

                    <div className="p-6 space-y-4 flex-1 flex flex-col justify-center">
                      {[0, 1, 2].map((slotIdx) => {
                        const tid = g.teamIds?.[slotIdx];
                        const team = tid ? teamMap.get(tid) : null;
                        const isLatest = tid && draw.lastAssigned?.teamId === tid;
                        return (
                          <div
                            key={slotIdx}
                            className="h-[104px] px-5 border flex items-center gap-4 transition-all"
                            style={{
                              backgroundColor: isLatest
                                ? `${cardAccent}30`
                                : team
                                  ? 'rgba(255,255,255,0.05)'
                                  : 'rgba(255,255,255,0.015)',
                              borderColor: isLatest
                                ? cardAccent
                                : team
                                  ? `${cardAccent}55`
                                  : 'rgba(255,255,255,0.08)',
                              borderLeftWidth: team ? '4px' : '1px'
                            }}
                          >
                            <span
                              className="font-display text-[32px] font-black w-10 text-center shrink-0"
                              style={{ color: team ? cardAccent : 'rgba(255,255,255,0.2)' }}
                            >
                              0{slotIdx + 1}
                            </span>
                            {team?.logo && (
                              <div className="w-12 h-12 bg-black/70 border border-white/15 p-1.5 flex items-center justify-center shrink-0">
                                <img src={team.logo} alt="" className="w-full h-full object-contain" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div
                                className={`font-display text-[34px] font-black uppercase leading-none truncate ${
                                  team ? 'text-white' : 'text-white/20'
                                }`}
                              >
                                {team ? team.name : 'MENUNGGU UNDIAN...'}
                              </div>
                              {team && (
                                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-white/50 mt-1">
                                  RUNNER-UP QUALIFIER
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* MODE: GROUP STAGE (A-F CLEAN SHARP GRID) */
            <div
              className={`grid gap-4 h-full content-center ${
                groups.length <= 4 ? 'grid-cols-2' : 'grid-cols-3'
              }`}
            >
              {groups.map((g, gIdx) => {
                const isTarget = gIdx === draw.targetGroupIndex;
                return (
                  <div
                    key={g.id}
                    className="bg-black/82 border flex flex-col overflow-hidden transition-all"
                    style={{
                      borderColor: isTarget ? accent : 'rgba(255,255,255,0.12)',
                      boxShadow: isTarget ? `0 0 28px ${accent}38` : 'none'
                    }}
                  >
                    <div
                      className="px-4 py-2.5 flex items-center justify-between border-b"
                      style={{
                        backgroundColor: isTarget ? `${accent}2c` : 'rgba(255,255,255,0.03)',
                        borderColor: `${accent}44`
                      }}
                    >
                      <span
                        className="font-display text-[26px] font-black uppercase tracking-[0.06em] leading-none"
                        style={{ color: accent }}
                      >
                        {g.name}
                      </span>
                      <span className="font-mono text-[11px] font-bold text-white/65">
                        {g.teamIds?.length || 0} TIM
                      </span>
                    </div>

                    <div className="p-3 space-y-1.5 min-h-[210px]">
                      {(g.teamIds || []).length === 0 ? (
                        <div className="h-[180px] flex items-center justify-center font-mono text-[11px] uppercase tracking-[0.22em] text-white/25">
                          MENUNGGU UNDIAN
                        </div>
                      ) : (
                        g.teamIds.map((tid, idx) => {
                          const team = teamMap.get(tid);
                          const isLatest = draw.lastAssigned?.teamId === tid;
                          return (
                            <div
                              key={tid}
                              className="px-3 py-2 border flex items-center gap-2.5 transition-all"
                              style={{
                                backgroundColor: isLatest
                                  ? `${primary}30`
                                  : 'rgba(255,255,255,0.035)',
                                borderColor: isLatest ? primary : 'rgba(255,255,255,0.07)',
                                borderLeftWidth: isLatest ? '3px' : '1px'
                              }}
                            >
                              <span
                                className="font-mono text-[11px] font-bold w-5 shrink-0"
                                style={{ color: isLatest ? primary : 'rgba(255,255,255,0.4)' }}
                              >
                                0{idx + 1}
                              </span>
                              {team?.logo && (
                                <img src={team.logo} alt="" className="w-5 h-5 object-contain shrink-0" />
                              )}
                              <span className="font-display text-[20px] font-bold uppercase text-white leading-none truncate">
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
          )}
        </div>
      </div>

      {/* ==================== 3. CONTINUOUS SCROLLING BROADCAST TICKER ==================== */}
      <div
        className="relative z-30 h-[44px] w-full bg-[#040806] border-t-2 flex items-center overflow-hidden"
        style={{ borderColor: `${accent}88` }}
      >
        <div
          className={`flex items-center gap-10 whitespace-nowrap font-mono text-[13px] font-extrabold uppercase tracking-[0.26em] text-white/85 ${
            isAnimated ? 'animate-broadcast-ticker' : ''
          }`}
        >
          {[...tickerItems, ...tickerItems, ...tickerItems, ...tickerItems].map((txt, idx) => (
            <React.Fragment key={idx}>
              <span style={{ color: idx % 2 === 0 ? accent : primary }}>▶</span>
              <span>{txt}</span>
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
