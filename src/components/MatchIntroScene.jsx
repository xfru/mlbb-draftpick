import React from 'react';
import RoleIcon, { DEFAULT_PLAYER_ROLES, getRoleMeta } from './RoleIcon.jsx';
import { resolveThemePalette, resolveBrandLogos } from '../constants/templates.js';

const DEFAULT_BLUE_ARTWORK = '/heroes/splash/117-fredrinn.jpg';
const DEFAULT_RED_ARTWORK = '/heroes/splash/127-lukas.jpg';

/**
 * Match VS Scene — M6 3-Column Monolith Editorial Layout (Full Data Edition)
 * Left Wing: Full-bleed Blue Hero/Player Art + Top Team Identity + All 5 Blue Roster Rows
 * Center Pillar: Vertical Micro-Text Rails + KIL S1 Logo + MATCH VS + Team Logos & Names VS +
 *                Giant Series Scoreboard + BO Progress + Full Match Metadata + KG2 Esports Footer
 * Right Wing: Full-bleed Red Hero/Player Art + Top Team Identity + All 5 Red Roster Rows
 */
export default function MatchIntroScene({ state }) {
  const { teams, match, theme, broadcast, banMode } = state;
  const { bg, bgMid, primary, accent } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match);
  const isAnimated = theme?.animateOverlay !== false;
  const gf = broadcast?.grandFinal || {};

  const blueTeam = teams?.blue || {};
  const redTeam = teams?.red || {};
  const blueScore = Number(blueTeam.score) || 0;
  const redScore = Number(redTeam.score) || 0;
  const bestOf = Number(match?.bestOf) || 3;
  const winsNeeded = Math.ceil(bestOf / 2);
  const matchLabel = match?.matchLabel || 'GROUP STAGE';
  const tournamentName = match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE';
  const matchTime = gf?.matchTime || '';

  const casterNames = [broadcast?.caster1, broadcast?.caster2]
    .map((c) => String(c || '').trim())
    .filter(Boolean)
    .join(' & ');

  const blueArtwork =
    (Array.isArray(gf.bluePhotos) && gf.bluePhotos.find((p) => p && String(p).trim())) ||
    DEFAULT_BLUE_ARTWORK;
  const redArtwork =
    (Array.isArray(gf.redPhotos) && gf.redPhotos.find((p) => p && String(p).trim())) ||
    DEFAULT_RED_ARTWORK;

  const verticalRailText = `${tournamentName} ⚡ ${matchLabel} ⚡ BEST OF ${bestOf} ⚡ `.repeat(4);

  const renderTeamWing = (side) => {
    const isBlue = side === 'blue';
    const team = isBlue ? blueTeam : redTeam;
    const wingAccent = isBlue ? primary : accent;
    const teamName = team.name || (isBlue ? 'BLUE TEAM' : 'RED TEAM');
    const teamLogo = team.logo || '';
    const artwork = isBlue ? blueArtwork : redArtwork;
    const score = isBlue ? blueScore : redScore;

    return (
      <div
        className="relative flex-1 h-full overflow-hidden"
        style={{
          background: isBlue
            ? `radial-gradient(ellipse 95% 80% at 30% 26%, ${primary}55 0%, ${bgMid} 52%, ${bg} 100%)`
            : `radial-gradient(ellipse 95% 80% at 70% 26%, ${accent}55 0%, ${bgMid} 52%, ${bg} 100%)`
        }}
      >
        {/* Diagonal Geometric M6 Accent Lines */}
        <svg
          viewBox="0 0 680 1080"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-35"
          fill="none"
        >
          {isBlue ? (
            <>
              <polyline points="0,120 220,0 80,380 340,140" stroke={accent} strokeWidth="6" />
              <polyline points="0,780 160,920 0,1080" stroke={primary} strokeWidth="4" />
              <line x1="0" y1="900" x2="180" y2="1080" stroke={accent} strokeWidth="2" opacity="0.5" />
            </>
          ) : (
            <>
              <polyline points="680,120 460,0 600,380 340,140" stroke={primary} strokeWidth="6" />
              <polyline points="680,780 520,920 680,1080" stroke={accent} strokeWidth="4" />
              <line x1="680" y1="900" x2="500" y2="1080" stroke={primary} strokeWidth="2" opacity="0.5" />
            </>
          )}
        </svg>

        {/* Full-Height Hero / Team Artwork */}
        <img
          src={artwork}
          alt={teamName}
          className={`relative z-10 w-full h-full object-cover object-center ${
            isAnimated ? 'animate-ken-burns' : ''
          }`}
          style={{
            animationDelay: isBlue ? '0s' : '4s',
            filter: 'contrast(1.06) saturate(1.02)'
          }}
        />

        {/* Top Vignette for Side Header */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[170px] z-20"
          style={{
            background: 'linear-gradient(180deg, rgba(4,8,6,0.92) 0%, rgba(4,8,6,0.45) 55%, transparent 100%)'
          }}
        />

        {/* Bottom Dark Gradient for All-5 Roster Stack */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[560px] z-20"
          style={{
            background:
              'linear-gradient(180deg, transparent 0%, rgba(4,8,6,0.68) 28%, rgba(4,8,6,0.94) 68%, rgba(4,8,6,0.99) 100%)'
          }}
        />

        {/* TOP TEAM IDENTITY BAR */}
        <div
          className={`absolute inset-x-0 top-0 z-30 px-9 pt-7 flex items-center justify-between ${
            isBlue ? 'flex-row' : 'flex-row-reverse'
          }`}
        >
          <div className={`flex items-center gap-4 min-w-0 ${isBlue ? 'flex-row' : 'flex-row-reverse text-right'}`}>
            {teamLogo ? (
              <div
                className="w-[54px] h-[54px] shrink-0 bg-black/75 border p-1.5 flex items-center justify-center"
                style={{ borderColor: `${wingAccent}88` }}
              >
                <img src={teamLogo} alt={teamName} className="w-full h-full object-contain" />
              </div>
            ) : (
              <div
                className="w-[54px] h-[54px] shrink-0 bg-black/75 border flex items-center justify-center font-display text-[22px] font-black"
                style={{ borderColor: `${wingAccent}88`, color: wingAccent }}
              >
                {teamName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div
                className="font-mono text-[11px] font-extrabold uppercase tracking-[0.26em]"
                style={{ color: wingAccent }}
              >
                {isBlue ? 'BLUE SIDE · FIRST PICK' : 'RED SIDE · SECOND PICK'}
              </div>
              <div className="font-display text-[32px] font-black uppercase tracking-[0.04em] text-white leading-none truncate mt-1">
                {teamName}
              </div>
            </div>
          </div>

          <div
            className="shrink-0 px-3.5 py-1.5 bg-black/75 border font-mono text-[11px] font-extrabold uppercase tracking-[0.22em]"
            style={{ borderColor: `${wingAccent}66`, color: wingAccent }}
          >
            SKOR {score}
          </div>
        </div>

        {/* BOTTOM ALL 5 PLAYERS ROSTER LIST */}
        <div className="absolute inset-x-0 bottom-0 z-30 px-9 pb-7">
          <div
            className={`flex items-center justify-between mb-3 pb-2 border-b border-white/12 ${
              isBlue ? 'flex-row' : 'flex-row-reverse'
            }`}
          >
            <span
              className="font-mono text-[11px] font-extrabold uppercase tracking-[0.26em]"
              style={{ color: wingAccent }}
            >
              STARTING LINEUP · 5 PLAYERS
            </span>
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-white/45">
              {teamName}
            </span>
          </div>

          <div className="space-y-2">
            {Array.from({ length: 5 }, (_, idx) => {
              const playerName = team.players?.[idx] || `PLAYER ${isBlue ? idx + 1 : idx + 6}`;
              const roleId = team.roles?.[idx] || DEFAULT_PLAYER_ROLES[idx] || 'exp';
              const roleMeta = getRoleMeta(roleId);

              return (
                <div
                  key={`${side}-roster-${idx}`}
                  className={`relative h-[62px] px-4 flex items-center justify-between bg-black/72 border border-white/10 backdrop-blur-[2px] animate-opening-2 ${
                    isBlue ? 'flex-row' : 'flex-row-reverse'
                  }`}
                  style={{
                    animationDelay: `${idx * 65}ms`,
                    borderLeft: isBlue ? `3px solid ${wingAccent}` : undefined,
                    borderRight: !isBlue ? `3px solid ${wingAccent}` : undefined
                  }}
                >
                  <div
                    className={`flex items-center gap-3.5 min-w-0 ${
                      isBlue ? 'flex-row' : 'flex-row-reverse text-right'
                    }`}
                  >
                    <div
                      className="w-[40px] h-[40px] shrink-0 flex items-center justify-center"
                      style={{
                        color: accent,
                        border: `1.5px solid ${wingAccent}80`,
                        backgroundColor: '#050a08'
                      }}
                    >
                      <RoleIcon role={roleId} className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-[30px] font-black uppercase tracking-[0.04em] leading-none text-white truncate">
                        {playerName}
                      </div>
                    </div>
                  </div>

                  <div
                    className={`shrink-0 flex items-center gap-2.5 ${
                      isBlue ? 'flex-row' : 'flex-row-reverse'
                    }`}
                  >
                    <span
                      className="font-mono text-[11px] font-extrabold uppercase tracking-[0.2em] px-2.5 py-1 bg-white/[0.04] border border-white/10"
                      style={{ color: wingAccent }}
                    >
                      {roleMeta.label}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-white/35 w-6 text-center">
                      0{idx + 1}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none flex animate-scene-enter"
      style={{ backgroundColor: bg }}
    >
      {/* ==================== LEFT WING: BLUE TEAM & 5 PLAYERS ==================== */}
      {renderTeamWing('blue')}

      {/* ==================== CENTER VERTICAL M6 MONOLITH PILLAR (580px) ==================== */}
      <div
        className="relative w-[580px] shrink-0 h-full flex flex-col items-center justify-between py-[48px] px-[48px] z-30 shadow-[0_0_80px_rgba(0,0,0,0.95)]"
        style={{
          background: `linear-gradient(180deg, #060b09 0%, ${bg} 50%, #050907 100%)`,
          borderLeft: `2px solid ${accent}66`,
          borderRight: `2px solid ${accent}66`
        }}
      >
        {/* Left & Right Vertical Micro-Text Rails (Signature Reference Pillar Detail) */}
        <div
          className="pointer-events-none absolute top-0 bottom-0 left-[6px] flex items-center overflow-hidden opacity-35 font-mono text-[9.5px] font-bold uppercase tracking-[0.26em] text-white whitespace-nowrap"
          style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
        >
          {verticalRailText}
        </div>
        <div
          className="pointer-events-none absolute top-0 bottom-0 right-[6px] flex items-center overflow-hidden opacity-35 font-mono text-[9.5px] font-bold uppercase tracking-[0.26em] text-white whitespace-nowrap"
          style={{ writingMode: 'vertical-rl' }}
        >
          {verticalRailText}
        </div>

        {/* TOP: Official KIL S1 Logo + MATCH VS */}
        <div className="flex flex-col items-center text-center">
          <img
            src={tournamentLogo}
            alt="KIL S1"
            className={`h-[108px] max-w-[350px] w-auto object-contain drop-shadow-[0_10px_28px_rgba(0,0,0,0.9)] ${
              isAnimated ? 'animate-logo-float' : ''
            }`}
          />
          <h1
            className="font-display text-[82px] font-black uppercase tracking-[0.04em] leading-[0.88] mt-4"
            style={{
              backgroundImage: `linear-gradient(180deg, #fff9e6 0%, ${accent} 62%, #9a7a3a 100%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            MATCH VS
          </h1>
          <div
            className="mt-2 font-mono text-[12px] font-extrabold uppercase tracking-[0.28em]"
            style={{ color: primary }}
          >
            {matchLabel}
          </div>
        </div>

        {/* MIDDLE: BLUE TEAM | VS | RED TEAM */}
        <div className="w-full py-5 border-y border-white/10 space-y-3 text-center">
          <div className="font-mono text-[12px] font-extrabold uppercase tracking-[0.22em] text-white/75">
            BEST OF {bestOf}
            {matchTime ? ` · ${matchTime}` : ' · MOBILE LEGENDS 5V5'}
          </div>

          <div className="grid grid-cols-11 items-center gap-2 pt-1">
            {/* Blue Team */}
            <div className="col-span-4 flex flex-col items-center min-w-0">
              {blueTeam.logo && (
                <img
                  src={blueTeam.logo}
                  alt={blueTeam.name}
                  className="h-[44px] w-auto object-contain mb-2 drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]"
                />
              )}
              <span className="w-8 h-[3px] mb-1.5" style={{ backgroundColor: primary }} />
              <span className="font-display text-[28px] font-black uppercase tracking-[0.03em] text-white leading-tight line-clamp-2">
                {blueTeam.name || 'BLUE TEAM'}
              </span>
            </div>

            {/* Hollow Gold VS */}
            <div className="col-span-3 flex flex-col items-center justify-center">
              <span
                className="font-display text-[66px] font-black italic leading-none"
                style={{
                  color: 'transparent',
                  WebkitTextStroke: `2px ${accent}99`
                }}
              >
                VS
              </span>
            </div>

            {/* Red Team */}
            <div className="col-span-4 flex flex-col items-center min-w-0">
              {redTeam.logo && (
                <img
                  src={redTeam.logo}
                  alt={redTeam.name}
                  className="h-[44px] w-auto object-contain mb-2 drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]"
                />
              )}
              <span className="w-8 h-[3px] mb-1.5" style={{ backgroundColor: accent }} />
              <span className="font-display text-[28px] font-black uppercase tracking-[0.03em] text-white leading-tight line-clamp-2">
                {redTeam.name || 'RED TEAM'}
              </span>
            </div>
          </div>
        </div>

        {/* LOWER-CENTER: GIANT SERIES SCOREBOARD + FULL MATCH METADATA */}
        <div className="w-full flex flex-col items-center text-center">
          <div
            className="font-editorial italic text-[32px] leading-none"
            style={{ color: primary }}
          >
            Skor Seri Pertandingan
          </div>

          <div
            className="font-display text-[118px] font-black leading-[0.86] tracking-[0.06em] tabular-nums mt-2 flex items-center justify-center gap-6"
            style={{
              backgroundImage: `linear-gradient(180deg, #ffffff 0%, ${accent} 100%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: `drop-shadow(0 10px 28px ${primary}44)`
            }}
          >
            <span>{blueScore}</span>
            <span className="text-[64px] opacity-60">-</span>
            <span>{redScore}</span>
          </div>

          {/* Series Win Dots */}
          {bestOf > 1 && (
            <div className="flex items-center justify-center gap-6 mt-3">
              <div className="flex items-center gap-1.5">
                {Array.from({ length: winsNeeded }, (_, i) => (
                  <span
                    key={`b-dot-${i}`}
                    className="w-5 h-2 border"
                    style={{
                      backgroundColor: i < blueScore ? primary : 'transparent',
                      borderColor: i < blueScore ? primary : 'rgba(255,255,255,0.25)'
                    }}
                  />
                ))}
              </div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-white/45">
                FIRST TO {winsNeeded}
              </span>
              <div className="flex items-center gap-1.5">
                {Array.from({ length: winsNeeded }, (_, i) => (
                  <span
                    key={`r-dot-${i}`}
                    className="w-5 h-2 border"
                    style={{
                      backgroundColor: i < redScore ? accent : 'transparent',
                      borderColor: i < redScore ? accent : 'rgba(255,255,255,0.25)'
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Compact All-Data Match Metadata Grid */}
          <div className="w-full grid grid-cols-3 gap-2 mt-5">
            <div className="bg-black/55 border border-white/10 px-2.5 py-2 text-center">
              <div className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-white/45">
                FORMAT
              </div>
              <div className="font-display text-[19px] font-black uppercase text-white mt-0.5">
                BO{bestOf}
              </div>
            </div>
            <div className="bg-black/55 border border-white/10 px-2.5 py-2 text-center">
              <div className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-white/45">
                DRAFT BAN
              </div>
              <div className="font-display text-[19px] font-black uppercase text-white mt-0.5">
                {Number(banMode) === 3 ? '6 BANS' : '10 BANS'}
              </div>
            </div>
            <div className="bg-black/55 border border-white/10 px-2.5 py-2 text-center">
              <div className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-white/45">
                {casterNames ? 'CASTER' : 'STAGE'}
              </div>
              <div className="font-display text-[17px] font-black uppercase text-white truncate mt-0.5">
                {casterNames || matchLabel}
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM: PRESENTED BY KG2 ESPORTS */}
        <div className="flex flex-col items-center text-center pt-1">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/45 mb-2">
            PRESENTED BY
          </span>
          <div className="flex items-center gap-3">
            <img
              src={esportsLogo}
              alt="KG2 Esports"
              className="h-[36px] w-auto object-contain"
            />
            <div className="text-left leading-tight">
              <div className="font-display text-[20px] font-black uppercase tracking-[0.1em] text-white">
                KG2 ESPORTS
              </div>
              <div className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-white/55">
                SMK KARYA GUNA 2 BEKASI
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ==================== RIGHT WING: RED TEAM & 5 PLAYERS ==================== */}
      {renderTeamWing('red')}
    </div>
  );
}
