import React, { useEffect, useRef } from 'react';
import { getActiveThemePack } from '../constants/templates.js';

export default function CustomKeyScene({ state, customKeys = [], previewBackdrop = false }) {
  const videoRef = useRef(null);
  const broadcast = state?.broadcast || {};
  const theme = state?.theme || {};
  const pack = getActiveThemePack(theme);
  const primary = theme.secondaryColor || pack.secondaryColor || '#25c471';
  const accent = theme.accentColor || pack.accentColor || '#d4b675';
  const bg = theme.bgColor || pack.bgColor || '#08110d';

  const activeId = broadcast.activeCustomKeyId || '';
  const item = customKeys.find((k) => k.id === activeId) || customKeys[0] || null;

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !item || item.type !== 'video') return;
    el.muted = previewBackdrop || Boolean(item.muted);
    el.volume = Math.max(0, Math.min(1, Number(item.volume ?? 80) / 100));
    el.loop = item.loop !== false;
    el.play().catch(() => {});
  }, [item, previewBackdrop]);

  if (!item) {
    return (
      <div
        className="w-[1920px] h-[1080px] flex flex-col items-center justify-center text-white/60 select-none"
        style={{ backgroundColor: bg }}
      >
        <div className="font-mono text-sm uppercase tracking-[0.26em]" style={{ color: accent }}>
          CUSTOM STREAM KEY
        </div>
        <div className="font-display text-4xl font-black uppercase text-white mt-2">
          BELUM ADA CUSTOM KEY DIPILIH
        </div>
      </div>
    );
  }

  const keyAccent = item.accent || primary;

  if (item.type === 'image' && item.mediaUrl) {
    return (
      <div className="w-[1920px] h-[1080px] relative overflow-hidden bg-black animate-scene-enter">
        <img
          src={item.mediaUrl}
          alt={item.label}
          className={`w-full h-full ${item.fit === 'contain' ? 'object-contain' : 'object-cover'}`}
        />
      </div>
    );
  }

  if (item.type === 'video' && item.mediaUrl) {
    return (
      <div className="w-[1920px] h-[1080px] relative overflow-hidden bg-black animate-scene-enter">
        <video
          ref={videoRef}
          key={item.mediaUrl}
          src={item.mediaUrl}
          autoPlay
          playsInline
          loop={item.loop !== false}
          muted={previewBackdrop || Boolean(item.muted)}
          className={`w-full h-full ${item.fit === 'contain' ? 'object-contain' : 'object-cover'}`}
        />
      </div>
    );
  }

  if (item.type === 'iframe' && item.mediaUrl) {
    return (
      <div className="w-[1920px] h-[1080px] relative overflow-hidden bg-black animate-scene-enter">
        <iframe
          src={item.mediaUrl}
          title={item.label}
          allow="autoplay; fullscreen"
          className="w-full h-full border-0"
        />
      </div>
    );
  }

  // Default: Auto-styled KG2 Broadcast Text / Announcement Poster with optional QR Code
  const qrSrc = item.qrUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=12&data=${encodeURIComponent(item.qrUrl)}`
    : '';

  return (
    <div
      className="w-[1920px] h-[1080px] relative overflow-hidden flex items-center justify-center p-[88px] select-none animate-scene-enter"
      style={{ backgroundColor: bg }}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 75% 65% at 50% 45%, ${keyAccent}28 0%, transparent 72%)`
        }}
      />

      <div
        className="relative z-10 w-full max-w-[1580px] bg-black/70 border-2 p-14 flex items-center justify-between gap-12 shadow-2xl"
        style={{ borderColor: `${keyAccent}88` }}
      >
        <span className="absolute -top-1 -left-1 w-8 h-8 border-t-4 border-l-4" style={{ borderColor: accent }} />
        <span className="absolute -top-1 -right-1 w-8 h-8 border-t-4 border-r-4" style={{ borderColor: accent }} />
        <span className="absolute -bottom-1 -left-1 w-8 h-8 border-b-4 border-l-4" style={{ borderColor: accent }} />
        <span className="absolute -bottom-1 -right-1 w-8 h-8 border-b-4 border-r-4" style={{ borderColor: accent }} />

        <div className="flex-1 min-w-0 space-y-6">
          <div
            className="inline-flex items-center gap-2.5 px-5 py-2 font-mono text-sm font-black uppercase tracking-[0.26em]"
            style={{ backgroundColor: keyAccent, color: '#060a08' }}
          >
            {item.badge || 'KG2 STUDIO'}
          </div>

          <h1 className="font-display text-[88px] font-black uppercase leading-[0.95] text-white tracking-tight">
            {item.title || item.label}
          </h1>

          {item.subtitle && (
            <p className="text-[28px] text-white/75 leading-relaxed max-w-[980px]">
              {item.subtitle}
            </p>
          )}

          {Array.isArray(item.bullets) && item.bullets.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
              {item.bullets.map((b, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 px-5 py-3.5 bg-white/[0.04] border-l-4 text-[22px] font-semibold text-white"
                  style={{ borderColor: accent }}
                >
                  <span className="font-mono text-base font-black" style={{ color: accent }}>
                    0{i + 1}
                  </span>
                  <span className="truncate">{b}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {qrSrc && (
          <div className="shrink-0 flex flex-col items-center gap-4 bg-white p-5 border-4" style={{ borderColor: accent }}>
            <img src={qrSrc} alt="QR Code" className="w-[260px] h-[260px] object-contain" />
            <span className="font-mono text-sm font-black uppercase tracking-[0.2em] text-[#080a09]">
              SCAN QR CODE
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
