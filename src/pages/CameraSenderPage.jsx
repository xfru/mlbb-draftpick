import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Video,
  VideoOff,
  RefreshCw,
  FlipHorizontal,
  FlipVertical,
  RotateCw,
  ZoomIn,
  Sun,
  Grid3X3,
  Flashlight,
  RotateCcw,
  ArrowLeft,
  Radio,
  Lock,
  Unlock,
  ShieldCheck,
  Mic,
  MicOff,
  SlidersHorizontal,
  Headphones,
  Sparkles,
  Tv,
  Volume2,
  VolumeX,
  Users
} from 'lucide-react';
import { useDraft } from '../context/DraftContext.jsx';
import AdminLoginGate from '../components/AdminLoginGate.jsx';
import ThemeButton from '../components/ThemeButton.jsx';
import OverlayCanvas from '../components/OverlayCanvas.jsx';
import {
  CAMERA_SLOTS,
  CAMERA_SLOT_MAP,
  getCameraSlotConfig,
  buildCameraMediaStyle
} from '../constants/cameras.js';
import { getRtcConfigSync } from '../utils/rtcConfig.js';
import { subscribeCameraStream, setLocalPublishedStream } from '../utils/webrtcPool.js';
import { applyTrackContentHints, applyBroadcastSenderQuality } from '../utils/webrtcQuality.js';
import { AUDIO_PRESETS, createBroadcastAudioChain } from '../utils/audioProcessor.js';
import { SHARED_CAMERA_SLOTS } from '../utils/cameraLinks.js';
import { adminFetch } from '../utils/adminAuth.js';

const DEFAULT_PARTNER_MAP = {
  caster1: 'caster2',
  caster2: 'caster1',
  blue: 'red',
  red: 'blue',
  casterFull: 'caster1',
  audience: 'casterFull',
  breakCam: 'casterFull',
  draftCam: 'casterFull'
};

const OBS_SCENE_NAMES = {
  'brand-splash': 'K0 · KG2 Showcase',
  'ff-soon': 'K0B · FF Coming Soon',
  opening: 'K1/K2/K3 · Opening / Countdown',
  schedule: 'K4 · Match Schedule',
  'next-match': 'K4B · Jadwal Next',
  vs: 'K5 · Match VS',
  draft: 'K6 · Draft Pick',
  lineup: 'K7/K8/K9 · Lineup',
  'ingame-clean': 'K10 · Header In-Game',
  ingame: 'K11 · Header + Tim',
  'ingame-caster': 'K11B · Header + Caster',
  fullcam: 'K12/K13 · UI Caster',
  audience: 'K14 · Penonton',
  'tech-pause': 'K15 · Tech Pause',
  brb: 'K16 · Break / BRB',
  victory: 'K17 · Victory',
  mvp: 'K18 · MVP Match',
  'break-score': 'K19/K20/K21 · Skor Jeda',
  standings: 'K22 · Klasemen',
  bracket: 'K23 · Bracket',
  draw: 'K24 · Undian Live',
  champion: 'K25 · Champion #1',
  closing: 'K26 · Closing'
};

const QUALITY_PRESETS = {
  '720p30': { label: '720p HD · 30fps', width: 1280, height: 720, fps: 30 },
  '1080p30': { label: '1080p Full HD · 30fps', width: 1920, height: 1080, fps: 30 },
  '720p60': { label: '720p Smooth · 60fps', width: 1280, height: 720, fps: 60 },
  '480p30': { label: '480p Hemat Kuota · 30fps', width: 854, height: 480, fps: 30 }
};

const COLOR_PRESETS = [
  { id: 'normal', label: 'Normal', brightness: 100, contrast: 100, saturate: 100 },
  { id: 'bright', label: 'Terang (Indoor)', brightness: 120, contrast: 106, saturate: 108 },
  { id: 'vivid', label: 'Vivid Broadcast', brightness: 106, contrast: 116, saturate: 125 },
  { id: 'warm', label: 'Stage Crisp', brightness: 112, contrast: 112, saturate: 114 }
];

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
  const navigate = useNavigate();
  const safeSlot = CAMERA_SLOT_MAP[slot] ? slot : 'blue';
  const tournamentOnly = new URLSearchParams(window.location.search).has('tournamentId') &&
    !new URLSearchParams(window.location.search).has('matchId');
  const slotMeta = CAMERA_SLOT_MAP[safeSlot];
  const { socket, state, heroMap, clockOffset, camStatus, connected, authenticateSocket, overlayTarget, emit } = useDraft();
  const cameraParams = new URLSearchParams(window.location.search);
  const followsMainOutput = !cameraParams.has('tournamentId') && !cameraParams.has('matchId');
  const [httpsPort, setHttpsPort] = useState(3443);
  useEffect(() => {
    adminFetch('/api/network').then((response) => response.ok ? response.json() : null)
      .then((network) => { if (network?.httpsPort) setHttpsPort(network.httpsPort); })
      .catch(() => {});
  }, []);

  // Default OFF so camera devices dedicate 100% CPU & Wi-Fi bandwidth to smooth video encoding
  const [showOverlayMonitor, setShowOverlayMonitor] = useState(false);
  const [adminTheme, setAdminTheme] = useState(() => {
    try {
      return window.localStorage.getItem('kg2_admin_theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const toggleAdminTheme = () => {
    setAdminTheme((cur) => {
      const next = cur === 'dark' ? 'light' : 'dark';
      try { window.localStorage.setItem('kg2_admin_theme', next); } catch { /* ignore */ }
      return next;
    });
  };
  const [swapMainStage, setSwapMainStage] = useState(false); // false: Camera Big Left + OBS Right | true: OBS Big Left + Camera Right
  const [rightTab, setRightTab] = useState('monitor'); // 'monitor' | 'audio' | 'camera'
  const [gameplayAudioOn, setGameplayAudioOn] = useState(false);
  const [gameplayVolume, setGameplayVolume] = useState(0.65);
  const [partnerSlot, setPartnerSlot] = useState(DEFAULT_PARTNER_MAP[safeSlot] || 'caster2');
  const [intercomAudioOn, setIntercomAudioOn] = useState(false);
  const [intercomVolume, setIntercomVolume] = useState(0.85);
  const [intercomShowVideo, setIntercomShowVideo] = useState(true);
  const [partnerHasStream, setPartnerHasStream] = useState(false);
  const [partnerAutoplayBlocked, setPartnerAutoplayBlocked] = useState(false);
  const partnerVideoRef = useRef(null);
  const partnerStreamRef = useRef(null);
  const intercomAudioOnRef = useRef(false);
  const intercomVolumeRef = useRef(0.85);

  useEffect(() => {
    intercomAudioOnRef.current = intercomAudioOn;
    intercomVolumeRef.current = intercomVolume;
  }, [intercomAudioOn, intercomVolume]);

  useEffect(() => {
    setPartnerSlot(DEFAULT_PARTNER_MAP[safeSlot] || 'caster2');
  }, [safeSlot]);

  const playPartnerVideoSafe = (unmuteNow = intercomAudioOnRef.current) => {
    const vid = partnerVideoRef.current;
    if (!vid) return;
    if (partnerStreamRef.current && vid.srcObject !== partnerStreamRef.current) {
      vid.srcObject = partnerStreamRef.current;
    }
    vid.muted = !unmuteNow;
    vid.volume = Math.max(0, Math.min(1, intercomVolumeRef.current));
    const p = vid.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        setPartnerAutoplayBlocked(false);
      }).catch(() => {
        // Mobile Chrome/Safari fallback: start muted so video renders, show tap button if unmuted blocked
        vid.muted = true;
        vid.play()
          .then(() => {
            if (unmuteNow) setPartnerAutoplayBlocked(true);
          })
          .catch(() => {
            setPartnerAutoplayBlocked(true);
          });
      });
    }
  };

  // Subscribe to Partner Camera WebRTC stream (stays warm while partner is online — 0ms instant audio/video on HP!)
  useEffect(() => {
    const partnerOnline = Boolean(camStatus?.[partnerSlot]);
    if (!socket || !partnerSlot || partnerSlot === safeSlot || !partnerOnline) {
      partnerStreamRef.current = null;
      if (partnerVideoRef.current) {
        partnerVideoRef.current.srcObject = null;
      }
      setPartnerHasStream(false);
      setPartnerAutoplayBlocked(false);
      return;
    }

    const unsubscribe = subscribeCameraStream(socket, partnerSlot, (stream) => {
      partnerStreamRef.current = stream || null;
      const vid = partnerVideoRef.current;
      if (!stream) {
        if (vid) vid.srcObject = null;
        setPartnerHasStream(false);
        setPartnerAutoplayBlocked(false);
        return;
      }
      if (vid) {
        if (vid.srcObject !== stream) {
          vid.srcObject = stream;
        }
        playPartnerVideoSafe(intercomAudioOnRef.current);
      }
      setPartnerHasStream(true);
    });

    return () => {
      unsubscribe();
      partnerStreamRef.current = null;
      if (partnerVideoRef.current) {
        partnerVideoRef.current.srcObject = null;
      }
      setPartnerHasStream(false);
    };
  }, [socket, safeSlot, partnerSlot, camStatus?.[partnerSlot]]);

  useEffect(() => {
    if (partnerHasStream) {
      playPartnerVideoSafe(intercomAudioOn);
    }
  }, [intercomAudioOn, intercomVolume, intercomShowVideo, partnerHasStream]);

  const prefsKey = `kg2_cam_prefs_${safeSlot}`;
  const loadSavedPrefs = () => {
    try {
      const raw = window.localStorage.getItem(prefsKey);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  };
  const savedPrefs = useMemo(loadSavedPrefs, [prefsKey]);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const outboundStreamRef = useRef(null);
  const audioChainRef = useRef(null);
  const peersRef = useRef(new Map());
  const wakeLockRef = useRef(null);
  const retryTimerRef = useRef(null);
  const manualStopRef = useRef(false);
  const lockedRef = useRef(false);
  const streamingRef = useRef(false);
  const selectedDeviceRef = useRef(savedPrefs.selectedDeviceId || '');
  const includeAudioRef = useRef(savedPrefs.includeAudio !== false);
  const selectedAudioRef = useRef(savedPrefs.selectedAudioId || '');
  const qualityPresetRef = useRef(savedPrefs.qualityPreset || '720p30');

  const [devices, setDevices] = useState([]);
  const [audioDevices, setAudioDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState(savedPrefs.selectedDeviceId || '');
  const [selectedAudioId, setSelectedAudioId] = useState(savedPrefs.selectedAudioId || '');
  const [includeAudio, setIncludeAudio] = useState(savedPrefs.includeAudio !== false);
  const [qualityPreset, setQualityPreset] = useState(savedPrefs.qualityPreset || '720p30');
  const [audioPreset, setAudioPreset] = useState(savedPrefs.audioPreset || 'caster-pro');
  const [micGain, setMicGain] = useState(
    Number(savedPrefs.micGain) || AUDIO_PRESETS[savedPrefs.audioPreset || 'caster-pro']?.gainPct || 125
  );
  const [gateThreshold, setGateThreshold] = useState(
    savedPrefs.gateThreshold !== undefined
      ? Number(savedPrefs.gateThreshold)
      : AUDIO_PRESETS[savedPrefs.audioPreset || 'caster-pro']?.gateThreshold ?? 14
  );
  const [instantMuted, setInstantMuted] = useState(false);
  const [selfMonitor, setSelfMonitor] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [registeredScope, setRegisteredScope] = useState(null);
  const [locked, setLocked] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const reconnectSenderRef = useRef(null);
  const overlayTargetRef = useRef(overlayTarget);
  const scopeReconnectKeyRef = useRef('');
  useEffect(() => { overlayTargetRef.current = overlayTarget; }, [overlayTarget]);
  const registeredForCurrentMatch = Boolean(registeredScope &&
    (!followsMainOutput || !overlayTarget?.matchId ||
      (registeredScope.tournamentId === overlayTarget.tournamentId && registeredScope.matchId === overlayTarget.matchId)));
  const isCameraLive = streaming && !reconnecting && registeredForCurrentMatch && Boolean(camStatus?.[safeSlot]);
  useEffect(() => {
    if (!followsMainOutput || !streaming || !overlayTarget?.matchId || !socket?.connected) return undefined;
    if (registeredForCurrentMatch) {
      scopeReconnectKeyRef.current = '';
      return undefined;
    }
    const key = `${overlayTarget.tournamentId}:${overlayTarget.matchId}`;
    if (scopeReconnectKeyRef.current === key) return undefined;
    const timer = setTimeout(() => {
      if (!streamingRef.current || !socket.connected) return;
      scopeReconnectKeyRef.current = key;
      setReconnecting(true);
      socket.disconnect().connect();
    }, 1200);
    return () => clearTimeout(timer);
  }, [followsMainOutput, streaming, socket, overlayTarget?.tournamentId, overlayTarget?.matchId, registeredForCurrentMatch]);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [showGrid, setShowGrid] = useState(Boolean(savedPrefs.showGrid));
  const [showColorPanel, setShowColorPanel] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [gateOpen, setGateOpen] = useState(true);
  const [micClipping, setMicClipping] = useState(false);
  const [viewerCount, setViewerCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  // Re-attach local camera stream whenever Main Stage swaps between Left & Right-Bottom Dock
  useEffect(() => {
    if (streaming && streamRef.current && videoRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
      }
      videoRef.current.play().catch(() => { });
    }
  }, [swapMainStage, showOverlayMonitor, streaming]);

  // Auto-save device & audio preferences per slot
  useEffect(() => {
    try {
      window.localStorage.setItem(
        prefsKey,
        JSON.stringify({
          selectedDeviceId,
          selectedAudioId,
          includeAudio,
          qualityPreset,
          audioPreset,
          micGain,
          gateThreshold,
          showGrid
        })
      );
    } catch { }
  }, [
    prefsKey,
    selectedDeviceId,
    selectedAudioId,
    includeAudio,
    qualityPreset,
    audioPreset,
    micGain,
    gateThreshold,
    showGrid
  ]);

  // Real-time DSP & direct-track mute sync without restarting camera
  useEffect(() => {
    streamRef.current?.getAudioTracks?.().forEach((t) => {
      t.enabled = !instantMuted;
    });
    outboundStreamRef.current?.getAudioTracks?.().forEach((t) => {
      t.enabled = !instantMuted;
    });
    if (!audioChainRef.current) return;
    const presetObj = AUDIO_PRESETS[audioPreset] || AUDIO_PRESETS['caster-pro'];
    audioChainRef.current.updateOptions({
      ...presetObj,
      gainPct: micGain,
      gateThreshold,
      muted: instantMuted,
      monitor: selfMonitor
    });
  }, [audioPreset, micGain, gateThreshold, instantMuted, selfMonitor]);

  // Keyboard shortcut: press M to toggle Instant Mute / Cough button
  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key.toLowerCase() === 'm' && !e.ctrlKey && !e.altKey && !e.metaKey && streaming) {
        e.preventDefault();
        setInstantMuted((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [streaming]);

  // Auto Tally Light: 100% accurate check against real OverlayCanvas activeScene IDs
  const activeObsScene = state?.broadcast?.activeScene || 'draft';
  const activeObsSceneLabel =
    activeObsScene === 'fullcam'
      ? state?.broadcast?.fullCamLayout === 'single'
        ? 'K13 · Caster Full'
        : 'K12 · UI Caster (2)'
      : OBS_SCENE_NAMES[activeObsScene] || activeObsScene.toUpperCase();

  const isOnAirInObs = useMemo(() => {
    const b = state?.broadcast;
    if (!b) return false;
    const sc = b.activeScene;
    if (sc === 'ingame') return safeSlot === 'blue' || safeSlot === 'red';
    if (sc === 'ingame-caster') {
      const cSlot = b.ingame?.casterCamSlot || 'casterFull';
      if (cSlot === 'dual') return safeSlot === 'caster1' || safeSlot === 'caster2';
      return safeSlot === cSlot;
    }
    if (sc === 'fullcam') {
      if (b.fullCamLayout === 'single') return safeSlot === 'casterFull';
      return safeSlot === 'caster1' || safeSlot === 'caster2';
    }
    if (sc === 'audience') return safeSlot === 'audience';
    if (sc === 'break-score') {
      const layout = b.breakScore?.layout || 'bottom-center';
      if (layout === 'bottom-center-caster') {
        return safeSlot === 'casterFull' || safeSlot === 'breakCam';
      }
      const bgSlot = b.breakBgCamSlot || 'breakCam';
      if (bgSlot === 'dual-teams') return safeSlot === 'blue' || safeSlot === 'red';
      if (bgSlot === 'dual-casters') return safeSlot === 'caster1' || safeSlot === 'caster2';
      return safeSlot === bgSlot || safeSlot === 'breakCam';
    }
    if (sc === 'draft') {
      const bgSlot = b.draftBgCamSlot || 'none';
      if (bgSlot === 'dual-teams') return safeSlot === 'blue' || safeSlot === 'red';
      if (bgSlot === 'dual-casters') return safeSlot === 'caster1' || safeSlot === 'caster2';
      return safeSlot === bgSlot;
    }
    return false;
  }, [state?.broadcast, safeSlot]);

  const slotCfg = getCameraSlotConfig(state?.broadcast, safeSlot);
  const mediaStyle = buildCameraMediaStyle(slotCfg);
  const mirrored = Boolean(slotCfg.mirror);
  const flippedY = Boolean(slotCfg.flipY);
  const rotation = Number(slotCfg.rotate) || 0;
  const zoom = Number(slotCfg.zoom) || 1;
  const brightness = Number(slotCfg.brightness ?? 100);
  const contrast = Number(slotCfg.contrast ?? 100);
  const saturate = Number(slotCfg.saturate ?? 100);

  const updateSlotFx = (patch) => {
    emit('broadcast:update', {
      cameras: {
        [safeSlot]: patch
      }
    });
  };

  const resetAllFx = () => {
    updateSlotFx({
      mirror: false,
      flipY: false,
      rotate: 0,
      zoom: 1,
      brightness: 100,
      contrast: 100,
      saturate: 100
    });
  };

  const applyAudioPreset = (presetId) => {
    const p = AUDIO_PRESETS[presetId] || AUDIO_PRESETS['caster-pro'];
    setAudioPreset(p.id);
    setMicGain(p.gainPct);
    setGateThreshold(p.gateThreshold);
  };

  useEffect(() => {
    qualityPresetRef.current = qualityPreset;
  }, [qualityPreset]);

  const team = safeSlot === 'blue' || safeSlot === 'red' ? state?.teams?.[safeSlot] : null;
  const isInsecureLanHttp =
    typeof window !== 'undefined' &&
    window.location.protocol === 'http:' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1';
  const httpsSwitchUrl = isInsecureLanHttp
    ? `https://${window.location.hostname}:${httpsPort}${window.location.pathname}${window.location.search}`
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
      } catch { }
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
    } catch { }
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
          videoRef.current.play().catch(() => { });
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
      } catch { }
    });
    peersRef.current.clear();
    setViewerCount(0);
  };

  const cleanupLocalMedia = () => {
    stopAllPeers();
    setLocalPublishedStream(safeSlot, null);
    if (audioChainRef.current) {
      audioChainRef.current.destroy();
      audioChainRef.current = null;
    }
    outboundStreamRef.current = null;
    setMicLevel(0);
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
    setRegisteredScope(null);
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

    const q = QUALITY_PRESETS[qualityPresetRef.current] || QUALITY_PRESETS['720p30'];
    const attempts = [];
    if (deviceIdOverride) {
      attempts.push({
        video: {
          deviceId: { ideal: deviceIdOverride },
          width: { ideal: q.width },
          height: { ideal: q.height },
          frameRate: { ideal: q.fps }
        },
        audio: audioConstraint
      });
    }
    attempts.push(
      {
        video: { width: { ideal: q.width }, height: { ideal: q.height }, frameRate: { ideal: q.fps } },
        audio: audioConstraint
      },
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
    if (!socket) return Promise.resolve({ ok: false, error: 'Koneksi server terputus.' });
    return new Promise((resolve) => {
      socket.timeout(5000).emit('cam:register-sender', { slot: safeSlot, locked: lockState }, (error, res) =>
        resolve(error ? { ok: false, error: 'Server kamera tidak merespons.' } : res || { ok: false }));
    });
  };

  const scheduleAutoRecover = () => {
    clearRetryTimer();
    setReconnecting(true);
    retryTimerRef.current = setTimeout(() => {
      if (!manualStopRef.current) {
        startCamera(selectedDeviceRef.current, { autoLock: lockedRef.current, isRecover: true });
      }
    }, 1500);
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

      // Build Broadcast Audio DSP chain (HPF + Clarity EQ + Noise Gate + Compressor + Preamp)
      const presetObj = AUDIO_PRESETS[audioPreset] || AUDIO_PRESETS['caster-pro'];
      const chain = createBroadcastAudioChain(
        stream,
        {
          ...presetObj,
          gainPct: micGain,
          gateThreshold,
          muted: instantMuted,
          monitor: selfMonitor
        },
        ({ level, gateOpen: gOpen, clipping }) => {
          setMicLevel(level);
          setGateOpen(gOpen);
          setMicClipping(clipping);
        }
      );
      audioChainRef.current = chain;

      // Outbound WebRTC stream:
      // - In 'raw' preset (or if DSP AudioContext is unavailable), send direct raw mic track for 100% reliability!
      // - Otherwise send DSP-processed track (ensuring track is enabled).
      const outTracks = [...stream.getVideoTracks()];
      const rawAudioTracks = stream.getAudioTracks();
      rawAudioTracks.forEach((t) => {
        t.enabled = !instantMuted;
      });
      if (audioPreset !== 'raw' && chain?.outputTrack) {
        chain.outputTrack.enabled = !instantMuted;
        outTracks.push(chain.outputTrack);
      } else if (rawAudioTracks.length > 0) {
        outTracks.push(rawAudioTracks[0]);
      }
      outboundStreamRef.current = new MediaStream(outTracks);
      applyTrackContentHints(outboundStreamRef.current, { isGameplay: false });
      setLocalPublishedStream(safeSlot, stream);

      const videoTrack = stream.getVideoTracks?.()[0];
      const activeTrackId = videoTrack?.getSettings?.()?.deviceId;
      if (activeTrackId) {
        setSelectedDeviceId(activeTrackId);
      }
      try {
        const caps = videoTrack?.getCapabilities?.();
        setTorchSupported(Boolean(caps?.torch));
        setTorchOn(false);
      } catch {
        setTorchSupported(false);
        setTorchOn(false);
      }

      if (videoTrack) {
        videoTrack.onended = () => {
          if (!manualStopRef.current) {
            setErrorMsg('Sinyal kamera sempat terputus — menyambungkan ulang otomatis...');
            scheduleAutoRecover();
          }
        };
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => { });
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
      setRegisteredScope(regRes?.scope || null);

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
    if (!socket) return;

    const pendingIceMap = new Map();
    if (streamingRef.current) {
      setRegisteredScope(null);
      setReconnecting(true);
    }
    let registrationRetryTimer = null;
    let registrationRetries = 0;

    const createOfferForWatcher = async ({ slot: s, watcherId }) => {
      const sendStream = outboundStreamRef.current || streamRef.current;
      if (s !== safeSlot || !watcherId || !sendStream) return;

      if (peersRef.current.has(watcherId)) {
        try {
          peersRef.current.get(watcherId).close();
        } catch { }
      }
      pendingIceMap.set(watcherId, []);

      const pc = new RTCPeerConnection(getRtcConfigSync());
      peersRef.current.set(watcherId, pc);
      setViewerCount(peersRef.current.size);

      sendStream.getTracks().forEach((track) => {
        pc.addTrack(track, sendStream);
      });
      const targetFps = QUALITY_PRESETS[qualityPresetRef.current]?.fps || 30;
      const applyQuality = () =>
        applyBroadcastSenderQuality(pc, {
          isGameplay: false,
          watcherCount: peersRef.current.size,
          maxFramerate: targetFps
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
          // CRITICAL: Only delete if THIS exact pc is still the active one for watcherId!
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
        const queued = pendingIceMap.get(from) || [];
        pendingIceMap.set(from, []);
        for (const cand of queued) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(cand));
          } catch { }
        }
      } catch { }
    };

    const onIce = async ({ from, slot: s, candidate }) => {
      if (s !== safeSlot || !from || !candidate) return;
      const pc = peersRef.current.get(from);
      if (!pc || !pc.remoteDescription) {
        const list = pendingIceMap.get(from) || [];
        list.push(candidate);
        pendingIceMap.set(from, list);
        return;
      }
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch { }
    };

    // Auto re-register camera on socket reconnect so network blips never drop the feed
    const onSocketReconnect = async () => {
      if (!socket.connected || !streamingRef.current || !streamRef.current) return;
      setReconnecting(true);
      stopAllPeers();
      if (authenticateSocket) {
        const auth = await authenticateSocket();
        if (!auth?.ok) {
          setErrorMsg('Sesi Admin kamera tidak aktif. Masuk kembali agar kamera tersambung.');
          return;
        }
      }
      const result = await registerSenderWithServer(lockedRef.current);
      if (result?.ok) {
        const target = overlayTargetRef.current;
        if (followsMainOutput && target?.matchId &&
            (result.scope?.tournamentId !== target.tournamentId || result.scope?.matchId !== target.matchId)) {
          setRegisteredScope(null);
          setErrorMsg('Kamera masih di sesi lama. Menyambungkan ke match yang tayang...');
          if (registrationRetries < 3) {
            registrationRetries += 1;
            socket.disconnect().connect();
          }
          return;
        }
        setRegisteredScope(result.scope || null);
        registrationRetries = 0;
        setReconnecting(false);
        setErrorMsg('');
      } else {
        setErrorMsg(result?.error || 'Kamera belum berhasil tersambung ke match baru.');
        if (registrationRetries < 3) {
          registrationRetries += 1;
          registrationRetryTimer = setTimeout(onSocketReconnect, 1500);
        }
      }
    };

    socket.on('cam:watcher-joined', createOfferForWatcher);
    socket.on('cam:answer', onAnswer);
    socket.on('cam:ice', onIce);
    socket.on('connect', onSocketReconnect);
    reconnectSenderRef.current = onSocketReconnect;
    if (socket.connected && streamingRef.current) onSocketReconnect();

    return () => {
      if (reconnectSenderRef.current === onSocketReconnect) reconnectSenderRef.current = null;
      if (registrationRetryTimer) clearTimeout(registrationRetryTimer);
      socket.off('cam:watcher-joined', createOfferForWatcher);
      socket.off('cam:answer', onAnswer);
      socket.off('cam:ice', onIce);
      socket.off('connect', onSocketReconnect);
    };
  }, [socket, safeSlot, authenticateSocket]);

  useEffect(() => {
    return () => {
      stopCamera(true);
    };
  }, []);

  return (
    <div data-theme={adminTheme} className="admin-studio-ui admin-sender relative min-h-screen lg:h-screen admin-bg-canvas text-[#f1f3f5] flex flex-col p-2 sm:p-3 lg:overflow-hidden">
      <div className="relative z-10 w-full flex-1 min-h-0 flex flex-col admin-bg-surface border border-white/[0.08] rounded-xl overflow-hidden">
        {/* Compact Top Broadcast Bar */}
        <div className="admin-pane-header shrink-0 px-4 py-2 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/brand/kg2-esports-logo.png"
              alt="KG2 Esports"
              className="w-7 h-7 object-contain shrink-0"
            />
            <div className="flex flex-wrap items-center gap-2 min-w-0">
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
              <span className="text-xs sm:text-sm font-bold text-white truncate hidden sm:inline">
                {team?.name || slotMeta.usage}
              </span>
              {followsMainOutput && (
                <span className="text-[9.5px] text-sky-200/80">
                  Output utama · {overlayTarget?.matchId ? `Match ${overlayTarget.matchId}` : 'menunggu match'}
                </span>
              )}
              {isCameraLive ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#25c471]/20 border border-[#25c471]/50 text-[#4be392] font-mono text-[9.5px] font-bold uppercase">
                  <Radio className="w-3 h-3 animate-pulse" />
                  LIVE · {viewerCount} OBS
                </span>
              ) : (
                <span className="px-2 py-0.5 bg-white/[0.05] border border-white/10 text-white/50 font-mono text-[9.5px] font-bold uppercase">
                  {streaming ? 'MENYAMBUNGKAN...' : 'STANDBY'}
                </span>
              )}
              {streaming && !isCameraLive && (
                <button type="button" onClick={() => reconnectSenderRef.current?.()} disabled={!connected} className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-400/40 text-sky-200 text-[9.5px] font-semibold disabled:opacity-40">
                  Sambung Ulang
                </button>
              )}
              {streaming && locked && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#d4b675]/15 border border-[#d4b675]/45 text-[#d4b675] font-mono text-[9.5px] font-bold uppercase">
                  <Lock className="w-2.5 h-2.5" />
                  LOCKED {wakeLockActive ? '· ANTI-SLEEP' : ''}
                </span>
              )}
              {reconnecting && (
                <span className="px-2 py-0.5 bg-amber-500/20 border border-amber-400/45 text-amber-300 font-mono text-[9.5px] font-bold uppercase animate-pulse">
                  RECONNECTING...
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ThemeButton theme={adminTheme} onToggle={toggleAdminTheme} />
            {/* Quick Slot Switcher */}
            <select
              value={safeSlot}
              disabled={streaming && locked}
              onChange={(e) => {
                if (streaming) stopCamera(false);
                navigate(`/cam/${e.target.value}${window.location.search}`);
              }}
              title={
                streaming && locked
                  ? 'Buka kunci terlebih dahulu untuk pindah slot kamera'
                  : 'Pindah cepat ke slot kamera lain'
              }
              className="border border-white/15 disabled:opacity-40 px-2 py-1 font-mono text-[10.5px] text-white/85 focus:outline-none"
            >
              {CAMERA_SLOTS.filter((s) => !tournamentOnly || SHARED_CAMERA_SLOTS.has(s.id)).map((s) => (
                <option key={s.id} value={s.id} className="bg-[#0f1311]">
                  {s.label}
                </option>
              ))}
            </select>

            {streaming && locked ? (
              <span
                className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-white/45 bg-white/[0.03] border border-white/10 px-2.5 py-1 cursor-not-allowed"
                title="Buka kunci kamera terlebih dahulu untuk kembali ke Panel Operator"
              >
                <Lock className="w-3 h-3 text-[#d4b675]" />
                Terkunci
              </span>
            ) : (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/70 hover:text-white bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 px-3 py-1 transition"
              >
                <ArrowLeft className="w-3 h-3" />
                Panel Operator
              </Link>
            )}
          </div>
        </div>

        {/* Auto Tally Light Banner — Accurate ON AIR Status + Toggleable Live Overlay Return Monitor */}
        <div
          className={`shrink-0 px-4 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] font-black uppercase tracking-[0.14em] transition-colors ${streaming && isOnAirInObs
            ? 'bg-rose-600/25 border-rose-500/70 text-rose-100'
            : 'admin-pane-header border-white/[0.07] text-white/60'
            }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2.5 h-2.5 shrink-0 ${streaming && isOnAirInObs
                ? 'bg-rose-500 animate-ping'
                : streaming
                  ? 'bg-[#25c471]/70'
                  : 'bg-white/25'
                }`}
            />
            <span className="truncate">
              {streaming && isOnAirInObs
                ? `● ON AIR — KAMERA INI SEDANG TAYANG DI OBS (${activeObsSceneLabel})`
                : `STANDBY · OBS LIVE: ${activeObsSceneLabel}`}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {instantMuted && (
              <span className="px-2 py-0.5 bg-rose-500 text-white text-[9.5px] font-black">
                MIC MUTED
              </span>
            )}
            {!tournamentOnly && <button
              type="button"
              onClick={() => {
                setShowOverlayMonitor((v) => {
                  const next = !v;
                  if (!next) setSwapMainStage(false);
                  return next;
                });
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 border text-[10px] font-bold uppercase transition ${showOverlayMonitor
                ? 'bg-[#25c471]/25 border-[#25c471]/60 text-[#4be392]'
                : 'bg-black/45 hover:bg-white/10 border-white/15 text-white/80'
                }`}
              title="Tampilkan / sembunyikan layar live OBS Overlay"
            >
              <Tv className="w-3 h-3" />
              {showOverlayMonitor ? 'Tutup Monitor OBS' : 'Monitor OBS'}
            </button>}
            {showOverlayMonitor && camStatus?.gameplay && (
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-sky-500/15 border border-sky-400/45">
                <button
                  type="button"
                  onClick={() => setGameplayAudioOn((v) => !v)}
                  className={`inline-flex items-center gap-1 text-[9.5px] font-bold uppercase ${
                    gameplayAudioOn ? 'text-[#4be392]' : 'text-sky-200/80 hover:text-white'
                  }`}
                  title="Nyalakan / matikan suara gameplay Mobile Legends di headset Anda"
                >
                  {gameplayAudioOn ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                  {gameplayAudioOn ? 'Game Audio ON' : 'Game Audio OFF'}
                </button>
                {gameplayAudioOn && (
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={gameplayVolume}
                    onChange={(e) => setGameplayVolume(Number(e.target.value))}
                    className="w-16 accent-[#25c471]"
                    title="Volume suara game"
                  />
                )}
              </div>
            )}
            {showOverlayMonitor && (
              <button
                type="button"
                onClick={() => setSwapMainStage((v) => !v)}
                className="hidden lg:inline-flex items-center gap-1 px-2.5 py-0.5 border border-[#d4b675]/50 bg-[#d4b675]/15 hover:bg-[#d4b675]/25 text-[#f0dca4] text-[10px] font-bold uppercase transition"
                title="Tukar posisi Layar Besar: Kamera Anda vs Live OBS Overlay"
              >
                ⇄ {swapMainStage ? 'Utamakan Kamera' : 'Utamakan OBS'}
              </button>
            )}
          </div>
        </div>

        {/* 1-Screen Full-Viewport Desktop Studio Layout (Camera Prioritized 8 Cols | Controls 4 Cols) */}
        <div className="flex-1 min-h-0 p-3 grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* LEFT STAGE (8 COLS ON DESKTOP): MAXIMIZED CAMERA VIEWFINDER + COMPACT ACTION STRIP */}
          <div className="lg:col-span-8 flex flex-col min-h-0 gap-2.5">
            {/* Pro Broadcast Camera Viewfinder — fills all remaining vertical height on Desktop! */}
            <div
              className={`obs-preview-frame relative w-full aspect-video lg:aspect-auto lg:flex-1 lg:min-h-0 bg-[#040605] overflow-hidden border-2 flex items-center justify-center transition-all ${swapMainStage && showOverlayMonitor
                ? 'border-[#25c471]/70'
                : streaming && isOnAirInObs
                  ? 'border-rose-500 shadow-[0_0_28px_rgba(244,63,94,0.35)]'
                  : streaming
                    ? 'border-[#25c471]/70'
                    : 'border-white/[0.09]'
                }`}
            >
              {/* When Swapped on Desktop: Main Left Stage shows BIG LIVE OBS MONITOR */}
              {swapMainStage && showOverlayMonitor && state ? (
                <div className="relative w-full h-full bg-black overflow-hidden">
                  <div className="pointer-events-none absolute top-3 left-3 z-20 px-2.5 py-1 bg-black/80 border border-[#25c471]/50 font-mono text-[10px] font-bold uppercase text-[#4be392] inline-flex items-center gap-1.5">
                    <Radio className="w-3 h-3 animate-pulse" />
                    LIVE OBS MONITOR · {activeObsSceneLabel}
                  </div>
                  <OverlayCanvas
                    state={state}
                    heroMap={heroMap}
                    clockOffset={clockOffset}
                    previewBackdrop={true}
                    enableSfx={false}
                    gameplayAudioEnabled={gameplayAudioOn}
                    gameplayVolume={gameplayVolume}
                  />
                </div>
              ) : (
                <>
                  {/* Subtle Viewfinder Corner Brackets */}
                  <span className="pointer-events-none absolute top-2.5 left-2.5 z-10 w-4 h-4 border-t-2 border-l-2 border-white/30" />
                  <span className="pointer-events-none absolute top-2.5 right-2.5 z-10 w-4 h-4 border-t-2 border-r-2 border-white/30" />
                  <span className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 w-4 h-4 border-b-2 border-l-2 border-white/30" />
                  <span className="pointer-events-none absolute bottom-2.5 right-2.5 z-10 w-4 h-4 border-b-2 border-r-2 border-white/30" />

                  {/* Top-Left Live Tally Pill */}
                  <div className="pointer-events-none absolute top-3.5 left-4 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 bg-black/75 border border-white/10 font-mono text-[10px] font-bold uppercase tracking-wider">
                    <span
                      className={`w-2 h-2 ${streaming ? 'bg-[#25c471] animate-pulse' : 'bg-white/30'
                        }`}
                    />
                    <span className={streaming ? 'text-[#4be392]' : 'text-white/55'}>
                      {streaming ? 'ON AIR · STREAMING' : 'CAMERA OFF'}
                    </span>
                  </div>

                  {/* Top-Right Status Micro Badges */}
                  <div className="pointer-events-none absolute top-3.5 right-4 z-10 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase">
                    {mirrored && (
                      <span className="px-2 py-0.5 bg-black/75 border border-[#d4b675]/45 text-[#d4b675]">
                        MIRROR · OBS
                      </span>
                    )}
                    {flippedY && (
                      <span className="px-2 py-0.5 bg-black/75 border border-[#d4b675]/45 text-[#d4b675]">
                        FLIP V
                      </span>
                    )}
                    {rotation !== 0 && (
                      <span className="px-2 py-0.5 bg-black/75 border border-[#d4b675]/45 text-[#d4b675]">
                        {rotation}°
                      </span>
                    )}
                    {zoom > 1 && (
                      <span className="px-2 py-0.5 bg-black/75 border border-[#25c471]/45 text-[#4be392]">
                        {zoom.toFixed(1)}X
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 bg-black/75 border ${includeAudio
                        ? 'border-[#25c471]/45 text-[#4be392]'
                        : 'border-white/10 text-white/40'
                        }`}
                    >
                      {includeAudio ? 'MIC ON' : 'MIC MUTE'}
                    </span>
                  </div>

                  {/* Optional Framing Grid Overlay (Viewfinder only, not in OBS) */}
                  {showGrid && (
                    <div className="pointer-events-none absolute inset-0 z-10">
                      <div className="absolute inset-y-0 left-1/3 w-px bg-white/25" />
                      <div className="absolute inset-y-0 left-2/3 w-px bg-white/25" />
                      <div className="absolute inset-x-0 top-1/3 h-px bg-white/25" />
                      <div className="absolute inset-x-0 top-2/3 h-px bg-white/25" />
                      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 border border-[#25c471]/75" />
                    </div>
                  )}

                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    style={mediaStyle}
                    className="w-full h-full object-cover transition-transform duration-150"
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
                </>
              )}
            </div>

            {isInsecureLanHttp && (
              <div className="text-xs text-[#f5e3b0] bg-[#d4b675]/12 border border-[#d4b675]/45 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5 flex-1 min-w-[220px]">
                  <div className="font-bold text-[#d4b675]">
                    Halaman dibuka lewat HTTP LAN — Browser memblokir kamera
                  </div>
                  <p className="text-[11px] text-white/70">
                    Pindah ke mode <strong>HTTPS (:{httpsPort})</strong> agar kamera bisa langsung diakses dari perangkat ini (jika muncul peringatan sertifikat, klik <em>Lanjutan → Lanjutkan</em>).
                  </p>
                </div>
                <a
                  href={httpsSwitchUrl}
                  className="inline-flex items-center gap-1.5 bg-[#25c471] hover:bg-[#34d982] text-[#060807] font-extrabold text-xs px-4 py-2 shrink-0 transition"
                >
                  Pindah ke HTTPS (:{httpsPort}) →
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
                  className="sm:col-span-5 border border-white/15 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-2 text-xs text-white focus:outline-none focus:border-[#25c471]"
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
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 border disabled:opacity-45 transition ${includeAudio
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
                    className="flex-1 min-w-[140px] border border-white/15 disabled:opacity-45 px-3 py-2 text-xs text-white focus:outline-none focus:border-[#25c471]"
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
                  onClick={() => updateSlotFx({ mirror: !mirrored })}
                  title="Balik kamera horizontal — otomatis tersinkron ke OBS & Preview"
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 border transition ${mirrored
                    ? 'bg-[#d4b675]/20 border-[#d4b675]/55 text-[#f0dca4]'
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

            {/* Primary Connect / Lock / Disconnect Action Bar (Right below viewfinder on Desktop!) */}
            <div className="flex flex-wrap items-center gap-2.5">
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
                    className={`flex-1 inline-flex items-center justify-center gap-2 font-mono text-xs font-bold uppercase tracking-wider px-4 py-3 border transition ${locked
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

            {/* Toggleable Live OBS Program Return Monitor (Mobile only — Desktop uses PiP overlay inside viewfinder!) */}
            {showOverlayMonitor && state && (
              <div className="lg:hidden bg-[#050806] border border-[#25c471]/40 overflow-hidden">
                <div className="px-3 py-1.5 bg-black/70 border-b border-white/10 flex items-center justify-between font-mono text-[10px] uppercase">
                  <span className="text-[#4be392] font-bold inline-flex items-center gap-1.5">
                    <Radio className="w-3 h-3 animate-pulse" />
                    LIVE RETURN MONITOR (OBS · {activeObsSceneLabel})
                  </span>
                  <span className="text-white/45">ANTI-ECHO</span>
                </div>
                <div className="relative w-full aspect-video bg-black overflow-hidden">
                  <OverlayCanvas
                    state={state}
                    heroMap={heroMap}
                    clockOffset={clockOffset}
                    previewBackdrop={true}
                    enableSfx={false}
                    gameplayAudioEnabled={gameplayAudioOn}
                    gameplayVolume={gameplayVolume}
                  />
                </div>
              </div>
            )}

            {/* Anti-Sleep & Lock Info Footer (Compact on desktop so viewfinder stays huge) */}
            <div className="lg:hidden flex items-start gap-2.5 text-[11px] text-white/55 bg-[#080a09] border border-white/[0.07] p-2.5 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-[#25c471] shrink-0 mt-0.5" />
              <p>
                Saat <strong className="text-white/85">Kunci Kamera</strong> aktif: tombol putus, ganti kamera, dan keluar tab dikunci, layar tetap menyala (<em>Wake Lock</em>), dan sinyal otomatis menyambung ulang.
              </p>
            </div>
          </div>

          {/* RIGHT STUDIO RACK (4 COLS ON DESKTOP): Clean 3-Tab Switcher (Monitor OBS | Mic & Intercom | Kamera Pro) */}
          <div className="lg:col-span-4 flex flex-col min-h-0 gap-2.5">
            {/* 3 Clean Tabs */}
            <div className="shrink-0 grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0b0d0e] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => {
                  setRightTab('monitor');
                  if (!showOverlayMonitor) setShowOverlayMonitor(true);
                }}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] font-medium transition ${
                  rightTab === 'monitor'
                    ? 'bg-white/[0.1] text-white'
                    : 'text-white/55 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Tv className="w-3.5 h-3.5 text-[#4be392]" />
                <span>Monitor OBS</span>
              </button>

              <button
                type="button"
                onClick={() => setRightTab('audio')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] font-medium transition ${
                  rightTab === 'audio'
                    ? 'bg-white/[0.1] text-white'
                    : 'text-white/55 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Mic className="w-3.5 h-3.5 text-[#d4b675]" />
                <span>Mic &amp; Partner</span>
                {intercomAudioOn && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#25c471]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setRightTab('camera')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] font-medium transition ${
                  rightTab === 'camera'
                    ? 'bg-white/[0.1] text-white'
                    : 'text-white/55 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" />
                <span>Kamera Pro</span>
              </button>
            </div>

            <div className="flex-1 min-h-0 flex flex-col gap-2.5 lg:overflow-y-auto lg:pr-0.5">
            {/* TAB 2: MIC DSP + INTERCOM PARTNER (Kept mounted off-screen when inactive so Partner Audio NEVER drops!) */}
            <div
              className={
                rightTab === 'audio'
                  ? 'space-y-2.5'
                  : 'fixed -left-[9999px] top-0 w-px h-px overflow-hidden opacity-0 pointer-events-none'
              }
            >
            {/* Broadcast Audio DSP Studio + Live Mic VU Meter + Instant Mute & Headphone Monitor */}
            {includeAudio && (
              <div className="bg-[#0b0d0e] border border-[#25c471]/30 rounded-xl p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-[#4be392]" />
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#4be392]">
                      STUDIO SUARA MIC (BROADCAST DSP · ANTI-NOISE &amp; ANTI-PECAH)
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {/* Instant Mute / Cough Button — Always usable even when Locked! */}
                    <button
                      type="button"
                      onClick={() => setInstantMuted((v) => !v)}
                      title="Bisukan mic seketika saat batuk / jeda (Shortcut keyboard: M)"
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[10.5px] font-bold uppercase border transition ${instantMuted
                        ? 'bg-rose-500 text-white border-rose-400'
                        : 'hover:bg-white/[0.08] border-white/15 text-white/80'
                        }`}
                    >
                      {instantMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-[#4be392]" />}
                      {instantMuted ? 'Mic Dibisukan (M)' : 'Mute Cepat (M)'}
                    </button>

                    {/* Headphone Self-Monitor */}
                    <button
                      type="button"
                      onClick={() => setSelfMonitor((v) => !v)}
                      title="Dengarkan hasil suara DSP Anda sendiri di headset (jangan aktifkan di speaker agar tidak feedback)"
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[10.5px] font-bold uppercase border transition ${selfMonitor
                        ? 'bg-[#d4b675]/20 border-[#d4b675]/55 text-[#f0dca4]'
                        : 'hover:bg-white/[0.08] border-white/15 text-white/65'
                        }`}
                    >
                      <Headphones className="w-3.5 h-3.5" />
                      {selfMonitor ? 'Monitor ON' : 'Tes Headset'}
                    </button>
                  </div>
                </div>

                {/* Live VU Meter + Noise Gate Indicator */}
                {streaming && (
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase border shrink-0 ${instantMuted
                        ? 'bg-rose-500/20 border-rose-400/50 text-rose-300'
                        : gateOpen
                          ? 'bg-[#12a859]/20 border-[#25c471]/50 text-[#4be392]'
                          : 'bg-white/[0.04] border-white/10 text-white/40'
                        }`}
                    >
                      {instantMuted ? 'MUTED' : gateOpen ? 'VOICE LIVE' : 'NOISE CUT'}
                    </span>
                    <div className="flex-1 flex items-center gap-0.5 h-3">
                      {Array.from({ length: 24 }).map((_, i) => {
                        const threshold = ((i + 1) / 24) * 100;
                        const lit = micLevel >= threshold - 3;
                        const barColor =
                          i >= 20 ? 'bg-rose-500' : i >= 15 ? 'bg-amber-400' : 'bg-[#25c471]';
                        return (
                          <span
                            key={i}
                            className={`flex-1 h-full transition-opacity duration-75 ${lit ? barColor : 'bg-white/[0.07]'
                              }`}
                          />
                        );
                      })}
                    </div>
                    <span
                      className={`font-mono text-[10px] font-bold tabular-nums w-10 text-right ${micClipping ? 'text-rose-400' : 'text-white/55'
                        }`}
                    >
                      {micClipping ? 'CLIP!' : `${micLevel}%`}
                    </span>
                  </div>
                )}

                {/* 1-Click Broadcast Audio Presets */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {Object.values(AUDIO_PRESETS).map((p) => {
                    const active = audioPreset === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => applyAudioPreset(p.id)}
                        title={p.desc}
                        className={`px-2.5 py-1.5 font-mono text-[10.5px] border transition ${active
                          ? 'bg-[#25c471]/20 border-[#25c471]/60 text-[#4be392] font-bold'
                          : 'bg-[#0f1311] hover:bg-white/[0.06] border-white/12 text-white/65'
                          }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>

                {/* Fine-tune Sliders: Mic Boost & Noise Gate */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-white/[0.06] font-mono text-[10.5px]">
                  <label className="space-y-1">
                    <div className="flex justify-between text-white/60">
                      <span>Boost Suara (Gain)</span>
                      <span className="text-[#4be392] font-bold">{micGain}%</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={240}
                      step={5}
                      value={micGain}
                      onChange={(e) => setMicGain(Number(e.target.value))}
                      className="w-full accent-[#25c471]"
                    />
                  </label>

                  <label className="space-y-1">
                    <div className="flex justify-between text-white/60">
                      <span>Potong Bising (Noise Gate)</span>
                      <span className="text-[#d4b675] font-bold">
                        {gateThreshold === 0 ? 'OFF' : `${gateThreshold}%`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={45}
                      step={1}
                      value={gateThreshold}
                      onChange={(e) => setGateThreshold(Number(e.target.value))}
                      className="w-full accent-[#d4b675]"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Partner Intercom & Return Audio/Video (Hear & See Partner Caster / Other Camera!) */}
            <div className="bg-[#080a09] border border-[#d4b675]/30 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-[#d4b675]" />
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#d4b675]">
                    INTERCOM PARTNER (DENGAR &amp; LIHAT KAMERA LAIN)
                  </span>
                  <span
                    className={`px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase border ${camStatus?.[partnerSlot]
                      ? 'bg-[#12a859]/20 border-[#25c471]/50 text-[#4be392]'
                      : 'bg-white/[0.04] border-white/10 text-white/40'
                      }`}
                  >
                    {camStatus?.[partnerSlot] ? 'ONLINE' : 'OFFLINE'}
                  </span>
                </div>

                <select
                  value={partnerSlot}
                  onChange={(e) => setPartnerSlot(e.target.value)}
                  className="border border-white/15 px-2.5 py-1 font-mono text-[10.5px] text-white/85 focus:outline-none"
                  title="Pilih kamera partner yang ingin didengar/dilihat"
                >
                  {CAMERA_SLOTS.filter((s) => s.id !== safeSlot).map((s) => (
                    <option key={s.id} value={s.id} className="bg-[#0f1311]">
                      {camStatus?.[s.id] ? '● ' : '○ '}
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                {/* Single Persistent Mobile-Safe Partner Video Element (never display:none so HP Chrome/Safari keeps decoding!) */}
                <div
                  className={
                    intercomShowVideo
                      ? 'relative w-full sm:w-44 aspect-video bg-black border border-white/15 overflow-hidden shrink-0 flex items-center justify-center'
                      : 'relative w-px h-px overflow-hidden opacity-0 pointer-events-none shrink-0'
                  }
                >
                  <video
                    ref={partnerVideoRef}
                    autoPlay
                    playsInline
                    webkit-playsinline="true"
                    muted={!intercomAudioOn}
                    className={`w-full h-full object-cover ${partnerHasStream ? 'opacity-100' : 'opacity-0'
                      }`}
                  />
                  {intercomShowVideo && !partnerHasStream && (
                    <span className="absolute font-mono text-[9.5px] uppercase text-white/40 text-center px-2">
                      {camStatus?.[partnerSlot] ? 'MENGHUBUNGKAN...' : 'PARTNER OFFLINE'}
                    </span>
                  )}
                  {intercomShowVideo && partnerAutoplayBlocked && partnerHasStream && (
                    <button
                      type="button"
                      onClick={() => playPartnerVideoSafe(true)}
                      className="absolute inset-0 z-10 bg-black/70 flex items-center justify-center font-mono text-[10px] font-bold uppercase text-[#4be392] px-2 text-center"
                    >
                      ▶ Ketuk untuk Putar
                    </button>
                  )}
                </div>

                <div className="flex-1 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next = !intercomAudioOn;
                        setIntercomAudioOn(next);
                        intercomAudioOnRef.current = next;
                        // Unlock audio synchronously inside user click gesture (critical for HP Android/iOS!)
                        playPartnerVideoSafe(next);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[10.5px] font-bold uppercase border transition ${intercomAudioOn
                        ? 'bg-[#25c471]/25 border-[#25c471]/60 text-[#4be392]'
                        : 'hover:bg-white/[0.08] border-white/15 text-white/75'
                        }`}
                    >
                      {intercomAudioOn ? (
                        <Volume2 className="w-3.5 h-3.5" />
                      ) : (
                        <VolumeX className="w-3.5 h-3.5" />
                      )}
                      {intercomAudioOn ? 'Suara Partner: ON' : 'Dengar Suara Partner'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setIntercomShowVideo((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[10.5px] uppercase border transition ${intercomShowVideo
                        ? 'bg-white/[0.08] border-white/25 text-white'
                        : 'bg-[#0f1311] border-white/12 text-white/55'
                        }`}
                    >
                      <Video className="w-3.5 h-3.5" />
                      {intercomShowVideo ? 'Video: ON' : 'Audio Saja'}
                    </button>
                  </div>

                  <div className="flex items-center gap-2.5 font-mono text-[10px]">
                    <span className="text-white/50 shrink-0">VOL PARTNER</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={intercomVolume}
                      onChange={(e) => setIntercomVolume(Number(e.target.value))}
                      className="flex-1 accent-[#d4b675]"
                    />
                    <span className="text-[#d4b675] font-bold tabular-nums w-9 text-right">
                      {Math.round(intercomVolume * 100)}%
                    </span>
                  </div>

                  <p className="text-[10.5px] text-white/45 leading-snug">
                    Gunakan <strong>earphone / headset</strong> saat mengaktifkan suara partner agar suara tidak bocor kembali ke mic Anda.
                  </p>
                </div>
              </div>
            </div>
            </div>

            {/* TAB 3: PRO BROADCAST CAMERA CONTROLS (Synced Live to OBS!) */}
            <div
              className={
                rightTab === 'camera'
                  ? 'bg-[#0b0d0e] border border-white/[0.08] rounded-xl p-3.5 space-y-3'
                  : 'hidden'
              }
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#d4b675]">
                  KONTROL PRO KAMERA (SINKRON LANGSUNG KE OBS)
                </span>
                <button
                  type="button"
                  onClick={resetAllFx}
                  className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-white/50 hover:text-white"
                  title="Reset Mirror, Flip, Rotasi, Zoom & Warna ke default"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Semua
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateSlotFx({ mirror: !mirrored })}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[11px] border transition ${mirrored
                    ? 'bg-[#d4b675]/20 border-[#d4b675]/55 text-[#f0dca4] font-bold'
                    : 'bg-[#0f1311] border-white/12 text-white/70 hover:text-white'
                    }`}
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                  Flip H
                </button>

                <button
                  type="button"
                  onClick={() => updateSlotFx({ flipY: !flippedY })}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[11px] border transition ${flippedY
                    ? 'bg-[#d4b675]/20 border-[#d4b675]/55 text-[#f0dca4] font-bold'
                    : 'bg-[#0f1311] border-white/12 text-white/70 hover:text-white'
                    }`}
                >
                  <FlipVertical className="w-3.5 h-3.5" />
                  Flip V
                </button>

                <button
                  type="button"
                  onClick={() => updateSlotFx({ rotate: (rotation + 90) % 360 })}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[11px] border transition ${rotation !== 0
                    ? 'bg-[#d4b675]/20 border-[#d4b675]/55 text-[#f0dca4] font-bold'
                    : 'bg-[#0f1311] border-white/12 text-white/70 hover:text-white'
                    }`}
                  title="Putar kamera 90° (cocok untuk HP miring di tripod)"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  Rotasi {rotation}°
                </button>

                <button
                  type="button"
                  onClick={() => setShowGrid((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[11px] border transition ${showGrid
                    ? 'bg-[#25c471]/20 border-[#25c471]/50 text-[#4be392] font-bold'
                    : 'bg-[#0f1311] border-white/12 text-white/70 hover:text-white'
                    }`}
                  title="Garis bantu framing (hanya tampil di viewfinder, tidak masuk OBS)"
                >
                  <Grid3X3 className="w-3.5 h-3.5" />
                  Grid
                </button>

                <button
                  type="button"
                  onClick={() => setShowColorPanel((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[11px] border transition ${showColorPanel || brightness !== 100 || contrast !== 100 || saturate !== 100
                    ? 'bg-[#25c471]/20 border-[#25c471]/50 text-[#4be392] font-bold'
                    : 'bg-[#0f1311] border-white/12 text-white/70 hover:text-white'
                    }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Cahaya &amp; Warna
                </button>

                {torchSupported && (
                  <button
                    type="button"
                    onClick={async () => {
                      const track = streamRef.current?.getVideoTracks?.()[0];
                      if (!track) return;
                      const next = !torchOn;
                      try {
                        await track.applyConstraints({ advanced: [{ torch: next }] });
                        setTorchOn(next);
                      } catch { }
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[11px] border transition ${torchOn
                      ? 'bg-amber-400/25 border-amber-400 text-amber-200 font-bold'
                      : 'bg-[#0f1311] border-white/12 text-white/70 hover:text-white'
                      }`}
                  >
                    <Flashlight className="w-3.5 h-3.5" />
                    Flash
                  </button>
                )}

                <select
                  value={qualityPreset}
                  disabled={streaming && locked}
                  onChange={(e) => {
                    const next = e.target.value;
                    setQualityPreset(next);
                    qualityPresetRef.current = next;
                    if (streaming && !locked) {
                      startCamera(selectedDeviceId, { autoLock: false });
                    }
                  }}
                  title="Resolusi & FPS kamera (buka kunci untuk mengubah saat live)"
                  className="ml-auto border border-white/15 disabled:opacity-45 px-2.5 py-1.5 font-mono text-[11px] text-white/85 focus:outline-none"
                >
                  {Object.entries(QUALITY_PRESETS).map(([k, v]) => (
                    <option key={k} value={k} className="bg-[#0f1311]">
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Digital Zoom Bar */}
              <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-white/[0.06]">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-white/60 w-24 shrink-0">
                  <ZoomIn className="w-3.5 h-3.5 text-[#4be392]" />
                  ZOOM {zoom.toFixed(1)}x
                </span>
                <input
                  type="range"
                  min={1}
                  max={2.5}
                  step={0.1}
                  value={zoom}
                  onChange={(e) => updateSlotFx({ zoom: Number(e.target.value) })}
                  className="flex-1 accent-[#25c471]"
                />
                <div className="flex items-center gap-1 shrink-0">
                  {[1, 1.3, 1.6, 2].map((z) => (
                    <button
                      key={z}
                      type="button"
                      onClick={() => updateSlotFx({ zoom: z })}
                      className={`px-2 py-0.5 font-mono text-[10px] border ${Math.abs(zoom - z) < 0.05
                        ? 'bg-[#25c471]/25 border-[#25c471]/50 text-[#4be392] font-bold'
                        : 'bg-[#0f1311] border-white/10 text-white/55 hover:text-white'
                        }`}
                    >
                      {z}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Expandable Color & Lighting Studio */}
              {showColorPanel && (
                <div className="pt-2.5 border-t border-white/[0.06] space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[10px] text-white/45 mr-1">PRESET:</span>
                    {COLOR_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() =>
                          updateSlotFx({
                            brightness: p.brightness,
                            contrast: p.contrast,
                            saturate: p.saturate
                          })
                        }
                        className="px-2.5 py-1 hover:bg-white/[0.08] border border-white/12 font-mono text-[10px] text-white/80"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-[10.5px]">
                    <label className="space-y-1">
                      <div className="flex justify-between text-white/60">
                        <span className="inline-flex items-center gap-1">
                          <Sun className="w-3 h-3 text-amber-300" /> Cahaya
                        </span>
                        <span className="text-white">{brightness}%</span>
                      </div>
                      <input
                        type="range"
                        min={60}
                        max={160}
                        value={brightness}
                        onChange={(e) => updateSlotFx({ brightness: Number(e.target.value) })}
                        className="w-full accent-[#d4b675]"
                      />
                    </label>

                    <label className="space-y-1">
                      <div className="flex justify-between text-white/60">
                        <span>Kontras</span>
                        <span className="text-white">{contrast}%</span>
                      </div>
                      <input
                        type="range"
                        min={60}
                        max={160}
                        value={contrast}
                        onChange={(e) => updateSlotFx({ contrast: Number(e.target.value) })}
                        className="w-full accent-[#25c471]"
                      />
                    </label>

                    <label className="space-y-1">
                      <div className="flex justify-between text-white/60">
                        <span>Saturasi</span>
                        <span className="text-white">{saturate}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={180}
                        value={saturate}
                        onChange={(e) => updateSlotFx({ saturate: Number(e.target.value) })}
                        className="w-full accent-sky-400"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* TAB 1: DEDICATED LIVE OBS MONITOR TAB ON DESKTOP */}
            {state && (
              <div
                className={
                  rightTab === 'monitor'
                    ? 'hidden lg:flex flex-col flex-1 min-h-[240px] bg-[#0b0d0e] border border-[#25c471]/40 rounded-xl overflow-hidden'
                    : 'hidden'
                }
              >
                <div className="shrink-0 px-3 py-2 bg-black/75 border-b border-white/[0.08] flex items-center justify-between gap-2 font-mono text-[10px] uppercase">
                  <span className="text-[#4be392] font-bold inline-flex items-center gap-1.5 truncate">
                    <Radio className="w-3 h-3 animate-pulse shrink-0" />
                    {swapMainStage
                      ? `KAMERA ANDA (${slotMeta.shortLabel})`
                      : `LIVE OBS MONITOR · ${activeObsSceneLabel}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSwapMainStage((v) => !v)}
                    className="px-2.5 py-0.5 rounded-md bg-white/[0.08] hover:bg-white/[0.16] border border-white/15 text-[#d4b675] font-bold shrink-0"
                    title="Tukar Layar Besar ↔ Kecil"
                  >
                    ⇄ Tukar
                  </button>
                </div>
                <div className="relative flex-1 min-h-0 bg-black flex items-center justify-center overflow-hidden p-2">
                  {swapMainStage ? (
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      style={mediaStyle}
                      className="w-full h-full object-cover rounded-lg"
                    />
                  ) : (
                    <div className="obs-preview-frame relative w-full aspect-video max-h-full bg-black overflow-hidden rounded-lg border border-white/[0.08]">
                      <OverlayCanvas
                        state={state}
                        heroMap={heroMap}
                        clockOffset={clockOffset}
                        previewBackdrop={true}
                        enableSfx={false}
                        gameplayAudioEnabled={gameplayAudioOn}
                        gameplayVolume={gameplayVolume}
                      />
                    </div>
                  )}
                </div>
                <div className="shrink-0 px-3 py-2 bg-[#0b0d0e] border-t border-white/[0.07] flex items-center justify-between gap-2 text-[11px] text-white/55">
                  <span>Klik <strong className="text-white">⇄ Tukar</strong> untuk besarkan Monitor OBS ke layar utama.</span>
                </div>
              </div>
            )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
