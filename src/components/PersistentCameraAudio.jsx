import React, { useEffect, useRef, useState } from 'react';
import { useDraft } from '../context/DraftContext.jsx';
import { CAMERA_SLOTS, getCameraSlotConfig } from '../constants/cameras.js';
import { subscribeCameraStream } from '../utils/webrtcPool.js';

/**
 * Single WebRTC Audio-Only Listener for 1 camera slot (uses shared webrtcPool).
 * Zero duplicate RTCPeerConnection collisions with Preview/Program monitors!
 */
function SlotAudioReceiver({ slot, volume = 0.85, onAutoplayBlocked }) {
  const { socket, camStatus } = useDraft();
  const audioRef = useRef(null);
  const volRef = useRef(volume);

  useEffect(() => {
    volRef.current = Math.max(0, Math.min(1, Number(volume) || 0));
    if (audioRef.current) {
      audioRef.current.volume = volRef.current;
    }
  }, [volume]);

  useEffect(() => {
    if (!socket || !camStatus?.[slot]) {
      if (audioRef.current) audioRef.current.srcObject = null;
      return;
    }

    const unsubscribe = subscribeCameraStream(socket, slot, (stream) => {
      const el = audioRef.current;
      if (!el) return;
      if (!stream) {
        el.srcObject = null;
        return;
      }
      stream.getAudioTracks().forEach((t) => {
        t.enabled = true;
      });
      if (el.srcObject !== stream) {
        el.srcObject = stream;
      }
      el.muted = false;
      el.volume = volRef.current;
      el.play().catch((err) => {
        if (err?.name === 'NotAllowedError') {
          onAutoplayBlocked?.();
        } else if (err?.name === 'AbortError') {
          setTimeout(() => {
            if (audioRef.current === el && el.srcObject) {
              el.muted = false;
              el.volume = volRef.current;
              el.play().catch(() => {});
            }
          }, 100);
        }
      });
    });

    return () => {
      unsubscribe();
      if (audioRef.current) {
        audioRef.current.srcObject = null;
      }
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
  if (scene === 'ingame-caster') {
    const cSlot = b.ingame?.casterCamSlot || 'casterFull';
    return cSlot === 'dual' ? ['caster1', 'caster2'] : [cSlot];
  }
  if (scene === 'fullcam') {
    return b.fullCamLayout === 'single' ? ['casterFull'] : ['caster1', 'caster2'];
  }
  if (scene === 'audience') {
    return ['audience'];
  }
  if (scene === 'break-score') {
    const layout = b.breakScore?.layout || 'bottom-center';
    const base = expandBgSlot(b.breakScore?.bgCamSlot || 'none');
    if (layout === 'bottom-center-caster' && !base.includes('casterFull')) {
      base.push('casterFull');
    }
    return base;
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
