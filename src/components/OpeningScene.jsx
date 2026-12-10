import React from 'react';
import { resolveThemePalette, resolveBrandLogos } from '../constants/templates.js';

export const OPENING_STYLES = [
  {
    id: 'tactical-reticle',
    label: 'Opening Split',
    desc: 'Logo kiri + kotak retikel [⌜ ⌝] kanan (Nolan & Novaria)'
  },
  {
    id: 'countdown',
    label: 'Countdown Lobby',
    desc: 'Hitung mundur besar bisa disetting & di-Play/Pause (Xavier & Zhuxin)'
  },
  {
    id: 'live-now',
    label: 'Heroic LIVE NOW!',
    desc: 'Layout asimetris editorial kiri + panggung Suyou penuh kanan'
  }
];

const STAGE_EMBERS = [
  { left: '7%', bottom: '6%', size: 9, delay: '0s', dur: '4.8s', useAccent: false },
  { left: '15%', bottom: '16%', size: 7, delay: '0.9s', dur: '5.8s', useAccent: true },
  { left: '24%', bottom: '4%', size: 11, delay: '2.0s', dur: '4.6s', useAccent: false },
  { left: '33%', bottom: '12%', size: 8, delay: '0.5s', dur: '5.4s', useAccent: true },
  { left: '45%', bottom: '5%', size: 10, delay: '2.7s', dur: '5.0s', useAccent: false },
  { left: '57%', bottom: '10%', size: 7, delay: '1.5s', dur: '6.0s', useAccent: true },
  { left: '67%', bottom: '4%', size: 11, delay: '0.3s', dur: '4.9s', useAccent: false },
  { left: '76%', bottom: '15%', size: 8, delay: '2.4s', dur: '5.6s', useAccent: true },
  { left: '84%', bottom: '8%', size: 9, delay: '1.1s', dur: '4.7s', useAccent: false },
  { left: '92%', bottom: '14%', size: 7, delay: '3.2s', dur: '5.9s', useAccent: true }
];

/**
 * Extract YouTube Video ID from standard watch, short, embed, or youtu.be URLs
 */
function extractYouTubeId(url) {
  const s = String(url || '').trim();
  if (!s) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/
  ];
  for (const rx of patterns) {
    const m = s.match(rx);
    if (m) return m[1];
  }
  return null;
}

export default function OpeningScene({ state, now, previewBackdrop = false }) {
  const { teams, match, theme, broadcast } = state;
  const {
    bg: bgHex,
    bgMid: bgMidHex,
    primary: primaryHex,
    accent: accentHex,
    blue: blueHex,
    red: redHex
  } = resolveThemePalette(theme);

  const isAnimated = theme?.animateOverlay !== false;
  const styleMode = broadcast?.openingStyle || 'tactical-reticle'; // 'tactical-reticle' | 'countdown' | 'live-now'
  const { tournamentLogo: mainLogoUrl, esportsLogo: organizerLogoUrl } = resolveBrandLogos(match);

  // Full Countdown State: supports Custom Duration (sec), Play, Pause, and Reset
  const totalSec = Math.max(
    1,
    Number(broadcast?.openingCountdownDurationSec) ||
      (Number(broadcast?.openingCountdownMinutes) || 5) * 60
  );
  const pausedSec =
    broadcast?.openingCountdownPausedSec !== undefined &&
    broadcast?.openingCountdownPausedSec !== null
      ? Math.max(0, Number(broadcast.openingCountdownPausedSec))
      : null;

  let remainingSec = totalSec;
  let timerState = 'standby'; // 'running' | 'paused' | 'finished' | 'standby'

  if (broadcast?.openingCountdownEndsAt) {
    remainingSec = Math.max(0, Math.ceil((broadcast.openingCountdownEndsAt - now) / 1000));
    timerState = remainingSec > 0 ? 'running' : 'finished';
  } else if (pausedSec !== null) {
    remainingSec = pausedSec;
    timerState = pausedSec > 0 ? 'paused' : 'finished';
  }

  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  const clockStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const countdownPct = Math.max(0, Math.min(100, (remainingSec / totalSec) * 100));

  const titleText =
    broadcast?.openingTitle || (styleMode === 'live-now' ? 'LIVE NOW!' : 'STARTING SOON');
  const subText = broadcast?.openingSubtitle || 'OPEN QUALIFIERS & GROUP STAGE';

  // Unique MLBB hero artwork per screen mode
  const leftHeroImg =
    styleMode === 'countdown'
      ? '/heroes/splash/115-xavier.jpg'
      : '/heroes/splash/122-nolan.jpg';
  const rightHeroImg =
    styleMode === 'countdown'
      ? '/heroes/splash/125-zhuxin.jpg'
      : '/heroes/splash/119-novaria.jpg';

  const renderLiveEqualizer = () => (
    <div className="flex items-end gap-[4px] h-5">
      {[0, 0.2, 0.4, 0.15, 0.35].map((delay, i) => (
        <span
          key={i}
          className={`w-[4px] h-full ${isAnimated ? 'animate-mlbb-bar' : ''}`}
          style={{
            backgroundColor: i % 2 === 0 ? primaryHex : accentHex,
            animationDelay: `${delay}s`
          }}
        />
      ))}
    </div>
  );

  /* ==================== MODE B: VCT-STYLE MOODY RIM-LIT "LIVE NOW!" ==================== */
  if (styleMode === 'live-now') {
    return (
      <div
        key="live-now"
        className="w-[1920px] h-[1080px] relative overflow-hidden select-none animate-scene-enter"
        style={{ backgroundColor: bgHex }}
      >
        {/* Solid Deep Matte Dark Stage Gradient */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 72% 85% at 24% 52%, ${bgMidHex} 0%, ${bgHex} 56%, #050a08 100%)`
          }}
        />

        {/* LEFT HALF: Dramatic Rim-Lit MLBB Hero Silhouette Blending Seamlessly into Dark Stage */}
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-[62%] overflow-hidden"
          style={{
            WebkitMaskImage:
              'linear-gradient(90deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 44%, rgba(0,0,0,0.45) 72%, rgba(0,0,0,0) 100%)',
            maskImage:
              'linear-gradient(90deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 44%, rgba(0,0,0,0.45) 72%, rgba(0,0,0,0) 100%)'
          }}
        >
          {/* Ambient Rim-Light Glow Behind Hero */}
          <div
            className={`absolute left-[18%] top-[18%] w-[680px] h-[680px] blur-3xl ${
              isAnimated ? 'animate-mlbb-glow' : 'opacity-45'
            }`}
            style={{
              background: `radial-gradient(circle, ${primaryHex}88 0%, ${bgMidHex}55 48%, transparent 74%)`
            }}
          />

          {/* Close-Up Dramatic MLBB Hero Portrait (Suyou) */}
          <img
            src="/heroes/splash/126-suyou.jpg"
            alt="MLBB Suyou"
            className={`w-full h-full object-cover object-top scale-[1.08] ${
              isAnimated ? 'animate-mlbb-hero-float' : ''
            }`}
            style={{
              objectPosition: '50% 14%',
              filter: `contrast(1.24) brightness(0.76) saturate(1.1) drop-shadow(0 0 42px ${primaryHex}77)`
            }}
          />

          {/* Moody Theme Duotone Rim Wash (Matching VCT Dark Cyan/Emerald Silhouette Mood!) */}
          <div
            className="absolute inset-0 mix-blend-color opacity-65"
            style={{
              background: `linear-gradient(135deg, ${primaryHex} 0%, ${bgMidHex} 55%, ${bgHex} 100%)`
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(180deg, ${bgHex}66 0%, transparent 25%, transparent 68%, ${bgHex}ee 100%)`
            }}
          />

          {/* Subtle Diagonal Halftone / Geometric Texture at Lower Rim */}
          <div
            className="absolute inset-x-0 bottom-0 h-[340px] opacity-[0.14]"
            style={{
              backgroundImage: `radial-gradient(${primaryHex} 2px, transparent 2px)`,
              backgroundSize: '18px 18px',
              WebkitMaskImage:
                'linear-gradient(0deg, rgba(0,0,0,0.85) 0%, transparent 100%)',
              maskImage: 'linear-gradient(0deg, rgba(0,0,0,0.85) 0%, transparent 100%)'
            }}
          />
        </div>

        {/* Subtle Floating Theme Embers */}
        {isAnimated && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden z-[5]">
            {STAGE_EMBERS.slice(0, 7).map((e, idx) => (
              <span
                key={idx}
                className="absolute animate-mlbb-ember"
                style={{
                  left: e.left,
                  bottom: e.bottom,
                  width: e.size,
                  height: e.size,
                  backgroundColor: e.useAccent ? accentHex : primaryHex,
                  boxShadow: `0 0 18px ${e.useAccent ? accentHex : primaryHex}`,
                  animationDelay: e.delay,
                  animationDuration: e.dur
                }}
              />
            ))}
          </div>
        )}

        {/* RIGHT HALF: ULTRA-CLEAN ICONIC VCT "LIVE NOW!" STACK */}
        <div className="relative z-10 w-full h-full flex items-center justify-end pr-[124px]">
          <div className="w-[920px] flex flex-col items-center text-center">
            {/* 1. Official KIL S1 Tournament Crest */}
            <img
              src={mainLogoUrl}
              alt="Tournament Logo"
              className={`animate-opening-1 h-[156px] max-w-[440px] w-auto object-contain drop-shadow-[0_14px_34px_rgba(0,0,0,0.85)] ${
                isAnimated ? 'animate-logo-float' : ''
              }`}
            />

            {/* 2. Eyebrow + Flanked Bold Tournament Title (Like — CHALLENGERS —) */}
            <div
              className="animate-opening-2 mt-7 font-mono text-[18px] font-extrabold uppercase tracking-[0.38em]"
              style={{ color: primaryHex }}
            >
              MOBILE LEGENDS
            </div>

            <div className="animate-opening-2 mt-2 flex items-center justify-center gap-4">
              <span className="w-12 h-[4px]" style={{ backgroundColor: accentHex }} />
              <div className="font-display text-[68px] font-black uppercase tracking-[0.06em] text-white leading-[0.88]">
                {match?.tournamentName?.split(' ').slice(0, 2).join(' ') || 'KG2 CLASH'}
              </div>
              <span className="w-12 h-[4px]" style={{ backgroundColor: accentHex }} />
            </div>

            {/* 3. COLOSSAL ULTRA-BOLD "LIVE NOW!" */}
            <h1
              className={`animate-opening-3 font-display text-[228px] font-black uppercase tracking-[0.02em] leading-[0.84] mt-5 text-[#f4f2ea] ${
                isAnimated ? 'animate-mlbb-vs-pulse' : ''
              }`}
              style={{
                textShadow: `0 14px 48px rgba(0,0,0,0.9), 0 0 36px ${primaryHex}33`
              }}
            >
              LIVE NOW!
            </h1>

            {/* 4. Minimalist Matchup & On-Air Indicator Underneath */}
            <div
              className="animate-opening-4 mt-8 inline-flex items-center gap-5 px-7 py-3 bg-black/55 border"
              style={{ borderColor: `${accentHex}45` }}
            >
              <div className="inline-flex items-center gap-2 font-mono text-[12px] font-black uppercase tracking-[0.22em]">
                {renderLiveEqualizer()}
                <span style={{ color: primaryHex }}>ON AIR</span>
              </div>
              <span className="w-[1px] h-5 bg-white/20" />
              <div className="flex items-center gap-3 font-display text-[28px] font-black uppercase tracking-[0.04em] leading-none text-white">
                <span style={{ color: blueHex }}>{teams.blue.name}</span>
                <span className="font-mono text-[13px]" style={{ color: accentHex }}>
                  VS
                </span>
                <span style={{ color: redHex }}>{teams.red.name}</span>
              </div>
              <span className="w-[1px] h-5 bg-white/20" />
              <span className="font-mono text-[12px] font-bold uppercase tracking-[0.2em] text-white/70">
                {match?.matchLabel || 'GROUP STAGE'} · BO{match?.bestOf || 3}
              </span>
            </div>
          </div>
        </div>

        {/* Quiet Bottom-Right KG2 Esports Identity */}
        <div className="absolute bottom-[40px] right-[58px] z-20 flex items-center gap-3 opacity-75">
          <img
            src={organizerLogoUrl}
            alt="KG2 Esports"
            className="h-[30px] w-auto object-contain"
          />
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-white/70">
            ESPORT SMK KARYA GUNA 2 BEKASI
          </span>
        </div>
      </div>
    );
  }

  /* ==================== MODE C: M7-STYLE COUNTDOWN + YOUTUBE / MP4 AUTO-LOOP VIDEO ==================== */
  if (styleMode === 'countdown') {
    const rawVideoUrl = String(broadcast?.countdownVideoUrl || '').trim();
    const ytId = extractYouTubeId(rawVideoUrl);
    const isDirectVideo = !ytId && Boolean(rawVideoUrl);
    const videoMuted = previewBackdrop || broadcast?.countdownVideoMuted !== false;
    const originParam =
      typeof window !== 'undefined' && window.location?.origin
        ? `&origin=${encodeURIComponent(window.location.origin)}`
        : '';
    const ytEmbedSrc = ytId
      ? `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&loop=1&playlist=${ytId}&mute=${
          videoMuted ? 1 : 0
        }&controls=0&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&enablejsapi=1${originParam}`
      : '';

    const stageHeading =
      (match?.matchLabel || broadcast?.openingTitle || 'GRAND FINALS')
        .split(/[•·]/)[0]
        .trim() || 'GRAND FINALS';
    const taglineTop = broadcast?.countdownTagline || 'ESPORT SMK KARYA GUNA 2 BEKASI';
    const locationTop = broadcast?.countdownLocation || 'BEKASI - INDONESIA';
    const casterList = String(broadcast?.ingame?.casters || '')
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);

    const tickerItems = [
      taglineTop,
      match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE SEASON 1',
      `${teams.blue.name} VS ${teams.red.name} · BO${match?.bestOf || 3}`,
      'OFFICIAL LIVE BROADCAST · KG2 ESPORTS'
    ];

    return (
      <div
        key="countdown-m7"
        className="w-[1920px] h-[1080px] relative overflow-hidden select-none flex flex-col justify-between animate-scene-enter"
        style={{ backgroundColor: bgHex }}
      >
        {/* Deep Dark Geometric Faceted Backdrop */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 85% 70% at 24% 48%, ${bgMidHex} 0%, ${bgHex} 58%, #040806 100%)`
          }}
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage: `linear-gradient(125deg, ${accentHex}55 1px, transparent 1px), linear-gradient(-55deg, ${primaryHex}55 1px, transparent 1px)`,
            backgroundSize: '120px 120px'
          }}
        />

        {/* ICONIC DIAGONAL LIGHTNING BOLT DIVIDER (Top-Right of Clock like M7 Reference!) */}
        <svg
          viewBox="0 0 220 380"
          className="pointer-events-none absolute top-0 left-[1330px] w-[200px] h-[360px] z-20"
          fill="none"
          style={{ filter: `drop-shadow(0 0 26px ${accentHex}aa)` }}
        >
          <polyline
            points="175,0 62,188 148,188 26,380"
            stroke={accentHex}
            strokeWidth="22"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
          <polyline
            points="175,0 62,188 148,188 26,380"
            stroke="#ffffff"
            strokeWidth="5"
            strokeOpacity="0.65"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
        </svg>

        {/* ================= 1. TOP M7 BROADCAST HEADER (TITLE | MASSIVE CLOCK | LOGO) ================= */}
        <div className="relative z-20 px-[64px] pt-[34px] flex items-start justify-between gap-6">
          {/* Top-Left: Tagline + Giant Metallic Stage Title */}
          <div className="w-[650px] shrink-0 animate-hud-drop">
            <div className="flex items-center gap-2 font-mono text-[13px] font-extrabold uppercase tracking-[0.26em] text-white/75">
              <span style={{ color: primaryHex }}>◀</span>
              <span>{taglineTop}</span>
            </div>
            <h1
              className="font-display text-[112px] font-black uppercase tracking-[0.02em] leading-[0.88] mt-2 truncate"
              style={{
                backgroundImage: `linear-gradient(180deg, #fff8e1 0%, ${accentHex} 55%, #9c7c3e 100%)`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: `drop-shadow(0 8px 24px ${bgHex})`
              }}
            >
              {stageHeading}
            </h1>
          </div>

          {/* Top-Center: AKAN DIMULAI : + MASSIVE COUNTDOWN CLOCK */}
          <div className="flex-1 flex flex-col items-center text-center pt-1 animate-opening-1">
            <div className="font-mono text-[20px] font-black uppercase tracking-[0.28em] text-white/90">
              {timerState === 'paused' ? 'COUNTDOWN DIJEDA :' : 'AKAN DIMULAI :'}
            </div>
            <div
              className="font-display text-[188px] font-black leading-[0.82] tracking-[0.04em] text-white tabular-nums mt-2"
              style={{ textShadow: `0 10px 40px ${primaryHex}55` }}
            >
              {clockStr}
            </div>
          </div>

          {/* Top-Right: Location + KIL S1 Official Logo */}
          <div className="w-[380px] shrink-0 flex flex-col items-end animate-hud-drop">
            <div className="flex items-center gap-2 font-mono text-[13px] font-extrabold uppercase tracking-[0.24em] text-white/75">
              <span>{locationTop}</span>
              <span style={{ color: accentHex }}>◀</span>
            </div>
            <img
              src={mainLogoUrl}
              alt="KIL S1"
              className={`h-[104px] max-w-[300px] w-auto object-contain mt-6 drop-shadow-[0_12px_28px_rgba(0,0,0,0.85)] ${
                isAnimated ? 'animate-logo-float' : ''
              }`}
            />
          </div>
        </div>

        {/* ================= 2. MAIN SPLIT STAGE: LEFT HERO/TALENT | RIGHT 16:9 VIDEO SCREEN ================= */}
        <div className="relative z-10 flex-1 px-[56px] pt-4 pb-5 flex items-end justify-between gap-8 min-h-0">
          {/* LEFT COLUMN (35%): Dramatic MLBB Heroes + Bottom Nameplate Bar */}
          <div className="relative w-[640px] h-full flex flex-col justify-end shrink-0">
            {/* Hero Visual Composite (Xavier & Zhuxin — seamlessly masked with zero box edges) */}
            <div className="relative flex-1 w-full overflow-hidden">
              <img
                src="/heroes/splash/115-xavier.jpg"
                alt="Xavier"
                className={`absolute bottom-0 left-0 w-[62%] h-[92%] object-cover object-top ${
                  isAnimated ? 'animate-mlbb-hero-float' : ''
                }`}
                style={{
                  WebkitMaskImage:
                    'linear-gradient(180deg, transparent 0%, rgba(0,0,0,1) 14%, rgba(0,0,0,1) 66%, transparent 100%)',
                  maskImage:
                    'linear-gradient(180deg, transparent 0%, rgba(0,0,0,1) 14%, rgba(0,0,0,1) 66%, transparent 100%)'
                }}
              />
              <img
                src="/heroes/splash/125-zhuxin.jpg"
                alt="Zhuxin"
                className={`absolute bottom-0 right-0 w-[68%] h-[96%] object-cover object-top ${
                  isAnimated ? 'animate-mlbb-hero-float' : ''
                }`}
                style={{
                  animationDelay: '1.1s',
                  WebkitMaskImage:
                    'linear-gradient(90deg, transparent 0%, rgba(0,0,0,1) 24%, rgba(0,0,0,1) 92%, transparent 100%)',
                  maskImage:
                    'linear-gradient(90deg, transparent 0%, rgba(0,0,0,1) 24%, rgba(0,0,0,1) 92%, transparent 100%)'
                }}
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[140px]"
                style={{
                  background: `linear-gradient(180deg, transparent 0%, ${bgHex} 100%)`
                }}
              />
            </div>

            {/* Bottom Nameplate Ribbon (Shows Casters if filled, otherwise Blue VS Red Matchup!) */}
            <div
              className="relative z-20 w-full px-5 py-3 bg-[#07110e] border-t-[3px] flex items-center justify-around gap-3 shadow-2xl"
              style={{ borderColor: primaryHex }}
            >
              {casterList.length > 0 ? (
                casterList.slice(0, 3).map((name, i) => (
                  <React.Fragment key={name}>
                    {i > 0 && <span className="w-[1px] h-5 bg-white/20" />}
                    <span className="font-display text-[26px] font-black uppercase tracking-[0.06em] text-white truncate">
                      {name}
                    </span>
                  </React.Fragment>
                ))
              ) : (
                <>
                  <span
                    className="font-display text-[26px] font-black uppercase tracking-[0.05em] truncate"
                    style={{ color: blueHex }}
                  >
                    {teams.blue.name}
                  </span>
                  <span
                    className="px-2.5 py-0.5 font-mono text-[11px] font-black uppercase"
                    style={{ backgroundColor: accentHex, color: bgHex }}
                  >
                    VS · BO{match?.bestOf || 3}
                  </span>
                  <span
                    className="font-display text-[26px] font-black uppercase tracking-[0.05em] truncate"
                    style={{ color: redHex }}
                  >
                    {teams.red.name}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN (63%): LARGE 16:9 VIDEO / YOUTUBE AUTO-LOOP SCREEN */}
          <div className="relative flex-1 h-full flex items-end justify-end">
            <div
              className="relative w-full aspect-video max-h-[650px] bg-black overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.9)]"
              style={{ border: `4px solid ${accentHex}` }}
            >
              {/* Corner Tactical Trim */}
              <span
                className="pointer-events-none absolute top-0 left-0 z-30 w-8 h-8 border-t-[5px] border-l-[5px]"
                style={{ borderColor: primaryHex }}
              />
              <span
                className="pointer-events-none absolute bottom-0 right-0 z-30 w-8 h-8 border-b-[5px] border-r-[5px]"
                style={{ borderColor: primaryHex }}
              />

              {ytId ? (
                <iframe
                  key={`${ytId}-${videoMuted ? 'm' : 'u'}`}
                  src={ytEmbedSrc}
                  title="Countdown Video YouTube"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              ) : isDirectVideo ? (
                <video
                  key={rawVideoUrl}
                  src={rawVideoUrl}
                  autoPlay
                  loop
                  playsInline
                  muted={videoMuted}
                  className="w-full h-full object-cover"
                />
              ) : (
                /* Built-In Promo Fallback when no YouTube / MP4 video is configured yet */
                <div
                  className="w-full h-full relative flex flex-col items-center justify-center p-12 text-center overflow-hidden"
                  style={{
                    background: `linear-gradient(135deg, ${bgMidHex} 0%, ${bgHex} 60%, #050a08 100%)`
                  }}
                >
                  <img
                    src="/heroes/splash/122-nolan.jpg"
                    alt="Promo"
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover object-top opacity-25"
                  />
                  <div className="relative z-10 flex flex-col items-center">
                    <img
                      src={organizerLogoUrl}
                      alt="KG2 Esports"
                      className="h-[130px] w-auto object-contain mb-5 drop-shadow-[0_10px_30px_rgba(0,0,0,0.9)]"
                    />
                    <div
                      className="font-mono text-[15px] font-black uppercase tracking-[0.3em]"
                      style={{ color: primaryHex }}
                    >
                      {taglineTop}
                    </div>
                    <h2 className="font-display text-[72px] font-black uppercase tracking-[0.04em] text-white leading-[0.9] mt-2">
                      {match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE'}
                    </h2>
                    <div
                      className="mt-6 px-6 py-2 font-mono text-[14px] font-extrabold uppercase tracking-[0.24em]"
                      style={{ backgroundColor: accentHex, color: bgHex }}
                    >
                      NEXT MATCH: {teams.blue.name} VS {teams.red.name}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ================= 3. BOTTOM M7 RUNNING TICKER BAR ================= */}
        <div
          className="relative z-30 h-[44px] w-full bg-[#040806] border-t-2 flex items-center overflow-hidden px-6"
          style={{ borderColor: `${accentHex}88` }}
        >
          <div
            className={`flex items-center gap-8 whitespace-nowrap font-mono text-[13px] font-extrabold uppercase tracking-[0.24em] text-white/85 ${
              isAnimated ? 'animate-broadcast-ticker' : ''
            }`}
          >
            {[...tickerItems, ...tickerItems, ...tickerItems, ...tickerItems].map((txt, idx) => (
              <React.Fragment key={idx}>
                <span style={{ color: idx % 2 === 0 ? accentHex : primaryHex }}>▶</span>
                <span>{txt}</span>
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    );
  }

  /* ==================== MODE A: OPENING SPLIT — FULL-BLEED DIAGONAL DUAL-HERO ARENA ==================== */
  const tournamentName = match?.tournamentName || 'KG2 CLASH INTERNAL LEAGUE';
  const matchLabel = match?.matchLabel || 'GROUP STAGE';
  const bestOf = Number(match?.bestOf) || 3;
  const openingTicker = [
    tournamentName,
    `${teams.blue.name || 'BLUE TEAM'} VS ${teams.red.name || 'RED TEAM'} · BO${bestOf}`,
    matchLabel,
    'ESPORT SMK KARYA GUNA 2 BEKASI',
    'OFFICIAL LIVE BROADCAST'
  ];

  return (
    <div
      key="opening-diagonal-split"
      className="w-[1920px] h-[1080px] relative overflow-hidden select-none flex flex-col justify-between animate-scene-enter"
      style={{ backgroundColor: bgHex }}
    >
      {/* ==================== FULL-BLEED DIAGONAL DUAL-HERO BACKDROP ==================== */}
      <div className="pointer-events-none absolute inset-0 z-0">
        {/* LEFT DIAGONAL HALF: BLUE SIDE HERO (NOLAN) */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: 'polygon(0 0, 56.5% 0, 43.5% 100%, 0 100%)' }}
        >
          <img
            src={leftHeroImg}
            alt="Blue Arena Hero"
            className={`w-full h-full object-cover object-center ${
              isAnimated ? 'animate-ken-burns' : ''
            }`}
            style={{
              objectPosition: '28% 20%',
              filter: 'contrast(1.12) brightness(0.62) saturate(1.08)'
            }}
          />
          <div
            className="absolute inset-0 mix-blend-color opacity-45"
            style={{
              background: `linear-gradient(135deg, ${blueHex} 0%, ${primaryHex} 50%, ${bgHex} 100%)`
            }}
          />
        </div>

        {/* RIGHT DIAGONAL HALF: RED SIDE HERO (NOVARIA) */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: 'polygon(56.5% 0, 100% 0, 100% 100%, 43.5% 100%)' }}
        >
          <img
            src={rightHeroImg}
            alt="Red Arena Hero"
            className={`w-full h-full object-cover object-center ${
              isAnimated ? 'animate-ken-burns' : ''
            }`}
            style={{
              objectPosition: '72% 20%',
              animationDelay: '3.5s',
              filter: 'contrast(1.12) brightness(0.62) saturate(1.08)'
            }}
          />
          <div
            className="absolute inset-0 mix-blend-color opacity-45"
            style={{
              background: `linear-gradient(225deg, ${redHex} 0%, ${accentHex} 50%, ${bgHex} 100%)`
            }}
          />
        </div>

        {/* CRISP DIAGONAL LASER SLASH DIVIDER */}
        <svg
          viewBox="0 0 1920 1080"
          className="absolute inset-0 w-full h-full"
          fill="none"
          preserveAspectRatio="none"
        >
          <line
            x1="1085"
            y1="0"
            x2="835"
            y2="1080"
            stroke={accentHex}
            strokeWidth="5"
            strokeOpacity="0.88"
          />
          <line
            x1="1102"
            y1="0"
            x2="852"
            y2="1080"
            stroke={primaryHex}
            strokeWidth="1.5"
            strokeOpacity="0.55"
          />
        </svg>

        {/* CINEMATIC STAGE VIGNETTE (DARKENS CENTER FOR ULTRA-HIGH READABILITY) */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 58% 62% at 50% 48%, rgba(4,9,7,0.82) 0%, rgba(4,9,7,0.48) 58%, rgba(4,9,7,0.88) 100%), linear-gradient(180deg, rgba(4,9,7,0.78) 0%, transparent 22%, transparent 72%, rgba(4,9,7,0.96) 100%)'
          }}
        />

        {/* SUBTLE DRIFTING GRID & SCAN BEAM */}
        <div
          className={`absolute inset-0 opacity-[0.06] ${isAnimated ? 'animate-mlbb-grid' : ''}`}
          style={{
            backgroundImage: `linear-gradient(${primaryHex}55 1px, transparent 1px), linear-gradient(90deg, ${accentHex}55 1px, transparent 1px)`,
            backgroundSize: '72px 72px'
          }}
        />
        {isAnimated && (
          <div
            className="absolute inset-x-0 h-[120px] opacity-20 animate-mlbb-scan"
            style={{
              background: `linear-gradient(180deg, transparent, ${accentHex}66, transparent)`
            }}
          />
        )}

        {/* RISING EMBERS */}
        {isAnimated &&
          STAGE_EMBERS.map((e, idx) => (
            <span
              key={idx}
              className="absolute animate-mlbb-ember"
              style={{
                left: e.left,
                bottom: e.bottom,
                width: `${e.size}px`,
                height: `${e.size}px`,
                backgroundColor: e.useAccent ? accentHex : primaryHex,
                boxShadow: `0 0 14px ${e.useAccent ? accentHex : primaryHex}`,
                animationDelay: e.delay,
                animationDuration: e.dur
              }}
            />
          ))}
      </div>

      {/* ==================== TOP BROADCAST COMMAND BAR ==================== */}
      <div className="relative z-20 px-[64px] pt-[36px] flex items-center justify-between gap-6">
        {/* Left: Tournament Crest */}
        <div className="flex items-center gap-4 bg-black/78 border border-white/15 px-5 py-2.5">
          <img
            src={mainLogoUrl}
            alt="Tournament Logo"
            className="h-[52px] max-w-[200px] w-auto object-contain"
          />
          <span className="w-[1px] h-8 bg-white/18" />
          <div>
            <div
              className="font-mono text-[10px] font-black uppercase tracking-[0.26em]"
              style={{ color: primaryHex }}
            >
              OPENING BROADCAST
            </div>
            <div className="font-mono text-[13px] font-bold uppercase tracking-[0.16em] text-white/90">
              {tournamentName}
            </div>
          </div>
        </div>

        {/* Center: Match Stage Pill */}
        <div
          className="px-7 py-2.5 bg-black/82 border-y-2 flex items-center gap-3.5"
          style={{ borderColor: accentHex }}
        >
          <span className="w-2.5 h-2.5" style={{ backgroundColor: primaryHex }} />
          <span className="font-mono text-[14px] font-black uppercase tracking-[0.24em] text-white">
            {matchLabel} · BEST OF {bestOf}
          </span>
          <span className="w-2.5 h-2.5" style={{ backgroundColor: accentHex }} />
        </div>

        {/* Right: On-Air + KG2 Esports */}
        <div className="flex items-center gap-4 bg-black/78 border border-white/15 px-5 py-2.5">
          <div className="flex items-center gap-2.5">
            {renderLiveEqualizer()}
            <span
              className="font-mono text-[12px] font-black uppercase tracking-[0.22em]"
              style={{ color: primaryHex }}
            >
              ON AIR
            </span>
          </div>
          <span className="w-[1px] h-7 bg-white/18" />
          <img
            src={organizerLogoUrl}
            alt="KG2 Esports"
            className="h-[38px] w-auto object-contain"
          />
        </div>
      </div>

      {/* ==================== CENTER FLOATING RETICLE MONOLITH [ ⌜ ⌝ ] ==================== */}
      <div className="relative z-20 flex-1 flex flex-col items-center justify-center px-[80px]">
        <div
          className="relative w-[1120px] px-[76px] py-[44px] bg-black/72 border border-white/12 text-center overflow-hidden shadow-[0_30px_90px_rgba(0,0,0,0.88)]"
          style={{ backdropFilter: 'blur(6px)' }}
        >
          {/* 4 Iconic Oversized Tactical Reticle Corners [ ⌜ ⌝ ] */}
          <span className="absolute top-0 left-0 w-10 h-10 border-t-[4px] border-l-[4px]" style={{ borderColor: primaryHex }} />
          <span className="absolute top-0 right-0 w-10 h-10 border-t-[4px] border-r-[4px]" style={{ borderColor: accentHex }} />
          <span className="absolute bottom-0 left-0 w-10 h-10 border-b-[4px] border-l-[4px]" style={{ borderColor: accentHex }} />
          <span className="absolute bottom-0 right-0 w-10 h-10 border-b-[4px] border-r-[4px]" style={{ borderColor: primaryHex }} />

          {isAnimated && (
            <div
              className="pointer-events-none absolute inset-y-0 w-[180px] animate-card-sheen"
              style={{
                background: `linear-gradient(90deg, transparent, ${accentHex}38, transparent)`
              }}
            />
          )}

          {/* Subtitle Eyebrow */}
          <div className="relative z-10 inline-flex items-center gap-4">
            <span className="w-12 h-[2px]" style={{ backgroundColor: primaryHex }} />
            <span
              className="font-mono text-[15px] font-black uppercase tracking-[0.34em]"
              style={{ color: primaryHex }}
            >
              {subText}
            </span>
            <span className="w-12 h-[2px]" style={{ backgroundColor: accentHex }} />
          </div>

          {/* Giant Metallic Display Title */}
          <h1
            className="relative z-10 font-display text-[142px] font-black uppercase tracking-[0.05em] leading-[0.84] mt-3"
            style={{
              backgroundImage: `linear-gradient(180deg, #fffaf0 0%, ${accentHex} 58%, #8e6f32 100%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 12px 32px rgba(0,0,0,0.92))'
            }}
          >
            {titleText}
          </h1>

          {/* Live Countdown / Status Strip */}
          <div className="relative z-10 mt-6 flex flex-col items-center">
            <div className="inline-flex items-center gap-5 px-7 py-2 bg-black/75 border border-white/15">
              <span className="font-editorial italic text-[24px]" style={{ color: primaryHex }}>
                {timerState === 'running'
                  ? 'Siaran dimulai dalam'
                  : timerState === 'paused'
                    ? 'Hitung mundur dijeda'
                    : 'Pertandingan segera dimulai'}
              </span>
              <span className="w-[1px] h-6 bg-white/20" />
              <span className="font-display text-[44px] font-black leading-none tracking-[0.06em] text-white tabular-nums">
                {timerState === 'running' || timerState === 'paused' ? clockStr : 'LIVE'}
              </span>
            </div>
            {(timerState === 'running' || timerState === 'paused') && (
              <div className="w-[460px] h-[4px] bg-white/12 mt-3 overflow-hidden">
                <div
                  className="h-full transition-all duration-500"
                  style={{
                    width: `${countdownPct}%`,
                    background: `linear-gradient(90deg, ${primaryHex}, ${accentHex})`
                  }}
                />
              </div>
            )}
          </div>
        </div>

        {/* ==================== FLOATING DUAL-TEAM CLASH DOCK ==================== */}
        <div className="mt-7 w-[1320px] grid grid-cols-11 items-stretch bg-black/82 border border-white/15 shadow-2xl">
          {/* BLUE TEAM PLATE */}
          <div
            className="col-span-5 flex items-center justify-between gap-4 px-7 py-4 border-l-[5px]"
            style={{ borderLeftColor: blueHex }}
          >
            <div className="flex items-center gap-4 min-w-0">
              {teams.blue.logo && (
                <img
                  src={teams.blue.logo}
                  alt={teams.blue.name}
                  className="w-14 h-14 object-contain shrink-0 drop-shadow-[0_4px_14px_rgba(0,0,0,0.9)]"
                />
              )}
              <div className="min-w-0">
                <div
                  className="font-mono text-[10px] font-black uppercase tracking-[0.26em]"
                  style={{ color: blueHex }}
                >
                  BLUE SIDE
                </div>
                <div className="font-display text-[40px] font-black uppercase text-white leading-none truncate mt-0.5">
                  {teams.blue.name || 'BLUE TEAM'}
                </div>
              </div>
            </div>
            <div
              className="font-display text-[54px] font-black leading-none tabular-nums px-3"
              style={{ color: blueHex }}
            >
              {teams.blue.score ?? 0}
            </div>
          </div>

          {/* CENTER VS MONOLITH */}
          <div
            className="col-span-1 flex items-center justify-center border-x border-white/12"
            style={{ backgroundColor: `${accentHex}18` }}
          >
            <span
              className="font-display text-[50px] font-black italic leading-none"
              style={{ color: accentHex }}
            >
              VS
            </span>
          </div>

          {/* RED TEAM PLATE */}
          <div
            className="col-span-5 flex items-center justify-between gap-4 px-7 py-4 border-r-[5px]"
            style={{ borderRightColor: redHex }}
          >
            <div
              className="font-display text-[54px] font-black leading-none tabular-nums px-3"
              style={{ color: redHex }}
            >
              {teams.red.score ?? 0}
            </div>
            <div className="flex items-center justify-end gap-4 min-w-0 text-right">
              <div className="min-w-0">
                <div
                  className="font-mono text-[10px] font-black uppercase tracking-[0.26em]"
                  style={{ color: redHex }}
                >
                  RED SIDE
                </div>
                <div className="font-display text-[40px] font-black uppercase text-white leading-none truncate mt-0.5">
                  {teams.red.name || 'RED TEAM'}
                </div>
              </div>
              {teams.red.logo && (
                <img
                  src={teams.red.logo}
                  alt={teams.red.name}
                  className="w-14 h-14 object-contain shrink-0 drop-shadow-[0_4px_14px_rgba(0,0,0,0.9)]"
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ==================== CONTINUOUS SCROLLING BROADCAST TICKER ==================== */}
      <div
        className="relative z-30 h-[44px] w-full bg-[#040806] border-t-2 flex items-center overflow-hidden"
        style={{ borderColor: `${accentHex}88` }}
      >
        <div
          className={`flex items-center gap-10 whitespace-nowrap font-mono text-[13px] font-extrabold uppercase tracking-[0.24em] text-white/85 ${
            isAnimated ? 'animate-broadcast-ticker' : ''
          }`}
        >
          {[...openingTicker, ...openingTicker, ...openingTicker, ...openingTicker].map(
            (txt, idx) => (
              <React.Fragment key={idx}>
                <span style={{ color: idx % 2 === 0 ? accentHex : primaryHex }}>▶</span>
                <span>{txt}</span>
              </React.Fragment>
            )
          )}
        </div>
      </div>
    </div>
  );
}
