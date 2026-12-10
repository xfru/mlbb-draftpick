import React, { useEffect, useRef, useState } from 'react';
import { useDraft } from '../context/DraftContext.jsx';
import { CAMERA_SLOTS, getCameraSlotConfig } from '../constants/cameras.js';

const RTC_CONFIG = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
};

/**
 * Single WebRTC Audio-Only Listener for 1 camera slot.
 * Keeps audio playing smoothly across ALL scene changes (Draft, In-Game, Schedule, etc.)
 * without ever cutting out when visual <video> layers mount/unmount!
 */
function SlotAudioReceiver({ slot, volume = 0.85, onAutoplayBlocked }) {
  const { socket, camStatus } = useDraft();
  const audioRef = useRef(null);
  const pcRef = useRef(null);
  const volRef = useRef(volume);

  useEffect(() => {
    volRef.current = Math.max(0, Math.min(1, Number(volume) || 0));
    if (audioRef.current) {
      audioRef.current.volume = volRef.current;
    }
  }, [volume]);

  useEffect(() => {
    if (!socket) return;
    let retryTimer = null;

    const cleanup = () => {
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
      if (audioRef.current) {
        audioRef.current.srcObject = null;
      }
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
        cleanup();
        requestWatch();
      }
    };

    const onOffer = async ({ from, slot: s, sdp }) => {
      if (s !== slot || !from || !sdp) return;
      cleanup();
      const pc = new RTCPeerConnection(RTC_CONFIG);
      pcRef.current = pc;

      pc.ontrack = (ev) => {
        const stream = ev.streams?.[0];
        if (stream && audioRef.current) {
          const el = audioRef.current;
          el.srcObject = stream;
          el.muted = false;
          el.volume = volRef.current;
          el.play().catch(() => {
            onAutoplayBlocked?.();
          });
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
          pc.connectionState === 'failed'
        ) {
          scheduleReconnect();
        }
      };

      try {
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('cam:answer', { to: from, slot, sdp: pc.localDescription });
      } catch {}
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
      cleanup();
    }

    return () => {
      socket.off('cam:sender-available', onSenderAvailable);
      socket.off('cam:offer', onOffer);
      socket.off('cam:ice', onIce);
      cleanup();
    };
  }, [socket, slot, camStatus?.[slot]]);

  return <audio ref={audioRef} autoPlay playsInline className="hidden" />;
}

/**
 * Determine which camera slots are ACTUALLY visible on the current active OBS scene.
 * Sound will only play for cameras that are both `audioEnabled` AND visible on screen!
 */
export function getVisibleCameraSlots(state) {
  const b = state?.broadcast || {};
  const scene = b.activeScene || 'draft';

  const expandBgSlot = (slot) => {
    if (!slot || slot === 'none') return [];
    if (slot === 'dual-teams') return ['blue', 'red'];
    if (slot === 'dual-casters') return ['caster1', 'caster2'];
    return [slot];
  };

  if (scene === 'draft') {
    return expandBgSlot(b.draftBgCamSlot || 'none');
  }
  if (scene === 'ingame') {
    return b.ingame?.showCameras === false ? [] : ['blue', 'red'];
  }
  if (scene === 'fullcam') {
    return b.fullCamLayout === 'single' ? ['casterFull'] : ['caster1', 'caster2'];
  }
  if (scene === 'audience') {
    return ['audience'];
  }
  if (scene === 'break-score') {
    return expandBgSlot(b.breakScore?.bgCamSlot || 'none');
  }
  return [];
}

/**
 * Persistent Camera Audio Bus:
 * Plays audio for WebRTC camera slots where audioEnabled === true.
 * When `onlyWhenVisible` is true (default on /overlay), audio ONLY plays when
 * that camera slot is actually visible on the active OBS scene!
 */
export default function PersistentCameraAudio({
  state,
  showUnlockPrompt = false,
  onlyWhenVisible = true
}) {
  const broadcast = state?.broadcast || {};
  const [blocked, setBlocked] = useState(false);

  const visibleSlots = onlyWhenVisible ? getVisibleCameraSlots(state) : null;

  const activeAudioSlots = CAMERA_SLOTS.filter((s) => {
    const cfg = getCameraSlotConfig(broadcast, s.id);
    if (cfg.mode !== 'webrtc' || cfg.audioEnabled !== true) return false;
    if (onlyWhenVisible && !visibleSlots.includes(s.id)) return false;
    return true;
  });

  useEffect(() => {
    if (!blocked) return;
    const unlockAll = () => {
      document.querySelectorAll('audio').forEach((el) => {
        el.muted = false;
        el.play().catch(() => {});
      });
      setBlocked(false);
    };
    window.addEventListener('pointerdown', unlockAll, { once: true });
    window.addEventListener('keydown', unlockAll, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAll);
      window.removeEventListener('keydown', unlockAll);
    };
  }, [blocked]);

  if (activeAudioSlots.length === 0) return null;

  return (
    <>
      {activeAudioSlots.map((s) => {
        const cfg = getCameraSlotConfig(broadcast, s.id);
        return (
          <SlotAudioReceiver
            key={s.id}
            slot={s.id}
            volume={cfg.volume ?? 0.85}
            onAutoplayBlocked={() => setBlocked(true)}
          />
        );
      })}

      {showUnlockPrompt && blocked && (
        <button
          type="button"
          onClick={() => {
            document.querySelectorAll('audio').forEach((el) => {
              el.muted = false;
              el.play().catch(() => {});
            });
            setBlocked(false);
          }}
          className="fixed bottom-4 right-4 z-[999] px-4 py-2 bg-[#25c471] text-[#060908] font-mono text-xs font-black uppercase shadow-2xl"
        >
          Klik Untuk Aktifkan Suara Browser
        </button>
      )}
    </>
  );
}
