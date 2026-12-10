import React from 'react';
import { Crosshair, Flame, Shield, Target, Users } from 'lucide-react';
import { resolveThemePalette, resolveBrandLogos } from '../constants/templates.js';

/**
 * FREE FIRE COMING SOON — KINETIC MOTION GRAPHIC BROADCAST BUMPER (1920x1080)
 * Unified with KG2 Showcase motion-graphic DNA: volumetric Emerald-Gold lighting,
 * giant vertical kinetic typography wall, animated top/bottom chevron bars,
 * precision wireframe telemetry, and Free Fire Battle Royale tactical strip.
 */
export default function FreeFireComingSoonScene({ state }) {
  const { match, theme, broadcast } = state;
  const { bgMid, primary, accent } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match);
  const isAnimated = theme?.animateOverlay !== false;
  const cfg = broadcast?.ffSoon || {};

  const giantText = (cfg.giantText || 'FF2026').toUpperCase();
  const title = (cfg.title || 'FREE FIRE').toUpperCase();
  const dateLabel = (cfg.dateLabel || 'COMING SOON · 2026').toUpperCase();
  const note = (cfg.note || 'PENDAFTARAN SEGERA DIBUKA · SQUAD BATTLE ROYALE').toUpperCase();
  const dateParts = (cfg.dateStack || 'SOON|20|26').split('|').slice(0, 3);
  const yearStr = String(new Date().getFullYear());

  const ffModes = [
    { icon: Flame, label: 'BOOYAH' },
    { icon: Users, label: '4V4 SQUAD' },
    { icon: Crosshair, label: 'BATTLE ROYALE' },
    { icon: Target, label: 'BERMUDA' },
    { icon: Shield, label: 'OFFICIAL' }
  ];

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none flex flex-col justify-between animate-scene-enter"
      style={{ backgroundColor: '#030605' }}
    >
      {/* ==================== DEEP VOLUMETRIC MOTION GRAPHIC BACKDROP ==================== */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background: `radial-gradient(ellipse 64% 68% at 24% 48%, ${accent}48 0%, transparent 62%), radial-gradient(ellipse 64% 68% at 76% 52%, ${primary}55 0%, transparent 62%), radial-gradient(ellipse 90% 90% at 50% 50%, ${bgMid} 0%, #030605 78%)`
        }}
      />

      {/* ULTRA-SUBTLE FULL-BLEED FREE FIRE ARENA TEXTURE (ZERO BOX EDGES) */}
      <div className="pointer-events-none absolute inset-0 z-[1] overflow-hidden opacity-[0.12]">
        <img
          src="/games/freefire.jpg"
          alt=""
          className={`w-full h-full object-cover object-center ${
            isAnimated ? 'animate-ken-burns' : ''
          }`}
          style={{ filter: 'grayscale(0.75) contrast(1.38) brightness(0.62)' }}
        />
      </div>

      {/* GIANT FULL-HEIGHT KINETIC TYPOGRAPHY WALL (UNIFIED SHOWCASE DNA) */}
      <div className="pointer-events-none absolute inset-0 z-[2] flex items-center justify-center overflow-hidden">
        <div
          className={`font-display font-black uppercase whitespace-nowrap leading-[0.72] tracking-[-0.04em] select-none ${
            isAnimated ? 'animate-ambient-breath' : ''
          }`}
          style={{
            fontSize: giantText.length > 8 ? '560px' : '720px',
            transform: 'scaleY(1.48)',
            backgroundImage: `linear-gradient(125deg, ${accent}70 0%, ${primary}22 26%, ${primary}65 50%, ${accent}28 74%, ${accent}70 100%)`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: `drop-shadow(0 0 60px ${primary}38)`
          }}
        >
          {giantText}
        </div>
      </div>

      {/* SOFT CENTER RADIAL DARKENING FOR RAZOR-SHARP MOTION GRAPHIC CONTRAST */}
      <div
        className="pointer-events-none absolute inset-0 z-[3]"
        style={{
          background:
            'radial-gradient(ellipse 56% 56% at 50% 50%, rgba(3,7,5,0.84) 0%, rgba(3,7,5,0.46) 56%, rgba(3,7,5,0.88) 100%)'
        }}
      />

      {/* ARCHITECTURAL MOTION GRAPHIC WIREFRAME BOXES & CROSSHAIR NODES */}
      <div className="pointer-events-none absolute inset-0 z-[4]">
        <div
          className="absolute left-[310px] top-[205px] w-[310px] h-[290px] border"
          style={{ borderColor: `${accent}66` }}
        >
          <span className="absolute -top-[4px] -left-[4px] w-2 h-2" style={{ backgroundColor: accent }} />
          <span className="absolute -top-[4px] -right-[4px] w-2 h-2" style={{ backgroundColor: primary }} />
          <span className="absolute -bottom-[4px] -left-[4px] w-2 h-2" style={{ backgroundColor: primary }} />
          <span className="absolute -bottom-[4px] -right-[4px] w-2 h-2" style={{ backgroundColor: accent }} />
        </div>
        <div
          className="absolute right-[310px] bottom-[210px] w-[280px] h-[250px] border"
          style={{ borderColor: `${primary}55` }}
        >
          <span className="absolute -top-[4px] -left-[4px] w-2 h-2" style={{ backgroundColor: primary }} />
          <span className="absolute -bottom-[4px] -right-[4px] w-2 h-2" style={{ backgroundColor: accent }} />
        </div>

        {/* Precision Edge Crosshairs (+) */}
        <span className="absolute left-[64px] top-1/2 -translate-y-1/2 font-mono text-[26px] font-light text-white/55">+</span>
        <span className="absolute right-[64px] top-1/2 -translate-y-1/2 font-mono text-[26px] font-light text-white/55">+</span>
        <span className="absolute left-[220px] top-[210px] font-mono text-[18px] text-white/35">+</span>
        <span className="absolute right-[220px] top-[210px] font-mono text-[18px] text-white/35">+</span>
        <span className="absolute left-[220px] bottom-[210px] font-mono text-[18px] text-white/35">+</span>
        <span className="absolute right-[220px] bottom-[210px] font-mono text-[18px] text-white/35">+</span>

        {/* Scanning Horizontal Light Pulse */}
        {isAnimated && (
          <div
            className="absolute inset-x-0 h-[120px] opacity-18 animate-mlbb-scan"
            style={{
              background: `linear-gradient(180deg, transparent, ${accent}88, transparent)`
            }}
          />
        )}
      </div>

      {/* ==================== TOP MOTION GRAPHIC CHEVRON BAR ==================== */}
      <div className="relative z-20 h-[52px] w-full flex items-center justify-between px-[36px] bg-black/75 border-b border-white/10">
        <div className="flex-1 h-[10px]" style={{ backgroundColor: accent }} />
        <div className="px-6 flex items-center gap-4 font-mono text-[16px] font-black uppercase tracking-[0.28em]">
          <span style={{ color: accent }}>««««</span>
          <span className="text-white">NEXT TOURNAMENT · FREE FIRE</span>
          <span style={{ color: primary }}>»»»»</span>
        </div>
        <div className="flex-1 h-[10px]" style={{ backgroundColor: primary }} />
      </div>

      {/* ==================== MAIN MOTION GRAPHIC STAGE ==================== */}
      <div className="relative z-20 flex-1 flex flex-col items-center justify-between px-[90px] py-[44px]">
        {/* Top Centered Micro Stack */}
        <div className="text-center font-mono text-[12px] font-bold uppercase tracking-[0.34em] leading-[1.45] text-white/75">
          <div>KG2 ESPORTS PRESENTS</div>
          <div style={{ color: accent }}>GARENA FREE FIRE · {yearStr}</div>
          <div>SMK KARYA GUNA 2 BEKASI</div>
        </div>

        {/* Left & Right Floating Emblem Telemetry Anchors */}
        <div className="pointer-events-none absolute left-[84px] top-1/2 -translate-y-1/2 flex flex-col items-start gap-4">
          <img
            src={esportsLogo}
            alt="KG2 Esports"
            className={`h-[96px] w-auto object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.9)] ${
              isAnimated ? 'animate-logo-float' : ''
            }`}
          />
          <div className="font-mono text-[10px] font-extrabold uppercase tracking-[0.24em] text-white/55 space-y-1">
            <div>:: {dateParts[0] || 'SOON'}</div>
            <div style={{ color: accent }}>:: {dateParts[1] || '20'}{dateParts[2] || '26'}</div>
            <div>:: BOOYAH ARENA</div>
          </div>
        </div>

        <div className="pointer-events-none absolute right-[84px] top-1/2 -translate-y-1/2 flex flex-col items-end gap-4 text-right">
          <img
            src={tournamentLogo}
            alt="Tournament Logo"
            className={`h-[86px] max-w-[200px] w-auto object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.9)] ${
              isAnimated ? 'animate-logo-float' : ''
            }`}
            style={{ animationDelay: '1.2s' }}
          />
          <div className="font-mono text-[10px] font-extrabold uppercase tracking-[0.24em] text-white/55 space-y-1">
            <div>FREE FIRE ::</div>
            <div style={{ color: primary }}>SQUAD BR ::</div>
            <div>SMK KG2 ::</div>
          </div>
        </div>

        {/* CENTER MOTION GRAPHIC TYPOGRAPHY LOCKUP */}
        <div className="my-auto flex flex-col items-center text-center relative">
          {/* Flanking Row Above Headline */}
          <div className="w-[1060px] flex items-center justify-between font-mono text-[20px] font-black uppercase tracking-[0.26em] mb-1">
            <span style={{ color: accent }}>{yearStr}</span>
            <span className="text-white/90 tracking-[0.38em] text-[22px] font-semibold">
              {dateLabel}
            </span>
            <span style={{ color: primary }}>BOOYAH</span>
          </div>

          {/* Giant Crisp White Bold Display + Overlapping Editorial Script Accent */}
          <div className="relative inline-flex items-center justify-center">
            <h1
              className="font-display font-black uppercase tracking-[-0.01em] leading-[0.82] text-white"
              style={{
                fontSize: title.length > 14 ? '184px' : '238px',
                textShadow: `0 18px 50px rgba(0,0,0,0.95), 0 0 42px ${accent}33`
              }}
            >
              {title}
            </h1>
            <span
              className="pointer-events-none absolute -bottom-[28px] right-[14px] font-editorial italic text-[108px] leading-none"
              style={{
                color: accent,
                textShadow: `0 8px 28px rgba(0,0,0,0.96), 0 0 24px ${accent}66`,
                transform: 'rotate(-6deg)'
              }}
            >
              Soon
            </span>
          </div>

          {/* Clean Spaced 3-Pillar Strip */}
          <div className="mt-10 flex items-center gap-7 font-mono text-[14px] font-bold uppercase tracking-[0.32em] text-white/80">
            <span>GARENA FREE FIRE</span>
            <span style={{ color: primary }}>·</span>
            <span>BATTLE ROYALE</span>
            <span style={{ color: accent }}>·</span>
            <span>SMK KARYA GUNA 2</span>
          </div>

          {/* 5 FREE FIRE TACTICAL TELEMETRY ICONS STRIP */}
          <div className="mt-7 flex items-center gap-5 px-7 py-3 bg-black/65 border border-white/12">
            {ffModes.map((item, i) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="flex items-center gap-2.5">
                  <Icon
                    className="w-5 h-5"
                    style={{ color: i % 2 === 0 ? accent : primary }}
                  />
                  <span className="font-mono text-[11px] font-extrabold uppercase tracking-[0.2em] text-white/75">
                    {item.label}
                  </span>
                  {i < ffModes.length - 1 && (
                    <span className="w-[1px] h-4 bg-white/15 ml-2" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Registration Note & Official Portal Pill */}
          <div className="mt-6 font-mono text-[13px] font-semibold uppercase tracking-[0.26em] text-white/65 max-w-[820px]">
            {note}
          </div>

          <div
            className="mt-5 px-8 py-2.5 rounded-full bg-black/80 border font-mono text-[15px] font-black uppercase tracking-[0.22em] text-white"
            style={{ borderColor: `${accent}88`, boxShadow: `0 0 28px ${accent}28` }}
          >
            ESPORT.SMKKG2.SCH.ID
          </div>
        </div>

        {/* Bottom Left & Right Corner Micro Tags */}
        <div className="w-full flex items-end justify-between font-mono text-[12px] font-bold uppercase tracking-[0.24em] text-white/55">
          <div>
            <div>NEXT EVENT</div>
            <div style={{ color: accent }}>FREE FIRE LEAGUE</div>
          </div>
          <div className="text-right">
            <div>ORGANIZED BY</div>
            <div style={{ color: primary }}>KG2 ESPORTS</div>
          </div>
        </div>
      </div>

      {/* ==================== BOTTOM ANIMATED CHEVRON MARQUEE BAR ==================== */}
      <div className="relative z-30 h-[48px] w-full bg-black/85 border-t border-white/10 flex items-center overflow-hidden">
        <div
          className={`flex items-center gap-6 whitespace-nowrap font-mono text-[15px] font-black uppercase tracking-[0.28em] ${
            isAnimated ? 'animate-broadcast-ticker' : ''
          }`}
        >
          {Array.from({ length: 8 }, (_, idx) => (
            <React.Fragment key={idx}>
              <span style={{ color: accent }}>»»»»»»</span>
              <span className="text-white">COMING SOON · {title}</span>
              <span style={{ color: primary }}>««««««</span>
              <span className="text-white/85">{dateLabel} · KG2 ESPORTS</span>
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
