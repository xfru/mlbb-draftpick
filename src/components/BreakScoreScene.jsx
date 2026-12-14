import React from 'react';
import { Mic } from 'lucide-react';
import { getActiveThemePack } from '../constants/templates.js';
import { BackgroundCameraLayer } from './LiveCameraFeed.jsx';
import { useDraft } from '../context/DraftContext.jsx';

export const BREAK_SCORE_LAYOUTS = [
  {
    id: 'bottom-center',
    label: 'Tengah Bawah',
    desc: 'Skor seri klasik di tengah bawah layar'
  },
  {
    id: 'bottom-left',
    label: 'Pojok Kiri',
    desc: 'Versi ringkas di pojok kiri bawah'
  },
  {
    id: 'bottom-center-caster',
    label: 'Tengah Bawah + Caster',
    desc: 'Skor seri dilengkapi bar nama caster'
  }
];

function parseMatchHeader(matchLabel = '', fallbackStage = 'GROUP STAGE') {
  const raw = String(matchLabel || '').trim();
  if (!raw) return { left: 'MATCH 1', center: fallbackStage };
  const parts = raw.split(/[•·|-]/).map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return {
      left: parts[1].toUpperCase(),
      center: parts[0].toUpperCase()
    };
  }
  return {
    left: raw.toUpperCase(),
    center: fallbackStage.toUpperCase()
  };
}

export default function BreakScoreScene({ state, previewBackdrop = false }) {
  const match = state?.match || {};
  const blue = state?.teams?.blue || {};
  const red = state?.teams?.red || {};
  const theme = state?.theme || {};
  const broadcast = state?.broadcast || {};
  const pack = getActiveThemePack(theme);
  const goldHex = theme.accentColor || pack.accentColor || '#d6bd7c';
  const secHex = theme.secondaryColor || pack.secondaryColor || '#25c471';
  const bgHex = theme.bgColor || pack.bgColor || '#08120e';
  const bgMid = pack.bgMid || '#10261d';
  const cfg = broadcast.breakScore || {};

  const layout = cfg.layout || 'bottom-center'; // 'bottom-center' | 'bottom-left' | 'bottom-center-caster'
  const showCasters = layout === 'bottom-center-caster' || Boolean(cfg.forceCasters);
  const isLeft = layout === 'bottom-left';
  const showTeamNames = cfg.showTeamNames !== false;

  const parsed = parseMatchHeader(match.matchLabel, 'GROUP STAGE');
  const customStage =
    cfg.stageLabel && cfg.stageLabel.trim() && cfg.stageLabel.trim().toUpperCase() !== 'GROUP STAGE'
      ? cfg.stageLabel.trim()
      : '';
  const stageCenter = (customStage || parsed.center || 'GROUP STAGE').toUpperCase();
  const matchLeft = (cfg.matchNumberLabel || parsed.left || 'MATCH 1').toUpperCase();
  const bestOfText = `BEST OF ${match.bestOf || 3}`;

  const rawCasters =
    cfg.casters || state?.broadcast?.ingame?.casters || 'CASTER A | CASTER B';
  const casterList = String(rawCasters)
    .split(/[|,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const blueScore = Number(blue.score) || 0;
  const redScore = Number(red.score) || 0;
  const blueLogo = blue.logo || '/brand/kg2-esports-logo.png';
  const redLogo = red.logo || '/brand/kg2-esports-logo.png';

  // Dimensions adjust cleanly for bottom-left vs centered lower-third
  const scaleFactor = isLeft ? 0.84 : 1;

  const { camStatus } = useDraft();
  const explicitBgCam = cfg.bgCamSlot || 'none';
  // On "Skor + Caster" (K21), if bgCamSlot is unset/'none', auto-show any active caster camera!
  const bgCamSlot =
    explicitBgCam !== 'none'
      ? explicitBgCam
      : showCasters
        ? camStatus?.casterFull
          ? 'casterFull'
          : camStatus?.caster1 && camStatus?.caster2
            ? 'dual-casters'
            : camStatus?.caster1
              ? 'caster1'
              : camStatus?.caster2
                ? 'caster2'
                : 'none'
        : 'none';

  return (
    <div className="w-[1920px] h-[1080px] relative overflow-hidden pointer-events-none select-none">
      {/* Optional Fullscreen or Split Live Camera Background */}
      <BackgroundCameraLayer
        slot={bgCamSlot}
        broadcast={broadcast}
        previewBackdrop={previewBackdrop}
      />

      {/* Positioned Wrapper (re-animates smoothly whenever layout position changes) */}
      <div
        key={layout}
        className={`absolute z-10 ${
          isLeft
            ? 'left-[76px] bottom-[64px] origin-bottom-left'
            : 'left-1/2 bottom-[64px] origin-bottom'
        }`}
        style={{
          transform: isLeft
            ? `scale(${scaleFactor})`
            : `translateX(-50%) scale(${scaleFactor})`
        }}
      >
        <div className="flex flex-col items-center">
          {/* 1. TOP CHAMFERED GOLD RIBBON (MATCH X | STAGE | BEST OF Y) */}
          <div className="relative z-20 flex items-center justify-center mb-[-2px] animate-hud-drop">
            <div
              className="relative h-[34px] min-w-[620px] px-10 flex items-center justify-between gap-8"
              style={{
                background: `linear-gradient(180deg, #ebd79f 0%, ${goldHex} 55%, #b89852 100%)`,
                clipPath: 'polygon(14px 0%, calc(100% - 14px) 0%, 100% 100%, 0% 100%)'
              }}
            >
              {/* Decorative Diagonal Stripes Left */}
              <div className="absolute left-3 inset-y-0 flex items-center gap-[5px] opacity-85">
                <span className="w-[5px] h-full bg-[#101412] -skew-x-[28deg]" />
                <span className="w-[5px] h-full bg-[#101412] -skew-x-[28deg]" />
                <span className="w-[3px] h-full bg-[#101412] -skew-x-[28deg]" />
              </div>

              {/* Left Match Text */}
              <span className="pl-7 font-display text-[17px] font-bold tracking-[0.14em] text-[#121614] uppercase">
                {matchLeft}
              </span>

              {/* Center Stage Title */}
              <span className="font-display text-[22px] font-extrabold tracking-[0.16em] text-[#0c0f0d] uppercase leading-none">
                {stageCenter}
              </span>

              {/* Right Best-Of Text */}
              <span className="pr-7 font-display text-[17px] font-bold tracking-[0.14em] text-[#121614] uppercase">
                {bestOfText}
              </span>

              {/* Decorative Diagonal Stripes Right */}
              <div className="absolute right-3 inset-y-0 flex items-center gap-[5px] opacity-85">
                <span className="w-[3px] h-full bg-[#101412] skew-x-[28deg]" />
                <span className="w-[5px] h-full bg-[#101412] skew-x-[28deg]" />
                <span className="w-[5px] h-full bg-[#101412] skew-x-[28deg]" />
              </div>
            </div>
          </div>

          {/* 2. MAIN WINGED LIGHTNING SCOREBOARD */}
          <div className="relative z-10 flex items-stretch h-[106px] animate-break-wing">
            {/* Outer SVG Shell with Angled Wings + Twin Gold Lightning Bolts */}
            <div
              className="relative flex items-center w-[980px] h-full overflow-hidden"
              style={{
                clipPath:
                  'polygon(0% 0%, 100% 0%, 95.5% 44%, 98% 44%, 92% 100%, 8% 100%, 2% 44%, 4.5% 44%)',
                background: `linear-gradient(90deg, #050708 0%, ${bgHex} 26%, ${bgMid} 50%, ${bgHex} 74%, #050708 100%)`,
                borderTop: `2px solid ${goldHex}`,
                borderBottom: `2px solid ${goldHex}88`
              }}
            >
              {/* Subtle Diagonal Emerald-Teal Facet Texture */}
              <div
                className="absolute inset-0 opacity-30 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(125deg, transparent 22%, rgba(37,196,113,0.22) 38%, transparent 48%, rgba(214,189,124,0.16) 62%, transparent 76%)'
                }}
              />

              {/* Left Outer Lightning Accent Edge */}
              <svg
                viewBox="0 0 70 106"
                className="absolute left-0 top-0 h-full w-[70px] pointer-events-none"
                fill="none"
              >
                <polyline
                  points="4,2 38,48 16,48 64,104"
                  stroke={secHex}
                  strokeOpacity="0.8"
                  strokeWidth="2.5"
                />
              </svg>

              {/* Right Outer Lightning Accent Edge */}
              <svg
                viewBox="0 0 70 106"
                className="absolute right-0 top-0 h-full w-[70px] pointer-events-none"
                fill="none"
              >
                <polyline
                  points="66,2 32,48 54,48 6,104"
                  stroke={secHex}
                  strokeOpacity="0.8"
                  strokeWidth="2.5"
                />
              </svg>

              {/* LEFT WING: BLUE TEAM FULL NAME + LOGO */}
              <div className="relative z-10 w-[37%] h-full pl-12 pr-4 flex items-center justify-end gap-3.5">
                {showTeamNames && (
                  <div className="text-right min-w-0 flex-1">
                    <div className="font-display text-[26px] font-black tracking-[0.04em] text-[#f5f3ec] uppercase truncate leading-tight">
                      {blue.name || blue.shortName || 'BLUE'}
                    </div>
                  </div>
                )}
                <div className="w-[54px] h-[54px] flex items-center justify-center shrink-0">
                  <img
                    src={blueLogo}
                    alt={blue.name}
                    className="max-w-full max-h-full object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.75)]"
                  />
                </div>
              </div>

              {/* LEFT GOLD LIGHTNING BOLT DIVIDER */}
              <svg
                viewBox="0 0 46 106"
                className="h-full w-[42px] shrink-0 relative z-20"
                fill="none"
              >
                <polyline
                  points="4,0 32,48 14,48 42,106"
                  stroke={goldHex}
                  strokeWidth="5"
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                />
              </svg>

              {/* CENTER SERIES SCORE BOX (0  VS  1) */}
              <div className="relative z-10 flex-1 h-full flex items-center justify-center gap-9 px-3">
                <span className="font-display text-[72px] font-extrabold text-white leading-none tabular-nums drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)]">
                  {blueScore}
                </span>

                {/* Framed VS Reticle */}
                <div className="relative px-3.5 py-1.5 flex items-center justify-center">
                  <span className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-white/60" />
                  <span className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-white/60" />
                  <span className="absolute bottom-0 left-0 w-2 h-2 border-b-2 border-l-2 border-white/60" />
                  <span className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-white/60" />
                  <span className="font-display text-[32px] font-extrabold tracking-[0.1em] text-white/95 leading-none">
                    VS
                  </span>
                </div>

                <span className="font-display text-[72px] font-extrabold text-white leading-none tabular-nums drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)]">
                  {redScore}
                </span>
              </div>

              {/* RIGHT GOLD LIGHTNING BOLT DIVIDER */}
              <svg
                viewBox="0 0 46 106"
                className="h-full w-[42px] shrink-0 relative z-20"
                fill="none"
              >
                <polyline
                  points="42,0 14,48 32,48 4,106"
                  stroke={goldHex}
                  strokeWidth="5"
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                />
              </svg>

              {/* RIGHT WING: RED TEAM LOGO + FULL NAME */}
              <div className="relative z-10 w-[37%] h-full pr-12 pl-4 flex items-center justify-start gap-3.5">
                <div className="w-[54px] h-[54px] flex items-center justify-center shrink-0">
                  <img
                    src={redLogo}
                    alt={red.name}
                    className="max-w-full max-h-full object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.75)]"
                  />
                </div>
                {showTeamNames && (
                  <div className="text-left min-w-0 flex-1">
                    <div className="font-display text-[26px] font-black tracking-[0.04em] text-[#f5f3ec] uppercase truncate leading-tight">
                      {red.name || red.shortName || 'RED'}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 3. OPTIONAL CASTER DESK NAMEPLATE BAR (when layout === 'bottom-center-caster') */}
          {showCasters && casterList.length > 0 && (
            <div className="relative z-20 mt-[-2px] animate-hud-rise">
              <div
                className="h-[38px] min-w-[560px] px-10 flex items-center justify-center gap-4"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(8,12,10,0.96) 0%, rgba(16,28,22,0.98) 50%, rgba(8,12,10,0.96) 100%)',
                  clipPath: 'polygon(0% 0%, 100% 0%, calc(100% - 16px) 100%, 16px 100%)',
                  borderBottom: `2px solid ${goldHex}`
                }}
              >
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-[0.16em] uppercase" style={{ color: goldHex }}>
                  <Mic className="w-3.5 h-3.5" />
                  CASTERS
                </span>
                <span className="w-[1px] h-4 bg-white/20" />
                <div className="flex items-center gap-3">
                  {casterList.map((name, idx) => (
                    <React.Fragment key={idx}>
                      {idx > 0 && <span className="text-white/30 font-bold">|</span>}
                      <span className="font-display text-[18px] font-bold tracking-[0.1em] text-[#f5f3ec] uppercase">
                        {name}
                      </span>
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

