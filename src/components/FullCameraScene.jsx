import React from 'react';
import { Video, Mic } from 'lucide-react';
import LiveCameraFeed from './LiveCameraFeed.jsx';
import { useDraft } from '../context/DraftContext.jsx';
import { resolveThemePalette, resolveBrandLogos } from '../constants/templates.js';
import { getCameraSlotConfig } from '../constants/cameras.js';

function LiveMicBars({ color }) {
  return (
    <div className="flex items-end gap-[3px] h-[16px]">
      {[0.0, 0.2, 0.4, 0.15].map((delay, i) => (
        <span
          key={i}
          className="w-[3px] h-full animate-mlbb-bar"
          style={{
            backgroundColor: color,
            animationDelay: `${delay}s`
          }}
        />
      ))}
    </div>
  );
}

export default function FullCameraScene({ state, previewBackdrop = false }) {
  const { teams, match, theme, broadcast } = state;
  const {
    bg: bgHex,
    bgMid: bgMidHex,
    primary: primaryHex,
    accent: goldHex,
    blue: blueHex,
    red: redHex
  } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match);

  const ingame = broadcast?.ingame || {};
  const layout = broadcast?.fullCamLayout || 'dual'; // 'dual' | 'single'

  const rawCasters =
    ingame.casters && String(ingame.casters).trim()
      ? ingame.casters
      : broadcast?.breakScore?.casters || 'CASTER 1 | CASTER 2';
  const parts = String(rawCasters)
    .split(/[|,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const caster1Name = parts[0] || 'CASTER 1';
  const caster2Name = parts[1] || 'CASTER 2';
  const caster1Role = broadcast?.caster1Role || 'SHOUTCASTER';
  const caster2Role = broadcast?.caster2Role || 'ANALYST';

  const { camStatus } = useDraft();

  /* ============================================================================
     MODE 1: CASTER FULL (TRUE FULLSCREEN 16:9 DESK CAM + PRO LOWER-THIRD BAR)
     ============================================================================ */
  if (layout === 'single') {
    const fullCfg = getCameraSlotConfig(broadcast, 'casterFull');
    const hasDedicatedFull = Boolean(camStatus?.casterFull || fullCfg.url || fullCfg.mode === 'obs-transparent');
    const effectiveSingleSlot = hasDedicatedFull
      ? 'casterFull'
      : camStatus?.caster1
        ? 'caster1'
        : camStatus?.caster2
          ? 'caster2'
          : 'casterFull';
    const camCfg = getCameraSlotConfig(broadcast, effectiveSingleSlot);
    return (
      <div
        key="caster-full"
        className="w-[1920px] h-[1080px] relative overflow-hidden select-none animate-scene-enter"
        style={{
          backgroundColor:
            camCfg.mode === 'obs-transparent' && !previewBackdrop
              ? 'transparent'
              : bgHex
        }}
      >
        {/* Fullscreen 16:9 Wide Caster Desk Camera (auto-falls back to caster1/caster2 if casterFull is offline) */}
        <LiveCameraFeed
          slot={effectiveSingleSlot}
          mode={camCfg.mode}
          externalUrl={camCfg.url}
          audioEnabled={camCfg.audioEnabled}
          volume={camCfg.volume}
          forceMuted={previewBackdrop}
        />

        {previewBackdrop && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 opacity-55 z-0">
            <Video className="w-16 h-16" style={{ color: primaryHex }} />
            <span className="font-mono text-sm font-bold uppercase tracking-[0.26em] text-white">
              {camCfg.mode === 'obs-transparent'
                ? 'CASTER FULL · TRANSPARAN OBS'
                : 'CASTER FULL DESK (/cam/casterFull)'}
            </span>
          </div>
        )}

        {/* Subtle Top & Bottom Cinematic Edge Vignettes */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[180px] z-10"
          style={{
            background: 'linear-gradient(180deg, rgba(4,8,6,0.72) 0%, transparent 100%)'
          }}
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[260px] z-10"
          style={{
            background: 'linear-gradient(0deg, rgba(4,8,6,0.88) 0%, rgba(4,8,6,0.35) 55%, transparent 100%)'
          }}
        />

        {/* Top-Left: KIL S1 Logo + ON AIR Desk Badge */}
        <div className="pointer-events-none absolute top-[44px] left-[60px] z-20 flex items-center gap-5 animate-hud-drop">
          <div
            className="px-5 py-2.5 bg-black/80 border-l-[4px] flex items-center gap-4 shadow-2xl"
            style={{ borderColor: primaryHex }}
          >
            <img
              src={tournamentLogo}
              alt="KIL S1"
              className="h-[46px] max-w-[180px] w-auto object-contain"
            />
            <span className="w-[1px] h-8 bg-white/20" />
            <div>
              <div className="flex items-center gap-2 font-mono text-[11px] font-black uppercase tracking-[0.26em]" style={{ color: primaryHex }}>
                <LiveMicBars color={primaryHex} />
                <span>LIVE CASTER DESK</span>
              </div>
              <div className="font-mono text-[12px] font-bold uppercase tracking-[0.18em] text-white/80 mt-0.5">
                {match?.matchLabel || 'GROUP STAGE'} · BO{match?.bestOf || 3}
              </div>
            </div>
          </div>
        </div>

        {/* Top-Right: Compact Series Score Pill */}
        <div className="pointer-events-none absolute top-[44px] right-[60px] z-20 animate-hud-drop">
          <div
            className="px-6 py-3 bg-black/80 border flex items-center gap-5 shadow-2xl"
            style={{ borderColor: `${goldHex}66` }}
          >
            <span className="font-display text-[26px] font-black uppercase tracking-[0.04em]" style={{ color: blueHex }}>
              {teams.blue.name}
            </span>
            <div
              className="px-4 py-1 font-display text-[32px] font-black leading-none tabular-nums"
              style={{ backgroundColor: goldHex, color: bgHex }}
            >
              {teams.blue.score ?? 0} - {teams.red.score ?? 0}
            </div>
            <span className="font-display text-[26px] font-black uppercase tracking-[0.04em]" style={{ color: redHex }}>
              {teams.red.name}
            </span>
          </div>
        </div>

        {/* Bottom Pro Broadcast Lower-Third Caster Desk Bar */}
        <div className="pointer-events-none absolute bottom-[52px] inset-x-[72px] z-20 flex items-stretch justify-between shadow-[0_20px_60px_rgba(0,0,0,0.85)] animate-hud-rise">
          {/* Caster 1 Block */}
          <div
            className="flex-1 px-8 py-4 bg-[#060c0a]/95 border-t-[3px] border-l flex items-center gap-5"
            style={{ borderTopColor: primaryHex, borderLeftColor: `${goldHex}44` }}
          >
            <div
              className="w-12 h-12 flex items-center justify-center shrink-0"
              style={{ backgroundColor: `${primaryHex}22`, border: `1.5px solid ${primaryHex}`, color: primaryHex }}
            >
              <Mic className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="font-mono text-[11px] font-extrabold uppercase tracking-[0.26em]" style={{ color: primaryHex }}>
                {caster1Role}
              </div>
              <div className="font-display text-[44px] font-black uppercase tracking-[0.04em] leading-[0.9] text-white truncate">
                {caster1Name}
              </div>
            </div>
          </div>

          {/* Center KG2 Esports Spine */}
          <div
            className="w-[260px] shrink-0 px-6 py-3 bg-[#040806] border-x-2 border-t-[3px] flex flex-col items-center justify-center text-center"
            style={{ borderColor: goldHex }}
          >
            <img src={esportsLogo} alt="KG2 Esports" className="h-[34px] w-auto object-contain" />
            <div className="font-mono text-[9.5px] font-extrabold uppercase tracking-[0.22em] text-white/70 mt-1.5">
              SMK KARYA GUNA 2 BEKASI
            </div>
          </div>

          {/* Caster 2 Block */}
          <div
            className="flex-1 px-8 py-4 bg-[#060c0a]/95 border-t-[3px] border-r flex items-center justify-end gap-5 text-right"
            style={{ borderTopColor: goldHex, borderRightColor: `${goldHex}44` }}
          >
            <div className="min-w-0">
              <div className="font-mono text-[11px] font-extrabold uppercase tracking-[0.26em]" style={{ color: goldHex }}>
                {caster2Role}
              </div>
              <div className="font-display text-[44px] font-black uppercase tracking-[0.04em] leading-[0.9] text-white truncate">
                {caster2Name}
              </div>
            </div>
            <div
              className="w-12 h-12 flex items-center justify-center shrink-0"
              style={{ backgroundColor: `${goldHex}22`, border: `1.5px solid ${goldHex}`, color: goldHex }}
            >
              <Mic className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ============================================================================
     MODE 2: UI CASTER (2) — SYMMETRIC DUAL PRO STUDIO BROADCAST DESK
     ============================================================================ */
  const dualCasters = [
    {
      slot: 'caster1',
      name: caster1Name,
      role: caster1Role,
      accent: primaryHex,
      cfg: getCameraSlotConfig(broadcast, 'caster1')
    },
    {
      slot: 'caster2',
      name: caster2Name,
      role: caster2Role,
      accent: goldHex,
      cfg: getCameraSlotConfig(broadcast, 'caster2')
    }
  ];

  return (
    <div
      key="caster-dual"
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none flex flex-col justify-between px-[68px] py-[44px] animate-scene-enter"
      style={{ backgroundColor: bgHex }}
    >
      {/* Rich Dark Arena Gradient + Subtle Architectural Grid */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 80% 65% at 50% 42%, ${bgMidHex} 0%, ${bgHex} 66%, #040806 100%)`
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage: `linear-gradient(${primaryHex}55 1px, transparent 1px), linear-gradient(90deg, ${goldHex}55 1px, transparent 1px)`,
          backgroundSize: '72px 72px'
        }}
      />

      {/* TOP BROADCAST HEADER */}
      <div className="relative z-20 flex items-center justify-between gap-6 pb-4 border-b border-white/10 animate-hud-drop">
        <div className="flex items-center gap-5">
          <img
            src={tournamentLogo}
            alt="KIL S1"
            className="h-[58px] max-w-[220px] w-auto object-contain"
          />
          <span className="w-[1.5px] h-9 bg-white/20" />
          <div>
            <div className="flex items-center gap-2.5 font-mono text-[12px] font-black uppercase tracking-[0.28em]" style={{ color: primaryHex }}>
              <LiveMicBars color={primaryHex} />
              <span>CASTER DESK · ON AIR</span>
            </div>
            <div className="font-mono text-[13px] font-bold uppercase tracking-[0.18em] text-white/75 mt-0.5">
              {match?.matchLabel || 'GROUP STAGE'} · BEST OF {match?.bestOf || 3}
            </div>
          </div>
        </div>

        {/* Right Match Scoreboard Pill */}
        <div
          className="px-6 py-2.5 bg-black/75 border flex items-center gap-5"
          style={{ borderColor: `${goldHex}66` }}
        >
          <span className="font-display text-[28px] font-black uppercase tracking-[0.04em]" style={{ color: blueHex }}>
            {teams.blue.name}
          </span>
          <div
            className="px-4 py-1 font-display text-[32px] font-black leading-none tabular-nums"
            style={{ backgroundColor: goldHex, color: bgHex }}
          >
            {teams.blue.score ?? 0} - {teams.red.score ?? 0}
          </div>
          <span className="font-display text-[28px] font-black uppercase tracking-[0.04em]" style={{ color: redHex }}>
            {teams.red.name}
          </span>
        </div>
      </div>

      {/* CENTER STAGE: 2 HUGE CINEMATIC CASTER CAMERA FRAMES */}
      <div className="relative z-20 flex-1 grid grid-cols-2 gap-9 py-7 min-h-0">
        {dualCasters.map((c, idx) => (
          <div
            key={c.slot}
            className="relative h-full flex flex-col bg-[#050a08] border-2 shadow-[0_24px_64px_rgba(0,0,0,0.85)] overflow-hidden animate-opening-2"
            style={{
              animationDelay: `${idx * 90}ms`,
              borderColor: `${c.accent}99`
            }}
          >
            {/* Top Glowing Accent Rail */}
            <div
              className="h-[4px] w-full shrink-0"
              style={{
                background: `linear-gradient(90deg, ${c.accent}, ${idx === 0 ? goldHex : primaryHex})`
              }}
            />

            {/* Live Camera Feed Window */}
            <div
              className="relative flex-1 w-full overflow-hidden flex items-center justify-center"
              style={{
                backgroundColor:
                  c.cfg?.mode === 'obs-transparent' && !previewBackdrop
                    ? 'transparent'
                    : '#070e0b'
              }}
            >
              <LiveCameraFeed
                slot={c.slot}
                mode={c.cfg?.mode}
                externalUrl={c.cfg?.url}
                audioEnabled={c.cfg?.audioEnabled}
                volume={c.cfg?.volume}
                forceMuted={previewBackdrop}
              />

              {/* Corner Broadcast Reticles */}
              <span
                className="pointer-events-none absolute top-4 left-4 z-20 w-6 h-6 border-t-[3px] border-l-[3px]"
                style={{ borderColor: c.accent }}
              />
              <span
                className="pointer-events-none absolute top-4 right-4 z-20 w-6 h-6 border-t-[3px] border-r-[3px]"
                style={{ borderColor: c.accent }}
              />

              {/* Top-Left Slot Micro Badge */}
              <div className="pointer-events-none absolute top-4 left-12 z-20 px-3 py-1 bg-black/75 border border-white/15 font-mono text-[10.5px] font-extrabold uppercase tracking-[0.22em] text-white/85">
                CAM 0{idx + 1} · {c.role}
              </div>

              {previewBackdrop && (
                <div className="pointer-events-none flex flex-col items-center gap-2.5 opacity-55">
                  <Video className="w-12 h-12" style={{ color: c.accent }} />
                  <span className="font-mono text-xs font-bold uppercase tracking-[0.24em] text-white">
                    {c.cfg?.mode === 'obs-transparent'
                      ? 'TRANSPARAN (OBS NATIVE CAM)'
                      : `CASTER ${idx + 1} (/cam/${c.slot})`}
                  </span>
                </div>
              )}
            </div>

            {/* Integrated Bold Caster Nameplate Footer */}
            <div
              className="h-[92px] px-7 flex items-center justify-between gap-4 border-t-2 shrink-0"
              style={{
                background: `linear-gradient(135deg, ${bgMidHex} 0%, #050a08 100%)`,
                borderTopColor: c.accent
              }}
            >
              <div className="flex items-center gap-4 min-w-0">
                <span className="w-2 h-12 shrink-0" style={{ backgroundColor: c.accent }} />
                <div className="min-w-0">
                  <div
                    className="font-mono text-[11px] font-black uppercase tracking-[0.26em]"
                    style={{ color: c.accent }}
                  >
                    {c.role}
                  </div>
                  <div className="font-display text-[46px] font-black uppercase tracking-[0.04em] leading-[0.88] text-white truncate">
                    {c.name}
                  </div>
                </div>
              </div>

              <div
                className="px-3.5 py-2 bg-black/65 border flex items-center gap-2 shrink-0"
                style={{ borderColor: `${c.accent}55` }}
              >
                <Mic className="w-4 h-4" style={{ color: c.accent }} />
                <LiveMicBars color={c.accent} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* BOTTOM BROADCAST IDENTITY BAR */}
      <div className="relative z-20 flex items-center justify-between pt-3 border-t border-white/10 font-mono text-[11.5px] font-bold uppercase tracking-[0.24em] text-white/65">
        <div className="flex items-center gap-3">
          <img src={esportsLogo} alt="KG2 Esports" className="h-[26px] w-auto object-contain" />
          <span className="text-white/90">KG2 ESPORTS</span>
          <span className="text-white/30">·</span>
          <span>ESPORT SMK KARYA GUNA 2 BEKASI</span>
        </div>
        <span style={{ color: goldHex }}>
          {match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE'} · SEASON 1
        </span>
      </div>
    </div>
  );
}
