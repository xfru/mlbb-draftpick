import React, { useEffect, useState } from 'react';
import { Trophy, Award, AlertTriangle, Coffee, Sparkles } from 'lucide-react';
import RoleIcon, { DEFAULT_PLAYER_ROLES, getRoleMeta } from './RoleIcon.jsx';
import { resolveThemePalette, resolveBrandLogos } from '../constants/templates.js';

function resolveWinnerSide(teams, override = 'auto') {
  if (override === 'blue' || override === 'red') return override;
  const b = Number(teams?.blue?.score) || 0;
  const r = Number(teams?.red?.score) || 0;
  return r > b ? 'red' : 'blue';
}

function SafeAreaFrame({ primaryHex, accentHex }) {
  return (
    <div
      className="pointer-events-none absolute inset-[42px] z-20"
      style={{ border: `1px solid ${accentHex}2c` }}
    >
      <span
        className="absolute -top-[2px] -left-[2px] w-7 h-7 border-t-[3px] border-l-[3px]"
        style={{ borderColor: primaryHex }}
      />
      <span
        className="absolute -top-[2px] -right-[2px] w-7 h-7 border-t-[3px] border-r-[3px]"
        style={{ borderColor: accentHex }}
      />
      <span
        className="absolute -bottom-[2px] -left-[2px] w-7 h-7 border-b-[3px] border-l-[3px]"
        style={{ borderColor: accentHex }}
      />
      <span
        className="absolute -bottom-[2px] -right-[2px] w-7 h-7 border-b-[3px] border-r-[3px]"
        style={{ borderColor: primaryHex }}
      />
    </div>
  );
}

/* =========================================================================
 * 1. MATCH WINNER / VICTORY SCENE (Championship Monolith + 5 V-Formation Heroes)
 * Inspired by Pro Esports Championship Team Victory Poster — 100% Theme-Synced!
 * ========================================================================= */
const VICTORY_FALLBACK_HEROES = [
  '/heroes/splash/117-fredrinn.jpg',
  '/heroes/portraits/116-julian.png',
  '/heroes/splash/126-suyou.jpg',
  '/heroes/splash/121-ixia.jpg',
  '/heroes/splash/120-arlott.jpg'
];

export function MatchVictoryScene({ state, heroMap }) {
  const { teams, match, theme, broadcast } = state;
  const { bg, bgMid, primary, accent } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match);
  const isAnimated = theme?.animateOverlay !== false;

  const cfg = broadcast?.victory || {};
  const winSide = resolveWinnerSide(teams, cfg.winnerSide);
  const loseSide = winSide === 'blue' ? 'red' : 'blue';
  const winner = teams[winSide];
  const loser = teams[loseSide];
  const winnerName = (winner?.name || 'WINNER TEAM').toUpperCase();

  // Dynamic colossal backdrop font size so any team name fills edge-to-edge cleanly
  const len = winnerName.length;
  const monolithFontSize =
    len > 18 ? '186px' : len > 13 ? '236px' : len > 9 ? '290px' : '350px';

  // V-Formation heights & z-indexes (center hero #2 is tallest & foremost!)
  const formation = [
    { h: 520, z: 10, scale: 'scale-[1.04]', tagPos: 'left-3' },
    { h: 575, z: 20, scale: 'scale-[1.06]', tagPos: 'left-3' },
    { h: 640, z: 30, scale: 'scale-[1.08]', tagPos: 'right-3' },
    { h: 575, z: 20, scale: 'scale-[1.06]', tagPos: 'right-3' },
    { h: 520, z: 10, scale: 'scale-[1.04]', tagPos: 'right-3' }
  ];

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none flex flex-col justify-between"
      style={{ backgroundColor: bg }}
    >
      {/* Atmospheric Dark Arena Gradient + Subtle Tactical Grid */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 85% 65% at 50% 34%, ${bgMid} 0%, ${bg} 66%, #040706 100%)`
        }}
      />
      <div
        className={`pointer-events-none absolute inset-0 opacity-[0.05] ${
          isAnimated ? 'animate-mlbb-grid' : ''
        }`}
        style={{
          backgroundImage: `linear-gradient(${primary}55 1px, transparent 1px), linear-gradient(90deg, ${primary}55 1px, transparent 1px)`,
          backgroundSize: '72px 72px'
        }}
      />

      {/* TOP-LEFT BRAND LOCKUP (Like Call of Duty | World Championship in Reference) */}
      <div className="relative z-30 flex items-center justify-between px-[64px] pt-[36px] animate-hud-drop">
        <div className="flex items-center gap-5">
          <img
            src={tournamentLogo}
            alt="KIL S1"
            className="h-[58px] max-w-[230px] w-auto object-contain drop-shadow-[0_6px_18px_rgba(0,0,0,0.85)]"
          />
          <span className="w-[1.5px] h-9 bg-white/20" />
          <div className="flex flex-col">
            <span
              className="font-mono text-[11px] font-black uppercase tracking-[0.28em]"
              style={{ color: primary }}
            >
              {cfg.subtitle || 'MATCH VICTORY'}
            </span>
            <span className="font-mono text-[13px] font-bold uppercase tracking-[0.18em] text-white/80">
              {match?.matchLabel || 'OFFICIAL MATCH'} · BO{match?.bestOf || 3}
            </span>
          </div>
        </div>

        {/* Top-Right Compact Series Score Pill */}
        <div
          className="flex items-center gap-4 px-5 py-2 bg-black/75 border"
          style={{ borderColor: `${accent}66` }}
        >
          <span className="font-mono text-[12px] font-extrabold uppercase tracking-[0.2em] text-white/75">
            FINAL SCORE
          </span>
          <span
            className="font-display text-[32px] font-black leading-none tabular-nums"
            style={{ color: primary }}
          >
            {winner?.score ?? 0}
          </span>
          <span className="font-mono text-xs text-white/35">-</span>
          <span className="font-display text-[28px] font-bold leading-none tabular-nums text-white/50">
            {loser?.score ?? 0}
          </span>
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-white/50 border-l border-white/15 pl-3">
            VS {loser?.name}
          </span>
        </div>
      </div>

      {/* LEFT & RIGHT VERTICAL CHEVRON RAILS (Signature Reference Edge Details) */}
      <div className="pointer-events-none absolute left-[24px] top-[200px] bottom-[120px] z-30 flex flex-col items-center justify-between opacity-55">
        <div className="flex flex-col gap-1 font-mono text-[11px] font-black" style={{ color: accent }}>
          <span>▼</span>
          <span>▼</span>
          <span>▼</span>
        </div>
        <div
          className="font-mono text-[10px] font-bold uppercase tracking-[0.34em] text-white/60"
          style={{ writingMode: 'vertical-rl' }}
        >
          {match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE'}
        </div>
        <div className="w-[2px] h-16" style={{ backgroundColor: `${primary}80` }} />
      </div>

      <div className="pointer-events-none absolute right-[24px] top-[200px] bottom-[120px] z-30 flex flex-col items-center justify-between opacity-55">
        <div className="flex flex-col gap-1 font-mono text-[11px] font-black" style={{ color: primary }}>
          <span>▼</span>
          <span>▼</span>
          <span>▼</span>
        </div>
        <div
          className="font-mono text-[10px] font-bold uppercase tracking-[0.34em] text-white/60"
          style={{ writingMode: 'vertical-rl' }}
        >
          ESPORT SMK KARYA GUNA 2 BEKASI
        </div>
        <div className="w-[2px] h-16" style={{ backgroundColor: `${accent}80` }} />
      </div>

      {/* COLOSSAL FULL-WIDTH MONOLITH WINNER TEAM NAME BEHIND THE 5 HEROES */}
      <div className="pointer-events-none absolute inset-x-[68px] top-[102px] z-10 flex items-center justify-center overflow-hidden animate-opening-1">
        <div
          className="font-display font-black uppercase tracking-[-0.02em] leading-[0.86] whitespace-nowrap text-center"
          style={{
            fontSize: monolithFontSize,
            backgroundImage: `linear-gradient(180deg, ${accent} 0%, ${primary} 54%, ${bgMid} 100%)`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: `drop-shadow(0 14px 40px ${primary}40)`
          }}
        >
          {winnerName}
        </div>
      </div>

      {/* CENTER FLOATING KG2 ESPORTS CREST ON TOP OF THE MONOLITH TEXT */}
      <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[118px] z-20 flex flex-col items-center animate-opening-2">
        <div
          className="px-7 py-4 bg-black/80 border-2 shadow-2xl flex items-center gap-3.5"
          style={{ borderColor: accent }}
        >
          <img
            src={esportsLogo}
            alt="KG2 Esports"
            className="h-[74px] w-auto object-contain drop-shadow-[0_6px_18px_rgba(0,0,0,0.9)]"
          />
          <div className="text-left">
            <div
              className="font-mono text-[10px] font-black uppercase tracking-[0.28em]"
              style={{ color: primary }}
            >
              VICTORY ROSTER
            </div>
            <div className="font-display text-[32px] font-black uppercase tracking-[0.06em] leading-none text-white mt-0.5">
              {winner?.shortName || 'WINNER'}
            </div>
          </div>
        </div>
      </div>

      {/* 5 V-FORMATION HERO PORTRAITS IN FRONT OF THE GIANT TEAM NAME */}
      <div className="relative z-20 mt-auto px-[86px] flex items-end justify-center gap-3">
        {Array.from({ length: 5 }, (_, idx) => {
          const fm = formation[idx];
          const roleId = winner?.roles?.[idx] || DEFAULT_PLAYER_ROLES[idx] || 'exp';
          const roleMeta = getRoleMeta(roleId);
          const pickId = winner?.picks?.[idx];
          const hero = pickId ? heroMap?.get(pickId) : null;
          const heroPortrait = hero?.portrait || hero?.icon || VICTORY_FALLBACK_HEROES[idx];
          const playerName = winner?.players?.[idx] || `Player ${idx + 1}`;
          const isCenter = idx === 2;

          return (
            <div
              key={idx}
              className="relative flex-1 overflow-hidden border-t-[3px] border-x bg-[#060b09] shadow-[0_24px_60px_rgba(0,0,0,0.85)] animate-opening-2"
              style={{
                height: `${fm.h}px`,
                zIndex: fm.z,
                animationDelay: `${idx * 65}ms`,
                borderColor: isCenter ? accent : `${primary}75`,
                marginLeft: idx > 0 ? '-14px' : '0px'
              }}
            >
              {/* Full-Height MLBB Hero Portrait */}
              <img
                src={heroPortrait}
                alt={hero?.name || playerName}
                className={`w-full h-full object-cover object-top ${fm.scale} ${
                  isAnimated ? 'animate-hero-float' : ''
                }`}
                style={{ animationDelay: `${idx * 0.45}s` }}
              />

              {/* Subtle Top Glow + Deep Bottom Vignette */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background: `linear-gradient(180deg, ${isCenter ? accent : primary}22 0%, transparent 28%, rgba(4,8,6,0.35) 62%, rgba(4,8,6,0.96) 100%)`
                }}
              />

              {/* SIGNATURE VERTICAL HANGING PLAYER NAMEPLATE (Exact Reference Style!) */}
              <div
                className={`absolute top-[46%] ${fm.tagPos} z-30 py-3 px-1.5 bg-black/90 border flex flex-col items-center gap-1.5 shadow-xl`}
                style={{ borderColor: isCenter ? accent : primary }}
              >
                <span style={{ color: isCenter ? accent : primary }}>
                  <RoleIcon role={roleId} className="w-3.5 h-3.5" />
                </span>
                <span
                  className="font-mono text-[13px] font-black uppercase tracking-[0.14em] text-white whitespace-nowrap"
                  style={{ writingMode: 'vertical-rl' }}
                >
                  {playerName}
                </span>
              </div>

              {/* Bottom Hero Name + Role Bar */}
              <div className="absolute inset-x-0 bottom-[78px] z-20 px-4 text-center">
                <div
                  className="font-mono text-[10.5px] font-extrabold uppercase tracking-[0.22em]"
                  style={{ color: isCenter ? accent : primary }}
                >
                  {roleMeta.short}
                </div>
                <div className="font-display text-[30px] font-black uppercase tracking-[0.04em] leading-none text-white truncate mt-0.5 drop-shadow-[0_4px_12px_rgba(0,0,0,0.95)]">
                  {hero?.name || `HERO 0${idx + 1}`}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* BOTTOM CHAMPIONSHIP CAPTION + DIAGONAL STRIPED TICKER BAR (Exact Reference Footer!) */}
      <div className="relative z-40 w-full bg-[#050907]/95 border-t border-white/15">
        {/* Bold Centered Championship Statement */}
        <div className="px-16 py-3.5 flex items-center justify-center gap-5 text-center">
          <Trophy className="w-5 h-5 shrink-0" style={{ color: accent }} />
          <span className="font-display text-[28px] font-black uppercase tracking-[0.12em] text-white">
            {match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE'} —{' '}
            <span style={{ color: primary }}>{winnerName}</span> VICTORY
          </span>
          <Trophy className="w-5 h-5 shrink-0" style={{ color: accent }} />
        </div>

        {/* Architectural Diagonal Striped Bottom Rail */}
        <div
          className="h-[36px] px-[72px] flex items-center justify-between font-mono text-[11px] font-extrabold uppercase tracking-[0.24em] text-white/75 border-t"
          style={{ borderColor: `${accent}45`, backgroundColor: '#040706' }}
        >
          <div className="flex items-center gap-4">
            <span className="inline-block w-3 h-4 -skew-x-12" style={{ backgroundColor: primary }} />
            <span>MOBILE LEGENDS</span>
          </div>
          <span className="text-white/30">——</span>
          <div className="flex items-center gap-4">
            <span className="inline-block w-3 h-4 -skew-x-12" style={{ backgroundColor: accent }} />
            <span style={{ color: accent }}>KIL SEASON 1</span>
          </div>
          <span className="text-white/30">——</span>
          <div className="flex items-center gap-4">
            <span className="inline-block w-3 h-4 -skew-x-12" style={{ backgroundColor: primary }} />
            <span>KG2 ESPORTS</span>
          </div>
          <span className="text-white/30">——</span>
          <div className="flex items-center gap-4">
            <span className="inline-block w-3 h-4 -skew-x-12" style={{ backgroundColor: accent }} />
            <span>ESPORT SMK KARYA GUNA 2 BEKASI</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
 * 2. MVP OF THE MATCH SCENE (Exact M6 Kelra MVP Broadcast Reference!)
 * Left Duotone Hero | Center Player Photo | Giant Right "MVP" + IGN/Role
 * + GPM / TOTAL DMG / KDA + Bottom Architectural Broadcast Bar
 * ========================================================================= */
export function MatchMvpScene({ state, heroMap }) {
  const { teams, match, theme, broadcast } = state;
  const { bg, bgMid, primary, accent } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match);
  const isAnimated = theme?.animateOverlay !== false;

  const cfg = broadcast?.mvp || {};
  const mvpSide = resolveWinnerSide(teams, cfg.side);
  const oppSide = mvpSide === 'blue' ? 'red' : 'blue';
  const team = teams[mvpSide] || {};
  const oppTeam = teams[oppSide] || {};

  const pIdx = Math.max(0, Math.min(4, Number(cfg.playerIndex) || 0));
  const playerName = (cfg.playerName && String(cfg.playerName).trim()) || team?.players?.[pIdx] || `PLAYER ${pIdx + 1}`;
  const roleId = (cfg.role && String(cfg.role).trim()) || team?.roles?.[pIdx] || DEFAULT_PLAYER_ROLES[pIdx] || 'exp';
  const roleMeta = getRoleMeta(roleId);

  const resolvedHeroId = cfg.heroId || team?.picks?.[pIdx] || '';
  const hero = resolvedHeroId ? heroMap?.get(resolvedHeroId) : null;
  const heroImg = hero?.portrait || hero?.icon || '/heroes/splash/105-beatrix.jpg';
  const heroName = hero?.name || 'MLBB HERO';

  // Pull real player photo from dedicated MVP upload OR Grand Final Roster Photos!
  const gfPhotos =
    mvpSide === 'red' ? broadcast?.grandFinal?.redPhotos : broadcast?.grandFinal?.bluePhotos;
  const playerPhoto =
    (cfg.photoUrl && String(cfg.photoUrl).trim()) ||
    (Array.isArray(gfPhotos) && gfPhotos[pIdx]) ||
    '';

  const gpmVal = cfg.gpm || '820';
  const dmgVal = cfg.totalDmg || '48.2K';
  const kdaVal = cfg.kda || '8/1/6';

  const topTickerText = `${match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE'} ⚡ ${match?.matchLabel || 'MVP OF THE MATCH'} ⚡ MVP OF THE MATCH ⚡ `.repeat(4);

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none animate-scene-enter"
      style={{ backgroundColor: bg }}
    >
      {/* Deep Atmospheric Base */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 85% 75% at 50% 42%, ${bgMid} 0%, ${bg} 66%, #040806 100%)`
        }}
      />

      {/* TOP CONTINUOUS TICKER RAIL (Exact M6 Top Strip!) */}
      <div
        className="relative z-30 h-[40px] w-full bg-[#040806] border-b flex items-center overflow-hidden px-6"
        style={{ borderColor: `${accent}55` }}
      >
        <div className="whitespace-nowrap font-mono text-[12px] font-extrabold uppercase tracking-[0.26em] text-white/70">
          {topTickerText}
        </div>
      </div>

      {/* TOP-RIGHT "BROUGHT TO YOU BY" BOX (Like GoPay Corner Box in M6 Ref!) */}
      <div className="absolute top-[62px] right-[58px] z-30 px-6 py-3 bg-[#050a08]/90 border border-white/15 flex flex-col items-center animate-hud-drop">
        <span className="absolute -top-[2px] -left-[2px] w-3 h-3 border-t-2 border-l-2" style={{ borderColor: accent }} />
        <span className="absolute -top-[2px] -right-[2px] w-3 h-3 border-t-2 border-r-2" style={{ borderColor: accent }} />
        <span className="absolute -bottom-[2px] -left-[2px] w-3 h-3 border-b-2 border-l-2" style={{ borderColor: accent }} />
        <span className="absolute -bottom-[2px] -right-[2px] w-3 h-3 border-b-2 border-r-2" style={{ borderColor: accent }} />
        <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.24em] text-white/55 mb-1.5">
          PRESENTED BY
        </span>
        <div className="flex items-center gap-2.5">
          <img src={esportsLogo} alt="KG2 Esports" className="h-[30px] w-auto object-contain" />
          <span className="font-display text-[22px] font-black uppercase tracking-[0.08em] text-white">
            KG2 ESPORTS
          </span>
        </div>
      </div>

      {/* MID-CANVAS SIGNATURE GEOMETRIC CHECKERED / CHEVRON ACCENT BAND */}
      <div
        className="pointer-events-none absolute inset-x-0 top-[205px] h-[405px] z-0 overflow-hidden"
        style={{
          background: `linear-gradient(90deg, ${primary}dd 0%, ${accent}dd 50%, ${primary}dd 100%)`,
          borderTop: `3px solid ${accent}`,
          borderBottom: `3px solid ${primary}`
        }}
      >
        {/* Sharp Geometric Sawtooth Triangles Matching M6 Mid-Band Pattern! */}
        <svg
          viewBox="0 0 1920 405"
          className="w-full h-full opacity-90"
          preserveAspectRatio="none"
        >
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <React.Fragment key={i}>
              <polygon
                points={`${i * 240},0 ${(i + 1) * 240},135 ${i * 240},135`}
                fill={bg}
                fillOpacity="0.88"
              />
              <polygon
                points={`${i * 240 + 120},135 ${(i + 1) * 240 + 120},270 ${i * 240 + 120},270`}
                fill={bg}
                fillOpacity="0.88"
              />
              <polygon
                points={`${i * 240},270 ${(i + 1) * 240},405 ${i * 240},405`}
                fill={bg}
                fillOpacity="0.88"
              />
            </React.Fragment>
          ))}
        </svg>
      </div>

      {/* TOP-CENTER BOLD SCRIPT HERO NAME BEHIND PLAYER HEAD (Like "Bruno" in M6!) */}
      <div
        className="pointer-events-none absolute inset-x-0 top-[46px] z-10 flex justify-center animate-opening-1"
        style={{ transform: 'rotate(-5deg)' }}
      >
        <span className="font-editorial italic text-[138px] font-black leading-none text-white/95 drop-shadow-[0_10px_28px_rgba(0,0,0,0.9)]">
          {heroName}
        </span>
      </div>

      {/* LEFT: DUOTONE THEME-TINTED MLBB HERO PORTRAIT */}
      <div
        className="pointer-events-none absolute left-0 top-[110px] bottom-[150px] w-[590px] z-10 overflow-hidden"
        style={{
          WebkitMaskImage:
            'linear-gradient(90deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 64%, rgba(0,0,0,0) 100%)',
          maskImage:
            'linear-gradient(90deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 64%, rgba(0,0,0,0) 100%)'
        }}
      >
        <img
          src={heroImg}
          alt={heroName}
          className={`w-full h-full object-cover object-top scale-[1.08] ${
            isAnimated ? 'animate-mlbb-hero-float' : ''
          }`}
          style={{ filter: 'contrast(1.18) saturate(1.15)' }}
        />
        <div
          className="absolute inset-0 mix-blend-color opacity-70"
          style={{ background: `linear-gradient(160deg, ${accent} 0%, ${primary} 100%)` }}
        />
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, transparent 50%, ${bg}ee 100%)`
          }}
        />
      </div>

      {/* RIGHT: COLOSSAL "MVP" TYPOGRAPHY + PLAYER IGN & SCRIPT ROLE (Like "MVP / KELRA / Gold Laner") */}
      <div className="pointer-events-none absolute right-[58px] top-[200px] z-10 flex flex-col items-end text-right animate-opening-2">
        <div
          className="font-display text-[300px] font-black uppercase leading-[0.8] tracking-[-0.02em]"
          style={{
            backgroundImage: `linear-gradient(180deg, #fff8e1 0%, ${accent} 45%, ${primary} 100%)`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: `drop-shadow(0 12px 36px rgba(0,0,0,0.7))`
          }}
        >
          MVP
        </div>
      </div>

      {/* CENTER HEROIC SUBJECT: REAL PLAYER PHOTO (OR HERO SPOTLIGHT IF NO PHOTO UPLOADED YET) */}
      <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[96px] bottom-[158px] w-[760px] z-20 flex items-end justify-center overflow-hidden animate-opening-2">
        <img
          src={playerPhoto || heroImg}
          alt={playerName}
          className="w-full h-full object-cover object-top drop-shadow-[0_24px_54px_rgba(0,0,0,0.95)]"
          style={{
            WebkitMaskImage:
              'linear-gradient(90deg, transparent 0%, rgba(0,0,0,1) 14%, rgba(0,0,0,1) 86%, transparent 100%)',
            maskImage:
              'linear-gradient(90deg, transparent 0%, rgba(0,0,0,1) 14%, rgba(0,0,0,1) 86%, transparent 100%)'
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-[240px]"
          style={{
            background: `linear-gradient(180deg, transparent 0%, ${bg}cc 68%, ${bg} 100%)`
          }}
        />
      </div>

      {/* LOWER-MID STAT CALLOUTS: GPM | TOTAL DMG | KDA (Exact M6 Placement!) + RIGHT IGN/ROLE */}
      <div className="absolute inset-x-[76px] bottom-[198px] z-30 flex items-end justify-between animate-opening-3">
        {/* 3 Big Broadcast Stats */}
        <div className="flex items-end gap-[110px]">
          <div className="text-center">
            <div className="font-mono text-[15px] font-extrabold uppercase tracking-[0.22em] text-white/80 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
              GPM
            </div>
            <div className="font-display text-[76px] font-black leading-[0.88] text-white tabular-nums mt-1 drop-shadow-[0_8px_22px_rgba(0,0,0,0.95)]">
              {gpmVal}
            </div>
          </div>

          <div className="text-center">
            <div className="font-mono text-[15px] font-extrabold uppercase tracking-[0.22em] text-white/80 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
              TOTAL DMG
            </div>
            <div className="font-display text-[76px] font-black leading-[0.88] text-white tabular-nums mt-1 drop-shadow-[0_8px_22px_rgba(0,0,0,0.95)]">
              {dmgVal}
            </div>
          </div>

          <div className="text-center">
            <div className="font-mono text-[15px] font-extrabold uppercase tracking-[0.22em] text-white/80 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
              KDA
            </div>
            <div
              className="font-display text-[76px] font-black leading-[0.88] tabular-nums mt-1 drop-shadow-[0_8px_22px_rgba(0,0,0,0.95)]"
              style={{ color: accent }}
            >
              {kdaVal}
            </div>
          </div>
        </div>

        {/* Lower-Right IGN + Script Role + Role Icon (Like "KELRA / Gold Laner $") */}
        <div className="flex items-center gap-5 text-right">
          <div>
            <div className="font-display text-[72px] font-black uppercase leading-[0.84] tracking-[0.03em] text-white drop-shadow-[0_8px_24px_rgba(0,0,0,0.95)]">
              {playerName}
            </div>
            <div
              className="font-editorial italic text-[36px] leading-none mt-1"
              style={{ color: primary }}
            >
              {roleMeta.label}
            </div>
          </div>
          <div
            className="w-[68px] h-[68px] flex items-center justify-center bg-black/80 border-2"
            style={{ borderColor: accent, color: accent }}
          >
            <RoleIcon role={roleId} className="w-10 h-10" />
          </div>
        </div>
      </div>

      {/* BOTTOM ARCHITECTURAL BAR (Matching M6 Bottom Framed Panel!) */}
      <div className="absolute inset-x-[58px] bottom-[34px] h-[132px] z-30 bg-[#050a08]/95 border-2 px-10 flex items-center justify-between shadow-2xl animate-hud-rise" style={{ borderColor: `${accent}88` }}>
        {/* Left: Hero Icon + Picked Hero & Team Details */}
        <div className="flex items-center gap-6">
          <div
            className="w-[82px] h-[82px] overflow-hidden border-2 shrink-0 bg-black"
            style={{ borderColor: primary }}
          >
            <img src={hero?.icon || heroImg} alt={heroName} className="w-full h-full object-cover" />
          </div>
          <div>
            <div className="font-mono text-[11px] font-black uppercase tracking-[0.26em]" style={{ color: primary }}>
              {cfg.note || 'MVP OF THE MATCH'} · {team.name}
            </div>
            <div className="font-display text-[42px] font-black uppercase tracking-[0.04em] text-white leading-none mt-1">
              {heroName} <span className="text-white/40">·</span>{' '}
              <span style={{ color: accent }}>{roleMeta.short}</span>
            </div>
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-white/55 mt-1">
              {match?.matchLabel || 'OFFICIAL MATCH'} · FINAL SCORE {team.score ?? 0} - {oppTeam.score ?? 0} VS {oppTeam.name}
            </div>
          </div>
        </div>

        {/* Right: Official KIL S1 Logo */}
        <div className="flex items-center gap-6">
          <img
            src={tournamentLogo}
            alt="KIL S1"
            className="h-[68px] max-w-[260px] w-auto object-contain"
          />
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
 * 3. TECHNICAL PAUSE SCENE (Pro Broadcast Tactical Hold & Match Telemetry)
 * ========================================================================= */
export function TechnicalPauseScene({ state }) {
  const { teams, match, theme, broadcast } = state;
  const { bg, bgMid, primary, accent, blue, red } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match);
  const isAnimated = theme?.animateOverlay !== false;
  const cfg = broadcast?.techPause || {};
  const warnHex = '#f59e0b';

  const tournamentName = match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE';
  const matchLabel = match?.matchLabel || 'LIVE MATCH';
  const bestOf = Number(match?.bestOf) || 3;
  const pauseTicker = [
    'TECHNICAL PAUSE · PERTANDINGAN DIJEDA SEMENTARA',
    cfg.reason || 'PENGECEKAN JARINGAN / PERANGKAT PEMAIN',
    `${teams.blue.name || 'BLUE'} (${teams.blue.score ?? 0}) VS (${teams.red.score ?? 0}) ${teams.red.name || 'RED'}`,
    'SIARAN TETAP AKTIF · MOHON MENUNGGU',
    tournamentName
  ];

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none flex flex-col justify-between animate-scene-enter"
      style={{ backgroundColor: bg }}
    >
      {/* DARKENED 4K ATMOSPHERIC BACKDROP (ARGUS) */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <img
          src="/heroes/splash/45-argus.jpg"
          alt="Technical Pause Stage"
          className={`w-full h-full object-cover object-center opacity-[0.22] ${
            isAnimated ? 'animate-ken-burns' : ''
          }`}
          style={{ filter: 'grayscale(0.55) contrast(1.25) brightness(0.65)' }}
        />
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 74% 70% at 38% 50%, ${warnHex}18 0%, ${bgMid}e6 46%, #040706f5 100%)`
          }}
        />
        <div
          className={`absolute inset-0 opacity-[0.06] ${isAnimated ? 'animate-mlbb-grid' : ''}`}
          style={{
            backgroundImage: `linear-gradient(${warnHex}66 1px, transparent 1px), linear-gradient(90deg, ${accent}55 1px, transparent 1px)`,
            backgroundSize: '64px 64px'
          }}
        />
        {isAnimated && (
          <div
            className="absolute inset-x-0 h-[130px] opacity-20 animate-mlbb-scan"
            style={{
              background: `linear-gradient(180deg, transparent, ${warnHex}66, transparent)`
            }}
          />
        )}
      </div>

      {/* TOP HAZARD ACCENT RAIL */}
      <div
        className="relative z-20 h-[10px] w-full shrink-0"
        style={{
          backgroundImage: `repeating-linear-gradient(-45deg, ${warnHex} 0px, ${warnHex} 18px, #0a0d0b 18px, #0a0d0b 36px)`
        }}
      />

      {/* TOP BROADCAST COMMAND BAR */}
      <div className="relative z-20 px-[68px] pt-[30px] flex items-center justify-between gap-6">
        <div className="flex items-center gap-4 bg-black/80 border border-white/15 px-5 py-2.5">
          <img
            src={tournamentLogo}
            alt="Tournament"
            className="h-[50px] max-w-[210px] w-auto object-contain"
          />
          <span className="w-[1px] h-8 bg-white/18" />
          <div>
            <div className="font-mono text-[10px] font-black uppercase tracking-[0.28em] text-amber-400">
              MATCH HOLD PROTOCOL
            </div>
            <div className="font-mono text-[13px] font-bold uppercase tracking-[0.18em] text-white/90">
              {tournamentName}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 bg-black/80 border border-amber-400/40 px-5 py-2.5">
          <span className="w-3 h-3 bg-amber-400 animate-pulse" />
          <span className="font-mono text-[13px] font-black uppercase tracking-[0.26em] text-amber-300">
            STREAM ONLINE · GAME PAUSED
          </span>
          <span className="w-[1px] h-7 bg-white/18" />
          <img src={esportsLogo} alt="KG2 Esports" className="h-[38px] w-auto object-contain" />
        </div>
      </div>

      {/* MAIN 12-COL DIAGNOSTIC PAUSE MONOLITH */}
      <div className="relative z-20 flex-1 px-[68px] py-[28px] flex items-center">
        <div className="w-full grid grid-cols-12 gap-7 items-stretch">
          {/* LEFT 7 COLS: TACTICAL PAUSE NOTICE */}
          <div className="col-span-7 relative bg-black/82 border border-white/15 p-[52px] flex flex-col justify-between overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.88)]">
            {/* Corner Reticles */}
            <span className="absolute top-0 right-0 w-8 h-8 border-t-[3px] border-r-[3px] border-amber-400" />
            <span className="absolute bottom-0 right-0 w-8 h-8 border-b-[3px] border-r-[3px]" style={{ borderColor: primary }} />

            {isAnimated && (
              <div
                className="pointer-events-none absolute inset-y-0 w-[180px] animate-card-sheen"
                style={{
                  background: `linear-gradient(90deg, transparent, ${warnHex}26, transparent)`
                }}
              />
            )}

            <div className="relative z-10 space-y-5">
              <div className="inline-flex items-center gap-3 px-5 py-2 bg-amber-400 text-[#080a09] font-mono text-[14px] font-black uppercase tracking-[0.26em]">
                <AlertTriangle className="w-5 h-5" />
                <span>TECHNICAL PAUSE · MOHON MENUNGGU</span>
              </div>

              <h1
                className="font-display text-[134px] font-black uppercase tracking-[0.03em] leading-[0.84]"
                style={{
                  backgroundImage: `linear-gradient(180deg, #ffffff 0%, #fde68a 58%, ${warnHex} 100%)`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  filter: 'drop-shadow(0 12px 30px rgba(0,0,0,0.9))'
                }}
              >
                GAME PAUSED
              </h1>

              {/* Reason & Note Plate */}
              <div className="mt-4 p-6 bg-white/[0.04] border border-white/10 space-y-2">
                <div className="font-mono text-[11px] font-bold uppercase tracking-[0.28em] text-white/45">
                  STATUS PENANGANAN WASIT &amp; TEKNIS
                </div>
                <div
                  className="font-mono text-[24px] font-black uppercase tracking-[0.16em]"
                  style={{ color: primary }}
                >
                  {cfg.reason || 'MASALAH JARINGAN / PERANGKAT'}
                </div>
                <p className="font-mono text-[14px] uppercase tracking-[0.18em] text-white/65">
                  {cfg.note || 'PERTANDINGAN AKAN SEGERA DILANJUTKAN SETELAH KONDISI STABIL'}
                </p>
              </div>
            </div>

            {/* Live Heartbeat Telemetry Strip */}
            <div className="relative z-10 mt-8 pt-5 border-t border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex items-end gap-[4px] h-5">
                  {[0, 0.2, 0.4, 0.15, 0.35].map((delay, i) => (
                    <span
                      key={i}
                      className={`w-[4px] h-full ${isAnimated ? 'animate-mlbb-bar' : ''}`}
                      style={{
                        backgroundColor: i % 2 === 0 ? warnHex : primary,
                        animationDelay: `${delay}s`
                      }}
                    />
                  ))}
                </div>
                <span className="font-mono text-[12px] font-extrabold uppercase tracking-[0.24em] text-white/75">
                  BROADCAST FEED NORMAL · REFEREE ON STANDBY
                </span>
              </div>
              <span className="font-mono text-[12px] font-bold uppercase tracking-[0.2em] text-amber-300/80">
                ESPORT.SMKKG2.SCH.ID
              </span>
            </div>
          </div>

          {/* RIGHT 5 COLS: FROZEN MATCHUP TELEMETRY */}
          <div className="col-span-5 bg-black/82 border border-white/15 p-[42px] flex flex-col justify-between shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-white/12">
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-white/45">
                  PAUSED MATCHUP
                </div>
                <div className="font-display text-[32px] font-black uppercase tracking-[0.05em] text-white leading-none mt-1">
                  {matchLabel}
                </div>
              </div>
              <span
                className="px-3.5 py-1.5 font-mono text-[12px] font-black uppercase tracking-[0.2em] border"
                style={{ borderColor: `${accent}66`, color: accent, backgroundColor: `${accent}16` }}
              >
                BO {bestOf}
              </span>
            </div>

            {/* Blue Side Frozen Plate */}
            <div className="my-auto space-y-4 py-4">
              <div className="flex items-center justify-between gap-4 px-6 py-5 bg-white/[0.03] border border-white/10">
                <div className="flex items-center gap-4 min-w-0">
                  {teams.blue.logo && (
                    <img
                      src={teams.blue.logo}
                      alt={teams.blue.name}
                      className="w-14 h-14 object-contain shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] font-black uppercase tracking-[0.24em]" style={{ color: blue }}>
                      BLUE SIDE
                    </div>
                    <div className="font-display text-[38px] font-black uppercase text-white leading-none truncate mt-1">
                      {teams.blue.name || 'BLUE TEAM'}
                    </div>
                  </div>
                </div>
                <span className="font-display text-[62px] font-black leading-none tabular-nums text-white">
                  {teams.blue.score ?? 0}
                </span>
              </div>

              {/* Center Paused Divider */}
              <div className="flex items-center gap-4">
                <span className="flex-1 h-[1px] bg-white/15" />
                <span className="px-4 py-1 bg-amber-400/15 border border-amber-400/45 font-mono text-[11px] font-black uppercase tracking-[0.28em] text-amber-300">
                  MATCH ON HOLD
                </span>
                <span className="flex-1 h-[1px] bg-white/15" />
              </div>

              {/* Red Side Frozen Plate */}
              <div className="flex items-center justify-between gap-4 px-6 py-5 bg-white/[0.03] border border-white/10">
                <div className="flex items-center gap-4 min-w-0">
                  {teams.red.logo && (
                    <img
                      src={teams.red.logo}
                      alt={teams.red.name}
                      className="w-14 h-14 object-contain shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] font-black uppercase tracking-[0.24em]" style={{ color: red }}>
                      RED SIDE
                    </div>
                    <div className="font-display text-[38px] font-black uppercase text-white leading-none truncate mt-1">
                      {teams.red.name || 'RED TEAM'}
                    </div>
                  </div>
                </div>
                <span className="font-display text-[62px] font-black leading-none tabular-nums text-white">
                  {teams.red.score ?? 0}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.22em] text-white/50">
              <span>KG2 ESPORTS STUDIO</span>
              <span>SMK KARYA GUNA 2 BEKASI</span>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM CONTINUOUS HAZARD TICKER */}
      <div
        className="relative z-30 h-[44px] w-full bg-[#040806] border-t-2 flex items-center overflow-hidden"
        style={{ borderColor: `${warnHex}99` }}
      >
        <div
          className={`flex items-center gap-10 whitespace-nowrap font-mono text-[13px] font-extrabold uppercase tracking-[0.24em] text-white/85 ${
            isAnimated ? 'animate-broadcast-ticker' : ''
          }`}
        >
          {[...pauseTicker, ...pauseTicker, ...pauseTicker, ...pauseTicker].map((txt, idx) => (
            <React.Fragment key={idx}>
              <span style={{ color: idx % 2 === 0 ? warnHex : primary }}>▲</span>
              <span>{txt}</span>
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
 * 4. BREAK / BE RIGHT BACK SCENE (Editorial Lounge Intermission Split)
 * ========================================================================= */
export function BreakBrbScene({ state, now }) {
  const { teams, match, theme, broadcast } = state;
  const { bg, bgMid, primary, accent, blue, red } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match);
  const isAnimated = theme?.animateOverlay !== false;
  const cfg = broadcast?.brb || {};

  const totalSec = Math.max(
    1,
    Number(broadcast?.openingCountdownDurationSec) ||
      (Number(broadcast?.openingCountdownMinutes) || 5) * 60
  );
  const pausedSec =
    broadcast?.openingCountdownPausedSec !== undefined &&
    broadcast?.openingCountdownPausedSec !== null
      ? Math.max(0, Number(broadcast.openingCountdownPausedSec))
      : null;

  let remainingSec = totalSec;
  let running = false;
  if (broadcast?.openingCountdownEndsAt) {
    remainingSec = Math.max(0, Math.ceil((broadcast.openingCountdownEndsAt - now) / 1000));
    running = remainingSec > 0;
  } else if (pausedSec !== null) {
    remainingSec = pausedSec;
  }
  const clockStr = `${String(Math.floor(remainingSec / 60)).padStart(2, '0')}:${String(
    remainingSec % 60
  ).padStart(2, '0')}`;
  const pct = Math.max(0, Math.min(100, (remainingSec / totalSec) * 100));

  const tournamentName = match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE';
  const matchLabel = match?.matchLabel || 'LIVE MATCH';
  const bestOf = Number(match?.bestOf) || 3;
  const brbTicker = [
    cfg.title || 'BE RIGHT BACK',
    cfg.subtitle || 'ISTIRAHAT ANTAR PERTANDINGAN',
    `UP NEXT: ${teams.blue.name || 'BLUE'} VS ${teams.red.name || 'RED'} · BO${bestOf}`,
    tournamentName,
    'ESPORT SMK KARYA GUNA 2 BEKASI'
  ];

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none flex flex-col justify-between animate-scene-enter"
      style={{ backgroundColor: bg }}
    >
      {/* MAIN ASYMMETRIC INTERMISSION STAGE: LEFT 52% EDITORIAL LOUNGE | RIGHT 48% FULL-BLEED 4K ART */}
      <div className="relative flex-1 flex min-h-0">
        {/* ==================== LEFT 52%: EDITORIAL INTERMISSION COMMAND ==================== */}
        <div
          className="relative w-[1000px] shrink-0 h-full flex flex-col justify-between pl-[72px] pr-[60px] py-[46px] z-20"
          style={{
            background: `linear-gradient(135deg, #050a08 0%, ${bg} 56%, ${bgMid} 100%)`,
            borderRight: `3px solid ${accent}aa`,
            boxShadow: '28px 0 84px rgba(0,0,0,0.9)'
          }}
        >
          {/* Subtle Drifting Grid */}
          <div
            className={`pointer-events-none absolute inset-0 opacity-[0.05] ${
              isAnimated ? 'animate-mlbb-grid' : ''
            }`}
            style={{
              backgroundImage: `linear-gradient(${primary}66 1px, transparent 1px), linear-gradient(90deg, ${accent}55 1px, transparent 1px)`,
              backgroundSize: '56px 56px'
            }}
          />

          {/* TOP: TOURNAMENT LOGO + INTERMISSION SIGNAL */}
          <div className="relative z-10 flex items-center justify-between gap-4">
            <img
              src={tournamentLogo}
              alt="Tournament"
              className="h-[62px] max-w-[240px] w-auto object-contain drop-shadow-[0_8px_20px_rgba(0,0,0,0.85)]"
            />
            <div className="inline-flex items-center gap-3 px-4 py-2 bg-black/75 border border-white/15">
              <div className="flex items-end gap-[3px] h-4">
                {[0, 0.22, 0.4, 0.14, 0.3].map((d, i) => (
                  <span
                    key={i}
                    className={`w-[3px] h-full ${isAnimated ? 'animate-mlbb-bar' : ''}`}
                    style={{
                      backgroundColor: i % 2 === 0 ? primary : accent,
                      animationDelay: `${d}s`
                    }}
                  />
                ))}
              </div>
              <span
                className="font-mono text-[11px] font-black uppercase tracking-[0.24em]"
                style={{ color: accent }}
              >
                INTERMISSION
              </span>
            </div>
          </div>

          {/* CENTER: EYEBROW + GIANT HEADLINE + ARCHITECTURAL COUNTDOWN */}
          <div className="relative z-10 my-auto py-4 space-y-5">
            <div className="inline-flex items-center gap-3">
              <Coffee className="w-5 h-5" style={{ color: primary }} />
              <span className="w-8 h-[2px]" style={{ backgroundColor: primary }} />
              <span
                className="font-mono text-[14px] font-black uppercase tracking-[0.28em]"
                style={{ color: primary }}
              >
                {cfg.subtitle || 'ISTIRAHAT ANTAR PERTANDINGAN'}
              </span>
            </div>

            <h1
              className="font-display text-[138px] font-black uppercase tracking-[0.03em] leading-[0.84]"
              style={{
                backgroundImage: `linear-gradient(180deg, #fffaf0 0%, ${accent} 58%, #8e6f32 100%)`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: 'drop-shadow(0 12px 32px rgba(0,0,0,0.9))'
              }}
            >
              {cfg.title || 'BE RIGHT BACK'}
            </h1>

            {/* Countdown Monolith Card */}
            <div className="relative px-8 py-6 bg-black/78 border border-white/12 overflow-hidden shadow-2xl">
              {isAnimated && (
                <div
                  className="pointer-events-none absolute inset-y-0 w-[160px] animate-card-sheen"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${primary}38, transparent)`
                  }}
                />
              )}
              <div className="relative z-10 flex items-end justify-between gap-6">
                <div>
                  <div
                    className="font-editorial italic text-[32px] leading-none"
                    style={{ color: primary }}
                  >
                    {running ? 'Kembali mengudara dalam' : 'Jeda siaran sementara'}
                  </div>
                  <div className="font-mono text-[12px] font-extrabold uppercase tracking-[0.22em] text-white/60 mt-2">
                    {tournamentName} · {matchLabel}
                  </div>
                </div>
                <div
                  className="font-display text-[92px] font-black leading-[0.8] tracking-[0.04em] text-white tabular-nums"
                  style={{ textShadow: `0 8px 28px ${primary}44` }}
                >
                  {clockStr}
                </div>
              </div>
              <div className="relative z-10 w-full h-[5px] bg-white/12 mt-5 overflow-hidden">
                <div
                  className="h-full transition-all duration-500"
                  style={{
                    width: `${pct}%`,
                    background: `linear-gradient(90deg, ${primary}, ${accent})`
                  }}
                />
              </div>
            </div>

            {/* UP NEXT MATCHUP DOCK */}
            <div className="bg-black/70 border border-white/12">
              <div className="px-5 py-2 bg-white/[0.04] border-b border-white/10 flex items-center justify-between font-mono text-[11px] font-black uppercase tracking-[0.24em]">
                <span style={{ color: accent }}>UP NEXT MATCHUP</span>
                <span className="text-white/60">
                  {matchLabel} · BO {bestOf}
                </span>
              </div>
              <div className="grid grid-cols-11 items-center gap-3 px-5 py-4">
                <div className="col-span-5 flex items-center gap-3 min-w-0">
                  {teams.blue.logo && (
                    <img
                      src={teams.blue.logo}
                      alt={teams.blue.name}
                      className="w-11 h-11 object-contain shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="font-mono text-[9.5px] font-bold uppercase tracking-[0.2em]" style={{ color: blue }}>
                      BLUE SIDE
                    </div>
                    <div className="font-display text-[32px] font-black uppercase text-white leading-none truncate mt-0.5">
                      {teams.blue.name || 'BLUE TEAM'}
                    </div>
                  </div>
                </div>

                <div className="col-span-1 text-center">
                  <span className="font-display text-[34px] font-black italic" style={{ color: accent }}>
                    VS
                  </span>
                </div>

                <div className="col-span-5 flex items-center justify-end gap-3 min-w-0 text-right">
                  <div className="min-w-0">
                    <div className="font-mono text-[9.5px] font-bold uppercase tracking-[0.2em]" style={{ color: red }}>
                      RED SIDE
                    </div>
                    <div className="font-display text-[32px] font-black uppercase text-white leading-none truncate mt-0.5">
                      {teams.red.name || 'RED TEAM'}
                    </div>
                  </div>
                  {teams.red.logo && (
                    <img
                      src={teams.red.logo}
                      alt={teams.red.name}
                      className="w-11 h-11 object-contain shrink-0"
                    />
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* BOTTOM: KG2 ESPORTS IDENTITY */}
          <div className="relative z-10 flex items-center justify-between pt-4 border-t border-white/10">
            <div className="flex items-center gap-3.5">
              <img src={esportsLogo} alt="KG2 Esports" className="h-[38px] w-auto object-contain" />
              <div>
                <div className="font-display text-[22px] font-black uppercase tracking-[0.1em] text-white leading-none">
                  KG2 ESPORTS
                </div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-white/55 mt-1">
                  ESPORT SMK KARYA GUNA 2 BEKASI
                </div>
              </div>
            </div>
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.22em]" style={{ color: primary }}>
              ESPORT.SMKKG2.SCH.ID
            </span>
          </div>
        </div>

        {/* ==================== RIGHT 48%: FULL-BLEED 4K HERO CANVAS (CICI) ==================== */}
        <div
          className="relative flex-1 h-full overflow-hidden"
          style={{
            background: `radial-gradient(ellipse 90% 80% at 58% 36%, ${primary}38 0%, ${bgMid} 56%, ${bg} 100%)`
          }}
        >
          <img
            src="/heroes/splash/123-cici.jpg"
            alt="MLBB Cici"
            className={`w-full h-full object-cover object-center ${
              isAnimated ? 'animate-ken-burns' : ''
            }`}
            style={{ objectPosition: '54% 18%', filter: 'contrast(1.08) saturate(1.08)' }}
          />

          {/* Subtle Editorial Rim Wash & Edge Vignette */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(4,9,7,0.55) 0%, transparent 22%), linear-gradient(180deg, rgba(4,9,7,0.6) 0%, transparent 24%, rgba(4,9,7,0.9) 100%)'
            }}
          />

          {/* Diagonal Accent Vectors */}
          <svg
            viewBox="0 0 920 1036"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-35"
            fill="none"
          >
            <polyline points="920,120 650,0 810,340" stroke={accent} strokeWidth="5" />
            <polyline points="0,840 180,1036" stroke={primary} strokeWidth="4" />
          </svg>

          {/* Rising Embers */}
          {isAnimated &&
            SHOWCASE_EMBERS.slice(0, 6).map((e, i) => (
              <span
                key={i}
                className="pointer-events-none absolute animate-mlbb-ember"
                style={{
                  left: e.left,
                  bottom: e.bottom,
                  width: `${e.size}px`,
                  height: `${e.size}px`,
                  backgroundColor: i % 2 === 0 ? primary : accent,
                  boxShadow: `0 0 14px ${i % 2 === 0 ? primary : accent}`,
                  animationDelay: e.delay,
                  animationDuration: e.dur
                }}
              />
            ))}

          {/* Top-Right Status Badge */}
          <div className="absolute top-9 right-10 z-20 flex items-center gap-3 bg-black/80 border border-white/15 px-5 py-2.5">
            <span className="w-2.5 h-2.5 animate-pulse" style={{ backgroundColor: primary }} />
            <span className="font-mono text-[12px] font-extrabold uppercase tracking-[0.22em] text-white/90">
              STAY TUNED · LIVE SOON
            </span>
          </div>

          {/* Bottom-Right Editorial Lounge Card */}
          <div
            className="absolute bottom-9 right-10 z-20 bg-black/82 border px-7 py-4 text-right shadow-2xl"
            style={{ borderColor: `${accent}77` }}
          >
            <div
              className="font-mono text-[10px] font-black uppercase tracking-[0.28em]"
              style={{ color: accent }}
            >
              BROADCAST INTERMISSION
            </div>
            <div className="font-display text-[42px] font-black uppercase tracking-[0.04em] text-white leading-none mt-1">
              {matchLabel} · BO{bestOf}
            </div>
          </div>
        </div>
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
          {[...brbTicker, ...brbTicker, ...brbTicker, ...brbTicker].map((txt, idx) => (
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

/* =========================================================================
 * 5. CLOSING / THANKS FOR WATCHING SCENE (Kinetic Motion Graphic Sign-Off)
 * ========================================================================= */
export function ClosingScene({ state }) {
  const { match, theme, broadcast } = state;
  const { bgMid, primary, accent } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match);
  const isAnimated = theme?.animateOverlay !== false;
  const cfg = broadcast?.closing || {};

  const title = (cfg.title || 'THANKS FOR WATCHING').toUpperCase();
  const subtitle = (cfg.subtitle || 'SAMPAI JUMPA DI PERTANDINGAN BERIKUTNYA').toUpperCase();
  const socials = (cfg.socials || '@KG2ESPORTS · YOUTUBE · INSTAGRAM · TIKTOK').toUpperCase();
  const tournamentName = (match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE').toUpperCase();
  const yearStr = String(new Date().getFullYear());

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none flex flex-col justify-between animate-scene-enter"
      style={{ backgroundColor: '#030605' }}
    >
      {/* DEEP VOLUMETRIC MOTION GRAPHIC BACKDROP */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background: `radial-gradient(ellipse 64% 68% at 24% 48%, ${primary}4e 0%, transparent 62%), radial-gradient(ellipse 64% 68% at 76% 52%, ${accent}3a 0%, transparent 62%), radial-gradient(ellipse 90% 90% at 50% 50%, ${bgMid} 0%, #030605 78%)`
        }}
      />

      {/* ULTRA-SUBTLE FULL-BLEED MLBB TEXTURE */}
      <div className="pointer-events-none absolute inset-0 z-[1] overflow-hidden opacity-[0.1]">
        <img
          src="/heroes/splash/121-ixia.jpg"
          alt=""
          className={`w-full h-full object-cover object-center ${
            isAnimated ? 'animate-ken-burns' : ''
          }`}
          style={{ filter: 'grayscale(0.75) contrast(1.35) brightness(0.65)' }}
        />
      </div>

      {/* GIANT KINETIC "THANK YOU" TYPOGRAPHY WALL */}
      <div className="pointer-events-none absolute inset-0 z-[2] flex items-center justify-center overflow-hidden">
        <div
          className={`font-display font-black uppercase whitespace-nowrap leading-[0.72] tracking-[-0.04em] select-none ${
            isAnimated ? 'animate-ambient-breath' : ''
          }`}
          style={{
            fontSize: '580px',
            transform: 'scaleY(1.44)',
            backgroundImage: `linear-gradient(125deg, ${primary}70 0%, ${primary}1c 28%, ${accent}58 54%, ${primary}22 76%, ${primary}70 100%)`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}
        >
          THANKYOU
        </div>
      </div>

      {/* CENTER RADIAL DARKENING */}
      <div
        className="pointer-events-none absolute inset-0 z-[3]"
        style={{
          background:
            'radial-gradient(ellipse 56% 56% at 50% 50%, rgba(3,7,5,0.84) 0%, rgba(3,7,5,0.46) 56%, rgba(3,7,5,0.88) 100%)'
        }}
      />

      {/* WIREFRAME & CROSSHAIR NODES */}
      <div className="pointer-events-none absolute inset-0 z-[4]">
        <div
          className="absolute left-[310px] top-[205px] w-[300px] h-[270px] border"
          style={{ borderColor: `${primary}55` }}
        >
          <span className="absolute -top-[4px] -left-[4px] w-2 h-2" style={{ backgroundColor: primary }} />
          <span className="absolute -bottom-[4px] -right-[4px] w-2 h-2" style={{ backgroundColor: accent }} />
        </div>
        <div
          className="absolute right-[310px] bottom-[210px] w-[280px] h-[240px] border"
          style={{ borderColor: `${accent}55` }}
        >
          <span className="absolute -top-[4px] -right-[4px] w-2 h-2" style={{ backgroundColor: accent }} />
          <span className="absolute -bottom-[4px] -left-[4px] w-2 h-2" style={{ backgroundColor: primary }} />
        </div>
        <span className="absolute left-[64px] top-1/2 -translate-y-1/2 font-mono text-[26px] font-light text-white/55">+</span>
        <span className="absolute right-[64px] top-1/2 -translate-y-1/2 font-mono text-[26px] font-light text-white/55">+</span>
        {isAnimated && (
          <div
            className="absolute inset-x-0 h-[120px] opacity-18 animate-mlbb-scan"
            style={{
              background: `linear-gradient(180deg, transparent, ${primary}88, transparent)`
            }}
          />
        )}
      </div>

      {/* TOP MOTION GRAPHIC CHEVRON BAR */}
      <div className="relative z-20 h-[52px] w-full flex items-center justify-between px-[36px] bg-black/75 border-b border-white/10">
        <div className="flex-1 h-[10px]" style={{ backgroundColor: primary }} />
        <div className="px-6 flex items-center gap-4 font-mono text-[15px] font-black uppercase tracking-[0.28em]">
          <span style={{ color: primary }}>««««</span>
          <span className="text-white">END OF BROADCAST · {tournamentName}</span>
          <span style={{ color: accent }}>»»»»</span>
        </div>
        <div className="flex-1 h-[10px]" style={{ backgroundColor: accent }} />
      </div>

      {/* MAIN SIGN-OFF STAGE */}
      <div className="relative z-20 flex-1 flex flex-col items-center justify-between px-[90px] py-[44px]">
        <div className="text-center font-mono text-[12px] font-bold uppercase tracking-[0.34em] leading-[1.45] text-white/75">
          <div>KG2 ESPORTS BROADCAST</div>
          <div style={{ color: primary }}>SMK KARYA GUNA 2 BEKASI · {yearStr}</div>
        </div>

        {/* Left & Right Floating Emblem Anchors */}
        <div className="pointer-events-none absolute left-[84px] top-1/2 -translate-y-1/2 flex flex-col items-start gap-4">
          <img
            src={esportsLogo}
            alt="KG2 Esports"
            className={`h-[94px] w-auto object-contain ${isAnimated ? 'animate-logo-float' : ''}`}
          />
          <div className="font-mono text-[10px] font-extrabold uppercase tracking-[0.24em] text-white/55 space-y-1">
            <div>:: {yearStr}</div>
            <div style={{ color: primary }}>:: SIGN OFF</div>
          </div>
        </div>

        <div className="pointer-events-none absolute right-[84px] top-1/2 -translate-y-1/2 flex flex-col items-end gap-4 text-right">
          <img
            src={tournamentLogo}
            alt="Tournament"
            className={`h-[84px] max-w-[200px] w-auto object-contain ${isAnimated ? 'animate-logo-float' : ''}`}
            style={{ animationDelay: '1.2s' }}
          />
          <div className="font-mono text-[10px] font-extrabold uppercase tracking-[0.24em] text-white/55 space-y-1">
            <div>SEE YOU ::</div>
            <div style={{ color: accent }}>NEXT MATCH ::</div>
          </div>
        </div>

        {/* CENTER SIGN-OFF LOCKUP */}
        <div className="my-auto flex flex-col items-center text-center relative">
          <div className="w-[1060px] flex items-center justify-between font-mono text-[18px] font-black uppercase tracking-[0.26em] mb-1">
            <span style={{ color: primary }}>{yearStr}</span>
            <span className="text-white/90 tracking-[0.36em] text-[20px] font-semibold">
              OFFICIAL LIVE STREAM
            </span>
            <span style={{ color: accent }}>GGWP</span>
          </div>

          <div className="relative inline-flex items-center justify-center">
            <h1
              className="font-display font-black uppercase tracking-[-0.01em] leading-[0.82] text-white"
              style={{
                fontSize: title.length > 16 ? '164px' : '212px',
                textShadow: `0 18px 50px rgba(0,0,0,0.95), 0 0 42px ${primary}33`
              }}
            >
              {title}
            </h1>
            <span
              className="pointer-events-none absolute -bottom-[30px] right-[10px] font-editorial italic text-[94px] leading-none"
              style={{
                color: accent,
                textShadow: `0 8px 28px rgba(0,0,0,0.96)`,
                transform: 'rotate(-5deg)'
              }}
            >
              See You Soon
            </span>
          </div>

          <div className="mt-12 font-mono text-[18px] font-extrabold uppercase tracking-[0.26em] text-white/85">
            {subtitle}
          </div>

          <div className="mt-5 px-8 py-2.5 bg-black/75 border border-white/15 font-mono text-[14px] font-bold uppercase tracking-[0.24em] text-white/80">
            {socials}
          </div>

          <div
            className="mt-5 px-8 py-2.5 rounded-full bg-black/80 border font-mono text-[15px] font-black uppercase tracking-[0.22em] text-white"
            style={{ borderColor: `${primary}88`, boxShadow: `0 0 28px ${primary}28` }}
          >
            ESPORT.SMKKG2.SCH.ID
          </div>
        </div>

        <div className="w-full flex items-end justify-between font-mono text-[12px] font-bold uppercase tracking-[0.24em] text-white/55">
          <div>
            <div>KG2 ESPORTS</div>
            <div style={{ color: primary }}>SMK KARYA GUNA 2 BEKASI</div>
          </div>
          <div className="text-right">
            <div>STREAM ENDED</div>
            <div style={{ color: accent }}>THANK YOU</div>
          </div>
        </div>
      </div>

      {/* BOTTOM ANIMATED CHEVRON MARQUEE BAR */}
      <div className="relative z-30 h-[48px] w-full bg-black/85 border-t border-white/10 flex items-center overflow-hidden">
        <div
          className={`flex items-center gap-6 whitespace-nowrap font-mono text-[15px] font-black uppercase tracking-[0.28em] ${
            isAnimated ? 'animate-broadcast-ticker' : ''
          }`}
        >
          {Array.from({ length: 8 }, (_, idx) => (
            <React.Fragment key={idx}>
              <span style={{ color: primary }}>»»»»»»</span>
              <span className="text-white">{title}</span>
              <span style={{ color: accent }}>««««««</span>
              <span className="text-white/85">ESPORT.SMKKG2.SCH.ID</span>
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * 6. KG2 ESPORTS SHOWCASE — CINEMATIC HEROIC ARENA (INSPIRED BY MVP & GRAND FINAL DNA)
 * Distinct full-bleed symmetric showcase (NOT a 3-column pillar):
 * Dual opposing 4K MLBB heroes (Aamon left, Benedetta right) framed by gold geometric chevrons,
 * giant breathing hollow watermark, floating monumental KG2 Esports emblem, metallic gold title,
 * bold "ESPORT SMK KARYA GUNA 2 BEKASI" ribbon, rising embers, and continuous bottom ticker.
 */
const SHOWCASE_EMBERS = [
  { left: '8%', bottom: '8%', size: 8, delay: '0s', dur: '5.2s' },
  { left: '19%', bottom: '18%', size: 6, delay: '1.1s', dur: '6.0s' },
  { left: '31%', bottom: '6%', size: 10, delay: '2.2s', dur: '4.9s' },
  { left: '46%', bottom: '12%', size: 7, delay: '0.6s', dur: '5.5s' },
  { left: '58%', bottom: '9%', size: 9, delay: '1.8s', dur: '5.1s' },
  { left: '72%', bottom: '16%', size: 6, delay: '2.9s', dur: '5.8s' },
  { left: '84%', bottom: '7%', size: 9, delay: '0.4s', dur: '4.7s' },
  { left: '93%', bottom: '14%', size: 7, delay: '2.1s', dur: '5.6s' }
];

export function BrandSplashScene({ state }) {
  const { match, theme, broadcast } = state;
  const { bg, bgMid, primary, accent } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match);
  const isAnimated = theme?.animateOverlay !== false;
  const cfg = broadcast?.brandSplash || {};

  const mainTitle = (cfg.title || 'KG2 ESPORTS').toUpperCase();
  const schoolSubtitle = (cfg.subtitle || 'ESPORT SMK KARYA GUNA 2 BEKASI').toUpperCase();
  const leftBadge = (cfg.badgeLeft || 'OFFICIAL BROADCAST').toUpperCase();
  const leftTag = (cfg.badgeTag || 'KIL S1').toUpperCase();
  const tournamentName = (match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE').toUpperCase();
  const yearStr = String(new Date().getFullYear());

  // Motion-graphic loop: elements fly in (staggered), hold, then fly out, and replay.
  const [phase, setPhase] = useState('in');
  useEffect(() => {
    if (!isAnimated) return undefined;
    const t = setTimeout(() => setPhase((p) => (p === 'in' ? 'out' : 'in')), phase === 'in' ? 9000 : 1600);
    return () => clearTimeout(t);
  }, [phase, isAnimated]);
  const d = (inSec, outSec = 0) => ({ '--d': `${inSec}s`, '--o': `${outSec}s` });

  return (
    <div
      data-phase={isAnimated ? phase : undefined}
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none flex flex-col justify-between animate-scene-enter"
      style={{ backgroundColor: '#030605' }}
    >
      {/* ==================== DEEP VOLUMETRIC MOTION GRAPHIC BACKDROP ==================== */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background: `radial-gradient(ellipse 64% 68% at 24% 48%, ${primary}55 0%, transparent 62%), radial-gradient(ellipse 64% 68% at 76% 52%, ${accent}38 0%, transparent 62%), radial-gradient(ellipse 90% 90% at 50% 50%, ${bgMid} 0%, #030605 78%)`
        }}
      />

      {/* ULTRA-SUBTLE FULL-BLEED MLBB ARENA TEXTURE (ZERO BOX EDGES) */}
      <div className="pointer-events-none absolute inset-0 z-[1] overflow-hidden opacity-[0.11]">
        <img
          src="/heroes/splash/122-nolan.jpg"
          alt=""
          className={`w-full h-full object-cover object-center ${
            isAnimated ? 'animate-ken-burns' : ''
          }`}
          style={{ filter: 'grayscale(0.8) contrast(1.4) brightness(0.65)' }}
        />
      </div>

      {/* GIANT FULL-HEIGHT KINETIC TYPOGRAPHY WALL (REF 1 SIGNATURE: "VISUALS" STYLE IN KG2 EMERALD) */}
      <div className="pointer-events-none absolute inset-0 z-[2] flex items-center justify-center overflow-hidden">
        <div
          className={`font-display font-black uppercase whitespace-nowrap leading-[0.72] tracking-[-0.04em] select-none ${
            isAnimated ? 'animate-ambient-breath' : ''
          }`}
          style={{
            fontSize: '720px',
            transform: 'scaleY(1.48)',
            backgroundImage: `linear-gradient(125deg, ${primary}75 0%, ${primary}22 26%, ${accent}58 50%, ${primary}28 74%, ${primary}70 100%)`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: `drop-shadow(0 0 60px ${primary}38)`
          }}
        >
          KG2MLBB
        </div>
      </div>

      {/* SOFT CENTER RADIAL DARKENING FOR RAZOR-SHARP MOTION GRAPHIC CONTRAST */}
      <div
        className="pointer-events-none absolute inset-0 z-[3]"
        style={{
          background:
            'radial-gradient(ellipse 56% 56% at 50% 50%, rgba(3,7,5,0.82) 0%, rgba(3,7,5,0.45) 56%, rgba(3,7,5,0.86) 100%)'
        }}
      />

      {/* CONTINUOUS AMBIENT MOTION: ROTATING RINGS, RISING PARTICLES, SLIDING LIGHT LINES */}
      {isAnimated && (
        <div className="pointer-events-none absolute inset-0 z-[3] overflow-hidden">
          <div className="mg-ring" style={{ width: 980, height: 980, border: `2px dashed ${primary}40` }} />
          <div className="mg-ring mg-ring-rev" style={{ width: 760, height: 760, border: `1px solid ${accent}38`, borderTopColor: accent, borderBottomColor: 'transparent' }} />
          <div className="mg-ring" style={{ width: 1240, height: 1240, border: `1px dotted ${primary}2e`, animationDuration: '70s' }} />
          {SHOWCASE_EMBERS.concat(SHOWCASE_EMBERS.map((e, i) => ({ ...e, left: `${(parseFloat(e.left) + 5 + i * 2) % 98}%`, delay: `${parseFloat(e.delay) + 3}s`, size: e.size - 2 }))).map((e, i) => (
            <span
              key={i}
              className="mg-rise absolute"
              style={{ left: e.left, bottom: e.bottom, width: e.size, height: e.size, backgroundColor: i % 2 ? accent : primary, boxShadow: `0 0 12px ${i % 2 ? accent : primary}`, animationDelay: e.delay, animationDuration: e.dur }}
            />
          ))}
          <div className="absolute left-0 top-[132px] h-[2px] w-[22%] overflow-hidden"><div className="mg-slide h-full w-full" style={{ background: `linear-gradient(90deg, transparent, ${primary}, transparent)` }} /></div>
          <div className="absolute right-0 bottom-[132px] h-[2px] w-[22%] overflow-hidden"><div className="mg-slide-rev h-full w-full" style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }} /></div>
          <div className="absolute left-0 right-0 bottom-[70px] overflow-hidden opacity-[0.09]">
            <div className="mg-marquee-rev flex whitespace-nowrap font-display font-black uppercase text-[120px] leading-none" style={{ width: '200%', color: 'transparent', WebkitTextStroke: '2px #ffffff' }}>
              {Array.from({ length: 8 }, () => mainTitle).join('  ·  ')}
            </div>
          </div>
        </div>
      )}

      {/* ARCHITECTURAL MOTION GRAPHIC WIREFRAME BOXES & CROSSHAIR NODES (REF 2 SIGNATURE) */}
      <div className="pointer-events-none absolute inset-0 z-[4]">
        {/* Floating Offset Wireframe Rectangles */}
        <div
          className="mg-pop absolute left-[310px] top-[205px] w-[310px] h-[290px] border"
          style={{ borderColor: `${primary}66`, ...d(0.35, 0.1) }}
        >
          <span className="mg-box-breath absolute inset-[10px] border" style={{ borderColor: `${primary}55` }} />
          <span className="absolute -top-[4px] -left-[4px] w-2 h-2 mg-pulse" style={{ backgroundColor: primary }} />
          <span className="absolute -top-[4px] -right-[4px] w-2 h-2 mg-pulse" style={{ backgroundColor: accent, animationDelay: '0.6s' }} />
          <span className="absolute -bottom-[4px] -left-[4px] w-2 h-2" style={{ backgroundColor: accent }} />
          <span className="absolute -bottom-[4px] -right-[4px] w-2 h-2" style={{ backgroundColor: primary }} />
        </div>
        <div
          className="mg-pop absolute right-[310px] bottom-[210px] w-[280px] h-[250px] border"
          style={{ borderColor: `${accent}55`, ...d(0.5, 0.1) }}
        >
          <span className="absolute -top-[4px] -left-[4px] w-2 h-2" style={{ backgroundColor: accent }} />
          <span className="absolute -bottom-[4px] -right-[4px] w-2 h-2" style={{ backgroundColor: primary }} />
        </div>

        {/* Precision Edge Crosshairs (+) */}
        <span className="mg-blink absolute left-[64px] top-1/2 -translate-y-1/2 font-mono text-[26px] font-light text-white/55" style={{ animationDelay: '0.4s' }}>+</span>
        <span className="mg-blink absolute right-[64px] top-1/2 -translate-y-1/2 font-mono text-[26px] font-light text-white/55" style={{ animationDelay: '1.1s' }}>+</span>
        <span className="mg-blink absolute left-[220px] top-[210px] font-mono text-[18px] text-white/35" style={{ animationDelay: '0.3s' }}>+</span>
        <span className="mg-blink absolute right-[220px] top-[210px] font-mono text-[18px] text-white/35" style={{ animationDelay: '1.0s' }}>+</span>
        <span className="mg-blink absolute left-[220px] bottom-[210px] font-mono text-[18px] text-white/35" style={{ animationDelay: '0.4s' }}>+</span>
        <span className="mg-blink absolute right-[220px] bottom-[210px] font-mono text-[18px] text-white/35" style={{ animationDelay: '1.1s' }}>+</span>

        {/* Scanning Horizontal Light Pulse */}
        {isAnimated && (
          <div
            className="absolute inset-x-0 h-[120px] opacity-18 animate-mlbb-scan"
            style={{
              background: `linear-gradient(180deg, transparent, ${primary}88, transparent)`
            }}
          />
        )}
      </div>

      {/* ==================== TOP MOTION GRAPHIC CHEVRON BAR (REF 2 SIGNATURE) ==================== */}
      <div className="mg-down relative z-20 h-[52px] w-full flex items-center justify-between px-[36px] bg-black/75 border-b border-white/10" style={d(0.05, 0.4)}>
        <div className="mg-line-l flex-1 h-[10px]" style={{ backgroundColor: primary, ...d(0.45, 0.2) }} />
        <div className="px-6 flex items-center gap-4 font-mono text-[16px] font-black uppercase tracking-[0.28em]">
          <span style={{ color: primary }}>««««</span>
          <span className="text-white">MAKE SOME NOISE · {leftBadge}</span>
          <span style={{ color: accent }}>»»»»</span>
        </div>
        <div className="mg-line-r flex-1 h-[10px]" style={{ backgroundColor: accent, ...d(0.45, 0.2) }} />
      </div>

      {/* ==================== MAIN MOTION GRAPHIC STAGE ==================== */}
      <div className="relative z-20 flex-1 flex flex-col items-center justify-between px-[90px] py-[44px]">
        {/* Top Centered Micro Stack (Ref 1 Top Center) */}
        <div className="mg-up text-center font-mono text-[12px] font-bold uppercase tracking-[0.34em] leading-[1.45] text-white/75" style={d(0.6, 0.3)}>
          <div>SMK KARYA GUNA 2</div>
          <div style={{ color: primary }}>BEKASI · {yearStr}</div>
          <div>MOBILE LEGENDS ARENA</div>
        </div>

        {/* Left & Right Floating Emblem Telemetry Anchors (Ref 2 Left/Right Sides) */}
        <div className="mg-left pointer-events-none absolute left-[84px] top-1/2 -translate-y-1/2 flex flex-col items-start gap-4" style={d(0.7, 0.2)}>
          <img
            src={esportsLogo}
            alt="KG2 Esports"
            className={`h-[96px] w-auto object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.9)] ${
              isAnimated ? 'animate-logo-float' : ''
            }`}
          />
          <div className="font-mono text-[10px] font-extrabold uppercase tracking-[0.24em] text-white/55 space-y-1">
            <div>:: {yearStr}</div>
            <div style={{ color: primary }}>:: {leftTag}</div>
            <div>:: MLBB ARENA</div>
          </div>
        </div>

        <div className="mg-right pointer-events-none absolute right-[84px] top-1/2 -translate-y-1/2 flex flex-col items-end gap-4 text-right" style={d(0.8, 0.2)}>
          <img
            src={tournamentLogo}
            alt="Tournament Logo"
            className={`h-[86px] max-w-[200px] w-auto object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.9)] ${
              isAnimated ? 'animate-logo-float' : ''
            }`}
            style={{ animationDelay: '1.2s' }}
          />
          <div className="font-mono text-[10px] font-extrabold uppercase tracking-[0.24em] text-white/55 space-y-1">
            <div>{yearStr} ::</div>
            <div style={{ color: accent }}>OFFICIAL ::</div>
            <div>SMK KG2 ::</div>
          </div>
        </div>

        {/* CENTER MOTION GRAPHIC TYPOGRAPHY LOCKUP (REF 1 + REF 2 FUSION) */}
        <div className="my-auto flex flex-col items-center text-center relative">
          {/* Top-Left & Top-Right Date/Season Flanking Row (Ref 2 Signature) */}
          <div className="mg-up w-[1060px] flex items-center justify-between font-mono text-[20px] font-black uppercase tracking-[0.26em] mb-1" style={d(0.9, 0.25)}>
            <span style={{ color: primary }}>{yearStr}</span>
            <span className="mg-track text-white/90 tracking-[0.38em] text-[22px] font-semibold">
              NEXT LEVEL ESPORTS
            </span>
            <span style={{ color: accent }}>{leftTag}</span>
          </div>

          {/* Giant Crisp White Bold Display + Overlapping Editorial Script Accent (Ref 1 Signature!) */}
          <div className="mg-float relative inline-flex items-center justify-center">
            <h1
              className="mg-title font-display text-[248px] font-black uppercase tracking-[-0.01em] leading-[0.82] text-white"
              style={{
                textShadow: `0 18px 50px rgba(0,0,0,0.95), 0 0 42px ${primary}33`,
                ...d(1.1, 0.1)
              }}
            >
              {mainTitle}
            </h1>
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div
                className="mg-sweep absolute top-0 bottom-0 w-[200px] opacity-0"
                style={{ background: `linear-gradient(90deg, transparent, rgba(255,255,255,0.5), transparent)`, mixBlendMode: 'screen', animationDelay: '2s' }}
              />
              <div
                className="mg-streak absolute top-0 bottom-0 w-[220px] opacity-0"
                style={{ background: `linear-gradient(90deg, transparent, ${primary}66, rgba(255,255,255,0.55), ${primary}66, transparent)`, mixBlendMode: 'screen' }}
              />
            </div>
            <span
              className="mg-script pointer-events-none absolute -bottom-[26px] right-[18px] font-editorial italic text-[112px] leading-none"
              style={{
                color: primary,
                textShadow: `0 8px 28px rgba(0,0,0,0.96), 0 0 24px ${primary}66`,
                transform: 'rotate(-6deg)',
                ...d(1.9, 0)
              }}
            >
              Arena
            </span>
          </div>

          {/* Clean Spaced 3-Pillar Strip (Ref 1 Signature) */}
          <div className="mg-up mt-10 flex items-center gap-7 font-mono text-[14px] font-bold uppercase tracking-[0.34em] text-white/80" style={d(1.9, 0.15)}>
            <span>MOBILE LEGENDS</span>
            <span style={{ color: accent }}>·</span>
            <span>{tournamentName}</span>
            <span style={{ color: primary }}>·</span>
            <span>SMK KARYA GUNA 2</span>
          </div>

          {/* 5 MLBB LANE ROLE ICONS MOTION STRIP (EXACT MLBB ELEMENT + REF 2 BOTTOM ICONS) */}
          <div className="mg-pop mt-7 flex items-center gap-5 px-7 py-3 bg-black/65 border border-white/12" style={d(2.1, 0.1)}>
            {DEFAULT_PLAYER_ROLES.map((roleId, i) => (
              <div key={roleId} className="flex items-center gap-2.5">
                <RoleIcon
                  role={roleId}
                  className="mg-pulse w-6 h-6"
                  style={{ color: i % 2 === 0 ? primary : accent, animationDelay: `${i * 0.45}s` }}
                />
                <span className="font-mono text-[11px] font-extrabold uppercase tracking-[0.2em] text-white/75">
                  {getRoleMeta(roleId).short}
                </span>
                {i < DEFAULT_PLAYER_ROLES.length - 1 && (
                  <span className="w-[1px] h-4 bg-white/15 ml-2" />
                )}
              </div>
            ))}
          </div>

          {/* Subtitle & Official Portal Pill (Ref 1 Bottom Pill Signature) */}
          <div className="mg-up mt-6 font-mono text-[13px] font-semibold uppercase tracking-[0.26em] text-white/60 max-w-[780px]" style={d(2.3, 0.05)}>
            {schoolSubtitle}
          </div>

          <div
            className="mg-pop mg-glow mt-5 px-8 py-2.5 rounded-full bg-black/80 border font-mono text-[15px] font-black uppercase tracking-[0.22em] text-white"
            style={{ borderColor: `${primary}88`, boxShadow: `0 0 28px ${primary}28`, ...d(2.5, 0) }}
          >
            ESPORT.SMKKG2.SCH.ID
          </div>
        </div>

        {/* Bottom Left & Right Corner Micro Tags (Ref 1 Bottom Corners) */}
        <div className="mg-up w-full flex items-end justify-between font-mono text-[12px] font-bold uppercase tracking-[0.24em] text-white/55" style={d(2.6, 0.3)}>
          <div>
            <div>KG2 CLASH</div>
            <div style={{ color: primary }}>INTERNAL LEAGUE</div>
          </div>
          <div className="text-right">
            <div>OFFICIAL</div>
            <div style={{ color: accent }}>LIVE BROADCAST</div>
          </div>
        </div>
      </div>

      {/* ==================== BOTTOM ANIMATED CHEVRON MARQUEE BAR (REF 2 SIGNATURE) ==================== */}
      <div className="mg-bottom relative z-30 h-[48px] w-full bg-black/85 border-t border-white/10 flex items-center overflow-hidden" style={d(0.3, 0.4)}>
        <div
          className={`flex items-center gap-6 whitespace-nowrap font-mono text-[15px] font-black uppercase tracking-[0.28em] ${
            isAnimated ? 'animate-broadcast-ticker' : ''
          }`}
        >
          {Array.from({ length: 8 }, (_, idx) => (
            <React.Fragment key={idx}>
              <span style={{ color: primary }}>»»»»»»</span>
              <span className="text-white">MOBILE LEGENDS: BANG BANG</span>
              <span style={{ color: accent }}>««««««</span>
              <span className="text-white/85">{mainTitle} · {leftTag}</span>
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
