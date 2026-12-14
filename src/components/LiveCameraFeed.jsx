import React, { useEffect, useRef, useState } from 'react';
import { useDraft } from '../context/DraftContext.jsx';
import { getCameraSlotConfig, buildCameraMediaStyle } from '../constants/cameras.js';
import { subscribeCameraStream } from '../utils/webrtcPool.js';

export default function LiveCameraFeed({
  slot = 'blue',
  externalUrl = '',
  mode = 'webrtc', // 'webrtc' | 'url' | 'obs-transparent'
  audioEnabled = false,
  volume = 0.85,
  forceMuted = false // Always mute in admin preview monitors to prevent echo
}) {
  const { socket, camStatus, state } = useDraft();
  const slotCfg = getCameraSlotConfig(state?.broadcast, slot);
  const mediaStyle = buildCameraMediaStyle(slotCfg);
  const videoRef = useRef(null);
  const [hasStream, setHasStream] = useState(false);

  const trimmedUrl = String(externalUrl || '').trim();
  const effectiveMode =
    mode === 'obs-transparent'
      ? 'obs-transparent'
      : mode === 'url' || (mode !== 'webrtc' && trimmedUrl)
        ? 'url'
        : trimmedUrl && mode === 'webrtc' && !camStatus?.[slot]
          ? 'url'
          : 'webrtc';

  const isImageStream = /\.(mjpg|mjpeg|jpg|jpeg|png|gif|webp)(\?.*)?$/i.test(
    trimmedUrl
  );
  // On /overlay, PersistentCameraAudio provides a single continuous zero-echo audio bus across ALL scenes.
  // Always muted in /admin preview (forceMuted=true) and on /overlay (handled by PersistentCameraAudio).
  const handledByOverlayAudioBus =
    typeof window !== 'undefined' && window.location.pathname === '/overlay';
  const shouldMute = forceMuted || handledByOverlayAudioBus || !audioEnabled;
  const clampedVol = Math.max(0, Math.min(1, Number(volume) || 0));
  const shouldMuteRef = useRef(shouldMute);
  const clampedVolRef = useRef(clampedVol);

  useEffect(() => {
    shouldMuteRef.current = shouldMute;
    clampedVolRef.current = clampedVol;
  }, [shouldMute, clampedVol]);

  // Helper: play video cleanly WITHOUT restarting an already-playing video element!
  const ensurePlayback = (vid) => {
    if (!vid) return;
    const wantMuted = shouldMuteRef.current;
    if (vid.muted !== wantMuted) vid.muted = wantMuted;
    if (vid.volume !== clampedVolRef.current) vid.volume = clampedVolRef.current;
    if (!vid.paused && vid.readyState >= 2) return;
    const p = vid.play();
    if (p && typeof p.catch === 'function') {
      p.catch((err) => {
        // ONLY fallback to muted if browser autoplay policy explicitly blocks unmuted (NotAllowedError).
        // Never mute on transient AbortError when switching scenes or adding video track!
        if (err?.name === 'NotAllowedError' && !wantMuted) {
          vid.muted = true;
          vid.play().catch(() => {});
        } else if (err?.name === 'AbortError') {
          setTimeout(() => {
            if (videoRef.current === vid && vid.srcObject && vid.paused) {
              vid.muted = shouldMuteRef.current;
              vid.volume = clampedVolRef.current;
              vid.play().catch(() => {});
            }
          }, 80);
        }
      });
    }
  };

  // Sync mute & volume dynamically without tearing down the WebRTC stream
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = shouldMute;
    vid.volume = clampedVol;
    if (hasStream) {
      ensurePlayback(vid);
    }
  }, [shouldMute, clampedVol, hasStream]);

  // Unlock unmuted audio automatically on first user gesture (for Chrome tabs)
  useEffect(() => {
    if (shouldMute || !hasStream) return;
    const unlock = () => {
      const vid = videoRef.current;
      if (!vid) return;
      vid.muted = shouldMuteRef.current;
      vid.volume = clampedVolRef.current;
      vid.play().catch(() => {});
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [shouldMute, hasStream]);

  useEffect(() => {
    if (effectiveMode !== 'webrtc' || !socket || !camStatus?.[slot]) {
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      setHasStream(false);
      return;
    }

    const unsubscribe = subscribeCameraStream(socket, slot, (stream) => {
      const vid = videoRef.current;
      if (!vid) return;
      if (!stream) {
        vid.srcObject = null;
        setHasStream(false);
        return;
      }
      if (vid.srcObject !== stream) {
        vid.srcObject = stream;
      }
      ensurePlayback(vid);
      if (stream.getVideoTracks().some((t) => t.readyState === 'live')) {
        setHasStream(true);
      }
    });

    return () => {
      unsubscribe();
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      setHasStream(false);
    };
  }, [socket, slot, effectiveMode, camStatus?.[slot]]);

  // Mode A: Transparent OBS Native Cutout (zero CPU, let OBS native source shine through)
  if (effectiveMode === 'obs-transparent') {
    return null;
  }

  // Mode B: External URL (VDO.Ninja / Iframe / IP Webcam MJPEG)
  if (effectiveMode === 'url' && trimmedUrl) {
    if (isImageStream) {
      return (
        <img
          src={trimmedUrl}
          alt={`Camera ${slot}`}
          style={mediaStyle}
          className="absolute inset-0 w-full h-full object-cover z-10"
        />
      );
    }
    return (
      <iframe
        src={trimmedUrl}
        title={`Camera ${slot}`}
        allow="autoplay; camera; microphone; fullscreen"
        style={mediaStyle}
        className="absolute inset-0 w-full h-full border-0 z-10 pointer-events-none"
      />
    );
  }

  // Mode C: Live WebRTC Stream from /cam/<slot> (Lazy connected only while mounted)
  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted={shouldMute}
      onPlaying={() => setHasStream(true)}
      onLoadedData={() => setHasStream(true)}
      style={mediaStyle}
      className={`absolute inset-0 w-full h-full object-cover z-10 transition-opacity duration-300 ${
        hasStream ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
    />
  );
}

/**
 * Fullscreen or Split-Dual Background Camera Layer for Draft Pick & Break Score scenes.
 * Supports: 'none' (OBS Transparent), any single camera slot ('blue', 'red', 'caster1',
 * 'caster2', 'casterFull', 'audience', 'breakCam', 'draftCam'), plus 'dual-teams' & 'dual-casters'.
 */
export function BackgroundCameraLayer({
  slot = 'none',
  broadcast = {},
  previewBackdrop = false
}) {
  if (!slot || slot === 'none') return null;

  if (slot === 'dual-teams' || slot === 'dual-casters') {
    const leftSlot = slot === 'dual-teams' ? 'blue' : 'caster1';
    const rightSlot = slot === 'dual-teams' ? 'red' : 'caster2';
    const leftCfg = getCameraSlotConfig(broadcast, leftSlot);
    const rightCfg = getCameraSlotConfig(broadcast, rightSlot);
    return (
      <div key={slot} className="absolute inset-0 z-0 grid grid-cols-2 pointer-events-none animate-cam-switch">
        <div className="relative w-full h-full overflow-hidden border-r border-white/15">
          <LiveCameraFeed
            slot={leftSlot}
            mode={leftCfg.mode}
            externalUrl={leftCfg.url}
            audioEnabled={leftCfg.audioEnabled}
            volume={leftCfg.volume}
            forceMuted={previewBackdrop}
          />
        </div>
        <div className="relative w-full h-full overflow-hidden">
          <LiveCameraFeed
            slot={rightSlot}
            mode={rightCfg.mode}
            externalUrl={rightCfg.url}
            audioEnabled={rightCfg.audioEnabled}
            volume={rightCfg.volume}
            forceMuted={previewBackdrop}
          />
        </div>
      </div>
    );
  }

  const cfg = getCameraSlotConfig(broadcast, slot);
  return (
    <div key={slot} className="absolute inset-0 z-0 pointer-events-none animate-cam-switch">
      <LiveCameraFeed
        slot={slot}
        mode={cfg.mode}
        externalUrl={cfg.url}
        audioEnabled={cfg.audioEnabled}
        volume={cfg.volume}
        forceMuted={previewBackdrop}
      />
    </div>
  );
}
