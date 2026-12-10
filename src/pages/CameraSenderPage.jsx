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

const RTC_CONFIG = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
};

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

      const pc = new RTCPeerConnection(RTC_CONFIG);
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
    <div className="min-h-screen bg-[#0c0905] text-slate-100 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-slate-900/90 border border-amber-500/30 rounded-2xl p-5 space-y-4 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase border"
                style={{
                  color: slotMeta.accent,
                  backgroundColor: `${slotMeta.accent}22`,
                  borderColor: `${slotMeta.accent}55`
                }}
              >
                {slotMeta.label}
              </span>
              {streaming && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                  <Radio className="w-3 h-3 animate-pulse" />
                  LIVE KE OBS ({viewerCount} penerima)
                </span>
              )}
              {streaming && locked && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-bold">
                  <Lock className="w-3 h-3" />
                  TERKUNCI {wakeLockActive ? '· ANTI-SLEEP' : ''}
                </span>
              )}
              {reconnecting && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold animate-pulse">
                  MENYAMBUNG ULANG...
                </span>
              )}
            </div>
            <h1 className="text-lg font-bold text-white mt-1">
              {team?.name || slotMeta.usage}
            </h1>
          </div>

          {streaming && locked ? (
            <span
              className="inline-flex items-center gap-1.5 text-xs text-slate-500 bg-slate-800/60 border border-slate-700/60 px-3 py-1.5 rounded-lg cursor-not-allowed"
              title="Buka kunci kamera terlebih dahulu untuk kembali ke Panel Operator"
            >
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              Tab Terkunci
            </span>
          ) : (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white bg-slate-800 px-3 py-1.5 rounded-lg"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Panel Operator
            </Link>
          )}
        </div>

        {/* Live Video Preview */}
        <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover ${mirrored ? '-scale-x-100' : ''}`}
          />
          {!streaming && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 gap-2">
              <VideoOff className="w-10 h-10" />
              <span className="text-xs">Kamera belum aktif. Klik "Hubungkan & Kunci Kamera" di bawah.</span>
            </div>
          )}
        </div>

        {isInsecureLanHttp && (
          <div className="text-xs text-amber-200 bg-amber-500/15 border border-amber-500/40 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 flex-1 min-w-[220px]">
              <div className="font-bold text-amber-300">
                Halaman dibuka lewat HTTP LAN — Browser memblokir kamera
              </div>
              <p className="text-[11px] text-amber-100/80">
                Pindah ke mode <strong>HTTPS (:3443)</strong> agar kamera bisa langsung diakses dari perangkat ini (jika muncul peringatan sertifikat, klik <em>Lanjutan → Lanjutkan</em>).
              </p>
            </div>
            <a
              href={httpsSwitchUrl}
              className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs px-4 py-2 rounded-xl shrink-0 transition"
            >
              Pindah ke HTTPS (:3443) →
            </a>
          </div>
        )}

        {errorMsg && !isInsecureLanHttp && (
          <div className="text-xs text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-xl p-3">
            {errorMsg}
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {devices.length > 0 && (
            <select
              value={selectedDeviceId}
              disabled={streaming && locked}
              onChange={(e) => {
                setSelectedDeviceId(e.target.value);
                if (streaming && !locked) startCamera(e.target.value, { autoLock: false });
              }}
              title={streaming && locked ? 'Buka kunci terlebih dahulu untuk mengganti kamera' : 'Pilih perangkat kamera'}
              className="flex-1 min-w-[200px] bg-slate-950 border border-slate-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl px-3 py-2 text-xs text-white"
            >
              {devices.map((d, i) => (
                <option key={d.deviceId || `cam-${i}`} value={d.deviceId}>
                  {d.label || `Kamera ${i + 1}`}
                </option>
              ))}
            </select>
          )}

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
            title="Default OFF agar aman dengan OBS Audio Mixer. Aktifkan hanya jika perangkat ini juga mengirim suara mic ke Stream Deck."
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl border disabled:opacity-45 transition ${
              includeAudio
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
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
              className="min-w-[160px] bg-slate-950 border border-slate-700 disabled:opacity-50 rounded-xl px-3 py-2 text-xs text-white"
            >
              {audioDevices.map((d, i) => (
                <option key={d.deviceId || `mic-${i}`} value={d.deviceId}>
                  {d.label || `Mikrofon ${i + 1}`}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => setMirrored((v) => !v)}
            className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-3 py-2 rounded-xl"
          >
            <FlipHorizontal className="w-3.5 h-3.5" />
            Mirror
          </button>

          <button
            type="button"
            onClick={loadDevices}
            disabled={streaming && locked}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-300"
            title="Refresh daftar kamera"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {!streaming ? (
            <button
              type="button"
              disabled={!connected}
              onClick={() => startCamera(selectedDeviceId, { autoLock: true })}
              className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold px-5 py-2.5 rounded-xl transition"
            >
              <Video className="w-4 h-4" />
              Hubungkan &amp; Kunci Kamera
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={toggleLock}
                className={`inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2.5 rounded-xl border transition ${
                  locked
                    ? 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-500/50 text-amber-300'
                    : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                }`}
              >
                {locked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                {locked ? 'Buka Kunci' : 'Kunci Kamera'}
              </button>

              <button
                type="button"
                disabled={locked}
                onClick={() => stopCamera(false)}
                title={locked ? 'Klik "Buka Kunci" terlebih dahulu sebelum memutus kamera' : 'Putuskan kamera dari OBS'}
                className="inline-flex items-center gap-2 bg-rose-600 hover:bg-rose-500 disabled:opacity-35 disabled:cursor-not-allowed text-white text-xs font-extrabold px-4 py-2.5 rounded-xl transition"
              >
                <VideoOff className="w-4 h-4" />
                {locked ? 'Terkunci' : 'Putuskan'}
              </button>
            </>
          )}
        </div>

        <div className="flex items-start gap-2 text-[11px] text-slate-400 bg-black/35 border border-slate-800/80 rounded-xl p-3">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <p>
            Saat <strong>Kunci Kamera</strong> aktif: tombol putus, ganti kamera, dan keluar tab dikunci, layar dijaga agar tidak tidur (<em>Wake Lock</em>), slot kamera tidak bisa ditimpa perangkat lain, dan sinyal otomatis menyambung ulang jika jaringan/kamera sempat kedip.
          </p>
        </div>
      </div>
    </div>
  );
}
