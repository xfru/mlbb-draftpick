import React from 'react';
import { Video } from 'lucide-react';
import LiveCameraFeed from './LiveCameraFeed.jsx';
import { resolveThemePalette, resolveBrandLogos } from '../constants/templates.js';
import { getCameraSlotConfig } from '../constants/cameras.js';

export default function AudienceCameraScene({ state, previewBackdrop = false }) {
  const { teams, match, theme, broadcast } = state;
  const {
    bg: bgHex,
    bgMid: bgMidHex,
    primary: primaryHex,
    accent: goldHex,
    blue: blueHex,
    red: redHex
  } = resolveThemePalette(theme);

  const audienceCfg = getCameraSlotConfig(broadcast, 'audience');
  const audienceOverlay = broadcast?.audienceOverlay || {};
  const showScoreBar = audienceOverlay.showScoreBar !== false;
  const badgeText =
    String(audienceOverlay.badgeText || '').trim() || 'LIVE VENUE · CROWD CAM';
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match);

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none animate-scene-enter"
      style={{
        backgroundColor:
          audienceCfg.mode === 'obs-transparent' && !previewBackdrop
            ? 'transparent'
            : bgHex
      }}
    >
      {/* Fullscreen 16:9 Live Crowd / Venue Camera Feed */}
      <LiveCameraFeed
        slot="audience"
        mode={audienceCfg.mode}
        externalUrl={audienceCfg.url}
        audioEnabled={audienceCfg.audioEnabled}
        volume={audienceCfg.volume}
        forceMuted={previewBackdrop}
      />

      {/* Preview Placeholder when no camera connected yet in Admin Monitor */}
      {previewBackdrop && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 opacity-55 pointer-events-none z-0">
          <Video className="w-16 h-16" style={{ color: goldHex }} />
          <span
            className="font-mono text-base font-bold tracking-[0.26em] uppercase"
            style={{ color: goldHex }}
          >
            {audienceCfg.mode === 'obs-transparent'
              ? 'KAMERA PENONTON · TRANSPARAN OBS'
              : 'KAMERA PENONTON / VENUE (/cam/audience)'}
          </span>
        </div>
      )}

      {/* Subtle Top & Bottom Cinematic Edge Vignettes */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[160px] z-10"
        style={{
          background: 'linear-gradient(180deg, rgba(4,8,6,0.72) 0%, transparent 100%)'
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[220px] z-10"
        style={{
          background: 'linear-gradient(0deg, rgba(4,8,6,0.85) 0%, transparent 100%)'
        }}
      />

      {/* Crisp Broadcast Corner Reticles (Sharp 0px Arena Frame) */}
      <div className="pointer-events-none absolute inset-[36px] z-20">
        <span
          className="absolute top-0 left-0 w-[34px] h-[34px] border-t-[4px] border-l-[4px]"
          style={{ borderColor: primaryHex }}
        />
        <span
          className="absolute top-0 right-0 w-[34px] h-[34px] border-t-[4px] border-r-[4px]"
          style={{ borderColor: goldHex }}
        />
        <span
          className="absolute bottom-0 left-0 w-[34px] h-[34px] border-b-[4px] border-l-[4px]"
          style={{ borderColor: goldHex }}
        />
        <span
          className="absolute bottom-0 right-0 w-[34px] h-[34px] border-b-[4px] border-r-[4px]"
          style={{ borderColor: primaryHex }}
        />
      </div>

      {/* TOP-LEFT: SHARP ARENA LIVE TELEMETRY BADGE */}
      <div className="pointer-events-none absolute top-[54px] left-[58px] z-30 flex items-stretch shadow-2xl animate-hud-drop">
        <div
          className="px-4 py-2.5 flex items-center gap-2 font-mono text-[13px] font-black uppercase tracking-[0.2em]"
          style={{ backgroundColor: primaryHex, color: bgHex }}
        >
          <span className="w-2.5 h-2.5 bg-current animate-pulse" />
          <span>LIVE</span>
        </div>
        <div
          className="px-5 py-2.5 bg-[#060c0a]/90 border-y border-r flex flex-col justify-center"
          style={{ borderColor: `${goldHex}55` }}
        >
          <span className="font-mono text-[13px] font-extrabold uppercase tracking-[0.22em] text-white leading-none">
            {badgeText}
          </span>
          <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.2em] text-white/55 mt-1 leading-none">
            ESPORT SMK KARYA GUNA 2 BEKASI
          </span>
        </div>
      </div>

      {/* TOP-RIGHT: PROPER HORIZONTAL KIL S1 + KG2 ESPORTS BRAND BLOCK */}
      <div
        className="pointer-events-none absolute top-[54px] right-[58px] z-30 px-5 py-2.5 bg-[#060c0a]/90 border flex items-center gap-4 shadow-2xl animate-hud-drop"
        style={{ borderColor: `${goldHex}55` }}
      >
        <img
          src={tournamentLogo}
          alt="KIL S1"
          className="h-[42px] max-w-[165px] w-auto object-contain"
        />
        <span className="w-[1px] h-8 bg-white/20" />
        <img
          src={esportsLogo}
          alt="KG2 Esports"
          className="h-[34px] w-auto object-contain"
        />
      </div>

      {/* BOTTOM ARENA SCOREBOARD RIBBON (Sharp 0px Pro Broadcast Style) */}
      {showScoreBar && (
        <div className="pointer-events-none absolute bottom-[52px] inset-x-0 z-30 flex justify-center animate-hud-rise">
          <div
            className="flex items-stretch shadow-[0_20px_60px_rgba(0,0,0,0.88)] border-t-[3px]"
            style={{
              backgroundColor: '#060c0a',
              borderTopColor: goldHex,
              borderLeft: `4px solid ${blueHex}`,
              borderRight: `4px solid ${redHex}`
            }}
          >
            {/* Blue Team */}
            <div className="w-[340px] px-7 py-3.5 flex items-center justify-end gap-3">
              <div className="text-right min-w-0">
                <div className="font-mono text-[9.5px] font-extrabold uppercase tracking-[0.22em]" style={{ color: blueHex }}>
                  BLUE SIDE
                </div>
                <div className="font-display text-[32px] font-black uppercase tracking-[0.04em] text-white leading-none truncate">
                  {teams?.blue?.name || 'TEAM BLUE'}
                </div>
              </div>
            </div>

            {/* Center Score Core */}
            <div
              className="px-7 py-2.5 flex items-center gap-5 border-x"
              style={{
                background: `linear-gradient(180deg, ${bgMidHex} 0%, #040806 100%)`,
                borderColor: `${goldHex}55`
              }}
            >
              <span
                className="font-display text-[48px] font-black leading-none tabular-nums"
                style={{ color: blueHex }}
              >
                {teams?.blue?.score ?? 0}
              </span>
              <div className="flex flex-col items-center text-center px-2">
                <span
                  className="px-2.5 py-0.5 font-mono text-[10px] font-black uppercase tracking-[0.2em]"
                  style={{ backgroundColor: goldHex, color: bgHex }}
                >
                  BO{match?.bestOf || 3}
                </span>
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-white/65 mt-1 max-w-[160px] truncate">
                  {match?.matchLabel || 'LIVE MATCH'}
                </span>
              </div>
              <span
                className="font-display text-[48px] font-black leading-none tabular-nums"
                style={{ color: redHex }}
              >
                {teams?.red?.score ?? 0}
              </span>
            </div>

            {/* Red Team */}
            <div className="w-[340px] px-7 py-3.5 flex items-center justify-start gap-3">
              <div className="text-left min-w-0">
                <div className="font-mono text-[9.5px] font-extrabold uppercase tracking-[0.22em]" style={{ color: redHex }}>
                  RED SIDE
                </div>
                <div className="font-display text-[32px] font-black uppercase tracking-[0.04em] text-white leading-none truncate">
                  {teams?.red?.name || 'TEAM RED'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
