import React from 'react';
import { MessageSquare, BarChart2, Megaphone } from 'lucide-react';
import { resolveThemePalette } from '../constants/templates.js';

function getPosClass(pos = 'bottom-center') {
  if (pos === 'top-right') return 'top-[126px] right-[48px]';
  if (pos === 'bottom-left') return 'bottom-[44px] left-[48px]';
  if (pos === 'bottom-right') return 'bottom-[44px] right-[48px]';
  return 'bottom-[44px] left-1/2 -translate-x-1/2';
}

/**
 * 60fps GPU-Accelerated Floating Popups Layer for OBS Overlay (1920x1080)
 * - Zero heavy backdrop-filter blur (pure solid dark obsidian for silky 60fps in OBS CEF)
 * - Unmounts completely (returns null) when all popups are hidden (0% idle overhead)
 * - Renders Pinned YouTube Comment, Auto Fan Vote, and Sponsor/Ad Banner over ANY active scene!
 */
export default function LivePopupsLayer({ state }) {
  const popups = state?.broadcast?.popups;
  if (!popups) return null;

  const comment = popups.comment || {};
  const vote = popups.vote || {};
  const sponsor = popups.sponsor || {};

  const showComment = Boolean(comment.visible && comment.text);
  const showVote = Boolean(vote.visible);
  const sponsorItems = Array.isArray(sponsor.items) ? sponsor.items : [];
  const activeSponsor =
    sponsorItems.find((i) => i.id === sponsor.activeId) || sponsorItems[0] || null;
  const showSponsor = Boolean(sponsor.visible && activeSponsor);

  if (!showComment && !showVote && !showSponsor) return null;

  const { primary, accent, blue, red } = resolveThemePalette(state?.theme);
  const opt1Name =
    String(vote.opt1Label || '').trim() || state?.teams?.blue?.name || 'TIM BLUE';
  const opt2Name =
    String(vote.opt2Label || '').trim() || state?.teams?.red?.name || 'TIM RED';
  const v1 = Math.max(0, Number(vote.opt1Votes) || 0);
  const v2 = Math.max(0, Number(vote.opt2Votes) || 0);
  const totalVotes = v1 + v2;
  const pct1 = totalVotes > 0 ? Math.round((v1 / totalVotes) * 100) : 50;
  const pct2 = totalVotes > 0 ? 100 - pct1 : 50;

  return (
    <div className="pointer-events-none absolute inset-0 z-[90] overflow-hidden">
      {/* 1. PINNED YOUTUBE LIVE COMMENT POPUP */}
      {showComment && (
        <div
          key={`cmt-${comment.id || comment.shownAt}`}
          className={`absolute ${getPosClass(comment.position || 'bottom-center')} w-[760px] bg-[#070c0a] border shadow-[0_20px_60px_rgba(0,0,0,0.88)] animate-hud-rise`}
          style={{ borderColor: `${primary}88`, willChange: 'transform, opacity' }}
        >
          <div className="px-5 py-2 bg-[#0d1612] border-b border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-mono text-[11px] font-black uppercase tracking-[0.22em]">
              <span className="w-2.5 h-2.5 bg-rose-500 animate-pulse" />
              <MessageSquare className="w-3.5 h-3.5" style={{ color: primary }} />
              <span style={{ color: primary }}>YOUTUBE LIVE CHAT</span>
            </div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">
              KOMENTAR PENONTON
            </span>
          </div>

          <div className="px-6 py-4 flex items-center gap-4">
            {comment.avatar ? (
              <img
                src={comment.avatar}
                alt=""
                className="w-14 h-14 object-cover border border-white/20 shrink-0"
              />
            ) : (
              <div
                className="w-14 h-14 flex items-center justify-center font-display text-[26px] font-black uppercase shrink-0 border"
                style={{
                  backgroundColor: `${primary}22`,
                  borderColor: `${primary}66`,
                  color: primary
                }}
              >
                {(comment.author || 'V').slice(0, 1)}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div
                className="font-mono text-[13px] font-black uppercase tracking-[0.12em] truncate"
                style={{ color: accent }}
              >
                {comment.author || 'Viewer'}
              </div>
              <div className="text-[26px] font-bold text-white leading-snug line-clamp-2 mt-0.5">
                {comment.text}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. LIVE FAN VOTE POPUP (AUTO-COUNTED FROM YOUTUBE CHAT) */}
      {showVote && (
        <div
          key={`vote-${vote.shownAt}`}
          className={`absolute ${getPosClass(vote.position || 'top-right')} w-[490px] bg-[#070c0a] border shadow-[0_20px_60px_rgba(0,0,0,0.88)] animate-hud-drop`}
          style={{ borderColor: `${accent}88`, willChange: 'transform, opacity' }}
        >
          <div className="px-5 py-2.5 bg-[#0d1612] border-b border-white/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-[11px] font-black uppercase tracking-[0.22em]">
              <BarChart2 className="w-4 h-4" style={{ color: accent }} />
              <span style={{ color: accent }}>FAN VOTE · LIVE</span>
            </div>
            <span className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-white/75 tabular-nums">
              {totalVotes} SUARA
            </span>
          </div>

          <div className="p-5 space-y-3.5">
            <div className="font-display text-[24px] font-black uppercase tracking-[0.04em] text-white leading-tight text-center">
              {vote.question || 'SIAPA YANG AKAN MENANG?'}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-2.5 bg-[#0d1518] border border-sky-400/40">
                <div className="flex items-center justify-between gap-1 font-mono text-[10px] font-black uppercase text-sky-300">
                  <span>KETIK {vote.opt1Key || '#1'}</span>
                  <span className="text-white/60 tabular-nums">{v1}</span>
                </div>
                <div className="font-display text-[22px] font-black uppercase text-white truncate leading-tight mt-0.5">
                  {opt1Name}
                </div>
                <div className="font-display text-[30px] font-black leading-none text-sky-300 tabular-nums mt-1">
                  {pct1}%
                </div>
              </div>

              <div className="p-2.5 bg-[#180d10] border border-rose-400/40 text-right">
                <div className="flex items-center justify-between gap-1 font-mono text-[10px] font-black uppercase text-rose-300">
                  <span className="text-white/60 tabular-nums">{v2}</span>
                  <span>KETIK {vote.opt2Key || '#2'}</span>
                </div>
                <div className="font-display text-[22px] font-black uppercase text-white truncate leading-tight mt-0.5">
                  {opt2Name}
                </div>
                <div className="font-display text-[30px] font-black leading-none text-rose-300 tabular-nums mt-1">
                  {pct2}%
                </div>
              </div>
            </div>

            {/* Smooth Split Percentage Bar */}
            <div className="h-[12px] w-full bg-black border border-white/15 flex overflow-hidden">
              <div
                className="h-full transition-[width] duration-500 ease-out"
                style={{ width: `${pct1}%`, backgroundColor: blue || '#38bdf8' }}
              />
              <div
                className="h-full transition-[width] duration-500 ease-out"
                style={{ width: `${pct2}%`, backgroundColor: red || '#fb7185' }}
              />
            </div>

            <div className="text-center font-mono text-[10.5px] font-bold uppercase tracking-[0.18em] text-white/55">
              TULIS <span className="text-sky-300">{vote.opt1Key || '#1'}</span> ATAU{' '}
              <span className="text-rose-300">{vote.opt2Key || '#2'}</span> DI LIVE CHAT YOUTUBE!
            </div>
          </div>
        </div>
      )}

      {/* 3. SPONSOR / IKLAN POPUP BANNER */}
      {showSponsor && (
        <div
          key={`sp-${activeSponsor.id}-${sponsor.shownAt}`}
          className={`absolute ${getPosClass(sponsor.position || 'bottom-left')} w-[540px] bg-[#070c0a] border shadow-[0_20px_60px_rgba(0,0,0,0.88)] animate-hud-rise`}
          style={{ borderColor: `${accent}88`, willChange: 'transform, opacity' }}
        >
          <div className="px-4 py-2 bg-[#0d1612] border-b border-white/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-[10.5px] font-black uppercase tracking-[0.22em]">
              <Megaphone className="w-3.5 h-3.5" style={{ color: accent }} />
              <span style={{ color: accent }}>
                {activeSponsor.badge || 'OFFICIAL SPONSOR'}
              </span>
            </div>
            <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-white/45">
              KG2 ESPORTS
            </span>
          </div>

          <div className="p-4 flex items-center gap-4">
            {activeSponsor.imageUrl && (
              <div className="w-24 h-24 bg-black/60 border border-white/12 p-2 flex items-center justify-center shrink-0">
                <img
                  src={activeSponsor.imageUrl}
                  alt={activeSponsor.title}
                  className="max-w-full max-h-full object-contain"
                />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="font-display text-[30px] font-black uppercase tracking-[0.03em] text-white leading-tight truncate">
                {activeSponsor.title}
              </div>
              {activeSponsor.subtitle && (
                <div className="text-[16px] font-medium text-white/75 leading-snug mt-1 line-clamp-2">
                  {activeSponsor.subtitle}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
