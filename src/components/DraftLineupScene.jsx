import React from 'react';
import { Swords, Shield } from 'lucide-react';
import RoleIcon, { DEFAULT_PLAYER_ROLES, getRoleDisplayIndices } from './RoleIcon.jsx';
import { getActiveThemePack, resolveBrandLogos, resolveThemePalette } from '../constants/templates.js';

const ROLE_LABELS = {
  exp: 'EXP LANE',
  jungle: 'JUNGLER',
  mid: 'MID LANE',
  gold: 'GOLD LANE',
  roam: 'ROAMER'
};

export const LINEUP_MODES = [
  {
    id: 'blue',
    label: '1 Tim (Blue Side)',
    desc: '5 kartu hero penuh untuk Tim Blue Side'
  },
  {
    id: 'red',
    label: '1 Tim (Red Side)',
    desc: '5 kartu hero penuh untuk Tim Red Side'
  },
  {
    id: 'both',
    label: 'Full 2 Tim (10 Hero)',
    desc: 'Susunan lengkap 2 tim beserta 10 hero dalam 1 layar'
  }
];

/**
 * Tactical Reticle Portrait Card matching the exact reference aesthetic:
 * Outer corner brackets ⌜ ⌝, inner vibrant framed Hero Portrait,
 * middle T-ticks ⊢ ⊣, solid vibrant Player Nameplate block, and bottom brackets ⌞ ⌟!
 */
function ReticleHeroCard({
  hero,
  playerName,
  roleId,
  frameColor,
  badgeBg,
  badgeText = '#07100c',
  showHeroName = true,
  compact = false,
  delayMs = 0
}) {
  const cardW = compact ? 'w-[154px]' : 'w-[258px]';
  const portraitH = compact ? 'h-[228px]' : 'h-[416px]';
  const padOuter = compact ? 'p-[9px]' : 'p-[13px]';
  const bracketSize = compact ? 'w-[11px] h-[11px]' : 'w-[16px] h-[16px]';

  return (
    <div
      className={`${cardW} flex flex-col select-none animate-opening-2`}
      style={{ animationDelay: `${delayMs}ms` }}
    >
      {/* UPPER PORTRAIT SECTION WITH ⌜ ⌝ RETICLES */}
      <div className={`relative ${padOuter} pb-[8px]`}>
        {/* Top-Left ⌜ */}
        <span
          className={`absolute top-0 left-0 ${bracketSize} border-t-[2.5px] border-l-[2.5px] border-[#f4f4f0]`}
        />
        {/* Top-Right ⌝ */}
        <span
          className={`absolute top-0 right-0 ${bracketSize} border-t-[2.5px] border-r-[2.5px] border-[#f4f4f0]`}
        />

        {/* Framed Hero Portrait Box */}
        <div
          className={`relative w-full ${portraitH} overflow-hidden bg-[#0a100d]`}
          style={{
            border: `2.5px solid ${frameColor}`,
            boxShadow: `0 14px 36px rgba(0,0,0,0.65), inset 0 0 28px ${frameColor}28`
          }}
        >
          {/* Subtle Inner Radial Backlight */}
          <div
            className="absolute inset-0 opacity-45"
            style={{
              background: `radial-gradient(circle at 50% 35%, ${frameColor}55 0%, transparent 72%)`
            }}
          />

          {hero?.portrait || hero?.icon ? (
            <img
              src={hero.portrait || hero.icon}
              alt={hero.name}
              className="relative z-10 w-full h-full object-cover object-top animate-hero-float"
            />
          ) : (
            <div className="relative z-10 w-full h-full flex flex-col items-center justify-center gap-2 opacity-35">
              <Shield className={compact ? 'w-8 h-8' : 'w-12 h-12'} style={{ color: frameColor }} />
              <span className="font-mono text-[10px] uppercase tracking-widest text-white/60">
                NO PICK
              </span>
            </div>
          )}

          {/* Top-Left MLBB Lane Role Badge */}
          <div
            className={`absolute top-2.5 left-2.5 z-20 flex items-center justify-center ${
              compact ? 'w-6 h-6' : 'w-8 h-8'
            } bg-black/75 backdrop-blur-sm`}
            style={{ border: `1px solid ${frameColor}88`, color: frameColor }}
          >
            <RoleIcon role={roleId} className={compact ? 'w-3.5 h-3.5' : 'w-5 h-5'} />
          </div>

          {/* Bottom Gradient + Hero Name Overlay */}
          {showHeroName && hero?.name && (
            <div className="absolute inset-x-0 bottom-0 z-20 pt-10 pb-2 px-2.5 bg-gradient-to-t from-black/95 via-black/65 to-transparent text-center">
              <div
                className={`font-display ${
                  compact ? 'text-[15px]' : 'text-[22px]'
                } font-bold uppercase tracking-[0.12em] text-[#f8f5ec] leading-none truncate`}
              >
                {hero.name}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* MIDDLE T-JUNCTION RETICLES (⊢  ⊣) */}
      <div className="relative h-[8px] flex items-center justify-between">
        <span className="w-[12px] h-[12px] -mt-[2px] border-l-[2.5px] border-[#f4f4f0] flex items-center">
          <span className="w-full h-[2.5px] bg-[#f4f4f0]" />
        </span>
        <span className="w-[12px] h-[12px] -mt-[2px] border-r-[2.5px] border-[#f4f4f0] flex items-center">
          <span className="w-full h-[2.5px] bg-[#f4f4f0]" />
        </span>
      </div>

      {/* LOWER PLAYER NAMEPLATE BLOCK WITH ⌞ ⌟ RETICLES */}
      <div className={`relative ${padOuter} pt-[6px]`}>
        <div
          className={`w-full ${
            compact ? 'h-[32px] text-[12px]' : 'h-[42px] text-[15px]'
          } px-2 flex items-center justify-center font-sans font-extrabold uppercase tracking-[0.12em] truncate`}
          style={{
            backgroundColor: badgeBg,
            color: badgeText
          }}
        >
          {playerName || 'PLAYER'}
        </div>

        {/* Bottom-Left ⌞ */}
        <span
          className={`absolute bottom-0 left-0 ${bracketSize} border-b-[2.5px] border-l-[2.5px] border-[#f4f4f0]`}
        />
        {/* Bottom-Right ⌟ */}
        <span
          className={`absolute bottom-0 right-0 ${bracketSize} border-b-[2.5px] border-r-[2.5px] border-[#f4f4f0]`}
        />
      </div>
    </div>
  );
}

export default function DraftLineupScene({ state, heroMap }) {
  const { teams, match, theme, broadcast } = state;
  const pack = getActiveThemePack(theme);

  const mode = broadcast?.lineup?.mode || 'both'; // 'blue' | 'red' | 'both'
  const showHeroNames = broadcast?.lineup?.showHeroNames !== false;
  const showBans = broadcast?.lineup?.showBans !== false;

  const goldHex = theme?.accentColor || pack.accentColor || '#d6bd7c';
  const secHex = theme?.secondaryColor || pack.secondaryColor || '#25c471';
  const bgHex = theme?.bgColor || pack.bgColor || '#08120e';

  // Harmonize top banner & card frame colors to KG2 Emerald + Champagne Gold & active MLBB Theme Pack!
  const isKg2Default = (theme?.packId || 'kg2-mythic-emerald') === 'kg2-mythic-emerald';
  const primaryBannerA = isKg2Default ? '#17b265' : secHex;
  const primaryBannerB = isKg2Default ? '#0d7e45' : pack.bgMid || '#14261d';

  const blueAccent = isKg2Default ? '#25c471' : theme?.blueColor || pack.blueColor || '#25c471';
  const redAccent = isKg2Default ? '#d6bd7c' : theme?.redColor || pack.redColor || '#f43f5e';

  const activeSingleSide = mode === 'red' ? 'red' : 'blue';
  const singleTeam = teams?.[activeSingleSide] || {};
  const singleAccent =
    mode === 'red'
      ? isKg2Default
        ? '#d6bd7c'
        : redAccent
      : isKg2Default
        ? '#25c471'
        : blueAccent;

  const bannerMainColor =
    mode === 'red' && !isKg2Default
      ? redAccent
      : mode === 'red' && isKg2Default
        ? '#c8ab6a'
        : primaryBannerA;
  const bannerDeepColor =
    mode === 'red' && isKg2Default ? '#8a7038' : primaryBannerB;
  const bannerDarkText =
    mode === 'red' && isKg2Default ? '#0d0b07' : '#ffffff';

  const { tournamentLogo: mainLogoUrl, esportsLogo: organizerLogoUrl } = resolveBrandLogos(match);
  const rawPal = resolveThemePalette(theme);
  const pal = {
    bgHex: rawPal.bg || '#08120e',
    bgMid: rawPal.bgMid || '#10261d',
    secHex: rawPal.primary || '#25c471',
    goldHex: rawPal.accent || '#d6bd7c',
    blueHex: rawPal.blue || '#38bdf8',
    redHex: rawPal.red || '#f43f5e'
  };

  const renderBanRow = (side, align = 'left') => {
    const bans = (teams?.[side]?.bans || []).filter(Boolean);
    if (!showBans || bans.length === 0) return null;
    return (
      <div
        className={`flex items-center gap-1.5 ${
          align === 'right' ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-white/45 px-1">
          BAN
        </span>
        {bans.map((hid, idx) => {
          const h = heroMap?.get(hid);
          return (
            <div
              key={`${hid}-${idx}`}
              className="w-8 h-8 overflow-hidden border border-white/20 bg-black/70 relative"
            >
              {h?.icon && (
                <img
                  src={h.icon}
                  alt={h.name}
                  className="w-full h-full object-cover grayscale contrast-125 opacity-75"
                />
              )}
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="w-full h-[1.5px] bg-rose-500/85 -rotate-45" />
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  /* ============================================================================
     SINGLE-TEAM EDITORIAL 5-COLUMN POSTER (Inspired by Hero of the Season ref)
     100% Theme-Synced Colors (KIL S1 Emerald + Champagne Gold / Active Pack)
     ============================================================================ */
  if (mode !== 'both') {
    const teamName = singleTeam.name || (activeSingleSide === 'blue' ? 'BLUE TEAM' : 'RED TEAM');
    const teamNameLen = teamName.length;
    const teamFontSize =
      teamNameLen > 20 ? 'text-[74px]' : teamNameLen > 14 ? 'text-[92px]' : 'text-[114px]';
    const sideLabel = activeSingleSide === 'blue' ? 'BLUE SIDE' : 'RED SIDE';
    const sideAccent = activeSingleSide === 'blue' ? pal.secHex : pal.goldHex;
    const sideCounterAccent = activeSingleSide === 'blue' ? pal.goldHex : pal.secHex;

    return (
      <div
        key={`single-${mode}`}
        className="w-[1920px] h-[1080px] relative overflow-hidden select-none animate-scene-enter"
        style={{ backgroundColor: pal.bgHex }}
      >
        {/* TOP MICRO EDITORIAL STRIP (Floating cleanly across top of 5 columns) */}
        <div
          className="absolute top-0 inset-x-0 z-30 h-[52px] px-10 flex items-center justify-between border-b"
          style={{
            backgroundColor: `${pal.bgHex}e6`,
            borderColor: `${pal.goldHex}30`
          }}
        >
          <div className="flex items-center gap-3 font-mono text-[12px] font-extrabold uppercase tracking-[0.24em]">
            <span className="w-2.5 h-2.5" style={{ backgroundColor: sideAccent }} />
            <span style={{ color: sideAccent }}>{sideLabel}</span>
            <span className="text-white/35">·</span>
            <span className="text-white/80">OFFICIAL DRAFT LINEUP</span>
          </div>

          <div
            className="font-mono text-[13px] font-extrabold uppercase tracking-[0.32em]"
            style={{ color: pal.goldHex }}
          >
            {match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE'}
          </div>

          <div className="font-mono text-[12px] font-bold uppercase tracking-[0.2em] text-white/75">
            {match?.matchLabel || 'GROUP STAGE'} ·{' '}
            <span style={{ color: pal.goldHex }}>BO{match?.bestOf || 3}</span>
          </div>
        </div>

        {/* 5 FULL-BLEED VERTICAL HERO COLUMNS (Edge-to-Edge like Reference Poster) */}
        <div className="absolute inset-x-0 top-[52px] bottom-[210px] z-10 grid grid-cols-5">
          {getRoleDisplayIndices(singleTeam.roles || DEFAULT_PLAYER_ROLES).map((idx, displayIdx) => {
            const hid = singleTeam.picks?.[idx];
            const hero = hid ? heroMap?.get(hid) : null;
            const playerName = singleTeam.players?.[idx] || `PLAYER ${displayIdx + 1}`;
            const roleId = singleTeam.roles?.[idx] || DEFAULT_PLAYER_ROLES[idx] || 'exp';
            const roleLabel = ROLE_LABELS[roleId] || roleId.toUpperCase();
            // Subtle upward diagonal climb from left (col 0) to right (col 4) matching the slanted lower banner!
            const bottomLift = 34 + displayIdx * 14;

            return (
              <div
                key={idx}
                className="relative h-full overflow-hidden border-r last:border-r-0 animate-opening-2"
                style={{
                  animationDelay: `${displayIdx * 65}ms`,
                  borderColor: `${pal.goldHex}30`,
                  background: `linear-gradient(180deg, ${pal.bgMid} 0%, ${pal.bgHex} 78%, #040706 100%)`
                }}
              >
                {/* Subtle Geometric Tech Lines behind Hero (matching reference column accents) */}
                <div
                  className="pointer-events-none absolute inset-0 opacity-[0.14]"
                  style={{
                    backgroundImage: `linear-gradient(125deg, transparent 48%, ${sideAccent}55 49%, transparent 50%), linear-gradient(-55deg, transparent 62%, ${pal.goldHex}40 63%, transparent 64%)`
                  }}
                />
                {/* Soft Top Ambient Backlight */}
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-[360px] opacity-35"
                  style={{
                    background: `radial-gradient(ellipse at 50% 18%, ${idx % 2 === 0 ? sideAccent : pal.goldHex}66 0%, transparent 72%)`
                  }}
                />

                {/* Full-Bleed Dramatic Hero Portrait */}
                {hero?.portrait || hero?.icon ? (
                  <img
                    src={hero.portrait || hero.icon}
                    alt={hero.name}
                    className="relative z-10 w-full h-full object-cover object-top scale-[1.06] animate-hero-float"
                    style={{ animationDelay: `${idx * 0.45}s` }}
                  />
                ) : (
                  <div className="relative z-10 w-full h-full flex flex-col items-center justify-center gap-3 opacity-30 pb-24">
                    <Shield className="w-16 h-16" style={{ color: sideAccent }} />
                    <span className="font-mono text-xs uppercase tracking-[0.25em] text-white/60">
                      NO PICK
                    </span>
                  </div>
                )}

                {/* Top-Left Pick Number & Role Emblem */}
                <div
                  className="absolute top-5 left-5 z-20 flex items-center gap-2 px-2.5 py-1.5 bg-black/75 backdrop-blur-sm border"
                  style={{ borderColor: `${sideAccent}70` }}
                >
                  <span style={{ color: sideAccent }}>
                    <RoleIcon role={roleId} className="w-4 h-4" />
                  </span>
                  <span className="font-mono text-[11px] font-extrabold uppercase tracking-[0.16em] text-white/90">
                    0{displayIdx + 1}
                  </span>
                </div>

                {/* Deep Bottom Vignette Gradient for Razor-Sharp Typography */}
                <div
                  className="pointer-events-none absolute inset-0 z-20"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(4,8,6,0.18) 0%, transparent 26%, rgba(4,8,6,0.45) 56%, rgba(4,8,6,0.92) 82%, rgba(4,8,6,0.99) 100%)'
                  }}
                />

                {/* Staggered Diagonal Hero + Player + Role Typography */}
                <div
                  className="absolute inset-x-0 z-30 px-5 text-center flex flex-col items-center"
                  style={{ bottom: `${bottomLift}px` }}
                >
                  {/* Player Name + Pick Tag (like PICK / WINRATE in reference) */}
                  <div className="inline-flex items-center gap-1.5 font-mono text-[13px] font-extrabold uppercase tracking-[0.16em] text-white/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
                    <span style={{ color: sideAccent }}>{playerName}</span>
                  </div>

                  {/* Hero Name (Giant Bold Condensed White) */}
                  {showHeroNames && (
                    <div className="font-display text-[46px] font-black uppercase tracking-[0.03em] leading-[0.94] text-white mt-1 drop-shadow-[0_6px_18px_rgba(0,0,0,0.95)] truncate max-w-full">
                      {hero?.name || 'OPEN SLOT'}
                    </div>
                  )}

                  {/* Lane Role Subtitle (like DSL / SUPPORT / MIDLANE in reference) */}
                  <div
                    className="mt-1.5 font-mono text-[13px] font-extrabold uppercase tracking-[0.24em] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
                    style={{ color: sideCounterAccent }}
                  >
                    {roleLabel}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* SLANTED DARK LOWER BANNER (Matching Reference's Dramatic Diagonal Footer) */}
        <div
          className="absolute inset-x-0 bottom-0 h-[345px] z-30 overflow-hidden"
          style={{
            clipPath: 'polygon(0 24%, 100% 0%, 100% 100%, 0 100%)',
            background: `linear-gradient(135deg, #050a08 0%, ${pal.bgHex} 52%, ${pal.bgMid} 100%)`
          }}
        >
          {/* Glowing Diagonal Top Seam Line along the Slant */}
          <div
            className="pointer-events-none absolute -top-[4px] -left-[2%] w-[104%] h-[6px]"
            style={{
              transform: 'rotate(-2.45deg)',
              transformOrigin: 'left center',
              top: '83px',
              background: `linear-gradient(90deg, ${sideAccent} 0%, ${pal.goldHex} 50%, ${sideAccent} 100%)`,
              boxShadow: `0 0 28px ${sideAccent}`
            }}
          />

          {/* Subtle Diagonal Energy Grid Lines inside Banner */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage: `repeating-linear-gradient(-45deg, ${sideAccent} 0px, ${sideAccent} 1.5px, transparent 1.5px, transparent 34px)`
            }}
          />

          {/* Subtle Side Accent Glows (Theme-Synced Shards) */}
          <div
            className="pointer-events-none absolute -left-16 bottom-6 w-[280px] h-[220px] opacity-25 blur-3xl"
            style={{ backgroundColor: sideAccent }}
          />
          <div
            className="pointer-events-none absolute -right-16 top-8 w-[280px] h-[220px] opacity-20 blur-3xl"
            style={{ backgroundColor: pal.goldHex }}
          />

          {/* Center Giant Team Name + KIL S1 Crest (Tilted slightly to match diagonal poster energy) */}
          <div className="relative z-10 w-full h-full flex flex-col justify-end pb-7 px-14">
            <div
              className="flex flex-col items-center text-center mb-5"
              style={{ transform: 'rotate(-1.6deg)' }}
            >
              {/* Flanking Micro Labels */}
              <div className="flex items-center gap-6 font-mono text-[12px] font-extrabold uppercase tracking-[0.28em] text-white/70 mb-1">
                <span>{match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE'}</span>
                <span className="w-2 h-2" style={{ backgroundColor: pal.goldHex }} />
                <span style={{ color: sideAccent }}>{sideLabel} · 5 HERO LINEUP</span>
              </div>

              {/* MASSIVE TEAM NAME */}
              <h1
                className={`font-display ${teamFontSize} font-black uppercase italic tracking-[0.02em] leading-[0.88] text-white drop-shadow-[0_12px_32px_rgba(0,0,0,0.9)] max-w-[1640px] truncate`}
              >
                {teamName}
              </h1>
            </div>

            {/* Bottom Credits & Optional Ban Strip */}
            <div className="flex items-center justify-between gap-6 border-t border-white/10 pt-3.5">
              {/* Left: KG2 Esports Brand */}
              <div className="flex items-center gap-3.5 min-w-[340px]">
                <img
                  src={organizerLogoUrl}
                  alt="KG2 Esports"
                  className="h-[34px] w-auto object-contain"
                />
                <div className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-white/60">
                  KG2 ESPORTS · OFFICIAL BROADCAST
                </div>
              </div>

              {/* Center: Optional Banned Heroes */}
              <div className="flex items-center justify-center">
                {renderBanRow(activeSingleSide, 'left')}
              </div>

              {/* Right: KIL S1 Official Tournament Logo */}
              <div className="flex items-center justify-end gap-4 min-w-[340px]">
                <img
                  src={mainLogoUrl}
                  alt="KIL S1"
                  className="h-[38px] max-w-[180px] w-auto object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ============================================================================
     FULL 2-TEAM (10 HEROES) SYMMETRIC VCT EDITORIAL POSTER
     5 Blue Vertical Strips | Center KIL S1 Brand & Match Box | 5 Red Strips
     + 3-Row Stacked Kinetic Team Names & Bracketed Bottom Broadcast Footer
     ============================================================================ */
  const renderVctWing = (side) => {
    const isBlue = side === 'blue';
    const team = teams?.[side] || {};
    const accent = isBlue ? pal.secHex : pal.goldHex;
    const teamTitle = team.name || (isBlue ? 'BLUE TEAM' : 'RED TEAM');

    return (
      <div className="flex-1 h-full flex flex-col justify-between min-w-0">
        {/* 5 Tall Vertical Hero Strips */}
        <div className="flex-1 grid grid-cols-5 gap-[5px] min-h-0">
          {getRoleDisplayIndices(team.roles || DEFAULT_PLAYER_ROLES).map((idx, displayIdx) => {
            const hid = team.picks?.[idx];
            const hero = hid ? heroMap?.get(hid) : null;
            const playerName = team.players?.[idx] || `PLAYER ${isBlue ? displayIdx + 1 : displayIdx + 6}`;
            const roleId = team.roles?.[idx] || DEFAULT_PLAYER_ROLES[idx] || 'exp';
            const roleLabel = ROLE_LABELS[roleId] || roleId.toUpperCase();

            return (
              <div
                key={`${side}-${idx}`}
                className="relative h-full overflow-hidden animate-opening-2"
                style={{
                  animationDelay: `${(isBlue ? displayIdx : 4 - displayIdx) * 55}ms`,
                  background: `linear-gradient(180deg, ${pal.bgHex} 0%, ${pal.bgMid} 50%, ${pal.bgHex} 100%)`
                }}
              >
                {/* Full-Height Hero Portrait */}
                {hero?.portrait || hero?.icon ? (
                  <img
                    src={hero.portrait || hero.icon}
                    alt={hero.name}
                    className="w-full h-full object-cover object-top scale-[1.06] animate-hero-float"
                    style={{
                      animationDelay: `${idx * 0.45}s`,
                      filter: 'contrast(1.06) saturate(0.92)'
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 opacity-25">
                    <Shield className="w-10 h-10" style={{ color: accent }} />
                    <span className="font-mono text-[9px] uppercase tracking-widest text-white/60">
                      OPEN
                    </span>
                  </div>
                )}

                {/* Soft Top & Bottom Matte Vignettes (Blending seamlessly into Dark Stage like VCT ref!) */}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: `linear-gradient(180deg, ${pal.bgHex} 0%, rgba(6,12,10,0.18) 16%, transparent 40%, rgba(6,12,10,0.45) 68%, ${pal.bgHex} 100%)`
                  }}
                />

                {/* Top Role Icon Micro Badge */}
                <div
                  className="absolute top-5 left-1/2 -translate-x-1/2 z-20 w-7 h-7 flex items-center justify-center bg-black/70 border"
                  style={{ borderColor: `${accent}66`, color: accent }}
                >
                  <RoleIcon role={roleId} className="w-4 h-4" />
                </div>

                {/* Stylized Vertical / Tilted Bold Accent Name Overlay (Signature VCT Brush-Style Energy!) */}
                <div className="pointer-events-none absolute inset-x-0 bottom-[74px] top-[34%] z-20 flex items-center justify-center overflow-hidden">
                  <span
                    className="font-display italic font-black uppercase tracking-[0.04em] whitespace-nowrap select-none"
                    style={{
                      color: accent,
                      fontSize: '42px',
                      lineHeight: 1,
                      transform: 'rotate(-76deg)',
                      opacity: 0.92,
                      textShadow: `0 4px 18px rgba(0,0,0,0.92), 0 0 20px ${accent}55`
                    }}
                  >
                    {showHeroNames && hero?.name ? hero.name : playerName}
                  </span>
                </div>

                {/* Clean Bottom Player Name & Role Label */}
                <div className="absolute inset-x-0 bottom-3 z-30 px-1.5 text-center">
                  <div className="font-sans text-[12px] font-extrabold uppercase tracking-[0.08em] text-white truncate drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                    {playerName}
                  </div>
                  <div
                    className="font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] truncate mt-0.5"
                    style={{ color: accent }}
                  >
                    {roleLabel}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* 3-Row Stacked Kinetic Team Name Echo (Exact Match to VCT Bottom Corners!) */}
        <div
          className={`pt-4 pb-1 overflow-hidden ${isBlue ? 'text-left' : 'text-right'}`}
        >
          <div
            className="font-display text-[36px] font-black uppercase tracking-[0.03em] leading-[0.82] truncate opacity-28 select-none"
            style={{ color: accent }}
          >
            {teamTitle}
          </div>
          <div
            className="font-display text-[38px] font-black uppercase tracking-[0.03em] leading-[0.9] truncate"
            style={{ color: accent }}
          >
            {teamTitle}
          </div>
          <div
            className="font-display text-[36px] font-black uppercase tracking-[0.03em] leading-[0.82] truncate opacity-28 select-none"
            style={{ color: accent }}
          >
            {teamTitle}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      key="both-vct"
      className="w-[1920px] h-[1080px] relative overflow-hidden flex flex-col justify-between px-[54px] py-[38px] select-none animate-scene-enter"
      style={{
        background: `radial-gradient(ellipse 80% 70% at 50% 45%, ${pal.bgMid} 0%, ${pal.bgHex} 62%, #050907 100%)`
      }}
    >
      {/* Subtle Matte Film Grain / Editorial Grid Lines */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
          backgroundSize: '96px 96px'
        }}
      />

      {/* TOP MICRO CORNER METADATA (Like (2021) + ■ VALORANT CHAMPIONS TOUR) */}
      <div className="relative z-20 flex items-center justify-between font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-white/60 pb-4">
        <div className="flex items-center gap-3">
          <span className="text-white/40">(KIL S1)</span>
          <span style={{ color: pal.secHex }}>BLUE SIDE</span>
          <span className="text-white/30">VS</span>
          <span style={{ color: pal.goldHex }}>RED SIDE</span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="w-2 h-2" style={{ backgroundColor: pal.secHex }} />
          <span className="text-white/85">
            {match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE'}
          </span>
        </div>
      </div>

      {/* MAIN 3-COLUMN STAGE: 5 BLUE HEROES | CENTER BRAND & MATCH PILLAR | 5 RED HEROES */}
      <div className="relative z-10 flex-1 flex items-stretch gap-6 min-h-0">
        {/* LEFT WING: BLUE SIDE (5 HEROES + STACKED TEAM TITLE) */}
        {renderVctWing('blue')}

        {/* CENTER BRAND & MATCH PILLAR (Like VCT Challengers Center Column) */}
        <div className="w-[340px] shrink-0 flex flex-col items-center justify-between py-6 px-3 text-center">
          <div className="flex-1 flex flex-col items-center justify-center">
            {/* Official KIL S1 Logo */}
            <img
              src={mainLogoUrl}
              alt="KIL S1"
              className="h-[108px] max-w-[290px] w-auto object-contain drop-shadow-[0_12px_30px_rgba(0,0,0,0.85)] animate-logo-float"
            />

            {/* Tournament Eyebrow */}
            <div
              className="mt-7 font-mono text-[12px] font-extrabold uppercase tracking-[0.3em]"
              style={{ color: pal.secHex }}
            >
              MOBILE LEGENDS
            </div>

            {/* Bold Flanked Title (Like — CHALLENGERS —) */}
            <div className="mt-2 flex items-center justify-center gap-3 w-full">
              <span className="w-6 h-[3px]" style={{ backgroundColor: pal.goldHex }} />
              <h1 className="font-display text-[52px] font-black uppercase tracking-[0.04em] leading-[0.88] text-white">
                LINEUP
              </h1>
              <span className="w-6 h-[3px]" style={{ backgroundColor: pal.goldHex }} />
            </div>

            {/* Match Label Subtitle */}
            <div className="mt-2.5 font-mono text-[14px] font-extrabold uppercase tracking-[0.22em] text-white/85">
              {match?.matchLabel || 'GROUP STAGE'}
            </div>

            {/* Bordered Score & BO Box (Exact Match to Reference Date Box!) */}
            <div
              className="mt-8 px-7 py-3.5 border-2 bg-black/45"
              style={{ borderColor: `${pal.goldHex}b5` }}
            >
              <div className="flex items-center justify-center gap-4 font-display text-[38px] font-black leading-none tabular-nums">
                <span style={{ color: pal.secHex }}>{teams.blue.score ?? 0}</span>
                <span className="font-mono text-[14px] text-white/40 tracking-widest">VS</span>
                <span style={{ color: pal.goldHex }}>{teams.red.score ?? 0}</span>
              </div>
              <div className="mt-1.5 font-mono text-[12px] font-extrabold uppercase tracking-[0.24em] text-white/75">
                BEST OF {match?.bestOf || 3}
              </div>
            </div>
          </div>

          {/* Center Bottom Bracketed Organizer Strip (Like [ ORGANIZED BY | PARTNER ]) */}
          <div className="relative w-full px-4 py-3 mt-4">
            <span
              className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2"
              style={{ borderColor: `${pal.goldHex}80` }}
            />
            <span
              className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2"
              style={{ borderColor: `${pal.goldHex}80` }}
            />
            <span
              className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2"
              style={{ borderColor: `${pal.goldHex}80` }}
            />
            <span
              className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2"
              style={{ borderColor: `${pal.goldHex}80` }}
            />

            <div className="font-mono text-[9px] font-bold uppercase tracking-[0.24em] text-white/45 mb-2">
              ORGANIZED BY
            </div>
            <div className="flex items-center justify-center gap-3">
              <img
                src={organizerLogoUrl}
                alt="KG2 Esports"
                className="h-[30px] w-auto object-contain"
              />
              <span className="font-display text-[17px] font-black uppercase tracking-[0.14em] text-white">
                KG2 ESPORTS
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT WING: RED SIDE (5 HEROES + STACKED TEAM TITLE) */}
        {renderVctWing('red')}
      </div>

      {/* BOTTOM BAN STRIP + CORNER MARK */}
      {showBans && (
        <div className="relative z-20 flex items-center justify-between pt-3 mt-2 border-t border-white/[0.08]">
          <div>{renderBanRow('blue', 'left')}</div>
          <div className="font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-white/40">
            ESPORT SMK KARYA GUNA 2 BEKASI · (KG2)
          </div>
          <div>{renderBanRow('red', 'right')}</div>
        </div>
      )}
    </div>
  );
}

