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

export default function NextMatchScene({ state, tournament, now }) {
  const { match, theme, broadcast } = state;
  const { bg, bgMid, primary, accent, blue, red } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match);
  const isAnimated = theme?.animateOverlay !== false;

  const { primary: nextMatch, queue, cfg, mode } = useMemo(
    () => resolveNextMatchData(state, tournament),
    [state, tournament]
  );

  const tournamentName = match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE';
  const subtitle = cfg.subtitle || 'PERTANDINGAN SELANJUTNYA';

  // Optional live countdown sync
  const totalSec = Math.max(
    1,
    Number(broadcast?.openingCountdownDurationSec) ||
      (Number(broadcast?.openingCountdownMinutes) || 5) * 60
  );
  let remainingSec = 0;
  let timerRunning = false;
  if (broadcast?.openingCountdownEndsAt) {
    remainingSec = Math.max(0, Math.ceil((broadcast.openingCountdownEndsAt - now) / 1000));
    timerRunning = remainingSec > 0;
  }
  const clockStr = `${String(Math.floor(remainingSec / 60)).padStart(2, '0')}:${String(
    remainingSec % 60
  ).padStart(2, '0')}`;

  const tickerItems = [
    `UP NEXT: ${nextMatch.blueName} VS ${nextMatch.redName}`,
    `${nextMatch.stage} · BEST OF ${nextMatch.bestOf}`,
    nextMatch.time ? `JADWAL: ${nextMatch.time}` : 'SEGERA DIMULAI',
    tournamentName,
    'ESPORT SMK KARYA GUNA 2 BEKASI'
  ];

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none flex flex-col justify-between animate-scene-enter"
      style={{ backgroundColor: bg }}
    >
      {/* FULL-BLEED DUAL 4K ARENA BACKDROP (ARLOTT LEFT / FREDRINN RIGHT) */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 w-[56%] overflow-hidden"
          style={{
            WebkitMaskImage:
              'linear-gradient(90deg, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.5) 55%, rgba(0,0,0,0) 100%)',
            maskImage:
              'linear-gradient(90deg, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.5) 55%, rgba(0,0,0,0) 100%)'
          }}
        >
          <img
            src="/heroes/splash/120-arlott.jpg"
            alt="Blue Hero"
            className={`w-full h-full object-cover opacity-[0.42] ${
              isAnimated ? 'animate-ken-burns' : ''
            }`}
            style={{ objectPosition: '36% 20%', filter: 'contrast(1.12) saturate(1.06)' }}
          />
          <div
            className="absolute inset-0 mix-blend-color opacity-45"
            style={{ background: `linear-gradient(135deg, ${blue}, ${bg})` }}
          />
        </div>

        <div
          className="absolute inset-y-0 right-0 w-[56%] overflow-hidden"
          style={{
            WebkitMaskImage:
              'linear-gradient(270deg, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.5) 55%, rgba(0,0,0,0) 100%)',
            maskImage:
              'linear-gradient(270deg, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.5) 55%, rgba(0,0,0,0) 100%)'
          }}
        >
          <img
            src="/heroes/splash/117-fredrinn.jpg"
            alt="Red Hero"
            className={`w-full h-full object-cover opacity-[0.42] ${
              isAnimated ? 'animate-ken-burns' : ''
            }`}
            style={{
              objectPosition: '64% 20%',
              animationDelay: '3.2s',
              filter: 'contrast(1.12) saturate(1.06)'
            }}
          />
          <div
            className="absolute inset-0 mix-blend-color opacity-45"
            style={{ background: `linear-gradient(225deg, ${red}, ${bg})` }}
          />
        </div>

        {/* Vignette + Drifting Tactical Grid */}
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 68% 66% at 50% 48%, ${bgMid}99 0%, ${bg}e8 68%, #040706fa 100%)`
          }}
        />
        <div
          className={`absolute inset-0 opacity-[0.055] ${isAnimated ? 'animate-mlbb-grid' : ''}`}
          style={{
            backgroundImage: `linear-gradient(${primary}55 1px, transparent 1px), linear-gradient(90deg, ${accent}55 1px, transparent 1px)`,
            backgroundSize: '68px 68px'
          }}
        />
        {isAnimated && (
          <div
            className="absolute inset-x-0 h-[130px] opacity-20 animate-mlbb-scan"
            style={{
              background: `linear-gradient(180deg, transparent, ${accent}55, transparent)`
            }}
          />
        )}
        {isAnimated &&
          NEXT_EMBERS.map((e, idx) => (
            <span
              key={idx}
              className="absolute animate-mlbb-ember"
              style={{
                left: e.left,
                bottom: e.bottom,
                width: `${e.size}px`,
                height: `${e.size}px`,
                backgroundColor: e.accent ? accent : primary,
                boxShadow: `0 0 14px ${e.accent ? accent : primary}`,
                animationDelay: e.delay,
                animationDuration: e.dur
              }}
            />
          ))}
      </div>

      {/* ==================== TOP BROADCAST COMMAND BAR ==================== */}
      <div className="relative z-20 px-[68px] pt-[38px] flex items-center justify-between gap-6">
        <div className="flex items-center gap-4 bg-black/80 border border-white/15 px-5 py-2.5">
          <img
            src={tournamentLogo}
            alt="Tournament"
            className="h-[52px] max-w-[210px] w-auto object-contain"
          />
          <span className="w-[1px] h-8 bg-white/18" />
          <div>
            <div
              className="font-mono text-[10px] font-black uppercase tracking-[0.28em]"
              style={{ color: primary }}
            >
              {mode === 'auto' ? 'AUTO SCHEDULE SYNC' : 'FEATURED NEXT MATCH'}
            </div>
            <div className="font-mono text-[13px] font-bold uppercase tracking-[0.18em] text-white/90">
              {tournamentName}
            </div>
          </div>
        </div>

        <div
          className="px-7 py-2.5 bg-black/82 border-y-2 flex items-center gap-3.5"
          style={{ borderColor: accent }}
        >
          <ChevronsRight className="w-5 h-5" style={{ color: primary }} />
          <span className="font-mono text-[15px] font-black uppercase tracking-[0.28em] text-white">
            UP NEXT · {subtitle}
          </span>
        </div>

        <div className="flex items-center gap-4 bg-black/80 border border-white/15 px-5 py-2.5">
          <div className="text-right">
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-white/50">
              OFFICIAL BROADCAST
            </div>
            <div className="font-mono text-[12px] font-black uppercase tracking-[0.18em]" style={{ color: accent }}>
              KG2 ESPORTS
            </div>
          </div>
          <span className="w-[1px] h-7 bg-white/18" />
          <img src={esportsLogo} alt="KG2 Esports" className="h-[40px] w-auto object-contain" />
        </div>
      </div>

      {/* ==================== CENTER HEROIC NEXT MATCH SHOWCASE ==================== */}
      <div className="relative z-20 flex-1 px-[68px] flex flex-col justify-center">
        {/* Stage / Time / Live Timer Strip */}
        <div className="flex items-center justify-center gap-4 mb-7">
          <div
            className="inline-flex items-center gap-3 px-6 py-2.5 bg-black/82 border font-mono text-[14px] font-black uppercase tracking-[0.24em]"
            style={{ borderColor: `${primary}66`, color: primary }}
          >
            <Calendar className="w-4 h-4" />
            <span>{nextMatch.stage}</span>
          </div>

          <div
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-black/82 border font-mono text-[14px] font-black uppercase tracking-[0.22em]"
            style={{ borderColor: `${accent}77`, color: accent }}
          >
            <span>BEST OF {nextMatch.bestOf}</span>
          </div>

          {(nextMatch.time || timerRunning) && (
            <div className="inline-flex items-center gap-2.5 px-6 py-2.5 bg-black/82 border border-white/20 font-mono text-[14px] font-black uppercase tracking-[0.22em] text-white">
              <Clock className="w-4 h-4" style={{ color: primary }} />
              <span>{timerRunning ? `MULAI DALAM ${clockStr}` : nextMatch.time}</span>
            </div>
          )}
        </div>

        {/* DUAL TEAM FACE-OFF MONOLITHS */}
        <div className="grid grid-cols-11 items-stretch gap-5">
          {/* BLUE SIDE CARD */}
          <div
            className="col-span-5 relative bg-black/82 border border-white/15 p-9 flex flex-col justify-between overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.88)]"
            style={{ borderTop: `5px solid ${blue}` }}
          >
            {isAnimated && (
              <div
                className="pointer-events-none absolute inset-y-0 w-[160px] animate-card-sheen"
                style={{
                  background: `linear-gradient(90deg, transparent, ${blue}30, transparent)`
                }}
              />
            )}

            <div className="relative z-10 flex items-center justify-between">
              <span
                className="px-3.5 py-1 font-mono text-[11px] font-black uppercase tracking-[0.26em]"
                style={{ backgroundColor: `${blue}24`, color: blue, border: `1px solid ${blue}66` }}
              >
                BLUE SIDE · FIRST PICK
              </span>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-white/40">
                TEAM 01
              </span>
            </div>

            <div className="relative z-10 my-7 flex items-center gap-6">
              <div
                className="w-[144px] h-[144px] shrink-0 bg-white/[0.03] border border-white/12 flex items-center justify-center p-4"
                style={{ boxShadow: `inset 0 0 36px ${blue}1a` }}
              >
                <img
                  src={nextMatch.blueLogo || esportsLogo}
                  alt={nextMatch.blueName}
                  className="w-full h-full object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.9)]"
                />
              </div>
              <div className="min-w-0">
                <div className="font-display text-[68px] font-black uppercase tracking-[0.02em] leading-[0.88] text-white break-words">
                  {nextMatch.blueName}
                </div>
              </div>
            </div>

            {Array.isArray(nextMatch.bluePlayers) && nextMatch.bluePlayers.length > 0 && (
              <div className="relative z-10 pt-4 border-t border-white/10 flex flex-wrap gap-2">
                {nextMatch.bluePlayers.slice(0, 5).map((p, i) => (
                  <span
                    key={i}
                    className="px-3 py-1 bg-white/[0.04] border border-white/10 font-mono text-[11px] font-bold uppercase tracking-wider text-white/80"
                  >
                    {p}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* CENTER VS MONOLITH */}
          <div className="col-span-1 flex flex-col items-center justify-center">
            <div
              className="w-full py-10 bg-black/86 border-y-[3px] border-x border-white/15 flex flex-col items-center justify-center gap-2 shadow-2xl"
              style={{ borderTopColor: primary, borderBottomColor: accent }}
            >
              <span className="font-mono text-[10px] font-black uppercase tracking-[0.28em] text-white/55">
                NEXT
              </span>
              <span
                className="font-display text-[82px] font-black italic leading-[0.82]"
                style={{
                  backgroundImage: `linear-gradient(180deg, #fffaf0 0%, ${accent} 60%, #8e6f32 100%)`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent'
                }}
              >
                VS
              </span>
              <span
                className="px-2.5 py-0.5 font-mono text-[11px] font-black uppercase tracking-[0.2em]"
                style={{ backgroundColor: `${primary}22`, color: primary }}
              >
                BO{nextMatch.bestOf}
              </span>
            </div>
          </div>

          {/* RED SIDE CARD */}
          <div
            className="col-span-5 relative bg-black/82 border border-white/15 p-9 flex flex-col justify-between overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.88)]"
            style={{ borderTop: `5px solid ${red}` }}
          >
            {isAnimated && (
              <div
                className="pointer-events-none absolute inset-y-0 w-[160px] animate-card-sheen"
                style={{
                  animationDelay: '1.6s',
                  background: `linear-gradient(90deg, transparent, ${red}30, transparent)`
                }}
              />
            )}

            <div className="relative z-10 flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-white/40">
                TEAM 02
              </span>
              <span
                className="px-3.5 py-1 font-mono text-[11px] font-black uppercase tracking-[0.26em]"
                style={{ backgroundColor: `${red}24`, color: red, border: `1px solid ${red}66` }}
              >
                RED SIDE · COUNTER PICK
              </span>
            </div>

            <div className="relative z-10 my-7 flex items-center justify-end gap-6 text-right">
              <div className="min-w-0">
                <div className="font-display text-[68px] font-black uppercase tracking-[0.02em] leading-[0.88] text-white break-words">
                  {nextMatch.redName}
                </div>
              </div>
              <div
                className="w-[144px] h-[144px] shrink-0 bg-white/[0.03] border border-white/12 flex items-center justify-center p-4"
                style={{ boxShadow: `inset 0 0 36px ${red}1a` }}
              >
                <img
                  src={nextMatch.redLogo || esportsLogo}
                  alt={nextMatch.redName}
                  className="w-full h-full object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.9)]"
                />
              </div>
            </div>

            {Array.isArray(nextMatch.redPlayers) && nextMatch.redPlayers.length > 0 && (
              <div className="relative z-10 pt-4 border-t border-white/10 flex flex-wrap justify-end gap-2">
                {nextMatch.redPlayers.slice(0, 5).map((p, i) => (
                  <span
                    key={i}
                    className="px-3 py-1 bg-white/[0.04] border border-white/10 font-mono text-[11px] font-bold uppercase tracking-wider text-white/80"
                  >
                    {p}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ==================== LATER QUEUE STRIP (NEXT 3 SCHEDULED MATCHES) ==================== */}
        {queue.length > 0 && (
          <div className="mt-7">
            <div className="flex items-center gap-3 mb-3">
              <span className="w-7 h-[2px]" style={{ backgroundColor: accent }} />
              <span
                className="font-mono text-[11px] font-black uppercase tracking-[0.28em]"
                style={{ color: accent }}
              >
                ANTRIAN JADWAL BERIKUTNYA ({queue.length} MATCH)
              </span>
            </div>
            <div className="grid grid-cols-3 gap-4">
              {queue.map((q) => (
                <div
                  key={q.uid}
                  className="bg-black/78 border border-white/12 px-5 py-3.5 flex items-center justify-between gap-3"
                  style={{ borderLeft: `3px solid ${primary}` }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-white/50 truncate">
                      {q.stage} · BO{q.bestOf}
                      {q.time ? ` · ${q.time}` : ''}
                    </div>
                    <div className="font-display text-[24px] font-black uppercase tracking-[0.03em] text-white truncate mt-0.5">
                      <span style={{ color: blue }}>{q.blueShort}</span>
                      <span className="mx-2 text-[16px]" style={{ color: accent }}>
                        VS
                      </span>
                      <span style={{ color: red }}>{q.redShort}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ==================== CONTINUOUS SCROLLING BROADCAST TICKER ==================== */}
      <div
        className="relative z-30 h-[44px] w-full bg-[#040806] border-t-2 flex items-center overflow-hidden"
        style={{ borderColor: `${accent}88` }}
      >
        <div
          className={`flex items-center gap-10 whitespace-nowrap font-mono text-[13px] font-extrabold uppercase tracking-[0.24em] text-white/85 ${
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
