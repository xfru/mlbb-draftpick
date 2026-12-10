import React from 'react';
import { Crosshair, Flame, Globe, Sparkles } from 'lucide-react';
import { resolveThemePalette, resolveBrandLogos } from '../constants/templates.js';

const FF_CHARACTERS = [
  {
    name: 'Alok',
    src: '/games/ff-chars/alok.png',
    style: { left: '2%', bottom: '18px', height: '720px', zIndex: 14 },
    delay: '0s'
  },
  {
    name: 'Chrono',
    src: '/games/ff-chars/chrono.png',
    style: { left: '19.5%', bottom: '-24px', height: '770px', zIndex: 16 },
    delay: '0.8s'
  },
  {
    name: 'Kelly',
    src: '/games/ff-chars/kelly.png',
    style: { left: '40.5%', bottom: '-12px', height: '690px', zIndex: 18 },
    delay: '1.6s'
  },
  {
    name: 'Orion',
    src: '/games/ff-chars/orion.png',
    style: { right: '18%', bottom: '-22px', height: '750px', zIndex: 16 },
    delay: '0.4s'
  },
  {
    name: 'Skyler',
    src: '/games/ff-chars/skyler.png',
    style: { right: '1.5%', bottom: '28px', height: '720px', zIndex: 15 },
    delay: '1.2s'
  }
];

/**
 * FREE FIRE COMING SOON — 1:1 SWISS EDITORIAL POSTER OVERLAY (1920x1080)
 * Exact VNL-style poster layout translated to KG2 Esports Emerald + Cream + Champagne Gold,
 * featuring 5 full-body transparent Free Fire characters directly over colossal stretched typography.
 */
export default function FreeFireComingSoonScene({ state }) {
  const { match, theme, broadcast } = state;
  const { primary, accent } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match);
  const isAnimated = theme?.animateOverlay !== false;
  const cfg = broadcast?.ffSoon || {};

  const giantText = (cfg.giantText || 'FF 2026 S1').toUpperCase();
  const title = (cfg.title || 'KG2 FREE FIRE LEAGUE').toUpperCase();
  const dateLabel = (cfg.dateLabel || 'COMING SOON · 2026').toUpperCase();
  const note = (cfg.note || 'PENDAFTARAN SEGERA DIBUKA · SQUAD BATTLE ROYALE').toUpperCase();
  const dateParts = (cfg.dateStack || 'SOON|20|26').split('|').slice(0, 3);

  const creamHex = '#efe8d4';
  const emeraldPosterBg = '#0d6b3d';

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none flex flex-col justify-between animate-scene-enter"
      style={{ backgroundColor: '#060907' }}
    >
      {/* ==================== TOP 82%: BOLD SOLID EMERALD EDITORIAL CANVAS ==================== */}
      <div
        className="relative flex-1 w-full overflow-hidden flex flex-col justify-between"
        style={{
          background: `radial-gradient(ellipse 88% 82% at 50% 42%, ${primary} 0%, ${emeraldPosterBg} 48%, #094f2c 100%)`
        }}
      >
        {/* TOP 5-COLUMN MICRO REPEAT HEADER (EXACT REFERENCE RHYTHM) */}
        <div className="relative z-20 px-[88px] pt-[28px] flex items-center justify-between font-mono text-[13px] font-extrabold uppercase tracking-[0.42em] text-[#efe8d4]/85">
          <span>FREE FIRE</span>
          <span>FREE FIRE</span>
          <span>COMING SOON</span>
          <span>FREE FIRE</span>
          <span>FREE FIRE</span>
        </div>

        {/* COLOSSAL EDGE-TO-EDGE STRETCHED CREAM TYPOGRAPHY */}
        <div className="pointer-events-none absolute inset-x-[18px] top-[66px] bottom-[26px] z-[5] flex items-center justify-center overflow-hidden">
          <div
            className="font-display font-black uppercase text-center whitespace-nowrap leading-[0.74] tracking-[-0.03em]"
            style={{
              fontSize: giantText.length > 10 ? '420px' : '520px',
              color: creamHex,
              transform: 'scaleY(1.38)'
            }}
          >
            {giantText}
          </div>
        </div>

        {/* SWISS EDITORIAL MICRO-DETAILS TUCKED IN LETTER GAPS */}
        {/* 1. Upper-Left Circular Stamp Badge */}
        <div className="pointer-events-none absolute left-[530px] top-[98px] z-[10]">
          <div
            className={`w-[144px] h-[144px] rounded-full border-2 flex flex-col items-center justify-center text-center bg-[#0a5430]/92 ${
              isAnimated ? 'animate-logo-float' : ''
            }`}
            style={{ borderColor: creamHex }}
          >
            <Flame className="w-7 h-7 mb-1" style={{ color: accent }} />
            <span className="font-mono text-[10px] font-black uppercase tracking-[0.22em] text-[#efe8d4]">
              BOOYAH
            </span>
            <span className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#efe8d4]/80 mt-0.5">
              COMING SOON
            </span>
          </div>
        </div>

        {/* 2. Center-Left & Center-Right Repeated Editorial Micro Copy */}
        <div className="pointer-events-none absolute left-[640px] top-[445px] z-[10] font-display text-[20px] font-black uppercase leading-[0.9] text-[#efe8d4] opacity-90">
          <div>KG2</div>
          <div>BOOYAH</div>
          <div>LEAGUE</div>
        </div>

        <div className="pointer-events-none absolute left-[1065px] top-[320px] z-[10] space-y-5 font-mono text-[9.5px] font-extrabold uppercase leading-[1.25] tracking-[0.12em] text-[#efe8d4]/90 text-center">
          <div>
            FREE FIRE
            <br />
            TOURNAMENT
            <br />
            SMK KG2
          </div>
          <div>
            SQUAD
            <br />
            BATTLE
            <br />
            ROYALE
          </div>
          <div>
            COMING
            <br />
            SOON
            <br />
            2026
          </div>
        </div>

        {/* 3. Right Gap Stacked Date + 4 Editorial Circular Icons */}
        <div className="pointer-events-none absolute right-[378px] top-[110px] z-[10] flex flex-col items-center gap-2.5">
          <div className="flex flex-col items-center font-display text-[42px] font-black uppercase leading-[0.92] text-[#efe8d4] tracking-[0.04em]">
            {dateParts.map((part, idx) => (
              <React.Fragment key={idx}>
                <span>{part}</span>
                {idx < dateParts.length - 1 && (
                  <span className="w-1.5 h-1.5 my-1 rounded-full bg-[#efe8d4]" />
                )}
              </React.Fragment>
            ))}
          </div>

          <div className="mt-4 flex flex-col items-center gap-2.5 text-[#efe8d4]">
            <div className="w-11 h-11 rounded-full border-[1.5px] border-[#efe8d4] flex items-center justify-center bg-[#0a5430]/75">
              <Crosshair className="w-5 h-5 text-[#efe8d4]" />
            </div>
            <div className="w-11 h-11 rounded-full border-[1.5px] border-[#efe8d4] flex items-center justify-center bg-[#0a5430]/75">
              <Sparkles className="w-5 h-5 text-[#efe8d4]" />
            </div>
            <div className="w-11 h-11 rounded-full border-[1.5px] border-[#efe8d4] flex items-center justify-center bg-[#0a5430]/75">
              <Globe className="w-5 h-5 text-[#efe8d4]" />
            </div>
            <div
              className="w-11 h-11 rounded-full flex items-center justify-center font-mono text-[11px] font-black"
              style={{ backgroundColor: creamHex, color: emeraldPosterBg }}
            >
              KG2
            </div>
          </div>
        </div>

        {/* 4. Far-Right Vertical Edge Location Letters */}
        <div className="pointer-events-none absolute right-[28px] bottom-[44px] z-[10] flex flex-col items-center gap-1.5 font-mono text-[16px] font-black uppercase text-[#efe8d4]">
          {['B', 'E', 'K', 'A', 'S', 'I'].map((ch, idx) => (
            <span key={idx} className="leading-none">
              {ch}
            </span>
          ))}
        </div>

        {/* ==================== 5 FULL-BODY TRANSPARENT FREE FIRE CHARACTERS OVER GIANT TYPE ==================== */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {FF_CHARACTERS.map((char) => (
            <img
              key={char.name}
              src={char.src}
              alt={char.name}
              className={`absolute w-auto object-contain ${
                isAnimated ? 'animate-hero-float' : ''
              }`}
              style={{
                ...char.style,
                animationDelay: char.delay,
                filter: 'contrast(1.12) saturate(1.06) drop-shadow(0 24px 30px rgba(3, 18, 10, 0.72))'
              }}
            />
          ))}
        </div>
      </div>

      {/* ==================== BOTTOM 18%: SOLID PITCH-BLACK EDITORIAL FOOTER BAND ==================== */}
      <div className="relative z-30 h-[188px] w-full bg-[#060907] px-[78px] flex items-center justify-between gap-8">
        {/* Left: Emerald Emblem Square + Stacked League Title (Exact Reference Structure) */}
        <div className="flex items-center gap-6">
          <div
            className="w-[114px] h-[114px] flex items-center justify-center p-3 shrink-0"
            style={{ backgroundColor: primary }}
          >
            <img
              src={esportsLogo}
              alt="KG2 Esports"
              className="w-full h-full object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
            />
          </div>
          <div>
            <div
              className="font-mono text-[13px] font-extrabold uppercase tracking-[0.3em]"
              style={{ color: accent }}
            >
              FREE FIRE
            </div>
            <div className="font-display text-[50px] font-black uppercase tracking-[0.03em] text-white leading-[0.9] mt-1">
              {title}
            </div>
            <div className="font-mono text-[13px] font-bold uppercase tracking-[0.24em] text-white/55 mt-1.5">
              SMK KARYA GUNA 2 BEKASI
            </div>
          </div>
        </div>

        {/* Right: Event Date + Organizer Badges (Exact Reference Right Stack) */}
        <div className="flex flex-col items-end justify-center gap-4 text-right">
          <div className="flex items-center gap-8 font-mono text-[20px] font-black uppercase tracking-[0.14em] text-[#efe8d4]">
            <span>{note}</span>
            <span style={{ color: accent }}>{dateLabel}</span>
          </div>

          <div className="flex items-center gap-4">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-white/50">
              ORGANIZED BY:
            </span>
            <div
              className="h-[46px] px-5 flex items-center gap-2.5"
              style={{ backgroundColor: primary }}
            >
              <img src={esportsLogo} alt="KG2" className="h-[26px] w-auto object-contain" />
              <span className="font-mono text-[12px] font-black uppercase tracking-[0.2em] text-[#050a08]">
                KG2 ESPORTS
              </span>
            </div>
            <div
              className="h-[46px] px-5 flex items-center gap-2.5"
              style={{ backgroundColor: accent }}
            >
              <img
                src={tournamentLogo}
                alt="Tournament"
                className="h-[26px] max-w-[90px] w-auto object-contain"
              />
              <span className="font-mono text-[12px] font-black uppercase tracking-[0.16em] text-[#050a08]">
                ESPORT.SMKKG2.SCH.ID
              </span>
            </div>
            <div className="font-mono text-[9.5px] font-bold uppercase leading-[1.25] tracking-[0.12em] text-white/45 text-left pl-1">
              ALL RIGHTS
              <br />
              RESERVED
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
