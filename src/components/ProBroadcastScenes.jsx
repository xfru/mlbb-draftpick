import React, { useEffect, useRef } from 'react';
import { Trophy, Swords, Shield, Flame, Crown, Coins, Mic, Gift, Sparkles } from 'lucide-react';
import { getActiveThemePack } from '../constants/templates.js';
import LiveCameraFeed from './LiveCameraFeed.jsx';
import { getCameraSlotConfig } from '../constants/cameras.js';
import { computeBrStandings } from '../../shared/tournamentEngine.js';

function getPalette(state) {
  const theme = state?.theme || {};
  const pack = getActiveThemePack(theme);
  return {
    bg: theme.bgColor || pack.bgColor || '#08110d',
    bgMid: pack.bgMid || '#10231b',
    primary: theme.secondaryColor || pack.secondaryColor || '#25c471',
    accent: theme.accentColor || pack.accentColor || '#d4b675',
    blue: theme.blueColor || pack.blueColor || '#38bdf8',
    red: theme.redColor || pack.redColor || '#f43f5e',
    logo: state?.match?.tournamentLogo || '/brand/kg2-tournament-logo.png',
    tournamentName: state?.match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE',
    matchLabel: state?.match?.matchLabel || 'MATCH 1'
  };
}

/* ============================================================================
 * P1: POST-MATCH STATISTICS (Full MPL/M6 End-of-Game Comparison)
 * ============================================================================ */
export function PostMatchStatsScene({ state, heroMap }) {
  const p = getPalette(state);
  const { teams, broadcast } = state;
  const ingame = broadcast?.ingame || {};
  const cfg = broadcast?.proScenes?.postMatch || {};
  const blue = teams?.blue || {};
  const red = teams?.red || {};

  const rows = [
    { label: 'TOTAL KILLS', icon: Swords, b: ingame.blueKills ?? 0, r: ingame.redKills ?? 0 },
    { label: 'TOTAL GOLD', icon: Coins, b: ingame.blueGold || '0.0K', r: ingame.redGold || '0.0K' },
    { label: 'TURRETS DESTROYED', icon: Shield, b: ingame.blueTurrets ?? 0, r: ingame.redTurrets ?? 0 },
    { label: 'TURTLES SECURED', icon: Flame, b: ingame.blueTurtles ?? 0, r: ingame.redTurtles ?? 0 },
    { label: 'LORDS SECURED', icon: Crown, b: ingame.blueLords ?? 0, r: ingame.redLords ?? 0 },
    { label: 'TOTAL DAMAGE', icon: Sparkles, b: cfg.blueDmg || '142.5K', r: cfg.redDmg || '118.2K' }
  ];

  const parseNum = (v) => {
    const s = String(v || '0').toUpperCase();
    const n = parseFloat(s.replace(/[^0-9.]/g, '')) || 0;
    return s.includes('K') ? n * 1000 : n;
  };

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden p-[54px] flex flex-col justify-between select-none animate-scene-enter"
      style={{ backgroundColor: p.bg }}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(ellipse 80% 60% at 50% 25%, ${p.bgMid} 0%, transparent 72%)` }}
      />

      {/* Top Header */}
      <div className="relative z-10 flex items-center justify-between border-b border-white/15 pb-5">
        <div className="flex items-center gap-5">
          <img src={p.logo} alt="Logo" className="h-[64px] w-auto object-contain" />
          <div>
            <div className="font-mono text-xs font-extrabold uppercase tracking-[0.28em]" style={{ color: p.accent }}>
              {p.tournamentName} · {p.matchLabel}
            </div>
            <div className="font-display text-[54px] font-black uppercase leading-none text-white mt-1">
              {cfg.title || 'POST-MATCH STATISTICS'}
            </div>
          </div>
        </div>
        <div className="text-right">
          <div className="font-mono text-xs uppercase tracking-[0.24em] text-white/55">GAME DURATION</div>
          <div className="font-display text-[48px] font-black tabular-nums leading-none mt-1" style={{ color: p.primary }}>
            {ingame.gameTime || '15:24'}
          </div>
        </div>
      </div>

      {/* Team Scoreboard Banner */}
      <div className="relative z-10 grid grid-cols-11 items-center gap-6 my-4">
        <div className="col-span-4 flex items-center gap-5 bg-black/55 border-l-[6px] p-5" style={{ borderColor: p.blue }}>
          <img src={blue.logo || '/brand/kg2-esports-logo.png'} alt={blue.name} className="w-[74px] h-[74px] object-contain" />
          <div className="min-w-0 flex-1">
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: p.blue }}>BLUE SIDE</div>
            <div className="font-display text-[40px] font-black uppercase text-white truncate leading-none mt-1">{blue.name}</div>
          </div>
          <div className="font-display text-[68px] font-black tabular-nums leading-none text-white">{blue.score ?? 0}</div>
        </div>

        <div className="col-span-3 flex flex-col items-center justify-center">
          <span className="font-mono text-xs uppercase tracking-[0.3em] text-white/50">BEST OF {state.match?.bestOf || 3}</span>
          <span className="font-display text-[46px] font-black italic leading-none mt-1" style={{ color: p.accent }}>VS</span>
        </div>

        <div className="col-span-4 flex items-center gap-5 bg-black/55 border-r-[6px] p-5 text-right" style={{ borderColor: p.red }}>
          <div className="font-display text-[68px] font-black tabular-nums leading-none text-white">{red.score ?? 0}</div>
          <div className="min-w-0 flex-1">
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: p.red }}>RED SIDE</div>
            <div className="font-display text-[40px] font-black uppercase text-white truncate leading-none mt-1">{red.name}</div>
          </div>
          <img src={red.logo || '/brand/kg2-esports-logo.png'} alt={red.name} className="w-[74px] h-[74px] object-contain" />
        </div>
      </div>

      {/* Stat Comparison Bars */}
      <div className="relative z-10 flex-1 grid grid-cols-1 gap-3.5 my-2">
        {rows.map((row) => {
          const Icon = row.icon;
          const bn = parseNum(row.b);
          const rn = parseNum(row.r);
          const total = Math.max(1, bn + rn);
          const bp = Math.round((bn / total) * 100);
          return (
            <div key={row.label} className="bg-black/45 border border-white/10 px-7 py-3 flex flex-col justify-center gap-2">
              <div className="flex items-center justify-between">
                <span className="font-display text-[36px] font-black tabular-nums leading-none text-white">{row.b}</span>
                <span className="inline-flex items-center gap-2.5 font-mono text-sm font-black uppercase tracking-[0.24em] text-white/80">
                  <Icon className="w-4 h-4" style={{ color: p.accent }} />
                  {row.label}
                </span>
                <span className="font-display text-[36px] font-black tabular-nums leading-none text-white">{row.r}</span>
              </div>
              <div className="h-[10px] w-full bg-white/10 flex overflow-hidden">
                <div className="h-full transition-all duration-500" style={{ width: `${bp}%`, backgroundColor: p.blue }} />
                <div className="h-full flex-1 transition-all duration-500" style={{ backgroundColor: p.red }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom 5v5 Picked Hero Strip */}
      <div className="relative z-10 grid grid-cols-2 gap-8 pt-3 border-t border-white/15">
        {['blue', 'red'].map((side) => {
          const team = teams[side] || {};
          const sideColor = side === 'blue' ? p.blue : p.red;
          return (
            <div key={side} className="grid grid-cols-5 gap-2.5">
              {Array.from({ length: 5 }, (_, i) => {
                const h = team.picks?.[i] ? heroMap?.get(team.picks[i]) : null;
                return (
                  <div key={i} className="bg-black/60 border border-white/10 p-2 flex items-center gap-2">
                    <div className="w-11 h-11 bg-black border overflow-hidden shrink-0" style={{ borderColor: `${sideColor}88` }}>
                      {h?.icon && <img src={h.icon} alt={h.name} className="w-full h-full object-cover" />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{team.players?.[i] || `P${i + 1}`}</div>
                      <div className="font-mono text-[10px] text-white/55 truncate">{h?.name || '—'}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
 * P2: HEAD-TO-HEAD TEAM COMPARISON
 * ============================================================================ */
export function HeadToHeadScene({ state }) {
  const p = getPalette(state);
  const { teams, broadcast } = state;
  const cfg = broadcast?.proScenes?.headToHead || {};
  const blue = teams?.blue || {};
  const red = teams?.red || {};

  const metrics = [
    { label: 'SEASON WIN RATE', b: cfg.blueWinRate || '68%', r: cfg.redWinRate || '62%' },
    { label: 'AVG GAME DURATION', b: cfg.blueAvgTime || '14:20', r: cfg.redAvgTime || '15:45' },
    { label: 'FIRST BLOOD RATE', b: cfg.blueFirstBlood || '64%', r: cfg.redFirstBlood || '58%' },
    { label: 'SERIES SCORE', b: `${blue.score ?? 0}`, r: `${red.score ?? 0}` }
  ];

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden p-[64px] flex flex-col justify-between select-none animate-scene-enter"
      style={{ backgroundColor: p.bg }}
    >
      <div className="flex items-center justify-between border-b border-white/15 pb-5">
        <div className="flex items-center gap-5">
          <img src={p.logo} alt="Logo" className="h-[60px] w-auto object-contain" />
          <div>
            <div className="font-mono text-xs font-bold uppercase tracking-[0.28em]" style={{ color: p.accent }}>
              {p.tournamentName} · {p.matchLabel}
            </div>
            <div className="font-display text-[56px] font-black uppercase leading-none text-white mt-1">
              {cfg.title || 'HEAD TO HEAD'}
            </div>
          </div>
        </div>
        <div className="font-mono text-xs uppercase tracking-[0.24em] text-white/55">
          {cfg.subtitle || 'TEAM COMPARISON'}
        </div>
      </div>

      <div className="grid grid-cols-12 gap-8 items-center flex-1 py-8">
        {/* Left Team Card */}
        <div className="col-span-4 h-full bg-black/55 border-t-[6px] p-8 flex flex-col items-center justify-between text-center" style={{ borderColor: p.blue }}>
          <span className="font-mono text-xs font-black uppercase tracking-[0.26em]" style={{ color: p.blue }}>BLUE SIDE</span>
          <img src={blue.logo || '/brand/kg2-esports-logo.png'} alt={blue.name} className="w-[180px] h-[180px] object-contain" />
          <div className="font-display text-[48px] font-black uppercase text-white leading-tight">{blue.name}</div>
          <div className="w-full space-y-1.5 pt-4 border-t border-white/10">
            {(blue.players || []).map((pl, i) => (
              <div key={i} className="flex items-center justify-between px-3 py-1.5 bg-white/[0.04] text-sm font-semibold text-white">
                <span>{pl}</span>
                <span className="font-mono text-[11px] uppercase" style={{ color: p.blue }}>{blue.roles?.[i] || ''}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Center Comparison Metrics */}
        <div className="col-span-4 space-y-5">
          {metrics.map((m) => (
            <div key={m.label} className="bg-black/60 border border-white/12 p-5 text-center space-y-2">
              <div className="font-mono text-[11px] font-extrabold uppercase tracking-[0.24em]" style={{ color: p.accent }}>
                {m.label}
              </div>
              <div className="flex items-center justify-between px-4">
                <span className="font-display text-[48px] font-black tabular-nums leading-none" style={{ color: p.blue }}>{m.b}</span>
                <span className="font-mono text-xs text-white/30">VS</span>
                <span className="font-display text-[48px] font-black tabular-nums leading-none" style={{ color: p.red }}>{m.r}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Right Team Card */}
        <div className="col-span-4 h-full bg-black/55 border-t-[6px] p-8 flex flex-col items-center justify-between text-center" style={{ borderColor: p.red }}>
          <span className="font-mono text-xs font-black uppercase tracking-[0.26em]" style={{ color: p.red }}>RED SIDE</span>
          <img src={red.logo || '/brand/kg2-esports-logo.png'} alt={red.name} className="w-[180px] h-[180px] object-contain" />
          <div className="font-display text-[48px] font-black uppercase text-white leading-tight">{red.name}</div>
          <div className="w-full space-y-1.5 pt-4 border-t border-white/10">
            {(red.players || []).map((pl, i) => (
              <div key={i} className="flex items-center justify-between px-3 py-1.5 bg-white/[0.04] text-sm font-semibold text-white">
                <span className="font-mono text-[11px] uppercase" style={{ color: p.red }}>{red.roles?.[i] || ''}</span>
                <span>{pl}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * P3: WINNER INTERVIEW (Camera Feed / OBS Transparent + Pro Interview Lower-Third)
 * ============================================================================ */
export function WinnerInterviewScene({ state, previewBackdrop = false }) {
  const p = getPalette(state);
  const broadcast = state?.broadcast || {};
  const cfg = broadcast?.proScenes?.interview || {};
  const camSlot = cfg.camSlot || 'casterFull';
  const isObsTransparent = camSlot === 'obs-transparent';
  const camCfg = !isObsTransparent ? getCameraSlotConfig(broadcast, camSlot) : null;

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none animate-scene-enter"
      style={{ backgroundColor: isObsTransparent && !previewBackdrop ? 'transparent' : p.bg }}
    >
      {!isObsTransparent && camCfg && (
        <LiveCameraFeed
          slot={camSlot}
          mode={camCfg.mode}
          externalUrl={camCfg.url}
          audioEnabled={camCfg.audioEnabled}
          volume={camCfg.volume}
          forceMuted={previewBackdrop}
        />
      )}

      {/* Top-Left Interview Badge */}
      <div className="absolute top-[46px] left-[54px] z-20 flex items-center gap-4 bg-black/80 border-l-[5px] px-5 py-3 shadow-2xl" style={{ borderColor: p.primary }}>
        <img src={p.logo} alt="Logo" className="h-[44px] w-auto object-contain" />
        <div>
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-black uppercase tracking-[0.24em]" style={{ color: p.primary }}>
            <Mic className="w-3.5 h-3.5" />
            LIVE INTERVIEW
          </div>
          <div className="font-display text-[26px] font-black uppercase text-white leading-none mt-0.5">
            {cfg.topic || 'POST-MATCH WINNER INTERVIEW'}
          </div>
        </div>
      </div>

      {/* Bottom-Left Guest Lower-Third */}
      <div className="absolute bottom-[56px] left-[54px] z-20 flex items-stretch bg-[#060b09]/92 border-l-[8px] border-y border-r shadow-2xl animate-hud-rise" style={{ borderLeftColor: p.accent, borderColor: `${p.accent}55` }}>
        <div className="px-9 py-5">
          <div className="font-mono text-xs font-extrabold uppercase tracking-[0.26em]" style={{ color: p.primary }}>
            {cfg.guestTeam || 'WINNER TEAM'} · {cfg.guestRole || 'PLAYER'}
          </div>
          <div className="font-display text-[56px] font-black uppercase leading-none text-white mt-1">
            {cfg.guestName || 'PLAYER MVP'}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * P4: SPONSOR / IKLAN FULLSCREEN (Poster, Image, or Auto-Play MP4 Video)
 * ============================================================================ */
export function SponsorFullScene({ state, previewBackdrop = false }) {
  const videoRef = useRef(null);
  const p = getPalette(state);
  const cfg = state?.broadcast?.proScenes?.sponsor || {};

  useEffect(() => {
    const el = videoRef.current;
    if (!el || cfg.mediaType !== 'video' || !cfg.mediaUrl) return;
    el.muted = previewBackdrop || Boolean(cfg.muted);
    el.volume = Math.max(0, Math.min(1, Number(cfg.volume ?? 80) / 100));
    el.loop = cfg.loop !== false;
    el.play().catch(() => {});
  }, [cfg.mediaType, cfg.mediaUrl, cfg.muted, cfg.volume, cfg.loop, previewBackdrop]);

  if (cfg.mediaType === 'video' && cfg.mediaUrl) {
    return (
      <div className="w-[1920px] h-[1080px] relative overflow-hidden bg-black animate-scene-enter">
        <video
          ref={videoRef}
          key={cfg.mediaUrl}
          src={cfg.mediaUrl}
          autoPlay
          playsInline
          loop={cfg.loop !== false}
          muted={previewBackdrop || Boolean(cfg.muted)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  if (cfg.mediaType === 'image' && cfg.mediaUrl) {
    return (
      <div className="w-[1920px] h-[1080px] relative overflow-hidden bg-black animate-scene-enter">
        <img src={cfg.mediaUrl} alt={cfg.title || 'Sponsor'} className="w-full h-full object-cover" />
      </div>
    );
  }

  const qrSrc = cfg.qrUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=10&data=${encodeURIComponent(cfg.qrUrl)}`
    : '';

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden flex items-center justify-center p-[80px] select-none animate-scene-enter"
      style={{ backgroundColor: p.bg }}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(ellipse 70% 60% at 50% 45%, ${p.accent}24 0%, transparent 70%)` }}
      />
      <div className="relative z-10 w-full max-w-[1520px] bg-black/75 border-2 p-16 flex items-center justify-between gap-12" style={{ borderColor: p.accent }}>
        <div className="space-y-6 flex-1">
          <img src={p.logo} alt="Logo" className="h-[66px] w-auto object-contain" />
          <div className="font-mono text-sm font-black uppercase tracking-[0.3em]" style={{ color: p.primary }}>
            OFFICIAL BROADCAST PARTNER
          </div>
          <h1 className="font-display text-[84px] font-black uppercase leading-[0.95] text-white">
            {cfg.title || 'OFFICIAL PARTNER & SPONSOR'}
          </h1>
          <p className="text-[28px] text-white/75">{cfg.subtitle || 'Didukung oleh mitra resmi KG2 Esports'}</p>
          {cfg.ctaText && (
            <div className="inline-block px-6 py-3 font-mono text-base font-black uppercase tracking-[0.2em] text-[#060908]" style={{ backgroundColor: p.accent }}>
              {cfg.ctaText}
            </div>
          )}
        </div>
        {qrSrc && (
          <div className="bg-white p-5 border-4 shrink-0 flex flex-col items-center gap-3" style={{ borderColor: p.primary }}>
            <img src={qrSrc} alt="Sponsor QR" className="w-[260px] h-[260px] object-contain" />
            <span className="font-mono text-xs font-black uppercase tracking-[0.2em] text-black">SCAN PROMO</span>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * P5: INSTANT REPLAY / HIGHLIGHT FRAME (100% Transparent Center for OBS)
 * ============================================================================ */
export function ReplayFrameScene({ state }) {
  const p = getPalette(state);
  const cfg = state?.broadcast?.proScenes?.replay || {};

  return (
    <div className="w-[1920px] h-[1080px] relative overflow-hidden pointer-events-none select-none">
      {/* Subtle Tactical Outer Border */}
      <div className="absolute inset-5 border-2 opacity-60" style={{ borderColor: `${p.accent}88` }} />
      <span className="absolute top-4 left-4 w-12 h-12 border-t-4 border-l-4" style={{ borderColor: p.primary }} />
      <span className="absolute top-4 right-4 w-12 h-12 border-t-4 border-r-4" style={{ borderColor: p.primary }} />
      <span className="absolute bottom-4 left-4 w-12 h-12 border-b-4 border-l-4" style={{ borderColor: p.primary }} />
      <span className="absolute bottom-4 right-4 w-12 h-12 border-b-4 border-r-4" style={{ borderColor: p.primary }} />

      {/* Top-Left Blinking REPLAY Badge */}
      <div className="absolute top-[42px] left-[48px] flex items-center gap-3 bg-black/85 border-l-[6px] px-6 py-3 shadow-2xl" style={{ borderColor: '#f43f5e' }}>
        <span className="w-4 h-4 rounded-full bg-rose-500 animate-pulse" />
        <div>
          <div className="font-display text-[36px] font-black uppercase tracking-[0.12em] leading-none text-white">
            {cfg.badge || 'REPLAY'}
          </div>
          <div className="font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-rose-300 mt-0.5">
            {cfg.label || 'INSTANT REPLAY'}
          </div>
        </div>
      </div>

      {/* Bottom-Center Highlight Moment Label */}
      {cfg.moment && (
        <div className="absolute bottom-[48px] left-1/2 -translate-x-1/2 bg-black/85 border-x-4 px-10 py-3 shadow-2xl" style={{ borderColor: p.accent }}>
          <div className="font-mono text-base font-black uppercase tracking-[0.26em] text-white whitespace-nowrap">
            {cfg.moment}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * P6: TOP PICK & BAN META STATS
 * ============================================================================ */
export function MetaStatsScene({ state, heroMap }) {
  const p = getPalette(state);
  const cfg = state?.broadcast?.proScenes?.metaStats || {};
  const topPicks = Array.isArray(cfg.topPicks) ? cfg.topPicks : [];
  const topBans = Array.isArray(cfg.topBans) ? cfg.topBans : [];

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden p-[60px] flex flex-col justify-between select-none animate-scene-enter"
      style={{ backgroundColor: p.bg }}
    >
      <div className="flex items-center justify-between border-b border-white/15 pb-5">
        <div className="flex items-center gap-5">
          <img src={p.logo} alt="Logo" className="h-[60px] w-auto object-contain" />
          <div>
            <div className="font-mono text-xs font-extrabold uppercase tracking-[0.28em]" style={{ color: p.accent }}>
              {p.tournamentName}
            </div>
            <div className="font-display text-[54px] font-black uppercase leading-none text-white mt-1">
              {cfg.title || 'TOURNAMENT META STATS'}
            </div>
          </div>
        </div>
        <span className="font-mono text-xs uppercase tracking-[0.24em] text-white/55">
          {cfg.subtitle || 'TOP PICKED & BANNED HEROES'}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-10 flex-1 py-8">
        {/* Most Picked */}
        <div className="bg-black/50 border-t-[5px] p-7 space-y-4" style={{ borderColor: p.primary }}>
          <div className="font-display text-[34px] font-black uppercase text-white flex items-center justify-between">
            <span>TOP PICKED HEROES</span>
            <span className="font-mono text-xs uppercase" style={{ color: p.primary }}>PICK &amp; WIN RATE</span>
          </div>
          <div className="space-y-3">
            {topPicks.slice(0, 5).map((item, idx) => {
              const h = heroMap?.get(item.heroId);
              return (
                <div key={idx} className="flex items-center justify-between bg-white/[0.04] border border-white/10 p-3.5">
                  <div className="flex items-center gap-4">
                    <span className="font-display text-[36px] font-black w-10 text-center" style={{ color: p.accent }}>
                      #{idx + 1}
                    </span>
                    <div className="w-[64px] h-[64px] bg-black border border-white/20 overflow-hidden shrink-0">
                      {h?.icon && <img src={h.icon} alt={h.name} className="w-full h-full object-cover" />}
                    </div>
                    <div className="font-display text-[30px] font-black uppercase text-white">
                      {h?.name || item.heroId || 'HERO'}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-[32px] font-black leading-none text-white">{item.picks}× PICK</div>
                    <div className="font-mono text-xs font-bold mt-1" style={{ color: p.primary }}>WR {item.winRate || '50%'}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Most Banned */}
        <div className="bg-black/50 border-t-[5px] p-7 space-y-4" style={{ borderColor: p.red }}>
          <div className="font-display text-[34px] font-black uppercase text-white flex items-center justify-between">
            <span>TOP BANNED HEROES</span>
            <span className="font-mono text-xs uppercase" style={{ color: p.red }}>MOST FEARED</span>
          </div>
          <div className="space-y-3">
            {topBans.slice(0, 5).map((item, idx) => {
              const h = heroMap?.get(item.heroId);
              return (
                <div key={idx} className="flex items-center justify-between bg-white/[0.04] border border-white/10 p-3.5">
                  <div className="flex items-center gap-4">
                    <span className="font-display text-[36px] font-black w-10 text-center" style={{ color: p.red }}>
                      #{idx + 1}
                    </span>
                    <div className="w-[64px] h-[64px] bg-black border border-rose-500/40 overflow-hidden shrink-0">
                      {h?.icon && <img src={h.icon} alt={h.name} className="w-full h-full object-cover grayscale" />}
                    </div>
                    <div className="font-display text-[30px] font-black uppercase text-white">
                      {h?.name || item.heroId || 'HERO'}
                    </div>
                  </div>
                  <div className="font-display text-[34px] font-black text-rose-400">{item.bans}× BAN</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * P7: GIVEAWAY / QR POLL FULLSCREEN
 * ============================================================================ */
export function GiveawayFullScene({ state }) {
  const p = getPalette(state);
  const cfg = state?.broadcast?.proScenes?.giveaway || {};
  const qrSrc = cfg.url
    ? `https://api.qrserver.com/v1/create-qr-code/?size=380x380&margin=12&data=${encodeURIComponent(cfg.url)}`
    : '';

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden flex items-center justify-center p-[80px] select-none animate-scene-enter"
      style={{ backgroundColor: p.bg }}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(ellipse 75% 65% at 50% 45%, ${p.primary}25 0%, transparent 72%)` }}
      />
      <div className="relative z-10 w-full max-w-[1560px] bg-black/75 border-2 p-16 flex items-center justify-between gap-14 shadow-2xl" style={{ borderColor: p.primary }}>
        <div className="space-y-6 flex-1">
          <div className="inline-flex items-center gap-2.5 px-5 py-2 font-mono text-sm font-black uppercase tracking-[0.26em] text-[#060908]" style={{ backgroundColor: p.accent }}>
            <Gift className="w-4 h-4" />
            {cfg.badge || 'LIVE GIVEAWAY'}
          </div>
          <h1 className="font-display text-[82px] font-black uppercase leading-[0.95] text-white">
            {cfg.title || 'IKUTI GIVEAWAY DIAMOND!'}
          </h1>
          <p className="text-[28px] text-white/75 leading-relaxed">{cfg.subtitle}</p>
          <div className="flex flex-wrap items-center gap-5 pt-4">
            {cfg.code && (
              <div className="px-7 py-4 bg-white/[0.06] border-2" style={{ borderColor: p.accent }}>
                <div className="font-mono text-xs uppercase tracking-[0.22em] text-white/55">KODE GIVEAWAY</div>
                <div className="font-mono text-[34px] font-black text-white mt-0.5">{cfg.code}</div>
              </div>
            )}
            {cfg.prize && (
              <div className="px-7 py-4 bg-white/[0.06] border-2" style={{ borderColor: p.primary }}>
                <div className="font-mono text-xs uppercase tracking-[0.22em] text-white/55">HADIAH</div>
                <div className="font-display text-[34px] font-black uppercase mt-0.5" style={{ color: p.primary }}>
                  {cfg.prize}
                </div>
              </div>
            )}
          </div>
        </div>
        {qrSrc && (
          <div className="bg-white p-6 border-4 shrink-0 flex flex-col items-center gap-3" style={{ borderColor: p.accent }}>
            <img src={qrSrc} alt="Giveaway QR" className="w-[320px] h-[320px] object-contain" />
            <span className="font-mono text-sm font-black uppercase tracking-[0.2em] text-black">SCAN DENGAN HP</span>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * BR1: BATTLE ROYALE LIVE LEADERBOARD (Free Fire / PUBG Mobile)
 * ============================================================================ */
export function BrLeaderboardScene({ state, tournament }) {
  const p = getPalette(state);
  const rows = tournament?.brRounds?.length
    ? computeBrStandings(tournament.brRounds, tournament.participants || [])
    : (tournament?.participants || []).slice(0, 12).map((t, i) => ({
        teamId: t.id,
        name: t.name,
        logo: t.logo,
        booyahs: 0,
        kills: 0,
        placementPts: 0,
        totalPts: 0,
        rank: i + 1
      }));

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden p-[54px] flex flex-col justify-between select-none animate-scene-enter"
      style={{ backgroundColor: p.bg }}
    >
      <div className="flex items-center justify-between border-b border-white/15 pb-4">
        <div className="flex items-center gap-5">
          <img src={p.logo} alt="Logo" className="h-[58px] w-auto object-contain" />
          <div>
            <div className="font-mono text-xs font-extrabold uppercase tracking-[0.28em]" style={{ color: p.accent }}>
              {tournament?.name || p.tournamentName} · BATTLE ROYALE STANDINGS
            </div>
            <div className="font-display text-[52px] font-black uppercase leading-none text-white mt-1">
              OVERALL LEADERBOARD
            </div>
          </div>
        </div>
        <div className="font-mono text-sm font-bold uppercase tracking-[0.2em] px-4 py-2 bg-white/[0.06] border border-white/15 text-white">
          {(tournament?.brRounds || []).length} MATCH PLAYED
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 flex-1 py-6">
        {[rows.slice(0, 6), rows.slice(6, 12)].map((col, colIdx) => (
          <div key={colIdx} className="space-y-2.5">
            <div className="grid grid-cols-12 px-4 py-2 font-mono text-xs font-extrabold uppercase tracking-[0.18em] text-white/50">
              <span className="col-span-2">RANK</span>
              <span className="col-span-5">SQUAD</span>
              <span className="col-span-2 text-center">ELIMS</span>
              <span className="col-span-3 text-right">TOTAL PTS</span>
            </div>
            {col.map((row, idx) => {
              const rank = colIdx * 6 + idx + 1;
              const isTop = rank === 1;
              return (
                <div
                  key={row.teamId || rank}
                  className="grid grid-cols-12 items-center px-4 py-3.5 border"
                  style={{
                    backgroundColor: isTop ? `${p.accent}22` : 'rgba(0,0,0,0.55)',
                    borderColor: isTop ? p.accent : 'rgba(255,255,255,0.1)'
                  }}
                >
                  <span className="col-span-2 font-display text-[32px] font-black" style={{ color: isTop ? p.accent : '#fff' }}>
                    #{rank}
                  </span>
                  <div className="col-span-5 flex items-center gap-3 min-w-0">
                    <img src={row.logo || '/brand/kg2-esports-logo.png'} alt={row.name} className="w-10 h-10 object-contain shrink-0" />
                    <span className="font-display text-[26px] font-black uppercase text-white truncate">{row.name}</span>
                  </div>
                  <span className="col-span-2 text-center font-mono text-[22px] font-bold text-white/85 tabular-nums">
                    {row.kills ?? 0}
                  </span>
                  <span className="col-span-3 text-right font-display text-[34px] font-black tabular-nums" style={{ color: p.primary }}>
                    {row.totalPts ?? 0}
                  </span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * BR2: BOOYAH! / WINNER WINNER CHICKEN DINNER CELEBRATION
 * ============================================================================ */
export function BrBooyahScene({ state }) {
  const p = getPalette(state);
  const cfg = state?.broadcast?.proScenes?.brBooyah || {};

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden flex flex-col items-center justify-center text-center p-[80px] select-none animate-scene-enter"
      style={{ backgroundColor: p.bg }}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(ellipse 70% 60% at 50% 45%, ${p.accent}35 0%, transparent 70%)` }}
      />
      <div className="relative z-10 flex flex-col items-center gap-6">
        <div className="inline-flex items-center gap-3 px-6 py-2 font-mono text-sm font-black uppercase tracking-[0.3em] text-black" style={{ backgroundColor: p.accent }}>
          <Trophy className="w-4 h-4" />
          {cfg.matchLabel || 'MATCH 1'}
        </div>
        <div
          className="font-display text-[150px] font-black uppercase leading-[0.88] tracking-tight"
          style={{
            backgroundImage: `linear-gradient(180deg, #fff8e1 0%, ${p.accent} 55%, ${p.primary} 100%)`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}
        >
          {cfg.gameLabel || 'BOOYAH!'}
        </div>
        <div className="font-display text-[76px] font-black uppercase text-white tracking-wider">
          {cfg.teamName || 'SQUAD CHAMPION'}
        </div>
        <div className="grid grid-cols-3 gap-8 pt-6">
          <div className="px-10 py-5 bg-black/65 border-2" style={{ borderColor: p.primary }}>
            <div className="font-mono text-xs uppercase tracking-[0.22em] text-white/55">ELIMINATIONS</div>
            <div className="font-display text-[64px] font-black text-white tabular-nums leading-none mt-1">{cfg.kills ?? 0}</div>
          </div>
          <div className="px-10 py-5 bg-black/65 border-2" style={{ borderColor: p.accent }}>
            <div className="font-mono text-xs uppercase tracking-[0.22em] text-white/55">PLACEMENT PTS</div>
            <div className="font-display text-[64px] font-black text-white tabular-nums leading-none mt-1">{cfg.placementPts ?? 12}</div>
          </div>
          <div className="px-10 py-5 bg-black/65 border-2" style={{ borderColor: '#facc15' }}>
            <div className="font-mono text-xs uppercase tracking-[0.22em] text-white/55">TOTAL POINTS</div>
            <div className="font-display text-[64px] font-black tabular-nums leading-none mt-1" style={{ color: '#facc15' }}>{cfg.totalPts ?? 28}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
