import React, { useEffect, useRef, useState } from 'react';
import { useDraft } from '../context/DraftContext.jsx';
import { getCameraSlotConfig, buildCameraMediaStyle } from '../constants/cameras.js';
import { DEFAULT_RTC_CONFIG, getRtcConfig } from '../utils/rtcConfig.js';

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
  const pcRef = useRef(null);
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
  // Single clean WebRTC connection handles BOTH video and audio when camera is visible!
  // Always muted in /admin preview (forceMuted=true), unmuted in /overlay when audioEnabled=true.
  const shouldMute = forceMuted || !audioEnabled;
  const clampedVol = Math.max(0, Math.min(1, Number(volume) || 0));
  const shouldMuteRef = useRef(shouldMute);
  const clampedVolRef = useRef(clampedVol);

  useEffect(() => {
    shouldMuteRef.current = shouldMute;
    clampedVolRef.current = clampedVol;
  }, [shouldMute, clampedVol]);

  // Sync mute & volume dynamically without tearing down the WebRTC stream
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = shouldMute;
    vid.volume = clampedVol;
    if (hasStream && vid.paused) {
      vid.play().catch(() => {
        if (!shouldMute) {
          vid.muted = true;
          vid.play().catch(() => {});
        }
      });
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
    if (effectiveMode !== 'webrtc' || !socket) {
      setHasStream(false);
      return;
    }

    let retryTimer = null;

    const cleanupPeer = () => {
      if (retryTimer) {
        clearTimeout(retryTimer);
        retryTimer = null;
      }
      if (pcRef.current) {
        try {
          pcRef.current.close();
        } catch {}
        pcRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      setHasStream(false);
    };

    const requestWatch = () => {
      socket.emit('cam:watch', { slot });
    };

    const scheduleReconnect = () => {
      if (retryTimer) return;
      retryTimer = setTimeout(() => {
        retryTimer = null;
        if (camStatus?.[slot] && socket.connected) {
          requestWatch();
        }
      }, 1500);
    };

    const onSenderAvailable = ({ slot: s }) => {
      if (s === slot) {
        cleanupPeer();
        requestWatch();
      }
    };

    const onOffer = async ({ from, slot: s, sdp }) => {
      if (s !== slot || !from || !sdp) return;
      cleanupPeer();
      const rtcCfg = await getRtcConfig().catch(() => DEFAULT_RTC_CONFIG);
      const pc = new RTCPeerConnection(rtcCfg);
      pcRef.current = pc;

      pc.ontrack = (ev) => {
        const stream = ev.streams?.[0];
        if (stream && videoRef.current) {
          const vid = videoRef.current;
          vid.srcObject = stream;
          vid.muted = shouldMuteRef.current;
          vid.volume = clampedVolRef.current;
          vid.play().catch(() => {
            // If browser autoplay policy blocks unmuted playback, start muted so video never freezes
            vid.muted = true;
            vid.play().catch(() => {});
          });
          setHasStream(true);
        }
      };

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          socket.emit('cam:ice', { to: from, slot, candidate: ev.candidate });
        }
      };

      pc.onconnectionstatechange = () => {
        if (
          pc.connectionState === 'disconnected' ||
          pc.connectionState === 'failed' ||
          pc.connectionState === 'closed'
        ) {
          setHasStream(false);
          if (pc.connectionState !== 'closed') {
            scheduleReconnect();
          }
        }
      };

      pc.oniceconnectionstatechange = () => {
        if (pc.iceConnectionState === 'failed' || pc.iceConnectionState === 'disconnected') {
          scheduleReconnect();
        }
      };

      try {
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('cam:answer', { to: from, slot, sdp: pc.localDescription });
      } catch (err) {
        console.warn('WebRTC answer error:', err);
      }
    };

    const onIce = async ({ slot: s, candidate }) => {
      if (s !== slot || !candidate || !pcRef.current) return;
      try {
        await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {}
    };

    socket.on('cam:sender-available', onSenderAvailable);
    socket.on('cam:offer', onOffer);
    socket.on('cam:ice', onIce);

    if (camStatus?.[slot]) {
      requestWatch();
    } else {
      cleanupPeer();
    }

    return () => {
      socket.off('cam:sender-available', onSenderAvailable);
      socket.off('cam:offer', onOffer);
      socket.off('cam:ice', onIce);
      cleanupPeer();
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
