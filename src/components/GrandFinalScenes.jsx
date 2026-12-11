import React, { useEffect, useState } from 'react';
import { Trophy, Crown, Swords } from 'lucide-react';
import RoleIcon, { DEFAULT_PLAYER_ROLES, getRoleMeta } from './RoleIcon.jsx';
import { resolveThemePalette, resolveBrandLogos } from '../constants/templates.js';

const FALLBACK_BLUE_PORTRAITS = [
  '/heroes/splash/117-fredrinn.jpg',
  '/heroes/splash/122-nolan.jpg',
  '/heroes/splash/126-suyou.jpg',
  '/heroes/splash/109-aamon.jpg',
  '/heroes/splash/120-arlott.jpg'
];

const FALLBACK_RED_PORTRAITS = [
  '/heroes/splash/127-lukas.jpg',
  '/heroes/splash/97-benedetta.jpg',
  '/heroes/splash/125-zhuxin.jpg',
  '/heroes/splash/105-beatrix.jpg',
  '/heroes/portraits/116-julian.png'
];

function getPlayerPhoto(gf, side, idx, teams = null) {
  const arr = side === 'red' ? gf?.redPhotos : gf?.bluePhotos;
  const custom = Array.isArray(arr) ? arr[idx] : '';
  if (custom && String(custom).trim()) return custom;
  const teamArr = teams?.[side]?.playerPhotos;
  const fromTeam = Array.isArray(teamArr) ? teamArr[idx] : '';
  if (fromTeam && String(fromTeam).trim()) return fromTeam;
  return side === 'red' ? FALLBACK_RED_PORTRAITS[idx % 5] : FALLBACK_BLUE_PORTRAITS[idx % 5];
}

function useCountdownClock(broadcast, now) {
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
  if (broadcast?.openingCountdownEndsAt) {
    remainingSec = Math.max(
      0,
      Math.ceil((broadcast.openingCountdownEndsAt - (now || Date.now())) / 1000)
    );
  } else if (pausedSec !== null) {
    remainingSec = pausedSec;
  }
  const mm = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const ss = String(remainingSec % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function useActiveRoleIndex(gf) {
  const autoRotate = gf?.autoRotate !== false;
  const manualIdx = Math.max(0, Math.min(4, Number(gf?.featuredIndex) || 0));
  const [rotIdx, setRotIdx] = useState(manualIdx);

  useEffect(() => {
    setRotIdx(manualIdx);
  }, [manualIdx]);

  useEffect(() => {
    if (!autoRotate) return;
    const id = setInterval(() => {
      setRotIdx((prev) => (prev + 1) % 5);
    }, 6000);
    return () => clearInterval(id);
  }, [autoRotate]);

  return autoRotate ? rotIdx : manualIdx;
}

/* ============================================================================
   GF1: M6-STYLE GRAND FINAL COUNTDOWN WITH ROSTER PHOTOS
   Exact 3-Column Layout from Reference:
   Left: Featured Blue Player Photo + Diagonal Lines + Role/Name Bar
   Center: KIL S1 Logo + GRAND FINAL + Blue VS Red + "Akan dimulai" + Clock + KG2
   Right: Featured Red Player Photo + Diagonal Lines + Name/Role Bar
   ============================================================================ */
export function GrandFinalCountdownScene({ state, now }) {
  const { teams, match, theme, broadcast } = state;
  const { bg, bgMid, primary, accent } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match);
  const gf = broadcast?.grandFinal || {};

  const idx = useActiveRoleIndex(gf);
  const clockStr = useCountdownClock(broadcast, now);

  const blueRole = teams.blue?.roles?.[idx] || DEFAULT_PLAYER_ROLES[idx] || 'exp';
  const redRole = teams.red?.roles?.[idx] || DEFAULT_PLAYER_ROLES[idx] || 'exp';
  const bluePlayer = teams.blue?.players?.[idx] || `PLAYER ${idx + 1}`;
  const redPlayer = teams.red?.players?.[idx] || `PLAYER ${idx + 6}`;
  const bluePhoto = getPlayerPhoto(gf, 'blue', idx, teams);
  const redPhoto = getPlayerPhoto(gf, 'red', idx, teams);
  const gfTitle = gf.title || 'GRAND FINAL';
  const gfTime = gf.matchTime || 'LIVE NOW';

  const verticalRailText = `${match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE'} ⚡ ${gfTitle} ⚡ `.repeat(4);

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none flex animate-scene-enter"
      style={{ backgroundColor: bg }}
    >
      {/* ==================== LEFT WING: FEATURED BLUE PLAYER PHOTO ==================== */}
      <div
        className="relative flex-1 h-full overflow-hidden"
        style={{
          background: `radial-gradient(ellipse 95% 80% at 30% 28%, ${primary}55 0%, ${bgMid} 52%, ${bg} 100%)`
        }}
      >
        {/* Diagonal Geometric M6 Accent Lines */}
        <svg
          viewBox="0 0 680 1080"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-35"
          fill="none"
        >
          <polyline points="0,120 220,0 80,380 340,140" stroke={accent} strokeWidth="6" />
          <polyline points="0,780 160,920 0,1080" stroke={primary} strokeWidth="4" />
          <line x1="0" y1="900" x2="180" y2="1080" stroke={accent} strokeWidth="2" opacity="0.5" />
        </svg>

        {/* Full-Height Roster Photo */}
        <img
          key={`gfc-b-${idx}-${bluePhoto}`}
          src={bluePhoto}
          alt={bluePlayer}
          className="relative z-10 w-full h-full object-cover object-top animate-cam-switch"
        />

        {/* Bottom Dark Gradient for Razor-Sharp Nameplate */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[280px] z-20"
          style={{
            background: 'linear-gradient(180deg, transparent 0%, rgba(4,8,6,0.75) 55%, rgba(4,8,6,0.98) 100%)'
          }}
        />

        {/* Bottom-Left M6 Nameplate: [Role Icon] [PLAYER NAME] */}
        <div className="absolute inset-x-0 bottom-0 z-30 h-[104px] px-12 flex items-center justify-between border-t border-white/10">
          <div className="flex items-center gap-5 min-w-0">
            <div
              className="w-[54px] h-[54px] flex items-center justify-center shrink-0"
              style={{ color: accent, border: `2px solid ${accent}88`, backgroundColor: '#050a08' }}
            >
              <RoleIcon role={blueRole} className="w-8 h-8" />
            </div>
            <div className="min-w-0">
              <div
                className="font-mono text-[11px] font-extrabold uppercase tracking-[0.26em]"
                style={{ color: primary }}
              >
                {teams.blue.name} · {getRoleMeta(blueRole).short}
              </div>
              <div className="font-display text-[56px] font-black uppercase tracking-[0.04em] leading-[0.88] text-white truncate">
                {bluePlayer}
              </div>
            </div>
          </div>
          <span className="font-mono text-[12px] font-bold text-white/40 shrink-0">
            0{idx + 1}/05
          </span>
        </div>
      </div>

      {/* ==================== CENTER VERTICAL M6 GRAND FINAL PILLAR (580px) ==================== */}
      <div
        className="relative w-[580px] shrink-0 h-full flex flex-col items-center justify-between py-[56px] px-[52px] z-30 shadow-[0_0_80px_rgba(0,0,0,0.95)]"
        style={{
          background: `linear-gradient(180deg, #060b09 0%, ${bg} 50%, #050907 100%)`,
          borderLeft: `2px solid ${accent}66`,
          borderRight: `2px solid ${accent}66`
        }}
      >
        {/* Left & Right Vertical Micro-Text Rails (Signature M6 Pillar Detail!) */}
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

        {/* TOP: Official KIL S1 Logo + GRAND FINAL */}
        <div className="flex flex-col items-center text-center">
          <img
            src={tournamentLogo}
            alt="KIL S1"
            className="h-[118px] max-w-[360px] w-auto object-contain drop-shadow-[0_10px_28px_rgba(0,0,0,0.9)] animate-logo-float"
          />
          <h1
            className="font-display text-[86px] font-black uppercase tracking-[0.04em] leading-[0.88] mt-5"
            style={{
              backgroundImage: `linear-gradient(180deg, #fff9e6 0%, ${accent} 62%, #9a7a3a 100%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            {gfTitle}
          </h1>
        </div>

        {/* MIDDLE: BLUE TEAM | MATCH/BO + VS | RED TEAM */}
        <div className="w-full py-6 border-y border-white/10 space-y-3 text-center">
          <div className="font-mono text-[13px] font-extrabold uppercase tracking-[0.22em] text-white/80">
            {match?.matchLabel || 'GRAND FINAL'} (BO{match?.bestOf || 5})
            {gfTime ? ` · ${gfTime}` : ''}
          </div>

          <div className="grid grid-cols-11 items-center gap-2 pt-1">
            <div className="col-span-4 flex flex-col items-center min-w-0">
              <span
                className="w-8 h-[3px] mb-2"
                style={{ backgroundColor: primary }}
              />
              <span className="font-display text-[30px] font-black uppercase tracking-[0.03em] text-white leading-tight line-clamp-2">
                {teams.blue.name}
              </span>
            </div>

            <div className="col-span-3 flex flex-col items-center justify-center">
              <span
                className="font-display text-[68px] font-black italic leading-none"
                style={{
                  color: 'transparent',
                  WebkitTextStroke: `2px ${accent}99`
                }}
              >
                VS
              </span>
            </div>

            <div className="col-span-4 flex flex-col items-center min-w-0">
              <span
                className="w-8 h-[3px] mb-2"
                style={{ backgroundColor: accent }}
              />
              <span className="font-display text-[30px] font-black uppercase tracking-[0.03em] text-white leading-tight line-clamp-2">
                {teams.red.name}
              </span>
            </div>
          </div>
        </div>

        {/* LOWER-CENTER: "Akan dimulai" + GIANT COUNTDOWN */}
        <div className="flex flex-col items-center text-center">
          <div
            className="font-editorial italic text-[38px] leading-none"
            style={{ color: primary }}
          >
            Akan dimulai
          </div>
          <div
            className="font-display text-[134px] font-black leading-[0.86] tracking-[0.04em] tabular-nums mt-2"
            style={{
              backgroundImage: `linear-gradient(180deg, #ffffff 0%, ${accent} 100%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: `drop-shadow(0 10px 28px ${primary}44)`
            }}
          >
            {clockStr}
          </div>
        </div>

        {/* BOTTOM: PRESENTED BY KG2 ESPORTS */}
        <div className="flex flex-col items-center text-center pt-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-white/45 mb-2">
            PRESENTED BY
          </span>
          <div className="flex items-center gap-3">
            <img
              src={esportsLogo}
              alt="KG2 Esports"
              className="h-[38px] w-auto object-contain"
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

      {/* ==================== RIGHT WING: FEATURED RED PLAYER PHOTO ==================== */}
      <div
        className="relative flex-1 h-full overflow-hidden"
        style={{
          background: `radial-gradient(ellipse 95% 80% at 70% 28%, ${accent}55 0%, ${bgMid} 52%, ${bg} 100%)`
        }}
      >
        <svg
          viewBox="0 0 680 1080"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-35"
          fill="none"
        >
          <polyline points="680,120 460,0 600,380 340,140" stroke={primary} strokeWidth="6" />
          <polyline points="680,780 520,920 680,1080" stroke={accent} strokeWidth="4" />
          <line x1="680" y1="900" x2="500" y2="1080" stroke={primary} strokeWidth="2" opacity="0.5" />
        </svg>

        <img
          key={`gfc-r-${idx}-${redPhoto}`}
          src={redPhoto}
          alt={redPlayer}
          className="relative z-10 w-full h-full object-cover object-top animate-cam-switch"
        />

        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[280px] z-20"
          style={{
            background: 'linear-gradient(180deg, transparent 0%, rgba(4,8,6,0.75) 55%, rgba(4,8,6,0.98) 100%)'
          }}
        />

        <div className="absolute inset-x-0 bottom-0 z-30 h-[104px] px-12 flex items-center justify-between border-t border-white/10">
          <span className="font-mono text-[12px] font-bold text-white/40 shrink-0">
            0{idx + 1}/05
          </span>
          <div className="flex items-center gap-5 min-w-0 text-right">
            <div className="min-w-0">
              <div
                className="font-mono text-[11px] font-extrabold uppercase tracking-[0.26em]"
                style={{ color: accent }}
              >
                {getRoleMeta(redRole).short} · {teams.red.name}
              </div>
              <div className="font-display text-[56px] font-black uppercase tracking-[0.04em] leading-[0.88] text-white truncate">
                {redPlayer}
              </div>
            </div>
            <div
              className="w-[54px] h-[54px] flex items-center justify-center shrink-0"
              style={{ color: primary, border: `2px solid ${primary}88`, backgroundColor: '#050a08' }}
            >
              <RoleIcon role={redRole} className="w-8 h-8" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   GF2: GRAND FINAL 1v1 ROLE FACE-OFF (Player Photo vs Player Photo Spotlight)
   ============================================================================ */
export function GrandFinalFaceOffScene({ state }) {
  const { teams, match, theme, broadcast } = state;
  const { bg, bgMid, primary, accent } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match);
  const gf = broadcast?.grandFinal || {};
  const idx = useActiveRoleIndex(gf);

  const roleId = teams.blue?.roles?.[idx] || DEFAULT_PLAYER_ROLES[idx] || 'exp';
  const roleMeta = getRoleMeta(roleId);
  const bluePlayer = teams.blue?.players?.[idx] || `PLAYER ${idx + 1}`;
  const redPlayer = teams.red?.players?.[idx] || `PLAYER ${idx + 6}`;
  const bluePhoto = getPlayerPhoto(gf, 'blue', idx, teams);
  const redPhoto = getPlayerPhoto(gf, 'red', idx, teams);

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none animate-scene-enter"
      style={{ backgroundColor: bg }}
    >
      {/* Split Dramatic Player Portraits */}
      <div className="absolute inset-0 grid grid-cols-2">
        {/* Blue Side */}
        <div
          className="relative h-full overflow-hidden border-r-2"
          style={{
            borderColor: `${accent}66`,
            background: `linear-gradient(135deg, ${primary}38 0%, ${bgMid} 50%, ${bg} 100%)`
          }}
        >
          <img
            key={`gffo-b-${idx}-${bluePhoto}`}
            src={bluePhoto}
            alt={bluePlayer}
            className="w-full h-full object-cover object-top animate-cam-switch"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(4,8,6,0.55) 0%, transparent 25%, rgba(4,8,6,0.35) 60%, rgba(4,8,6,0.96) 100%)'
            }}
          />
          <div className="absolute bottom-[82px] left-[72px] z-20 max-w-[720px]">
            <div
              className="inline-flex items-center gap-2 px-4 py-1 font-mono text-[13px] font-black uppercase tracking-[0.26em] mb-3"
              style={{ backgroundColor: primary, color: bg }}
            >
              BLUE FINALIST · {teams.blue.name}
            </div>
            <h2 className="font-display text-[112px] font-black uppercase tracking-[0.02em] leading-[0.86] text-white truncate drop-shadow-[0_10px_28px_rgba(0,0,0,0.95)]">
              {bluePlayer}
            </h2>
          </div>
        </div>

        {/* Red Side */}
        <div
          className="relative h-full overflow-hidden"
          style={{
            background: `linear-gradient(225deg, ${accent}38 0%, ${bgMid} 50%, ${bg} 100%)`
          }}
        >
          <img
            key={`gffo-r-${idx}-${redPhoto}`}
            src={redPhoto}
            alt={redPlayer}
            className="w-full h-full object-cover object-top animate-cam-switch"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(4,8,6,0.55) 0%, transparent 25%, rgba(4,8,6,0.35) 60%, rgba(4,8,6,0.96) 100%)'
            }}
          />
          <div className="absolute bottom-[82px] right-[72px] z-20 max-w-[720px] text-right">
            <div
              className="inline-flex items-center gap-2 px-4 py-1 font-mono text-[13px] font-black uppercase tracking-[0.26em] mb-3"
              style={{ backgroundColor: accent, color: bg }}
            >
              {teams.red.name} · RED FINALIST
            </div>
            <h2 className="font-display text-[112px] font-black uppercase tracking-[0.02em] leading-[0.86] text-white truncate drop-shadow-[0_10px_28px_rgba(0,0,0,0.95)]">
              {redPlayer}
            </h2>
          </div>
        </div>
      </div>

      {/* Top Header Strip */}
      <div className="absolute top-[38px] inset-x-[68px] z-30 flex items-center justify-between">
        <img src={tournamentLogo} alt="KIL S1" className="h-[62px] w-auto object-contain" />
        <div
          className="px-7 py-2 bg-black/85 border font-mono text-[14px] font-black uppercase tracking-[0.3em]"
          style={{ borderColor: accent, color: accent }}
        >
          {gf.title || 'GRAND FINAL'} · KEY MATCHUP
        </div>
        <img src={esportsLogo} alt="KG2" className="h-[48px] w-auto object-contain" />
      </div>

      {/* Center Role & VS Diamond Crest */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-30 flex flex-col items-center">
        <div
          className="px-8 py-5 bg-black/90 border-2 flex flex-col items-center shadow-2xl"
          style={{ borderColor: accent }}
        >
          <div style={{ color: primary }}>
            <RoleIcon role={roleId} className="w-12 h-12" />
          </div>
          <div
            className="font-display text-[56px] font-black italic leading-none mt-2"
            style={{ color: accent }}
          >
            VS
          </div>
          <div className="font-mono text-[13px] font-black uppercase tracking-[0.26em] text-white mt-1.5">
            {roleMeta.label}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   GF3 & GF4: GRAND FINAL 5-PLAYER PHOTO ROSTER SHOWCASE (BLUE OR RED)
   ============================================================================ */
export function GrandFinalRosterScene({ state, side = 'blue' }) {
  const { teams, match, theme, broadcast } = state;
  const { bg, bgMid, primary, accent } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match);
  const gf = broadcast?.grandFinal || {};
  const isBlue = side === 'blue';
  const team = teams?.[side] || {};
  const sideAccent = isBlue ? primary : accent;
  const teamName = (team.name || (isBlue ? 'BLUE FINALIST' : 'RED FINALIST')).toUpperCase();

  return (
    <div
      key={`gf-roster-${side}`}
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none animate-scene-enter"
      style={{ backgroundColor: bg }}
    >
      {/* Top Bar */}
      <div
        className="absolute top-0 inset-x-0 h-[56px] px-12 z-30 flex items-center justify-between border-b"
        style={{ backgroundColor: bg, borderColor: `${accent}38` }}
      >
        <div className="flex items-center gap-3 font-mono text-[12px] font-black uppercase tracking-[0.26em]">
          <Crown className="w-4 h-4" style={{ color: accent }} />
          <span style={{ color: sideAccent }}>{gf.title || 'GRAND FINAL'} ROSTER</span>
          <span className="text-white/30">·</span>
          <span className="text-white/80">{isBlue ? 'BLUE SIDE' : 'RED SIDE'}</span>
        </div>
        <span className="font-mono text-[12px] font-extrabold uppercase tracking-[0.28em]" style={{ color: accent }}>
          {match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE'}
        </span>
        <span className="font-mono text-[12px] font-bold uppercase tracking-[0.22em] text-white/70">
          BO{match?.bestOf || 5} · KIL S1
        </span>
      </div>

      {/* 5 Full-Bleed Player Photo Columns */}
      <div className="absolute inset-x-0 top-[56px] bottom-[210px] z-10 grid grid-cols-5">
        {Array.from({ length: 5 }, (_, idx) => {
          const roleId = team.roles?.[idx] || DEFAULT_PLAYER_ROLES[idx] || 'exp';
          const roleMeta = getRoleMeta(roleId);
          const playerName = team.players?.[idx] || `PLAYER ${idx + 1}`;
          const photo = getPlayerPhoto(gf, side, idx, teams);

          return (
            <div
              key={idx}
              className="relative h-full overflow-hidden border-r last:border-r-0 animate-opening-2"
              style={{
                animationDelay: `${idx * 65}ms`,
                borderColor: `${accent}35`,
                background: `linear-gradient(180deg, ${bgMid} 0%, ${bg} 100%)`
              }}
            >
              <img
                src={photo}
                alt={playerName}
                className="w-full h-full object-cover object-top"
              />
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(4,8,6,0.2) 0%, transparent 32%, rgba(4,8,6,0.45) 62%, rgba(4,8,6,0.98) 100%)'
                }}
              />
              <div
                className="absolute top-5 left-5 z-20 px-2.5 py-1.5 bg-black/80 border flex items-center gap-2"
                style={{ borderColor: `${sideAccent}88`, color: sideAccent }}
              >
                <RoleIcon role={roleId} className="w-4 h-4" />
                <span className="font-mono text-[11px] font-black text-white">0{idx + 1}</span>
              </div>
              <div className="absolute inset-x-0 bottom-[52px] z-20 px-5 text-center">
                <div
                  className="font-mono text-[12px] font-extrabold uppercase tracking-[0.24em]"
                  style={{ color: sideAccent }}
                >
                  {roleMeta.label}
                </div>
                <div className="font-display text-[44px] font-black uppercase tracking-[0.03em] leading-[0.94] text-white mt-1 truncate drop-shadow-[0_6px_16px_rgba(0,0,0,0.95)]">
                  {playerName}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Slanted Dark Grand Final Footer Banner */}
      <div
        className="absolute inset-x-0 bottom-0 h-[310px] z-30 flex flex-col justify-end pb-7 px-14"
        style={{
          clipPath: 'polygon(0 22%, 100% 0%, 100% 100%, 0 100%)',
          background: `linear-gradient(135deg, #050a08 0%, ${bg} 55%, ${bgMid} 100%)`
        }}
      >
        <div
          className="pointer-events-none absolute -left-[2%] w-[104%] h-[5px]"
          style={{
            top: '68px',
            transform: 'rotate(-2deg)',
            transformOrigin: 'left center',
            background: `linear-gradient(90deg, ${sideAccent}, ${accent}, ${sideAccent})`
          }}
        />
        <div className="text-center mb-4" style={{ transform: 'rotate(-1.2deg)' }}>
          <div className="font-mono text-[12px] font-black uppercase tracking-[0.3em]" style={{ color: sideAccent }}>
            {gf.title || 'GRAND FINAL'} STARTING FIVE
          </div>
          <h1 className="font-display text-[104px] font-black uppercase italic leading-[0.88] text-white truncate">
            {teamName}
          </h1>
        </div>
        <div className="flex items-center justify-between border-t border-white/10 pt-3">
          <div className="flex items-center gap-3">
            <img src={esportsLogo} alt="KG2" className="h-[32px] w-auto object-contain" />
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-white/60">
              ESPORT SMK KARYA GUNA 2 BEKASI
            </span>
          </div>
          <img src={tournamentLogo} alt="KIL S1" className="h-[38px] w-auto object-contain" />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   GF5: GRAND FINAL CHAMPION POSTER WITH 5 REAL PLAYER PHOTOS IN V-FORMATION!
   ============================================================================ */
export function GrandFinalChampionScene({ state }) {
  const { teams, match, theme, broadcast } = state;
  const { bg, bgMid, primary, accent } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match);
  const gf = broadcast?.grandFinal || {};

  const override = broadcast?.championSide || broadcast?.victory?.winnerSide || 'auto';
  const winSide =
    override === 'blue' || override === 'red'
      ? override
      : (Number(teams.red?.score) || 0) > (Number(teams.blue?.score) || 0)
        ? 'red'
        : 'blue';
  const winner = teams[winSide] || {};
  const loser = teams[winSide === 'blue' ? 'red' : 'blue'] || {};
  const winnerName = (winner.name || 'GRAND CHAMPION').toUpperCase();
  const monolithSize =
    winnerName.length > 18 ? '176px' : winnerName.length > 13 ? '224px' : '290px';

  const formation = [
    { h: 500, z: 10 },
    { h: 555, z: 20 },
    { h: 615, z: 30 },
    { h: 555, z: 20 },
    { h: 500, z: 10 }
  ];

  const isAnimated = theme?.animateOverlay !== false;
  const champEmbers = [
    { left: '8%', bottom: '12%', size: 8, delay: '0s', dur: '4.6s' },
    { left: '20%', bottom: '20%', size: 6, delay: '1.0s', dur: '5.5s' },
    { left: '34%', bottom: '8%', size: 9, delay: '2.1s', dur: '4.9s' },
    { left: '49%', bottom: '16%', size: 7, delay: '0.5s', dur: '5.2s' },
    { left: '65%', bottom: '10%', size: 9, delay: '1.7s', dur: '4.8s' },
    { left: '80%', bottom: '22%', size: 6, delay: '2.8s', dur: '5.6s' },
    { left: '92%', bottom: '14%', size: 8, delay: '0.9s', dur: '5.0s' }
  ];
  const champTicker = [
    `CONGRATULATIONS ${winnerName} — GRAND CHAMPION`,
    `${match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE'} · FINAL SCORE ${winner.score ?? 0} - ${loser.score ?? 0}`,
    'ESPORT SMK KARYA GUNA 2 BEKASI',
    'OFFICIAL CHAMPIONSHIP CORONATION'
  ];

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none flex flex-col justify-between animate-scene-enter"
      style={{ backgroundColor: '#040806' }}
    >
      {/* Dramatic Volumetric Coronation Spotlight Backdrop */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 68% 58% at 50% 18%, ${accent}42 0%, ${primary}22 36%, ${bgMid} 62%, #030605 100%)`
        }}
      />
      {/* Diagonal Golden Arena Light Rays */}
      <svg
        viewBox="0 0 1920 1080"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-35"
        fill="none"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="gfChampRay" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.42" />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points="820,0 1100,0 1520,1080 400,1080" fill="url(#gfChampRay)" />
        <polygon points="900,0 1020,0 1240,1080 680,1080" fill="url(#gfChampRay)" opacity="0.65" />
      </svg>
      <div
        className={`pointer-events-none absolute inset-0 opacity-[0.06] ${
          isAnimated ? 'animate-mlbb-grid' : ''
        }`}
        style={{
          backgroundImage: `linear-gradient(${accent}55 1px, transparent 1px), linear-gradient(90deg, ${primary}55 1px, transparent 1px)`,
          backgroundSize: '68px 68px'
        }}
      />

      {/* Rising Golden Coronation Embers */}
      {isAnimated &&
        champEmbers.map((e, i) => (
          <span
            key={i}
            className="pointer-events-none absolute z-30 animate-mlbb-ember"
            style={{
              left: e.left,
              bottom: e.bottom,
              width: `${e.size}px`,
              height: `${e.size}px`,
              backgroundColor: i % 2 === 0 ? accent : primary,
              boxShadow: `0 0 16px ${i % 2 === 0 ? accent : primary}`,
              animationDelay: e.delay,
              animationDuration: e.dur
            }}
          />
        ))}

      {/* Top Bar */}
      <div className="relative z-30 flex items-center justify-between px-[64px] pt-[30px]">
        <div className="flex items-center gap-5">
          <img src={tournamentLogo} alt="KIL S1" className="h-[58px] max-w-[210px] w-auto object-contain" />
          <span className="w-[1.5px] h-9 bg-white/20" />
          <div>
            <div className="font-mono text-[11px] font-black uppercase tracking-[0.28em]" style={{ color: accent }}>
              {gf.title || 'GRAND FINAL'} · CHAMPION
            </div>
            <div className="font-mono text-[13px] font-bold uppercase tracking-[0.18em] text-white/85">
              {match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE'}
            </div>
          </div>
        </div>
        <div className="px-6 py-2 bg-black/80 border border-white/15 flex items-center gap-3.5">
          <Trophy className="w-5 h-5" style={{ color: accent }} />
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-white/55">
            FINAL
          </span>
          <span className="font-display text-[34px] font-black text-white tabular-nums leading-none">
            {winner.score ?? 0} - {loser.score ?? 0}
          </span>
        </div>
      </div>

      {/* Colossal Subtle Watermark Team Name Behind Headline */}
      <div className="pointer-events-none absolute inset-x-[40px] top-[62px] z-10 flex items-center justify-center overflow-hidden opacity-[0.12]">
        <div
          className="font-display font-black uppercase tracking-[-0.02em] leading-[0.84] whitespace-nowrap text-center"
          style={{
            fontSize: monolithSize,
            color: 'transparent',
            WebkitTextStroke: `2.5px ${accent}`
          }}
        >
          {winnerName}
        </div>
      </div>

      {/* MASSIVE CENTERPIECE "CHAMPION" CORONATION HEADLINE + WINNING TEAM LOCKUP */}
      <div className="pointer-events-none absolute inset-x-0 top-[76px] z-20 flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-3 mb-1">
          <span className="w-16 h-[2px]" style={{ backgroundColor: primary }} />
          <Crown className="w-5 h-5" style={{ color: accent }} />
          <span
            className="font-mono text-[14px] font-black uppercase tracking-[0.38em]"
            style={{ color: primary }}
          >
            OFFICIAL GRAND FINAL WINNER
          </span>
          <Crown className="w-5 h-5" style={{ color: accent }} />
          <span className="w-16 h-[2px]" style={{ backgroundColor: accent }} />
        </div>

        <h1
          className="font-display text-[190px] font-black uppercase tracking-[0.06em] leading-[0.78]"
          style={{
            backgroundImage: `linear-gradient(180deg, #ffffff 0%, #fff3cc 44%, ${accent} 78%, #8e6f32 100%)`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: `drop-shadow(0 18px 46px rgba(0,0,0,0.96)) drop-shadow(0 0 42px ${accent}55)`
          }}
        >
          CHAMPION
        </h1>

        <div
          className="mt-3 px-10 py-2.5 bg-black/90 border flex items-center gap-4 shadow-[0_18px_50px_rgba(0,0,0,0.9)]"
          style={{ borderColor: `${accent}88` }}
        >
          <img
            src={winner.logo || esportsLogo}
            alt={winnerName}
            className="h-[46px] w-auto object-contain"
          />
          <span className="w-[1px] h-8 bg-white/20" />
          <div className="font-display text-[50px] font-black uppercase tracking-[0.06em] text-white leading-none">
            {winnerName}
          </div>
        </div>
      </div>

      {/* 5 Crisp Champion Roster Portraits in V-Formation */}
      <div className="relative z-20 mt-auto px-[80px] flex items-end justify-center gap-3">
        {Array.from({ length: 5 }, (_, idx) => {
          const fm = formation[idx];
          const roleId = winner.roles?.[idx] || DEFAULT_PLAYER_ROLES[idx] || 'exp';
          const roleMeta = getRoleMeta(roleId);
          const playerName = winner.players?.[idx] || `Player ${idx + 1}`;
          const photo = getPlayerPhoto(gf, winSide, idx, teams);
          const isCenter = idx === 2;

          return (
            <div
              key={idx}
              className="relative flex-1 overflow-hidden border bg-[#050a08] shadow-[0_24px_60px_rgba(0,0,0,0.92)]"
              style={{
                height: `${fm.h}px`,
                zIndex: fm.z,
                borderColor: isCenter ? accent : 'rgba(255,255,255,0.16)',
                marginLeft: idx > 0 ? '-10px' : '0px'
              }}
            >
              <img
                src={photo}
                alt={playerName}
                className={`w-full h-full object-cover ${isAnimated ? 'animate-ken-burns' : ''}`}
                style={{
                  objectPosition: '50% 18%',
                  animationDelay: `${idx * 1.4}s`,
                  filter: 'contrast(1.1) saturate(1.06)'
                }}
              />
              {isAnimated && (
                <div
                  className="pointer-events-none absolute inset-y-0 w-[110px] animate-card-sheen"
                  style={{
                    animationDelay: `${idx * 0.9}s`,
                    background: `linear-gradient(90deg, transparent, ${isCenter ? accent : primary}44, transparent)`
                  }}
                />
              )}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(4,8,6,0.22) 0%, transparent 32%, rgba(4,8,6,0.48) 66%, rgba(4,8,6,0.97) 100%)'
                }}
              />

              {/* Clean Bottom Role + Player Nameplate */}
              <div className="absolute inset-x-0 bottom-0 z-20 px-4 pb-5 pt-3 text-center">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-black/75 border border-white/15 mb-1.5">
                  <RoleIcon
                    role={roleId}
                    className="w-3.5 h-3.5"
                    style={{ color: isCenter ? accent : primary }}
                  />
                  <span
                    className="font-mono text-[10px] font-black uppercase tracking-[0.2em]"
                    style={{ color: isCenter ? accent : primary }}
                  >
                    {roleMeta.short}
                  </span>
                </div>
                <div className="font-display text-[34px] font-black uppercase text-white leading-none truncate drop-shadow-[0_4px_12px_rgba(0,0,0,0.95)]">
                  {playerName}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Continuous Scrolling Championship Ticker */}
      <div
        className="relative z-40 h-[46px] w-full bg-[#040806] border-t-2 flex items-center overflow-hidden"
        style={{ borderColor: accent }}
      >
        <div
          className={`flex items-center gap-10 whitespace-nowrap font-mono text-[14px] font-black uppercase tracking-[0.24em] text-white/90 ${
            isAnimated ? 'animate-broadcast-ticker' : ''
          }`}
        >
          {[...champTicker, ...champTicker, ...champTicker, ...champTicker].map((txt, idx) => (
            <React.Fragment key={idx}>
              <span style={{ color: idx % 2 === 0 ? accent : primary }}>★</span>
              <span>{txt}</span>
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
