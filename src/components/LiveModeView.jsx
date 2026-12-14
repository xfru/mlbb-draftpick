import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Tv,
  Swords,
  Users,
  Video,
  VideoOff,
  Trophy,
  LayoutGrid,
  EyeOff,
  Sparkles,
  Volume2,
  VolumeX,
  ArrowLeftRight,
  RotateCcw,
  Plus,
  Minus,
  ChevronRight,
  Monitor,
  Check,
  X,
  Calendar,
  Zap,
  ExternalLink,
  Dices,
  Camera,
  Mic,
  AlignLeft,
  AlignCenter,
  ChevronsRight,
  Crown,
  Layers,
  SlidersHorizontal,
  Clock,
  Play,
  Pause,
  Award,
  AlertTriangle,
  Coffee,
  Music,
  ChevronDown,
  Radio,
  MoreHorizontal,
  Smartphone,
  Maximize2,
  Minimize2,
  ArrowLeft,
  Headphones,
  Eye,
  Star,
  Search,
  BarChart3,
  Film,
  Gift,
  Flame,
  Repeat
} from 'lucide-react';
import ThemeButton from './ThemeButton.jsx';
import OverlayCanvas from './OverlayCanvas.jsx';
import DraftConsolePanel from './DraftConsolePanel.jsx';
import InGameStatsPanel from './InGameStatsPanel.jsx';
import GameplayShareControl from './GameplayShareControl.jsx';
import ObsControlWidget from './ObsControlWidget.jsx';
import EngagementHubPanel from './EngagementHubPanel.jsx';
import CameraAudioHub from './CameraAudioHub.jsx';
import StageRouletteDrawPanel from './StageRouletteDrawPanel.jsx';
import SceneBacksoundControl from './SceneBacksoundControl.jsx';
import SceneBacksoundPlayer, { resolveActiveAudioKey } from './SceneBacksoundPlayer.jsx';
import PersistentCameraAudio from './PersistentCameraAudio.jsx';
import MultiviewStudio from './MultiviewStudio.jsx';
import CustomKeysPanel from './CustomKeysPanel.jsx';
import MacroDeckPanel from './MacroDeckPanel.jsx';
import TriggerSoundboardPanel from './TriggerSoundboardPanel.jsx';
import ProSceneControlsPanel from './ProSceneControlsPanel.jsx';
import { resolveNextMatchData } from './NextMatchScene.jsx';
import { HEADER_STYLES } from './InGameHudScene.jsx';
import { STINGER_TEMPLATES } from './StingerTransition.jsx';
import { CAMERA_SLOTS, getCameraSlotConfig } from '../constants/cameras.js';
import { BREAK_SCORE_LAYOUTS } from './BreakScoreScene.jsx';
import { LINEUP_MODES } from './DraftLineupScene.jsx';
import { OPENING_STYLES } from './OpeningScene.jsx';
import { OVERLAY_TEMPLATES, MLBB_THEME_PACKS } from '../constants/templates.js';
import { DEFAULT_PLAYER_ROLES } from './RoleIcon.jsx';
import { useConfirm } from './ConfirmDialog.jsx';
import { adminFetch } from '../utils/adminAuth.js';
import { useDraft } from '../context/DraftContext.jsx';
import { subscribeCameraStream } from '../utils/webrtcPool.js';
import { cameraSessionQuery } from '../utils/cameraLinks.js';
import { resolveSceneAudioEntry } from '../utils/sceneAudio.js';
import { GAME_PRESETS, resolveTournamentGame } from '../../shared/tournamentEngine.js';

const BR_COMPATIBLE_PAD_IDS = new Set([
  'br-leaderboard',
  'br-booyah',
  'brand-splash',
  'ff-soon',
  'opening-reticle',
  'opening-countdown',
  'opening-livenow',
  'schedule',
  'next-match',
  'fullcam-dual',
  'fullcam-single',
  'audience',
  'tech-pause',
  'brb',
  'winner-interview',
  'sponsor-full',
  'replay-frame',
  'giveaway-full',
  'champion',
  'closing',
  'hidden'
]);

// 5 Logical Broadcast Phase Groups for the 20 Stream Deck Keys
const DECK_GROUPS = [
  {
    id: 'prematch',
    step: '01',
    title: 'Pembukaan & Pre-Match',
    shortLabel: 'Pembukaan',
    desc: 'Layar opening, jadwal match & intro VS kedua tim',
    accent: '#25c471'
  },
  {
    id: 'draft',
    step: '02',
    title: 'Draft Pick & Lineup Hero',
    shortLabel: 'Draft & Lineup',
    desc: 'Fase ban/pick live & tampilan susunan hero hasil draft',
    accent: '#38bdf8'
  },
  {
    id: 'ingame',
    step: '03',
    title: 'In-Game HUD & Caster',
    shortLabel: 'In-Game & Caster',
    desc: 'Header skor di dalam game & layar penuh kamera caster',
    accent: '#2dd4bf'
  },
  {
    id: 'break',
    step: '04',
    title: 'Jeda, Victory, MVP & Pause',
    shortLabel: 'Jeda & Win',
    desc: 'Skor jeda, Match Winner, MVP, Technical Pause & Break BRB',
    accent: '#d4b675'
  },
  {
    id: 'tournament',
    step: '05',
    title: 'Turnamen & Penutup',
    shortLabel: 'Turnamen',
    desc: 'Klasemen, bracket, undian roulette, juara, closing & bersih',
    accent: '#a78bfa'
  },
  {
    id: 'grandfinal',
    step: '06',
    title: 'Paket Grand Final (Foto Roster)',
    shortLabel: 'Grand Final',
    desc: '5 overlay khusus Grand Final dengan foto pemain Blue & Red',
    accent: '#facc15'
  },
  {
    id: 'pro',
    step: '07',
    title: 'Pro Analitik & Produksi (MPL/M6)',
    shortLabel: 'Pro Analitik',
    desc: 'Post-Match Stats, Head-to-Head, Interview, Sponsor, Replay, Meta & Giveaway',
    accent: '#38bdf8'
  },
  {
    id: 'br',
    step: '08',
    title: 'Battle Royale (PUBG / Free Fire)',
    shortLabel: 'Battle Royale',
    desc: 'Klasemen poin Battle Royale & layar selebrasi WWCD / Booyah',
    accent: '#f59e0b'
  }
];

// 22 Distinct Tactile Stream Deck Keys Organized by Broadcast Group
const DECK_PADS = [
  // Group 01: Opening Variants, Countdown, Schedule & Match Intro
  { id: 'brand-splash', group: 'prematch', scene: 'brand-splash', key: 'K0', label: 'KG2 Showcase', sub: 'Portal 3v3 KG2', icon: Crown, accent: '#25c471' },
  { id: 'ff-soon', group: 'prematch', scene: 'ff-soon', key: 'K0B', label: 'FF Coming Soon', sub: 'Teaser Free Fire', icon: Zap, accent: '#d4b675' },
  { id: 'opening-reticle', group: 'prematch', scene: 'opening', patch: { openingStyle: 'tactical-reticle' }, key: 'K1', label: 'Opening Split', sub: 'Tactical Reticle', icon: Tv, accent: '#20c474' },
  { id: 'opening-countdown', group: 'prematch', scene: 'opening', patch: { openingStyle: 'countdown' }, key: 'K2', label: 'Countdown', sub: 'Hitung Mundur Live', icon: Clock, accent: '#38bdf8' },
  { id: 'opening-livenow', group: 'prematch', scene: 'opening', patch: { openingStyle: 'live-now' }, key: 'K3', label: 'LIVE NOW!', sub: 'Heroic Splash', icon: Zap, accent: '#d4b675' },
  { id: 'schedule', group: 'prematch', scene: 'schedule', key: 'K4', label: 'Match Schedule', sub: '6 Strip Jadwal', icon: Calendar, accent: '#25c471' },
  { id: 'next-match', group: 'prematch', scene: 'next-match', key: 'K4B', label: 'Jadwal Next', sub: 'Auto / Custom Next', icon: ChevronsRight, accent: '#38bdf8' },
  { id: 'vs', group: 'prematch', scene: 'vs', key: 'K5', label: 'Match VS', sub: 'Tim & Roster', icon: Users, accent: '#d4b675' },

  // Group 02: Draft Pick & Post-Draft Lineup Showcases
  { id: 'draft', group: 'draft', scene: 'draft', key: 'K6', label: 'Draft Pick', sub: 'Ban & Pick Live', icon: Swords, accent: '#25c471', requiredCams: ['blue', 'red'] },
  { id: 'lineup-blue', group: 'draft', scene: 'lineup', patch: { lineup: { mode: 'blue' } }, key: 'K7', label: 'Lineup Blue', sub: '1 Tim (5 Hero)', icon: Users, accent: '#38bdf8' },
  { id: 'lineup-red', group: 'draft', scene: 'lineup', patch: { lineup: { mode: 'red' } }, key: 'K8', label: 'Lineup Red', sub: '1 Tim (5 Hero)', icon: Users, accent: '#f43f5e' },
  { id: 'lineup-both', group: 'draft', scene: 'lineup', patch: { lineup: { mode: 'both' } }, key: 'K9', label: 'Lineup 2 Tim', sub: 'Full 10 Hero', icon: LayoutGrid, accent: '#25c471' },

  // Group 03: In-Game HUD, UI Caster Cameras & Crowd Cam
  { id: 'ingame-clean', group: 'ingame', scene: 'ingame-clean', key: 'K10', label: 'Header Saja', sub: 'HUD Tanpa Cam', icon: Monitor, accent: '#38bdf8' },
  { id: 'ingame', group: 'ingame', scene: 'ingame', key: 'K11', label: 'Header + Tim', sub: 'HUD & Cam Tim', icon: Video, accent: '#25c471', requiredCams: ['blue', 'red'] },
  { id: 'ingame-caster', group: 'ingame', scene: 'ingame-caster', patch: { ingame: { casterCamSlot: 'caster1' } }, key: 'K11B', label: 'Header + Caster 1', sub: 'HUD & Cam Caster 1', icon: Mic, accent: '#d4b675', requiredCams: ['caster1'] },
  { id: 'ingame-caster2', group: 'ingame', scene: 'ingame-caster', patch: { ingame: { casterCamSlot: 'caster2' } }, key: 'K11C', label: 'Header + Caster 2', sub: 'HUD & Cam Caster 2', icon: Mic, accent: '#38bdf8', requiredCams: ['caster2'] },
  { id: 'ingame-dual-caster', group: 'ingame', scene: 'ingame-caster', patch: { ingame: { casterCamSlot: 'dual' } }, key: 'K11D', label: 'Header + 2 Caster', sub: '2 Cam Caster Terpisah', icon: Users, accent: '#25c471', requiredCams: ['caster1', 'caster2'] },
  { id: 'fullcam-dual', group: 'ingame', scene: 'fullcam', patch: { fullCamLayout: 'dual' }, key: 'K12', label: 'UI Caster (2)', sub: 'Caster 1 & 2', icon: Video, accent: '#20c474', requiredCams: ['caster1', 'caster2'] },
  { id: 'fullcam-single', group: 'ingame', scene: 'fullcam', patch: { fullCamLayout: 'single' }, key: 'K13', label: 'Caster Full', sub: 'Desk Wide Cam', icon: Camera, accent: '#60a5fa', requiredCams: ['casterFull', 'caster1', 'caster2'], camMode: 'any' },
  { id: 'audience', group: 'ingame', scene: 'audience', key: 'K14', label: 'Penonton', sub: 'Crowd / Venue Cam', icon: Users, accent: '#d4b675', requiredCams: ['audience'] },

  // Group 04: Intermission Break Scores, Victory, MVP, Tech Pause & BRB
  { id: 'victory', group: 'break', scene: 'victory', key: 'K15', label: 'Match Winner', sub: 'Pemenang & Roster', icon: Trophy, accent: '#25c471' },
  { id: 'mvp', group: 'break', scene: 'mvp', key: 'K16', label: 'MVP Match', sub: 'Pemain Terbaik', icon: Award, accent: '#facc15' },
  { id: 'tech-pause', group: 'break', scene: 'tech-pause', key: 'K17', label: 'Tech Pause', sub: 'Jeda Kendala Teknis', icon: AlertTriangle, accent: '#f59e0b' },
  { id: 'brb', group: 'break', scene: 'brb', key: 'K18', label: 'Break / BRB', sub: 'Istirahat + Timer', icon: Coffee, accent: '#38bdf8' },
  { id: 'break-center', group: 'break', scene: 'break-score', patch: { breakScore: { layout: 'bottom-center' } }, key: 'K19', label: 'Skor Tengah', sub: 'Jeda Bawah Tengah', icon: AlignCenter, accent: '#d4b675' },
  { id: 'break-left', group: 'break', scene: 'break-score', patch: { breakScore: { layout: 'bottom-left' } }, key: 'K20', label: 'Skor Kiri', sub: 'Jeda Pojok Kiri', icon: AlignLeft, accent: '#c8ab6a' },
  { id: 'break-caster', group: 'break', scene: 'break-score', patch: { breakScore: { layout: 'bottom-center-caster' } }, key: 'K21', label: 'Skor + Caster', sub: 'Dengan Nama Caster', icon: Mic, accent: '#25c471', requiredCams: ['caster1', 'caster2'], camMode: 'any' },

  // Group 05: Tournament, Roulette, Champion, Closing & Clean Screen
  { id: 'standings', group: 'tournament', scene: 'standings', key: 'K22', label: 'Klasemen', sub: 'Tabel Grup', icon: LayoutGrid, accent: '#a78bfa' },
  { id: 'bracket', group: 'tournament', scene: 'bracket', key: 'K23', label: 'Bracket', sub: 'Bagan Playoff', icon: Trophy, accent: '#fbbf24' },
  { id: 'draw', group: 'tournament', scene: 'draw', key: 'K24', label: 'Undian Live', sub: 'Roulette Stage', icon: Dices, accent: '#c8ab6a' },
  { id: 'champion', group: 'tournament', scene: 'champion', key: 'K25', label: 'Champion #1', sub: 'Layar Pemenang', icon: Crown, accent: '#facc15' },
  { id: 'closing', group: 'tournament', scene: 'closing', key: 'K26', label: 'Closing', sub: 'Thanks For Watching', icon: Sparkles, accent: '#25c471' },
  { id: 'hidden', group: 'tournament', scene: 'hidden', key: 'K27', label: 'Layar Bersih', sub: 'Tutup Overlay', icon: EyeOff, accent: '#94a3b8' },

  // Group 06: Dedicated Grand Final Roster Package (5 Distinct Keys with Real Player Photos!)
  { id: 'gf-countdown', group: 'grandfinal', scene: 'gf-countdown', key: 'GF1', label: 'GF Countdown', sub: 'M6 Roster + Timer', icon: Clock, accent: '#facc15' },
  { id: 'gf-faceoff', group: 'grandfinal', scene: 'gf-faceoff', key: 'GF2', label: 'GF Face-Off', sub: 'Duel 1v1 Role Foto', icon: Swords, accent: '#25c471' },
  { id: 'gf-roster-blue', group: 'grandfinal', scene: 'gf-roster-blue', key: 'GF3', label: 'GF Roster Blue', sub: '5 Foto Tim Blue', icon: Users, accent: '#38bdf8' },
  { id: 'gf-roster-red', group: 'grandfinal', scene: 'gf-roster-red', key: 'GF4', label: 'GF Roster Red', sub: '5 Foto Tim Red', icon: Users, accent: '#fb7185' },
  { id: 'gf-champion', group: 'grandfinal', scene: 'gf-champion', key: 'GF5', label: 'GF Champion', sub: 'Juara + 5 Foto', icon: Crown, accent: '#d4b675' },

  // Group 07: Pro Broadcast & MPL/M6 Analytics (7 Keys)
  { id: 'post-match-stats', group: 'pro', scene: 'post-match-stats', key: 'P1', label: 'Post-Match Stats', sub: 'Damage, Gold & KDA', icon: BarChart3, accent: '#38bdf8' },
  { id: 'head-to-head', group: 'pro', scene: 'head-to-head', key: 'P2', label: 'Head-to-Head', sub: 'Duel Pemain Kunci', icon: Swords, accent: '#f59e0b' },
  { id: 'winner-interview', group: 'pro', scene: 'winner-interview', key: 'P3', label: 'Winner Interview', sub: 'Split Cam + Ticker', icon: Mic, accent: '#25c471', requiredCams: ['caster1', 'blue'], camMode: 'any' },
  { id: 'sponsor-full', group: 'pro', scene: 'sponsor-full', key: 'P4', label: 'Sponsor Full', sub: 'Banner / Video Iklan', icon: Film, accent: '#d4b675' },
  { id: 'replay-frame', group: 'pro', scene: 'replay-frame', key: 'P5', label: 'Instant Replay', sub: 'Frame + Badge Replay', icon: Repeat, accent: '#f43f5e' },
  { id: 'meta-stats', group: 'pro', scene: 'meta-stats', key: 'P6', label: 'Hero Meta Stats', sub: 'Win / Pick / Ban Rate', icon: Sparkles, accent: '#a78bfa' },
  { id: 'giveaway-full', group: 'pro', scene: 'giveaway-full', key: 'P7', label: 'Giveaway & QR', sub: 'Scan QR + Hadiah', icon: Gift, accent: '#facc15' },

  // Group 08: Battle Royale (PUBG / Free Fire) (2 Keys)
  { id: 'br-leaderboard', group: 'br', scene: 'br-leaderboard', key: 'BR1', label: 'BR Standings', sub: 'Klasemen 12 Tim BR', icon: LayoutGrid, accent: '#f59e0b' },
  { id: 'br-booyah', group: 'br', scene: 'br-booyah', key: 'BR2', label: 'WWCD / Booyah', sub: 'Juara Match BR', icon: Flame, accent: '#facc15' }
];

const FLOW_ORDER = ['opening-reticle', 'opening-countdown', 'opening-livenow', 'schedule', 'vs', 'draft', 'lineup-both', 'ingame', 'victory', 'mvp', 'brb', 'standings', 'bracket', 'champion', 'closing'];

const V_SEGMENTS = 14;

/**
 * OBS-Style Vertical Scene Audio Meter Bar (placed left of Preview & right of Program)
 * Uses REAL Web Audio AnalyserNode for online WebRTC Camera Mics (zero fake bouncing!),
 * real BGM enabled/volume state, and 1-click Headphone Monitor (TES) + Mute toggles.
 */
function SceneVerticalAudioBar({
  pad,
  broadcast,
  camStatus,
  emit,
  onOpenAudioTab,
  isMonitoring = false,
  onToggleMonitor,
  cbSafe = true
}) {
  const { socket } = useDraft();
  const [bgmTick, setBgmTick] = useState(0);
  const [realLevels, setRealLevels] = useState({});

  const sceneAudioMap = broadcast?.sceneAudio || {};
  const bgmResolved = pad?.id ? resolveSceneAudioEntry(sceneAudioMap, pad.id) : null;
  const bgmEntry = bgmResolved?.entry;
  const hasBgm = Boolean(String(bgmEntry?.url || '').trim());
  const bgmOn = hasBgm && Boolean(bgmEntry?.enabled);
  const bgmVol = Number(bgmEntry?.volume ?? 45);
  const sfxOn = broadcast?.sfxEnabled !== false;
  const reqCamsKey = (pad?.requiredCams || []).join(',');

  // Real Web Audio AnalyserNode metering for online cameras in this scene
  useEffect(() => {
    const slots = reqCamsKey ? reqCamsKey.split(',').filter(Boolean) : [];
    if (!socket || slots.length === 0) {
      setRealLevels({});
      return undefined;
    }

    const cleanups = [];
    const analysers = new Map();
    let audioCtx = null;

    const getCtx = () => {
      if (!audioCtx && typeof window !== 'undefined') {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) audioCtx = new Ctx();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    };

    slots.forEach((slotId) => {
      if (!camStatus?.[slotId]) return;
      const unsub = subscribeCameraStream(socket, slotId, (stream) => {
        const prev = analysers.get(slotId);
        if (prev) {
          try { prev.src.disconnect(); } catch {}
          analysers.delete(slotId);
        }
        if (!stream || stream.getAudioTracks().length === 0) return;
        const ctx = getCtx();
        if (!ctx) return;
        try {
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          analyser.smoothingTimeConstant = 0.65;
          src.connect(analyser);
          analysers.set(slotId, { src, analyser, data: new Uint8Array(analyser.frequencyBinCount) });
        } catch {}
      });
      cleanups.push(unsub);
    });

    const timer = setInterval(() => {
      if (analysers.size === 0) return;
      const next = {};
      analysers.forEach(({ analyser, data }, slotId) => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / data.length);
        next[slotId] = Math.min(100, Math.round(rms * 320));
      });
      setRealLevels(next);
    }, 90);

    return () => {
      clearInterval(timer);
      cleanups.forEach((fn) => fn?.());
      analysers.forEach(({ src }) => {
        try { src.disconnect(); } catch {}
      });
      analysers.clear();
      if (audioCtx) {
        audioCtx.close().catch(() => {});
      }
    };
  }, [socket, reqCamsKey, camStatus]);

  useEffect(() => {
    if (!bgmOn || bgmVol <= 0) return undefined;
    const id = setInterval(() => setBgmTick((t) => (t + 1) % 1000), 150);
    return () => clearInterval(id);
  }, [bgmOn, bgmVol]);

  const camChannels = (pad?.requiredCams || []).map((slotId) => {
    const meta = CAMERA_SLOTS.find((s) => s.id === slotId);
    const cfg = getCameraSlotConfig(broadcast, slotId);
    const online = Boolean(camStatus?.[slotId]);
    // Match PersistentCameraAudio strictly: audio is ONLY ON when audioEnabled === true
    const audioOn = cfg.audioEnabled === true;
    const realPct = online && audioOn ? Number(realLevels[slotId] || 0) : 0;
    return {
      id: `cam-${slotId}`,
      label: (meta?.shortLabel || slotId).slice(0, 6),
      fullLabel: !online
        ? `${meta?.label || slotId}: Kamera Offline`
        : audioOn
          ? `${meta?.label || slotId}: Mic ON (klik untuk Mute)`
          : `${meta?.label || slotId}: Mic OFF (klik untuk Nyalakan Mic)`,
      online,
      active: online && audioOn,
      muted: !audioOn,
      pct: realPct,
      onToggle: () => {
        emit('broadcast:update', {
          cameras: {
            [slotId]: { audioEnabled: !audioOn }
          }
        });
      }
    };
  });

  const bgmPct =
    bgmOn && bgmVol > 0
      ? Math.max(10, Math.min(100, bgmVol * 0.85 + Math.sin(bgmTick * 0.8) * 10))
      : 0;

  const channels = [
    {
      id: 'bgm',
      label: 'BGM',
      fullLabel: hasBgm
        ? bgmOn
          ? `Backsound ON (${bgmVol}%) — klik untuk Mute`
          : `Backsound MUTED — klik untuk Nyalakan`
        : 'Belum ada Backsound — klik untuk pilih lagu/YouTube',
      online: hasBgm,
      active: bgmOn && bgmVol > 0,
      muted: !bgmOn,
      pct: bgmPct,
      onToggle: () => {
        if (!hasBgm) {
          onOpenAudioTab?.();
          return;
        }
        emit('broadcast:update', {
          sceneAudio: {
            ...sceneAudioMap,
            [bgmResolved.sourceKey]: { ...bgmEntry, enabled: !bgmOn }
          }
        });
      }
    },
    ...camChannels,
    ...(camChannels.length === 0
      ? [
          {
            id: 'sfx',
            label: 'SFX',
            fullLabel: sfxOn
              ? 'SFX & Stinger: SIAP (bunyi saat ban/pick & transisi)'
              : 'SFX & Stinger: MUTED',
            online: true,
            active: sfxOn,
            muted: !sfxOn,
            pct: 0, // SFX only triggers on events — never fake-bounces!
            onToggle: () => emit('broadcast:update', { sfxEnabled: !sfxOn })
          }
        ]
      : [])
  ];

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="hidden sm:flex flex-col w-[92px] lg:w-[104px] shrink-0 admin-bg-canvas border border-white/[0.08] rounded-md p-1.5 justify-between gap-1.5 select-none"
      title={`Audio terhubung di scene ${pad?.label || ''}`}
    >
      <div className="flex flex-col gap-1 border-b border-white/[0.07] pb-1">
        <button
          type="button"
          onClick={onOpenAudioTab}
          className="w-full text-center font-mono text-[8.5px] font-bold uppercase tracking-wider text-white/50 hover:text-[#4be392] transition truncate"
          title="Klik untuk buka Audio Mixer lengkap"
        >
          AUDIO
        </button>
        {onToggleMonitor && (
          <button
            type="button"
            onClick={onToggleMonitor}
            title={
              isMonitoring
                ? 'Sedang mendengarkan audio scene ini di headset PC Admin — klik untuk matikan'
                : 'Klik untuk tes & dengarkan suara asli (Backsound + Mic Kamera) scene ini di headset PC Admin'
            }
            className={`w-full inline-flex items-center justify-center gap-1 py-0.5 px-1 rounded font-mono text-[8.5px] font-bold uppercase border transition ${
              isMonitoring
                ? 'bg-[#d4b675] border-[#d4b675] text-[#0b0d0e] animate-pulse'
                : 'bg-white/[0.05] hover:bg-white/[0.12] border-white/[0.1] text-white/75 hover:text-white'
            }`}
          >
            <Headphones className="w-2.5 h-2.5 shrink-0" />
            <span>{isMonitoring ? 'ON' : 'TES'}</span>
          </button>
        )}
      </div>

      <div className="flex-1 min-h-0 flex items-stretch justify-around gap-1 px-0.5">
        {channels.map((ch) => {
          const litCount = Math.round((ch.pct / 100) * V_SEGMENTS);

          return (
            <div key={ch.id} className="flex flex-col items-center gap-1 flex-1 min-w-0">
              {/* Vertical Segmented OBS VU Bar */}
              <div
                title={ch.fullLabel}
                className="flex-1 w-2.5 admin-bg-canvas border border-white/[0.08] rounded-[2px] p-[1px] flex flex-col-reverse gap-[1.5px]"
              >
                {Array.from({ length: V_SEGMENTS }, (_, i) => {
                  const segPct = (i + 1) / V_SEGMENTS;
                  const isLit = i < litCount;
                  const segColor = cbSafe
                    ? segPct > 0.85
                      ? '#f97316' // Vivid Orange peak (Okabe-Ito safe)
                      : segPct > 0.64
                        ? '#facc15' // Bright Yellow mid
                        : '#38bdf8' // Sky Blue nominal
                    : segPct > 0.85
                      ? '#f43f5e'
                      : segPct > 0.64
                        ? '#facc15'
                        : '#25c471';
                  return (
                    <span
                      key={i}
                      className="w-full flex-1 rounded-[1px] transition-opacity duration-75"
                      style={{
                        backgroundColor:
                          !ch.online && ch.id !== 'bgm'
                            ? cbSafe
                              ? '#f97316'
                              : '#f43f5e'
                            : segColor,
                        opacity: isLit ? 1 : !ch.online && ch.id !== 'bgm' ? 0.2 : 0.12
                      }}
                    />
                  );
                })}
              </div>

              {/* Quick Mute / Status Button */}
              <button
                type="button"
                onClick={ch.onToggle}
                title={ch.fullLabel}
                className={`p-0.5 rounded transition ${
                  !ch.online
                    ? 'text-rose-400/70 hover:text-rose-300'
                    : ch.muted
                      ? 'text-rose-400 bg-rose-500/15'
                      : 'text-[#4be392] hover:bg-[#25c471]/15'
                }`}
              >
                {ch.muted || !ch.online ? (
                  <VolumeX className="w-3 h-3" />
                ) : (
                  <Volume2 className="w-3 h-3" />
                )}
              </button>

              <span
                className={`font-mono text-[8px] font-bold uppercase truncate w-full text-center leading-none ${
                  !ch.online
                    ? 'text-rose-400/80'
                    : ch.muted
                      ? 'text-white/35'
                      : 'text-white/75'
                }`}
              >
                {ch.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function LiveModeView({
  state,
  tournament,
  heroes,
  heroMap,
  clockOffset,
  camStatus,
  emit,
  isStudioFullscreen = false,
  onEnterFullscreen,
  onExitFullscreen,
  onToggleFullscreen,
  onBackToManage,
  adminTheme = 'dark',
  onToggleAdminTheme
}) {
  const {
    broadcastProfileStatus,
    overlayTarget,
    customKeys = [],
    macros = [],
    soundboard = []
  } = useDraft();
  const [deckTab, setDeckTab] = useState(() => {
    try {
      const saved = window.localStorage.getItem('kg2_deck_tab_v1');
      if (['scenes', 'custom', 'macros', 'triggers'].includes(saved)) return saved;
    } catch {
      // ignore
    }
    return 'scenes';
  });
  const [deckSearch, setDeckSearch] = useState('');
  const [showAllGameKeys, setShowAllGameKeys] = useState(false);
  const activeGameId = resolveTournamentGame(tournament || {});
  const activeGameMeta = GAME_PRESETS[activeGameId] || GAME_PRESETS.mlbb;
  const isBrGame = activeGameId === 'freefire' || activeGameId === 'pubgm';

  const gameDeckPads = useMemo(() => {
    if (showAllGameKeys) return DECK_PADS;
    if (isBrGame) return DECK_PADS.filter((p) => BR_COMPATIBLE_PAD_IDS.has(p.id));
    return DECK_PADS.filter((p) => p.group !== 'br');
  }, [isBrGame, showAllGameKeys]);

  const gameDeckGroups = useMemo(() => {
    if (showAllGameKeys) return DECK_GROUPS;
    const allowedIds = new Set(gameDeckPads.map((p) => p.group));
    const filtered = DECK_GROUPS.filter((g) => allowedIds.has(g.id));
    if (isBrGame) {
      // Put Battle Royale group first for Free Fire / PUBG Mobile tournaments
      return [
        ...filtered.filter((g) => g.id === 'br'),
        ...filtered.filter((g) => g.id !== 'br')
      ];
    }
    return filtered;
  }, [gameDeckPads, isBrGame, showAllGameKeys]);
  const [pinnedPadIds, setPinnedPadIds] = useState(() => {
    try {
      const raw = window.localStorage.getItem('kg2_pinned_pads_v1');
      const parsed = JSON.parse(raw || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const togglePinPad = (padId, e) => {
    if (e) e.stopPropagation();
    setPinnedPadIds((prev) => {
      const next = prev.includes(padId) ? prev.filter((id) => id !== padId) : [...prev, padId];
      try {
        window.localStorage.setItem('kg2_pinned_pads_v1', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };
  useEffect(() => {
    try {
      window.localStorage.setItem('kg2_deck_tab_v1', deckTab);
    } catch {
      // ignore
    }
  }, [deckTab]);
  const [showMatchModal, setShowMatchModal] = useState(false);
  const [modalTab, setModalTab] = useState('schedule'); // 'schedule' | 'quick'
  const [showCompletedMatches, setShowCompletedMatches] = useState(false);
  const [quickBlue, setQuickBlue] = useState('');
  const [quickRed, setQuickRed] = useState('');
  const [quickLabel, setQuickLabel] = useState('SHOWMATCH • GAME 1');
  const [quickBo, setQuickBo] = useState(3);
  const [toast, setToast] = useState('');
  const [pvw1PadId, setPvw1PadId] = useState('draft');
  const [pvw2PadId, setPvw2PadId] = useState('ingame-caster');
  const [activePvwSlot, setActivePvwSlot] = useState(1); // 1 | 2
  const [swipeVal, setSwipeVal] = useState(0);
  const [monitorMode, setMonitorMode] = useState('pgm'); // 'pgm' | 'pvw1' | 'pvw2'
  const [selectedGroup, setSelectedGroup] = useState(() => {
    try {
      const saved = window.localStorage.getItem('kg2_deck_group');
      if (
        saved &&
        ['prematch', 'draft', 'ingame', 'break', 'tournament', 'grandfinal', 'pro', 'br', 'favorites', 'all'].includes(saved)
      ) {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'prematch';
  }); // 'prematch' | 'draft' | 'ingame' | 'break' | 'tournament' | 'all'
  const [deckLayout, setDeckLayout] = useState('grouped'); // 'grouped' | 'matrix'
  const [dockTab, setDockTab] = useState(() => {
    try {
      const saved = window.localStorage.getItem('kg2_dock_tab');
      if (saved === 'scene' || saved === 'cameras' || saved === 'engagement') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'scene';
  }); // 'scene' | 'cameras' | 'engagement'
  const audioMixerRef = useRef(null);
  const [directLive, setDirectLive] = useState(false);
  const [openGroups, setOpenGroups] = useState({
    prematch: true,
    draft: true,
    ingame: false,
    break: false,
    tournament: false,
    grandfinal: false
  });
  const toggleGroupOpen = (id) =>
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));

  useEffect(() => {
    try {
      window.localStorage.setItem('kg2_deck_group', selectedGroup);
    } catch {
      // ignore
    }
  }, [selectedGroup]);

  useEffect(() => {
    try {
      window.localStorage.setItem('kg2_dock_tab', dockTab);
    } catch {
      // ignore
    }
  }, [dockTab]);
  const [cdMinutes, setCdMinutes] = useState(5);
  const [cdSeconds, setCdSeconds] = useState(0);
  const [showTransitionPicker, setShowTransitionPicker] = useState(false);
  const [showHotkeys, setShowHotkeys] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showPostMatchModal, setShowPostMatchModal] = useState(false);
  const [showMultiview, setShowMultiview] = useState(false);
  const [monitorAudioSource, setMonitorAudioSource] = useState('off'); // 'off' | 'pvw' | 'pgm'
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [autoFullscreen, setAutoFullscreen] = useState(() => {
    try {
      return window.localStorage.getItem('kg2_streamdeck_autofullscreen') !== 'false';
    } catch {
      return true;
    }
  });
  const [cbSafe, setCbSafe] = useState(() => {
    try {
      return window.localStorage.getItem('kg2_cb_safe_ui') !== 'false';
    } catch {
      return true;
    }
  });
  const userDismissedFsRef = useRef(false);
  const prevFsRef = useRef(isStudioFullscreen);
  const confirm = useConfirm();

  useEffect(() => {
    try {
      window.localStorage.setItem('kg2_cb_safe_ui', cbSafe ? 'true' : 'false');
    } catch {
      // ignore
    }
  }, [cbSafe]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'kg2_streamdeck_autofullscreen',
        autoFullscreen ? 'true' : 'false'
      );
    } catch {
      // ignore
    }
  }, [autoFullscreen]);

  // Track if user pressed ESC or exited fullscreen manually so we don't fight them
  useEffect(() => {
    if (prevFsRef.current && !isStudioFullscreen) {
      userDismissedFsRef.current = true;
    }
    prevFsRef.current = isStudioFullscreen;
  }, [isStudioFullscreen]);

  // Auto-enter native fullscreen on first user gesture if opened directly on /admin?view=stream
  useEffect(() => {
    if (!autoFullscreen || isStudioFullscreen || userDismissedFsRef.current || !onEnterFullscreen) {
      return undefined;
    }
    const triggerOnFirstGesture = (e) => {
      if (e.target?.closest?.('[data-no-autofs="true"]')) return;
      onEnterFullscreen();
    };
    window.addEventListener('pointerdown', triggerOnFirstGesture, { once: true, capture: true });
    return () => {
      window.removeEventListener('pointerdown', triggerOnFirstGesture, { capture: true });
    };
  }, [autoFullscreen, isStudioFullscreen, onEnterFullscreen]);

  const handleManualToggleFullscreen = () => {
    if (isStudioFullscreen) {
      userDismissedFsRef.current = true;
      onExitFullscreen?.();
    } else {
      userDismissedFsRef.current = false;
      onToggleFullscreen?.();
    }
  };

  const onlineCameraCount = CAMERA_SLOTS.filter((s) => Boolean(camStatus?.[s.id])).length;

  const broadcast = state.broadcast || {};
  const ingame = broadcast.ingame || {};
  const activeScene = broadcast.activeScene || 'draft';
  const sfxEnabled = broadcast.sfxEnabled !== false;
  const activeRef = state.match?.activeMatchRef || null;

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };
  const saveTournamentProfile = () => {
    emit('broadcast-profile:save', {}, (result) =>
      showToast(result?.ok ? 'Profil siaran turnamen disimpan untuk match berikutnya.' : result?.error || 'Gagal menyimpan profil.'));
  };
  const applyTournamentProfile = async () => {
    const ok = await confirm({
      title: 'Terapkan profil siaran turnamen?',
      message: 'Tema, audio, tata letak, dan konfigurasi kamera match ini akan berubah. Skor, draft, dan scene yang sedang tayang tetap sama.',
      confirmText: 'Terapkan Profil',
      variant: 'save'
    });
    if (!ok) return;
    emit('broadcast-profile:apply', {}, (result) =>
      showToast(result?.ok ? 'Profil turnamen diterapkan.' : result?.error || 'Gagal menerapkan profil.'));
  };

  // Apply 1 Full MLBB Theme Pack across ALL 20 Stream Deck Keys!
  const applyThemePack = async (packId) => {
    const pack = MLBB_THEME_PACKS.find((p) => p.id === packId);
    if (!pack) return;
    const ok = await confirm({
      title: `Terapkan Paket Tema "${pack.name}"?`,
      message: 'Seluruh 20 Key Stream Deck (Opening, Draft, Header In-Game, Caster, Jeda Skor, Klasemen, Bracket & Stinger) akan langsung mengikuti warna & gaya paket tema ini.',
      confirmText: 'Ya, Terapkan Tema',
      variant: 'save'
    });
    if (!ok) return;
    emit('theme:update', {
      packId: pack.id,
      template: pack.template,
      bgColor: pack.bgColor,
      bgOpacity: pack.bgOpacity,
      accentColor: pack.accentColor,
      secondaryColor: pack.secondaryColor,
      blueColor: pack.blueColor,
      redColor: pack.redColor
    });
    emit('broadcast:update', {
      ingame: { headerStyle: pack.headerStyle, mode: 'custom' }
    });
    showToast(`Tema Paket "${pack.name}" diterapkan ke seluruh 20 Key!`);
  };

  // Dynamic Custom Stream Key pads (so Custom Keys work seamlessly with PVW -> TAKE / CUT / T-Bar & Audio Mixer)
  const customPads = useMemo(
    () =>
      (customKeys || []).map((ck, idx) => ({
        id: `custom:${ck.id}`,
        group: 'custom',
        scene: 'custom-key',
        patch: { activeCustomKeyId: ck.id },
        key: ck.keyCode || `C${idx + 1}`,
        label: ck.label || `Custom ${idx + 1}`,
        sub: ck.sub || ck.type || 'Custom Key',
        icon: Layers,
        accent: ck.accent || '#25c471',
        isCustomKey: true,
        customKeyId: ck.id
      })),
    [customKeys]
  );

  const allPads = useMemo(() => [...DECK_PADS, ...customPads], [customPads]);

  // Determine which pad is currently LIVE (PGM)
  const isPadLive = (pad) => {
    if (pad.isAction) return false;
    if (pad.isCustomKey) {
      return activeScene === 'custom-key' && broadcast.activeCustomKeyId === pad.customKeyId;
    }
    if (pad.scene !== activeScene) return false;
    if (pad.id === 'opening-reticle') return (broadcast.openingStyle || 'tactical-reticle') === 'tactical-reticle';
    if (pad.id === 'opening-countdown') return broadcast.openingStyle === 'countdown';
    if (pad.id === 'opening-livenow') return broadcast.openingStyle === 'live-now';
    if (pad.id === 'lineup-blue') return broadcast.lineup?.mode === 'blue';
    if (pad.id === 'lineup-red') return broadcast.lineup?.mode === 'red';
    if (pad.id === 'lineup-both') return (broadcast.lineup?.mode || 'both') === 'both';
    if (pad.id === 'fullcam-dual') return (broadcast.fullCamLayout || 'dual') === 'dual';
    if (pad.id === 'fullcam-single') return broadcast.fullCamLayout === 'single';
    if (pad.id === 'ingame-caster') {
      const slot = broadcast.ingame?.casterCamSlot || 'caster1';
      return slot !== 'caster2' && slot !== 'dual';
    }
    if (pad.id === 'ingame-caster2') return broadcast.ingame?.casterCamSlot === 'caster2';
    if (pad.id === 'ingame-dual-caster') return broadcast.ingame?.casterCamSlot === 'dual';
    if (pad.id === 'break-center') return (broadcast.breakScore?.layout || 'bottom-center') === 'bottom-center';
    if (pad.id === 'break-left') return broadcast.breakScore?.layout === 'bottom-left';
    if (pad.id === 'break-caster') return broadcast.breakScore?.layout === 'bottom-center-caster';
    return true;
  };

  const livePad = allPads.find(isPadLive) || DECK_PADS[0];
  const pvw1Pad = allPads.find((p) => p.id === pvw1PadId) || DECK_PADS[0];
  const pvw2Pad = allPads.find((p) => p.id === pvw2PadId) || DECK_PADS[1];
  const queuedPad = activePvwSlot === 2 ? pvw2Pad : pvw1Pad;
  const queuedPadId = queuedPad?.id || null;
  const queuedCustomKeyId = queuedPad?.isCustomKey ? queuedPad.customKeyId : '';
  const isEditingPvw = monitorMode === 'pvw1' || monitorMode === 'pvw2';
  const editingPvwPad = monitorMode === 'pvw1' ? pvw1Pad : monitorMode === 'pvw2' ? pvw2Pad : null;
  const controlPad = editingPvwPad || livePad;
  const controlScene = controlPad?.scene || activeScene;

  // Camera health indicator for camera-dependent Stream Keys (Green = Connected, Amber = Partial, Red = Disconnected, null = No camera needed)
  const getPadCamHealth = (pad) => {
    const req = pad?.requiredCams;
    if (!Array.isArray(req) || req.length === 0) return null;
    const online = req.filter((slotId) => Boolean(camStatus?.[slotId])).length;
    const total = req.length;
    if (pad.camMode === 'any') {
      return online >= 1
        ? { status: 'ok', label: 'CAM', title: 'Kamera Caster terhubung' }
        : { status: 'off', label: 'NO CAM', title: 'Kamera Caster belum terhubung' };
    }
    if (online === total) {
      return { status: 'ok', label: `${online}/${total}`, title: `Semua kamera terhubung (${online}/${total})` };
    }
    if (online > 0) {
      return { status: 'partial', label: `${online}/${total}`, title: `Sebagian kamera terhubung (${online}/${total})` };
    }
    return { status: 'off', label: `0/${total}`, title: `Kamera belum terhubung (0/${total})` };
  };

  const buildPreviewState = (pad) =>
    pad && pad.patch
      ? {
          ...state,
          broadcast: {
            ...broadcast,
            ...pad.patch,
            ingame: pad.patch.ingame
              ? { ...(broadcast.ingame || {}), ...pad.patch.ingame }
              : broadcast.ingame,
            lineup: pad.patch.lineup
              ? { ...(broadcast.lineup || {}), ...pad.patch.lineup }
              : broadcast.lineup,
            breakScore: pad.patch.breakScore
              ? { ...(broadcast.breakScore || {}), ...pad.patch.breakScore }
              : broadcast.breakScore
          }
        }
      : state;

  const setQueuedPadId = (padId) => {
    if (activePvwSlot === 2) {
      setPvw2PadId(padId);
    } else {
      setPvw1PadId(padId);
    }
  };

  const triggerPanicScene = (sceneId, label) => {
    const pad = DECK_PADS.find((p) => p.scene === sceneId);
    if (pad) {
      executeTake(pad, true);
    } else {
      emit('broadcast:setScene', { scene: sceneId });
    }
    showToast(`PANIC SWITCH → ${label} tayang di OBS!`);
  };

  // Global Studio Keyboard Hotkeys (disabled while typing in inputs/modals)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (showMatchModal) return;
      const tag = (e.target?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) {
        return;
      }

      // Space = Transition (Preview -> Live with Stinger)
      if (e.code === 'Space' && !e.altKey && !e.ctrlKey && !e.metaKey) {
        if (tag === 'BUTTON') return;
        if (queuedPad && !queuedPad.isAction) {
          e.preventDefault();
          executeTake(queuedPad, true);
        }
        return;
      }

      // Shift+Enter = Hard Cut (Preview -> Live without Stinger)
      if (e.code === 'Enter' && e.shiftKey && !e.altKey && !e.ctrlKey) {
        if (queuedPad && !queuedPad.isAction) {
          e.preventDefault();
          executeTake(queuedPad, false);
        }
        return;
      }

      // Alt+B = Panic BRB, Alt+T = Panic Tech Pause
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const k = e.key.toLowerCase();
        if (k === 'b') {
          e.preventDefault();
          triggerPanicScene('brb', 'Break / BRB');
          return;
        }
        if (k === 't') {
          e.preventDefault();
          triggerPanicScene('tech-pause', 'Tech Pause');
          return;
        }
        if (k === 'f') {
          e.preventDefault();
          handleManualToggleFullscreen();
          return;
        }
        const tabMap = {
          '1': 'prematch',
          '2': 'draft',
          '3': 'ingame',
          '4': 'break',
          '5': 'tournament',
          '6': 'grandfinal',
          '7': 'pro',
          '8': 'br'
        };
        if (tabMap[k]) {
          e.preventDefault();
          setSelectedGroup(tabMap[k]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Execute transition of queued PVW pad -> Live PGM on OBS
  const executeTake = (targetPad, withStinger = true) => {
    const pad = targetPad || queuedPad;
    if (!pad) return;
    if (pad.isAction) {
      emit('broadcast:triggerStinger');
      setSwipeVal(0);
      showToast('Stinger Wipe dijalankan!');
      return;
    }
    if (pad.patch) {
      emit('broadcast:update', pad.patch);
    }
    emit('broadcast:setScene', { scene: pad.scene, withStinger });
    setSwipeVal(0);
    setMonitorMode('pgm');
    showToast(`LIVE ON AIR: ${pad.label}`);
  };

  // Keyboard shortcuts: Enter/Space = Swipe/TAKE queued key, S = Stinger, M = Mute
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if ((e.key === 'Enter' || e.key === ' ') && queuedPad) {
        e.preventDefault();
        executeTake(queuedPad, true);
        return;
      }
      if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        emit('broadcast:triggerStinger');
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        emit('broadcast:update', { sfxEnabled: !sfxEnabled });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [emit, sfxEnabled, queuedPad]);

  const teamMap = useMemo(() => {
    const m = new Map();
    (tournament?.participants || []).forEach((t) => m.set(t.id, t));
    return m;
  }, [tournament?.participants]);

  // Collect all matches (upcoming + completed) from Group Stage, Runner-Up Qual, and Playoff Bracket
  const allTournamentMatches = useMemo(() => {
    if (!tournament) return [];
    const list = [];
    (tournament.groups || []).forEach((g) => {
      (g.matches || []).forEach((m, idx) => {
        if (m.blueId && m.redId) {
          list.push({
            id: `${g.id}-${m.id}`,
            stage: `${g.name} • MATCH ${idx + 1}`,
            bestOf: tournament.config?.groupBestOf || 3,
            blueId: m.blueId,
            redId: m.redId,
            blueScore: Number(m.blueScore) || 0,
            redScore: Number(m.redScore) || 0,
            completed: Boolean(m.completed),
            ref: {
              tournamentId: tournament.id,
              source: 'group',
              groupId: g.id,
              matchId: m.id,
              blueId: m.blueId,
              redId: m.redId
            }
          });
        }
      });
    });
    (tournament.qualGroups || []).forEach((g) => {
      (g.matches || []).forEach((m, idx) => {
        if (m.blueId && m.redId) {
          list.push({
            id: `${g.id}-${m.id}`,
            stage: `${g.name} • MATCH ${idx + 1}`,
            bestOf: tournament.config?.qualBestOf || 3,
            blueId: m.blueId,
            redId: m.redId,
            blueScore: Number(m.blueScore) || 0,
            redScore: Number(m.redScore) || 0,
            completed: Boolean(m.completed),
            ref: {
              tournamentId: tournament.id,
              source: 'qual',
              groupId: g.id,
              matchId: m.id,
              blueId: m.blueId,
              redId: m.redId
            }
          });
        }
      });
    });
    (tournament.playoffMatches || []).forEach((m) => {
      if (m.blueId && m.redId) {
        list.push({
          id: `po-${m.id}`,
          stage: `${m.round} • ${m.label}`,
          bestOf:
            Number(m.bestOf) ||
            (m.bracket === 'final'
              ? tournament.config?.grandFinalBestOf || 5
              : tournament.config?.playoffBestOf || 3),
          blueId: m.blueId,
          redId: m.redId,
          blueScore: Number(m.blueScore) || 0,
          redScore: Number(m.redScore) || 0,
          completed: Boolean(m.completed),
          ref: {
            tournamentId: tournament.id,
            source: 'playoff',
            groupId: null,
            matchId: m.id,
            blueId: m.blueId,
            redId: m.redId
          }
        });
      }
    });
    return list;
  }, [tournament]);

  const scheduleMatches = useMemo(
    () => allTournamentMatches.filter((m) => !m.completed),
    [allTournamentMatches]
  );

  const displayedModalMatches = useMemo(
    () => (showCompletedMatches || scheduleMatches.length === 0 ? allTournamentMatches : scheduleMatches),
    [showCompletedMatches, scheduleMatches, allTournamentMatches]
  );

  const loadTournamentMatch = async (item) => {
    const bTeam = teamMap.get(item.blueId);
    const rTeam = teamMap.get(item.redId);
    if (!bTeam || !rTeam) return;

    const ok = await confirm({
      title: `Muat Match "${bTeam.name} vs ${rTeam.name}"?`,
      message: 'Draft Pick dan statistik In-Game saat ini akan di-reset untuk memulai pertandingan yang dipilih.',
      confirmText: 'Ya, Muat & Reset Draft',
      variant: 'reset'
    });
    if (!ok) return;

    emit(
      'live:switch-match',
      {
        tournamentId: item.ref.tournamentId,
        matchId: item.ref.matchId,
        setAsMainOverlay: true
      },
      (res) => {
        if (!res?.ok) {
          showToast(res?.error || 'Gagal berpindah match.');
          return;
        }
        // Keep browser URL synced if user opened /admin?tournamentId=...&matchId=...
        const sp = new URLSearchParams(window.location.search);
        if (sp.has('matchId') || sp.has('tournamentId')) {
          sp.set('tournamentId', item.ref.tournamentId);
          sp.set('matchId', item.ref.matchId);
          window.history.replaceState({}, '', `${window.location.pathname}?${sp.toString()}`);
        }
        emit('match:update', {
          match: {
            tournamentName: tournament.name,
            tournamentLogo: tournament.logo || '/brand/kg2-tournament-logo.png',
            matchLabel: item.stage,
            bestOf: item.bestOf,
            activeMatchRef: item.ref
          },
          blue: {
            teamId: bTeam.id,
            name: bTeam.name,
            shortName: bTeam.shortName || bTeam.name.slice(0, 4).toUpperCase(),
            logo: bTeam.logo || '',
            score: Number(item.blueScore) || 0,
            players: bTeam.players || ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5'],
            roles: bTeam.roles || [...DEFAULT_PLAYER_ROLES],
            playerPhotos: Array.isArray(bTeam.playerPhotos) ? bTeam.playerPhotos : ['', '', '', '', '']
          },
          red: {
            teamId: rTeam.id,
            name: rTeam.name,
            shortName: rTeam.shortName || rTeam.name.slice(0, 4).toUpperCase(),
            logo: rTeam.logo || '',
            score: Number(item.redScore) || 0,
            players: rTeam.players || ['Player 6', 'Player 7', 'Player 8', 'Player 9', 'Player 10'],
            roles: rTeam.roles || [...DEFAULT_PLAYER_ROLES],
            playerPhotos: Array.isArray(rTeam.playerPhotos) ? rTeam.playerPhotos : ['', '', '', '', '']
          }
        });
        emit('broadcast:update', {
          grandFinal: {
            bluePhotos: Array.isArray(bTeam.playerPhotos) ? bTeam.playerPhotos : ['', '', '', '', ''],
            redPhotos: Array.isArray(rTeam.playerPhotos) ? rTeam.playerPhotos : ['', '', '', '', '']
          }
        });
        emit('draft:resetDraft');
        emit('broadcast:resetIngame');
        emit('broadcast:setScene', { scene: 'vs' });
        setShowMatchModal(false);
        showToast(`Match "${bTeam.name} vs ${rTeam.name}" aktif & tayang!`);
      }
    );
  };

  const startQuickMatch = async () => {
    const b = quickBlue.trim() || 'TEAM BLUE';
    const r = quickRed.trim() || 'TEAM RED';
    const ok = await confirm({
      title: `Mulai Quick Match "${b} vs ${r}"?`,
      message: 'Draft Pick dan statistik In-Game saat ini akan di-reset untuk memulai Quick Match baru.',
      confirmText: 'Ya, Mulai Quick Match',
      variant: 'reset'
    });
    if (!ok) return;
    emit('live:switch-match', { quick: true, setAsMainOverlay: true }, () => {
      const sp = new URLSearchParams(window.location.search);
      if (sp.has('matchId')) {
        sp.delete('matchId');
        const q = sp.toString();
        window.history.replaceState({}, '', q ? `${window.location.pathname}?${q}` : window.location.pathname);
      }
      emit('match:update', {
        match: {
          matchLabel: quickLabel.trim() || 'QUICK MATCH',
          bestOf: Number(quickBo) || 3,
          activeMatchRef: { source: 'quick' }
        },
        blue: {
          teamId: null,
          name: b,
          shortName: b.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'BLU',
          logo: '',
          score: 0,
          players: ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5'],
          roles: [...DEFAULT_PLAYER_ROLES]
        },
        red: {
          teamId: null,
          name: r,
          shortName: r.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'RED',
          logo: '',
          score: 0,
          players: ['Player 6', 'Player 7', 'Player 8', 'Player 9', 'Player 10'],
          roles: [...DEFAULT_PLAYER_ROLES]
        }
      });
      emit('draft:resetDraft');
      emit('broadcast:resetIngame');
      emit('broadcast:setScene', { scene: 'vs' });
      setShowMatchModal(false);
      showToast(`Quick Match "${b} vs ${r}" dimulai!`);
    });
  };

  const updateScore = (side, delta) => {
    const cur = Number(state.teams[side].score) || 0;
    emit('match:update', {
      [side]: { ...state.teams[side], score: Math.max(0, cur + delta) }
    });
  };

  const handleNextGame = async () => {
    const ok = await confirm({
      title: 'Lanjut ke Game Berikutnya?',
      message: 'Posisi Blue Side & Red Side akan ditukar dan seluruh Ban/Pick Draft serta statistik In-Game akan di-reset untuk game selanjutnya.',
      confirmText: 'Ya, Reset & Tukar Side',
      variant: 'reset'
    });
    if (!ok) return;
    emit('draft:swapSides');
    emit('draft:resetDraft');
    emit('broadcast:resetIngame');
    emit('broadcast:setScene', { scene: 'draft' });
    showToast('Lanjut Game Berikutnya (Side ditukar & Draft direset)!');
  };

  const handleCommitMatchResult = async () => {
    const ok = await confirm({
      title: 'Simpan Skor ke Klasemen / Bracket?',
      message: `Skor saat ini (${state.teams.blue.name} ${state.teams.blue.score ?? 0} - ${state.teams.red.score ?? 0} ${state.teams.red.name}) akan disimpan dan pertandingan ditandai selesai di turnamen.`,
      confirmText: 'Ya, Simpan Skor',
      variant: 'save'
    });
    if (!ok) return;
    emit('tournament:commitActiveMatch', { completed: true }, (res) => {
      if (res?.ok) {
        showToast(`Skor (${res.blueScore}–${res.redScore}) tersimpan ke Klasemen / Playoff Bracket!`);
        setShowPostMatchModal(true);
      } else {
        showToast(res?.error || 'Gagal menyimpan skor ke turnamen.');
      }
    });
  };

  const applyMatchFlowStep = (stepId) => {
    if (stepId === 'pick') {
      setShowMatchModal(true);
      return;
    }
    if (stepId === 'vs') {
      setQueuedPadId('vs');
      setMonitorMode('pvw1');
      setSelectedGroup('prematch');
      showToast('Step 2: Match VS siap di Preview — klik Transition untuk tayang!');
      return;
    }
    if (stepId === 'draft') {
      setQueuedPadId('draft');
      setMonitorMode('pvw1');
      setSelectedGroup('draft');
      setDockTab('scene');
      showToast('Step 3: Draft Pick siap di Preview!');
      return;
    }
    if (stepId === 'ingame') {
      setQueuedPadId('ingame-caster');
      setMonitorMode('pvw1');
      setSelectedGroup('ingame');
      setDockTab('scene');
      showToast('Step 4: In-Game HUD siap di Preview!');
      return;
    }
    if (stepId === 'winner') {
      setQueuedPadId('victory');
      setMonitorMode('pvw1');
      setSelectedGroup('break');
      setDockTab('scene');
      showToast('Step 5: Match Winner siap di Preview — lalu klik Simpan Skor!');
    }
  };

  const currentFlowIdx = FLOW_ORDER.indexOf(
    livePad?.id || (activeScene === 'ingame-clean' ? 'ingame' : activeScene)
  );
  const nextFlowScene =
    FLOW_ORDER[(currentFlowIdx + 1) % FLOW_ORDER.length] || 'draft';
  const nextPadMeta = DECK_PADS.find((p) => p.id === nextFlowScene);

  useEffect(() => {
    if (showAllGameKeys) return;
    if (selectedGroup === 'all' || selectedGroup === 'favorites') return;
    const valid = gameDeckGroups.some((g) => g.id === selectedGroup);
    if (!valid) {
      setSelectedGroup(isBrGame ? 'br' : 'prematch');
    }
  }, [activeGameId, isBrGame, showAllGameKeys, gameDeckGroups, selectedGroup]);

  const visibleGroups = useMemo(
    () =>
      selectedGroup === 'all'
        ? gameDeckGroups
        : gameDeckGroups.filter((g) => g.id === selectedGroup),
    [selectedGroup, gameDeckGroups]
  );

  const filteredMatrixPads = useMemo(
    () =>
      selectedGroup === 'all'
        ? gameDeckPads
        : gameDeckPads.filter((p) => p.group === selectedGroup),
    [selectedGroup, gameDeckPads]
  );

  const getGroupGridClass = (count, isSingleGroup) => {
    if (isSingleGroup) {
      if (count === 3) return 'grid-cols-1 sm:grid-cols-3';
      if (count === 4) return 'grid-cols-2 sm:grid-cols-4';
      return 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5';
    }
    if (count === 3) return 'grid-cols-1 sm:grid-cols-3';
    if (count === 5) return 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5';
    return 'grid-cols-2 sm:grid-cols-4';
  };

  const renderDeckPad = (pad, { spacious = false, showGroupTag = false } = {}) => {
    const Icon = pad.icon;
    const live = isPadLive(pad);
    const queued = queuedPadId === pad.id;
    const groupMeta = showGroupTag
      ? DECK_GROUPS.find((g) => g.id === pad.group)
      : null;

    return (
      <button
        key={pad.id}
        type="button"
        aria-pressed={live || queued}
        title={`${pad.label} — ${pad.sub} (${pad.key})`}
        onClick={() => {
          if (pad.isAction) {
            setQueuedPadId(pad.id);
            return;
          }
          setQueuedPadId(pad.id);
          setMonitorMode('pvw');
        }}
        className={`group relative rounded-[12px] text-left border transition-all duration-150 flex flex-col justify-between active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25c471] ${
          spacious ? 'p-3 min-h-[94px]' : 'p-2.5 min-h-[78px]'
        } ${
          live
            ? 'bg-[#10261b] border-[#25c471] text-white shadow-[0_0_18px_rgba(37,196,113,0.16)]'
            : queued
              ? 'bg-[#241e10] border-[#d4b675] text-white shadow-[0_0_18px_rgba(212,182,117,0.16)]'
              : 'admin-bg-surface hover:bg-[#151d18] border-white/[0.08] hover:border-white/25 text-white/85'
        }`}
      >
        {/* Top Hardware LED Bar */}
        <span
          className="absolute top-0 left-3 right-3 h-[2.5px] rounded-b-full transition-opacity"
          style={{
            backgroundColor: live ? '#25c471' : queued ? '#d4b675' : pad.accent,
            opacity: live || queued ? 1 : 0.35
          }}
        />

        <div className="flex items-center justify-between gap-1.5 pt-0.5">
          <span
            className={`${spacious ? 'w-7 h-7 rounded-[8px]' : 'w-6 h-6 rounded-[7px]'} flex items-center justify-center border shrink-0`}
            style={{
              backgroundColor: live
                ? 'rgba(37,196,113,0.18)'
                : queued
                  ? 'rgba(212,182,117,0.18)'
                  : 'rgba(255,255,255,0.04)',
              borderColor: live
                ? 'rgba(37,196,113,0.45)'
                : queued
                  ? 'rgba(212,182,117,0.45)'
                  : 'rgba(255,255,255,0.08)',
              color: live ? '#4be392' : queued ? '#d4b675' : pad.accent
            }}
          >
            <Icon className={spacious ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
          </span>

          <span
            className={`font-mono text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase shrink-0 ${
              live
                ? 'bg-[#25c471] text-[#060807]'
                : queued
                  ? 'bg-[#d4b675] text-[#060807]'
                  : 'bg-white/[0.05] text-white/45'
            }`}
          >
            {live ? 'LIVE' : queued ? 'PVW' : pad.key}
          </span>
        </div>

        <div className="mt-2 min-w-0">
          <div
            className={`${spacious ? 'text-[12.5px]' : 'text-[11.5px]'} font-semibold leading-tight truncate text-white`}
          >
            {pad.label}
          </div>
          <div className="text-[10px] text-white/50 truncate mt-0.5">
            {pad.sub}
          </div>
          {groupMeta && (
            <div className="mt-1 inline-flex items-center gap-1 text-[8.5px] font-mono uppercase tracking-wider text-white/40">
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: groupMeta.accent }}
              />
              <span className="truncate">{groupMeta.shortLabel}</span>
            </div>
          )}
        </div>
      </button>
    );
  };

  return (
    <div
      data-cb-mode={cbSafe ? 'safe' : 'classic'}
      className={`w-full mx-auto flex flex-col transition-all ${
        isStudioFullscreen
          ? 'xl:h-screen xl:overflow-hidden px-3 sm:px-4 py-2.5 gap-2.5'
          : 'xl:h-[calc(100vh-56px)] xl:overflow-hidden px-3 sm:px-5 py-3 gap-3'
      }`}
    >
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-white text-[#0b0d0e] text-xs font-semibold px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2">
          <Check className="w-4 h-4 text-[#16a34a]" />
          {toast}
        </div>
      )}

      {/* Real-time Admin Headphone Monitor (PFL) — Plays real Camera Mics + Scene Backsound when TES SUARA is ON */}
      {monitorAudioSource !== 'off' && (
        <>
          <PersistentCameraAudio state={state} onlyWhenVisible={false} />
          <SceneBacksoundPlayer
            state={monitorAudioSource === 'pvw' ? buildPreviewState(queuedPad || pvw1Pad) : state}
            displayedScene={
              monitorAudioSource === 'pvw' ? (queuedPad || pvw1Pad)?.scene : activeScene
            }
            previewBackdrop={false}
          />
        </>
      )}

      {/* ================= ZONE 1: SLIM OBS TOP MATCH BAR ================= */}
      <div className="admin-pane shrink-0 admin-bg-surface border border-white/[0.08] rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowMatchModal(true)}
            className="inline-flex items-center gap-1.5 bg-white hover:bg-white/90 text-[#0b0d0e] text-[11.5px] font-semibold px-3 py-1.5 rounded-md transition shrink-0"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Pilih Match</span>
          </button>

          {/* Compact Scoreboard */}
          <div className="flex flex-wrap items-center gap-2 admin-bg-canvas border border-white/[0.08] rounded-md px-2.5 py-1">
            <span className="text-[11.5px] font-semibold text-[#60a5fa] uppercase truncate max-w-[140px]">
              {state.teams.blue.name}
            </span>
            <div className="flex items-center gap-1 bg-white/[0.04] rounded px-1 py-0.5">
              <button
                type="button"
                onClick={() => updateScore('blue', -1)}
                className="p-0.5 text-white/45 hover:text-white"
                aria-label="Kurangi skor Blue"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="font-display text-sm font-bold text-white px-1 tabular-nums leading-none">
                {state.teams.blue.score ?? 0}
              </span>
              <button
                type="button"
                onClick={() => updateScore('blue', 1)}
                className="p-0.5 text-white/45 hover:text-white"
                aria-label="Tambah skor Blue"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>

            <span className="text-white/25 font-bold text-xs">:</span>

            <div className="flex items-center gap-1 bg-white/[0.04] rounded px-1 py-0.5">
              <button
                type="button"
                onClick={() => updateScore('red', -1)}
                className="p-0.5 text-white/45 hover:text-white"
                aria-label="Kurangi skor Red"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="font-display text-sm font-bold text-white px-1 tabular-nums leading-none">
                {state.teams.red.score ?? 0}
              </span>
              <button
                type="button"
                onClick={() => updateScore('red', 1)}
                className="p-0.5 text-white/45 hover:text-white"
                aria-label="Tambah skor Red"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
            <span className="text-[11.5px] font-semibold text-[#fb7185] uppercase truncate max-w-[140px]">
              {state.teams.red.name}
            </span>
            <span className="hidden md:inline text-[10.5px] font-mono text-white/45 border-l border-white/[0.08] pl-2">
              {state.match.matchLabel}
            </span>
            <select
              value={Number(state.match.bestOf) || 3}
              onChange={(e) =>
                emit('match:update', {
                  match: { ...state.match, bestOf: Number(e.target.value) || 3 }
                })
              }
              title="Ubah format Best Of (BO) match aktif"
              className="bg-white/[0.05] border border-white/[0.1] rounded text-[#d4b675] font-mono text-[10.5px] font-semibold px-1.5 py-0.5 focus:outline-none"
            >
              {[1, 3, 5, 7].map((bo) => (
                <option key={bo} value={bo} className="admin-bg-surface text-white">
                  BO{bo}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Live Camera Status Strip right in the top bar (Colorblind-Safe: Blue ✓ vs Orange ✕ + Dashed Border) */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="hidden lg:inline font-mono text-[9.5px] uppercase text-white/55 mr-0.5">
            Cam:
          </span>
          {CAMERA_SLOTS.map((slot) => {
            const isOnline = Boolean(camStatus?.[slot.id]);
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => setDockTab('cameras')}
                title={`${slot.label}: ${isOnline ? 'TERHUBUNG' : 'TIDAK TERHUBUNG'} — klik untuk buka tab Kamera`}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[9.5px] font-semibold border transition ${
                  isOnline
                    ? cbSafe
                      ? 'bg-sky-500/15 border-sky-400/55 text-sky-200'
                      : 'bg-[#25c471]/15 border-[#25c471]/45 text-[#4be392]'
                    : cbSafe
                      ? 'bg-orange-500/12 border-orange-400/55 border-dashed text-orange-200 hover:bg-orange-500/20'
                      : 'bg-rose-500/12 border-rose-500/45 border-dashed text-rose-200 hover:bg-rose-500/20'
                }`}
              >
                <span className="font-bold leading-none">{isOnline ? '✓' : '✕'}</span>
                <span>{slot.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================= 5-STEP LIVE MATCH FLOW BAR ================= */}
      <div className="admin-pane shrink-0 admin-bg-surface border border-white/[0.07] rounded-lg px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          <span className="font-mono text-[9.5px] uppercase tracking-wider text-white/35 mr-1">
            Alur Match:
          </span>
          {[
            { id: 'pick', num: '1', label: 'Pilih Match', active: showMatchModal },
            { id: 'vs', num: '2', label: 'VS / Intro', active: activeScene === 'vs' || pvw1PadId === 'vs' },
            { id: 'draft', num: '3', label: 'Draft Pick', active: activeScene === 'draft' || pvw1PadId === 'draft' },
            {
              id: 'ingame',
              num: '4',
              label: 'In-Game',
              active: ['ingame', 'ingame-caster', 'ingame-clean'].includes(activeScene)
            },
            { id: 'winner', num: '5', label: 'Winner & Simpan', active: activeScene === 'victory' }
          ].map((step, idx, arr) => (
            <React.Fragment key={step.id}>
              <button
                type="button"
                onClick={() => applyMatchFlowStep(step.id)}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition ${
                  step.active
                    ? 'bg-[#25c471]/18 text-[#4be392] border border-[#25c471]/35'
                    : 'text-white/60 hover:text-white hover:bg-white/[0.05] border border-transparent'
                }`}
              >
                <span className="font-mono text-[9.5px] font-bold opacity-75">{step.num}.</span>
                <span>{step.label}</span>
              </button>
              {idx < arr.length - 1 && (
                <ChevronRight className="w-3 h-3 text-white/20 shrink-0" />
              )}
            </React.Fragment>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            const closingPad = DECK_PADS.find((p) => p.id === 'closing');
            if (closingPad) {
              setQueuedPadId('closing');
              setMonitorMode('pvw1');
              showToast('Closing Siaran siap di Preview — klik Transition untuk tutup siaran.');
            }
          }}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-mono text-white/50 hover:text-[#d4b675] hover:bg-white/[0.04] transition"
          title="Siapkan layar Closing untuk mengakhiri siaran"
        >
          <Sparkles className="w-3 h-3" />
          <span>Tutup Siaran</span>
        </button>
      </div>

      {showHotkeys && (
        <div className="admin-bg-surface border border-white/[0.08] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] text-white/75">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-white/10 border border-white/15 text-white mr-1">Space</kbd>
              Transition (PVW → LIVE)
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-white/10 border border-white/15 text-white mr-1">Shift+Enter</kbd>
              Hard Cut
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/35 text-rose-200 mr-1">Alt+B</kbd>
              Panic BRB
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/35 text-amber-200 mr-1">Alt+T</kbd>
              Tech Pause
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-white/10 border border-white/15 text-white mr-1">Alt+1..6</kbd>
              Pindah Tab Kategori
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-[#25c471]/20 border border-[#25c471]/40 text-[#4be392] mr-1">Alt+F</kbd>
              Fullscreen Studio
            </span>
          </div>
          <span className="text-[10px] text-white/40">Otomatis nonaktif saat mengetik di kolom input</span>
        </div>
      )}

      {/* ================= OBS STUDIO MODE TOP STAGE: PREVIEW (LEFT) | TRANSITION (CENTER) | PROGRAM (RIGHT) ================= */}
      {(() => {
        const pvwPad = queuedPad || pvw1Pad;
        const pvwState = buildPreviewState(pvwPad);
        const pvwCam = getPadCamHealth(pvwPad);
        const pgmCam = getPadCamHealth(livePad);

        const renderCamPill = (health) => {
          if (!health) return null;
          if (health.status === 'ok') {
            return (
              <span
                title={health.title}
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border font-mono text-[9.5px] font-bold shrink-0 ${
                  cbSafe
                    ? 'bg-sky-500/15 border-sky-400/50 text-sky-200'
                    : 'bg-[#25c471]/15 border-[#25c471]/40 text-[#4be392]'
                }`}
              >
                <Video className="w-2.5 h-2.5" />
                {health.label}
              </span>
            );
          }
          if (health.status === 'partial') {
            return (
              <span
                title={health.title}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/55 text-amber-200 font-mono text-[9.5px] font-bold shrink-0"
              >
                <Video className="w-2.5 h-2.5" />
                {health.label}
              </span>
            );
          }
          return (
            <span
              title={health.title}
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border border-dashed font-mono text-[9.5px] font-bold shrink-0 ${
                cbSafe
                  ? 'bg-orange-500/20 border-orange-400/65 text-orange-200'
                  : 'bg-rose-500/20 border-rose-500/55 text-rose-200'
              }`}
            >
              <VideoOff className="w-2.5 h-2.5" />
              {health.label}
            </span>
          );
        };

        return (
          <div className="admin-pane shrink-0 admin-bg-surface border border-white/[0.08] rounded-xl p-3 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
            {/* LEFT (5 COLS): PREVIEW MONITOR (PURE OBS STUDIO MODE) */}
            <div
              onClick={() => setMonitorMode('pvw1')}
              className="admin-monitor admin-monitor-preview lg:col-span-5 flex flex-col gap-1.5 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 px-0.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-semibold text-white/90 truncate">
                    Preview:{' '}
                    <span className="admin-preview-label">
                      {pvwPad?.key} · {pvwPad?.label}
                    </span>
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {renderCamPill(pvwCam)}
                  <span className="px-1.5 py-0.5 rounded-full bg-[#facc15]/15 border border-[#facc15]/40 text-[#facc15] font-mono text-[9px] font-bold uppercase">
                    PVW
                  </span>
                </div>
              </div>

              <div className="flex items-stretch gap-2">
                {/* LEFT BAR: AUDIO CONNECTED TO PREVIEW SCENE */}
                <SceneVerticalAudioBar
                  pad={pvwPad}
                  broadcast={broadcast}
                  camStatus={camStatus}
                  emit={emit}
                  onOpenAudioTab={() => audioMixerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })}
                  isMonitoring={monitorAudioSource === 'pvw'}
                  cbSafe={cbSafe}
                  onToggleMonitor={() => {
                    const next = monitorAudioSource === 'pvw' ? 'off' : 'pvw';
                    setMonitorAudioSource(next);
                    showToast(
                      next === 'pvw'
                        ? `Tes Suara Preview (${pvwPad?.label}) AKTIF di headset Anda!`
                        : 'Tes Suara Headset dimatikan.'
                    );
                  }}
                />

                <div
                  className={`obs-preview-frame flex-1 min-w-0 aspect-video overflow-hidden rounded-md border bg-black transition-colors ${
                    isEditingPvw
                      ? 'border-[#facc15]/80 shadow-[0_0_20px_rgba(250,204,21,0.12)]'
                      : 'border-white/[0.12] hover:border-[#facc15]/50'
                  }`}
                >
                  <OverlayCanvas
                    state={pvwState}
                    overrideScene={pvwPad?.scene || null}
                    heroMap={heroMap}
                    clockOffset={clockOffset}
                    previewBackdrop={true}
                  />
                </div>
              </div>
            </div>

            {/* CENTER (2 COLS): EXACT OBS STUDIO MODE TRANSITION COLUMN */}
            <div className="lg:col-span-2 flex flex-col justify-center gap-2 px-1 py-2">
              <button
                type="button"
                onClick={() => executeTake(pvwPad, true)}
                className={`w-full py-2 px-3 rounded-md text-[#060807] text-xs font-extrabold tracking-wide transition shadow-sm ${
                  cbSafe
                    ? 'bg-sky-400 hover:bg-sky-300'
                    : 'bg-[#25c471] hover:bg-[#34d982]'
                }`}
                title="Pindahkan Preview ke Program dengan Stinger (Space / Enter)"
              >
                Transition →
              </button>

              <div className="text-[10.5px] font-medium text-white/45 text-center pt-1">
                Quick Transitions
              </div>

              <button
                type="button"
                onClick={() => executeTake(pvwPad, false)}
                className="admin-secondary-button w-full py-1.5 px-3 rounded-md admin-bg-raised border text-xs font-medium transition"
                title="Pindah instan tanpa Stinger (Shift + Enter)"
              >
                Cut
              </button>

              <button
                type="button"
                onClick={() => emit('broadcast:triggerStinger')}
                className="admin-secondary-button w-full py-1.5 px-3 rounded-md admin-bg-raised border text-xs font-medium transition"
                title="Mainkan efek Stinger Wipe (Shortcut: S)"
              >
                Stinger Wipe
              </button>

              {/* OBS T-Bar Slider */}
              <div className="pt-1 space-y-1">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={swipeVal}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setSwipeVal(v);
                    if (v >= 95 && pvwPad) {
                      executeTake(pvwPad, true);
                      setSwipeVal(0);
                    }
                  }}
                  onMouseUp={() => setSwipeVal(0)}
                  onTouchEnd={() => setSwipeVal(0)}
                  className="w-full accent-sky-400 cursor-pointer"
                  title="T-Bar: geser penuh untuk Transition ke Program"
                />
                <div className="flex items-center justify-between text-[9.5px] font-mono text-white/40">
                  <span>T-Bar</span>
                  <div className="inline-flex admin-bg-canvas border border-white/[0.08] rounded p-0.5 text-[9px]">
                    <button
                      type="button"
                      onClick={() => setDirectLive(false)}
                      className={`px-1.5 py-0.5 rounded transition ${
                        !directLive ? 'bg-[#facc15] text-[#0b0d0e] font-bold' : 'text-white/50'
                      }`}
                    >
                      PVW
                    </button>
                    <button
                      type="button"
                      onClick={() => setDirectLive(true)}
                      className={`px-1.5 py-0.5 rounded transition ${
                        directLive ? 'bg-sky-400 text-[#0b0d0e] font-bold' : 'text-white/50'
                      }`}
                    >
                      LIVE
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT (5 COLS): PROGRAM MONITOR (LIVE) */}
            <div
              onClick={() => setMonitorMode('pgm')}
              className="admin-monitor admin-monitor-program lg:col-span-5 flex flex-col gap-1.5 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 px-0.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-semibold text-white/90 truncate">
                    Program:{' '}
                    <span className="text-sky-400">
                      {livePad?.key} · {livePad?.label || activeScene}
                    </span>
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {renderCamPill(pgmCam)}
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-sky-400/15 border border-sky-400/40 text-sky-400 font-mono text-[9px] font-bold uppercase">
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
                    ON AIR
                  </span>
                </div>
              </div>

              <div className="flex items-stretch gap-2">
                <div
                  className={`obs-preview-frame flex-1 min-w-0 aspect-video overflow-hidden rounded-md border bg-black transition-colors ${
                    monitorMode === 'pgm'
                      ? 'border-sky-400/80 shadow-[0_0_20px_rgba(56,189,248,0.12)]'
                      : 'border-sky-400/40 hover:border-sky-400/70'
                  }`}
                >
                  <OverlayCanvas
                    state={state}
                    overrideScene={null}
                    heroMap={heroMap}
                    clockOffset={clockOffset}
                    previewBackdrop={true}
                  />
                </div>

                {/* RIGHT BAR: AUDIO CONNECTED TO LIVE PROGRAM SCENE */}
                <SceneVerticalAudioBar
                  pad={livePad}
                  broadcast={broadcast}
                  camStatus={camStatus}
                  emit={emit}
                  onOpenAudioTab={() => audioMixerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })}
                  isMonitoring={monitorAudioSource === 'pgm'}
                  cbSafe={cbSafe}
                  onToggleMonitor={() => {
                    const next = monitorAudioSource === 'pgm' ? 'off' : 'pgm';
                    setMonitorAudioSource(next);
                    showToast(
                      next === 'pgm'
                        ? `Tes Suara Program LIVE (${livePad?.label}) AKTIF di headset Anda!`
                        : 'Tes Suara Headset dimatikan.'
                    );
                  }}
                />
              </div>
            </div>
          </div>
        );
      })()}

      {/* ================= OBS STUDIO BOTTOM DOCKS: [SCENES + AUDIO MIXER] (5) | KONTROL (5) | CONTROLS (2) ================= */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-2.5 xl:flex-1 xl:min-h-0">
        {/* DOCK 1 (5 COLS): 2 STACKED BOXES — TOP: SCENES (STREAM KEYS) | BOTTOM: AUDIO MIXER */}
        <div className="xl:col-span-5 flex flex-col gap-2.5 xl:min-h-0">
          {/* BOX 1 (TOP): SCENES / STREAM KEYS — 4-TAB PRO STREAM DECK */}
          <div className="admin-pane xl:flex-1 xl:min-h-0 admin-bg-surface border border-white/[0.08] rounded-xl flex flex-col overflow-hidden">
            <div className="admin-pane-header shrink-0 px-2.5 py-1.5 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-1.5">
              {/* 4-Tab Mode Switcher */}
              <div className="flex items-center gap-1 flex-wrap">
                {[
                  { id: 'scenes', label: 'Scene Keys', count: gameDeckPads.length },
                  { id: 'custom', label: 'Custom Keys', count: customKeys.length },
                  { id: 'macros', label: 'Macro', count: macros.length },
                  { id: 'triggers', label: 'Trigger & SFX', count: null }
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDeckTab(t.id)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-semibold transition border ${
                      deckTab === t.id
                        ? 'bg-[#25c471]/20 text-[#4be392] border-[#25c471]/45'
                        : 'bg-transparent text-white/55 hover:text-white hover:bg-white/[0.04] border-transparent'
                    }`}
                  >
                    <span>{t.label}</span>
                    {t.count !== null && (
                      <span className="font-mono text-[9px] px-1 py-0 rounded bg-black/40 text-white/70">
                        {t.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowAllGameKeys((v) => !v)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[9px] font-bold uppercase border transition"
                  style={
                    showAllGameKeys
                      ? { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.2)', color: '#ffffff' }
                      : { backgroundColor: `${activeGameMeta.accent}18`, borderColor: `${activeGameMeta.accent}55`, color: activeGameMeta.accent }
                  }
                  title="Klik untuk beralih antara mode khusus game turnamen ini atau tampilkan semua game"
                >
                  {showAllGameKeys ? 'SEMUA GAME' : `MODE: ${activeGameMeta.shortLabel}`}
                </button>
                <span className="font-mono text-[9.5px] text-white/40">
                  {onlineCameraCount}/{CAMERA_SLOTS.length} Cam Online
                </span>
              </div>
            </div>

            {deckTab === 'custom' && (
              <div className="p-2 flex-1 min-h-0 overflow-y-auto">
                <CustomKeysPanel
                  customKeys={customKeys}
                  activeScene={activeScene}
                  activeCustomKeyId={broadcast.activeCustomKeyId || ''}
                  queuedCustomKeyId={queuedCustomKeyId}
                  onSelectCustomKey={(ck) => {
                    const padId = `custom:${ck.id}`;
                    const pad = customPads.find((p) => p.id === padId);
                    if (directLive && pad) {
                      executeTake(pad, true);
                      setMonitorMode('pgm');
                    } else {
                      setQueuedPadId(padId);
                      setMonitorMode(activePvwSlot === 2 ? 'pvw2' : 'pvw1');
                      showToast(`Custom Key "${ck.label}" siap di Preview!`);
                    }
                  }}
                  emit={emit}
                  onToast={showToast}
                />
              </div>
            )}

            {deckTab === 'macros' && (
              <div className="p-2 flex-1 min-h-0 overflow-y-auto">
                <MacroDeckPanel
                  macros={macros}
                  sceneOptions={allPads}
                  state={state}
                  emit={emit}
                  onToast={showToast}
                />
              </div>
            )}

            {deckTab === 'triggers' && (
              <div className="p-2 flex-1 min-h-0 overflow-y-auto">
                <TriggerSoundboardPanel
                  state={state}
                  soundboard={soundboard}
                  emit={emit}
                  onToast={showToast}
                />
              </div>
            )}

            {deckTab === 'scenes' && (
            <div className="p-2 flex flex-col gap-2 flex-1 min-h-0">
            {/* Category Tabs + Favorites + Quick Search */}
            <div className="shrink-0 flex flex-wrap items-center gap-1 border-b border-white/[0.07] pb-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedGroup('favorites');
                  setDeckSearch('');
                }}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition ${
                  selectedGroup === 'favorites'
                    ? 'bg-[#facc15]/15 text-[#facc15] border-[#facc15]/40'
                    : 'bg-transparent text-white/55 hover:text-[#facc15] hover:bg-white/[0.04] border-transparent'
                }`}
                title="Stream Key Favorit yang dipin"
              >
                <Star className="w-3 h-3" />
                <span>Favorit{pinnedPadIds.length > 0 ? ` (${pinnedPadIds.length})` : ''}</span>
              </button>
              {gameDeckGroups.map((group) => {
                const isSelected = selectedGroup === group.id;
                const groupPads = gameDeckPads.filter((p) => p.group === group.id);
                const hasLive = groupPads.some(isPadLive);
                const hasPvw = groupPads.some((p) => p.id === queuedPadId);

                return (
                  <button
                    key={group.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setSelectedGroup(group.id);
                      setDeckSearch('');
                    }}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition ${
                      isSelected
                        ? 'bg-white/[0.1] text-white border-white/[0.14]'
                        : 'bg-transparent text-white/55 hover:text-white hover:bg-white/[0.04] border-transparent'
                    }`}
                  >
                    <span>{group.shortLabel}</span>
                    {hasLive && (
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-400" title="Scene LIVE" />
                    )}
                    {!hasLive && hasPvw && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#facc15]" title="Ada di Preview" />
                    )}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setSelectedGroup('all');
                  setDeckSearch('');
                }}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition ${
                  selectedGroup === 'all'
                    ? 'bg-white/[0.1] text-white border-white/[0.14]'
                    : 'bg-transparent text-white/55 hover:text-white hover:bg-white/[0.04] border-transparent'
                }`}
              >
                Semua ({gameDeckPads.length})
              </button>

              {/* Quick Search */}
              <div className="relative ml-auto min-w-[115px] max-w-[165px] flex-1">
                <Search className="w-3 h-3 text-white/40 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={deckSearch}
                  onChange={(e) => setDeckSearch(e.target.value)}
                  placeholder="Cari key..."
                  className="w-full pl-6 pr-5 py-1 rounded-md bg-black/40 border border-white/[0.1] text-[10.5px] text-white placeholder:text-white/35 focus:outline-none focus:border-[#25c471]/60"
                />
                {deckSearch && (
                  <button
                    type="button"
                    onClick={() => setDeckSearch('')}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 text-white/45 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Stream Keys Grid — Auto 2-Row Adaptive Sizing + Search / Favorites Support */}
            <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 flex flex-col gap-2">
              {(() => {
                const q = deckSearch.trim().toLowerCase();
                const effectiveGroups = q
                  ? [
                      {
                        id: 'search-results',
                        step: 'SR',
                        shortLabel: `Hasil "${deckSearch.trim()}"`,
                        pads: gameDeckPads.filter(
                          (p) =>
                            p.label.toLowerCase().includes(q) ||
                            p.sub.toLowerCase().includes(q) ||
                            p.key.toLowerCase().includes(q) ||
                            p.scene.toLowerCase().includes(q)
                        )
                      }
                    ]
                  : selectedGroup === 'favorites'
                    ? [
                        {
                          id: 'favorites',
                          step: '★',
                          shortLabel: 'Stream Key Favorit',
                          pads: gameDeckPads.filter((p) => pinnedPadIds.includes(p.id))
                        }
                      ]
                    : visibleGroups.map((g) => ({
                        ...g,
                        pads: gameDeckPads.filter((p) => p.group === g.id)
                      }));

                if (selectedGroup === 'favorites' && !q && effectiveGroups[0].pads.length === 0) {
                  return (
                    <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4 text-white/45 text-xs gap-2">
                      <Star className="w-6 h-6 text-[#facc15]/50" />
                      <div>Belum ada Stream Key yang dipin ke Favorit.</div>
                      <div className="text-[10.5px] text-white/35">
                        Arahkan kursor ke key mana saja lalu klik ikon ★ untuk menandai favorit.
                      </div>
                    </div>
                  );
                }

                if (q && effectiveGroups[0].pads.length === 0) {
                  return (
                    <div className="flex-1 flex items-center justify-center py-8 text-xs text-white/45">
                      Tidak ada Stream Key yang cocok dengan &ldquo;{deckSearch.trim()}&rdquo;.
                    </div>
                  );
                }

                return effectiveGroups.map((group) => {
                const groupPads = group.pads;
                const sceneAudioMap = broadcast.sceneAudio || {};
                const isSingle = !q && selectedGroup !== 'all' && selectedGroup !== 'favorites';
                const autoCols = isSingle ? Math.max(2, Math.ceil(groupPads.length / 2)) : 8;
                const isLarge = isSingle && autoCols <= 3;
                const isMedium = isSingle && autoCols === 4;

                return (
                  <div
                    key={group.id}
                    className={isSingle ? 'flex-1 min-h-0 flex flex-col' : 'space-y-1.5'}
                  >
                    {!isSingle && (
                      <div
                        className="text-[10px] font-semibold tracking-wide text-white/65"
                      >
                        {group.step} · {group.shortLabel} ({groupPads.length})
                      </div>
                    )}

                    <div
                      className={
                        isSingle
                          ? 'flex-1 min-h-0 grid gap-1.5'
                          : 'grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-1.5'
                      }
                      style={
                        isSingle
                          ? {
                              gridTemplateColumns: `repeat(${autoCols}, minmax(0, 1fr))`,
                              gridTemplateRows: 'repeat(2, minmax(56px, 1fr))'
                            }
                          : undefined
                      }
                    >
                      {groupPads.map((pad) => {
                        const Icon = pad.icon;
                        const live = isPadLive(pad);
                        const inPreview = queuedPadId === pad.id;
                        const camHealth = getPadCamHealth(pad);
                        const isPinned = pinnedPadIds.includes(pad.id);
                        const hasBacksound = Boolean(
                          resolveSceneAudioEntry(sceneAudioMap, pad.id).entry?.enabled && resolveSceneAudioEntry(sceneAudioMap, pad.id).entry?.url
                        );

                        return (
                          <button
                            key={pad.id}
                            type="button"
                            title={`${pad.key} · ${pad.label} — ${pad.sub}${camHealth ? ` (${camHealth.title})` : ''}`}
                            onClick={() => {
                              if (directLive && !pad.isAction) {
                                executeTake(pad, true);
                                setMonitorMode('pgm');
                              } else {
                                setQueuedPadId(pad.id);
                                setMonitorMode('pvw1');
                              }
                            }}
                            data-status={live ? 'live' : inPreview ? 'preview' : camHealth?.status === 'off' ? 'offline' : 'idle'}
                            className={`group stream-key-pad relative ${
                              isSingle ? 'h-full p-2' : 'h-[60px] p-1.5'
                            } rounded-lg transition-all active:scale-95 flex flex-col items-center justify-between text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ${
                              live
                                ? cbSafe
                                  ? 'border-2 bg-[#0c2231] border-sky-400 text-white shadow-[0_0_14px_rgba(56,189,248,0.22)]'
                                  : 'border-2 bg-[#10291c] border-[#25c471] text-white shadow-[0_0_12px_rgba(37,196,113,0.18)]'
                                : inPreview
                                  ? 'border-2 bg-[#251f0e] border-[#facc15] text-white shadow-[0_0_12px_rgba(250,204,21,0.18)]'
                                  : camHealth?.status === 'off'
                                    ? cbSafe
                                      ? 'border border-dashed bg-[#1b120c] hover:bg-[#261910] border-orange-400/65 hover:border-orange-300 text-white/95'
                                      : 'border border-dashed bg-[#180f12] hover:bg-[#221318] border-rose-500/55 hover:border-rose-400 text-white/95'
                                    : 'border admin-bg-canvas hover:bg-[#161b1f] border-white/[0.11] hover:border-white/[0.26] text-white/95'
                            }`}
                          >
                            {/* Top Row: Key Code + Pin Star + Status Pill */}
                            <div className="w-full flex items-center justify-between gap-0.5">
                              <span className="inline-flex items-center gap-0.5">
                                <span
                                  className={`font-mono font-bold text-white/65 leading-none ${
                                    isLarge ? 'text-[9.5px]' : 'text-[8px]'
                                  }`}
                                >
                                  {pad.key}
                                </span>
                                <span
                                  role="button"
                                  tabIndex={-1}
                                  onClick={(e) => togglePinPad(pad.id, e)}
                                  title={isPinned ? 'Hapus dari Favorit' : 'Pin ke Favorit'}
                                  className={`p-0.5 rounded transition ${
                                    isPinned
                                      ? 'text-[#facc15] opacity-100'
                                      : 'text-white/30 opacity-0 group-hover:opacity-100 hover:text-[#facc15]'
                                  }`}
                                >
                                  <Star className={`w-2.5 h-2.5 ${isPinned ? 'fill-[#facc15]' : ''}`} />
                                </span>
                              </span>
                              <span className="inline-flex items-center gap-1 shrink-0">
                                {hasBacksound && (
                                  <Music className={`w-2.5 h-2.5 ${cbSafe ? 'text-sky-300' : 'text-[#4be392]'}`} />
                                )}
                                {camHealth && (
                                  camHealth.status === 'off' ? (
                                    <span
                                      title={camHealth.title}
                                      className={`inline-flex items-center gap-0.5 font-mono text-[7.5px] font-bold ${
                                        cbSafe ? 'text-orange-300' : 'text-rose-400'
                                      }`}
                                    >
                                      <VideoOff className="w-3 h-3" />
                                      <span>OFFLINE</span>
                                    </span>
                                  ) : camHealth.status === 'partial' ? (
                                    <span
                                      title={camHealth.title}
                                      className="inline-flex items-center gap-0.5 font-mono text-[8px] font-bold text-amber-300"
                                    >
                                      <Video className="w-3 h-3" />
                                      {camHealth.label}
                                    </span>
                                  ) : (
                                    <span
                                      title={camHealth.title}
                                      className={`inline-flex items-center gap-0.5 font-mono text-[7.5px] font-bold ${
                                        cbSafe ? 'text-sky-300' : 'text-[#4be392]'
                                      }`}
                                    >
                                      <Video className="w-3 h-3" />
                                      <span>ON</span>
                                    </span>
                                  )
                                )}
                                {live && (
                                  <span
                                    className={`px-1 py-[1px] rounded text-[9px] font-semibold uppercase leading-none ${
                                      cbSafe ? 'bg-sky-400 text-[#060807]' : 'bg-[#25c471] text-[#060807]'
                                    }`}
                                  >
                                    LIVE
                                  </span>
                                )}
                                {!live && inPreview && (
                                  <span className="px-1 py-[1px] rounded bg-[#facc15] text-[#060807] font-mono text-[7px] font-black uppercase leading-none">
                                    PVW
                                  </span>
                                )}
                              </span>
                            </div>

                            {/* Center Stream Deck Icon (auto scales!) */}
                            <Icon
                              className={`shrink-0 ${
                                isLarge ? 'w-5 h-5' : isMedium ? 'w-4 h-4' : 'w-3.5 h-3.5'
                              }`}
                              aria-hidden="true"
                            />

                            {/* Bottom Label (auto scales!) */}
                            <div
                              className={`w-full font-semibold leading-tight truncate ${
                                isLarge ? 'text-[11.5px]' : isMedium ? 'text-[10.5px]' : 'text-[9.5px]'
                              }`}
                            >
                              {pad.label}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              });
              })()}
            </div>
          </div>
            )}
          </div>

          {/* BOX 2 (BOTTOM): DEDICATED COMPACT AUDIO MIXER (HUGS CONTENT SO STREAM KEYS GET MAXIMUM SPACE!) */}
          <div
            ref={audioMixerRef}
            className="admin-pane shrink-0 admin-bg-surface border border-white/[0.08] rounded-xl flex flex-col overflow-hidden"
          >
            <div className="admin-pane-header shrink-0 px-2.5 py-1.5 border-b border-white/[0.07] flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-white/85">
                <Music className="w-3 h-3 text-[#4be392]" />
                Audio Mixer
              </span>
              <span className="font-mono text-[9px] text-[#d4b675] truncate">
                {controlPad?.key} · {controlPad?.label}
              </span>
            </div>
            <div className="p-1.5">
              {(() => {
                const targetPad = controlPad;
                const targetAudioKey = targetPad?.id || resolveActiveAudioKey(state, controlScene);
                return (
                  <SceneBacksoundControl
                    audioKey={targetAudioKey}
                    padLabel={targetPad?.label || controlScene}
                    padKeyCode={targetPad?.key || ''}
                    sceneAudio={state.broadcast?.sceneAudio || {}}
                    padOptions={allPads}
                    state={state}
                    camStatus={camStatus}
                    emit={emit}
                    compact={true}
                  />
                );
              })()}
            </div>
          </div>
        </div>

        {/* DOCK 2 (5 COLS): ACTIVE PANEL (PENGATURAN KEY, KAMERA, CHAT & IKLAN — NO DUPLICATE AUDIO TAB!) */}
        <div className="admin-pane xl:col-span-5 admin-bg-surface border border-white/[0.08] rounded-xl flex flex-col min-w-0 xl:min-h-0 overflow-hidden">
          <div
            role="tablist"
            aria-label="Pengaturan Stream Key"
            className="admin-pane-header shrink-0 flex flex-wrap items-center gap-1 border-b border-white/[0.07] px-2 py-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={dockTab === 'scene'}
              onClick={() => setDockTab('scene')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                dockTab === 'scene'
                  ? 'bg-white/[0.1] text-white'
                  : 'text-white/55 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#4be392]" />
              <span className="truncate max-w-[160px]">{controlPad?.label}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={dockTab === 'cameras'}
              onClick={() => setDockTab('cameras')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                dockTab === 'cameras'
                  ? 'bg-white/[0.1] text-white'
                  : 'text-white/55 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Camera className="w-3.5 h-3.5 text-[#d4b675]" />
              <span>
                Kamera ({onlineCameraCount}/{CAMERA_SLOTS.length})
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={dockTab === 'engagement'}
              onClick={() => setDockTab('engagement')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                dockTab === 'engagement'
                  ? 'bg-white/[0.1] text-white'
                  : 'text-white/55 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Radio className="w-3.5 h-3.5 text-sky-400" />
              <span>Chat &amp; Iklan</span>
              {(broadcast.popups?.comment?.visible ||
                broadcast.popups?.vote?.visible ||
                broadcast.popups?.sponsor?.visible) && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#25c471] animate-pulse" />
              )}
            </button>
          </div>

          <div className="p-2.5 xl:flex-1 xl:min-h-0 xl:overflow-y-auto space-y-3">

          {state.match?.activeMatchRef?.source !== 'quick' && state.match?.activeMatchRef?.tournamentId && (
            <div className="admin-card border border-white/[0.1] rounded-lg p-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-white">Profil Siaran Turnamen</div>
                <div className="text-[11px] text-white/55">
                  {broadcastProfileStatus?.tournamentId === state.match.activeMatchRef.tournamentId && broadcastProfileStatus.savedAt
                    ? `Disimpan ${new Date(broadcastProfileStatus.savedAt).toLocaleString('id-ID')}`
                    : 'Belum ada profil tersimpan'}
                </div>
                <div className="text-[11px] text-white/55 mt-1">
                  /overlay: {overlayTarget?.tournamentId === activeRef?.tournamentId && overlayTarget?.matchId === activeRef?.matchId
                    ? 'Match ini sedang tayang'
                    : overlayTarget?.matchId ? `Match ${overlayTarget.matchId} sedang tayang` : 'Belum memilih match'}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={saveTournamentProfile} className="px-2.5 py-1.5 rounded-md border border-sky-400/40 text-sky-200 text-[11px] hover:bg-sky-400/10">Simpan Profil</button>
                <button type="button" onClick={applyTournamentProfile} disabled={!broadcastProfileStatus?.savedAt || broadcastProfileStatus.tournamentId !== state.match.activeMatchRef.tournamentId} className="px-2.5 py-1.5 rounded-md border border-white/20 text-white text-[11px] hover:bg-white/10 disabled:opacity-40">Terapkan Profil</button>
                <button type="button" disabled={overlayTarget?.tournamentId === activeRef?.tournamentId && overlayTarget?.matchId === activeRef?.matchId} onClick={() => emit('overlay:set-target', { tournamentId: activeRef.tournamentId, matchId: activeRef.matchId }, (result) => showToast(result?.ok ? 'Match ini sekarang tayang di /overlay OBS.' : result?.error || 'Gagal memindahkan output OBS.'))} className="px-2.5 py-1.5 rounded-md border border-emerald-400/40 text-emerald-200 text-[11px] hover:bg-emerald-400/10 disabled:opacity-40">Tayangkan di /overlay</button>
              </div>
            </div>
          )}

          {dockTab === 'engagement' ? (
            <EngagementHubPanel state={state} emit={emit} onToast={showToast} />
          ) : dockTab === 'cameras' ? (
            <div className="space-y-4">
              {/* Centralized Stinger Transition & Theme & SFX Panel */}
              {(() => {
                const activeTemplates =
                  Array.isArray(broadcast.stingerTemplates) && broadcast.stingerTemplates.length > 0
                    ? broadcast.stingerTemplates
                    : STINGER_TEMPLATES.map((t) => t.id);
                const stingerMode = broadcast.stingerMode === 'random' ? 'random' : 'cycle';
                const camTransOn = broadcast.cameraTransition !== false;
                const toggleTemplate = (id) => {
                  const has = activeTemplates.includes(id);
                  if (has && activeTemplates.length <= 1) return;
                  const next = has
                    ? activeTemplates.filter((x) => x !== id)
                    : [...activeTemplates, id];
                  emit('broadcast:update', { stingerTemplates: next });
                };
                return (
                  <div className="admin-card border border-white/[0.08] p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                        <Sparkles className="w-3.5 h-3.5 text-[#d4b675]" />
                        Transisi & Tema
                        <span className="text-white/45 font-normal">· {activeTemplates.length}/5 aktif</span>
                      </span>
                      <select
                        value={state.theme.packId || 'kg2-mythic-emerald'}
                        onChange={(e) => applyThemePack(e.target.value)}
                        className="text-[11px] px-2 py-1 max-w-[200px]"
                        aria-label="Tema overlay"
                      >
                        {MLBB_THEME_PACKS.map((p) => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {STINGER_TEMPLATES.map((tpl, idx) => {
                        const enabled = activeTemplates.includes(tpl.id);
                        return (
                          <div
                            key={tpl.id}
                            className={`inline-flex items-center rounded-md border text-[11px] overflow-hidden ${
                              enabled ? 'border-[#25c471]/50 bg-[#25c471]/10' : 'border-white/[0.1] opacity-70'
                            }`}
                          >
                            <label className="inline-flex items-center gap-1.5 pl-2 pr-1.5 py-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={enabled}
                                onChange={() => toggleTemplate(tpl.id)}
                                className="w-3 h-3 shrink-0"
                              />
                              <span className="font-medium text-white whitespace-nowrap">{tpl.name}</span>
                            </label>
                            <button
                              type="button"
                              title="Tes transisi ini"
                              onClick={() => {
                                setMonitorMode('pgm');
                                emit('broadcast:triggerStinger', { template: tpl.id });
                              }}
                              className="px-1.5 py-1 border-l border-white/[0.1] text-white/60 hover:text-white hover:bg-white/[0.08]"
                            >
                              <Play className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.07] text-[11px]">
                      <label className="inline-flex items-center gap-1.5 text-white/75 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={camTransOn}
                          onChange={(e) => emit('broadcast:update', { cameraTransition: e.target.checked })}
                          className="w-3 h-3"
                        />
                        Transisi otomatis saat ganti kamera
                      </label>
                      <div className="admin-steps inline-flex gap-0.5 p-0.5 rounded-md border border-white/[0.1] text-[11px]">
                        {[['cycle', 'Bergantian'], ['random', 'Acak']].map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            aria-pressed={stingerMode === id}
                            onClick={() => emit('broadcast:update', { stingerMode: id })}
                            className={`px-2.5 py-0.5 rounded ${stingerMode === id ? 'bg-white/[0.14] text-white font-medium' : 'text-white/55 hover:text-white'}`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}
              <CameraAudioHub state={state} camStatus={camStatus} emit={emit} />
            </div>
          ) : (
            <div className="space-y-4">
              {/* Pre-Live PVW Staging Banner */}
              {isEditingPvw && (
                <div className="bg-[#1b170c] border border-[#d4b675]/55 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="px-2 py-0.5 bg-[#d4b675] text-[#080a09] font-mono text-[10px] font-black uppercase shrink-0">
                      PREVIEW (PVW)
                    </span>
                    <span className="text-xs text-[#f5e7be] truncate">
                      Menyiapkan <strong>{queuedPad?.label}</strong> · OBS aman di{' '}
                      <strong>{livePad?.label}</strong>.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => executeTake(queuedPad, true)}
                    className="px-3.5 py-1.5 bg-[#25c471] hover:bg-[#34d982] text-[#060807] font-mono text-[11px] font-extrabold uppercase shrink-0"
                  >
                    TAKE ke OBS →
                  </button>
                </div>
              )}

              {/* ================= 100% ISOLATED CONTEXT-AWARE KEY CONTROLS ================= */}
              {controlScene === 'audience' && (
        <div className="admin-bg-surface border border-white/[0.09] rounded-[18px] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="f-eyebrow">LIVE VENUE · CROWD CAM CONTROLS</div>
              <h3 className="text-sm font-medium text-white mt-0.5">
                Kontrol Layar Kamera Penonton / Venue
              </h3>
              <p className="text-xs text-white/45">
                Fullscreen 16:9 dari slot kamera <code className="text-[#d4b675]">/cam/audience</code> dengan badge venue &amp; bar skor minimalis opsional.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 border border-white/15 text-xs text-white/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={broadcast.audienceOverlay?.showScoreBar !== false}
                  onChange={(e) =>
                    emit('broadcast:update', {
                      audienceOverlay: { showScoreBar: e.target.checked }
                    })
                  }
                  className="w-3.5 h-3.5 accent-[#25c471]"
                />
                Tampilkan Bar Skor Bawah
              </label>

              <a
                href={`/cam/audience${cameraSessionQuery('audience')}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#d4b675]/15 hover:bg-[#d4b675]/25 border border-[#d4b675]/45 text-xs font-semibold text-[#d4b675] transition"
              >
                <Camera className="w-3.5 h-3.5" />
                Buka /cam/audience
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          <div className="max-w-md space-y-1">
            <label className="text-[11px] font-medium text-white/60">
              Teks Badge Pojok Kiri Atas
            </label>
            <input
              type="text"
              value={broadcast.audienceOverlay?.badgeText ?? 'LIVE VENUE · CROWD CAM'}
              onChange={(e) =>
                emit('broadcast:update', {
                  audienceOverlay: { badgeText: e.target.value }
                })
              }
              placeholder="LIVE VENUE · CROWD CAM"
              className="f-input w-full px-3 py-2 text-xs"
            />
          </div>
        </div>
      )}

      {controlScene === 'victory' && (
        <div className="admin-bg-surface border border-white/[0.09] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="f-eyebrow">MATCH VICTORY CONTROLS</div>
              <h3 className="text-sm font-medium text-white mt-0.5">
                Kontrol Layar Pemenang Match (Otomatis dari Skor atau Pilih Manual)
              </h3>
            </div>
            <div className="flex items-center gap-1.5">
              {[
                { id: 'auto', label: 'Otomatis (Skor Tertinggi)' },
                { id: 'blue', label: state.teams.blue.name },
                { id: 'red', label: state.teams.red.name }
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => emit('broadcast:update', { victory: { winnerSide: opt.id } })}
                  className={`px-3 py-1.5 text-xs font-semibold border transition ${
                    (broadcast.victory?.winnerSide || 'auto') === opt.id
                      ? 'bg-[#25c471]/20 border-[#25c471] text-[#4be392]'
                      : 'bg-black/40 border-white/10 text-white/65 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="max-w-md space-y-1">
            <label className="text-[11px] text-white/55">Subjudul Victory</label>
            <input
              type="text"
              value={broadcast.victory?.subtitle || ''}
              onChange={(e) => emit('broadcast:update', { victory: { subtitle: e.target.value } })}
              placeholder="MATCH VICTORY"
              className="f-input w-full px-3 py-2 text-xs"
            />
          </div>
        </div>
      )}

      {controlScene === 'mvp' && (() => {
        const autoWinSide =
          (Number(state.teams.red.score) || 0) > (Number(state.teams.blue.score) || 0)
            ? 'red'
            : 'blue';
        const mvpSide =
          broadcast.mvp?.side === 'blue' || broadcast.mvp?.side === 'red'
            ? broadcast.mvp.side
            : autoWinSide;
        const mvpTeam = state.teams[mvpSide];
        const pIdx = Number(broadcast.mvp?.playerIndex) || 0;

        return (
          <div className="admin-bg-surface border border-white/[0.09] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="f-eyebrow">MVP OF THE MATCH (1-KLIK PEMAIN)</div>
                <h3 className="text-sm font-medium text-white mt-0.5">
                  Pilih Pemain MVP — Role &amp; Hero otomatis mengikuti hasil Draft Pick
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                {[
                  { id: 'auto', label: 'Otomatis Tim Menang' },
                  { id: 'blue', label: state.teams.blue.name },
                  { id: 'red', label: state.teams.red.name }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      emit('broadcast:update', {
                        mvp: { side: opt.id, heroId: '', playerName: '', role: '' }
                      })
                    }
                    className={`px-3 py-1.5 text-xs font-semibold border transition ${
                      (broadcast.mvp?.side || 'auto') === opt.id
                        ? 'bg-[#d4b675]/20 border-[#d4b675] text-[#d4b675]'
                        : 'bg-black/40 border-white/10 text-white/65 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    emit('broadcast:update', {
                      mvp: {
                        side: 'auto',
                        playerIndex: 0,
                        playerName: '',
                        role: '',
                        heroId: '',
                        photoUrl: '',
                        gpm: '820',
                        totalDmg: '48.2K',
                        kda: '8/1/6'
                      }
                    })
                  }
                  className="px-2.5 py-1.5 text-[11px] font-semibold border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] text-white/70"
                  title="Reset semua setelan MVP ke default"
                >
                  Reset
                </button>
              </div>
            </div>

            {/* 1-Click 5-Player MVP Picker */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {Array.from({ length: 5 }, (_, idx) => {
                const selected = pIdx === idx;
                const pickId = mvpTeam?.picks?.[idx];
                const hero = pickId ? heroMap?.get(pickId) : null;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      emit('broadcast:update', {
                        mvp: { playerIndex: idx, heroId: '', playerName: '', role: '' }
                      })
                    }
                    className={`p-3 text-left border transition ${
                      selected
                        ? 'bg-[#d4b675]/20 border-[#d4b675] text-white'
                        : 'bg-black/45 border-white/10 text-white/70 hover:border-white/25'
                    }`}
                  >
                    <div className="text-xs font-bold truncate">
                      {mvpTeam?.players?.[idx] || `Player ${idx + 1}`}
                    </div>
                    <div className="text-[10px] font-mono uppercase text-white/50 mt-0.5 truncate">
                      {(mvpTeam?.roles?.[idx] || DEFAULT_PLAYER_ROLES[idx]).toUpperCase()}
                      {hero ? ` · ${hero.name}` : ''}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Optional Custom IGN & Role Override (syncs live to MatchMvpScene) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="space-y-1">
                <label className="text-[11px] text-white/55">
                  Nama Pemain MVP (Opsional — kosongkan untuk ikut roster)
                </label>
                <input
                  type="text"
                  value={broadcast.mvp?.playerName || ''}
                  onChange={(e) => emit('broadcast:update', { mvp: { playerName: e.target.value } })}
                  placeholder={mvpTeam?.players?.[pIdx] || `Player ${pIdx + 1}`}
                  className="f-input w-full px-3 py-1.5 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-white/55">
                  Role MVP (Opsional — kosongkan untuk ikut roster)
                </label>
                <select
                  value={broadcast.mvp?.role || ''}
                  onChange={(e) => emit('broadcast:update', { mvp: { role: e.target.value } })}
                  className="f-input w-full px-3 py-1.5 text-xs"
                >
                  <option value="" className="admin-bg-surface">
                    Otomatis ({(mvpTeam?.roles?.[pIdx] || DEFAULT_PLAYER_ROLES[pIdx]).toUpperCase()})
                  </option>
                  <option value="exp" className="admin-bg-surface">EXP Laner</option>
                  <option value="jungle" className="admin-bg-surface">Jungler</option>
                  <option value="mid" className="admin-bg-surface">Mid Laner</option>
                  <option value="gold" className="admin-bg-surface">Gold Laner</option>
                  <option value="roam" className="admin-bg-surface">Roamer</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 pt-2 border-t border-white/[0.08]">
              <div className="space-y-1">
                <label className="text-[11px] text-white/55">GPM</label>
                <input
                  type="text"
                  value={broadcast.mvp?.gpm || ''}
                  onChange={(e) => emit('broadcast:update', { mvp: { gpm: e.target.value } })}
                  placeholder="920"
                  className="f-input w-full px-3 py-2 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-white/55">Total DMG</label>
                <input
                  type="text"
                  value={broadcast.mvp?.totalDmg || ''}
                  onChange={(e) => emit('broadcast:update', { mvp: { totalDmg: e.target.value } })}
                  placeholder="46.5K"
                  className="f-input w-full px-3 py-2 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-white/55">K / D / A</label>
                <input
                  type="text"
                  value={broadcast.mvp?.kda || ''}
                  onChange={(e) => emit('broadcast:update', { mvp: { kda: e.target.value } })}
                  placeholder="6/0/5"
                  className="f-input w-full px-3 py-2 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-white/55">Ganti Hero Manual</label>
                <select
                  value={broadcast.mvp?.heroId || mvpTeam?.picks?.[pIdx] || ''}
                  onChange={(e) => emit('broadcast:update', { mvp: { heroId: e.target.value } })}
                  className="f-input w-full px-3 py-2 text-xs"
                >
                  <option value="" className="admin-bg-surface">Otomatis dari Draft</option>
                  {heroes.map((h) => (
                    <option key={h.id} value={h.id} className="admin-bg-surface">
                      {h.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-white/55">Foto Pemain MVP</label>
                <div className="flex items-center gap-1.5">
                  <label className="flex-1 text-center py-2 bg-[#d4b675]/15 hover:bg-[#d4b675]/25 border border-[#d4b675]/50 text-xs font-bold text-[#d4b675] cursor-pointer">
                    {broadcast.mvp?.photoUrl ? 'Ganti Foto' : 'Upload Foto'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        try {
                          const fd = new FormData();
                          fd.append('file', file);
                          const res = await adminFetch('/api/upload-photo', { method: 'POST', body: fd });
                          const json = await res.json();
                          if (json?.ok && json.url) {
                            emit('broadcast:update', { mvp: { photoUrl: json.url } });
                            showToast('Foto MVP tersimpan!');
                          }
                        } catch {
                          showToast('Gagal upload foto MVP');
                        }
                      }}
                    />
                  </label>
                  {broadcast.mvp?.photoUrl && (
                    <button
                      type="button"
                      onClick={() => emit('broadcast:update', { mvp: { photoUrl: '' } })}
                      className="px-2.5 py-2 bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 text-xs text-white/70"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {controlScene === 'tech-pause' && (
        <div className="admin-bg-surface border border-white/[0.09] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="f-eyebrow">TECHNICAL PAUSE CONTROLS</div>
              <h3 className="text-sm font-medium text-white mt-0.5">
                Pilih Alasan Jeda Teknis (Layar Penuh Menutup Game)
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                'MASALAH JARINGAN / PING',
                'KENDALA PERANGKAT PEMAIN',
                'PEMERIKSAAN WASIT / REFEREE',
                'PENYESUAIAN AUDIO & KAMERA'
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => emit('broadcast:update', { techPause: { reason: preset } })}
                  className={`px-3 py-1.5 text-[11px] font-semibold border transition ${
                    broadcast.techPause?.reason === preset
                      ? 'bg-[#d4b675]/20 border-[#d4b675] text-[#d4b675]'
                      : 'bg-black/40 border-white/10 text-white/65 hover:text-white'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] text-white/55">Alasan Pause</label>
              <input
                type="text"
                value={broadcast.techPause?.reason || ''}
                onChange={(e) => emit('broadcast:update', { techPause: { reason: e.target.value } })}
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-white/55">Catatan Tambahan</label>
              <input
                type="text"
                value={broadcast.techPause?.note || ''}
                onChange={(e) => emit('broadcast:update', { techPause: { note: e.target.value } })}
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
          </div>
        </div>
      )}

      {controlScene === 'brb' && (
        <div className="admin-bg-surface border border-white/[0.09] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="f-eyebrow">BREAK / BE RIGHT BACK CONTROLS</div>
              <h3 className="text-sm font-medium text-white mt-0.5">
                Layar Istirahat Penuh + Timer Countdown
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {[3, 5, 10, 15].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() =>
                    emit('broadcast:update', {
                      openingCountdownDurationSec: m * 60,
                      openingCountdownEndsAt: Date.now() + clockOffset + m * 60 * 1000,
                      openingCountdownPausedSec: null
                    })
                  }
                  className="px-3 py-1.5 bg-[#25c471]/15 hover:bg-[#25c471]/25 border border-[#25c471]/40 text-xs font-bold text-[#4be392]"
                >
                  Mulai {m}m
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  emit('broadcast:update', {
                    openingCountdownEndsAt: null,
                    openingCountdownPausedSec: null
                  })
                }
                className="px-3 py-1.5 bg-white/[0.05] border border-white/10 text-xs text-white/65 hover:text-white"
              >
                Reset Timer
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] text-white/55">Judul Istirahat</label>
              <input
                type="text"
                value={broadcast.brb?.title || ''}
                onChange={(e) => emit('broadcast:update', { brb: { title: e.target.value } })}
                placeholder="BE RIGHT BACK"
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-white/55">Subjudul</label>
              <input
                type="text"
                value={broadcast.brb?.subtitle || ''}
                onChange={(e) => emit('broadcast:update', { brb: { subtitle: e.target.value } })}
                placeholder="ISTIRAHAT ANTAR PERTANDINGAN"
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
          </div>
        </div>
      )}

      {controlScene && controlScene.startsWith('gf-') && (() => {
        const gf = broadcast.grandFinal || {};
        const blueTournamentTeam = state.teams.blue?.teamId ? teamMap.get(state.teams.blue.teamId) : null;
        const redTournamentTeam = state.teams.red?.teamId ? teamMap.get(state.teams.red.teamId) : null;

        const mergePhotos = (gfArr, teamArr, stateArr) =>
          Array.from({ length: 5 }, (_, i) => {
            const a = Array.isArray(gfArr) ? gfArr[i] : '';
            if (a && String(a).trim()) return a;
            const b = Array.isArray(teamArr) ? teamArr[i] : '';
            if (b && String(b).trim()) return b;
            const c = Array.isArray(stateArr) ? stateArr[i] : '';
            return c && String(c).trim() ? c : '';
          });

        const bluePhotos = mergePhotos(gf.bluePhotos, blueTournamentTeam?.playerPhotos, state.teams.blue?.playerPhotos);
        const redPhotos = mergePhotos(gf.redPhotos, redTournamentTeam?.playerPhotos, state.teams.red?.playerPhotos);

        const syncTournamentPhotosToGf = () => {
          const bArr = Array.isArray(blueTournamentTeam?.playerPhotos)
            ? blueTournamentTeam.playerPhotos
            : ['', '', '', '', ''];
          const rArr = Array.isArray(redTournamentTeam?.playerPhotos)
            ? redTournamentTeam.playerPhotos
            : ['', '', '', '', ''];
          emit('broadcast:update', {
            grandFinal: { bluePhotos: bArr, redPhotos: rArr }
          });
          showToast('Foto roster otomatis disinkronkan dari Data Player Turnamen!');
        };

        const persistPhotoToTournamentTeam = (side, nextArr) => {
          const teamId = state.teams[side]?.teamId;
          if (!tournament?.id || !teamId) return;
          const nextParticipants = (tournament.participants || []).map((p) =>
            p.id === teamId ? { ...p, playerPhotos: nextArr } : p
          );
          emit('tournaments:update', {
            id: tournament.id,
            participants: nextParticipants
          });
        };

        const uploadRosterPhoto = async (side, idx, file) => {
          if (!file) return;
          try {
            const fd = new FormData();
            fd.append('file', file);
            const res = await adminFetch('/api/upload-photo', { method: 'POST', body: fd });
            const json = await res.json();
            if (res.ok && json?.ok && json.url) {
              const key = side === 'red' ? 'redPhotos' : 'bluePhotos';
              const curArr = side === 'red' ? [...redPhotos] : [...bluePhotos];
              while (curArr.length < 5) curArr.push('');
              curArr[idx] = json.url;
              emit('broadcast:update', { grandFinal: { [key]: curArr } });
              persistPhotoToTournamentTeam(side, curArr);
              showToast(`Foto ${side.toUpperCase()} Player ${idx + 1} tersimpan ke Turnamen & Overlay!`);
            } else {
              showToast(json?.error || 'Gagal upload foto roster (cek format JPG/PNG/WEBP)');
            }
          } catch {
            showToast('Gagal upload foto roster');
          }
        };

        const clearRosterPhoto = (side, idx) => {
          const key = side === 'red' ? 'redPhotos' : 'bluePhotos';
          const curArr = side === 'red' ? [...redPhotos] : [...bluePhotos];
          while (curArr.length < 5) curArr.push('');
          curArr[idx] = '';
          emit('broadcast:update', { grandFinal: { [key]: curArr } });
          persistPhotoToTournamentTeam(side, curArr);
        };

        return (
          <div className="admin-bg-surface border border-white/[0.08] p-3.5 space-y-3.5 rounded-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="f-eyebrow">PAKET GRAND FINAL · FOTO ROSTER PEMAIN (AUTO-SINKRON DATA TURNAMEN)</div>
                <h3 className="text-xs font-medium text-white/80 mt-0.5">
                  Otomatis mengambil foto dari Data Player Turnamen — upload di sini juga tersimpan ke tim turnamen.
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(blueTournamentTeam || redTournamentTeam) && (
                  <button
                    type="button"
                    onClick={syncTournamentPhotosToGf}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#25c471]/15 hover:bg-[#25c471]/25 border border-[#25c471]/40 text-[#4be392] text-[11px] font-semibold transition"
                    title="Tarik ulang foto player dari Data Turnamen"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Ambil dari Data Turnamen
                  </button>
                )}
                <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-black/50 border border-white/15 text-xs text-white/80 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={gf.autoRotate !== false}
                    onChange={(e) =>
                      emit('broadcast:update', { grandFinal: { autoRotate: e.target.checked } })
                    }
                    className="w-3.5 h-3.5 accent-[#25c471]"
                  />
                  Auto-Ganti Foto Tiap 6 Detik
                </label>

                <div className="flex items-center gap-1 bg-black/50 border border-white/10 p-0.5">
                  {['EXP', 'JGL', 'MID', 'GLD', 'ROM'].map((rLabel, idx) => (
                    <button
                      key={rLabel}
                      type="button"
                      onClick={() =>
                        emit('broadcast:update', {
                          grandFinal: { featuredIndex: idx, autoRotate: false }
                        })
                      }
                      className={`px-2.5 py-1 font-mono text-[10px] font-bold transition ${
                        (Number(gf.featuredIndex) || 0) === idx && gf.autoRotate === false
                          ? 'bg-[#d4b675] text-[#060908]'
                          : 'text-white/55 hover:text-white'
                      }`}
                    >
                      {rLabel}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Settings Row: Title, Match Time, Countdown Quick Start */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] text-white/55">Judul Babak Grand Final</label>
                <input
                  type="text"
                  value={gf.title ?? 'GRAND FINAL'}
                  onChange={(e) =>
                    emit('broadcast:update', { grandFinal: { title: e.target.value } })
                  }
                  className="f-input w-full px-3 py-2 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-white/55">Jam / Info Match</label>
                <input
                  type="text"
                  value={gf.matchTime ?? '13:00 WIB'}
                  onChange={(e) =>
                    emit('broadcast:update', { grandFinal: { matchTime: e.target.value } })
                  }
                  placeholder="13:00 WIB"
                  className="f-input w-full px-3 py-2 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-white/55">Timer Countdown Cepat</label>
                <div className="flex items-center gap-1.5">
                  {[5, 10, 15].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() =>
                        emit('broadcast:update', {
                          openingCountdownDurationSec: m * 60,
                          openingCountdownEndsAt: Date.now() + clockOffset + m * 60 * 1000,
                          openingCountdownPausedSec: null
                        })
                      }
                      className="flex-1 py-2 bg-[#25c471]/15 hover:bg-[#25c471]/25 border border-[#25c471]/45 text-xs font-bold text-[#4be392]"
                    >
                      Mulai {m}m
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      emit('broadcast:update', {
                        openingCountdownEndsAt: null,
                        openingCountdownPausedSec: null
                      })
                    }
                    className="px-3 py-2 bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs text-white/70"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </div>

            {/* 2x5 Player Photo Uploaders: Blue Team & Red Team */}
            {['blue', 'red'].map((side) => {
              const isBlue = side === 'blue';
              const team = state.teams[side];
              const photos = isBlue ? bluePhotos : redPhotos;
              return (
                <div key={side} className="space-y-2 pt-3 border-t border-white/[0.07]">
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-mono text-[11px] font-black uppercase tracking-wider ${
                        isBlue ? 'text-[#38bdf8]' : 'text-[#fb7185]'
                      }`}
                    >
                      Foto Roster {isBlue ? 'BLUE' : 'RED'}: {team.name}
                    </span>
                    <span className="text-[10.5px] text-white/40">
                      JPG / PNG / WebP (potret vertikal paling pas)
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {Array.from({ length: 5 }, (_, idx) => {
                      const url = photos[idx] || '';
                      const pName = team.players?.[idx] || `Player ${idx + 1}`;
                      const role = (team.roles?.[idx] || DEFAULT_PLAYER_ROLES[idx]).toUpperCase();
                      return (
                        <div
                          key={idx}
                          className="bg-black/45 border border-white/10 p-2 flex flex-col gap-2"
                        >
                          <div className="w-full h-24 admin-bg-canvas border border-white/[0.07] overflow-hidden flex items-center justify-center">
                            {url ? (
                              <img
                                src={url}
                                alt={pName}
                                className="w-full h-full object-cover object-top"
                              />
                            ) : (
                              <span className="font-mono text-[10px] text-white/30">
                                Default Hero
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">{pName}</div>
                            <div className="font-mono text-[9.5px] text-white/45">{role}</div>
                          </div>
                          <div className="flex items-center gap-1">
                            <label className="flex-1 text-center py-1 bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-[10.5px] font-semibold text-white cursor-pointer">
                              {url ? 'Ganti' : 'Upload'}
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  e.target.value = '';
                                  uploadRosterPhoto(side, idx, f);
                                }}
                              />
                            </label>
                            {url && (
                              <button
                                type="button"
                                onClick={() => clearRosterPhoto(side, idx)}
                                className="px-2 py-1 bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/40 text-[10.5px] text-rose-300"
                              >
                                ×
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        );
      })()}

      {controlScene === 'ff-soon' && (() => {
        const ff = state.broadcast?.ffSoon || {};
        const setFf = (patch) => emit('broadcast:update', { ffSoon: { ...ff, ...patch } });
        return (
          <div className="admin-bg-surface border border-white/[0.08] p-5 space-y-4">
            <div>
              <div className="f-eyebrow">TEASER NEXT TOURNAMENT · FREE FIRE COMING SOON (K0B)</div>
              <p className="text-[11px] text-white/45 mt-1">
                Ubah teks poster raksasa, judul liga Free Fire, tanggal, dan catatan pendaftaran secara live.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block font-mono text-[10px] uppercase text-white/50 mb-1">
                  Teks Raksasa Belakang
                </label>
                <input
                  type="text"
                  value={ff.giantText || ''}
                  onChange={(e) => setFf({ giantText: e.target.value })}
                  placeholder="FF 2026 S1"
                  className="f-input w-full px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-white/50 mb-1">
                  Judul Turnamen Free Fire
                </label>
                <input
                  type="text"
                  value={ff.title || ''}
                  onChange={(e) => setFf({ title: e.target.value })}
                  placeholder="KG2 FREE FIRE LEAGUE"
                  className="f-input w-full px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-white/50 mb-1">
                  Label Jadwal / Tanggal
                </label>
                <input
                  type="text"
                  value={ff.dateLabel || ''}
                  onChange={(e) => setFf({ dateLabel: e.target.value })}
                  placeholder="COMING SOON · 2026"
                  className="f-input w-full px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-white/50 mb-1">
                  Tanggal Vertikal (pisah |)
                </label>
                <input
                  type="text"
                  value={ff.dateStack || ''}
                  onChange={(e) => setFf({ dateStack: e.target.value })}
                  placeholder="SOON|20|26"
                  className="f-input w-full px-3 py-2 text-xs font-mono"
                />
              </div>
              <div className="md:col-span-2 lg:col-span-4">
                <label className="block font-mono text-[10px] uppercase text-white/50 mb-1">
                  Catatan / Info Pendaftaran Bawah
                </label>
                <input
                  type="text"
                  value={ff.note || ''}
                  onChange={(e) => setFf({ note: e.target.value })}
                  placeholder="PENDAFTARAN SEGERA DIBUKA · SQUAD BATTLE ROYALE"
                  className="f-input w-full px-3 py-2 text-xs"
                />
              </div>
            </div>
          </div>
        );
      })()}

      {controlScene === 'brand-splash' && (
        <div className="admin-bg-surface border border-white/[0.08] p-5 space-y-4">
          <div>
            <div className="f-eyebrow">KG2 ESPORTS 4-PANEL SHOWCASE</div>
            <h3 className="text-sm font-medium text-white mt-0.5">
              Overlay Identitas KG2 Esports — SMK Karya Guna 2 Bekasi
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] text-white/55">Judul Tengah (Di Bawah Logo)</label>
              <input
                type="text"
                value={broadcast.brandSplash?.title ?? 'KG2 ESPORTS'}
                onChange={(e) =>
                  emit('broadcast:update', { brandSplash: { title: e.target.value } })
                }
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-white/55">Tulisan Sekolah / Subjudul</label>
              <input
                type="text"
                value={broadcast.brandSplash?.subtitle ?? 'ESPORT SMK KARYA GUNA 2 BEKASI'}
                onChange={(e) =>
                  emit('broadcast:update', { brandSplash: { subtitle: e.target.value } })
                }
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-white/55">Tag Pojok Kiri Atas</label>
              <input
                type="text"
                value={broadcast.brandSplash?.badgeTag ?? 'KIL S1'}
                onChange={(e) =>
                  emit('broadcast:update', { brandSplash: { badgeTag: e.target.value } })
                }
                className="f-input w-full px-3 py-2 text-xs font-mono"
              />
            </div>
          </div>
        </div>
      )}

      {controlScene === 'closing' && (
        <div className="admin-bg-surface border border-white/[0.09] p-5 space-y-4">
          <div>
            <div className="f-eyebrow">CLOSING / SIGN-OFF CONTROLS</div>
            <h3 className="text-sm font-medium text-white mt-0.5">
              Kontrol Layar Penutup Siaran (Thanks For Watching)
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] text-white/55">Judul Penutup</label>
              <input
                type="text"
                value={broadcast.closing?.title || ''}
                onChange={(e) => emit('broadcast:update', { closing: { title: e.target.value } })}
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-white/55">Pesan / Jadwal Berikutnya</label>
              <input
                type="text"
                value={broadcast.closing?.subtitle || ''}
                onChange={(e) => emit('broadcast:update', { closing: { subtitle: e.target.value } })}
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-white/55">Media Sosial / Komunitas</label>
              <input
                type="text"
                value={broadcast.closing?.socials || ''}
                onChange={(e) => emit('broadcast:update', { closing: { socials: e.target.value } })}
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
          </div>
        </div>
      )}

      {controlScene === 'draft' && (
        <div className="space-y-4">
          <div className="admin-bg-surface border border-white/[0.08] px-5 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-white/80">
              <Camera className="w-3.5 h-3.5 text-[#d4b675]" />
              <span className="font-semibold">Kamera Background Draft Pick</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={state.theme.template || 'kg2-grid'}
                onChange={(e) => emit('theme:update', { template: e.target.value })}
                className="admin-bg-canvas border border-white/15 text-[#d4b675] text-xs font-semibold px-3 py-1.5 focus:outline-none"
                title="Template Layout Draft Pick"
              >
                {OVERLAY_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id} className="admin-bg-surface text-white">
                    Template: {t.name}
                  </option>
                ))}
              </select>

              <select
                value={broadcast.draftBgCamSlot || 'none'}
                onChange={(e) => emit('broadcast:update', { draftBgCamSlot: e.target.value })}
                className="admin-bg-canvas border border-white/15 text-white text-xs font-semibold px-3 py-1.5 focus:outline-none focus:border-[#25c471]"
                aria-label="Pilih kamera latar Draft Pick"
              >
                <option value="none" className="admin-bg-surface">Transparan OBS (Default)</option>
                <option value="blue" className="admin-bg-surface">{camStatus?.blue ? '● ' : '○ '}Cam Blue ({state.teams.blue.name})</option>
                <option value="red" className="admin-bg-surface">{camStatus?.red ? '● ' : '○ '}Cam Red ({state.teams.red.name})</option>
                <option value="dual-teams" className="admin-bg-surface">{camStatus?.blue || camStatus?.red ? '● ' : '○ '}Dual Tim (Blue + Red)</option>
                <option value="draftCam" className="admin-bg-surface">{camStatus?.draftCam ? '● ' : '○ '}Cam Draft Khusus</option>
                <option value="casterFull" className="admin-bg-surface">{camStatus?.casterFull ? '● ' : '○ '}Caster Full</option>
                <option value="caster1" className="admin-bg-surface">{camStatus?.caster1 ? '● ' : '○ '}Caster 1</option>
                <option value="caster2" className="admin-bg-surface">{camStatus?.caster2 ? '● ' : '○ '}Caster 2</option>
                <option value="audience" className="admin-bg-surface">{camStatus?.audience ? '● ' : '○ '}Kamera Penonton</option>
              </select>

              {broadcast.draftBgCamSlot &&
                broadcast.draftBgCamSlot !== 'none' &&
                broadcast.draftBgCamSlot !== 'dual-teams' && (
                  <a
                    href={`/cam/${broadcast.draftBgCamSlot}${cameraSessionQuery(broadcast.draftBgCamSlot)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white"
                  >
                    Buka Kamera
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
            </div>
          </div>

          <DraftConsolePanel
            state={state}
            heroes={heroes}
            heroMap={heroMap}
            clockOffset={clockOffset}
            emit={emit}
          />
        </div>
      )}

      {controlScene === 'lineup' && (
        <div className="admin-bg-surface border border-white/[0.09] rounded-[18px] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="f-eyebrow">POST-DRAFT FINAL LINEUP SHOWCASE</div>
              <h3 className="text-sm font-medium text-white mt-0.5">
                Kontrol Layar Susunan Hasil Draft ({state.teams.blue.name} vs {state.teams.red.name})
              </h3>
              <p className="text-xs text-white/45">
                Tampilkan susunan 1 tim penuh (5 hero besar) atau Full 2 Tim (10 hero lengkap beserta nama kedua tim).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 border border-white/15 text-xs text-white/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={broadcast.lineup?.showHeroNames !== false}
                  onChange={(e) =>
                    emit('broadcast:update', {
                      lineup: { showHeroNames: e.target.checked }
                    })
                  }
                  className="w-3.5 h-3.5 accent-[#25c471]"
                />
                Nama Hero
              </label>

              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 border border-white/15 text-xs text-white/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={broadcast.lineup?.showBans !== false}
                  onChange={(e) =>
                    emit('broadcast:update', {
                      lineup: { showBans: e.target.checked }
                    })
                  }
                  className="w-3.5 h-3.5 accent-[#25c471]"
                />
                Daftar Ban
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {LINEUP_MODES.map((opt) => {
              const active = (broadcast.lineup?.mode || 'both') === opt.id;
              const titleExtra =
                opt.id === 'blue'
                  ? ` — ${state.teams.blue.name}`
                  : opt.id === 'red'
                    ? ` — ${state.teams.red.name}`
                    : '';
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    emit('broadcast:update', {
                      lineup: { mode: opt.id }
                    })
                  }
                  className={`text-left p-4 rounded-[14px] border transition-all ${active
                      ? 'bg-[#12a859]/15 border-[#25c471]/60 text-white'
                      : 'bg-black/35 border-white/[0.08] hover:border-white/20 text-white/75'
                    }`}
                >
                  <div className="text-xs font-semibold text-white">
                    {opt.label}
                    {titleExtra}
                  </div>
                  <div className="text-[11px] text-white/50 mt-0.5">{opt.desc}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {controlScene === 'vs' && (
        <div className="admin-bg-surface border border-white/[0.09] p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-white">
              Match VS (Tim &amp; Roster)
            </div>
            <p className="text-xs text-white/45 mt-1">
              Menampilkan <b className="text-sky-300">{state.teams.blue.name}</b> vs{' '}
              <b className="text-rose-300">{state.teams.red.name}</b> ({state.match.matchLabel} · BO
              {state.match.bestOf || 3}).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => emit('draft:swapSides')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-white"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Tukar Side Blue / Red
            </button>
            <button
              type="button"
              onClick={() => setShowMatchModal(true)}
              className="px-3.5 py-2 bg-[#d4b675]/20 hover:bg-[#d4b675]/35 border border-[#d4b675]/45 text-xs font-semibold text-[#f0dca4]"
            >
              Ganti Match
            </button>
          </div>
        </div>
      )}

      {controlScene === 'opening' && controlPad?.id === 'opening-livenow' && (
        <div className="admin-bg-surface border border-white/[0.09] p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-white">
              LIVE NOW! (Heroic Splash)
            </div>
            <p className="text-xs text-white/45 mt-1">
              Otomatis menampilkan nama turnamen dan matchup aktif ({state.teams.blue.name} vs{' '}
              {state.teams.red.name}). Tidak perlu setting tambahan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowMatchModal(true)}
            className="px-3.5 py-2 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-white"
          >
            Ganti Match Aktif
          </button>
        </div>
      )}

      {controlScene === 'opening' && controlPad?.id === 'opening-reticle' && (
        <div className="admin-bg-surface border border-white/[0.09] p-5 space-y-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-white">
              Pengaturan Opening Split (K1)
            </div>
            <p className="text-xs text-white/45 mt-0.5">
              Edit judul &amp; subjudul yang tampil di tengah layar Opening Split.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] text-white/55">Judul Utama</label>
              <input
                type="text"
                value={broadcast.openingTitle || ''}
                onChange={(e) => emit('broadcast:update', { openingTitle: e.target.value })}
                placeholder="STARTING SOON"
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-white/55">Subjudul</label>
              <input
                type="text"
                value={broadcast.openingSubtitle || ''}
                onChange={(e) => emit('broadcast:update', { openingSubtitle: e.target.value })}
                placeholder="OPEN QUALIFIERS & GROUP STAGE"
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
          </div>
        </div>
      )}

      {controlScene === 'opening' && controlPad?.id === 'opening-countdown' && (
        <div className="admin-bg-surface border border-white/[0.09] p-5 space-y-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-white">
              Pengaturan Countdown &amp; Video Profil (K2)
            </div>
            <p className="text-xs text-white/45 mt-0.5">
              Atur timer hitung mundur &amp; video YouTube / MP4 auto-loop khusus layar Countdown.
            </p>
          </div>
          <div className="space-y-4 pt-2 border-t border-white/[0.08]">
              {/* Dedicated Countdown Timer Settings & Play/Pause/Reset Controller */}
              <div className="admin-bg-canvas border border-white/[0.09] p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white">
                    <Clock className="w-3.5 h-3.5 text-[#38bdf8]" />
                    <span>Pengaturan &amp; Kontrol Countdown</span>
                    {broadcast.openingCountdownEndsAt ? (
                      <span className="px-2 py-0.5 bg-[#25c471]/20 border border-[#25c471]/50 text-[#4be392] font-mono text-[10px]">
                        BERJALAN
                      </span>
                    ) : broadcast.openingCountdownPausedSec !== undefined &&
                      broadcast.openingCountdownPausedSec !== null ? (
                      <span className="px-2 py-0.5 bg-[#d4b675]/20 border border-[#d4b675]/50 text-[#d4b675] font-mono text-[10px]">
                        DIJEDA
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 bg-white/[0.05] border border-white/15 text-white/50 font-mono text-[10px]">
                        STANDBY
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-white/45">
                    Atur durasi menit &amp; detik lalu klik <strong>Play / Mulai</strong> untuk menjalankan hitung mundur di layar OBS.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Custom Minutes & Seconds Inputs */}
                  <div className="flex items-center gap-1.5 bg-black/60 border border-white/15 px-2.5 py-1">
                    <input
                      type="number"
                      min={0}
                      max={99}
                      value={cdMinutes}
                      onChange={(e) => {
                        const m = Math.max(0, Math.min(99, Number(e.target.value) || 0));
                        setCdMinutes(m);
                        const dur = Math.max(1, m * 60 + cdSeconds);
                        if (!broadcast.openingCountdownEndsAt) {
                          emit('broadcast:update', {
                            openingCountdownDurationSec: dur,
                            openingCountdownPausedSec: null
                          });
                        }
                      }}
                      className="w-11 bg-transparent text-center font-mono text-sm font-bold text-white focus:outline-none"
                      aria-label="Menit countdown"
                    />
                    <span className="font-mono text-xs text-white/50">m</span>
                    <span className="font-mono text-xs text-white/30">:</span>
                    <input
                      type="number"
                      min={0}
                      max={59}
                      value={cdSeconds}
                      onChange={(e) => {
                        const s = Math.max(0, Math.min(59, Number(e.target.value) || 0));
                        setCdSeconds(s);
                        const dur = Math.max(1, cdMinutes * 60 + s);
                        if (!broadcast.openingCountdownEndsAt) {
                          emit('broadcast:update', {
                            openingCountdownDurationSec: dur,
                            openingCountdownPausedSec: null
                          });
                        }
                      }}
                      className="w-11 bg-transparent text-center font-mono text-sm font-bold text-white focus:outline-none"
                      aria-label="Detik countdown"
                    />
                    <span className="font-mono text-xs text-white/50">d</span>
                  </div>

                  {/* Quick Presets */}
                  {[1, 3, 5, 10].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setCdMinutes(m);
                        setCdSeconds(0);
                        emit('broadcast:update', {
                          openingCountdownMinutes: m,
                          openingCountdownDurationSec: m * 60,
                          openingCountdownEndsAt: null,
                          openingCountdownPausedSec: null
                        });
                      }}
                      className="px-2.5 py-1.5 bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 font-mono text-xs font-semibold text-white/80"
                    >
                      {m}m
                    </button>
                  ))}

                  {/* Play / Pause / Resume */}
                  {broadcast.openingCountdownEndsAt ? (
                    <button
                      type="button"
                      onClick={() => {
                        const rem = Math.max(
                          0,
                          Math.ceil((broadcast.openingCountdownEndsAt - (Date.now() + clockOffset)) / 1000)
                        );
                        emit('broadcast:update', {
                          openingCountdownEndsAt: null,
                          openingCountdownPausedSec: rem
                        });
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#d4b675] hover:bg-[#e5cf94] text-[#080a09] text-xs font-extrabold transition"
                    >
                      <Pause className="w-3.5 h-3.5" />
                      Pause
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const configuredSec = Math.max(1, cdMinutes * 60 + cdSeconds);
                        const hasPaused =
                          broadcast.openingCountdownPausedSec !== undefined &&
                          broadcast.openingCountdownPausedSec !== null &&
                          broadcast.openingCountdownPausedSec > 0;
                        const runSec = hasPaused ? broadcast.openingCountdownPausedSec : configuredSec;
                        emit('broadcast:update', {
                          openingCountdownDurationSec: hasPaused
                            ? broadcast.openingCountdownDurationSec || configuredSec
                            : configuredSec,
                          openingCountdownEndsAt: Date.now() + clockOffset + runSec * 1000,
                          openingCountdownPausedSec: null
                        });
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#25c471] hover:bg-[#34d982] text-[#060807] text-xs font-extrabold transition"
                    >
                      <Play className="w-3.5 h-3.5" />
                      {broadcast.openingCountdownPausedSec > 0 ? 'Lanjut' : 'Play / Mulai'}
                    </button>
                  )}

                  {/* Reset */}
                  <button
                    type="button"
                    onClick={() => {
                      const configuredSec = Math.max(1, cdMinutes * 60 + cdSeconds);
                      emit('broadcast:update', {
                        openingCountdownDurationSec: configuredSec,
                        openingCountdownEndsAt: null,
                        openingCountdownPausedSec: null
                      });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-xs text-white/70 hover:text-white"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset
                  </button>
                </div>
              </div>

              {/* Video Profil Sekolah / YouTube Auto-Loop Player for Countdown Screen */}
              <div className="admin-bg-canvas border border-white/[0.09] p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white">
                    <Video className="w-3.5 h-3.5 text-[#d4b675]" />
                    <span>Video Layar Countdown (YouTube Auto-Loop / Upload MP4 Profil Sekolah)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        emit('broadcast:update', {
                          countdownVideoMuted: broadcast.countdownVideoMuted === false
                        })
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold border transition ${
                        broadcast.countdownVideoMuted === false
                          ? 'bg-[#25c471]/20 border-[#25c471] text-[#4be392]'
                          : 'bg-black/50 border-white/15 text-white/60 hover:text-white'
                      }`}
                    >
                      {broadcast.countdownVideoMuted === false ? (
                        <Volume2 className="w-3 h-3" />
                      ) : (
                        <VolumeX className="w-3 h-3" />
                      )}
                      {broadcast.countdownVideoMuted === false ? 'Suara Video: ON' : 'Suara Video: Mute'}
                    </button>

                    <label className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#d4b675]/15 hover:bg-[#d4b675]/25 border border-[#d4b675]/50 text-[11px] font-bold text-[#d4b675] cursor-pointer transition">
                      <span>{uploadingVideo ? 'Mengupload...' : 'Upload MP4'}</span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm,video/quicktime"
                        disabled={uploadingVideo}
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          setUploadingVideo(true);
                          try {
                            const fd = new FormData();
                            fd.append('file', file);
                            const res = await adminFetch('/api/upload-video', {
                              method: 'POST',
                              body: fd
                            });
                            const json = await res.json();
                            if (json?.ok && json.url) {
                              emit('broadcast:update', { countdownVideoUrl: json.url });
                              showToast(`Video "${file.name}" siap diputar berulang!`);
                            } else {
                              showToast(json?.error || 'Gagal upload video');
                            }
                          } catch {
                            showToast('Gagal upload video');
                          } finally {
                            setUploadingVideo(false);
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={broadcast.countdownVideoUrl || ''}
                    onChange={(e) =>
                      emit('broadcast:update', { countdownVideoUrl: e.target.value })
                    }
                    placeholder="Tempel link YouTube (https://youtu.be/... atau youtube.com/watch?v=...) atau URL .mp4"
                    className="f-input flex-1 px-3 py-2 text-xs font-mono"
                  />
                  {broadcast.countdownVideoUrl && (
                    <button
                      type="button"
                      onClick={() => emit('broadcast:update', { countdownVideoUrl: '' })}
                      className="px-3 py-2 bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 text-xs text-white/70 hover:text-white shrink-0"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>
            </div>
        </div>
      )}

      {controlScene === 'next-match' && (() => {
        const { primary: nextInfo, upcoming, mode: nextMode, cfg: nm } = resolveNextMatchData(
          state,
          tournament
        );
        const setNm = (patch) =>
          emit('broadcast:update', { nextMatch: { ...nm, ...patch } });
        const participants = tournament?.participants || [];
        return (
          <div className="admin-bg-surface border border-white/[0.09] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                  Panel Kontrol Jadwal Selanjutnya (K4B)
                </h3>
                <p className="text-[11px] text-white/45">
                  Otomatis mengambil jadwal berikutnya dari Turnamen, pilih manual dari daftar jadwal, atau isi custom bebas.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {[
                  { id: 'auto', label: 'Otomatis' },
                  { id: 'pick', label: 'Pilih Jadwal' },
                  { id: 'manual', label: 'Setting Manual' }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setNm({ mode: opt.id })}
                    className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase transition-colors ${
                      nextMode === opt.id
                        ? 'bg-[#25c471] text-[#070a08]'
                        : 'bg-white/[0.06] text-white/70 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Active Resolved Summary */}
            <div className="px-4 py-3 admin-bg-canvas border border-white/[0.09] flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-white/80">
                <span className="font-mono text-[10px] uppercase text-[#4be392] mr-2">
                  TAMPIL DI OBS:
                </span>
                <b className="text-sky-300">{nextInfo.blueName}</b>
                <span className="mx-2 text-[#d4b675] font-mono">VS</span>
                <b className="text-rose-300">{nextInfo.redName}</b>
                <span className="ml-2 font-mono text-[11px] text-white/50">
                  ({nextInfo.stage} · BO{nextInfo.bestOf}
                  {nextInfo.time ? ` · ${nextInfo.time}` : ''})
                </span>
              </div>
              {nextInfo.blueId && nextInfo.redId && (
                <button
                  type="button"
                  onClick={() => {
                    const b = teamMap.get(nextInfo.blueId);
                    const r = teamMap.get(nextInfo.redId);
                    if (!b || !r) return;
                    emit('match:update', {
                      match: {
                        tournamentName: tournament?.name || state.match.tournamentName,
                        matchLabel: nextInfo.stage,
                        bestOf: nextInfo.bestOf || 3,
                        activeMatchRef: {
                          tournamentId: tournament?.id || null,
                          source: nextInfo.source,
                          groupId: nextInfo.groupId || null,
                          matchId: nextInfo.matchId,
                          blueId: b.id,
                          redId: r.id
                        }
                      },
                      blue: {
                        teamId: b.id,
                        name: b.name,
                        shortName: b.shortName || b.name.slice(0, 4).toUpperCase(),
                        logo: b.logo || '',
                        score: 0,
                        players: b.players || ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5'],
                        roles: b.roles || [...DEFAULT_PLAYER_ROLES]
                      },
                      red: {
                        teamId: r.id,
                        name: r.name,
                        shortName: r.shortName || r.name.slice(0, 4).toUpperCase(),
                        logo: r.logo || '',
                        score: 0,
                        players: r.players || ['Player 6', 'Player 7', 'Player 8', 'Player 9', 'Player 10'],
                        roles: r.roles || [...DEFAULT_PLAYER_ROLES]
                      }
                    });
                    emit('draft:resetDraft');
                    emit('broadcast:resetIngame');
                    showToast(`Match "${b.name} vs ${r.name}" dimuat & Draft di-reset!`);
                  }}
                  className="px-3 py-1.5 bg-[#d4b675]/20 hover:bg-[#d4b675]/35 border border-[#d4b675]/50 text-[#f0dca4] font-mono text-[11px] font-bold uppercase"
                >
                  Muat ke Match Aktif &amp; Draft
                </button>
              )}
            </div>

            {nextMode === 'pick' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label className="block font-mono text-[10px] uppercase text-white/50 mb-1">
                    Pilih Match dari Jadwal Turnamen ({upcoming.length} tersedia)
                  </label>
                  <select
                    value={nm.selectedUid || ''}
                    onChange={(e) => setNm({ selectedUid: e.target.value })}
                    className="f-input w-full px-3 py-2 text-xs"
                  >
                    <option value="">-- Otomatis Jadwal Terdekat --</option>
                    {upcoming.map((u) => (
                      <option key={u.uid} value={u.uid}>
                        {u.stage} (BO{u.bestOf}) — {u.blueName} vs {u.redName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-white/50 mb-1">
                    Jam Tanding (Opsional)
                  </label>
                  <input
                    type="text"
                    value={nm.matchTime || ''}
                    onChange={(e) => setNm({ matchTime: e.target.value })}
                    placeholder="cth: 14:30 WIB"
                    className="f-input w-full px-3 py-2 text-xs"
                  />
                </div>
              </div>
            )}

            {nextMode === 'auto' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[10px] uppercase text-white/50 mb-1">
                    Subjudul Banner
                  </label>
                  <input
                    type="text"
                    value={nm.subtitle || ''}
                    onChange={(e) => setNm({ subtitle: e.target.value })}
                    placeholder="PERTANDINGAN SELANJUTNYA"
                    className="f-input w-full px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-white/50 mb-1">
                    Jam Tanding (Opsional, kosongkan jika pakai Timer)
                  </label>
                  <input
                    type="text"
                    value={nm.matchTime || ''}
                    onChange={(e) => setNm({ matchTime: e.target.value })}
                    placeholder="cth: 14:30 WIB"
                    className="f-input w-full px-3 py-2 text-xs"
                  />
                </div>
              </div>
            )}

            {nextMode === 'manual' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block font-mono text-[10px] uppercase text-sky-300 mb-1">
                    Nama Tim Blue Side
                  </label>
                  <input
                    type="text"
                    value={nm.blueName || ''}
                    onChange={(e) => setNm({ blueName: e.target.value })}
                    placeholder="Nama Tim Blue"
                    className="f-input w-full px-3 py-2 text-xs"
                  />
                  {participants.length > 0 && (
                    <select
                      value=""
                      onChange={(e) => {
                        const t = teamMap.get(e.target.value);
                        if (t) setNm({ blueName: t.name, blueLogo: t.logo || '' });
                      }}
                      className="f-input w-full px-2 py-1 text-[11px] mt-1.5 text-white/65"
                    >
                      <option value="">Isi cepat dari peserta...</option>
                      {participants.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase text-rose-300 mb-1">
                    Nama Tim Red Side
                  </label>
                  <input
                    type="text"
                    value={nm.redName || ''}
                    onChange={(e) => setNm({ redName: e.target.value })}
                    placeholder="Nama Tim Red"
                    className="f-input w-full px-3 py-2 text-xs"
                  />
                  {participants.length > 0 && (
                    <select
                      value=""
                      onChange={(e) => {
                        const t = teamMap.get(e.target.value);
                        if (t) setNm({ redName: t.name, redLogo: t.logo || '' });
                      }}
                      className="f-input w-full px-2 py-1 text-[11px] mt-1.5 text-white/65"
                    >
                      <option value="">Isi cepat dari peserta...</option>
                      {participants.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="space-y-2">
                  <div>
                    <label className="block font-mono text-[10px] uppercase text-white/50 mb-1">
                      Label Babak &amp; BO
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={nm.stageLabel || ''}
                        onChange={(e) => setNm({ stageLabel: e.target.value })}
                        placeholder="cth: UB QF 2"
                        className="f-input flex-1 px-3 py-2 text-xs"
                      />
                      <select
                        value={Number(nm.bestOf) || 3}
                        onChange={(e) => setNm({ bestOf: Number(e.target.value) })}
                        className="f-input w-20 px-2 py-2 text-xs font-mono"
                      >
                        <option value={1}>BO1</option>
                        <option value={3}>BO3</option>
                        <option value={5}>BO5</option>
                        <option value={7}>BO7</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase text-white/50 mb-1">
                      Jam Tanding
                    </label>
                    <input
                      type="text"
                      value={nm.matchTime || ''}
                      onChange={(e) => setNm({ matchTime: e.target.value })}
                      placeholder="cth: 15:00 WIB"
                      className="f-input w-full px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {controlScene === 'schedule' && (
        <div className="admin-bg-surface border border-white/[0.09] rounded-[18px] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="f-eyebrow">MATCH SCHEDULE OVERLAY</div>
              <h3 className="text-sm font-medium text-white mt-0.5">
                Kontrol Poster Jadwal Pertandingan (6 Match Strip per Halaman)
              </h3>
            </div>
            <div className="flex items-center gap-2">
              {[0, 1, 2, 3].map((pg) => (
                <button
                  key={pg}
                  type="button"
                  onClick={() =>
                    emit('broadcast:update', { schedule: { page: pg } })
                  }
                  className={`px-3 py-1 rounded-full text-xs font-mono border ${(broadcast.schedule?.page || 0) === pg
                      ? 'bg-[#25c471] border-[#25c471] text-[#060a08] font-bold'
                      : 'bg-black/40 border-white/10 text-white/65 hover:text-white'
                    }`}
                >
                  Hal {pg + 1}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] text-white/55">Label Hari (Kiri Atas Poster)</label>
              <input
                type="text"
                value={broadcast.schedule?.dayLabel || ''}
                onChange={(e) =>
                  emit('broadcast:update', { schedule: { dayLabel: e.target.value } })
                }
                placeholder="DAY 01 / WEEK 01"
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-white/55">Label Babak (Kotak Putih Kiri Atas)</label>
              <input
                type="text"
                value={broadcast.schedule?.stageLabel || ''}
                onChange={(e) =>
                  emit('broadcast:update', { schedule: { stageLabel: e.target.value } })
                }
                placeholder="GROUP STAGE / GRAND FINALS"
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
          </div>
        </div>
      )}

      {/* Contextual Controls for the 9 Pro Broadcast & Battle Royale Scenes (P1-P7, BR1-BR2) */}
      <ProSceneControlsPanel
        controlScene={controlScene}
        state={state}
        heroes={heroes}
        emit={emit}
        onToast={showToast}
      />

      {controlScene === 'champion' && (
        <div className="admin-bg-surface border border-white/[0.09] rounded-[18px] p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="f-eyebrow">GRAND VICTORY · CHAMPION OVERLAY</div>
            <h3 className="text-sm font-medium text-white mt-0.5">
              Pilih Tim Juara yang Ditampilkan di Layar Pemenang
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'auto', label: 'Otomatis (Skor Tertinggi / Pemenang Final)' },
              { id: 'blue', label: `Blue: ${state.teams.blue.name}` },
              { id: 'red', label: `Red: ${state.teams.red.name}` }
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => emit('broadcast:update', { championSide: opt.id })}
                className={`px-4 py-2 rounded-full text-xs font-bold border transition ${(broadcast.championSide || 'auto') === opt.id
                    ? 'bg-[#d4b675] border-[#d4b675] text-[#070a09]'
                    : 'bg-black/40 border-white/15 text-white/75 hover:text-white'
                  }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {controlScene === 'fullcam' && (
        <div className="admin-bg-surface border border-white/[0.09] rounded-[18px] p-5 space-y-3">
          <div className="f-eyebrow">UI CASTER DESK · NAMA &amp; ROLE CASTER</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] text-white/55">Nama Caster (pisahkan dengan |)</label>
              <input
                type="text"
                value={ingame.casters || ''}
                onChange={(e) =>
                  emit('broadcast:update', {
                    ingame: { casters: e.target.value },
                    breakScore: { casters: e.target.value }
                  })
                }
                placeholder="SAEKY | STEPH"
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-white/55">Role Caster Kiri</label>
              <input
                type="text"
                value={broadcast.caster1Role || ''}
                onChange={(e) => emit('broadcast:update', { caster1Role: e.target.value })}
                placeholder="SHOUTCASTER / NARATOR"
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-white/55">Role Caster Kanan</label>
              <input
                type="text"
                value={broadcast.caster2Role || ''}
                onChange={(e) => emit('broadcast:update', { caster2Role: e.target.value })}
                placeholder="ANALYST / KOMENTATOR"
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
          </div>
        </div>
      )}

      {(controlScene === 'ingame' ||
        controlScene === 'ingame-clean' ||
        controlScene === 'ingame-caster') && (
        <InGameStatsPanel state={state} controlScene={controlScene} emit={emit} />
      )}

      {controlScene === 'break-score' && (
        <div className="admin-bg-surface border border-white/[0.09] rounded-[18px] p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="f-eyebrow">INTERMISSION SERIES SCORE (BO3 / BO5)</div>
              <h3 className="text-sm font-medium text-white mt-0.5">
                Kontrol Overlay Jeda Skor &amp; Caster Desk
              </h3>
              <p className="text-xs text-white/45">
                Pilih posisi overlay untuk jeda antar game (otomatis menampilkan skor seri {state.teams.blue.score ?? 0} - {state.teams.red.score ?? 0}).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-black/40 border border-white/15 text-xs text-white/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={broadcast.breakScore?.showTeamNames !== false}
                  onChange={(e) =>
                    emit('broadcast:update', {
                      breakScore: { showTeamNames: e.target.checked }
                    })
                  }
                  className="w-3.5 h-3.5 accent-[#25c471]"
                />
                Tampilkan Nama Tim
              </label>

              <button
                type="button"
                onClick={() => setDockTab('cameras')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#d4b675]/15 hover:bg-[#d4b675]/25 border border-[#d4b675]/45 text-xs font-semibold text-[#d4b675]"
              >
                <Camera className="w-3.5 h-3.5" />
                Atur 8 Kamera →
              </button>
            </div>
          </div>

          {/* Compact Camera Source Selector */}
          <div className="bg-black/35 border border-white/[0.08] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-white/80">
              <Camera className="w-3.5 h-3.5 text-[#d4b675]" />
              <span className="font-semibold">Kamera Latar Skor</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={broadcast.breakScore?.bgCamSlot || 'none'}
                onChange={(e) =>
                  emit('broadcast:update', { breakScore: { bgCamSlot: e.target.value } })
                }
                className="admin-bg-canvas border border-white/15 text-white text-xs font-semibold px-3 py-1.5 focus:outline-none focus:border-[#25c471]"
                aria-label="Pilih kamera latar Jeda Skor"
              >
                <option value="none" className="admin-bg-surface">Transparan OBS (Default)</option>
                <option value="breakCam" className="admin-bg-surface">{camStatus?.breakCam ? '● ' : '○ '}Cam Jeda / Stage</option>
                <option value="casterFull" className="admin-bg-surface">{camStatus?.casterFull ? '● ' : '○ '}Caster Full</option>
                <option value="dual-casters" className="admin-bg-surface">{camStatus?.caster1 || camStatus?.caster2 ? '● ' : '○ '}Dual Caster 1+2</option>
                <option value="caster1" className="admin-bg-surface">{camStatus?.caster1 ? '● ' : '○ '}Caster 1</option>
                <option value="caster2" className="admin-bg-surface">{camStatus?.caster2 ? '● ' : '○ '}Caster 2</option>
                <option value="audience" className="admin-bg-surface">{camStatus?.audience ? '● ' : '○ '}Kamera Penonton</option>
                <option value="blue" className="admin-bg-surface">{camStatus?.blue ? '● ' : '○ '}Cam Blue ({state.teams.blue.name})</option>
                <option value="red" className="admin-bg-surface">{camStatus?.red ? '● ' : '○ '}Cam Red ({state.teams.red.name})</option>
                <option value="dual-teams" className="admin-bg-surface">{camStatus?.blue || camStatus?.red ? '● ' : '○ '}Dual Tim (Blue + Red)</option>
              </select>

              {broadcast.breakScore?.bgCamSlot &&
                broadcast.breakScore.bgCamSlot !== 'none' &&
                broadcast.breakScore.bgCamSlot !== 'dual-teams' &&
                broadcast.breakScore.bgCamSlot !== 'dual-casters' && (
                  <a
                    href={`/cam/${broadcast.breakScore.bgCamSlot}${cameraSessionQuery(broadcast.breakScore.bgCamSlot)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white shrink-0"
                  >
                    Buka Kamera
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
            </div>
          </div>

          {/* 3 Layout Position Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {BREAK_SCORE_LAYOUTS.map((opt) => {
              const active = (broadcast.breakScore?.layout || 'bottom-center') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    emit('broadcast:update', {
                      breakScore: { layout: opt.id }
                    })
                  }
                  className={`text-left p-4 rounded-[14px] border transition-all ${active
                      ? 'bg-[#12a859]/15 border-[#25c471]/60 text-white'
                      : 'bg-black/35 border-white/[0.08] hover:border-white/20 text-white/75'
                    }`}
                >
                  <div className="text-xs font-semibold text-white">{opt.label}</div>
                  <div className="text-[11px] text-white/50 mt-0.5">{opt.desc}</div>
                </button>
              );
            })}
          </div>

          {/* Stage Label, Match Number, and Caster Names */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] text-white/55">Label Babak (Tengah Pita Emas)</label>
              <input
                type="text"
                value={broadcast.breakScore?.stageLabel || ''}
                onChange={(e) =>
                  emit('broadcast:update', {
                    breakScore: { stageLabel: e.target.value }
                  })
                }
                placeholder="GROUP STAGE / KNOCKOUT / GRAND FINAL"
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-white/55">Label Match Kiri (Opsional)</label>
              <input
                type="text"
                value={broadcast.breakScore?.matchNumberLabel || ''}
                onChange={(e) =>
                  emit('broadcast:update', {
                    breakScore: { matchNumberLabel: e.target.value }
                  })
                }
                placeholder="Otomatis dari Match Label (misal: MATCH 13)"
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-white/55">Nama Caster (pisahkan dengan |)</label>
              <input
                type="text"
                value={broadcast.breakScore?.casters || ''}
                onChange={(e) =>
                  emit('broadcast:update', {
                    breakScore: { casters: e.target.value }
                  })
                }
                placeholder="OM WAWA | PAK PULUNG | LIM KOCUL"
                className="f-input w-full px-3 py-2 text-xs"
              />
            </div>
          </div>
        </div>
      )}

      {controlScene === 'draw' && tournament && (
        <StageRouletteDrawPanel
          tournament={tournament}
          state={state}
          emit={emit}
          onSavePatch={(patch) => emit('tournaments:update', { id: tournament.id, ...patch })}
        />
      )}

      {(controlScene === 'standings' ||
        controlScene === 'bracket' ||
        controlScene === 'hidden') && (
        <div className="admin-bg-surface border border-white/[0.09] p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              {controlScene === 'standings'
                ? 'Klasemen Grup (Sinkron Otomatis)'
                : controlScene === 'bracket'
                  ? 'Playoff Bracket (Sinkron Otomatis)'
                  : 'Layar Bersih (Overlay Disembunyikan)'}
            </h3>
            <p className="text-[11px] text-white/45 mt-0.5">
              {controlScene === 'hidden'
                ? 'Seluruh grafik overlay ditutup sehingga OBS menampilkan layar gameplay/kamera murni.'
                : 'Data diambil otomatis dari tab Turnamen & Jadwal secara real-time.'}
            </p>
          </div>
          {controlScene !== 'hidden' && tournament?.slug && (
            <a
              href={`/t/${tournament.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-white"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Lihat Halaman Publik
            </a>
          )}
        </div>
      )}
            </div>
          )}
          </div>
        </div>

        {/* DOCK 3 (2 COLS): EXACT OBS STUDIO RIGHT-HAND CONTROLS DOCK */}
        <div className="admin-pane xl:col-span-2 admin-bg-surface border border-white/[0.08] rounded-xl flex flex-col xl:min-h-0">
          <div className="admin-pane-header shrink-0 px-3 py-2 border-b border-white/[0.07] rounded-t-xl flex items-center justify-between">
            <span className="text-[11px] font-semibold text-white/85">Controls</span>
          </div>

          <div className="studio-controls p-2 flex flex-col gap-1.5 xl:min-h-0 xl:overflow-y-auto xl:flex-1">
            {isStudioFullscreen && onToggleAdminTheme && (
              <ThemeButton theme={adminTheme} onToggle={onToggleAdminTheme} />
            )}
            <div className="w-full [&>*]:w-full [&_button]:w-full [&_button]:justify-center">
              <ObsControlWidget onToast={showToast} />
            </div>

            <div className="w-full [&>*]:w-full [&_button]:w-full [&_button]:justify-center">
              <GameplayShareControl onToast={showToast} />
            </div>

            {activeRef && activeRef.source !== 'quick' && (
              <button
                type="button"
                onClick={handleCommitMatchResult}
                className="admin-primary-button w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-md transition"
                title="Otomatis simpan skor ini ke Klasemen Grup / Playoff Bracket"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Simpan Skor</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowMultiview(true)}
              className="admin-secondary-button w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-md transition"
              title="Buka tampilan OBS Multiview (Preview + Program + 8 Slot Kamera & Scene yang bisa dipilih)"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>OBS Multiview</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const next = monitorAudioSource === 'off' ? 'pgm' : 'off';
                setMonitorAudioSource(next);
                showToast(
                  next === 'pgm'
                    ? 'Tes Suara Program LIVE AKTIF di headset PC Admin!'
                    : 'Tes Suara Headset dimatikan.'
                );
              }}
              className={`w-full inline-flex items-center justify-center gap-1.5 border text-xs font-medium px-3 py-2 rounded-md transition ${
                monitorAudioSource !== 'off'
                  ? 'bg-[#d4b675] border-[#d4b675] text-[#0b0d0e] font-bold'
                  : 'admin-bg-raised hover:bg-[#232e42] border-sky-400/20 text-white'
              }`}
              title="Dengarkan suara asli (Backsound + Mic Kamera) langsung di headset PC Admin"
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>
                {monitorAudioSource === 'pvw'
                  ? 'Tes Suara: PVW'
                  : monitorAudioSource === 'pgm'
                    ? 'Tes Suara: LIVE'
                    : 'Tes Suara (Headset)'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleNextGame}
              className="admin-secondary-button w-full inline-flex items-center justify-center gap-1.5 text-xs font-medium px-3 py-2 rounded-md transition"
              title="Tukar Side & Reset Draft untuk lanjut Game berikutnya"
            >
              <RotateCcw className="w-3.5 h-3.5 text-sky-300" />
              <span>Game Baru</span>
            </button>

            <button
              type="button"
              onClick={() => triggerPanicScene('brb', 'Break / BRB')}
              className="w-full inline-flex items-center justify-center gap-1.5 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-200 text-xs font-semibold px-3 py-2 rounded-md transition"
              title="Darurat: potong ke Break / BRB (Alt + B)"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-rose-300" />
              <span>Panic BRB</span>
            </button>

            {onToggleFullscreen && (
              <button
                type="button"
                data-no-autofs="true"
                onClick={handleManualToggleFullscreen}
                className={`w-full inline-flex items-center justify-center gap-1.5 border text-xs font-medium px-3 py-2 rounded-md transition ${
                  isStudioFullscreen
                    ? 'bg-[#25c471]/20 border-[#25c471]/45 text-[#4be392]'
                    : 'admin-bg-raised hover:bg-[#232e42] border-sky-400/20 text-white'
                }`}
                title="Toggle Fullscreen Studio (Alt + F)"
              >
                {isStudioFullscreen ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5" />
                    <span>Keluar Fullscreen</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Fullscreen</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                const next = !cbSafe;
                setCbSafe(next);
                showToast(
                  next
                    ? 'Mode Warna Ramah Buta Warna (Biru / Kuning / Oranye) AKTIF'
                    : 'Mode Warna Klasik (Hijau / Merah) AKTIF'
                );
              }}
              className={`w-full inline-flex items-center justify-center gap-1.5 border text-[11px] font-medium px-2.5 py-1.5 rounded-md transition ${
                cbSafe
                  ? 'bg-sky-500/15 border-sky-400/45 text-sky-200 hover:bg-sky-500/25'
                  : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.09] text-white/75'
              }`}
              title="Ganti skema warna UI Stream Deck (Ramah Buta Warna vs Klasik)"
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>{cbSafe ? 'Warna: Ramah Buta Warna' : 'Warna: Klasik'}</span>
            </button>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setShowHotkeys((v) => !v)}
                className={`py-1.5 px-2 rounded-md border text-[11px] font-medium transition ${
                  showHotkeys
                    ? 'bg-[#25c471]/15 border-[#25c471]/40 text-[#4be392]'
                    : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.08] text-white/75'
                }`}
              >
                Hotkeys
              </button>
              <button
                type="button"
                data-no-autofs="true"
                onClick={() => {
                  const next = !autoFullscreen;
                  setAutoFullscreen(next);
                  showToast(next ? 'Auto-Fullscreen: ON' : 'Auto-Fullscreen: OFF');
                }}
                className={`py-1.5 px-2 rounded-md border text-[11px] font-medium transition ${
                  autoFullscreen
                    ? 'bg-[#25c471]/15 border-[#25c471]/40 text-[#4be392]'
                    : 'bg-white/[0.04] border-white/[0.08] text-white/55'
                }`}
                title="Otomatis masuk fullscreen saat membuka Live Studio"
              >
                Auto-FS {autoFullscreen ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="mt-auto pt-2 border-t border-white/[0.07] space-y-1">
              {isStudioFullscreen && onBackToManage && (
                <button
                  type="button"
                  data-no-autofs="true"
                  onClick={onBackToManage}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-md bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-[11px] font-medium text-[#d4b675] transition"
                >
                  <ArrowLeft className="w-3 h-3" />
                  <span>Kembali Turnamen</span>
                </button>
              )}
              <div className="grid grid-cols-2 gap-1">
                <a
                  href={`/draft-only${window.location.search.replace(/^\?view=stream&?/, '?')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-md bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.07] text-[10.5px] text-white/70 hover:text-white transition"
                >
                  <Swords className="w-3 h-3 text-sky-400" />
                  <span>Op. 2</span>
                </a>
                <a
                  href={`/overlay-vertical${window.location.search.replace(/^\?view=stream&?/, '?')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-md bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.07] text-[10.5px] text-white/70 hover:text-white transition"
                >
                  <Smartphone className="w-3 h-3 text-[#d4b675]" />
                  <span>9:16</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================= OBS MULTIVIEW FULLSCREEN OVERLAY ================= */}
      {showMultiview && (
        <MultiviewStudio
          state={state}
          heroMap={heroMap}
          clockOffset={clockOffset}
          camStatus={camStatus}
          emit={emit}
          previewPadId={pvw1PadId}
          onSelectPreviewPad={(padId) => {
            setQueuedPadId(padId);
            setMonitorMode('pvw1');
          }}
          onExecuteTake={(padId, withStinger, opt) => {
            const matchedPad = DECK_PADS.find((p) => p.id === padId);
            if (matchedPad) {
              executeTake(matchedPad, withStinger);
            } else if (opt?.scene) {
              if (opt.patch) emit('broadcast:update', opt.patch);
              emit('broadcast:setScene', { scene: opt.scene, withStinger });
            }
          }}
          onClose={() => setShowMultiview(false)}
        />
      )}

      {/* ================= MODAL: PILIHAN CEPAT PASCA-MATCH (SETELAH SIMPAN SKOR) ================= */}
      {showPostMatchModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md admin-bg-surface border border-white/[0.1] rounded-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-3">
              <div>
                <div className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#4be392]">
                  <Check className="w-3.5 h-3.5" />
                  Skor Tersimpan ke Turnamen
                </div>
                <h3 className="text-base font-semibold text-white mt-1">
                  Lanjut ke mana sekarang?
                </h3>
                <p className="text-xs text-white/50 mt-0.5">
                  {state.teams.blue.name} {state.teams.blue.score ?? 0} – {state.teams.red.score ?? 0}{' '}
                  {state.teams.red.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPostMatchModal(false)}
                className="p-1.5 rounded-lg text-white/45 hover:text-white hover:bg-white/[0.06] transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setShowPostMatchModal(false);
                  setShowMatchModal(true);
                }}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-[#25c471] hover:bg-[#34d982] text-[#060807] text-xs font-bold transition"
              >
                <span className="inline-flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Lanjut Match Berikutnya ({scheduleMatches.length} tersisa)
                </span>
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowPostMatchModal(false);
                  const targetScene = activeRef?.source === 'playoff' ? 'bracket' : 'standings';
                  emit('broadcast:setScene', { scene: targetScene, withStinger: true });
                  showToast(
                    targetScene === 'bracket'
                      ? 'Playoff Bracket ditayangkan ke OBS!'
                      : 'Klasemen Grup ditayangkan ke OBS!'
                  );
                }}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-white text-xs font-semibold transition"
              >
                <span className="inline-flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#d4b675]" />
                  Tayangkan {activeRef?.source === 'playoff' ? 'Playoff Bracket' : 'Klasemen Grup'}
                </span>
                <ChevronRight className="w-4 h-4 text-white/45" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowPostMatchModal(false);
                  emit('broadcast:setScene', { scene: 'closing', withStinger: true });
                  showToast('Layar Closing ditayangkan ke OBS — siaran selesai!');
                }}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08] text-white/80 text-xs font-medium transition"
              >
                <span className="inline-flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-sky-400" />
                  Tutup Siaran (Tayangkan Closing)
                </span>
                <ChevronRight className="w-4 h-4 text-white/35" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: PILIH MATCH DARI JADWAL / QUICK MATCH ================= */}
      {showMatchModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-xl admin-bg-surface border border-white/[0.1] rounded-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setModalTab('schedule')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${modalTab === 'schedule'
                      ? 'bg-white text-[#0b0d0e]'
                      : 'text-white/50 hover:text-white hover:bg-white/[0.04]'
                    }`}
                >
                  Jadwal Turnamen ({scheduleMatches.length > 0 ? scheduleMatches.length : allTournamentMatches.length})
                </button>
                <button
                  type="button"
                  onClick={() => setModalTab('quick')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${modalTab === 'quick'
                      ? 'bg-white text-[#0b0d0e]'
                      : 'text-white/50 hover:text-white hover:bg-white/[0.04]'
                    }`}
                >
                  Quick Match Bebas
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowMatchModal(false)}
                className="p-1.5 rounded-lg text-white/45 hover:text-white hover:bg-white/[0.06] transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalTab === 'schedule' ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="text-white/55 truncate">
                    Turnamen:{' '}
                    <strong className="text-[#d4b675]">
                      {tournament?.name || 'Belum ada turnamen aktif'}
                    </strong>
                  </span>
                  {allTournamentMatches.length > 0 && (
                    <div className="inline-flex admin-bg-canvas border border-white/[0.08] rounded-lg p-0.5 font-mono text-[10px]">
                      <button
                        type="button"
                        onClick={() => setShowCompletedMatches(false)}
                        className={`px-2 py-0.5 rounded transition ${
                          !showCompletedMatches && scheduleMatches.length > 0
                            ? 'bg-white text-[#0b0d0e] font-bold'
                            : 'text-white/55 hover:text-white'
                        }`}
                      >
                        Belum Selesai ({scheduleMatches.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCompletedMatches(true)}
                        className={`px-2 py-0.5 rounded transition ${
                          showCompletedMatches || scheduleMatches.length === 0
                            ? 'bg-white text-[#0b0d0e] font-bold'
                            : 'text-white/55 hover:text-white'
                        }`}
                      >
                        Semua ({allTournamentMatches.length})
                      </button>
                    </div>
                  )}
                </div>

                {scheduleMatches.length === 0 && allTournamentMatches.length > 0 && (
                  <div className="px-3 py-2 rounded-lg bg-[#d4b675]/10 border border-[#d4b675]/30 text-[11px] text-[#e5cf94]">
                    Semua match pada babak saat ini sudah selesai. Menampilkan seluruh match agar tetap bisa diputar ulang, atau undi babak berikutnya (Runner-Up Qual / Playoff) di tab <b>Turnamen</b>.
                  </div>
                )}

                <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                  {displayedModalMatches.length === 0 ? (
                    <p className="text-xs text-white/45 text-center py-8 leading-relaxed">
                      Belum ada jadwal match di turnamen <b>{tournament?.name || 'aktif'}</b>.
                      <br />
                      Silakan undi grup/bracket di <b>Turnamen → Tahap 2 Undian</b>, atau gunakan tab <b>Quick Match Bebas</b>.
                    </p>
                  ) : (
                    displayedModalMatches.map((item) => {
                      const b = teamMap.get(item.blueId);
                      const r = teamMap.get(item.redId);
                      return (
                        <div
                          key={item.id}
                          className="admin-bg-canvas border border-white/[0.09] rounded-xl p-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-white/60 uppercase">
                              <span>
                                {item.stage} • BO{item.bestOf}
                              </span>
                              {item.completed && (
                                <span className="px-1.5 py-0.5 rounded bg-[#25c471]/15 border border-[#25c471]/35 text-[#4be392] text-[9px]">
                                  SELESAI ({item.blueScore}–{item.redScore})
                                </span>
                              )}
                            </div>
                            <div className="text-xs font-semibold text-white truncate mt-0.5">
                              {b?.name} vs {r?.name}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => loadTournamentMatch(item)}
                            className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-[#e5cf94] text-[#09090b] text-xs font-bold shrink-0 transition"
                          >
                            {item.completed ? 'Muat Ulang' : 'Mulai'}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-white/45 mb-1">
                      Tim Kiri (Blue Side)
                    </label>
                    <input
                      type="text"
                      value={quickBlue}
                      onChange={(e) => setQuickBlue(e.target.value)}
                      placeholder="Contoh: ONIC ESPORTS"
                      className="w-full admin-bg-canvas border border-white/[0.09] rounded-[12px] px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-white/45 mb-1">
                      Tim Kanan (Red Side)
                    </label>
                    <input
                      type="text"
                      value={quickRed}
                      onChange={(e) => setQuickRed(e.target.value)}
                      placeholder="Contoh: RRQ HOSHI"
                      className="w-full admin-bg-canvas border border-white/[0.09] rounded-[12px] px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block text-[11px] text-white/45 mb-1">
                      Judul Babak
                    </label>
                    <input
                      type="text"
                      value={quickLabel}
                      onChange={(e) => setQuickLabel(e.target.value)}
                      className="w-full admin-bg-canvas border border-white/[0.09] rounded-[12px] px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-white/45 mb-1">
                      Best Of
                    </label>
                    <select
                      value={quickBo}
                      onChange={(e) => setQuickBo(Number(e.target.value))}
                      className="w-full admin-bg-canvas border border-white/[0.09] rounded-[12px] px-3 py-2 text-xs text-[#f3f3f1] font-bold"
                    >
                      {[1, 3, 5, 7].map((n) => (
                        <option key={n} value={n} className="admin-bg-surface text-white">
                          BO{n}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={startQuickMatch}
                  className="w-full py-2.5 rounded-[12px] bg-white hover:bg-[#e5cf94] text-[#09090b] text-xs font-extrabold transition"
                >
                  Mulai Quick Match di Live Studio
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

