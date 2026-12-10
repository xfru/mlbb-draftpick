import React from 'react';
import { getActiveThemePack } from '../constants/templates.js';

/**
 * Full-screen MLBB Land of Dawn Stage Backdrop + Winged Mythic Frame + Dual Energy Chevrons
 * Automatically adapts to the active MLBB Theme Pack across all overlay scenes!
 */
export function MlbbStageBackdrop({ theme = {}, showFrame = true, showClashBeams = true }) {
  const pack = getActiveThemePack(theme);
  const bgHex = theme.bgColor || pack.bgColor || '#08120e';
  const bgMid = pack.bgMid || '#14241c';
  const goldHex = theme.accentColor || pack.accentColor || '#d6bd7c';
  const secHex = theme.secondaryColor || pack.secondaryColor || '#25c471';
  const blueHex = theme.blueColor || pack.blueColor || '#38bdf8';
  const redHex = theme.redColor || pack.redColor || '#f43f5e';

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden select-none">
      {/* Base Theme Pack Radial Stage Canvas */}
      <div
        className="absolute inset-0 transition-colors duration-500"
        style={{
          background: `radial-gradient(circle at 50% 42%, ${bgMid} 0%, ${bgHex} 58%, #040506 100%)`
        }}
      />

      {/* Dual MLBB Blue-Side vs Red-Side Sanctuary Energy Beams */}
      {showClashBeams && (
        <>
          <div
            className="absolute -left-28 top-1/4 w-[640px] h-[560px] rounded-full blur-3xl animate-ambient-breath"
            style={{
              background: `radial-gradient(circle, ${blueHex}30 0%, ${secHex}18 45%, transparent 72%)`
            }}
          />
          <div
            className="absolute -right-28 top-1/4 w-[640px] h-[560px] rounded-full blur-3xl animate-ambient-breath"
            style={{
              background: `radial-gradient(circle, ${redHex}30 0%, ${goldHex}20 45%, transparent 72%)`,
              animationDelay: '2.4s'
            }}
          />
        </>
      )}

      {/* Subtle Land of Dawn Geometric Rune Rings & Chevron Sweeps */}
      <svg
        viewBox="0 0 1920 1080"
        className="absolute inset-0 w-full h-full opacity-[0.22]"
        fill="none"
      >
        {/* Center Mythic Rune Diamond & Halo */}
        <circle
          cx="960"
          cy="540"
          r="390"
          stroke={goldHex}
          strokeOpacity="0.28"
          strokeWidth="1.2"
          strokeDasharray="10 8"
        />
        <polygon
          points="960,110 1390,540 960,970 530,540"
          stroke={goldHex}
          strokeOpacity="0.18"
          strokeWidth="1.2"
        />

        {/* Left MLBB Winged Energy Chevrons */}
        <polyline
          points="70,220 190,540 70,860"
          stroke={blueHex}
          strokeOpacity="0.45"
          strokeWidth="2.5"
        />
        <polyline
          points="115,290 210,540 115,790"
          stroke={goldHex}
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />

        {/* Right MLBB Winged Energy Chevrons */}
        <polyline
          points="1850,220 1730,540 1850,860"
          stroke={redHex}
          strokeOpacity="0.45"
          strokeWidth="2.5"
        />
        <polyline
          points="1805,290 1710,540 1805,790"
          stroke={goldHex}
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
      </svg>

      {/* Iconic MLBB Mythic Winged Frame & Corner Gems */}
      {showFrame && (
        <>
          <div
            className="absolute inset-[24px]"
            style={{ border: `1px solid ${goldHex}3d` }}
          />
          {/* Top Center Mythic Gem Crown */}
          <svg
            viewBox="0 0 360 36"
            className="absolute top-[10px] left-1/2 -translate-x-1/2 w-[360px] h-[36px]"
            fill="none"
          >
            <path
              d="M10 18 L135 18 L155 6 L180 28 L205 6 L225 18 L350 18"
              stroke={goldHex}
              strokeWidth="2"
            />
            <polygon
              points="180,4 192,16 180,28 168,16"
              fill={goldHex}
            />
            <polygon
              points="180,8 187,16 180,24 173,16"
              fill={secHex}
            />
          </svg>

          {/* Bottom Center Mythic Gem Crest */}
          <svg
            viewBox="0 0 360 36"
            className="absolute bottom-[10px] left-1/2 -translate-x-1/2 w-[360px] h-[36px]"
            fill="none"
          >
            <path
              d="M10 18 L135 18 L155 30 L180 8 L205 30 L225 18 L350 18"
              stroke={goldHex}
              strokeWidth="2"
            />
            <polygon
              points="180,8 190,18 180,28 170,18"
              fill={goldHex}
            />
          </svg>

          {/* 4 MLBB Winged Corner Brackets */}
          {[
            'top-[18px] left-[18px]',
            'top-[18px] right-[18px] scale-x-[-1]',
            'bottom-[18px] left-[18px] scale-y-[-1]',
            'bottom-[18px] right-[18px] scale-[-1]'
          ].map((pos, idx) => (
            <svg
              key={idx}
              viewBox="0 0 84 84"
              className={`absolute ${pos} w-[76px] h-[76px]`}
              fill="none"
            >
              <path
                d="M2 58 L2 14 L14 2 L58 2"
                stroke={goldHex}
                strokeWidth="3"
              />
              <path
                d="M10 42 L10 18 L18 10 L42 10"
                stroke={secHex}
                strokeWidth="1.5"
                strokeOpacity="0.85"
              />
              <polygon points="6,6 15,6 6,15" fill={goldHex} />
            </svg>
          ))}
        </>
      )}
    </div>
  );
}

/**
 * Dramatic Mobile Legends Sanctuary Gate Opening Intro Transition!
 * Twin winged armored MLBB gates part smoothly from the center with a diamond energy burst
 * whenever the Opening scene enters!
 */
export function MlbbOpeningGateIntro({ theme = {} }) {
  const pack = getActiveThemePack(theme);
  const bgHex = theme.bgColor || pack.bgColor || '#08120e';
  const goldHex = theme.accentColor || pack.accentColor || '#d6bd7c';
  const secHex = theme.secondaryColor || pack.secondaryColor || '#25c471';

  return (
    <div className="absolute inset-0 z-40 pointer-events-none overflow-hidden">
      {/* Left MLBB Winged Sanctuary Gate */}
      <div
        className="absolute inset-y-0 left-0 w-[54%] animate-mlbb-gate-left"
        style={{
          background: `linear-gradient(135deg, #040605 0%, ${bgHex} 75%, #16241c 100%)`,
          clipPath: 'polygon(0% 0%, 92% 0%, 100% 50%, 92% 100%, 0% 100%)',
          borderRight: `4px solid ${goldHex}`
        }}
      >
        <svg
          viewBox="0 0 400 1080"
          className="absolute right-4 inset-y-0 h-full w-[320px] opacity-45"
          fill="none"
        >
          <polyline
            points="210,120 365,540 210,960"
            stroke={goldHex}
            strokeWidth="4"
          />
          <polyline
            points="155,210 295,540 155,870"
            stroke={secHex}
            strokeWidth="2.5"
          />
        </svg>
      </div>

      {/* Right MLBB Winged Sanctuary Gate */}
      <div
        className="absolute inset-y-0 right-0 w-[54%] animate-mlbb-gate-right"
        style={{
          background: `linear-gradient(225deg, #040605 0%, ${bgHex} 75%, #16241c 100%)`,
          clipPath: 'polygon(8% 0%, 100% 0%, 100% 100%, 8% 100%, 0% 50%)',
          borderLeft: `4px solid ${goldHex}`
        }}
      >
        <svg
          viewBox="0 0 400 1080"
          className="absolute left-4 inset-y-0 h-full w-[320px] opacity-45"
          fill="none"
        >
          <polyline
            points="190,120 35,540 190,960"
            stroke={goldHex}
            strokeWidth="4"
          />
          <polyline
            points="245,210 105,540 245,870"
            stroke={secHex}
            strokeWidth="2.5"
          />
        </svg>
      </div>

      {/* Center Mythic Diamond Crest Flash as Gates Part */}
      <div className="absolute inset-0 flex items-center justify-center animate-mlbb-crest-burst">
        <svg viewBox="0 0 240 240" className="w-[240px] h-[240px]" fill="none">
          <polygon
            points="120,12 228,120 120,228 12,120"
            stroke={goldHex}
            strokeWidth="4"
            fill="rgba(8,12,10,0.88)"
          />
          <polygon
            points="120,36 204,120 120,204 36,120"
            stroke={secHex}
            strokeWidth="2.5"
          />
          <polygon points="120,68 172,120 120,172 68,120" fill={goldHex} />
        </svg>
      </div>
    </div>
  );
}

