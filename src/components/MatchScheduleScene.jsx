import React, { useMemo } from 'react';
import { resolveThemePalette, resolveBrandLogos } from '../constants/templates.js';

const BANNER_BACKDROPS = [
  { img: '/heroes/splash/120-arlott.jpg', tintA: '#0b2219', tintB: '#123629' },
  { img: '/heroes/splash/105-beatrix.jpg', tintA: '#1c1d11', tintB: '#312b15' },
  { img: '/heroes/splash/36-aurora.jpg', tintA: '#0b1c2d', tintB: '#13314d' },
  { img: '/heroes/splash/45-argus.jpg', tintA: '#0b2318', tintB: '#153b29' },
  { img: '/heroes/splash/64-aldous.jpg', tintA: '#221a0e', tintB: '#3a2c15' },
  { img: '/heroes/splash/97-benedetta.jpg', tintA: '#121a24', tintB: '#1e2b3c' }
];

export default function MatchScheduleScene({ state, tournament }) {
  const { match, teams, theme, broadcast } = state;
  const {
    bg: bgHex,
    bgMid: bgMidHex,
    primary: primaryHex,
    accent: goldHex,
    blue: blueHex,
    red: redHex
  } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match, tournament);

  const schedCfg = broadcast?.schedule || {};
  const isAnimated = theme?.animateOverlay !== false;
  const dayLabel = (schedCfg.dayLabel || 'DAY 01').toUpperCase();
  const stagePill = (schedCfg.stageLabel || 'GROUP STAGE').toUpperCase();
  const pageOffset = Math.max(0, Number(schedCfg.page) || 0);
  const activeMatchId = match?.activeMatchRef?.matchId || null;

  const teamMap = useMemo(() => {
    const m = new Map();
    (tournament?.participants || []).forEach((t) => m.set(t.id, t));
    return m;
  }, [tournament?.participants]);

  // Gather playable matches from Tournament (Playoffs first if present & active, else Groups)
  const allMatches = useMemo(() => {
    const list = [];
    if (tournament) {
      (tournament.playoffMatches || []).forEach((m, idx) => {
        if (m.blueId && m.redId) {
          const b = teamMap.get(m.blueId);
          const r = teamMap.get(m.redId);
          const bo =
            m.bestOf ||
            (m.bracket === 'final'
              ? tournament.config?.grandFinalBestOf || 5
              : tournament.config?.playoffBestOf || 3);
          const timeSuffix = m.scheduleTime ? ` · ${m.scheduleTime}` : '';
          list.push({
            id: `po-${m.id}`,
            rawMatchId: m.id,
            tag: `${m.label || `MATCH ${idx + 1}`} · BO${bo}${timeSuffix}`,
            blueName: b?.shortName || b?.name || 'TBD',
            blueFull: b?.name || 'TBD',
            blueLogo: b?.logo || '/brand/kg2-esports-logo.png',
            redName: r?.shortName || r?.name || 'TBD',
            redFull: r?.name || 'TBD',
            redLogo: r?.logo || '/brand/kg2-esports-logo.png',
            completed: m.completed,
            blueScore: Number(m.blueScore) || 0,
            redScore: Number(m.redScore) || 0,
            scoreStr: m.completed ? `${m.blueScore} - ${m.redScore}` : 'VS'
          });
        }
      });

      (tournament.qualGroups || []).forEach((g) => {
        (g.matches || []).forEach((m, idx) => {
          if (m.blueId && m.redId) {
            const b = teamMap.get(m.blueId);
            const r = teamMap.get(m.redId);
            const bo = m.bestOf || tournament.config?.qualBestOf || 3;
            const timeSuffix = m.scheduleTime ? ` · ${m.scheduleTime}` : '';
            list.push({
              id: `q-${g.id}-${m.id}`,
              rawMatchId: m.id,
              tag: `${g.name} · ${m.label || `MATCH ${idx + 1}`} · BO${bo}${timeSuffix}`,
              blueName: b?.shortName || b?.name || 'TBD',
              blueFull: b?.name || 'TBD',
              blueLogo: b?.logo || '/brand/kg2-esports-logo.png',
              redName: r?.shortName || r?.name || 'TBD',
              redFull: r?.name || 'TBD',
              redLogo: r?.logo || '/brand/kg2-esports-logo.png',
              completed: m.completed,
              blueScore: Number(m.blueScore) || 0,
              redScore: Number(m.redScore) || 0,
              scoreStr: m.completed ? `${m.blueScore} - ${m.redScore}` : 'VS'
            });
          }
        });
      });

      (tournament.groups || []).forEach((g) => {
        (g.matches || []).forEach((m, idx) => {
          if (m.blueId && m.redId) {
            const b = teamMap.get(m.blueId);
            const r = teamMap.get(m.redId);
            const bo = m.bestOf || tournament.config?.groupBestOf || 3;
            const timeSuffix = m.scheduleTime ? ` · ${m.scheduleTime}` : '';
            list.push({
              id: `${g.id}-${m.id}`,
              rawMatchId: m.id,
              tag: `${g.name} · ${m.label || `MATCH ${idx + 1}`} · BO${bo}${timeSuffix}`,
              blueName: b?.shortName || b?.name || 'TBD',
              blueFull: b?.name || 'TBD',
              blueLogo: b?.logo || '/brand/kg2-esports-logo.png',
              redName: r?.shortName || r?.name || 'TBD',
              redFull: r?.name || 'TBD',
              redLogo: r?.logo || '/brand/kg2-esports-logo.png',
              completed: m.completed,
              blueScore: Number(m.blueScore) || 0,
              redScore: Number(m.redScore) || 0,
              scoreStr: m.completed ? `${m.blueScore} - ${m.redScore}` : 'VS'
            });
          }
        });
      });
    }

    if (list.length === 0) {
      list.push({
        id: 'active-live',
        rawMatchId: null,
        tag: `${match?.matchLabel || 'MATCH 01'} · BO${match?.bestOf || 3}`,
        blueName: teams?.blue?.shortName || teams?.blue?.name || 'TEAM A',
        blueFull: teams?.blue?.name || 'TEAM A',
        blueLogo: teams?.blue?.logo || '/brand/kg2-esports-logo.png',
        redName: teams?.red?.shortName || teams?.red?.name || 'TEAM B',
        redFull: teams?.red?.name || 'TEAM B',
        redLogo: teams?.red?.logo || '/brand/kg2-esports-logo.png',
        completed: false,
        blueScore: Number(teams?.blue?.score) || 0,
        redScore: Number(teams?.red?.score) || 0,
        scoreStr: 'VS'
      });
    }
    return list;
  }, [tournament, teamMap, match, teams]);

  // Prioritize upcoming uncompleted matches unless none left, sliced into pages of 6 cards
  const visibleSix = useMemo(() => {
    const upcoming = allMatches.filter((m) => !m.completed);
    const source = upcoming.length >= 3 ? upcoming : allMatches;
    const start = (pageOffset * 6) % Math.max(1, source.length);
    const picked = source.slice(start, start + 6);
    if (picked.length < 6 && source.length > picked.length) {
      return [...picked, ...source.slice(0, 6 - picked.length)];
    }
    return picked;
  }, [allMatches, pageOffset]);

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none flex"
      style={{ backgroundColor: bgHex }}
    >
      {/* Subtle Atmospheric Stage Gradient & Diagonal Texture */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 18% 22%, ${primaryHex}28 0%, transparent 48%), radial-gradient(circle at 86% 78%, ${goldHex}1e 0%, transparent 50%), linear-gradient(160deg, ${bgMidHex} 0%, ${bgHex} 65%, ${bgHex} 100%)`
        }}
      />
      <div
        className={`pointer-events-none absolute inset-0 opacity-[0.05] ${
          isAnimated ? 'animate-mlbb-grid' : ''
        }`}
        style={{
          backgroundImage:
            'repeating-linear-gradient(-45deg, #ffffff 0px, #ffffff 1px, transparent 1px, transparent 20px)'
        }}
      />

      {/* Seamless Full-Height Fredrinn Hero Backdrop on Left (Animated Ken Burns Motion) */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 w-[62%] overflow-hidden"
        style={{
          WebkitMaskImage:
            'linear-gradient(90deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.85) 52%, rgba(0,0,0,0) 100%)',
          maskImage:
            'linear-gradient(90deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.85) 52%, rgba(0,0,0,0) 100%)'
        }}
      >
        <img
          src="/heroes/splash/117-fredrinn.jpg"
          alt="MLBB Fredrinn"
          className={`w-full h-full object-cover object-top opacity-[0.28] ${
            isAnimated ? 'animate-ken-burns' : ''
          }`}
          style={{ filter: 'contrast(1.15) saturate(0.92)' }}
        />
      </div>

      {/* Continuous Broadcast Scan Beam & Ambient Rising Sparks */}
      {isAnimated && (
        <>
          <div
            className="pointer-events-none absolute inset-x-0 h-[120px] opacity-20 animate-mlbb-scan"
            style={{
              background: `linear-gradient(180deg, transparent, ${primaryHex}55, transparent)`
            }}
          />
          {[
            { left: '8%', bottom: '10%', delay: '0s', dur: '5.4s' },
            { left: '22%', bottom: '6%', delay: '1.4s', dur: '6.1s' },
            { left: '36%', bottom: '14%', delay: '2.6s', dur: '5.0s' },
            { left: '78%', bottom: '8%', delay: '0.8s', dur: '5.8s' },
            { left: '92%', bottom: '12%', delay: '2.0s', dur: '4.9s' }
          ].map((e, i) => (
            <span
              key={i}
              className="pointer-events-none absolute w-[7px] h-[7px] animate-mlbb-ember"
              style={{
                left: e.left,
                bottom: e.bottom,
                backgroundColor: i % 2 === 0 ? primaryHex : goldHex,
                boxShadow: `0 0 12px ${i % 2 === 0 ? primaryHex : goldHex}`,
                animationDelay: e.delay,
                animationDuration: e.dur
              }}
            />
          ))}
        </>
      )}

      {/* Outer Broadcast Safe-Area Frame with Tactical Corner Reticles */}
      <div className="pointer-events-none absolute inset-[42px] border border-white/[0.08]">
        <span
          className="absolute -top-[2px] -left-[2px] w-[32px] h-[32px] border-t-[3px] border-l-[3px]"
          style={{ borderColor: primaryHex }}
        />
        <span
          className="absolute -top-[2px] -right-[2px] w-[32px] h-[32px] border-t-[3px] border-r-[3px]"
          style={{ borderColor: goldHex }}
        />
        <span
          className="absolute -bottom-[2px] -left-[2px] w-[32px] h-[32px] border-b-[3px] border-l-[3px]"
          style={{ borderColor: goldHex }}
        />
        <span
          className="absolute -bottom-[2px] -right-[2px] w-[32px] h-[32px] border-b-[3px] border-r-[3px]"
          style={{ borderColor: primaryHex }}
        />
      </div>

      {/* Main Content Grid with Generous Safe-Area Padding */}
      <div className="relative z-10 w-full h-full px-[88px] py-[68px] grid grid-cols-12 gap-[56px]">
        {/* ================= LEFT COLUMN (5 COLS): EDITORIAL SCHEDULE HEADER ================= */}
        <div className="col-span-5 flex flex-col justify-between py-4 animate-vs-left">
          {/* Top Brand & Tournament Pill */}
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div
                className={`w-[74px] h-[74px] flex items-center justify-center p-2.5 bg-[#0c120f] shadow-xl ${
                  isAnimated ? 'animate-logo-float' : ''
                }`}
                style={{ border: `1.5px solid ${goldHex}66` }}
              >
                <img
                  src={tournamentLogo}
                  alt="Tournament"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <div
                  className="font-mono text-[13px] font-bold uppercase tracking-[0.26em]"
                  style={{ color: primaryHex }}
                >
                  OFFICIAL BROADCAST
                </div>
                <div className="font-display text-[32px] font-black uppercase tracking-[0.06em] text-white leading-tight">
                  {match?.tournamentName || 'KG2 CLASH LEAGUE'}
                </div>
              </div>
            </div>

            {/* Day + Stage Badge Row */}
            <div className="flex items-center gap-3 pt-2">
              <span
                className="px-5 py-1.5 font-display text-[24px] font-black uppercase tracking-[0.12em] text-[#070a09]"
                style={{ backgroundColor: primaryHex }}
              >
                {dayLabel}
              </span>
              <span
                className="px-5 py-1.5 font-mono text-[15px] font-extrabold uppercase tracking-[0.18em] bg-white/[0.06] text-white"
                style={{ border: `1px solid ${goldHex}55` }}
              >
                {stagePill}
              </span>
            </div>
          </div>

          {/* Center Clean Tactical Headline */}
          <div className="my-auto py-6 space-y-5">
            <div className="space-y-1">
              <div className="font-display text-[132px] font-black uppercase tracking-[0.01em] text-white leading-[0.84]">
                MATCH
              </div>
              <div
                className="font-display text-[112px] font-black uppercase tracking-[0.02em] leading-[0.88]"
                style={{ color: goldHex }}
              >
                SCHEDULE
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span
                className="h-[4px] w-[110px]"
                style={{ backgroundColor: primaryHex }}
              />
              <span
                className="h-[4px] w-[36px]"
                style={{ backgroundColor: goldHex }}
              />
            </div>

            <p className="font-mono text-[15px] tracking-[0.14em] uppercase text-white/55 max-w-[460px] leading-relaxed">
              JADWAL PERTANDINGAN RESMI · MOBILE LEGENDS: BANG BANG
            </p>
          </div>

          {/* Bottom Meta Footer */}
          <div className="flex items-center justify-between pt-5 border-t border-white/[0.1]">
            <div className="flex items-center gap-3">
              <img
                src={esportsLogo}
                alt="KG2 Esports"
                className="h-9 w-auto object-contain"
              />
              <div className="font-mono text-[12px] font-bold uppercase tracking-[0.16em] text-white/75">
                KG2 ESPORTS STUDIO
              </div>
            </div>

            <div className="font-mono text-[13px] font-bold uppercase tracking-[0.16em] text-white/55">
              {new Date().getFullYear()} · LIVE OBS
            </div>
          </div>
        </div>

        {/* ================= RIGHT COLUMN (7 COLS): 6 CLEAN SPACED MATCH CARDS ================= */}
        <div className="col-span-7 flex flex-col justify-center gap-[18px]">
          {visibleSix.map((item, idx) => {
            const bgMeta = BANNER_BACKDROPS[idx % BANNER_BACKDROPS.length];
            const isActiveMatch =
              Boolean(activeMatchId && item.rawMatchId === activeMatchId) ||
              (visibleSix.length === 1 && idx === 0);

            return (
              <div
                key={`${item.id}-${idx}`}
                className={`relative flex-1 max-h-[144px] overflow-hidden flex flex-col justify-center px-8 py-4 animate-vs-right shadow-xl ${
                  isAnimated && isActiveMatch ? 'animate-mlbb-glow' : ''
                }`}
                style={{
                  animationDelay: `${idx * 65}ms`,
                  background: `linear-gradient(100deg, rgba(13, 19, 16, 0.96) 0%, ${bgMeta.tintA}ee 58%, ${bgMeta.tintB}dd 100%)`,
                  border: isActiveMatch
                    ? `2px solid ${primaryHex}`
                    : `1px solid rgba(255, 255, 255, 0.12)`
                }}
              >
                {/* Continuous Staggered Metallic Sheen Sweep */}
                {isAnimated && (
                  <div
                    className="pointer-events-none absolute inset-y-0 w-[120px] z-20 animate-card-sheen"
                    style={{
                      animationDelay: `${idx * 0.95}s`,
                      background: `linear-gradient(90deg, transparent, ${
                        isActiveMatch ? primaryHex : goldHex
                      }44, transparent)`
                    }}
                  />
                )}

                {/* Left Color Accent Strip */}
                <span
                  className="absolute left-0 inset-y-0 w-[5px]"
                  style={{
                    backgroundColor: isActiveMatch
                      ? primaryHex
                      : idx % 2 === 0
                        ? goldHex
                        : `${primaryHex}aa`
                  }}
                />

                {/* Subtle Animated 4K Hero Art on Far Right */}
                <img
                  src={bgMeta.img}
                  alt=""
                  className={`pointer-events-none absolute right-0 top-1/2 -translate-y-1/3 w-[340px] h-auto object-cover opacity-[0.22] ${
                    isAnimated ? 'animate-hero-float' : ''
                  }`}
                  style={{
                    animationDelay: `${idx * 0.6}s`,
                    filter: 'contrast(1.1) saturate(1.05)'
                  }}
                />
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(8,12,10,0.88) 0%, rgba(8,12,10,0.45) 65%, rgba(8,12,10,0.2) 100%)'
                  }}
                />

                {/* Card Top Micro Row: Match Tag + Status */}
                <div className="relative z-10 flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="font-mono text-[12px] font-extrabold uppercase tracking-[0.16em]"
                      style={{ color: isActiveMatch ? primaryHex : goldHex }}
                    >
                      0{idx + 1}
                    </span>
                    <span className="font-mono text-[12px] font-bold uppercase tracking-[0.16em] text-white/60">
                      {item.tag}
                    </span>
                  </div>

                  {isActiveMatch ? (
                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-0.5 font-mono text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#070a09]"
                      style={{ backgroundColor: primaryHex }}
                    >
                      <span className="w-1.5 h-1.5 bg-[#070a09] animate-pulse" />
                      UP NEXT / LIVE
                    </span>
                  ) : item.completed ? (
                    <span className="px-2.5 py-0.5 bg-white/[0.08] font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-white/60">
                      SELESAI
                    </span>
                  ) : (
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-white/40">
                      UPCOMING
                    </span>
                  )}
                </div>

                {/* Card Main Row: Team Blue | VS / Score | Team Red */}
                <div className="relative z-10 flex items-center justify-between gap-6">
                  {/* Blue Team */}
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div
                      className="w-[50px] h-[50px] bg-black/50 p-1.5 flex items-center justify-center shrink-0"
                      style={{ border: `1px solid ${blueHex}55` }}
                    >
                      <img
                        src={item.blueLogo}
                        alt=""
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <span className="font-display text-[34px] font-black uppercase tracking-[0.04em] text-white leading-none truncate">
                      {item.blueFull}
                    </span>
                  </div>

                  {/* Center VS / Score Box */}
                  <div
                    className="px-5 py-2 flex items-center justify-center shrink-0 min-w-[116px]"
                    style={{
                      backgroundColor: item.completed
                        ? 'rgba(255,255,255,0.08)'
                        : isActiveMatch
                          ? `${primaryHex}22`
                          : 'rgba(0,0,0,0.55)',
                      border: `1.5px solid ${isActiveMatch ? primaryHex : `${goldHex}66`}`
                    }}
                  >
                    <span
                      className="font-display text-[28px] font-black uppercase tracking-[0.1em] leading-none tabular-nums"
                      style={{ color: isActiveMatch ? primaryHex : goldHex }}
                    >
                      {item.scoreStr}
                    </span>
                  </div>

                  {/* Red Team */}
                  <div className="flex items-center justify-end gap-4 min-w-0 flex-1 text-right">
                    <span className="font-display text-[34px] font-black uppercase tracking-[0.04em] text-white leading-none truncate">
                      {item.redFull}
                    </span>
                    <div
                      className="w-[50px] h-[50px] bg-black/50 p-1.5 flex items-center justify-center shrink-0"
                      style={{ border: `1px solid ${redHex}55` }}
                    >
                      <img
                        src={item.redLogo}
                        alt=""
                        className="w-full h-full object-contain"
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
