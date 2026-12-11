import React from 'react';
import { MessageSquare, BarChart2, Megaphone, Sparkles } from 'lucide-react';
import { resolveThemePalette } from '../constants/templates.js';

function getPosStyle(pos = 'bottom-center', scalePct = 100) {
  const s = Math.max(0.7, Math.min(1.25, (Number(scalePct) || 100) / 100));
  if (pos === 'top-right') {
    return {
      className: 'top-[124px] right-[44px] origin-top-right',
      transform: `scale(${s})`
    };
  }
  if (pos === 'bottom-left') {
    return {
      className: 'bottom-[40px] left-[44px] origin-bottom-left',
      transform: `scale(${s})`
    };
  }
  if (pos === 'bottom-right') {
    return {
      className: 'bottom-[40px] right-[44px] origin-bottom-right',
      transform: `scale(${s})`
    };
  }
  return {
    className: 'bottom-[40px] left-1/2 origin-bottom',
    transform: `translateX(-50%) scale(${s})`
  };
}

/**
 * 60fps GPU-Accelerated Floating Popups Layer for OBS Overlay (1920x1080)
 * - Supports 3 Comment styles (Card Pro, Lower-Third, Compact Pill)
 * - Supports 2-to-4 Option Auto-Voting (Split Bar MPL & Multi-Bar Vertical)
 * - Supports 3 Sponsor Ad layouts (Card Logo+Teks, Full Poster Banner, Lower-Third Strip)
 * - Dynamic scale (75%-125%) + zero heavy backdrop-filter blur + 0% idle overhead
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

  // Normalize 2-4 voting options
  const rawOpts =
    Array.isArray(vote.options) && vote.options.length >= 2
      ? vote.options
      : [
          { id: 'v1', key: vote.opt1Key || '#1', label: vote.opt1Label || '', votes: Number(vote.opt1Votes) || 0, color: blue || '#38bdf8' },
          { id: 'v2', key: vote.opt2Key || '#2', label: vote.opt2Label || '', votes: Number(vote.opt2Votes) || 0, color: red || '#fb7185' }
        ];

  const resolvedOpts = rawOpts.map((o, idx) => {
    const fallbackName =
      idx === 0
        ? state?.teams?.blue?.name || 'TIM BLUE'
        : idx === 1
          ? state?.teams?.red?.name || 'TIM RED'
          : `OPSI ${idx + 1}`;
    const defaultColors = [blue || '#38bdf8', red || '#fb7185', primary || '#25c471', accent || '#d4b675'];
    return {
      ...o,
      label: String(o.label || '').trim() || fallbackName,
      votes: Math.max(0, Number(o.votes) || 0),
      color: o.color || defaultColors[idx % defaultColors.length]
    };
  });

  const totalVotes = resolvedOpts.reduce((acc, o) => acc + o.votes, 0);
  const voteWithPct = resolvedOpts.map((o) => ({
    ...o,
    pct: totalVotes > 0 ? Math.round((o.votes / totalVotes) * 100) : Math.round(100 / resolvedOpts.length)
  }));

  const cPos = getPosStyle(comment.position || 'bottom-center', comment.scale || 100);
  const vPos = getPosStyle(vote.position || 'top-right', vote.scale || 100);
  const sPos = getPosStyle(sponsor.position || 'bottom-left', sponsor.scale || 100);

  const commentStyle = comment.style || 'card';
  const voteStyle = resolvedOpts.length > 2 ? 'bars' : vote.style || 'split';
  const sponsorLayout = activeSponsor?.layout || 'card';

  return (
    <div className="pointer-events-none absolute inset-0 z-[90] overflow-hidden">
      {/* ==================== 1. PINNED YOUTUBE LIVE COMMENT POPUP ==================== */}
      {showComment && (
        <div
          key={`cmt-${comment.id || comment.shownAt}`}
          className={`absolute ${cPos.className}`}
          style={{ transform: cPos.transform, willChange: 'transform, opacity' }}
        >
          {commentStyle === 'lower-third' ? (
            /* STYLE B: CINEMATIC LOWER-THIRD STRIP */
            <div
              className="w-[920px] bg-[#070c0a] border flex items-center gap-4 px-5 py-3 shadow-[0_18px_50px_rgba(0,0,0,0.88)] animate-hud-rise"
              style={{ borderColor: `${primary}88` }}
            >
              <div className="px-3 py-1 bg-rose-600 text-white font-mono text-[10.5px] font-black uppercase tracking-[0.18em] shrink-0">
                YT LIVE
              </div>
              {comment.avatar && (
                <img src={comment.avatar} alt="" className="w-11 h-11 object-cover border border-white/20 shrink-0" />
              )}
              <div className="min-w-0 flex-1 flex items-baseline gap-3">
                <span className="font-mono text-[14px] font-black uppercase shrink-0" style={{ color: accent }}>
                  {comment.author}:
                </span>
                <span className="text-[22px] font-bold text-white truncate">{comment.text}</span>
              </div>
            </div>
          ) : commentStyle === 'compact' ? (
            /* STYLE C: COMPACT CORNER PILL (SAFE FOR IN-GAME) */
            <div
              className="w-[460px] bg-[#070c0a] border px-4 py-3 shadow-[0_16px_45px_rgba(0,0,0,0.85)] animate-hud-rise"
              style={{ borderColor: `${primary}77` }}
            >
              <div className="flex items-center gap-2 font-mono text-[10px] font-black uppercase tracking-wider mb-1">
                <span className="w-2 h-2 bg-rose-500 animate-pulse" />
                <span style={{ color: accent }} className="truncate">
                  {comment.author}
                </span>
                <span className="text-white/40 ml-auto">YT CHAT</span>
              </div>
              <div className="text-[19px] font-bold text-white leading-snug line-clamp-2">
                {comment.text}
              </div>
            </div>
          ) : (
            /* STYLE A: CARD PRO (DEFAULT) */
            <div
              className="w-[760px] bg-[#070c0a] border shadow-[0_20px_60px_rgba(0,0,0,0.88)] animate-hud-rise"
              style={{ borderColor: `${primary}88` }}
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
        </div>
      )}

      {/* ==================== 2. LIVE AUTO FAN VOTE POPUP (2–4 OPTIONS) ==================== */}
      {showVote && (
        <div
          key={`vote-${vote.shownAt}`}
          className={`absolute ${vPos.className}`}
          style={{ transform: vPos.transform, willChange: 'transform, opacity' }}
        >
          <div
            className="w-[500px] bg-[#070c0a] border shadow-[0_20px_60px_rgba(0,0,0,0.88)] animate-hud-drop"
            style={{ borderColor: `${accent}88` }}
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

              {voteStyle === 'split' && voteWithPct.length === 2 ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    {voteWithPct.map((o, idx) => (
                      <div
                        key={o.id || idx}
                        className={`p-2.5 bg-black/55 border ${idx === 1 ? 'text-right' : ''}`}
                        style={{ borderColor: `${o.color}66` }}
                      >
                        <div
                          className="flex items-center justify-between gap-1 font-mono text-[10px] font-black uppercase"
                          style={{ color: o.color }}
                        >
                          {idx === 0 ? (
                            <>
                              <span>KETIK {o.key}</span>
                              <span className="text-white/60 tabular-nums">{o.votes}</span>
                            </>
                          ) : (
                            <>
                              <span className="text-white/60 tabular-nums">{o.votes}</span>
                              <span>KETIK {o.key}</span>
                            </>
                          )}
                        </div>
                        <div className="font-display text-[22px] font-black uppercase text-white truncate leading-tight mt-0.5">
                          {o.label}
                        </div>
                        <div
                          className="font-display text-[30px] font-black leading-none tabular-nums mt-1"
                          style={{ color: o.color }}
                        >
                          {o.pct}%
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="h-[12px] w-full bg-black border border-white/15 flex overflow-hidden">
                    <div
                      className="h-full transition-[width] duration-500 ease-out"
                      style={{ width: `${voteWithPct[0].pct}%`, backgroundColor: voteWithPct[0].color }}
                    />
                    <div
                      className="h-full transition-[width] duration-500 ease-out"
                      style={{ width: `${voteWithPct[1].pct}%`, backgroundColor: voteWithPct[1].color }}
                    />
                  </div>
                </>
              ) : (
                /* MULTI-OPTION VERTICAL BARS (2–4 OPTIONS!) */
                <div className="space-y-2.5">
                  {voteWithPct.map((o, idx) => (
                    <div key={o.id || idx} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="px-1.5 py-0.5 text-[10px] font-black text-[#060a08] shrink-0"
                            style={{ backgroundColor: o.color }}
                          >
                            {o.key}
                          </span>
                          <span className="font-display text-[20px] font-black uppercase text-white truncate leading-none">
                            {o.label}
                          </span>
                        </div>
                        <span className="font-bold tabular-nums shrink-0" style={{ color: o.color }}>
                          {o.pct}% <span className="text-white/45 text-[10px]">({o.votes})</span>
                        </span>
                      </div>
                      <div className="h-[10px] w-full bg-black border border-white/12 overflow-hidden">
                        <div
                          className="h-full transition-[width] duration-500 ease-out"
                          style={{ width: `${Math.max(2, o.pct)}%`, backgroundColor: o.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="text-center font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">
                TULIS {voteWithPct.map((o) => o.key).join(' / ')} DI LIVE CHAT YOUTUBE!
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 3. SPONSOR / IKLAN POPUP (4 FLEXIBLE LAYOUTS + SEMI-TRANSPARENT FLY-THROUGH) ==================== */}
      {showSponsor && sponsorLayout === 'transition' && (
        /* LAYOUT D: SILKY SMOOTH SEMI-TRANSPARENT FLY-THROUGH RIBBON (LEWAT SAJA TANPA MENUTUP GAMEPLAY!) */
        <div
          key={`sp-trans-${activeSponsor.id}-${sponsor.shownAt}`}
          className="absolute inset-0 z-[95] flex items-center justify-center overflow-hidden animate-sponsor-fly-bg"
          style={{
            animationDuration: `${Math.max(3, Number(sponsor.durationSec) || 6)}s`,
            background: 'linear-gradient(180deg, rgba(4,9,7,0.12) 0%, rgba(4,9,7,0.42) 50%, rgba(4,9,7,0.12) 100%)'
          }}
        >
          {/* Fast Translucent Emerald & Gold Light Streaks Sweeping Across */}
          <div
            className="pointer-events-none absolute inset-y-0 left-0 w-[340px] animate-sponsor-streak"
            style={{
              animationDuration: `${Math.max(3, Number(sponsor.durationSec) || 6)}s`,
              background: `linear-gradient(90deg, transparent, ${primary}38, transparent)`
            }}
          />
          <div
            className="pointer-events-none absolute inset-y-0 left-0 w-[220px] animate-sponsor-streak"
            style={{
              animationDuration: `${Math.max(3, Number(sponsor.durationSec) || 6)}s`,
              animationDelay: '0.18s',
              background: `linear-gradient(90deg, transparent, ${accent}42, transparent)`
            }}
          />

          {/* Semi-Transparent Gliding Horizontal Broadcast Ribbon */}
          <div
            className="relative w-full py-9 px-[110px] border-y flex items-center justify-center animate-sponsor-ribbon-glide overflow-hidden"
            style={{
              animationDuration: `${Math.max(3, Number(sponsor.durationSec) || 6)}s`,
              background:
                'linear-gradient(90deg, rgba(6,12,9,0.25) 0%, rgba(7,15,11,0.82) 18%, rgba(7,15,11,0.86) 82%, rgba(6,12,9,0.25) 100%)',
              borderColor: `${accent}77`,
              boxShadow: '0 24px 70px rgba(0,0,0,0.55)'
            }}
          >
            {/* Subtle Metallic Sheen */}
            <div
              className="pointer-events-none absolute inset-y-0 w-[240px] animate-card-sheen opacity-55"
              style={{
                background: `linear-gradient(90deg, transparent, ${accent}38, transparent)`
              }}
            />

            <div className="relative z-10 max-w-[1440px] w-full flex items-center justify-center gap-10">
              {activeSponsor.imageUrl && (
                <div className="w-[180px] h-[180px] bg-black/45 border border-white/15 p-3 flex items-center justify-center shrink-0">
                  <img
                    src={activeSponsor.imageUrl}
                    alt={activeSponsor.title}
                    className="max-w-full max-h-full object-contain drop-shadow-[0_8px_24px_rgba(0,0,0,0.8)]"
                  />
                </div>
              )}

              <div className="min-w-0 flex-1 space-y-2">
                <div className="inline-flex items-center gap-2 font-mono text-[13px] font-black uppercase tracking-[0.28em]" style={{ color: primary }}>
                  <Megaphone className="w-4 h-4" />
                  <span>{activeSponsor.badge || 'OFFICIAL SPONSOR'}</span>
                </div>

                <div
                  className="font-display text-[64px] font-black uppercase tracking-[0.04em] leading-[0.95] truncate"
                  style={{
                    backgroundImage: `linear-gradient(180deg, #ffffff 0%, ${accent} 100%)`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent'
                  }}
                >
                  {activeSponsor.title}
                </div>

                {activeSponsor.subtitle && (
                  <div className="text-[24px] font-semibold text-white/85 leading-snug line-clamp-2">
                    {activeSponsor.subtitle}
                  </div>
                )}
              </div>

              {activeSponsor.cta && (
                <div
                  className="px-7 py-3.5 font-mono text-[16px] font-black uppercase tracking-[0.18em] shrink-0 shadow-xl"
                  style={{ backgroundColor: accent, color: '#060a08' }}
                >
                  {activeSponsor.cta}
                </div>
              )}
            </div>

            {/* Bottom Ultra-Thin Progress Rail */}
            <div className="absolute bottom-0 inset-x-0 h-[3px] bg-white/10 overflow-hidden">
              <div
                className="h-full animate-sponsor-countdown"
                style={{
                  backgroundColor: primary,
                  animationDuration: `${Math.max(3, Number(sponsor.durationSec) || 6)}s`
                }}
              />
            </div>
          </div>
        </div>
      )}

      {showSponsor && sponsorLayout !== 'transition' && (
        <div
          key={`sp-${activeSponsor.id}-${sponsor.shownAt}`}
          className={`absolute ${sPos.className}`}
          style={{ transform: sPos.transform, willChange: 'transform, opacity' }}
        >
          {sponsorLayout === 'banner' && activeSponsor.imageUrl ? (
            /* LAYOUT B: FULL POSTER / GRAPHIC BANNER WITH WIPE TRANSITION */
            <div
              className="relative w-[560px] bg-[#070c0a] border shadow-[0_20px_60px_rgba(0,0,0,0.88)] overflow-hidden animate-sponsor-wipe"
              style={{ borderColor: `${accent}88` }}
            >
              <div className="px-4 py-1.5 bg-[#0d1612] border-b border-white/10 flex items-center justify-between font-mono text-[10px] font-black uppercase tracking-[0.2em]">
                <span style={{ color: accent }}>{activeSponsor.badge || 'OFFICIAL SPONSOR'}</span>
                {activeSponsor.cta && <span style={{ color: primary }}>{activeSponsor.cta}</span>}
              </div>
              <img
                src={activeSponsor.imageUrl}
                alt={activeSponsor.title}
                className="w-full max-h-[260px] object-cover bg-black"
              />
              <div className="h-[3px] bg-white/10 overflow-hidden">
                <div
                  className="h-full animate-sponsor-countdown"
                  style={{
                    backgroundColor: accent,
                    animationDuration: `${Math.max(3, Number(sponsor.durationSec) || 12)}s`
                  }}
                />
              </div>
            </div>
          ) : sponsorLayout === 'strip' ? (
            /* LAYOUT C: SLIM LOWER-THIRD PROMO STRIP (IN-GAME SAFE) */
            <div
              className="relative w-[740px] bg-[#070c0a] border px-5 py-3 flex items-center justify-between gap-4 shadow-[0_18px_50px_rgba(0,0,0,0.88)] overflow-hidden animate-sponsor-wipe"
              style={{ borderColor: `${accent}88` }}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                {activeSponsor.imageUrl && (
                  <img
                    src={activeSponsor.imageUrl}
                    alt=""
                    className="w-12 h-12 object-contain bg-black/50 border border-white/12 p-1 shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <div className="font-mono text-[9.5px] font-black uppercase tracking-[0.2em]" style={{ color: accent }}>
                    {activeSponsor.badge || 'SPONSOR'}
                  </div>
                  <div className="font-display text-[26px] font-black uppercase text-white leading-none truncate">
                    {activeSponsor.title}
                  </div>
                  {activeSponsor.subtitle && (
                    <div className="text-[13px] text-white/70 truncate mt-0.5">{activeSponsor.subtitle}</div>
                  )}
                </div>
              </div>
              {activeSponsor.cta && (
                <div
                  className="px-3.5 py-2 font-mono text-[11px] font-black uppercase tracking-wider shrink-0"
                  style={{ backgroundColor: accent, color: '#060a08' }}
                >
                  {activeSponsor.cta}
                </div>
              )}
              <div className="absolute bottom-0 inset-x-0 h-[3px] bg-white/10 overflow-hidden">
                <div
                  className="h-full animate-sponsor-countdown"
                  style={{
                    backgroundColor: primary,
                    animationDuration: `${Math.max(3, Number(sponsor.durationSec) || 12)}s`
                  }}
                />
              </div>
            </div>
          ) : (
            /* LAYOUT A: PRO CARD LOGO + TEXT + CTA WITH WIPE & SHEEN */
            <div
              className="relative w-[540px] bg-[#070c0a] border shadow-[0_20px_60px_rgba(0,0,0,0.88)] overflow-hidden animate-sponsor-wipe"
              style={{ borderColor: `${accent}88` }}
            >
              <div
                className="pointer-events-none absolute inset-y-0 w-[120px] animate-card-sheen opacity-50"
                style={{ background: `linear-gradient(90deg, transparent, ${accent}33, transparent)` }}
              />
              <div className="px-4 py-2 bg-[#0d1612] border-b border-white/10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono text-[10.5px] font-black uppercase tracking-[0.22em]">
                  <Megaphone className="w-3.5 h-3.5" style={{ color: accent }} />
                  <span style={{ color: accent }}>{activeSponsor.badge || 'OFFICIAL SPONSOR'}</span>
                </div>
                <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-white/45 inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3" style={{ color: primary }} />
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
                  <div className="font-display text-[28px] font-black uppercase tracking-[0.03em] text-white leading-tight truncate">
                    {activeSponsor.title}
                  </div>
                  {activeSponsor.subtitle && (
                    <div className="text-[15px] font-medium text-white/75 leading-snug mt-1 line-clamp-2">
                      {activeSponsor.subtitle}
                    </div>
                  )}
                  {activeSponsor.cta && (
                    <div
                      className="inline-block mt-2 px-2.5 py-0.5 font-mono text-[10.5px] font-black uppercase tracking-wider"
                      style={{ backgroundColor: `${primary}24`, color: primary, border: `1px solid ${primary}66` }}
                    >
                      {activeSponsor.cta}
                    </div>
                  )}
                </div>
              </div>
              <div className="h-[3px] bg-white/10 overflow-hidden">
                <div
                  className="h-full animate-sponsor-countdown"
                  style={{
                    backgroundColor: primary,
                    animationDuration: `${Math.max(3, Number(sponsor.durationSec) || 12)}s`
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
