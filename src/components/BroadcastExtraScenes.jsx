import React from 'react';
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
  const playerName = team?.players?.[pIdx] || `PLAYER ${pIdx + 1}`;
  const roleId = team?.roles?.[pIdx] || DEFAULT_PLAYER_ROLES[pIdx] || 'exp';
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

  const topTickerText = `${match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE'} ⚡ KIL SEASON 1 ⚡ MVP OF THE MATCH ⚡ `.repeat(4);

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
 * 5. CLOSING / THANKS FOR WATCHING SCENE
 * ========================================================================= */
export function ClosingScene({ state }) {
  const { match, theme, broadcast } = state;
  const { bg, bgMid, primary, accent } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match);
  const isAnimated = theme?.animateOverlay !== false;
  const cfg = broadcast?.closing || {};

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none flex flex-col justify-between px-[92px] py-[68px]"
      style={{ backgroundColor: bg }}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 42%, ${primary}34 0%, ${bgMid}dd 48%, ${bg} 100%)`
        }}
      />

      {/* Seamless Masked MLBB Hero Backdrop (Ixia) */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          WebkitMaskImage:
            'radial-gradient(circle at 50% 42%, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.18) 55%, rgba(0,0,0,0) 100%)',
          maskImage:
            'radial-gradient(circle at 50% 42%, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.18) 55%, rgba(0,0,0,0) 100%)'
        }}
      >
        <img
          src="/heroes/splash/121-ixia.jpg"
          alt="MLBB Ixia"
          className={`w-full h-full object-cover object-top opacity-[0.42] ${
            isAnimated ? 'animate-mlbb-hero-float' : ''
          }`}
        />
      </div>

      <SafeAreaFrame primaryHex={primary} accentHex={accent} />

      {/* Top Row: Separated Tournament Logo & KG2 Esports Logo */}
      <div className="relative z-10 flex items-center justify-between">
        <img src={tournamentLogo} alt="Tournament" className="h-[68px] max-w-[280px] object-contain" />
        <img src={esportsLogo} alt="KG2 Esports" className="h-[56px] object-contain" />
      </div>

      {/* Center Sign-Off Message */}
      <div className="relative z-10 my-auto flex flex-col items-center text-center space-y-6">
        <div
          className="inline-flex items-center gap-2.5 px-5 py-2 bg-black/70 font-mono text-[14px] font-extrabold uppercase tracking-[0.3em]"
          style={{ border: `1px solid ${accent}66`, color: accent }}
        >
          <Sparkles className="w-4 h-4" style={{ color: primary }} />
          <span>{match?.tournamentName || 'KG2 CLASH LEAGUE'}</span>
        </div>

        <h1
          className="font-display text-[138px] font-black uppercase tracking-[0.03em] text-white leading-[0.88] max-w-[1400px]"
          style={{ textShadow: `0 12px 44px ${primary}55` }}
        >
          {cfg.title || 'THANKS FOR WATCHING'}
        </h1>

        <div className="flex items-center gap-4">
          <span className="w-20 h-[3px]" style={{ backgroundColor: primary }} />
          <span className="w-8 h-[3px]" style={{ backgroundColor: accent }} />
          <span className="w-20 h-[3px]" style={{ backgroundColor: primary }} />
        </div>

        <p
          className="font-mono text-[22px] font-bold uppercase tracking-[0.22em]"
          style={{ color: accent }}
        >
          {cfg.subtitle || 'SAMPAI JUMPA DI PERTANDINGAN BERIKUTNYA'}
        </p>
      </div>

      {/* Bottom Socials / Community Strip */}
      <div className="relative z-10 flex items-center justify-between pt-5 border-t border-white/15">
        <span className="font-mono text-[14px] font-extrabold uppercase tracking-[0.24em] text-white/85">
          {cfg.socials || '@KG2ESPORTS · YOUTUBE · INSTAGRAM · TIKTOK'}
        </span>
        <span className="font-mono text-[12px] font-bold uppercase tracking-[0.22em] text-white/50">
          MOBILE LEGENDS · {new Date().getFullYear()}
        </span>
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

const SHOWCASE_LEFT_HEROES = [
  {
    img: '/heroes/splash/109-aamon.jpg',
    pos: '52% 16%',
    className: 'left-[-40px] bottom-[56px] w-[420px] h-[660px] z-[6] opacity-85',
    delay: '0s'
  },
  {
    img: '/heroes/splash/127-lukas.jpg',
    pos: '50% 14%',
    className: 'left-[330px] bottom-[80px] w-[450px] h-[820px] z-[8] opacity-90',
    delay: '1.8s'
  },
  {
    img: '/heroes/splash/126-suyou.jpg',
    pos: '50% 14%',
    className: 'left-[110px] bottom-[30px] w-[470px] h-[740px] z-[12] opacity-100',
    delay: '0.9s'
  }
];

const SHOWCASE_RIGHT_HEROES = [
  {
    img: '/heroes/splash/119-novaria.jpg',
    pos: '48% 16%',
    className: 'right-[-40px] bottom-[56px] w-[420px] h-[660px] z-[6] opacity-85',
    delay: '0.5s'
  },
  {
    img: '/heroes/splash/97-benedetta.jpg',
    pos: '50% 14%',
    className: 'right-[330px] bottom-[80px] w-[450px] h-[820px] z-[8] opacity-90',
    delay: '2.2s'
  },
  {
    img: '/heroes/splash/122-nolan.jpg',
    pos: '50% 14%',
    className: 'right-[110px] bottom-[30px] w-[470px] h-[740px] z-[12] opacity-100',
    delay: '1.3s'
  }
];

export function BrandSplashScene({ state }) {
  const { match, theme, broadcast } = state;
  const { bg, bgMid, primary, accent } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match);
  const isAnimated = theme?.animateOverlay !== false;
  const cfg = broadcast?.brandSplash || {};

  const mainTitle = cfg.title || 'KG2 ESPORTS';
  const schoolSubtitle = cfg.subtitle || 'ESPORT SMK KARYA GUNA 2 BEKASI';
  const leftBadge = cfg.badgeLeft || 'OFFICIAL BROADCAST';
  const leftTag = cfg.badgeTag || 'KIL S1';
  const tournamentName = match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE';

  const heroMaskStyle = {
    WebkitMaskImage:
      'radial-gradient(ellipse 68% 78% at 50% 42%, rgba(0,0,0,1) 42%, rgba(0,0,0,0.82) 66%, rgba(0,0,0,0) 98%)',
    maskImage:
      'radial-gradient(ellipse 68% 78% at 50% 42%, rgba(0,0,0,1) 42%, rgba(0,0,0,0.82) 66%, rgba(0,0,0,0) 98%)'
  };

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none flex flex-col justify-between animate-scene-enter"
      style={{ backgroundColor: bg }}
    >
      {/* ==================== SYMMETRICAL ARENA CATHEDRAL & CRYSTAL WING BACKDROP ==================== */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background: `radial-gradient(ellipse 56% 74% at 50% 34%, ${primary}38 0%, ${bgMid} 44%, #040907 82%, #020504 100%)`
        }}
      />

      {/* LUMINOUS CENTRAL ARCHITECTURAL ARCH PORTAL (IN EMERALD & CHAMPAGNE GOLD) */}
      <div className="pointer-events-none absolute inset-x-0 top-[40px] flex justify-center z-[1]">
        <div className="relative w-[340px] h-[680px] flex items-center justify-center">
          <div
            className={`absolute inset-0 blur-[70px] opacity-55 ${
              isAnimated ? 'animate-ambient-breath' : ''
            }`}
            style={{
              background: `radial-gradient(ellipse 52% 60% at 50% 42%, ${primary}cc 0%, ${accent}66 48%, transparent 78%)`
            }}
          />
          <svg viewBox="0 0 340 680" className="relative w-full h-full opacity-55" fill="none">
            <defs>
              <linearGradient id="kg2ArchGlow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fff8dc" stopOpacity="0.95" />
                <stop offset="45%" stopColor={primary} stopOpacity="0.65" />
                <stop offset="100%" stopColor={bg} stopOpacity="0" />
              </linearGradient>
            </defs>
            {/* Outer Gothic/Esports Arch Frame */}
            <path
              d="M 54 640 L 54 210 Q 54 44 170 18 Q 286 44 286 210 L 286 640 Z"
              fill="url(#kg2ArchGlow)"
              fillOpacity="0.34"
              stroke={accent}
              strokeOpacity="0.4"
              strokeWidth="2"
            />
            {/* Inner Mullion Ribs */}
            <line x1="170" y1="22" x2="170" y2="620" stroke={bg} strokeWidth="14" strokeOpacity="0.72" />
            <line x1="56" y1="230" x2="284" y2="230" stroke={bg} strokeWidth="12" strokeOpacity="0.7" />
            <line x1="56" y1="380" x2="284" y2="380" stroke={bg} strokeWidth="12" strokeOpacity="0.7" />
            <line x1="56" y1="510" x2="284" y2="510" stroke={bg} strokeWidth="12" strokeOpacity="0.7" />
            <circle cx="170" cy="130" r="34" stroke={bg} strokeWidth="10" strokeOpacity="0.72" />
          </svg>
        </div>
      </div>

      {/* SYMMETRICAL FACETED EMERALD-GOLD CRYSTAL WINGS (LEFT & RIGHT CORNERS) */}
      <svg
        viewBox="0 0 1920 1080"
        className="pointer-events-none absolute inset-0 w-full h-full z-[2]"
        fill="none"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="wingLeft" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={primary} stopOpacity="0.72" />
            <stop offset="55%" stopColor={accent} stopOpacity="0.32" />
            <stop offset="100%" stopColor={bg} stopOpacity="0" />
          </linearGradient>
          <linearGradient id="wingRight" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.68" />
            <stop offset="55%" stopColor={primary} stopOpacity="0.32" />
            <stop offset="100%" stopColor={bg} stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* Left Faceted Crystal Wing */}
        <polygon points="0,0 440,0 590,340 240,560 0,430" fill="url(#wingLeft)" />
        <polygon points="0,120 350,240 510,590 0,680" fill={primary} fillOpacity="0.16" />
        <polyline points="200,0 590,340 310,690" stroke={primary} strokeOpacity="0.55" strokeWidth="2.5" />
        {/* Right Faceted Crystal Wing */}
        <polygon points="1920,0 1480,0 1330,340 1680,560 1920,430" fill="url(#wingRight)" />
        <polygon points="1920,120 1570,240 1410,590 1920,680" fill={accent} fillOpacity="0.16" />
        <polyline points="1720,0 1330,340 1610,690" stroke={accent} strokeOpacity="0.55" strokeWidth="2.5" />
      </svg>

      {/* ==================== SYMMETRICAL 3v3 LAYERED 4K HERO CLUSTERS ==================== */}
      <div className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
        {SHOWCASE_LEFT_HEROES.map((h, i) => (
          <div key={`lh-${i}`} className={`absolute overflow-hidden ${h.className}`} style={heroMaskStyle}>
            <img
              src={h.img}
              alt="MLBB Left Hero"
              className={`w-full h-full object-cover ${isAnimated ? 'animate-hero-float' : ''}`}
              style={{
                objectPosition: h.pos,
                animationDelay: h.delay,
                filter: 'contrast(1.14) saturate(1.06) brightness(0.92)'
              }}
            />
            <div
              className="absolute inset-0 mix-blend-color opacity-28"
              style={{ background: `linear-gradient(135deg, ${primary} 0%, transparent 72%)` }}
            />
          </div>
        ))}

        {SHOWCASE_RIGHT_HEROES.map((h, i) => (
          <div key={`rh-${i}`} className={`absolute overflow-hidden ${h.className}`} style={heroMaskStyle}>
            <img
              src={h.img}
              alt="MLBB Right Hero"
              className={`w-full h-full object-cover ${isAnimated ? 'animate-hero-float' : ''}`}
              style={{
                objectPosition: h.pos,
                animationDelay: h.delay,
                filter: 'contrast(1.14) saturate(1.06) brightness(0.92)'
              }}
            />
            <div
              className="absolute inset-0 mix-blend-color opacity-28"
              style={{ background: `linear-gradient(225deg, ${accent} 0%, transparent 72%)` }}
            />
          </div>
        ))}

        {/* Deep Cinematic Bottom Floor Fog (Blends Hero Shoulders Seamlessly into Typography) */}
        <div
          className="absolute inset-x-0 bottom-0 h-[480px] z-[15]"
          style={{
            background: `linear-gradient(180deg, transparent 0%, ${bg}aa 42%, #030705f5 78%, #020504 100%)`
          }}
        />
      </div>

      {/* RISING EMERALD-GOLD EMBERS */}
      {isAnimated && (
        <div className="pointer-events-none absolute inset-0 z-[18] overflow-hidden">
          {SHOWCASE_EMBERS.map((e, i) => (
            <span
              key={i}
              className="absolute animate-mlbb-ember"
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
        </div>
      )}

      {/* ==================== TOP CORNERS: LEFT KG2 CREST | RIGHT TOURNAMENT TITLE ==================== */}
      <div className="relative z-20 px-[58px] pt-[42px] flex items-start justify-between">
        <div className="flex items-center gap-4">
          <img
            src={esportsLogo}
            alt="KG2 Esports"
            className="h-[84px] w-auto object-contain drop-shadow-[0_10px_28px_rgba(0,0,0,0.92)]"
          />
        </div>

        <div className="text-right">
          <div className="font-display text-[36px] font-black italic uppercase tracking-[0.06em] text-white leading-none drop-shadow-[0_6px_18px_rgba(0,0,0,0.9)]">
            {tournamentName}
          </div>
          <div
            className="font-mono text-[15px] font-black uppercase tracking-[0.28em] mt-1.5"
            style={{ color: accent }}
          >
            {leftTag} · {leftBadge}
          </div>
        </div>
      </div>

      {/* ==================== UPPER-CENTER DUAL CRESTS FLANKING THE GLOWING PORTAL ==================== */}
      <div className="pointer-events-none absolute inset-x-0 top-[210px] z-20 flex items-center justify-center gap-[320px]">
        <div className="flex flex-col items-center gap-2.5">
          <img
            src={esportsLogo}
            alt="KG2 Esports"
            className={`h-[112px] w-auto object-contain drop-shadow-[0_12px_30px_rgba(0,0,0,0.95)] ${
              isAnimated ? 'animate-logo-float' : ''
            }`}
          />
          <span className="px-3 py-0.5 bg-black/70 font-mono text-[13px] font-black uppercase tracking-[0.26em] text-white">
            KG2 ESPORTS
          </span>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <img
            src={tournamentLogo}
            alt="KIL S1"
            className={`h-[112px] max-w-[200px] w-auto object-contain drop-shadow-[0_12px_30px_rgba(0,0,0,0.95)] ${
              isAnimated ? 'animate-logo-float' : ''
            }`}
            style={{ animationDelay: '1.2s' }}
          />
          <span
            className="px-3 py-0.5 bg-black/70 font-mono text-[13px] font-black uppercase tracking-[0.26em]"
            style={{ color: accent }}
          >
            {leftTag}
          </span>
        </div>
      </div>

      {/* ==================== LOWER-CENTER COLOSSAL SLANTED POSTER TYPOGRAPHY ==================== */}
      <div className="relative z-30 mt-auto pb-[42px] flex flex-col items-center text-center px-16">
        <div
          className="font-mono text-[28px] font-black uppercase tracking-[0.28em] text-white drop-shadow-[0_6px_18px_rgba(0,0,0,0.95)]"
        >
          {schoolSubtitle}
        </div>

        <h1
          className="font-display text-[224px] font-black italic uppercase tracking-[0.02em] leading-[0.8] mt-1"
          style={{
            backgroundImage: `linear-gradient(180deg, #ffffff 0%, #f5ebd1 52%, ${accent} 100%)`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: `drop-shadow(0 16px 42px rgba(0,0,0,0.96)) drop-shadow(0 0 38px ${primary}38)`
          }}
        >
          {mainTitle}
        </h1>

        <div
          className="mt-4 font-mono text-[22px] font-black uppercase tracking-[0.26em] text-white/90 drop-shadow-[0_4px_14px_rgba(0,0,0,0.95)]"
        >
          <span>{tournamentName}</span>
          <span className="mx-3" style={{ color: primary }}>/</span>
          <span style={{ color: accent }}>{leftTag}</span>
          <span className="mx-3" style={{ color: primary }}>/</span>
          <span>{leftBadge}</span>
        </div>
      </div>

      {/* ==================== SLEEK POSTER FOOTER BAR (EXACT REFERENCE 3-ZONE LAYOUT) ==================== */}
      <div
        className="relative z-30 h-[62px] w-full bg-[#040806]/95 border-t border-white/10 px-[64px] flex items-center justify-between"
      >
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-white/50">
            ORGANIZED BY
          </span>
          <img src={esportsLogo} alt="KG2" className="h-[32px] w-auto object-contain" />
          <span className="font-display text-[22px] font-black uppercase tracking-[0.08em] text-white">
            KG2 ESPORTS
          </span>
        </div>

        <div
          className="font-editorial italic text-[28px] tracking-[0.04em]"
          style={{ color: accent }}
        >
          #RiseBeyondLimits · esport.smkkg2.sch.id
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-white/50">
            PRESENTED BY
          </span>
          <img src={tournamentLogo} alt="Tournament" className="h-[34px] max-w-[130px] w-auto object-contain" />
        </div>
      </div>
    </div>
  );
}
