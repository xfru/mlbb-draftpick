import React from 'react';
import { Crosshair, Flame, Globe, Sparkles } from 'lucide-react';
import { resolveThemePalette, resolveBrandLogos } from '../constants/templates.js';

const FF_EMBERS = [
  { left: '9%', bottom: '18%', size: 8, delay: '0s', dur: '4.8s' },
  { left: '24%', bottom: '22%', size: 6, delay: '1.1s', dur: '5.6s' },
  { left: '42%', bottom: '16%', size: 9, delay: '2.0s', dur: '4.6s' },
  { left: '61%', bottom: '20%', size: 7, delay: '0.6s', dur: '5.3s' },
  { left: '78%', bottom: '17%', size: 9, delay: '1.7s', dur: '4.9s' },
  { left: '91%', bottom: '24%', size: 6, delay: '2.6s', dur: '5.5s' }
];

/**
 * FREE FIRE COMING SOON — SWISS EDITORIAL POSTER OVERLAY (1920x1080)
 * Inspired by bold full-bleed condensed typography posters (VNL Editorial Style),
 * adapted 100% to KG2 Esports Emerald + Champagne Gold + Cream palette.
 */
export default function FreeFireComingSoonScene({ state }) {
  const { match, theme, broadcast } = state;
  const { bg, primary, accent } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match);
  const isAnimated = theme?.animateOverlay !== false;
  const cfg = broadcast?.ffSoon || {};

  const giantText = (cfg.giantText || 'FF 2026 S1').toUpperCase();
  const title = (cfg.title || 'KG2 FREE FIRE LEAGUE').toUpperCase();
  const dateLabel = (cfg.dateLabel || 'COMING SOON · 2026').toUpperCase();
  const note = (cfg.note || 'PENDAFTARAN SEGERA DIBUKA · SQUAD BATTLE ROYALE').toUpperCase();
  const dateParts = (cfg.dateStack || 'SOON|20|26').split('|').slice(0, 3);

  const creamHex = '#f1ead8';

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none flex flex-col justify-between animate-scene-enter"
      style={{ backgroundColor: '#060907' }}
    >
      {/* ==================== TOP 82%: BOLD KG2 EMERALD EDITORIAL POSTER STAGE ==================== */}
      <div
        className="relative flex-1 w-full overflow-hidden flex flex-col justify-between"
        style={{
          background: `radial-gradient(ellipse 80% 75% at 50% 42%, ${primary} 0%, #0d6c3e 42%, #084729 82%, #052c1a 100%)`
        }}
      >
        {/* Subtle Tactical Micro-Grid Texture */}
        <div
          className={`pointer-events-none absolute inset-0 opacity-[0.09] ${
            isAnimated ? 'animate-mlbb-grid' : ''
          }`}
          style={{
            backgroundImage: `linear-gradient(${creamHex}55 1px, transparent 1px), linear-gradient(90deg, ${creamHex}55 1px, transparent 1px)`,
            backgroundSize: '64px 64px'
          }}
        />

        {/* TOP 5-COLUMN MICRO REPEAT HEADER (EXACT REFERENCE RHYTHM) */}
        <div className="relative z-20 px-[72px] pt-[26px] flex items-center justify-between font-mono text-[13px] font-black uppercase tracking-[0.38em] text-[#f1ead8]/80">
          <span>FREE FIRE</span>
          <span>FREE FIRE</span>
          <span>COMING SOON</span>
          <span>FREE FIRE</span>
          <span>FREE FIRE</span>
        </div>

        {/* COLOSSAL EDGE-TO-EDGE CONDENSED CREAM TYPOGRAPHY */}
        <div className="pointer-events-none absolute inset-x-[24px] inset-y-[54px] z-[5] flex items-center justify-center overflow-hidden">
          <div
            className="font-display font-black uppercase text-center whitespace-nowrap leading-[0.76] tracking-[-0.03em]"
            style={{
              fontSize: giantText.length > 10 ? '390px' : '490px',
              color: creamHex,
              transform: 'scaleY(1.32)',
              textShadow: '0 22px 60px rgba(3, 18, 10, 0.45)'
            }}
          >
            {giantText}
          </div>
        </div>

        {/* SWISS EDITORIAL MICRO-GRAPHICS TUCKED IN LETTER GAPS */}
        {/* 1. Upper-Left Circular Rotating Stamp Badge */}
        <div className="pointer-events-none absolute left-[490px] top-[98px] z-[15]">
          <div
            className={`w-[148px] h-[148px] rounded-full border-2 flex flex-col items-center justify-center text-center bg-[#084729]/90 shadow-xl ${
              isAnimated ? 'animate-logo-float' : ''
            }`}
            style={{ borderColor: creamHex }}
          >
            <Flame className="w-8 h-8 mb-1" style={{ color: accent }} />
            <span className="font-mono text-[11px] font-black uppercase tracking-[0.22em] text-[#f1ead8]">
              BOOYAH
            </span>
            <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.2em] text-[#f1ead8]/75 mt-0.5">
              COMING SOON
            </span>
          </div>
        </div>

        {/* 2. Mid-Right Stacked Date + 4 Editorial Micro Icons */}
        <div className="pointer-events-none absolute right-[445px] top-[118px] z-[15] flex flex-col items-center gap-3 px-4 py-4 bg-[#073f24]/92 border border-[#f1ead8]/25">
          <div className="flex flex-col items-center font-display text-[36px] font-black uppercase leading-[0.95] text-[#f1ead8] tracking-[0.06em]">
            {dateParts.map((part, idx) => (
              <React.Fragment key={idx}>
                <span>{part}</span>
                {idx < dateParts.length - 1 && (
                  <span className="w-1.5 h-1.5 my-1" style={{ backgroundColor: accent }} />
                )}
              </React.Fragment>
            ))}
          </div>

          <div className="w-8 h-[1.5px] bg-[#f1ead8]/30 my-1" />

          <div className="flex flex-col items-center gap-2.5 text-[#f1ead8]">
            <div className="w-10 h-10 rounded-full border border-[#f1ead8]/70 flex items-center justify-center">
              <Crosshair className="w-5 h-5" style={{ color: accent }} />
            </div>
            <div className="w-10 h-10 rounded-full border border-[#f1ead8]/70 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-[#f1ead8]" />
            </div>
            <div className="w-10 h-10 rounded-full border border-[#f1ead8]/70 flex items-center justify-center">
              <Globe className="w-5 h-5" style={{ color: accent }} />
            </div>
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center font-mono text-[10px] font-black"
              style={{ backgroundColor: creamHex, color: '#073f24' }}
            >
              KG2
            </div>
          </div>
        </div>

        {/* 3. Far-Right Vertical Edge Location Letters */}
        <div className="pointer-events-none absolute right-[28px] bottom-[56px] z-[15] flex flex-col items-center gap-1 font-mono text-[15px] font-black uppercase text-[#f1ead8] bg-[#073f24]/85 px-2 py-3">
          {['B', 'E', 'K', 'A', 'S', 'I'].map((ch, idx) => (
            <span key={idx} className="leading-none">
              {ch}
            </span>
          ))}
        </div>

        {/* ==================== LAYERED FREE FIRE ACTION KEY ART OVER GIANT TYPE ==================== */}
        <div className="relative z-[12] flex-1 flex items-end justify-center px-[90px] pb-[24px]">
          <div className="relative w-[1340px] h-[640px] flex items-center justify-center">
            {/* Soft Dark Spotlight Backing Behind Action Frame */}
            <div
              className="pointer-events-none absolute inset-x-[120px] bottom-[-20px] h-[420px] blur-[75px] opacity-65"
              style={{ backgroundColor: '#04140c' }}
            />

            {/* Main Kinetic Angled Free Fire Key Art Monolith */}
            <div
              className={`relative w-[1120px] h-[540px] overflow-hidden border-[3px] shadow-[0_36px_90px_rgba(0,0,0,0.85)] ${
                isAnimated ? 'animate-hero-float' : ''
              }`}
              style={{
                borderColor: creamHex,
                clipPath: 'polygon(4% 0%, 100% 0%, 96% 100%, 0% 100%)'
              }}
            >
              <img
                src="/games/freefire.jpg"
                alt="Free Fire Tournament"
                className={`w-full h-full object-cover object-center ${
                  isAnimated ? 'animate-ken-burns' : ''
                }`}
                style={{ filter: 'contrast(1.12) saturate(1.08)' }}
              />
              {/* Editorial Emerald-Gold Rim Wash & Bottom Readability Fade */}
              <div
                className="pointer-events-none absolute inset-0 mix-blend-color opacity-25"
                style={{ background: `linear-gradient(135deg, ${primary} 0%, ${accent} 100%)` }}
              />
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(4,16,10,0.18) 0%, transparent 38%, rgba(4,12,8,0.88) 100%)'
                }}
              />
              {isAnimated && (
                <div
                  className="pointer-events-none absolute inset-y-0 w-[180px] animate-card-sheen"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${accent}48, transparent)`
                  }}
                />
              )}

              {/* Floating Coming Soon Ribbon Inside Key Art */}
              <div className="absolute bottom-7 left-12 right-12 flex items-end justify-between gap-6">
                <div>
                  <div
                    className="inline-flex items-center gap-2.5 px-4 py-1.5 font-mono text-[13px] font-black uppercase tracking-[0.26em] mb-2"
                    style={{ backgroundColor: accent, color: '#060907' }}
                  >
                    <Flame className="w-4 h-4" />
                    <span>NEXT TOURNAMENT · COMING SOON</span>
                  </div>
                  <div className="font-display text-[68px] font-black uppercase tracking-[0.04em] text-white leading-[0.88] drop-shadow-[0_8px_24px_rgba(0,0,0,0.9)]">
                    {title}
                  </div>
                </div>
                <div className="text-right shrink-0 pb-1">
                  <div className="font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-white/65">
                    BATTLE ROYALE · SQUAD
                  </div>
                  <div
                    className="font-display text-[38px] font-black uppercase tracking-[0.06em] leading-none mt-1"
                    style={{ color: accent }}
                  >
                    {dateLabel}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Rising Embers */}
        {isAnimated &&
          FF_EMBERS.map((e, idx) => (
            <span
              key={idx}
              className="pointer-events-none absolute z-[18] animate-mlbb-ember"
              style={{
                left: e.left,
                bottom: e.bottom,
                width: `${e.size}px`,
                height: `${e.size}px`,
                backgroundColor: idx % 2 === 0 ? accent : creamHex,
                boxShadow: `0 0 14px ${idx % 2 === 0 ? accent : creamHex}`,
                animationDelay: e.delay,
                animationDuration: e.dur
              }}
            />
          ))}
      </div>

      {/* ==================== BOTTOM 18%: PITCH-BLACK EDITORIAL FOOTER BAND ==================== */}
      <div className="relative z-30 h-[184px] w-full bg-[#060907] px-[72px] flex items-center justify-between gap-8 border-t-2" style={{ borderColor: accent }}>
        {/* Left: Emblem Box + Stacked League Title (Exact Reference Structure) */}
        <div className="flex items-center gap-6">
          <div
            className="w-[108px] h-[108px] flex items-center justify-center p-3 shrink-0"
            style={{ backgroundColor: primary }}
          >
            <img
              src={esportsLogo}
              alt="KG2 Esports"
              className="w-full h-full object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.55)]"
            />
          </div>
          <div>
            <div className="font-mono text-[12px] font-black uppercase tracking-[0.3em]" style={{ color: accent }}>
              FREE FIRE · GARENA
            </div>
            <div className="font-display text-[48px] font-black uppercase tracking-[0.03em] text-white leading-[0.9] mt-1">
              {title}
            </div>
            <div className="font-mono text-[13px] font-bold uppercase tracking-[0.22em] text-white/55 mt-1.5">
              ESPORT SMK KARYA GUNA 2 BEKASI
            </div>
          </div>
        </div>

        {/* Right: Event Date + Note + Organizer Badges */}
        <div className="flex flex-col items-end justify-center gap-3 text-right">
          <div className="flex items-center gap-6 font-mono text-[18px] font-black uppercase tracking-[0.18em] text-[#f1ead8]">
            <span>{note}</span>
            <span className="w-[2px] h-5" style={{ backgroundColor: accent }} />
            <span style={{ color: accent }}>{dateLabel}</span>
          </div>

          <div className="flex items-center gap-5">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.26em] text-white/45">
              ORGANIZED BY:
            </span>
            <div
              className="px-4 py-2 flex items-center gap-2.5 border border-white/15 bg-white/[0.04]"
            >
              <img src={esportsLogo} alt="KG2" className="h-[26px] w-auto object-contain" />
              <span className="font-mono text-[12px] font-black uppercase tracking-[0.2em] text-white">
                KG2 ESPORTS
              </span>
            </div>
            <div className="px-4 py-2 flex items-center gap-2.5 border border-white/15 bg-white/[0.04]">
              <img src={tournamentLogo} alt="KIL" className="h-[26px] max-w-[90px] w-auto object-contain" />
              <span className="font-mono text-[12px] font-black uppercase tracking-[0.18em]" style={{ color: primary }}>
                ESPORT.SMKKG2.SCH.ID
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
