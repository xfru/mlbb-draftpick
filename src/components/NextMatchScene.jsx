import React, { useMemo } from 'react';
import { Clock, Calendar, ChevronsRight } from 'lucide-react';
import { resolveThemePalette, resolveBrandLogos } from '../constants/templates.js';

const NEXT_EMBERS = [
  { left: '6%', bottom: '8%', size: 8, delay: '0s', dur: '5.1s', accent: false },
  { left: '18%', bottom: '14%', size: 6, delay: '1.2s', dur: '5.8s', accent: true },
  { left: '34%', bottom: '6%', size: 9, delay: '2.1s', dur: '4.9s', accent: false },
  { left: '52%', bottom: '11%', size: 7, delay: '0.7s', dur: '5.4s', accent: true },
  { left: '70%', bottom: '7%', size: 9, delay: '1.8s', dur: '5.0s', accent: false },
  { left: '88%', bottom: '15%', size: 7, delay: '2.8s', dur: '5.6s', accent: true }
];

/**
 * Collect all playable upcoming (uncompleted) matches from the active tournament.
 * Order: Playoff Bracket -> Runner-Up Qual -> Group Stage.
 */
export function collectUpcomingTournamentMatches(tournament, activeRef = null) {
  if (!tournament) return [];
  const teamMap = new Map();
  (tournament.participants || []).forEach((t) => teamMap.set(t.id, t));

  const list = [];

  (tournament.playoffMatches || []).forEach((m, idx) => {
    if (!m.completed && m.blueId && m.redId) {
      const b = teamMap.get(m.blueId);
      const r = teamMap.get(m.redId);
      const bo =
        Number(m.bestOf) ||
        (m.bracket === 'final'
          ? Number(tournament.config?.grandFinalBestOf) || 5
          : Number(tournament.config?.playoffBestOf) || 3);
      const isCurrent =
        activeRef?.source === 'playoff' && activeRef?.matchId === m.id;
      list.push({
        uid: `playoff:${m.id}`,
        source: 'playoff',
        groupId: null,
        matchId: m.id,
        stage: m.label || `${m.round || 'PLAYOFF'} #${idx + 1}`,
        round: m.round || 'PLAYOFF',
        bestOf: bo,
        time: m.scheduleTime || '',
        isCurrent,
        blueId: m.blueId,
        redId: m.redId,
        blueName: b?.name || 'TBD',
        blueShort: b?.shortName || b?.name || 'TBD',
        blueLogo: b?.logo || '',
        bluePlayers: b?.players || [],
        redName: r?.name || 'TBD',
        redShort: r?.shortName || r?.name || 'TBD',
        redLogo: r?.logo || '',
        redPlayers: r?.players || []
      });
    }
  });

  (tournament.qualGroups || []).forEach((g) => {
    (g.matches || []).forEach((m, idx) => {
      if (!m.completed && m.blueId && m.redId) {
        const b = teamMap.get(m.blueId);
        const r = teamMap.get(m.redId);
        const isCurrent =
          activeRef?.source === 'qual' &&
          activeRef?.groupId === g.id &&
          activeRef?.matchId === m.id;
        list.push({
          uid: `qual:${g.id}:${m.id}`,
          source: 'qual',
          groupId: g.id,
          matchId: m.id,
          stage: `${g.name} · MATCH ${idx + 1}`,
          round: g.name,
          bestOf: Number(tournament.config?.qualBestOf) || 1,
          time: m.scheduleTime || '',
          isCurrent,
          blueId: m.blueId,
          redId: m.redId,
          blueName: b?.name || 'TBD',
          blueShort: b?.shortName || b?.name || 'TBD',
          blueLogo: b?.logo || '',
          bluePlayers: b?.players || [],
          redName: r?.name || 'TBD',
          redShort: r?.shortName || r?.name || 'TBD',
          redLogo: r?.logo || '',
          redPlayers: r?.players || []
        });
      }
    });
  });

  (tournament.groups || []).forEach((g) => {
    (g.matches || []).forEach((m, idx) => {
      if (!m.completed && m.blueId && m.redId) {
        const b = teamMap.get(m.blueId);
        const r = teamMap.get(m.redId);
        const isCurrent =
          activeRef?.source === 'group' &&
          activeRef?.groupId === g.id &&
          activeRef?.matchId === m.id;
        list.push({
          uid: `group:${g.id}:${m.id}`,
          source: 'group',
          groupId: g.id,
          matchId: m.id,
          stage: `${g.name} · MATCH ${idx + 1}`,
          round: g.name,
          bestOf: Number(tournament.config?.groupBestOf) || 1,
          time: m.scheduleTime || '',
          isCurrent,
          blueId: m.blueId,
          redId: m.redId,
          blueName: b?.name || 'TBD',
          blueShort: b?.shortName || b?.name || 'TBD',
          blueLogo: b?.logo || '',
          bluePlayers: b?.players || [],
          redName: r?.name || 'TBD',
          redShort: r?.shortName || r?.name || 'TBD',
          redLogo: r?.logo || '',
          redPlayers: r?.players || []
        });
      }
    });
  });

  return list;
}

/**
 * Resolve the primary "Next Match" and trailing queue according to broadcast.nextMatch settings.
 */
export function resolveNextMatchData(state, tournament) {
  const cfg = state?.broadcast?.nextMatch || {};
  const mode = cfg.mode || 'auto'; // 'auto' | 'pick' | 'manual'
  const activeRef = state?.match?.activeMatchRef || null;
  const upcoming = collectUpcomingTournamentMatches(tournament, activeRef);

  // Exclude currently streaming match when auto-selecting next match (fallback to first if only 1 left)
  const nonCurrent = upcoming.filter((u) => !u.isCurrent);
  const autoPrimary = nonCurrent[0] || upcoming[0] || null;

  let primary = null;
  if (mode === 'manual') {
    primary = {
      uid: 'manual',
      stage: cfg.stageLabel || state?.match?.matchLabel || 'NEXT MATCH',
      bestOf: Number(cfg.bestOf) || Number(state?.match?.bestOf) || 3,
      time: cfg.matchTime || '',
      blueName: cfg.blueName || state?.teams?.blue?.name || 'BLUE TEAM',
      blueLogo: cfg.blueLogo || state?.teams?.blue?.logo || '',
      bluePlayers: [],
      redName: cfg.redName || state?.teams?.red?.name || 'RED TEAM',
      redLogo: cfg.redLogo || state?.teams?.red?.logo || '',
      redPlayers: []
    };
  } else if (mode === 'pick' && cfg.selectedUid) {
    const found = upcoming.find((u) => u.uid === cfg.selectedUid);
    primary = found
      ? {
          ...found,
          time: cfg.matchTime || found.time || '',
          stage: cfg.stageLabel || found.stage,
          bestOf: Number(cfg.bestOf) || found.bestOf
        }
      : autoPrimary;
  } else {
    primary = autoPrimary
      ? {
          ...autoPrimary,
          time: cfg.matchTime || autoPrimary.time || ''
        }
      : null;
  }

  if (!primary) {
    primary = {
      uid: 'fallback',
      stage: cfg.stageLabel || state?.match?.matchLabel || 'PERTANDINGAN SELANJUTNYA',
      bestOf: Number(cfg.bestOf) || Number(state?.match?.bestOf) || 3,
      time: cfg.matchTime || '',
      blueName: state?.teams?.blue?.name || 'TBA',
      blueLogo: state?.teams?.blue?.logo || '',
      bluePlayers: state?.teams?.blue?.players || [],
      redName: state?.teams?.red?.name || 'TBA',
      redLogo: state?.teams?.red?.logo || '',
      redPlayers: state?.teams?.red?.players || []
    };
  }

  const queue = upcoming.filter((u) => u.uid !== primary.uid && !u.isCurrent).slice(0, 3);
  return { primary, queue, upcoming, mode, cfg };
}

const QUEUE_BACKDROPS = [
  { img: '/heroes/splash/122-nolan.jpg', tintA: '#0a1813', tintB: '#0c2319' },
  { img: '/heroes/splash/109-aamon.jpg', tintA: '#121510', tintB: '#1d1b11' },
  { img: '/heroes/splash/126-suyou.jpg', tintA: '#0b1815', tintB: '#0d261d' }
];

export default function NextMatchScene({ state, tournament, now }) {
  const { match, theme, broadcast } = state;
  const {
    bg: bgHex,
    bgMid: bgMidHex,
    primary: primaryHex,
    accent: goldHex,
    blue: blueHex,
    red: redHex
  } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match);
  const isAnimated = theme?.animateOverlay !== false;

  const { primary: nextMatch, queue, cfg, mode } = useMemo(
    () => resolveNextMatchData(state, tournament),
    [state, tournament]
  );

  const tournamentName = match?.tournamentName || 'KG2 CLASH LEAGUE';
  const subtitle = cfg.subtitle || 'PERTANDINGAN SELANJUTNYA · MOBILE LEGENDS: BANG BANG';

  // Optional live countdown sync
  let remainingSec = 0;
  let timerRunning = false;
  if (broadcast?.openingCountdownEndsAt) {
    remainingSec = Math.max(0, Math.ceil((broadcast.openingCountdownEndsAt - now) / 1000));
    timerRunning = remainingSec > 0;
  }
  const clockStr = `${String(Math.floor(remainingSec / 60)).padStart(2, '0')}:${String(
    remainingSec % 60
  ).padStart(2, '0')}`;

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none flex animate-scene-enter"
      style={{ backgroundColor: bgHex }}
    >
      {/* Subtle Atmospheric Stage Gradient & Diagonal Texture (Exact MatchSchedule DNA) */}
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

      {/* Seamless Full-Height Arlott Hero Backdrop on Left (Animated Ken Burns Motion) */}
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
          src="/heroes/splash/120-arlott.jpg"
          alt="MLBB Arlott"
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
          {NEXT_EMBERS.map((e, i) => (
            <span
              key={i}
              className="pointer-events-none absolute w-[7px] h-[7px] animate-mlbb-ember"
              style={{
                left: e.left,
                bottom: e.bottom,
                backgroundColor: e.accent ? goldHex : primaryHex,
                boxShadow: `0 0 12px ${e.accent ? goldHex : primaryHex}`,
                animationDelay: e.delay,
                animationDuration: e.dur
              }}
            />
          ))}
        </>
      )}

      {/* Outer Broadcast Safe-Area Frame with Tactical Corner Reticles (Exact MatchSchedule Frame) */}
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
        {/* ================= LEFT COLUMN (5 COLS): EDITORIAL NEXT MATCH HEADER ================= */}
        <div className="col-span-5 flex flex-col justify-between py-4 animate-vs-left">
          {/* Top Brand & Tournament Lockup */}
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
                  {mode === 'auto' ? 'AUTO SCHEDULE SYNC' : 'OFFICIAL BROADCAST'}
                </div>
                <div className="font-display text-[32px] font-black uppercase tracking-[0.06em] text-white leading-tight">
                  {tournamentName}
                </div>
              </div>
            </div>

            {/* Stage + BO + Time Badge Row */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <span
                className="inline-flex items-center gap-2 px-5 py-1.5 font-display text-[24px] font-black uppercase tracking-[0.12em] text-[#070a09]"
                style={{ backgroundColor: primaryHex }}
              >
                <ChevronsRight className="w-5 h-5" />
                UP NEXT
              </span>
              <span
                className="px-5 py-1.5 font-mono text-[15px] font-extrabold uppercase tracking-[0.18em] bg-white/[0.06] text-white"
                style={{ border: `1px solid ${goldHex}55` }}
              >
                BEST OF {nextMatch.bestOf}
              </span>
              {(timerRunning || nextMatch.time) && (
                <span className="inline-flex items-center gap-2 px-4 py-1.5 font-mono text-[14px] font-extrabold uppercase tracking-[0.16em] bg-black/50 border border-white/15 text-white">
                  <Clock className="w-4 h-4" style={{ color: goldHex }} />
                  {timerRunning ? clockStr : nextMatch.time}
                </span>
              )}
            </div>
          </div>

          {/* Center Clean Tactical Headline (Exact MatchSchedule Scale) */}
          <div className="my-auto py-6 space-y-5">
            <div className="space-y-1">
              <div className="font-display text-[136px] font-black uppercase tracking-[0.01em] text-white leading-[0.84]">
                NEXT
              </div>
              <div
                className="font-display text-[116px] font-black uppercase tracking-[0.02em] leading-[0.88]"
                style={{ color: goldHex }}
              >
                MATCH
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="h-[4px] w-[110px]" style={{ backgroundColor: primaryHex }} />
              <span className="h-[4px] w-[36px]" style={{ backgroundColor: goldHex }} />
            </div>

            <p className="font-mono text-[15px] tracking-[0.14em] uppercase text-white/55 max-w-[460px] leading-relaxed">
              {subtitle}
            </p>
          </div>

          {/* Bottom Meta Footer */}
          <div className="flex items-center justify-between pt-5 border-t border-white/[0.1]">
            <div className="flex items-center gap-3">
              <img src={esportsLogo} alt="KG2 Esports" className="h-9 w-auto object-contain" />
              <div className="font-mono text-[12px] font-bold uppercase tracking-[0.16em] text-white/75">
                KG2 ESPORTS STUDIO
              </div>
            </div>

            <div className="font-mono text-[13px] font-bold uppercase tracking-[0.16em] text-white/55">
              {new Date().getFullYear()} · LIVE OBS
            </div>
          </div>
        </div>

        {/* ================= RIGHT COLUMN (7 COLS): FEATURED NEXT MATCH + UPCOMING QUEUE ================= */}
        <div className="col-span-7 flex flex-col justify-center gap-[20px]">
          {/* FEATURED PRIMARY NEXT MATCH CARD (HEROIC SCHEDULE CARD) */}
          <div
            className={`relative overflow-hidden px-9 py-8 animate-vs-right shadow-2xl ${
              isAnimated ? 'animate-mlbb-glow' : ''
            }`}
            style={{
              background:
                'linear-gradient(100deg, rgba(13, 19, 16, 0.96) 0%, #0a1f16ee 58%, #102a1fdd 100%)',
              border: `2px solid ${primaryHex}`
            }}
          >
            {isAnimated && (
              <div
                className="pointer-events-none absolute inset-y-0 w-[160px] z-20 animate-card-sheen"
                style={{
                  background: `linear-gradient(90deg, transparent, ${primaryHex}44, transparent)`
                }}
              />
            )}

            {/* Subtle Animated 4K Hero Art on Far Right */}
            <img
              src="/heroes/splash/117-fredrinn.jpg"
              alt=""
              className={`pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 w-[440px] h-auto object-cover opacity-[0.22] ${
                isAnimated ? 'animate-hero-float' : ''
              }`}
              style={{ filter: 'contrast(1.1) saturate(1.05)' }}
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, rgba(8,12,10,0.9) 0%, rgba(8,12,10,0.52) 65%, rgba(8,12,10,0.22) 100%)'
              }}
            />

            {/* Top Micro Row: Match Tag + Status */}
            <div className="relative z-10 flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <span
                  className="font-mono text-[14px] font-black uppercase tracking-[0.18em]"
                  style={{ color: primaryHex }}
                >
                  01
                </span>
                <Calendar className="w-4 h-4 text-white/55" />
                <span className="font-mono text-[14px] font-bold uppercase tracking-[0.18em] text-white/80">
                  {nextMatch.stage} · BO{nextMatch.bestOf}
                </span>
              </div>

              <span
                className="inline-flex items-center gap-2 px-4 py-1 font-mono text-[12px] font-black uppercase tracking-[0.16em] text-[#070a09]"
                style={{ backgroundColor: primaryHex }}
              >
                <span className="w-2 h-2 bg-[#070a09] animate-pulse" />
                {timerRunning
                  ? `MULAI ${clockStr}`
                  : nextMatch.time
                    ? `UP NEXT · ${nextMatch.time}`
                    : 'UP NEXT'}
              </span>
            </div>

            {/* Main Face-Off Row: Blue Team | VS Box | Red Team */}
            <div className="relative z-10 flex items-center justify-between gap-6 py-3">
              {/* Blue Team */}
              <div className="flex items-center gap-5 min-w-0 flex-1">
                <div
                  className="w-[86px] h-[86px] bg-black/55 p-2.5 flex items-center justify-center shrink-0"
                  style={{ border: `1px solid ${blueHex}66` }}
                >
                  <img
                    src={nextMatch.blueLogo || esportsLogo}
                    alt={nextMatch.blueName}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <div
                    className="font-mono text-[11px] font-extrabold uppercase tracking-[0.22em]"
                    style={{ color: blueHex }}
                  >
                    BLUE SIDE
                  </div>
                  <div className="font-display text-[50px] font-black uppercase tracking-[0.03em] text-white leading-[0.94] truncate mt-1">
                    {nextMatch.blueName}
                  </div>
                </div>
              </div>

              {/* Center VS Box */}
              <div
                className="px-6 py-3.5 flex flex-col items-center justify-center shrink-0 min-w-[126px]"
                style={{
                  backgroundColor: `${primaryHex}1c`,
                  border: `1.5px solid ${primaryHex}`
                }}
              >
                <span
                  className="font-display text-[44px] font-black uppercase tracking-[0.08em] leading-none"
                  style={{ color: goldHex }}
                >
                  VS
                </span>
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-white/75 mt-1">
                  BO{nextMatch.bestOf}
                </span>
              </div>

              {/* Red Team */}
              <div className="flex items-center justify-end gap-5 min-w-0 flex-1 text-right">
                <div className="min-w-0">
                  <div
                    className="font-mono text-[11px] font-extrabold uppercase tracking-[0.22em]"
                    style={{ color: redHex }}
                  >
                    RED SIDE
                  </div>
                  <div className="font-display text-[50px] font-black uppercase tracking-[0.03em] text-white leading-[0.94] truncate mt-1">
                    {nextMatch.redName}
                  </div>
                </div>
                <div
                  className="w-[86px] h-[86px] bg-black/55 p-2.5 flex items-center justify-center shrink-0"
                  style={{ border: `1px solid ${redHex}66` }}
                >
                  <img
                    src={nextMatch.redLogo || esportsLogo}
                    alt={nextMatch.redName}
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>
            </div>

            {/* Optional Roster Preview Strip */}
            {(nextMatch.bluePlayers?.length > 0 || nextMatch.redPlayers?.length > 0) && (
              <div className="relative z-10 mt-6 pt-4 border-t border-white/10 flex items-center justify-between gap-6">
                <div className="flex flex-wrap gap-1.5 flex-1">
                  {(nextMatch.bluePlayers || []).slice(0, 5).map((p, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-0.5 bg-black/50 border border-white/10 font-mono text-[10.5px] font-bold uppercase tracking-wider text-white/75"
                    >
                      {p}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap justify-end gap-1.5 flex-1">
                  {(nextMatch.redPlayers || []).slice(0, 5).map((p, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-0.5 bg-black/50 border border-white/10 font-mono text-[10.5px] font-bold uppercase tracking-wider text-white/75"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* UPCOMING QUEUE CARDS (EXACT MATCHSCHEDULE STRIP STYLE) */}
          {queue.length > 0 && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between font-mono text-[11px] font-extrabold uppercase tracking-[0.22em] text-white/50">
                <span>ANTRIAN JADWAL BERIKUTNYA</span>
                <span style={{ color: goldHex }}>{queue.length} MATCH TERJADWAL</span>
              </div>

              {queue.map((q, idx) => {
                const bgMeta = QUEUE_BACKDROPS[idx % QUEUE_BACKDROPS.length];
                return (
                  <div
                    key={q.uid}
                    className="relative overflow-hidden flex flex-col justify-center px-8 py-4 animate-vs-right shadow-xl"
                    style={{
                      animationDelay: `${(idx + 1) * 75}ms`,
                      background: `linear-gradient(100deg, rgba(13, 19, 16, 0.96) 0%, ${bgMeta.tintA}ee 58%, ${bgMeta.tintB}dd 100%)`,
                      border: '1px solid rgba(255, 255, 255, 0.12)'
                    }}
                  >
                    {isAnimated && (
                      <div
                        className="pointer-events-none absolute inset-y-0 w-[120px] z-20 animate-card-sheen"
                        style={{
                          animationDelay: `${(idx + 1) * 1.1}s`,
                          background: `linear-gradient(90deg, transparent, ${goldHex}38, transparent)`
                        }}
                      />
                    )}

                    <img
                      src={bgMeta.img}
                      alt=""
                      className={`pointer-events-none absolute right-0 top-1/2 -translate-y-1/3 w-[320px] h-auto object-cover opacity-[0.2] ${
                        isAnimated ? 'animate-hero-float' : ''
                      }`}
                      style={{ animationDelay: `${idx * 0.6}s` }}
                    />
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(90deg, rgba(8,12,10,0.88) 0%, rgba(8,12,10,0.48) 65%, rgba(8,12,10,0.2) 100%)'
                      }}
                    />

                    {/* Top Micro Row */}
                    <div className="relative z-10 flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="font-mono text-[12px] font-extrabold uppercase tracking-[0.16em]"
                          style={{ color: goldHex }}
                        >
                          0{idx + 2}
                        </span>
                        <span className="font-mono text-[12px] font-bold uppercase tracking-[0.16em] text-white/60">
                          {q.stage} · BO{q.bestOf}
                          {q.time ? ` · ${q.time}` : ''}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-white/40">
                        UPCOMING
                      </span>
                    </div>

                    {/* Team Blue | VS | Team Red */}
                    <div className="relative z-10 flex items-center justify-between gap-6">
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <div
                          className="w-[46px] h-[46px] bg-black/50 p-1.5 flex items-center justify-center shrink-0"
                          style={{ border: `1px solid ${blueHex}55` }}
                        >
                          <img
                            src={q.blueLogo || esportsLogo}
                            alt=""
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <span className="font-display text-[32px] font-black uppercase tracking-[0.04em] text-white leading-none truncate">
                          {q.blueName}
                        </span>
                      </div>

                      <div
                        className="px-5 py-1.5 flex items-center justify-center shrink-0 min-w-[104px]"
                        style={{
                          backgroundColor: 'rgba(0,0,0,0.55)',
                          border: `1.5px solid ${goldHex}66`
                        }}
                      >
                        <span
                          className="font-display text-[26px] font-black uppercase tracking-[0.1em] leading-none"
                          style={{ color: goldHex }}
                        >
                          VS
                        </span>
                      </div>

                      <div className="flex items-center justify-end gap-3.5 min-w-0 flex-1 text-right">
                        <span className="font-display text-[32px] font-black uppercase tracking-[0.04em] text-white leading-none truncate">
                          {q.redName}
                        </span>
                        <div
                          className="w-[46px] h-[46px] bg-black/50 p-1.5 flex items-center justify-center shrink-0"
                          style={{ border: `1px solid ${redHex}55` }}
                        >
                          <img
                            src={q.redLogo || esportsLogo}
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
          )}
        </div>
      </div>
    </div>
  );
}
