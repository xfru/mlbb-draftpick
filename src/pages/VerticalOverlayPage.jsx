import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Radio, Mic, BarChart2, MessageSquare, Megaphone } from 'lucide-react';
import { useDraft } from '../context/DraftContext.jsx';
import OverlayCanvas from '../components/OverlayCanvas.jsx';
import LiveCameraFeed from '../components/LiveCameraFeed.jsx';
import { resolveThemePalette, resolveBrandLogos } from '../constants/templates.js';
import { getCameraSlotConfig } from '../constants/cameras.js';

/**
 * 1080x1920 Vertical (9:16) Broadcast Overlay for TikTok Live & YouTube Shorts
 * - Auto-synced 100% with /admin (all 36 Stream Keys work automatically!)
 * - Top: KG2 Branding + Live Match Scoreboard & In-Game Stats
 * - Center (1080x608): 100% Transparent MLBB Gameplay Window during In-Game,
 *   or Full 16:9 Broadcast Scene (Draft Pick, Opening, Bracket, MVP, Champion, etc.)
 * - Bottom: Live Caster / Team Cameras + Pinned Comment / Fan Vote / Sponsor Popup + Ticker
 */
export default function VerticalOverlayPage() {
  const { state, heroMap, clockOffset, tournament } = useDraft();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const previewBackdrop = params.get('preview') === '1';

  const containerRef = useRef(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    document.title = 'TikTok Vertical 9:16 Overlay — KG2 Esports';
    if (!previewBackdrop) {
      document.documentElement.classList.add('obs-transparent');
    } else {
      document.documentElement.classList.remove('obs-transparent');
    }
    return () => document.documentElement.classList.remove('obs-transparent');
  }, [previewBackdrop]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth || 1080;
      const h = el.clientHeight || 1920;
      setScale(Math.min(w / 1080, h / 1920));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  if (!state) return null;

  const { teams, match, theme, broadcast = {} } = state;
  const { bg, bgMid, primary, accent, blue, red } = resolveThemePalette(theme);
  const { tournamentLogo, esportsLogo } = resolveBrandLogos(match, tournament);
  const activeScene = broadcast.activeScene || 'draft';
  const ingame = broadcast.ingame || {};
  const isInGame =
    activeScene === 'ingame' || activeScene === 'ingame-clean' || activeScene === 'ingame-caster';

  // Choose bottom cameras automatically based on active scene
  const camSlots = (() => {
    if (activeScene === 'ingame') return ['blue', 'red'];
    if (activeScene === 'ingame-caster') {
      const c = ingame.casterCamSlot || 'casterFull';
      return c === 'dual' ? ['caster1', 'caster2'] : [c];
    }
    if (activeScene === 'fullcam') {
      return broadcast.fullCamLayout === 'single' ? ['casterFull'] : ['caster1', 'caster2'];
    }
    if (activeScene === 'audience') return ['audience'];
    return ['caster1', 'caster2'];
  })();

  // Popups data
  const popups = broadcast.popups || {};
  const comment = popups.comment || {};
  const vote = popups.vote || {};
  const sponsor = popups.sponsor || {};
  const sponsorItems = Array.isArray(sponsor.items) ? sponsor.items : [];
  const activeSponsor = sponsorItems.find((i) => i.id === sponsor.activeId) || sponsorItems[0] || null;

  const rawOpts =
    Array.isArray(vote.options) && vote.options.length >= 2
      ? vote.options
      : [
          { id: 'v1', key: vote.opt1Key || '#1', label: vote.opt1Label || '', votes: Number(vote.opt1Votes) || 0, color: blue || '#38bdf8' },
          { id: 'v2', key: vote.opt2Key || '#2', label: vote.opt2Label || '', votes: Number(vote.opt2Votes) || 0, color: red || '#fb7185' }
        ];
  const totalVotes = rawOpts.reduce((acc, o) => acc + (Number(o.votes) || 0), 0);

  return (
    <div
      ref={containerRef}
      className="w-screen h-screen overflow-hidden flex items-center justify-center bg-transparent select-none"
    >
      <div
        className="w-[1080px] h-[1920px] relative overflow-hidden flex flex-col justify-between shrink-0"
        style={{
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
          backgroundColor: isInGame ? 'transparent' : bg
        }}
      >
        {/* ==================== 1. TOP ZONE (SOLID KG2 HEADER + SCOREBOARD) ==================== */}
        <div
          className="relative z-20 px-7 pt-9 pb-5 border-b-2 space-y-4"
          style={{
            background: `linear-gradient(180deg, ${bg} 0%, ${bgMid} 100%)`,
            borderColor: accent
          }}
        >
          {/* Brand Row */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <img src={tournamentLogo} alt="" className="h-[58px] max-w-[160px] object-contain" />
              <div className="min-w-0">
                <div
                  className="font-mono text-[11px] font-black uppercase tracking-[0.24em] truncate"
                  style={{ color: primary }}
                >
                  {match?.tournamentName || tournament?.name || 'KG2 CLASH INTERNAL LEAGUE'}
                </div>
                <div className="font-display text-[28px] font-black uppercase text-white leading-tight truncate">
                  {match?.matchLabel || 'OFFICIAL MATCH'} · BO{match?.bestOf || 3}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="px-3 py-1.5 bg-rose-600 text-white font-mono text-[12px] font-black uppercase tracking-widest inline-flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 animate-pulse" />
                LIVE
              </span>
              <img src={esportsLogo} alt="" className="h-[46px] w-auto object-contain" />
            </div>
          </div>

          {/* Compact Scoreboard Bar */}
          <div className="grid grid-cols-11 items-center gap-2 bg-black/75 border border-white/15 px-4 py-3">
            <div className="col-span-4 flex items-center gap-2.5 min-w-0">
              {teams.blue.logo && (
                <img src={teams.blue.logo} alt="" className="w-10 h-10 object-contain shrink-0" />
              )}
              <span className="font-display text-[28px] font-black uppercase text-sky-300 truncate leading-none">
                {teams.blue.shortName || teams.blue.name}
              </span>
            </div>

            <div className="col-span-3 flex flex-col items-center justify-center">
              <div className="font-display text-[44px] font-black text-white leading-none tabular-nums">
                {teams.blue.score ?? 0} <span style={{ color: accent }}>:</span> {teams.red.score ?? 0}
              </div>
              {isInGame && (
                <div className="font-mono text-[12px] font-bold text-white/65 tabular-nums mt-0.5">
                  {ingame.gameTime || '00:00'}
                </div>
              )}
            </div>

            <div className="col-span-4 flex items-center justify-end gap-2.5 min-w-0">
              <span className="font-display text-[28px] font-black uppercase text-rose-300 truncate leading-none text-right">
                {teams.red.shortName || teams.red.name}
              </span>
              {teams.red.logo && (
                <img src={teams.red.logo} alt="" className="w-10 h-10 object-contain shrink-0" />
              )}
            </div>
          </div>

          {/* Live In-Game Stats Micro-Strip */}
          {isInGame && (
            <div className="grid grid-cols-3 items-center px-3 py-1.5 bg-black/60 border border-white/10 font-mono text-[13px] font-bold tabular-nums">
              <div className="flex items-center gap-4 text-sky-300">
                <span>KILL {ingame.blueKills ?? 0}</span>
                <span className="text-amber-300">{ingame.blueGold || '0.0K'}</span>
                <span>T {ingame.blueTurrets ?? 0}</span>
              </div>
              <div className="text-center text-[11px] uppercase tracking-[0.2em]" style={{ color: accent }}>
                IN-GAME STATS
              </div>
              <div className="flex items-center justify-end gap-4 text-rose-300">
                <span>T {ingame.redTurrets ?? 0}</span>
                <span className="text-amber-300">{ingame.redGold || '0.0K'}</span>
                <span>KILL {ingame.redKills ?? 0}</span>
              </div>
            </div>
          )}
        </div>

        {/* ==================== 2. CENTER 16:9 STAGE (1080x608) ==================== */}
        <div
          className="relative w-[1080px] h-[608px] shrink-0 overflow-hidden border-y"
          style={{ borderColor: `${accent}55` }}
        >
          {isInGame ? (
            /* 100% Transparent Gameplay Cutout for TikTok LIVE Studio / Aitum Vertical! */
            previewBackdrop ? (
              <div className="w-full h-full bg-black/80 flex flex-col items-center justify-center text-center px-8">
                <div className="font-mono text-[14px] font-black uppercase tracking-[0.24em] text-[#4be392]">
                  AREA GAMEPLAY MOBILE LEGENDS (16:9)
                </div>
                <div className="font-mono text-[12px] text-white/50 mt-1">
                  100% Transparan di TikTok LIVE Studio / OBS — taruh capture MLBB di belakang layer ini
                </div>
              </div>
            ) : null
          ) : (
            /* Automatically renders ANY active 16:9 Broadcast Scene (Draft, Opening, Bracket, MVP, etc.) */
            <div className="w-full h-full bg-black overflow-hidden">
              <OverlayCanvas
                state={state}
                heroMap={heroMap}
                clockOffset={clockOffset}
                previewBackdrop={previewBackdrop}
                enableSfx={false}
              />
            </div>
          )}
        </div>

        {/* ==================== 3. BOTTOM ZONE (CAMERAS + LIVE POPUPS + TICKER) ==================== */}
        <div
          className="relative z-20 flex-1 min-h-0 flex flex-col justify-between p-6 gap-4"
          style={{
            background: `linear-gradient(180deg, ${bgMid} 0%, ${bg} 100%)`
          }}
        >
          {/* Live Cameras Grid */}
          <div
            className={`grid gap-4 flex-1 min-h-0 ${
              camSlots.length > 1 ? 'grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {camSlots.map((slotId, idx) => {
              const cfg = getCameraSlotConfig(broadcast, slotId);
              const label =
                slotId === 'blue'
                  ? teams.blue.name
                  : slotId === 'red'
                    ? teams.red.name
                    : slotId === 'caster1'
                      ? broadcast.caster1 || 'CASTER 1'
                      : slotId === 'caster2'
                        ? broadcast.caster2 || 'CASTER 2'
                        : slotId === 'audience'
                          ? 'LIVE VENUE'
                          : 'LIVE CASTER DESK';
              const barColor = idx === 0 ? primary : accent;
              return (
                <div
                  key={slotId}
                  className="relative bg-[#050907] border border-white/15 overflow-hidden flex flex-col"
                >
                  <div className="relative flex-1 min-h-0 overflow-hidden">
                    <LiveCameraFeed
                      slot={slotId}
                      mode={cfg.mode}
                      externalUrl={cfg.url}
                      audioEnabled={cfg.audioEnabled}
                      volume={cfg.volume}
                      forceMuted={previewBackdrop}
                    />
                  </div>
                  <div className="px-4 py-2 bg-black/85 border-t border-white/10 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-display text-[22px] font-black uppercase text-white truncate leading-none">
                      <Mic className="w-4 h-4 shrink-0" style={{ color: barColor }} />
                      {label}
                    </span>
                    <span
                      className="px-2 py-0.5 font-mono text-[10px] font-black uppercase"
                      style={{ backgroundColor: barColor, color: '#050907' }}
                    >
                      LIVE
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Vertical Popups Dock (Pinned Comment / Fan Vote / Sponsor — Never covers Gameplay!) */}
          {(comment.visible || vote.visible || (sponsor.visible && activeSponsor)) && (
            <div className="space-y-3 shrink-0">
              {comment.visible && comment.text && (
                <div className="bg-[#070c0a] border px-5 py-3.5" style={{ borderColor: `${primary}88` }}>
                  <div className="flex items-center gap-2 font-mono text-[11px] font-black uppercase tracking-wider" style={{ color: primary }}>
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{comment.author}</span>
                  </div>
                  <div className="text-[22px] font-bold text-white leading-snug line-clamp-2 mt-1">
                    {comment.text}
                  </div>
                </div>
              )}

              {vote.visible && (
                <div className="bg-[#070c0a] border p-4 space-y-2.5" style={{ borderColor: `${accent}88` }}>
                  <div className="flex items-center justify-between font-mono text-[11px] font-black uppercase" style={{ color: accent }}>
                    <span className="inline-flex items-center gap-1.5">
                      <BarChart2 className="w-4 h-4" />
                      {vote.question || 'FAN VOTE'}
                    </span>
                    <span className="text-white/70">{totalVotes} SUARA</span>
                  </div>
                  <div className="space-y-1.5">
                    {rawOpts.map((o, idx) => {
                      const v = Math.max(0, Number(o.votes) || 0);
                      const pct = totalVotes > 0 ? Math.round((v / totalVotes) * 100) : Math.round(100 / rawOpts.length);
                      const lbl =
                        String(o.label || '').trim() ||
                        (idx === 0 ? teams.blue.name : idx === 1 ? teams.red.name : `OPSI ${idx + 1}`);
                      return (
                        <div key={o.id || idx} className="space-y-1">
                          <div className="flex justify-between font-mono text-[12px] font-bold text-white">
                            <span>
                              {o.key} · {lbl}
                            </span>
                            <span style={{ color: o.color || primary }}>{pct}%</span>
                          </div>
                          <div className="h-2 bg-black border border-white/10 overflow-hidden">
                            <div
                              className="h-full transition-[width] duration-500"
                              style={{ width: `${Math.max(2, pct)}%`, backgroundColor: o.color || primary }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {sponsor.visible && activeSponsor && (
                <div className="bg-[#070c0a] border px-5 py-3.5 flex items-center gap-4" style={{ borderColor: `${accent}88` }}>
                  {activeSponsor.imageUrl && (
                    <img
                      src={activeSponsor.imageUrl}
                      alt=""
                      className="w-16 h-16 object-contain bg-black/50 border border-white/12 p-1 shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-[10px] font-black uppercase tracking-widest inline-flex items-center gap-1" style={{ color: accent }}>
                      <Megaphone className="w-3 h-3" />
                      {activeSponsor.badge || 'SPONSOR'}
                    </div>
                    <div className="font-display text-[26px] font-black uppercase text-white leading-tight truncate">
                      {activeSponsor.title}
                    </div>
                    {activeSponsor.subtitle && (
                      <div className="text-[14px] text-white/75 truncate">{activeSponsor.subtitle}</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Bottom Ticker Strip */}
          <div
            className="shrink-0 px-4 py-2 bg-black/80 border flex items-center justify-between font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-white/75"
            style={{ borderColor: `${accent}55` }}
          >
            <span style={{ color: primary }}>KG2 ESPORTS</span>
            <span>ESPORT.SMKKG2.SCH.ID</span>
            <span style={{ color: accent }}>OFFICIAL LIVE</span>
          </div>
        </div>
      </div>
    </div>
  );
}
