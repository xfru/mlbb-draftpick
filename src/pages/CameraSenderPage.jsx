import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Video,
  VideoOff,
  RefreshCw,
  FlipHorizontal,
  ArrowLeft,
  Radio,
  Lock,
  Unlock,
  ShieldCheck,
  Mic,
  MicOff
} from 'lucide-react';
import { useDraft } from '../context/DraftContext.jsx';
import AdminLoginGate from '../components/AdminLoginGate.jsx';
import { CAMERA_SLOT_MAP } from '../constants/cameras.js';
import { DEFAULT_RTC_CONFIG, getRtcConfig } from '../utils/rtcConfig.js';

export default function CameraSenderPage() {
  return (
    <AdminLoginGate
      title="Kamera"
      accentTitle="Broadcast"
      subtitle="Halaman koneksi kamera OBS khusus Admin / Operator. Masukkan PIN Admin untuk melanjutkan."
    >
      <CameraSenderContent />
    </AdminLoginGate>
  );
}

function CameraSenderContent() {
  const { slot = 'blue' } = useParams();
  const safeSlot = CAMERA_SLOT_MAP[slot] ? slot : 'blue';
  const slotMeta = CAMERA_SLOT_MAP[safeSlot];
  const { socket, state, connected, authenticateSocket } = useDraft();

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const peersRef = useRef(new Map());
  const wakeLockRef = useRef(null);
  const retryTimerRef = useRef(null);
  const manualStopRef = useRef(false);
  const lockedRef = useRef(false);
  const streamingRef = useRef(false);
  const selectedDeviceRef = useRef('');
  const includeAudioRef = useRef(true);
  const selectedAudioRef = useRef('');

  const [devices, setDevices] = useState([]);
  const [audioDevices, setAudioDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [selectedAudioId, setSelectedAudioId] = useState('');
  const [includeAudio, setIncludeAudio] = useState(true);
  const [streaming, setStreaming] = useState(false);
  const [locked, setLocked] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [mirrored, setMirrored] = useState(false);
  const [viewerCount, setViewerCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  const team = safeSlot === 'blue' || safeSlot === 'red' ? state?.teams?.[safeSlot] : null;
  const isInsecureLanHttp =
    typeof window !== 'undefined' &&
    window.location.protocol === 'http:' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1';
  const httpsSwitchUrl = isInsecureLanHttp
    ? `https://${window.location.hostname}:3443${window.location.pathname}`
    : '';

  useEffect(() => {
    lockedRef.current = locked;
  }, [locked]);

  useEffect(() => {
    streamingRef.current = streaming;
  }, [streaming]);

  useEffect(() => {
    selectedDeviceRef.current = selectedDeviceId;
  }, [selectedDeviceId]);

  useEffect(() => {
    includeAudioRef.current = includeAudio;
  }, [includeAudio]);

  useEffect(() => {
    selectedAudioRef.current = selectedAudioId;
  }, [selectedAudioId]);

  const releaseWakeLock = async () => {
    if (wakeLockRef.current) {
      try {
        await wakeLockRef.current.release();
      } catch {}
      wakeLockRef.current = null;
    }
    setWakeLockActive(false);
  };

  const requestWakeLock = async () => {
    if (!('wakeLock' in navigator) || !navigator.wakeLock?.request) return;
    try {
      if (wakeLockRef.current) return;
      const sentinel = await navigator.wakeLock.request('screen');
      wakeLockRef.current = sentinel;
      setWakeLockActive(true);
      sentinel.addEventListener('release', () => {
        wakeLockRef.current = null;
        setWakeLockActive(false);
      });
    } catch {
      setWakeLockActive(false);
    }
  };

  const clearRetryTimer = () => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  };

  const loadDevices = async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const cams = list.filter((d) => d.kind === 'videoinput');
      const mics = list.filter((d) => d.kind === 'audioinput');
      setDevices(cams);
      setAudioDevices(mics);
      const validCams = cams.filter((d) => d.deviceId);
      if (
        validCams.length > 0 &&
        (!selectedDeviceRef.current ||
          !validCams.some((d) => d.deviceId === selectedDeviceRef.current))
      ) {
        setSelectedDeviceId(validCams[0].deviceId);
      }
      const validMics = mics.filter((d) => d.deviceId);
      if (
        validMics.length > 0 &&
        (!selectedAudioRef.current ||
          !validMics.some((d) => d.deviceId === selectedAudioRef.current))
      ) {
        setSelectedAudioId(validMics[0].deviceId);
      }
    } catch {}
  };

  useEffect(() => {
    document.title = `${slotMeta.label} — KG2 Broadcast`;
    loadDevices();
    if (!navigator.mediaDevices?.addEventListener) return;
    navigator.mediaDevices.addEventListener('devicechange', loadDevices);
    return () => {
      navigator.mediaDevices.removeEventListener('devicechange', loadDevices);
    };
  }, [safeSlot, slotMeta.label]);

  // Keep screen awake & protect tab from accidental close while camera is locked
  useEffect(() => {
    if (streaming && locked) {
      requestWakeLock();
    } else {
      releaseWakeLock();
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && streamingRef.current && lockedRef.current) {
        requestWakeLock();
        if (videoRef.current && streamRef.current) {
          videoRef.current.play().catch(() => {});
        }
      }
    };

    const onBeforeUnload = (e) => {
      if (streamingRef.current && lockedRef.current) {
        e.preventDefault();
        e.returnValue = 'Kamera sedang terkunci dan LIVE ke OBS. Yakin ingin menutup tab?';
        return e.returnValue;
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [streaming, locked]);

  const stopAllPeers = () => {
    peersRef.current.forEach((pc) => {
      try {
        pc.close();
      } catch {}
    });
    peersRef.current.clear();
    setViewerCount(0);
  };

  const cleanupLocalMedia = () => {
    stopAllPeers();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => {
        t.onended = null;
        t.stop();
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const stopCamera = (force = false) => {
    if (lockedRef.current && !force) return;
    manualStopRef.current = true;
    clearRetryTimer();
    setReconnecting(false);
    cleanupLocalMedia();
    releaseWakeLock();
    if (socket) {
      socket.emit('cam:unregister-sender', { slot: safeSlot });
    }
    setLocked(false);
    setStreaming(false);
  };

  const acquireCameraStream = async (deviceIdOverride) => {
    const audioConstraint = includeAudioRef.current
      ? selectedAudioRef.current
        ? {
            deviceId: { ideal: selectedAudioRef.current },
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          }
        : { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      : false;

    const attempts = [];
    if (deviceIdOverride) {
      attempts.push({
        video: {
          deviceId: { ideal: deviceIdOverride },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: audioConstraint
      });
    }
    attempts.push(
      { video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: audioConstraint },
      { video: true, audio: audioConstraint },
      { video: true, audio: false }
    );

    let lastErr = null;
    for (const constraints of attempts) {
      try {
        return await navigator.mediaDevices.getUserMedia(constraints);
      } catch (err) {
        lastErr = err;
        if (
          err?.name === 'NotAllowedError' ||
          err?.name === 'PermissionDeniedError' ||
          err?.name === 'NotReadableError' ||
          err?.name === 'TrackStartError'
        ) {
          throw err;
        }
      }
    }
    throw lastErr || new Error('Kamera tidak tersedia');
  };

  const formatCameraError = (err) => {
    const name = err?.name || '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return 'Izin kamera ditolak oleh browser. Klik ikon kamera/gembok di sebelah kiri address bar, pilih "Izinkan (Allow)", lalu coba hubungkan lagi.';
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return 'Kamera tidak ditemukan. Pastikan webcam sudah terpasang/aktif di perangkat ini, lalu klik tombol Refresh.';
    }
    if (name === 'NotReadableError' || name === 'TrackStartError') {
      return 'Kamera sedang dipakai oleh aplikasi atau tab lain (misalnya OBS, Zoom, atau tab kamera lain). Tutup penggunaan kamera di aplikasi lain lalu coba lagi.';
    }
    if (name === 'OverconstrainedError') {
      return 'Pengaturan resolusi/kamera yang dipilih tidak didukung. Coba pilih kamera lain dari daftar lalu hubungkan ulang.';
    }
    return `Gagal membuka kamera (${name || 'Error'}): ${err?.message || 'Unknown error'}.`;
  };

  const registerSenderWithServer = (lockState = true) => {
    if (!socket) return Promise.resolve({ ok: true });
    return new Promise((resolve) => {
      socket.emit('cam:register-sender', { slot: safeSlot, locked: lockState }, (res) => {
        resolve(res || { ok: true });
      });
    });
  };

  const scheduleAutoRecover = () => {
    clearRetryTimer();
    setReconnecting(true);
    retryTimerRef.current = setTimeout(() => {
      if (!manualStopRef.current && lockedRef.current) {
        startCamera(selectedDeviceRef.current, { autoLock: true, isRecover: true });
      }
    }, 1800);
  };

  const startCamera = async (
    deviceIdOverride = selectedDeviceRef.current,
    { autoLock = true, isRecover = false } = {}
  ) => {
    if (!isRecover) {
      setErrorMsg('');
    }
    manualStopRef.current = false;
    clearRetryTimer();
    cleanupLocalMedia();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setReconnecting(false);
      setErrorMsg(
        'Browser memblokir akses kamera karena halaman dibuka lewat HTTP LAN (bukan HTTPS/localhost). Buka lewat http://localhost:3000 di PC streaming, atau gunakan HTTPS / VDO.Ninja untuk kamera dari HP.'
      );
      return;
    }

    try {
      const stream = await acquireCameraStream(deviceIdOverride);
      streamRef.current = stream;

      const videoTrack = stream.getVideoTracks?.()[0];
      const activeTrackId = videoTrack?.getSettings?.()?.deviceId;
      if (activeTrackId) {
        setSelectedDeviceId(activeTrackId);
      }

      if (videoTrack) {
        videoTrack.onended = () => {
          if (!manualStopRef.current && lockedRef.current) {
            setErrorMsg('Sinyal kamera sempat terputus — sistem Lock sedang menyambungkan ulang otomatis...');
            scheduleAutoRecover();
          } else if (!manualStopRef.current) {
            setStreaming(false);
          }
        };
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }

      const regRes = await registerSenderWithServer(autoLock);
      if (regRes && regRes.ok === false) {
        cleanupLocalMedia();
        setStreaming(false);
        setLocked(false);
        setReconnecting(false);
        setErrorMsg(regRes.error || 'Slot kamera sedang dikunci perangkat lain.');
        return;
      }

      await loadDevices();
      setErrorMsg('');
      setReconnecting(false);
      setStreaming(true);
      setLocked(autoLock);
    } catch (err) {
      if (isRecover && lockedRef.current && !manualStopRef.current) {
        setErrorMsg(`${formatCameraError(err)} — mencoba sambung ulang otomatis...`);
        scheduleAutoRecover();
      } else {
        setReconnecting(false);
        setStreaming(false);
        setLocked(false);
        setErrorMsg(formatCameraError(err));
      }
    }
  };

  const toggleLock = () => {
    if (!streaming) return;
    const nextLocked = !locked;
    setLocked(nextLocked);
    if (socket) {
      socket.emit('cam:set-lock', { slot: safeSlot, locked: nextLocked });
    }
  };

  useEffect(() => {
    if (!socket || !streaming) return;

    const createOfferForWatcher = async ({ slot: s, watcherId }) => {
      if (s !== safeSlot || !watcherId || !streamRef.current) return;

      if (peersRef.current.has(watcherId)) {
        try {
          peersRef.current.get(watcherId).close();
        } catch {}
      }

      const rtcCfg = await getRtcConfig().catch(() => DEFAULT_RTC_CONFIG);
      const pc = new RTCPeerConnection(rtcCfg);
      peersRef.current.set(watcherId, pc);
      setViewerCount(peersRef.current.size);

      streamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, streamRef.current);
      });

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          socket.emit('cam:ice', {
            to: watcherId,
            slot: safeSlot,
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
          peersRef.current.delete(watcherId);
          setViewerCount(peersRef.current.size);
        }
      };

      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('cam:offer', {
          to: watcherId,
          slot: safeSlot,
          sdp: pc.localDescription
        });
      } catch (err) {
        console.warn('Offer creation failed:', err);
      }
    };

    const onAnswer = async ({ from, slot: s, sdp }) => {
      if (s !== safeSlot || !from || !sdp) return;
      const pc = peersRef.current.get(from);
      if (!pc) return;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      } catch {}
    };

    const onIce = async ({ from, slot: s, candidate }) => {
      if (s !== safeSlot || !from || !candidate) return;
      const pc = peersRef.current.get(from);
      if (!pc) return;
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {}
    };

    // Auto re-register camera on socket reconnect so network blips never drop the feed
    const onSocketReconnect = async () => {
      if (!streamingRef.current || !streamRef.current) return;
      if (authenticateSocket) {
        await authenticateSocket();
      }
      await registerSenderWithServer(lockedRef.current);
    };

    socket.on('cam:watcher-joined', createOfferForWatcher);
    socket.on('cam:answer', onAnswer);
    socket.on('cam:ice', onIce);
    socket.on('connect', onSocketReconnect);

    return () => {
      socket.off('cam:watcher-joined', createOfferForWatcher);
      socket.off('cam:answer', onAnswer);
      socket.off('cam:ice', onIce);
      socket.off('connect', onSocketReconnect);
    };
  }, [socket, streaming, safeSlot, authenticateSocket]);

  useEffect(() => {
    return () => {
      stopCamera(true);
    };
  }, []);

  return (
    <div className="relative min-h-screen bg-[#080a09] text-[#f3f3f1] flex flex-col items-center justify-center p-4 sm:p-6 overflow-hidden">
      {/* Subtle Ambient Emerald + Gold Top Glow */}
      <div
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[780px] h-[340px] rounded-full opacity-25 blur-3xl"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(37,196,113,0.35) 0%, rgba(212,182,117,0.16) 52%, transparent 75%)'
        }}
      />

      <div className="relative z-10 w-full max-w-3xl bg-[#0f1311] border border-white/[0.1] shadow-[0_28px_80px_rgba(0,0,0,0.85)] overflow-hidden">
        {/* Top Broadcast Bar */}
        <div className="px-5 py-4 bg-[#0b0e0c] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src="/brand/kg2-esports-logo.png"
              alt="KG2 Esports"
              className="w-9 h-9 object-contain shrink-0"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-[0.14em] border"
                  style={{
                    color: slotMeta.accent,
                    backgroundColor: `${slotMeta.accent}18`,
                    borderColor: `${slotMeta.accent}50`
                  }}
                >
                  {slotMeta.label}
                </span>
                {streaming ? (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-[#25c471]/20 border border-[#25c471]/50 text-[#4be392] font-mono text-[10px] font-bold uppercase">
                    <Radio className="w-3 h-3 animate-pulse" />
                    LIVE · {viewerCount} OBS
                  </span>
                ) : (
                  <span className="px-2 py-0.5 bg-white/[0.05] border border-white/10 text-white/50 font-mono text-[10px] font-bold uppercase">
                    STANDBY
                  </span>
                )}
                {streaming && locked && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#d4b675]/15 border border-[#d4b675]/45 text-[#d4b675] font-mono text-[10px] font-bold uppercase">
                    <Lock className="w-3 h-3" />
                    TERKUNCI {wakeLockActive ? '· ANTI-SLEEP' : ''}
                  </span>
                )}
                {reconnecting && (
                  <span className="px-2 py-0.5 bg-amber-500/20 border border-amber-400/45 text-amber-300 font-mono text-[10px] font-bold uppercase animate-pulse">
                    RECONNECTING...
                  </span>
                )}
              </div>
              <h1 className="text-base sm:text-lg font-bold tracking-[-0.015em] text-white truncate mt-1">
                {team?.name || slotMeta.usage}
              </h1>
            </div>
          </div>

          {streaming && locked ? (
            <span
              className="inline-flex items-center gap-1.5 font-mono text-[11px] text-white/45 bg-white/[0.03] border border-white/10 px-3 py-1.5 cursor-not-allowed"
              title="Buka kunci kamera terlebih dahulu untuk kembali ke Panel Operator"
            >
              <Lock className="w-3.5 h-3.5 text-[#d4b675]" />
              Tab Terkunci
            </span>
          ) : (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-white/70 hover:text-white bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 px-3.5 py-1.5 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Panel Operator
            </Link>
          )}
        </div>

        <div className="p-5 space-y-4">
          {/* Pro Broadcast Camera Viewfinder */}
          <div
            className={`relative w-full aspect-video bg-[#040605] overflow-hidden border-2 flex items-center justify-center transition-colors ${
              streaming ? 'border-[#25c471]/70' : 'border-white/[0.09]'
            }`}
          >
            {/* Subtle Viewfinder Corner Brackets */}
            <span className="pointer-events-none absolute top-2.5 left-2.5 z-10 w-4 h-4 border-t-2 border-l-2 border-white/30" />
            <span className="pointer-events-none absolute top-2.5 right-2.5 z-10 w-4 h-4 border-t-2 border-r-2 border-white/30" />
            <span className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 w-4 h-4 border-b-2 border-l-2 border-white/30" />
            <span className="pointer-events-none absolute bottom-2.5 right-2.5 z-10 w-4 h-4 border-b-2 border-r-2 border-white/30" />

            {/* Top-Left Live Tally Pill */}
            <div className="pointer-events-none absolute top-3.5 left-4 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 bg-black/75 border border-white/10 font-mono text-[10px] font-bold uppercase tracking-wider">
              <span
                className={`w-2 h-2 ${
                  streaming ? 'bg-[#25c471] animate-pulse' : 'bg-white/30'
                }`}
              />
              <span className={streaming ? 'text-[#4be392]' : 'text-white/55'}>
                {streaming ? 'ON AIR · STREAMING' : 'CAMERA OFF'}
              </span>
            </div>

            {/* Top-Right Status Micro Badges */}
            <div className="pointer-events-none absolute top-3.5 right-4 z-10 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase">
              {mirrored && (
                <span className="px-2 py-0.5 bg-black/75 border border-white/15 text-white/75">
                  MIRROR
                </span>
              )}
              <span
                className={`px-2 py-0.5 bg-black/75 border ${
                  includeAudio
                    ? 'border-[#25c471]/45 text-[#4be392]'
                    : 'border-white/10 text-white/40'
                }`}
              >
                {includeAudio ? 'MIC ON' : 'MIC MUTE'}
              </span>
            </div>

            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${mirrored ? '-scale-x-100' : ''}`}
            />

            {!streaming && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center bg-black/45">
                <div className="w-14 h-14 bg-white/[0.04] border border-white/10 flex items-center justify-center text-white/40">
                  <VideoOff className="w-7 h-7" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white/85">
                    Kamera Belum Aktif
                  </div>
                  <p className="text-xs text-white/45 mt-0.5">
                    Pilih perangkat kamera di bawah lalu klik <strong className="text-[#4be392]">Hubungkan &amp; Kunci Kamera</strong>.
                  </p>
                </div>
              </div>
            )}
          </div>

          {isInsecureLanHttp && (
            <div className="text-xs text-[#f5e3b0] bg-[#d4b675]/12 border border-[#d4b675]/45 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5 flex-1 min-w-[220px]">
                <div className="font-bold text-[#d4b675]">
                  Halaman dibuka lewat HTTP LAN — Browser memblokir kamera
                </div>
                <p className="text-[11px] text-white/70">
                  Pindah ke mode <strong>HTTPS (:3443)</strong> agar kamera bisa langsung diakses dari perangkat ini (jika muncul peringatan sertifikat, klik <em>Lanjutan → Lanjutkan</em>).
                </p>
              </div>
              <a
                href={httpsSwitchUrl}
                className="inline-flex items-center gap-1.5 bg-[#25c471] hover:bg-[#34d982] text-[#060807] font-extrabold text-xs px-4 py-2 shrink-0 transition"
              >
                Pindah ke HTTPS (:3443) →
              </a>
            </div>
          )}

          {errorMsg && !isInsecureLanHttp && (
            <div className="text-xs text-rose-300 bg-rose-500/12 border border-rose-500/35 p-3">
              {errorMsg}
            </div>
          )}

          {/* Row 1: Camera & Audio Device Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            {devices.length > 0 && (
              <select
                value={selectedDeviceId}
                disabled={streaming && locked}
                onChange={(e) => {
                  setSelectedDeviceId(e.target.value);
                  if (streaming && !locked) startCamera(e.target.value, { autoLock: false });
                }}
                title={
                  streaming && locked
                    ? 'Buka kunci terlebih dahulu untuk mengganti kamera'
                    : 'Pilih perangkat kamera'
                }
                className="sm:col-span-5 bg-[#080a09] border border-white/15 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-2 text-xs text-white focus:outline-none focus:border-[#25c471]"
              >
                {devices.map((d, i) => (
                  <option key={d.deviceId || `cam-${i}`} value={d.deviceId} className="bg-[#0f1311]">
                    {d.label || `Kamera ${i + 1}`}
                  </option>
                ))}
              </select>
            )}

            <div className="sm:col-span-7 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={streaming && locked}
                onClick={() => {
                  const next = !includeAudio;
                  setIncludeAudio(next);
                  includeAudioRef.current = next;
                  if (streaming && !locked) {
                    startCamera(selectedDeviceId, { autoLock: false });
                  }
                }}
                title="Aktifkan hanya jika perangkat ini mengirim suara mic ke OBS"
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 border disabled:opacity-45 transition ${
                  includeAudio
                    ? 'bg-[#12a859]/20 border-[#25c471]/50 text-[#4be392]'
                    : 'bg-[#080a09] hover:bg-white/[0.06] border-white/15 text-white/65'
                }`}
              >
                {includeAudio ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                {includeAudio ? 'Mic: Kirim' : 'Mic: Off'}
              </button>

              {includeAudio && audioDevices.length > 0 && (
                <select
                  value={selectedAudioId}
                  disabled={streaming && locked}
                  onChange={(e) => {
                    setSelectedAudioId(e.target.value);
                    selectedAudioRef.current = e.target.value;
                    if (streaming && !locked) {
                      startCamera(selectedDeviceId, { autoLock: false });
                    }
                  }}
                  className="flex-1 min-w-[140px] bg-[#080a09] border border-white/15 disabled:opacity-45 px-3 py-2 text-xs text-white focus:outline-none focus:border-[#25c471]"
                >
                  {audioDevices.map((d, i) => (
                    <option
                      key={d.deviceId || `mic-${i}`}
                      value={d.deviceId}
                      className="bg-[#0f1311]"
                    >
                      {d.label || `Mikrofon ${i + 1}`}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={() => setMirrored((v) => !v)}
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 border transition ${
                  mirrored
                    ? 'bg-[#d4b675]/15 border-[#d4b675]/45 text-[#d4b675]'
                    : 'bg-[#080a09] hover:bg-white/[0.06] border-white/15 text-white/70'
                }`}
              >
                <FlipHorizontal className="w-3.5 h-3.5" />
                Mirror
              </button>

              <button
                type="button"
                onClick={loadDevices}
                disabled={streaming && locked}
                className="p-2 bg-[#080a09] hover:bg-white/[0.06] border border-white/15 disabled:opacity-40 text-white/70 hover:text-white transition"
                title="Refresh daftar kamera"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Row 2: Primary Connect / Lock / Disconnect Action Bar */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {!streaming ? (
              <button
                type="button"
                disabled={!connected}
                onClick={() => startCamera(selectedDeviceId, { autoLock: true })}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#25c471] hover:bg-[#34d982] disabled:opacity-45 text-[#060807] font-mono text-xs font-black uppercase tracking-wider px-5 py-3 transition"
              >
                <Video className="w-4 h-4" />
                {connected ? 'Hubungkan & Kunci Kamera ke OBS' : 'Menghubungkan ke Server...'}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={toggleLock}
                  className={`flex-1 inline-flex items-center justify-center gap-2 font-mono text-xs font-bold uppercase tracking-wider px-4 py-3 border transition ${
                    locked
                      ? 'bg-[#d4b675]/20 hover:bg-[#d4b675]/30 border-[#d4b675]/55 text-[#f0dca4]'
                      : 'bg-white/[0.05] hover:bg-white/[0.1] border-white/15 text-white'
                  }`}
                >
                  {locked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  {locked ? 'Buka Kunci Kamera' : 'Kunci Kamera'}
                </button>

                <button
                  type="button"
                  disabled={locked}
                  onClick={() => stopCamera(false)}
                  title={
                    locked
                      ? 'Klik "Buka Kunci" terlebih dahulu sebelum memutus kamera'
                      : 'Putuskan kamera dari OBS'
                  }
                  className="inline-flex items-center justify-center gap-2 bg-rose-500/20 hover:bg-rose-500/35 disabled:opacity-30 disabled:cursor-not-allowed border border-rose-400/45 text-rose-200 font-mono text-xs font-bold uppercase tracking-wider px-5 py-3 transition"
                >
                  <VideoOff className="w-4 h-4" />
                  {locked ? 'Terkunci' : 'Putuskan'}
                </button>
              </>
            )}
          </div>

          {/* Anti-Sleep & Lock Info Footer */}
          <div className="flex items-start gap-2.5 text-[11px] text-white/55 bg-[#080a09] border border-white/[0.07] p-3 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-[#25c471] shrink-0 mt-0.5" />
            <p>
              Saat <strong className="text-white/85">Kunci Kamera</strong> aktif: tombol putus, ganti kamera, dan keluar tab dikunci, layar dijaga tetap menyala (<em>Wake Lock</em>), slot tidak bisa ditimpa perangkat lain, dan sinyal otomatis menyambung ulang jika jaringan berkedip.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
