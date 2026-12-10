import React, { useMemo } from 'react';
import { Trophy } from 'lucide-react';
import { computeGroupStandings } from '../../shared/tournamentEngine.js';
import { MlbbStageBackdrop } from './MlbbOrnaments.jsx';

export function StandingsOverlayScene({ state, tournament }) {
  const { match, theme } = state;
  const goldHex = theme.accentColor || '#d6bd7c';
  const mainLogoUrl = match.tournamentLogo || '/brand/kg2-main-logo.png';
  const organizerLogoUrl = match.organizerLogo || '/brand/kg2-emblem.png';
  const accentWheelUrl = match.accentGraphic || '/brand/kg2-accent-wheel.png';
  const isAnimated = theme.animateOverlay !== false;

  const teamMap = useMemo(() => {
    const m = new Map();
    (tournament?.participants || []).forEach((t) => m.set(t.id, t));
    return m;
  }, [tournament?.participants]);

  const isQual = tournament?.overlayGroupPage === 'qual';
  const list = isQual ? tournament?.qualGroups || [] : tournament?.groups || [];
  const enableQual = tournament?.config?.enableRunnerUpQual;

  return (
    <div className="absolute inset-0 flex flex-col px-[82px] py-[62px] overflow-hidden">
      <MlbbStageBackdrop theme={theme} showFrame={true} showClashBeams={false} />
      {accentWheelUrl && (
        <img
          src={accentWheelUrl}
          alt=""
          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[780px] h-[780px] object-contain opacity-[0.08] pointer-events-none ${
            isAnimated ? 'animate-wheel-slow' : ''
          }`}
        />
      )}

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between mb-6">
        {mainLogoUrl ? (
          <img src={mainLogoUrl} alt="KG2" className="h-[64px] object-contain" />
        ) : (
          <div className="w-[140px]" />
        )}
        <div className="text-center">
          <div
            className="inline-block px-6 py-1 text-[13px] font-extrabold tracking-[0.24em] uppercase rounded-[2px]"
            style={{ backgroundColor: goldHex, color: '#0b0804' }}
          >
            {match.tournamentName || 'KG2 CLASH INTERNAL LEAGUE'}
          </div>
          <h1 className="font-display text-[54px] font-bold tracking-[0.14em] uppercase text-[#f8f4eb] leading-none mt-1.5">
            {isQual ? 'RUNNER-UP QUALIFICATION' : 'GROUP STAGE STANDINGS'}
          </h1>
        </div>
        <div className="w-[140px] flex justify-end">
          {organizerLogoUrl && (
            <img src={organizerLogoUrl} alt="KG2" className="h-[64px] object-contain" />
          )}
        </div>
      </div>

      {/* Group Cards Grid */}
      {list.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-xl font-bold tracking-[0.2em] uppercase text-white/40">
          BELUM ADA DATA GRUP (UNDI GRUP DI TAB TURNAMEN)
        </div>
      ) : (
        <div
          className={`relative z-10 flex-1 grid gap-5 ${
            list.length <= 2
              ? 'grid-cols-2 max-w-[1400px] w-full mx-auto items-center'
              : list.length <= 4
                ? 'grid-cols-2'
                : 'grid-cols-3'
          }`}
        >
          {list.map((g) => {
            const rows = computeGroupStandings(g);
            return (
              <div
                key={g.id}
                className="rounded-[2px] flex flex-col overflow-hidden shadow-2xl"
                style={{
                  backgroundColor: 'rgba(15, 11, 6, 0.92)',
                  border: `1.5px solid ${goldHex}88`
                }}
              >
                <div
                  className="px-5 py-2.5 flex items-center justify-between"
                  style={{ backgroundColor: goldHex, color: '#0b0804' }}
                >
                  <span className="font-display text-[24px] font-bold tracking-[0.14em] uppercase leading-none">
                    {g.name}
                  </span>
                  <span className="text-[11px] font-extrabold tracking-[0.18em] uppercase opacity-80">
                    {isQual ? 'TOP 1 → PLAYOFF' : 'W-L • PTS'}
                  </span>
                </div>

                <div className="flex-1 p-3 space-y-1.5">
                  {rows.map((r, idx) => {
                    const team = teamMap.get(r.teamId);
                    const isTop1 = idx === 0;
                    const isTop2Qual = !isQual && idx === 1 && enableQual;
                    return (
                      <div
                        key={r.teamId}
                        className="px-3.5 py-2 rounded-[2px] flex items-center justify-between text-[17px]"
                        style={{
                          backgroundColor: isTop1
                            ? `${goldHex}28`
                            : isTop2Qual
                              ? 'rgba(56,189,248,0.12)'
                              : 'rgba(255,255,255,0.03)',
                          borderLeft: isTop1
                            ? `4px solid ${goldHex}`
                            : isTop2Qual
                              ? '4px solid #38bdf8'
                              : '4px solid transparent'
                        }}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="font-display font-bold w-6 text-center shrink-0"
                            style={{ color: isTop1 ? goldHex : 'rgba(255,255,255,0.45)' }}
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
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[#f8f4eb] uppercase tracking-wide truncate">
                                {team?.name || r.teamId}
                              </span>
                              {isTop1 && r.points > 0 && (
                                <span
                                  className="px-1.5 py-0.5 text-[9px] font-mono font-black uppercase tracking-wider shrink-0"
                                  style={{ backgroundColor: goldHex, color: '#0b0804' }}
                                >
                                  JUARA
                                </span>
                              )}
                              {isTop2Qual && r.points > 0 && (
                                <span className="px-1.5 py-0.5 text-[9px] font-mono font-black uppercase tracking-wider bg-sky-400/20 border border-sky-400/50 text-sky-300 shrink-0">
                                  RUNNER-UP
                                </span>
                              )}
                            </div>
                            {r.tieReason && (
                              <div className="font-mono text-[10px] text-amber-300/90 leading-tight truncate">
                                Tie-Breaker: {r.tieReason}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0 font-display font-bold tabular-nums">
                          {r.winDurationSec > 0 && (
                            <span className="font-mono text-[11px] text-white/55">
                              {r.winDurationStr}
                            </span>
                          )}
                          <span className="text-white/65 text-[16px]">
                            {r.wins}-{r.losses}
                          </span>
                          <span
                            className="w-8 text-right text-[20px]"
                            style={{ color: goldHex }}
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
  );
}

export function BracketOverlayScene({ state, tournament }) {
  const { match, theme } = state;
  const goldHex = theme.accentColor || '#d6bd7c';
  const mainLogoUrl = match.tournamentLogo || '/brand/kg2-main-logo.png';
  const organizerLogoUrl = match.organizerLogo || '/brand/kg2-emblem.png';
  const accentWheelUrl = match.accentGraphic || '/brand/kg2-accent-wheel.png';
  const isAnimated = theme.animateOverlay !== false;

  const teamMap = useMemo(() => {
    const m = new Map();
    (tournament?.participants || []).forEach((t) => m.set(t.id, t));
    return m;
  }, [tournament?.participants]);

  const matches = tournament?.playoffMatches || [];
  const byRound = (roundName) => matches.filter((m) => m.round === roundName);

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

    return (
      <div
        key={m.id}
        className="w-full rounded-[2px] overflow-hidden shadow-xl"
        style={{
          backgroundColor: 'rgba(15, 11, 6, 0.94)',
          border:
            m.bracket === 'final'
              ? `2px solid ${goldHex}`
              : `1px solid ${goldHex}66`
        }}
      >
        <div
          className="px-3 py-1 text-[10px] font-extrabold tracking-[0.16em] uppercase flex items-center justify-between gap-2"
          style={{
            backgroundColor: m.bracket === 'final' ? goldHex : `${goldHex}1e`,
            color: m.bracket === 'final' ? '#0b0804' : goldHex
          }}
        >
          <span>{m.label}</span>
          <span
            className="px-1.5 py-[1px] text-[9px] font-bold"
            style={{
              backgroundColor: m.bracket === 'final' ? 'rgba(0,0,0,0.2)' : 'rgba(37,196,113,0.18)',
              color: m.bracket === 'final' ? '#0b0804' : '#4be392'
            }}
          >
            BO {Number(m.bestOf) || (m.bracket === 'final' ? tournament?.config?.grandFinalBestOf || 5 : tournament?.config?.playoffBestOf || 3)}
          </span>
          <span>{m.completed ? 'FINAL' : 'LIVE / NEXT'}</span>
        </div>

        {[
          { team: b, score: m.blueScore, win: bWin },
          { team: r, score: m.redScore, win: rWin }
        ].map((side, i) => (
          <div
            key={i}
            className="px-3 py-2 flex items-center justify-between gap-2 border-t"
            style={{
              borderColor: `${goldHex}22`,
              backgroundColor: side.win ? `${goldHex}24` : 'transparent'
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              {side.team?.logo && (
                <img
                  src={side.team.logo}
                  alt=""
                  className="w-5 h-5 object-contain shrink-0"
                />
              )}
              <span
                className={`text-[15px] font-bold uppercase truncate ${
                  side.team ? 'text-[#f8f4eb]' : 'text-white/30'
                }`}
              >
                {side.team?.name || 'TBD'}
              </span>
            </div>
            <span
              className="font-display text-[22px] font-bold leading-none tabular-nums"
              style={{ color: side.win ? goldHex : 'rgba(255,255,255,0.65)' }}
            >
              {side.score ?? 0}
            </span>
          </div>
        ))}
      </div>
    );
  };

  const upperCols = [
    { title: 'UB QUARTERFINAL', items: byRound('UB QUARTERFINAL').length ? byRound('UB QUARTERFINAL') : byRound('QUARTERFINAL') },
    { title: 'UB SEMIFINAL', items: byRound('UB SEMIFINAL').length ? byRound('UB SEMIFINAL') : byRound('SEMIFINAL') },
    { title: 'UPPER FINAL', items: byRound('UPPER FINAL') }
  ].filter((c) => c.items.length > 0);

  const lowerCols = [
    { title: 'LB ROUND 1', items: byRound('LB ROUND 1') },
    { title: 'LB QUARTERFINAL', items: byRound('LB QUARTERFINAL') },
    { title: 'LB SEMIFINAL', items: byRound('LB SEMIFINAL') },
    { title: 'LOWER FINAL', items: byRound('LOWER FINAL') }
  ].filter((c) => c.items.length > 0);

  return (
    <div className="absolute inset-0 flex flex-col px-[82px] py-[62px] overflow-hidden">
      <MlbbStageBackdrop theme={theme} showFrame={true} showClashBeams={false} />
      {accentWheelUrl && (
        <img
          src={accentWheelUrl}
          alt=""
          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[780px] h-[780px] object-contain opacity-[0.08] pointer-events-none ${
            isAnimated ? 'animate-wheel-slow' : ''
          }`}
        />
      )}

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between mb-5">
        {mainLogoUrl ? (
          <img src={mainLogoUrl} alt="KG2" className="h-[60px] object-contain" />
        ) : (
          <div className="w-[140px]" />
        )}
        <div className="text-center">
          <div
            className="inline-block px-6 py-1 text-[12.5px] font-extrabold tracking-[0.24em] uppercase rounded-[2px]"
            style={{ backgroundColor: goldHex, color: '#0b0804' }}
          >
            {match.tournamentName || 'KG2 CLASH INTERNAL LEAGUE'}
          </div>
          <h1 className="font-display text-[50px] font-bold tracking-[0.14em] uppercase text-[#f8f4eb] leading-none mt-1">
            PLAYOFF BRACKET
          </h1>
        </div>
        <div className="w-[140px] flex justify-end">
          {organizerLogoUrl && (
            <img src={organizerLogoUrl} alt="KG2" className="h-[60px] object-contain" />
          )}
        </div>
      </div>

      {matches.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-xl font-bold tracking-[0.2em] uppercase text-white/40">
          BELUM ADA PLAYOFF BRACKET (BUAT BRACKET DI TAB TURNAMEN)
        </div>
      ) : (
        <div className="relative z-10 flex-1 flex items-stretch gap-6">
          {/* Left 75%: Upper + Lower Brackets */}
          <div className="flex-1 flex flex-col justify-between gap-5">
            {/* UPPER BRACKET */}
            <div className="flex-1 flex flex-col">
              <div
                className="text-[12px] font-extrabold tracking-[0.26em] uppercase mb-2"
                style={{ color: goldHex }}
              >
                UPPER BRACKET
              </div>
              <div
                className="flex-1 grid gap-5 items-center"
                style={{ gridTemplateColumns: `repeat(${upperCols.length}, minmax(0, 1fr))` }}
              >
                {upperCols.map((col) => (
                  <div key={col.title} className="space-y-3">
                    {col.items.map(renderMatchBox)}
                  </div>
                ))}
              </div>
            </div>

            {/* LOWER BRACKET */}
            {lowerCols.length > 0 && (
              <div
                className="pt-4 border-t flex flex-col"
                style={{ borderColor: `${goldHex}30` }}
              >
                <div className="text-[12px] font-extrabold tracking-[0.26em] uppercase mb-2 text-sky-300">
                  LOWER BRACKET
                </div>
                <div
                  className="grid gap-4 items-center"
                  style={{ gridTemplateColumns: `repeat(${lowerCols.length}, minmax(0, 1fr))` }}
                >
                  {lowerCols.map((col) => (
                    <div key={col.title} className="space-y-3">
                      {col.items.map(renderMatchBox)}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right 25%: GRAND FINAL & CHAMPION */}
          <div
            className="w-[360px] shrink-0 pl-6 border-l flex flex-col justify-center gap-6"
            style={{ borderColor: `${goldHex}38` }}
          >
            <div className="text-center">
              <span
                className="text-[13px] font-extrabold tracking-[0.28em] uppercase"
                style={{ color: goldHex }}
              >
                CHAMPIONSHIP STAGE
              </span>
            </div>

            {gf && renderMatchBox(gf)}

            {/* Champion Showcase Block (ala Poster "Champion | 1 TIM") */}
            <div
              className="rounded-[2px] p-5 text-center shadow-2xl"
              style={{
                backgroundColor: champ ? goldHex : 'rgba(15,11,6,0.9)',
                border: `2px solid ${goldHex}`,
                color: champ ? '#0b0804' : goldHex
              }}
            >
              <Trophy className="w-9 h-9 mx-auto mb-2" />
              <div className="text-[11px] font-extrabold tracking-[0.26em] uppercase opacity-80">
                CHAMPION • 1 TIM
              </div>
              <div className="font-display text-[36px] font-bold uppercase tracking-wider leading-tight mt-1">
                {champ ? champ.name : 'TO BE CROWNED'}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

