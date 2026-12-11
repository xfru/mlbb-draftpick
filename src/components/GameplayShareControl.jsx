import React, { useEffect, useRef, useState } from 'react';
import { MonitorUp, MonitorOff } from 'lucide-react';
import { useDraft } from '../context/DraftContext.jsx';
import { getRtcConfigSync } from '../utils/rtcConfig.js';
import { setLocalPublishedStream } from '../utils/webrtcPool.js';
import { applyTrackContentHints, applyBroadcastSenderQuality } from '../utils/webrtcQuality.js';

/**
 * 1-Click Gameplay Screen/Window Share from PC OBS (/admin) -> All Casters (/cam/:slot)
 * Uses WebRTC slot 'gameplay' (never rendered on OBS /overlay, ONLY inside Caster/Admin Monitor Preview!).
 */
export default function GameplayShareControl({ onToast }) {
  const { socket, connected, authenticateSocket } = useDraft();
  const [sharing, setSharing] = useState(false);
  const [viewerCount, setViewerCount] = useState(0);
  const streamRef = useRef(null);
  const peersRef = useRef(new Map());
  const sharingRef = useRef(false);

  useEffect(() => {
    sharingRef.current = sharing;
  }, [sharing]);

  const stopAllPeers = () => {
    peersRef.current.forEach((pc) => {
      try {
        pc.onconnectionstatechange = null;
        pc.close();
      } catch {}
    });
    peersRef.current.clear();
    setViewerCount(0);
  };

  const stopSharing = () => {
    stopAllPeers();
    setLocalPublishedStream('gameplay', null);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => {
        t.onended = null;
        t.stop();
      });
      streamRef.current = null;
    }
    if (socket) {
      socket.emit('cam:unregister-sender', { slot: 'gameplay' });
    }
    setSharing(false);
  };

  const startSharing = async () => {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      onToast?.('Browser tidak mendukung Share Screen (gunakan Chrome/Edge di PC OBS).');
      return;
    }
    try {
      const audioConstraint = {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false
      };
      let stream;
      try {
        stream = await navigator.mediaDevices.getDisplayMedia({
          video: {
            width: { ideal: 1920 },
            height: { ideal: 1080 },
            frameRate: { ideal: 60, max: 60 },
            cursor: 'never'
          },
          audio: audioConstraint
        });
      } catch (firstErr) {
        if (firstErr?.name === 'OverconstrainedError' || firstErr?.name === 'TypeError') {
          stream = await navigator.mediaDevices.getDisplayMedia({
            video: {
              width: { ideal: 1920 },
              height: { ideal: 1080 },
              frameRate: { ideal: 60, max: 60 }
            },
            audio: audioConstraint
          });
        } else {
          throw firstErr;
        }
      }

      streamRef.current = stream;
      applyTrackContentHints(stream, { isGameplay: true });
      setLocalPublishedStream('gameplay', stream);

      const vTrack = stream.getVideoTracks()[0];
      if (vTrack) {
        if (typeof vTrack.applyConstraints === 'function') {
          vTrack.applyConstraints({ cursor: 'never' }).catch(() => {});
        }
        vTrack.onended = () => {
          stopSharing();
          onToast?.('Share Layar Gameplay dihentikan.');
        };
      }

      if (authenticateSocket) {
        await authenticateSocket();
      }
      socket?.emit('cam:register-sender', { slot: 'gameplay', locked: false });
      setSharing(true);
      onToast?.('Gameplay MLBB sedang dibagikan live ke semua Caster!');
    } catch (err) {
      if (err?.name !== 'NotAllowedError') {
        onToast?.(`Gagal share gameplay: ${err?.message || 'Dibatalkan'}`);
      }
    }
  };

  useEffect(() => {
    if (!socket) return;
    const pendingIceMap = new Map();

    const createOfferForWatcher = async ({ slot: s, watcherId }) => {
      if (s !== 'gameplay' || !watcherId || !streamRef.current) return;

      if (peersRef.current.has(watcherId)) {
        try {
          const oldPc = peersRef.current.get(watcherId);
          oldPc.onconnectionstatechange = null;
          oldPc.close();
        } catch {}
      }
      pendingIceMap.set(watcherId, []);

      const pc = new RTCPeerConnection(getRtcConfigSync());
      peersRef.current.set(watcherId, pc);
      setViewerCount(peersRef.current.size);

      streamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, streamRef.current);
      });
      applyBroadcastSenderQuality(pc, { isGameplay: true });

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          socket.emit('cam:ice', {
            to: watcherId,
            slot: 'gameplay',
            candidate: ev.candidate
          });
        }
      };

      pc.onconnectionstatechange = () => {
        if (
          pc.connectionState === 'disconnected' ||
          pc.connectionState === 'failed' ||
          pc.connectionState === 'closed'
        ) {
          if (peersRef.current.get(watcherId) === pc) {
            peersRef.current.delete(watcherId);
            pendingIceMap.delete(watcherId);
            setViewerCount(peersRef.current.size);
          }
        }
      };

      try {
        const offer = await pc.createOffer();
        if (peersRef.current.get(watcherId) !== pc) return;
        await pc.setLocalDescription(offer);
        if (peersRef.current.get(watcherId) !== pc) return;
        socket.emit('cam:offer', {
          to: watcherId,
          slot: 'gameplay',
          sdp: pc.localDescription
        });
      } catch {}
    };

    const onAnswer = async ({ from, slot: s, sdp }) => {
      if (s !== 'gameplay' || !from || !sdp) return;
      const pc = peersRef.current.get(from);
      if (!pc) return;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        const queued = pendingIceMap.get(from) || [];
        pendingIceMap.set(from, []);
        for (const cand of queued) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(cand));
          } catch {}
        }
      } catch {}
    };

    const onIce = async ({ from, slot: s, candidate }) => {
      if (s !== 'gameplay' || !from || !candidate) return;
      const pc = peersRef.current.get(from);
      if (!pc || !pc.remoteDescription) {
        const list = pendingIceMap.get(from) || [];
        list.push(candidate);
        pendingIceMap.set(from, list);
        return;
      }
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {}
    };

    const onReconnect = async () => {
      if (!sharingRef.current || !streamRef.current) return;
      if (authenticateSocket) await authenticateSocket();
      socket.emit('cam:register-sender', { slot: 'gameplay', locked: false });
    };

    socket.on('cam:watcher-joined', createOfferForWatcher);
    socket.on('cam:answer', onAnswer);
    socket.on('cam:ice', onIce);
    socket.on('connect', onReconnect);

    return () => {
      socket.off('cam:watcher-joined', createOfferForWatcher);
      socket.off('cam:answer', onAnswer);
      socket.off('cam:ice', onIce);
      socket.off('connect', onReconnect);
    };
  }, [socket, authenticateSocket]);

  useEffect(() => {
    return () => {
      stopSharing();
    };
  }, []);

  if (sharing) {
    return (
      <button
        type="button"
        onClick={stopSharing}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[#12a859]/20 hover:bg-rose-500/20 border border-[#25c471]/50 hover:border-rose-400/50 text-[#4be392] hover:text-rose-200 text-xs font-semibold px-3 py-2 transition"
        title="Gameplay MLBB sedang tayang ke Monitor Caster (kursor disembunyikan) — klik untuk berhenti berbagi"
      >
        <MonitorOff className="w-3.5 h-3.5" />
        <span>Gameplay Live ({viewerCount})</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={!connected}
      onClick={startSharing}
      className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-sky-200 text-xs font-semibold px-3 py-2 transition disabled:opacity-40"
      title="Bagikan jendela Scrcpy / Emulator Mobile Legends ke Monitor OBS semua Caster (tanpa kursor mouse)"
    >
      <MonitorUp className="w-3.5 h-3.5 text-sky-300" />
      <span>Share Gameplay</span>
    </button>
  );
}
