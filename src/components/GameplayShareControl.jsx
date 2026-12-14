import React, { useEffect, useRef, useState } from 'react';
import { MonitorUp, MonitorOff, Camera, Monitor, ChevronDown, RefreshCw } from 'lucide-react';
import { useDraft } from '../context/DraftContext.jsx';
import { getRtcConfigSync } from '../utils/rtcConfig.js';
import { setLocalPublishedStream } from '../utils/webrtcPool.js';
import { applyTrackContentHints, applyBroadcastSenderQuality } from '../utils/webrtcQuality.js';

const SHARE_QUALITY_PRESETS = {
  '720p30': { label: '720p Smooth · 30fps (Rekomendasi)', width: 1280, height: 720, fps: 30 },
  '540p30': { label: '540p Ringan CPU · 30fps', width: 960, height: 540, fps: 30 },
  '720p60': { label: '720p Ultra · 60fps (LAN Kabel)', width: 1280, height: 720, fps: 60 },
  '1080p30': { label: '1080p HD · 30fps', width: 1920, height: 1080, fps: 30 }
};

/**
 * 1-Click Gameplay Screen/Window Share from PC OBS (/admin) -> All Casters (/cam/:slot)
 * Uses WebRTC slot 'gameplay' (never rendered on OBS /overlay, ONLY inside Caster/Admin Monitor Preview!).
 */
export default function GameplayShareControl({ onToast }) {
  const { socket, connected, authenticateSocket } = useDraft();
  const [sharing, setSharing] = useState(false);
  const [shareModeLabel, setShareModeLabel] = useState('');
  const [viewerCount, setViewerCount] = useState(0);
  const [showPicker, setShowPicker] = useState(false);
  const [videoDevices, setVideoDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [shareQuality, setShareQuality] = useState(() => {
    try {
      const saved = window.localStorage.getItem('kg2_gameplay_share_quality');
      return saved && SHARE_QUALITY_PRESETS[saved] ? saved : '720p30';
    } catch {
      return '720p30';
    }
  });
  const shareQualityRef = useRef(shareQuality);
  useEffect(() => {
    shareQualityRef.current = shareQuality;
    try {
      window.localStorage.setItem('kg2_gameplay_share_quality', shareQuality);
    } catch {}
  }, [shareQuality]);
  const streamRef = useRef(null);
  const peersRef = useRef(new Map());
  const sharingRef = useRef(false);

  const loadVideoDevices = async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      const vids = all.filter((d) => d.kind === 'videoinput');
      setVideoDevices(vids);
      if (!selectedDeviceId && vids.length > 0) {
        const obsCam = vids.find((d) => /obs|virtual|capture|hdmi|usb video/i.test(d.label || ''));
        setSelectedDeviceId(obsCam ? obsCam.deviceId : vids[0].deviceId);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (showPicker) {
      loadVideoDevices();
    }
  }, [showPicker]);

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
    setShareModeLabel('');
  };

  const attachAndPublishStream = async (stream, modeLabel) => {
    streamRef.current = stream;
    applyTrackContentHints(stream, { isGameplay: true });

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
      const auth = await authenticateSocket();
      if (!auth?.ok) {
        stopSharing();
        throw new Error('Login Admin diperlukan untuk share gameplay.');
      }
    }
    const registration = await new Promise((resolve) => {
      if (!socket) return resolve({ ok: false, error: 'Koneksi server terputus.' });
      socket.timeout(5000).emit('cam:register-sender', { slot: 'gameplay', locked: true }, (error, result) =>
        resolve(error ? { ok: false, error: 'Server kamera tidak merespons.' } : result));
    });
    if (!registration?.ok) {
      stopSharing();
      throw new Error(registration?.error || 'Slot gameplay sedang digunakan.');
    }
    setLocalPublishedStream('gameplay', stream);
    setShareModeLabel(modeLabel);
    setSharing(true);
    setShowPicker(false);
    onToast?.(`Gameplay (${modeLabel}) sedang dibagikan live ke semua Caster!`);
  };

  const startSharingDevice = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      onToast?.('Browser tidak mendukung akses kamera/capture card.');
      return;
    }
    try {
      const q = SHARE_QUALITY_PRESETS[shareQualityRef.current] || SHARE_QUALITY_PRESETS['720p30'];
      const videoConstraint = {
        width: { ideal: q.width },
        height: { ideal: q.height },
        frameRate: { ideal: q.fps, max: q.fps },
        ...(selectedDeviceId ? { deviceId: { exact: selectedDeviceId } } : {})
      };
      const stream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraint,
        audio: false
      });
      const devLabel =
        videoDevices.find((d) => d.deviceId === selectedDeviceId)?.label || 'OBS Virtual Cam';
      await attachAndPublishStream(stream, devLabel.slice(0, 22));
    } catch (err) {
      onToast?.(`Gagal membuka sumber video: ${err?.message || 'Cek izin kamera / OBS Virtual Cam'}`);
    }
  };

  const startSharingScreen = async () => {
    if (!window.isSecureContext) {
      onToast?.('Share Screen memerlukan HTTPS atau localhost. Buka Live Studio lewat alamat HTTPS server.');
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      onToast?.('Browser tidak mendukung Share Screen (gunakan Chrome/Edge di PC OBS).');
      return;
    }
    try {
      const q = SHARE_QUALITY_PRESETS[shareQualityRef.current] || SHARE_QUALITY_PRESETS['720p30'];
      const audioConstraint = {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false
      };
      let stream;
      try {
        stream = await navigator.mediaDevices.getDisplayMedia({
          video: {
            width: { ideal: q.width },
            height: { ideal: q.height },
            frameRate: { ideal: q.fps, max: q.fps },
            cursor: 'never'
          },
          audio: audioConstraint
        });
      } catch (firstErr) {
        if (firstErr?.name === 'OverconstrainedError' || firstErr?.name === 'TypeError') {
          stream = await navigator.mediaDevices.getDisplayMedia({
            video: {
              width: { ideal: q.width },
              height: { ideal: q.height },
              frameRate: { ideal: q.fps, max: q.fps }
            },
            audio: audioConstraint
          });
        } else {
          throw firstErr;
        }
      }

      await attachAndPublishStream(stream, `Screen ${shareQualityRef.current}`);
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
      const q = SHARE_QUALITY_PRESETS[shareQualityRef.current] || SHARE_QUALITY_PRESETS['720p30'];
      const applyQuality = () =>
        applyBroadcastSenderQuality(pc, {
          isGameplay: true,
          watcherCount: peersRef.current.size,
          maxFramerate: q.fps
        });

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          socket.emit('cam:ice', {
            to: watcherId,
            slot: 'gameplay',
            candidate: ev.candidate
          });
        }
      };

      let disconnectGraceTimer = null;
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          if (disconnectGraceTimer) {
            clearTimeout(disconnectGraceTimer);
            disconnectGraceTimer = null;
          }
          applyQuality();
        } else if (pc.connectionState === 'disconnected') {
          if (!disconnectGraceTimer) {
            disconnectGraceTimer = setTimeout(() => {
              disconnectGraceTimer = null;
              if (peersRef.current.get(watcherId) === pc && pc.connectionState !== 'connected') {
                try { pc.close(); } catch {}
                peersRef.current.delete(watcherId);
                pendingIceMap.delete(watcherId);
                setViewerCount(peersRef.current.size);
              }
            }, 4000);
          }
        } else if (
          pc.connectionState === 'failed' ||
          pc.connectionState === 'closed'
        ) {
          if (disconnectGraceTimer) {
            clearTimeout(disconnectGraceTimer);
            disconnectGraceTimer = null;
          }
          if (peersRef.current.get(watcherId) === pc) {
            try { pc.close(); } catch {}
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
        await applyQuality();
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
      if (authenticateSocket && !(await authenticateSocket())?.ok) {
        stopSharing();
        onToast?.('Share gameplay berhenti karena sesi Admin tidak aktif.');
        return;
      }
      socket.timeout(5000).emit('cam:register-sender', { slot: 'gameplay', locked: true }, (error, result) => {
        if (error || !result?.ok) {
          stopSharing();
          onToast?.(result?.error || 'Slot gameplay tidak dapat disambungkan ulang.');
        }
      });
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
        title={`Gameplay aktif (${shareModeLabel || 'Live'}) — klik untuk berhenti berbagi`}
      >
        <MonitorOff className="w-3.5 h-3.5" />
        <span>Gameplay Live ({viewerCount})</span>
      </button>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        disabled={!connected}
        onClick={() => setShowPicker((v) => !v)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-sky-200 text-xs font-semibold px-3 py-2 transition disabled:opacity-40"
        title="Bagikan gameplay MLBB ke Monitor OBS semua Caster (mendukung OBS Virtual Cam tanpa kursor)"
      >
        <MonitorUp className="w-3.5 h-3.5 text-sky-300" />
        <span>Share Gameplay</span>
        <ChevronDown className="w-3 h-3 opacity-70" />
      </button>

      {showPicker && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setShowPicker(false)} />
          <div className="absolute right-0 mt-2 w-80 admin-bg-surface border border-white/[0.1] rounded-xl shadow-2xl p-3.5 z-50 space-y-3">
            <div className="space-y-1">
              <span className="block text-[10px] font-mono uppercase tracking-wider text-white/50">
                Kualitas &amp; FPS Share Gameplay
              </span>
              <select
                value={shareQuality}
                onChange={(e) => setShareQuality(e.target.value)}
                className="w-full admin-bg-canvas border border-white/[0.12] rounded-lg px-2.5 py-1.5 text-[11px] text-white font-medium focus:outline-none"
              >
                {Object.entries(SHARE_QUALITY_PRESETS).map(([id, preset]) => (
                  <option key={id} value={id} className="admin-bg-surface">
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#4be392] flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5" />
                  OBS Virtual Cam / Capture Card
                </span>
                <span className="font-mono text-[9.5px] px-1.5 py-0.5 rounded-full bg-[#25c471]/15 text-[#4be392]">
                  100% Tanpa Kursor
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <select
                  value={selectedDeviceId}
                  onChange={(e) => setSelectedDeviceId(e.target.value)}
                  className="flex-1 min-w-0 admin-bg-canvas border border-white/[0.1] rounded-lg px-2.5 py-1.5 text-[11px] text-white focus:outline-none"
                >
                  {videoDevices.length === 0 ? (
                    <option value="">Belum ada perangkat video</option>
                  ) : (
                    videoDevices.map((d, i) => (
                      <option key={d.deviceId || i} value={d.deviceId} className="admin-bg-surface">
                        {d.label || `Video Device ${i + 1}`}
                      </option>
                    ))
                  )}
                </select>
                <button
                  type="button"
                  onClick={loadVideoDevices}
                  className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-white/70"
                  title="Muat ulang daftar perangkat video"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={startSharingDevice}
                className="w-full py-2 rounded-lg bg-[#25c471] hover:bg-[#34d982] text-[#070a08] text-xs font-semibold transition"
              >
                Mulai dari Virtual Cam / Capture Card
              </button>
              <p className="text-[10px] text-white/45 leading-snug">
                Di OBS: matikan centang <b>Capture Cursor</b> pada source Scrcpy/MLBB, lalu klik <b>Start Virtual Camera</b> (pilih Output: Source Scrcpy).
              </p>
            </div>

            <div className="border-t border-white/[0.08] pt-2.5 space-y-1.5">
              <button
                type="button"
                onClick={startSharingScreen}
                className="w-full py-2 px-3 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition"
              >
                <Monitor className="w-3.5 h-3.5 text-sky-300" />
                <span>Share Jendela / Layar (Cepat)</span>
              </button>
              <p className="text-[10px] text-white/40 leading-snug">
                Chrome/Edge di Windows tetap merekam kursor OS saat mouse lewat di atas jendela game. Gunakan opsi Virtual Cam di atas agar 100% bebas kursor.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
