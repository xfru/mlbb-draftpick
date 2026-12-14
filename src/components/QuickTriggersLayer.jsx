import React, { useEffect, useState } from 'react';
import { getActiveThemePack } from '../constants/templates.js';
import { useDraft } from '../context/DraftContext.jsx';
import { playSoundboardSfx } from '../utils/soundboardSfx.js';

const HYPE_STYLES = {
  'first-blood': { bg: '#991b1b', accent: '#f43f5e', badge: 'FIRST BLOOD' },
  'double-kill': { bg: '#1e3a8a', accent: '#38bdf8', badge: 'MULTI KILL' },
  maniac: { bg: '#581c87', accent: '#c084fc', badge: 'UNSTOPPABLE' },
  savage: { bg: '#7c2d12', accent: '#facc15', badge: 'LEGENDARY' },
  lord: { bg: '#064e3b', accent: '#25c471', badge: 'OBJECTIVE' },
  wiped: { bg: '#7f1d1d', accent: '#fb7185', badge: 'TEAMFIGHT' },
  champion: { bg: '#713f12', accent: '#facc15', badge: 'VICTORY' }
};

/**
 * Always-on-top Quick Trigger Overlay Layer + Real-Time Soundboard SFX Listener.
 * Renders Lower-Third, Breaking News Ticker, Mini QR Card, and MLBB Hype Event Banner
 * directly on top of ANY active OBS scene without switching PGM.
 */
export default function QuickTriggersLayer({ state, enableSfx = false }) {
  const { socket } = useDraft();
  const [now, setNow] = useState(Date.now());
  const broadcast = state?.broadcast || {};
  const qt = broadcast.quickTriggers || {};
  const theme = state?.theme || {};
  const pack = getActiveThemePack(theme);
  const primary = theme.secondaryColor || pack.secondaryColor || '#25c471';
  const accent = theme.accentColor || pack.accentColor || '#d4b675';
  const bg = theme.bgColor || pack.bgColor || '#08110d';

  const hype = qt.hypeBanner || {};
  const hypeDuration = Number(hype.durationMs) || 4500;
  const hypeVisible = Boolean(hype.shownAt && now - hype.shownAt < hypeDuration);

  useEffect(() => {
    if (!hype.shownAt) return undefined;
    setNow(Date.now());
    const rem = hype.shownAt + hypeDuration - Date.now();
    if (rem <= 0) return undefined;
    const t = setTimeout(() => setNow(Date.now()), rem + 60);
    return () => clearTimeout(t);
  }, [hype.shownAt, hypeDuration]);

  // Listen for real-time Soundboard SFX events from Admin Stream Deck
  useEffect(() => {
    if (!socket || !enableSfx) return undefined;
    const onPlay = (payload) => {
      if (state?.broadcast?.sfxEnabled === false) return;
      playSoundboardSfx(payload);
    };
    socket.on('sfx:play', onPlay);
    return () => socket.off('sfx:play', onPlay);
  }, [socket, enableSfx, state?.broadcast?.sfxEnabled]);

  const lt = qt.lowerThird || {};
  const ticker = qt.ticker || {};
  const qr = qt.qrCard || {};
  const hypePalette = HYPE_STYLES[hype.type] || HYPE_STYLES['first-blood'];

  return (
    <div className="pointer-events-none absolute inset-0 z-[70] overflow-hidden select-none">
      {/* 1. MLBB HYPE EVENT BANNER (Top-Center Slam Banner — Auto-Hides after 4.5s) */}
      {hypeVisible && (
        <div
          key={hype.id || hype.shownAt}
          className="absolute top-[118px] left-1/2 -translate-x-1/2 flex flex-col items-center animate-hud-drop"
        >
          <div
            className="px-6 py-1 font-mono text-[13px] font-black uppercase tracking-[0.32em] text-black shadow-lg"
            style={{ backgroundColor: hypePalette.accent }}
          >
            {hypePalette.badge}
          </div>
          <div
            className="px-14 py-3.5 border-y-2 shadow-[0_18px_50px_rgba(0,0,0,0.85)] text-center"
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${hypePalette.bg}f2 16%, ${hypePalette.bg}f2 84%, transparent 100%)`,
              borderColor: hypePalette.accent
            }}
          >
            <div className="font-display text-[68px] font-black uppercase tracking-[0.06em] leading-none text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
              {hype.label || 'FIRST BLOOD!'}
            </div>
            {hype.sub && (
              <div className="font-mono text-[15px] font-bold uppercase tracking-[0.22em] text-white/85 mt-1">
                {hype.sub}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. MINI QR VOTE / GIVEAWAY CARD (Top-Right or Bottom-Right) */}
      {qr.visible && qr.url && (
        <div
          className={`absolute right-[44px] ${
            qr.position === 'bottom-right' ? 'bottom-[96px]' : 'top-[86px]'
          } bg-[#060b09]/92 border-2 p-3.5 flex items-center gap-4 shadow-2xl animate-hud-drop`}
          style={{ borderColor: accent }}
        >
          <div className="bg-white p-1.5 shrink-0">
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&margin=6&data=${encodeURIComponent(qr.url)}`}
              alt="QR"
              className="w-[104px] h-[104px] object-contain"
            />
          </div>
          <div className="max-w-[230px] space-y-1">
            <div
              className="font-mono text-[11px] font-black uppercase tracking-[0.2em]"
              style={{ color: primary }}
            >
              SCAN NOW
            </div>
            <div className="font-display text-[26px] font-black uppercase leading-tight text-white">
              {qr.title || 'VOTE MVP'}
            </div>
            {qr.subtitle && (
              <div className="text-[13px] text-white/70 leading-snug">{qr.subtitle}</div>
            )}
          </div>
        </div>
      )}

      {/* 3. LOWER-THIRD INFO / CASTER BANNER */}
      {lt.visible && (
        <div
          className={`absolute ${
            ticker.visible ? 'bottom-[76px]' : 'bottom-[48px]'
          } ${
            lt.position === 'center' ? 'left-1/2 -translate-x-1/2' : 'left-[52px]'
          } animate-hud-rise`}
        >
          <div
            className="flex items-stretch bg-[#060b09]/92 border-l-[6px] border-y border-r shadow-2xl"
            style={{
              borderLeftColor: primary,
              borderColor: `${accent}55`
            }}
          >
            <div className="px-7 py-3.5">
              <div className="font-display text-[34px] font-black uppercase tracking-[0.04em] leading-none text-white">
                {lt.title || 'KG2 ESPORTS'}
              </div>
              {lt.subtitle && (
                <div
                  className="font-mono text-[13px] font-bold uppercase tracking-[0.22em] mt-1"
                  style={{ color: accent }}
                >
                  {lt.subtitle}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. BREAKING NEWS / RUNNING TICKER BAR */}
      {ticker.visible && (
        <div
          className="absolute inset-x-0 bottom-0 h-[48px] flex items-center border-t-2 shadow-2xl"
          style={{ backgroundColor: `${bg}f2`, borderColor: accent }}
        >
          <div
            className="h-full px-6 flex items-center font-mono text-[13px] font-black uppercase tracking-[0.22em] text-[#060908] shrink-0 z-10"
            style={{ backgroundColor: accent }}
          >
            {ticker.label || 'LIVE INFO'}
          </div>
          <div className="flex-1 overflow-hidden whitespace-nowrap px-6">
            <div className="inline-block font-sans text-[19px] font-semibold text-white tracking-wide">
              {ticker.text}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
