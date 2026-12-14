import React, { useEffect, useRef } from 'react';
import { resolveSceneAudioEntry } from '../utils/sceneAudio.js';

/**
 * Extract 11-character YouTube Video ID from standard watch, short, embed, live, or youtu.be URLs.
 */
export function extractAudioYouTubeId(url) {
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

/**
 * Resolve the exact Stream Key ID corresponding to the active overlay scene + sub-mode,
 * so every single Stream Key (including Opening Split / Countdown / LIVE NOW!, Lineups, Break Scores)
 * can have its own independent backsound!
 */
export function resolveActiveAudioKey(state, sceneOverride = null) {
  const b = state?.broadcast || {};
  const sc = sceneOverride || b.activeScene || 'draft';

  if (sc === 'opening') {
    const st = b.openingStyle || 'tactical-reticle';
    if (st === 'countdown') return 'opening-countdown';
    if (st === 'live-now') return 'opening-livenow';
    return 'opening-reticle';
  }
  if (sc === 'lineup') {
    const m = b.lineup?.mode || 'both';
    if (m === 'blue') return 'lineup-blue';
    if (m === 'red') return 'lineup-red';
    return 'lineup-both';
  }
  if (sc === 'ingame-caster') {
    const cSlot = b.ingame?.casterCamSlot || 'caster1';
    if (cSlot === 'caster2') return 'ingame-caster2';
    if (cSlot === 'dual') return 'ingame-dual-caster';
    return 'ingame-caster';
  }
  if (sc === 'fullcam') {
    return b.fullCamLayout === 'single' ? 'fullcam-single' : 'fullcam-dual';
  }
  if (sc === 'break-score') {
    const l = b.breakScore?.layout || 'bottom-center';
    if (l === 'bottom-left') return 'break-left';
    if (l === 'bottom-center-caster') return 'break-caster';
    return 'break-center';
  }
  if (sc === 'custom-key' && b.activeCustomKeyId) {
    return `custom:${b.activeCustomKeyId}`;
  }
  return sc;
}

/**
 * Hidden OBS Backsound Player for active Stream Key.
 * Supports:
 * - Uploaded audio files (/uploads/audio-xxx.mp3 / .wav / .ogg / .m4a)
 * - Direct audio URLs
 * - YouTube links (via youtube-nocookie.com hidden iframe with live volume control)
 *
 * Automatically silent in Admin preview (`previewBackdrop === true`).
 * Automatically stops when switching to a Stream Key without backsound or `hidden`.
 */
export default function SceneBacksoundPlayer({ state, displayedScene, previewBackdrop = false }) {
  const audioRef = useRef(null);
  const ytRef = useRef(null);

  const audioKey = resolveActiveAudioKey(state, displayedScene);
  const map = state?.broadcast?.sceneAudio || {};
  const resolved = resolveSceneAudioEntry(map, audioKey);
  const fallback = resolveSceneAudioEntry(map, displayedScene);
  const entry = resolved.entry || fallback.entry;
  const sourceKey = resolved.entry ? resolved.sourceKey : fallback.sourceKey;

  const isActive =
    !previewBackdrop &&
    displayedScene !== 'hidden' &&
    Boolean(entry?.enabled) &&
    Boolean(String(entry?.url || '').trim());

  const url = isActive ? String(entry.url).trim() : '';
  const ytId = isActive ? extractAudioYouTubeId(url) : null;
  const volume = Math.max(0, Math.min(100, Number(entry?.volume ?? 45)));
  const loop = entry?.loop !== false;

  // Apply volume & autoplay for HTML5 <audio> (with interaction unlock fallback)
  useEffect(() => {
    const el = audioRef.current;
    if (!el || !isActive || ytId) return;
    el.volume = volume / 100;
    el.loop = loop;
    const tryPlay = () => {
      if (!audioRef.current) return;
      audioRef.current.volume = volume / 100;
      const p = audioRef.current.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    };
    tryPlay();
    window.addEventListener('pointerdown', tryPlay, { once: true });
    window.addEventListener('keydown', tryPlay, { once: true });
    return () => {
      window.removeEventListener('pointerdown', tryPlay);
      window.removeEventListener('keydown', tryPlay);
    };
  }, [isActive, url, ytId, volume, loop]);

  // Apply live volume & explicit play/unMute for YouTube iframe via postMessage API
  useEffect(() => {
    const iframe = ytRef.current;
    if (!iframe || !isActive || !ytId) return;
    const sendVol = () => {
      try {
        iframe.contentWindow?.postMessage(
          JSON.stringify({ event: 'command', func: 'unMute', args: [] }),
          '*'
        );
        iframe.contentWindow?.postMessage(
          JSON.stringify({ event: 'command', func: 'setVolume', args: [volume] }),
          '*'
        );
        iframe.contentWindow?.postMessage(
          JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
          '*'
        );
      } catch {}
    };
    sendVol();
    const t1 = setTimeout(sendVol, 800);
    const t2 = setTimeout(sendVol, 2000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isActive, ytId, volume]);

  if (!isActive) return null;

  if (ytId) {
    const originParam =
      typeof window !== 'undefined' ? `&origin=${encodeURIComponent(window.location.origin)}` : '';
    const embedSrc = `https://www.youtube.com/embed/${ytId}?autoplay=1&loop=${
      loop ? 1 : 0
    }&playlist=${ytId}&mute=0&controls=0&rel=0&playsinline=1&enablejsapi=1${originParam}`;

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -left-[9999px] -top-[9999px] w-[160px] h-[90px] opacity-0 overflow-hidden"
      >
        <iframe
          ref={ytRef}
          key={`${sourceKey}:${ytId}`}
          src={embedSrc}
          title={`Backsound ${audioKey}`}
          referrerPolicy="strict-origin-when-cross-origin"
          allow="autoplay; encrypted-media"
          className="w-full h-full border-0"
        />
      </div>
    );
  }

  return (
    <audio
      ref={audioRef}
      key={`${sourceKey}:${url}`}
      src={url}
      autoPlay
      loop={loop}
      preload="auto"
      className="hidden"
    />
  );
}
