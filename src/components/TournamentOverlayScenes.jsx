import React, { useMemo } from 'react';
import { Trophy, Crown } from 'lucide-react';
import {
  computeGroupStandings,
  computeBrStandings,
  BR_POINT_PRESETS
} from '../../shared/tournamentEngine.js';
import { resolveThemePalette, resolveBrandLogos } from '../constants/templates.js';

function BroadcastStageBg({ bg, bgMid, primary, accent, heroImg, isAnimated }) {
  return (
    <>
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background: `radial-gradient(ellipse 74% 66% at 50% 24%, ${primary}28 0%, ${bgMid} 48%, #040806 100%)`
        }}
      />
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden opacity-[0.12]">
        <img
          src={heroImg}
          alt=""
          className={`w-full h-full object-cover object-center ${
            isAnimated ? 'animate-ken-burns' : ''
          }`}
          style={{ filter: 'grayscale(0.6) contrast(1.25)' }}
        />
      </div>
      <div
        className={`pointer-events-none absolute inset-0 z-0 opacity-[0.05] ${
          isAnimated ? 'animate-mlbb-grid' : ''
        }`}
        style={{
          backgroundImage: `linear-gradient(${primary}66 1px, transparent 1px), linear-gradient(90deg, ${accent}55 1px, transparent 1px)`,
          backgroundSize: '64px 64px'
        }}
      />
      {isAnimated && (
        <div
          className="pointer-events-none absolute inset-x-0 h-[120px] z-0 opacity-20 animate-mlbb-scan"
          style={{
            background: `linear-gradient(180deg, transparent, ${primary}66, transparent)`
          }}
        />
      )}
    </>
  );
}

/* ============================================================================
   K22: GROUP STAGE & RUNNER-UP QUAL STANDINGS OVERLAY (M6 KIL S1 STYLE)
   ============================================================================ */
export function StandingsOverlayScene({ state, tournament }) {
  const { match, theme } = state;
  const { bg, bgMid, primary, accent } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match, tournament);
  const isAnimated = theme?.animateOverlay !== false;

  const teamMap = useMemo(() => {
    const m = new Map();
    (tournament?.participants || []).forEach((t) => m.set(t.id, t));
    return m;
  }, [tournament?.participants]);

  const isBr = tournament?.format === 'battle-royale';
  const brPreset = tournament?.brPreset === 'pubgm' ? 'pubgm' : 'ff';
  const brCfg = BR_POINT_PRESETS[brPreset] || BR_POINT_PRESETS.ff;
  const brStandings = useMemo(
    () =>
      isBr
        ? computeBrStandings(tournament?.brRounds || [], tournament?.participants || [], brPreset)
        : [],
    [isBr, tournament?.brRounds, tournament?.participants, brPreset]
  );

  const isQual = tournament?.overlayGroupPage === 'qual';
  const list = isQual ? tournament?.qualGroups || [] : tournament?.groups || [];
  const enableQual = tournament?.config?.enableRunnerUpQual;
  const tournamentName = match?.tournamentName || tournament?.name || 'KG2 CLASH INTERNAL LEAGUE';
  const stageTitle = isBr
    ? 'OVERALL STANDINGS · BATTLE ROYALE'
    : isQual
      ? 'RUNNER-UP QUALIFICATION'
      : 'GROUP STAGE STANDINGS';

  const tickerItems = [
    tournamentName,
    stageTitle,
    isBr
      ? `${brCfg.name.toUpperCase()} · PLACEMENT + KILL POINTS`
      : isQual
        ? 'PERINGKAT #1 LOLOS KE PLAYOFF BRACKET'
        : 'PERINGKAT #1 JUARA GRUP (PLAYOFF) · PERINGKAT #2 RUNNER-UP QUAL',
    'ESPORT SMK KARYA GUNA 2 BEKASI',
    'ESPORT.SMKKG2.SCH.ID'
  ];

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none flex flex-col justify-between animate-scene-enter"
      style={{ backgroundColor: '#040806' }}
    >
      <BroadcastStageBg
        bg={bg}
        bgMid={bgMid}
        primary={primary}
        accent={accent}
        heroImg="/heroes/splash/117-fredrinn.jpg"
        isAnimated={isAnimated}
      />

      {/* TOP COMMAND BAR */}
      <div className="relative z-20 px-[64px] pt-[30px] pb-[18px] flex items-center justify-between gap-6 border-b border-white/10 bg-black/55">
        <div className="flex items-center gap-4">
          <img
            src={tournamentLogo}
            alt="Tournament"
            className="h-[58px] max-w-[210px] w-auto object-contain"
          />
          <span className="w-[1.5px] h-10 bg-white/18" />
          <div>
            <div
              className="font-mono text-[11px] font-black uppercase tracking-[0.28em]"
              style={{ color: primary }}
            >
              {tournamentName}
            </div>
            <h1 className="font-display text-[48px] font-black uppercase tracking-[0.05em] text-white leading-none mt-0.5">
              {stageTitle}
            </h1>
          </div>
        </div>

        {/* Clean Color Legend + KG2 Crest */}
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-4 px-5 py-2.5 bg-black/75 border border-white/12 font-mono text-[11px] font-bold uppercase tracking-wider">
            <span className="inline-flex items-center gap-2 text-[#4be392]">
              <span className="w-3 h-3 bg-[#12a859]/40 border border-[#25c471]" />
              {isQual ? '#1 LOLOS PLAYOFF' : '#1 JUARA GRUP'}
            </span>
            {!isQual && enableQual && (
              <span className="inline-flex items-center gap-2 text-[#d4b675]">
                <span className="w-3 h-3 bg-[#c8ab6a]/30 border border-[#d4b675]" />
                #2 RUNNER-UP QUAL
              </span>
            )}
          </div>
          <img src={esportsLogo} alt="KG2 Esports" className="h-[48px] w-auto object-contain" />
        </div>
      </div>

      {/* GROUP STANDINGS CARDS GRID OR BATTLE ROYALE 12-TEAM LEADERBOARD */}
      <div className="relative z-20 flex-1 px-[64px] py-[26px] flex flex-col justify-center min-h-0">
        {isBr ? (
          <div className="grid grid-cols-2 gap-6 w-full">
            {[brStandings.slice(0, 6), brStandings.slice(6, 12)].map((colRows, colIdx) => (
              <div
                key={colIdx}
                className="relative bg-[#0a100d]/92 border border-white/12 flex flex-col overflow-hidden shadow-2xl"
              >
                <div className="px-5 py-3 bg-white/[0.04] border-b border-white/10 grid grid-cols-12 items-center font-mono text-[11px] font-black uppercase tracking-[0.18em] text-white/55">
                  <span className="col-span-1">#</span>
                  <span className="col-span-5">SQUAD / TIM</span>
                  <span className="col-span-2 text-center text-amber-300">{brCfg.winLabel}</span>
                  <span className="col-span-1 text-center">PLC</span>
                  <span className="col-span-1 text-center text-sky-300">KILL</span>
                  <span className="col-span-2 text-right" style={{ color: primary }}>
                    TOTAL
                  </span>
                </div>
                <div className="p-3.5 space-y-2">
                  {colRows.map((r, i) => {
                    const rank = colIdx * 6 + i + 1;
                    const team = teamMap.get(r.teamId);
                    const isTop1 = rank === 1 && r.totalPts > 0;
                    const isTop3 = rank <= 3 && r.totalPts > 0;
                    return (
                      <div
                        key={r.teamId}
                        className="px-4 py-3 grid grid-cols-12 items-center border"
                        style={{
                          backgroundColor: isTop1
                            ? `${primary}22`
                            : isTop3
                              ? `${accent}16`
                              : 'rgba(255,255,255,0.025)',
                          borderColor: isTop1
                            ? `${primary}60`
                            : isTop3
                              ? `${accent}45`
                              : 'rgba(255,255,255,0.06)'
                        }}
                      >
                        <span
                          className="col-span-1 font-display text-[28px] font-black leading-none"
                          style={{ color: isTop1 ? primary : isTop3 ? accent : 'rgba(255,255,255,0.45)' }}
                        >
                          {String(rank).padStart(2, '0')}
                        </span>
                        <div className="col-span-5 flex items-center gap-3 min-w-0 pr-2">
                          {team?.logo && (
                            <img src={team.logo} alt="" className="w-7 h-7 object-contain shrink-0" />
                          )}
                          <span className="font-display text-[26px] font-bold uppercase tracking-[0.03em] text-white leading-none truncate">
                            {team?.name || r.teamId}
                          </span>
                        </div>
                        <span className="col-span-2 text-center font-mono text-[18px] font-black text-amber-300 tabular-nums">
                          {r.booyah}
                        </span>
                        <span className="col-span-1 text-center font-mono text-[16px] font-bold text-white/80 tabular-nums">
                          {r.placementPts}
                        </span>
                        <span className="col-span-1 text-center font-mono text-[16px] font-bold text-sky-300 tabular-nums">
                          {r.killPts}
                        </span>
                        <span
                          className="col-span-2 text-right font-display text-[32px] font-black leading-none tabular-nums"
                          style={{ color: isTop1 ? primary : accent }}
                        >
                          {r.totalPts}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : list.length === 0 ? (
          <div className="text-center font-mono text-lg font-bold tracking-[0.26em] uppercase text-white/40">
            BELUM ADA DATA GRUP · UNDI GRUP DI TAB TURNAMEN
          </div>
        ) : (
          <div
            className={`grid gap-5 w-full ${
              list.length <= 2
                ? 'grid-cols-2 max-w-[1440px] mx-auto'
                : list.length <= 4
                  ? 'grid-cols-2'
                  : 'grid-cols-3'
            }`}
          >
            {list.map((g, gIdx) => {
              const rows = computeGroupStandings(g);
              return (
                <div
                  key={g.id}
                  className="relative bg-[#0a100d]/92 border border-white/12 flex flex-col overflow-hidden shadow-2xl"
                >
                  {isAnimated && (
                    <div
                      className="pointer-events-none absolute inset-y-0 w-[110px] animate-card-sheen opacity-60"
                      style={{
                        animationDelay: `${gIdx * 0.7}s`,
                        background: `linear-gradient(90deg, transparent, ${primary}33, transparent)`
                      }}
                    />
                  )}

                  {/* Group Header */}
                  <div className="px-5 py-3 bg-white/[0.04] border-b border-white/10 flex items-center justify-between">
                    <span className="font-display text-[30px] font-black uppercase tracking-[0.08em] text-white leading-none">
                      {g.name}
                    </span>
                    <span
                      className="font-mono text-[10px] font-black uppercase tracking-[0.2em] px-2.5 py-1 bg-black/60 border border-white/10"
                      style={{ color: accent }}
                    >
                      W-L · K/D · PTS
                    </span>
                  </div>

                  {/* Standings Rows */}
                  <div className="p-3.5 space-y-1.5">
                    {rows.map((r, idx) => {
                      const team = teamMap.get(r.teamId);
                      const isTop1 = idx === 0 && r.points > 0;
                      const isTop2Qual = !isQual && idx === 1 && r.points > 0 && enableQual;

                      return (
                        <div
                          key={r.teamId}
                          className="px-3.5 py-2.5 flex items-center justify-between gap-3 border"
                          style={{
                            backgroundColor: isTop1
                              ? `${primary}20`
                              : isTop2Qual
                                ? `${accent}18`
                                : 'rgba(255,255,255,0.025)',
                            borderColor: isTop1
                              ? `${primary}55`
                              : isTop2Qual
                                ? `${accent}45`
                                : 'rgba(255,255,255,0.05)'
                          }}
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <span
                              className="font-mono text-[15px] font-black w-5 text-center shrink-0"
                              style={{
                                color: isTop1
                                  ? primary
                                  : isTop2Qual
                                    ? accent
                                    : 'rgba(255,255,255,0.45)'
                              }}
                            >
                              {idx + 1}
                            </span>
                            {team?.logo && (
                              <img
                                src={team.logo}
                                alt=""
                                className="w-6 h-6 object-contain shrink-0"
                              />
                            )}
                            <span className="font-display text-[24px] font-bold uppercase tracking-[0.03em] text-white leading-none truncate">
                              {team?.name || r.teamId}
                            </span>
                          </div>

                          <div className="flex items-center gap-4 shrink-0 font-mono tabular-nums">
                            <span className="text-[13px] font-bold text-white/75 w-10 text-center">
                              {r.wins}-{r.losses}
                            </span>
                            <span
                              className={`text-[13px] font-bold w-10 text-center ${
                                r.killDiff > 0
                                  ? 'text-emerald-300'
                                  : r.killDiff < 0
                                    ? 'text-rose-400'
                                    : 'text-white/45'
                              }`}
                            >
                              {r.kills === 0 && r.deaths === 0
                                ? '—'
                                : r.killDiff > 0
                                  ? `+${r.killDiff}`
                                  : r.killDiff}
                            </span>
                            <span
                              className="font-display text-[26px] font-black leading-none w-8 text-right"
                              style={{ color: isTop1 ? primary : accent }}
                            >
                              {r.points}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* BOTTOM SCROLLING TICKER */}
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

/* ============================================================================
   K23: PLAYOFF BRACKET OVERLAY (M6 KIL S1 OBSIDIAN + EMERALD + GOLD STYLE)
   ============================================================================ */
export function BracketOverlayScene({ state, tournament }) {
  const { match, theme } = state;
  const { bg, bgMid, primary, accent, blue, red } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match, tournament);
  const isAnimated = theme?.animateOverlay !== false;

  const teamMap = useMemo(() => {
    const m = new Map();
    (tournament?.participants || []).forEach((t) => m.set(t.id, t));
    return m;
  }, [tournament?.participants]);

  const matches = tournament?.playoffMatches || [];
  const byRound = (roundName) => matches.filter((m) => m.round === roundName);
  const tournamentName = match?.tournamentName || tournament?.name || 'KG2 CLASH INTERNAL LEAGUE';

  const gf = matches.find((m) => m.id === 'gf');
  const champId =
    gf?.completed && gf.blueScore !== gf.redScore
      ? gf.blueScore > gf.redScore
        ? gf.blueId
        : gf.redId
      : null;
  const champ = champId ? teamMap.get(champId) : null;

  const renderMatchBox = (m) => {
    const b = m.blueId ? teamMap.get(m.blueId) : null;
    const r = m.redId ? teamMap.get(m.redId) : null;
    const bWin = m.completed && Number(m.blueScore) > Number(m.redScore);
    const rWin = m.completed && Number(m.redScore) > Number(m.blueScore);
    const isFinal = m.bracket === 'final';
    const bo =
      Number(m.bestOf) ||
      (isFinal
        ? Number(tournament?.config?.grandFinalBestOf) || 5
        : Number(tournament?.config?.playoffBestOf) || 3);

    return (
      <div
        key={m.id}
        className="w-full overflow-hidden shadow-2xl bg-[#0a100d]/95 border"
        style={{
          borderColor: isFinal ? accent : 'rgba(255,255,255,0.14)'
        }}
      >
        <div
          className="px-3 py-1.5 text-[10px] font-mono font-black tracking-[0.14em] uppercase flex items-center justify-between gap-2 border-b"
          style={{
            backgroundColor: isFinal ? `${accent}24` : 'rgba(255,255,255,0.03)',
            borderColor: isFinal ? `${accent}45` : 'rgba(255,255,255,0.08)',
            color: isFinal ? accent : 'rgba(255,255,255,0.7)'
          }}
        >
          <span className="truncate">{m.label}</span>
          <span
            className="px-1.5 py-[1px] text-[9px] font-black shrink-0"
            style={{
              backgroundColor: isFinal ? accent : `${primary}22`,
              color: isFinal ? '#060807' : primary
            }}
          >
            BO {bo}
          </span>
          <span className="shrink-0 text-[9.5px] opacity-75">
            {m.completed ? 'FINAL' : 'NEXT'}
          </span>
        </div>

        {[
          { team: b, score: m.blueScore, win: bWin, color: blue },
          { team: r, score: m.redScore, win: rWin, color: red }
        ].map((side, i) => (
          <div
            key={i}
            className="px-3 py-2 flex items-center justify-between gap-2 border-t border-white/[0.06]"
            style={{
              backgroundColor: side.win ? `${primary}20` : 'transparent'
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-1 h-4 shrink-0"
                style={{
                  backgroundColor: side.win
                    ? primary
                    : side.team
                      ? side.color
                      : 'rgba(255,255,255,0.12)'
                }}
              />
              {side.team?.logo && (
                <img
                  src={side.team.logo}
                  alt=""
                  className="w-5 h-5 object-contain shrink-0"
                />
              )}
              <span
                className={`font-display text-[20px] font-bold uppercase tracking-[0.02em] leading-none truncate ${
                  side.win
                    ? 'text-white'
                    : side.team
                      ? 'text-white/90'
                      : 'text-white/30'
                }`}
              >
                {side.team?.name || 'TBD'}
              </span>
            </div>
            <span
              className="font-display text-[24px] font-black leading-none tabular-nums"
              style={{
                color: side.win
                  ? primary
                  : side.team
                    ? accent
                    : 'rgba(255,255,255,0.28)'
              }}
            >
              {side.score ?? 0}
            </span>
          </div>
        ))}
      </div>
    );
  };

  const upperQF = byRound('UPPER QUARTERFINAL');
  const upperSF = byRound('UPPER SEMIFINAL');
  const upperF = byRound('UPPER FINAL');
  const lowerR1 = byRound('LOWER ROUND 1');
  const lowerQF = byRound('LOWER QUARTERFINAL');
  const lowerSF = byRound('LOWER SEMIFINAL');
  const lowerF = byRound('LOWER FINAL');
  const grandF = byRound('GRAND FINAL');

  const tickerItems = [
    tournamentName,
    'PLAYOFF BRACKET · DOUBLE ELIMINATION',
    champ ? `CHAMPION: ${champ.name}` : 'ROAD TO GRAND FINAL',
    'ESPORT SMK KARYA GUNA 2 BEKASI'
  ];

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none flex flex-col justify-between animate-scene-enter"
      style={{ backgroundColor: '#040806' }}
    >
      <BroadcastStageBg
        bg={bg}
        bgMid={bgMid}
        primary={primary}
        accent={accent}
        heroImg="/heroes/splash/120-arlott.jpg"
        isAnimated={isAnimated}
      />

      {/* TOP COMMAND BAR */}
      <div className="relative z-20 px-[64px] pt-[28px] pb-[16px] flex items-center justify-between gap-6 border-b border-white/10 bg-black/55">
        <div className="flex items-center gap-4">
          <img
            src={tournamentLogo}
            alt="Tournament"
            className="h-[56px] max-w-[200px] w-auto object-contain"
          />
          <span className="w-[1.5px] h-9 bg-white/18" />
          <div>
            <div
              className="font-mono text-[11px] font-black uppercase tracking-[0.28em]"
              style={{ color: primary }}
            >
              {tournamentName}
            </div>
            <h1 className="font-display text-[46px] font-black uppercase tracking-[0.06em] text-white leading-none mt-0.5">
              PLAYOFF BRACKET
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* 2-Pot Seeding Legend Pill */}
          <div className="px-4 py-2 bg-black/75 border border-white/12 flex items-center gap-3">
            <span
              className="px-2 py-0.5 font-mono text-[10px] font-black uppercase"
              style={{ backgroundColor: primary, color: '#060a08' }}
            >
              POT 1
            </span>
            <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.12em] text-white/80">
              TOP 4 JUARA GRUP
            </span>
            <span className="text-white/25 font-mono text-[10px]">VS</span>
            <span
              className="px-2 py-0.5 font-mono text-[10px] font-black uppercase"
              style={{ backgroundColor: accent, color: '#060a08' }}
            >
              POT 2
            </span>
            <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.12em] text-white/80">
              2 JUARA GRUP + 2 QUAL
            </span>
          </div>

          {champ && (
            <div
              className="px-5 py-2 bg-black/80 border flex items-center gap-3"
              style={{ borderColor: accent }}
            >
              <Crown className="w-5 h-5" style={{ color: accent }} />
              <span className="font-mono text-[11px] font-black uppercase tracking-[0.2em]" style={{ color: accent }}>
                CHAMPION: {champ.name}
              </span>
            </div>
          )}
          <img src={esportsLogo} alt="KG2 Esports" className="h-[46px] w-auto object-contain" />
        </div>
      </div>

      {/* BRACKET BODY */}
      <div className="relative z-20 flex-1 px-[56px] py-[22px] flex flex-col justify-center gap-5 min-h-0">
        {matches.length === 0 ? (
          <div className="text-center font-mono text-lg font-bold tracking-[0.26em] uppercase text-white/40">
            PLAYOFF BRACKET BELUM DIGENERATE · UNDI DI TAB TURNAMEN
          </div>
        ) : (
          <>
            {/* UPPER BRACKET + GRAND FINAL */}
            <div>
              <div className="flex items-center gap-3 mb-2.5">
                <span className="w-7 h-[2px]" style={{ backgroundColor: primary }} />
                <span
                  className="font-mono text-[11px] font-black uppercase tracking-[0.28em]"
                  style={{ color: primary }}
                >
                  UPPER BRACKET &amp; GRAND FINAL
                </span>
              </div>
              <div className="grid grid-cols-4 gap-5 items-center">
                <div className="space-y-3">{upperQF.map(renderMatchBox)}</div>
                <div className="space-y-12">{upperSF.map(renderMatchBox)}</div>
                <div>{upperF.map(renderMatchBox)}</div>
                <div className="space-y-3">
                  {grandF.map(renderMatchBox)}
                  {champ && (
                    <div
                      className="p-4 bg-black/85 border text-center flex flex-col items-center gap-1"
                      style={{ borderColor: accent }}
                    >
                      <Trophy className="w-6 h-6" style={{ color: accent }} />
                      <div className="font-mono text-[10px] font-black uppercase tracking-[0.24em]" style={{ color: accent }}>
                        CHAMPION
                      </div>
                      <div className="font-display text-[32px] font-black uppercase text-white leading-none">
                        {champ.name}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* LOWER BRACKET */}
            {(lowerR1.length > 0 || lowerQF.length > 0 || lowerSF.length > 0 || lowerF.length > 0) && (
              <div className="pt-4 border-t border-white/10">
                <div className="flex items-center gap-3 mb-2.5">
                  <span className="w-7 h-[2px]" style={{ backgroundColor: accent }} />
                  <span
                    className="font-mono text-[11px] font-black uppercase tracking-[0.28em]"
                    style={{ color: accent }}
                  >
                    LOWER BRACKET
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-5 items-center">
                  <div className="space-y-3">{lowerR1.map(renderMatchBox)}</div>
                  <div className="space-y-3">{lowerQF.map(renderMatchBox)}</div>
                  <div>{lowerSF.map(renderMatchBox)}</div>
                  <div>{lowerF.map(renderMatchBox)}</div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* BOTTOM SCROLLING TICKER */}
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
