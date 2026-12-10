import React from 'react';

export const STINGER_TEMPLATES = [
  {
    id: 'dual-gate',
    name: 'Dual-Gate Slash',
    desc: 'Gerbang kiri-kanan menutup + laser horizontal'
  },
  {
    id: 'diagonal-wipe',
    name: 'Diagonal Cyber Wipe',
    desc: '3 lapis bilah miring menyapu cepat'
  },
  {
    id: 'vertical-slam',
    name: 'Arena Shutter Slam',
    desc: 'Tirai atas-bawah menutup keras ala MPL'
  },
  {
    id: 'prism-bars',
    name: 'Venetian Prism Bars',
    desc: '6 bilah vertikal bergelombang bertingkat'
  },
  {
    id: 'glitch-flash',
    name: 'Tactical Scan Flash',
    desc: 'Kilatan scanline & glitch kamera esports'
  }
];

/**
 * Reusable Center Tournament Crest Lockup (shown during peak of every transition)
 */
function TransitionCrest({ resolvedLogo, goldHex, secHex, compact = false, badgeLabel = 'OFFICIAL LIVE BROADCAST' }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center animate-stinger-crest">
      <div
        className={`relative flex flex-col items-center justify-center bg-black/85 shadow-2xl ${
          compact ? 'px-12 py-7' : 'px-20 py-12'
        }`}
        style={{ border: `1px solid ${goldHex}66` }}
      >
        <span
          className="absolute top-0 left-0 w-8 h-8 border-t-[4px] border-l-[4px]"
          style={{ borderColor: secHex }}
        />
        <span
          className="absolute top-0 right-0 w-8 h-8 border-t-[4px] border-r-[4px]"
          style={{ borderColor: goldHex }}
        />
        <span
          className="absolute bottom-0 left-0 w-8 h-8 border-b-[4px] border-l-[4px]"
          style={{ borderColor: goldHex }}
        />
        <span
          className="absolute bottom-0 right-0 w-8 h-8 border-b-[4px] border-r-[4px]"
          style={{ borderColor: secHex }}
        />

        <img
          src={resolvedLogo}
          alt="Tournament Logo"
          className={`${
            compact ? 'h-[76px] max-w-[280px]' : 'h-[116px] max-w-[420px]'
          } w-auto object-contain drop-shadow-[0_10px_28px_rgba(0,0,0,0.85)]`}
        />

        <div className="mt-3.5 flex items-center gap-3">
          <span className="w-8 h-[2px]" style={{ backgroundColor: secHex }} />
          <span
            className="font-mono text-[12px] font-extrabold uppercase tracking-[0.3em]"
            style={{ color: goldHex }}
          >
            {badgeLabel}
          </span>
          <span className="w-8 h-[2px]" style={{ backgroundColor: secHex }} />
        </div>
      </div>
    </div>
  );
}

/**
 * Multi-Template 60fps GPU-Accelerated Broadcast Transition Engine
 * Supports 5 distinct esports templates + normal (1.15s) or fast camera-switch (0.78s) timing.
 */
export default function StingerTransition({
  triggerKey,
  template = 'dual-gate',
  speed = 'normal', // 'normal' | 'fast'
  badgeLabel = 'OFFICIAL LIVE BROADCAST',
  goldHex = '#d6bd7c',
  secHex = '#25c471',
  bgHex = '#060c0a',
  bgMid = '#0e2019',
  mainLogoUrl = '/brand/kil-s1-logo.png'
}) {
  if (!triggerKey) return null;

  const resolvedLogo =
    !mainLogoUrl || mainLogoUrl === '/brand/kg2-main-logo.png'
      ? '/brand/kil-s1-logo.png'
      : mainLogoUrl;

  const isFast = speed === 'fast';
  const durStyle = { '--stinger-dur': isFast ? '0.78s' : '1.15s' };

  return (
    <div
      key={triggerKey}
      style={durStyle}
      className="absolute inset-0 z-50 pointer-events-none overflow-hidden select-none"
    >
      {/* ==================== TEMPLATE 1: DUAL-GATE SLASH ==================== */}
      {template === 'dual-gate' && (
        <>
          <div
            className="absolute inset-y-0 left-0 w-[56%] animate-stinger-gate-l overflow-hidden"
            style={{
              background: `linear-gradient(125deg, ${bgHex} 0%, ${bgMid} 78%, ${bgHex} 100%)`,
              clipPath: 'polygon(0 0, 100% 0, 88% 100%, 0 100%)',
              boxShadow: '12px 0 60px rgba(0,0,0,0.85)'
            }}
          >
            <div
              className="absolute inset-y-0 right-0 w-[18px]"
              style={{
                background: `linear-gradient(180deg, ${secHex} 0%, ${goldHex} 50%, ${secHex} 100%)`,
                transform: 'skewX(-6.5deg)',
                transformOrigin: 'top right'
              }}
            />
            <div
              className="absolute inset-0 opacity-[0.06]"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(-45deg, #ffffff 0px, #ffffff 1px, transparent 1px, transparent 22px)'
              }}
            />
          </div>

          <div
            className="absolute inset-y-0 right-0 w-[56%] animate-stinger-gate-r overflow-hidden"
            style={{
              background: `linear-gradient(235deg, ${bgHex} 0%, ${bgMid} 78%, ${bgHex} 100%)`,
              clipPath: 'polygon(12% 0, 100% 0, 100% 100%, 0 100%)',
              boxShadow: '-12px 0 60px rgba(0,0,0,0.85)'
            }}
          >
            <div
              className="absolute inset-y-0 left-0 w-[18px]"
              style={{
                background: `linear-gradient(180deg, ${goldHex} 0%, ${secHex} 50%, ${goldHex} 100%)`,
                transform: 'skewX(-6.5deg)',
                transformOrigin: 'bottom left'
              }}
            />
            <div
              className="absolute inset-0 opacity-[0.06]"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(45deg, #ffffff 0px, #ffffff 1px, transparent 1px, transparent 22px)'
              }}
            />
          </div>

          <div
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[6px] animate-stinger-flash"
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${secHex} 20%, #ffffff 50%, ${goldHex} 80%, transparent 100%)`,
              boxShadow: `0 0 42px ${secHex}, 0 0 80px ${goldHex}`
            }}
          />

          <TransitionCrest
            resolvedLogo={resolvedLogo}
            goldHex={goldHex}
            secHex={secHex}
            compact={isFast}
            badgeLabel={badgeLabel}
          />
        </>
      )}

      {/* ==================== TEMPLATE 2: DIAGONAL CYBER WIPE ==================== */}
      {template === 'diagonal-wipe' && (
        <>
          {/* Leading Accent Blade */}
          <div
            className="absolute inset-y-0 -left-[18%] w-[136%] animate-stinger-diag"
            style={{
              background: `linear-gradient(90deg, ${secHex} 0%, ${goldHex} 100%)`,
              animationDelay: '0ms'
            }}
          />
          {/* Core Matte Blade */}
          <div
            className="absolute inset-y-0 -left-[18%] w-[136%] animate-stinger-diag overflow-hidden"
            style={{
              background: `linear-gradient(135deg, ${bgHex} 0%, ${bgMid} 52%, ${bgHex} 100%)`,
              animationDelay: '55ms',
              boxShadow: `inset 20px 0 0 ${goldHex}, inset -20px 0 0 ${secHex}`
            }}
          >
            <div
              className="absolute inset-0 opacity-[0.07]"
              style={{
                backgroundImage: `repeating-linear-gradient(90deg, ${goldHex} 0px, ${goldHex} 2px, transparent 2px, transparent 36px)`
              }}
            />
          </div>
          {/* Trailing Gold Highlight Strip */}
          <div
            className="absolute inset-y-0 -left-[18%] w-[14%] animate-stinger-diag"
            style={{
              background: `linear-gradient(180deg, #ffffff 0%, ${goldHex} 50%, ${secHex} 100%)`,
              animationDelay: '95ms',
              opacity: 0.9
            }}
          />

          <TransitionCrest
            resolvedLogo={resolvedLogo}
            goldHex={goldHex}
            secHex={secHex}
            compact={isFast}
            badgeLabel={badgeLabel}
          />
        </>
      )}

      {/* ==================== TEMPLATE 3: VERTICAL ARENA SHUTTER SLAM ==================== */}
      {template === 'vertical-slam' && (
        <>
          <div
            className="absolute inset-x-0 top-0 h-[53%] animate-stinger-shut-t overflow-hidden"
            style={{
              background: `linear-gradient(180deg, ${bgHex} 0%, ${bgMid} 92%)`,
              borderBottom: `8px solid ${goldHex}`,
              boxShadow: '0 20px 60px rgba(0,0,0,0.85)'
            }}
          >
            <div
              className="absolute inset-0 opacity-[0.06]"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(0deg, #ffffff 0px, #ffffff 1px, transparent 1px, transparent 20px)'
              }}
            />
          </div>

          <div
            className="absolute inset-x-0 bottom-0 h-[53%] animate-stinger-shut-b overflow-hidden"
            style={{
              background: `linear-gradient(0deg, ${bgHex} 0%, ${bgMid} 92%)`,
              borderTop: `8px solid ${secHex}`,
              boxShadow: '0 -20px 60px rgba(0,0,0,0.85)'
            }}
          >
            <div
              className="absolute inset-0 opacity-[0.06]"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(0deg, #ffffff 0px, #ffffff 1px, transparent 1px, transparent 20px)'
              }}
            />
          </div>

          <div
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[8px] animate-stinger-flash"
            style={{
              background: `linear-gradient(90deg, transparent, ${goldHex}, #ffffff, ${secHex}, transparent)`,
              boxShadow: `0 0 48px ${goldHex}`
            }}
          />

          <TransitionCrest
            resolvedLogo={resolvedLogo}
            goldHex={goldHex}
            secHex={secHex}
            compact={isFast}
            badgeLabel={badgeLabel}
          />
        </>
      )}

      {/* ==================== TEMPLATE 4: VENETIAN PRISM BARS ==================== */}
      {template === 'prism-bars' && (
        <>
          <div className="absolute inset-0 grid grid-cols-6">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="relative h-full animate-stinger-prism overflow-hidden"
                style={{
                  animationDelay: `${i * (isFast ? 28 : 42)}ms`,
                  background:
                    i % 2 === 0
                      ? `linear-gradient(180deg, ${bgHex} 0%, ${bgMid} 50%, ${bgHex} 100%)`
                      : `linear-gradient(180deg, ${bgMid} 0%, ${bgHex} 50%, ${bgMid} 100%)`,
                  borderRight: `2px solid ${i % 2 === 0 ? `${goldHex}80` : `${secHex}80`}`
                }}
              >
                <div
                  className="absolute inset-x-0 bottom-0 h-[10px]"
                  style={{ backgroundColor: i % 2 === 0 ? goldHex : secHex }}
                />
                <div
                  className="absolute inset-x-0 top-0 h-[10px]"
                  style={{ backgroundColor: i % 2 === 0 ? secHex : goldHex }}
                />
              </div>
            ))}
          </div>

          <TransitionCrest
            resolvedLogo={resolvedLogo}
            goldHex={goldHex}
            secHex={secHex}
            compact={isFast}
            badgeLabel={badgeLabel}
          />
        </>
      )}

      {/* ==================== TEMPLATE 5: TACTICAL SCAN FLASH ==================== */}
      {template === 'glitch-flash' && (
        <>
          <div
            className="absolute inset-0 animate-stinger-glitch-bg"
            style={{
              background: `radial-gradient(circle at 50% 50%, ${bgMid} 0%, ${bgHex} 72%, #000000 100%)`
            }}
          />
          {/* High-Speed Scanline Beam */}
          <div
            className="absolute inset-x-0 top-0 h-[12%] animate-stinger-glitch-scan"
            style={{
              background: `linear-gradient(180deg, transparent, ${secHex}99, #ffffffcc, ${goldHex}99, transparent)`
            }}
          />
          {/* Horizontal Glitch Accent Bars */}
          <div
            className="absolute top-[22%] left-0 right-0 h-[14px] animate-stinger-glitch-bar"
            style={{ backgroundColor: `${secHex}cc` }}
          />
          <div
            className="absolute top-[74%] left-0 right-0 h-[10px] animate-stinger-glitch-bar"
            style={{ backgroundColor: `${goldHex}cc`, animationDelay: '70ms' }}
          />
          <div
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[4px] animate-stinger-flash"
            style={{
              background: `linear-gradient(90deg, ${secHex}, #ffffff, ${goldHex})`
            }}
          />

          <TransitionCrest
            resolvedLogo={resolvedLogo}
            goldHex={goldHex}
            secHex={secHex}
            compact={isFast}
            badgeLabel={badgeLabel}
          />
        </>
      )}

      {/* ==================== SPECIAL TEMPLATE 6: TIME-TUNNEL WARP VORTEX (MVP REVEAL) ==================== */}
      {template === 'time-tunnel' && (
        <>
          {/* Deep Hyperspace Void Backdrop */}
          <div
            className="absolute inset-0 animate-stinger-glitch-bg"
            style={{
              background: `radial-gradient(circle at 50% 50%, ${bgMid} 0%, ${bgHex} 55%, #020403 100%)`
            }}
          />

          {/* Spinning Conic Warp Speed Rays */}
          <div
            className="absolute left-1/2 top-1/2 w-[2600px] h-[2600px] animate-tunnel-rays"
            style={{
              background: `repeating-conic-gradient(from 0deg, transparent 0deg 8deg, ${secHex}44 8deg 11deg, transparent 11deg 19deg, ${goldHex}44 19deg 22deg)`
            }}
          />

          {/* 7 Concentric Zooming Time-Tunnel Frames */}
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="absolute left-1/2 top-1/2 w-[540px] h-[340px] animate-tunnel-ring"
              style={{
                animationDelay: `${i * 75}ms`,
                border: `${i % 2 === 0 ? 5 : 3}px solid ${i % 2 === 0 ? secHex : goldHex}`,
                boxShadow: `0 0 36px ${i % 2 === 0 ? secHex : goldHex}, inset 0 0 28px ${
                  i % 2 === 0 ? secHex : goldHex
                }66`
              }}
            />
          ))}

          {/* Center Blinding Portal Flash Core */}
          <div
            className="absolute inset-0 flex items-center justify-center animate-tunnel-core"
            style={{
              background: `radial-gradient(circle at 50% 50%, #ffffff 0%, ${goldHex}aa 18%, ${secHex}55 42%, transparent 72%)`
            }}
          />

          <TransitionCrest
            resolvedLogo={resolvedLogo}
            goldHex={goldHex}
            secHex={secHex}
            compact={false}
            badgeLabel={badgeLabel || 'MVP OF THE MATCH'}
          />
        </>
      )}
    </div>
  );
}
