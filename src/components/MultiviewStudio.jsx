import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  ExternalLink,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Radio,
  Settings2,
  SlidersHorizontal,
  X
} from 'lucide-react';
import OverlayCanvas from './OverlayCanvas.jsx';
import LiveCameraFeed from './LiveCameraFeed.jsx';
import { CAMERA_SLOTS, getCameraSlotConfig } from '../constants/cameras.js';
import { getVisibleCameraSlots } from './PersistentCameraAudio.jsx';

const MULTIVIEW_STORAGE_KEY = 'kg2_multiview_slots_v1';

// All selectable options for each of the 8 Multiview tiles
export const MULTIVIEW_OPTIONS = [
  // Live Cameras
  { id: 'cam:blue', kind: 'cam', slot: 'blue', label: 'Cam: Tim Blue', defaultScene: 'ingame', group: 'Kamera Live' },
  { id: 'cam:red', kind: 'cam', slot: 'red', label: 'Cam: Tim Red', defaultScene: 'ingame', group: 'Kamera Live' },
  { id: 'cam:caster1', kind: 'cam', slot: 'caster1', label: 'Cam: Caster 1', defaultScene: 'fullcam-dual', group: 'Kamera Live' },
  { id: 'cam:caster2', kind: 'cam', slot: 'caster2', label: 'Cam: Caster 2', defaultScene: 'fullcam-dual', group: 'Kamera Live' },
  { id: 'cam:casterFull', kind: 'cam', slot: 'casterFull', label: 'Cam: Caster Full', defaultScene: 'fullcam-single', group: 'Kamera Live' },
  { id: 'cam:audience', kind: 'cam', slot: 'audience', label: 'Cam: Penonton', defaultScene: 'audience', group: 'Kamera Live' },
  { id: 'cam:gameplay', kind: 'cam', slot: 'gameplay', label: 'Feed: Gameplay MLBB', defaultScene: 'ingame-caster', group: 'Kamera Live' },

  // Camera-Driven Scenes
  { id: 'scene:draft', kind: 'scene', scene: 'draft', label: 'K6 · Draft Pick', group: 'Scene Kamera' },
  { id: 'scene:ingame', kind: 'scene', scene: 'ingame', label: 'K11 · Header + Tim', group: 'Scene Kamera' },
  { id: 'scene:ingame-caster', kind: 'scene', scene: 'ingame-caster', patch: { ingame: { casterCamSlot: 'caster1' } }, label: 'K11B · Header + Caster 1', group: 'Scene Kamera' },
  { id: 'scene:ingame-caster2', kind: 'scene', scene: 'ingame-caster', patch: { ingame: { casterCamSlot: 'caster2' } }, label: 'K11C · Header + Caster 2', group: 'Scene Kamera' },
  { id: 'scene:ingame-dual-caster', kind: 'scene', scene: 'ingame-caster', patch: { ingame: { casterCamSlot: 'dual' } }, label: 'K11D · Header + 2 Caster', group: 'Scene Kamera' },
  { id: 'scene:fullcam-dual', kind: 'scene', scene: 'fullcam', patch: { fullCamLayout: 'dual' }, label: 'K12 · UI Caster (2)', group: 'Scene Kamera' },
  { id: 'scene:fullcam-single', kind: 'scene', scene: 'fullcam', patch: { fullCamLayout: 'single' }, label: 'K13 · Caster Full', group: 'Scene Kamera' },
  { id: 'scene:audience', kind: 'scene', scene: 'audience', label: 'K14 · Penonton', group: 'Scene Kamera' },
  { id: 'scene:break-caster', kind: 'scene', scene: 'break-score', patch: { breakScore: { layout: 'bottom-center-caster' } }, label: 'K21 · Skor + Caster', group: 'Scene Kamera' },

  // Other Key Broadcast Scenes
  { id: 'scene:vs', kind: 'scene', scene: 'vs', label: 'K5 · Match VS', group: 'Scene Lainnya' },
  { id: 'scene:brand-splash', kind: 'scene', scene: 'brand-splash', label: 'K0 · KG2 Showcase', group: 'Scene Lainnya' },
  { id: 'scene:schedule', kind: 'scene', scene: 'schedule', label: 'K4 · Match Schedule', group: 'Scene Lainnya' },
  { id: 'scene:victory', kind: 'scene', scene: 'victory', label: 'K15 · Match Winner', group: 'Scene Lainnya' },
  { id: 'scene:brb', kind: 'scene', scene: 'brb', label: 'K18 · Break / BRB', group: 'Scene Lainnya' },
  { id: 'scene:standings', kind: 'scene', scene: 'standings', label: 'K22 · Klasemen', group: 'Scene Lainnya' },
  { id: 'scene:bracket', kind: 'scene', scene: 'bracket', label: 'K23 · Bracket', group: 'Scene Lainnya' },
  { id: 'scene:closing', kind: 'scene', scene: 'closing', label: 'K26 · Closing', group: 'Scene Lainnya' },

  { id: 'empty', kind: 'empty', label: '— Kosong —', group: 'Kosong' }
];

const OPTION_MAP = Object.fromEntries(MULTIVIEW_OPTIONS.map((o) => [o.id, o]));

const PRESETS = {
  cameras: [
    'cam:blue',
    'cam:red',
    'cam:caster1',
    'cam:caster2',
    'cam:casterFull',
    'cam:audience',
    'cam:gameplay',
    'scene:ingame-caster'
  ],
  cameraScenes: [
    'scene:draft',
    'scene:ingame',
    'scene:ingame-caster',
    'scene:fullcam-dual',
    'scene:fullcam-single',
    'scene:audience',
    'scene:break-caster',
    'scene:vs'
  ]
};

export default function MultiviewStudio({
  state,
  heroMap,
  clockOffset,
  camStatus,
  emit,
  previewPadId,
  onSelectPreviewPad,
  onExecuteTake,
  onClose,
  isStandalone = false
}) {
  const [slots, setSlots] = useState(() => {
    try {
      const raw = window.localStorage.getItem(MULTIVIEW_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === 8) return parsed;
      }
    } catch {
      // ignore
    }
    return PRESETS.cameras;
  });

  const [editMode, setEditMode] = useState(false);
  const [localPreviewId, setLocalPreviewId] = useState(previewPadId || 'scene:ingame-caster');
  const [isFs, setIsFs] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(MULTIVIEW_STORAGE_KEY, JSON.stringify(slots));
    } catch {
      // ignore
    }
  }, [slots]);

  useEffect(() => {
    const onFs = () => setIsFs(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
    return () => {
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('webkitfullscreenchange', onFs);
    };
  }, []);

  useEffect(() => {
    if (!onClose) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !document.fullscreenElement) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const broadcast = state?.broadcast || {};
  const activeScene = broadcast.activeScene || 'draft';
  const visibleCamsOnPgm = useMemo(() => getVisibleCameraSlots(state), [state]);
  const onlineCamCount = CAMERA_SLOTS.filter((s) => Boolean(camStatus?.[s.id])).length;

  const activePreviewOpt = useMemo(() => {
    if (previewPadId && OPTION_MAP[`scene:${previewPadId}`]) {
      return OPTION_MAP[`scene:${previewPadId}`];
    }
    return OPTION_MAP[localPreviewId] || OPTION_MAP['scene:ingame-caster'];
  }, [previewPadId, localPreviewId]);

  const buildPatchedState = (opt) => {
    if (!opt?.patch) return state;
    return {
      ...state,
      broadcast: {
        ...broadcast,
        ...opt.patch,
        ingame: opt.patch.ingame
          ? { ...(broadcast.ingame || {}), ...opt.patch.ingame }
          : broadcast.ingame,
        breakScore: opt.patch.breakScore
          ? { ...(broadcast.breakScore || {}), ...opt.patch.breakScore }
          : broadcast.breakScore
      }
    };
  };

  const triggerTake = (opt, withStinger = true) => {
    if (!opt) return;
    const targetOpt =
      opt.kind === 'cam'
        ? OPTION_MAP[`scene:${opt.defaultScene}`] || OPTION_MAP['scene:ingame-caster']
        : opt;
    if (!targetOpt || targetOpt.kind !== 'scene') return;

    if (onExecuteTake && targetOpt.id.startsWith('scene:')) {
      onExecuteTake(targetOpt.id.replace('scene:', ''), withStinger, targetOpt);
      return;
    }
    if (targetOpt.patch) {
      emit('broadcast:update', targetOpt.patch);
    }
    emit('broadcast:setScene', { scene: targetOpt.scene, withStinger });
  };

  const selectTileToPreview = (opt) => {
    if (!opt || opt.kind === 'empty') return;
    const targetOpt =
      opt.kind === 'cam'
        ? OPTION_MAP[`scene:${opt.defaultScene}`] || OPTION_MAP['scene:ingame-caster']
        : opt;
    if (!targetOpt || targetOpt.kind !== 'scene') return;
    setLocalPreviewId(targetOpt.id);
    onSelectPreviewPad?.(targetOpt.id.replace('scene:', ''));
  };

  const toggleFullscreen = () => {
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (fsEl) {
      (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
    } else {
      const el = document.documentElement;
      (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el, { navigationUI: 'hide' })?.catch?.(() => {});
    }
  };

  const isSceneLive = (opt) => {
    if (!opt || opt.kind !== 'scene') return false;
    if (opt.scene !== activeScene) return false;
    if (opt.id === 'scene:ingame-caster') {
      const slot = broadcast.ingame?.casterCamSlot || 'caster1';
      return slot !== 'caster2' && slot !== 'dual';
    }
    if (opt.id === 'scene:ingame-caster2') return broadcast.ingame?.casterCamSlot === 'caster2';
    if (opt.id === 'scene:ingame-dual-caster') return broadcast.ingame?.casterCamSlot === 'dual';
    if (opt.id === 'scene:fullcam-dual') return (broadcast.fullCamLayout || 'dual') === 'dual';
    if (opt.id === 'scene:fullcam-single') return broadcast.fullCamLayout === 'single';
    if (opt.id === 'scene:break-caster') return broadcast.breakScore?.layout === 'bottom-center-caster';
    return true;
  };

  const updateSlot = (idx, nextId) => {
    setSlots((prev) => prev.map((v, i) => (i === idx ? nextId : v)));
  };

  return (
    <div
      className={`${
        isStandalone ? 'h-screen w-screen' : 'fixed inset-0 z-[70]'
      } admin-multiview admin-bg-canvas text-white flex flex-col overflow-hidden select-none`}
    >
      {/* Compact OBS Multiview Toolbar */}
      <div className="shrink-0 h-10 px-3 admin-bg-surface border-b border-white/[0.08] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
            <LayoutGrid className="w-3.5 h-3.5 text-[#4be392]" />
            <span>OBS Multiview</span>
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/[0.04] border border-white/[0.08] font-mono text-[10px] text-white/70">
            <Camera className="w-3 h-3 text-[#4be392]" />
            {onlineCamCount}/{CAMERA_SLOTS.length} Cam Online
          </span>

          {/* Quick Presets */}
          <div className="hidden md:inline-flex items-center gap-1 admin-bg-canvas border border-white/[0.08] rounded-md p-0.5 text-[10.5px]">
            <button
              type="button"
              onClick={() => setSlots(PRESETS.cameras)}
              className="px-2 py-0.5 rounded text-white/75 hover:text-white hover:bg-white/[0.08] transition"
            >
              Semua Kamera
            </button>
            <button
              type="button"
              onClick={() => setSlots(PRESETS.cameraScenes)}
              className="px-2 py-0.5 rounded text-white/75 hover:text-white hover:bg-white/[0.08] transition"
            >
              Scene Kamera
            </button>
          </div>
        </div>

        {/* Center Transition Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => triggerTake(activePreviewOpt, true)}
            className="px-3 py-1 rounded-md bg-[#25c471] hover:bg-[#34d982] text-[#060807] font-mono text-[11px] font-bold uppercase transition"
          >
            Transition →
          </button>
          <button
            type="button"
            onClick={() => triggerTake(activePreviewOpt, false)}
            className="px-2.5 py-1 rounded-md bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] font-mono text-[10.5px] font-semibold uppercase text-white transition"
          >
            Cut
          </button>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setEditMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium transition ${
              editMode
                ? 'bg-[#d4b675] border-[#d4b675] text-[#0b0d0e] font-bold'
                : 'bg-white/[0.05] hover:bg-white/[0.1] border-white/[0.1] text-white/80'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3" />
            <span>{editMode ? 'Selesai Atur' : 'Pilih Slot'}</span>
          </button>

          {!isStandalone && (
            <a
              href="/multiview"
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-[11px] text-white/75 hover:text-white transition"
              title="Buka Multiview di tab/monitor ke-2"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Monitor 2</span>
            </a>
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-1.5 rounded-md bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-white/80"
            title="Fullscreen Multiview"
          >
            {isFs ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-500/20 hover:bg-rose-500/35 border border-rose-500/45 text-rose-200 text-[11px] font-semibold transition"
            >
              <X className="w-3.5 h-3.5" />
              <span>Tutup</span>
            </button>
          )}
        </div>
      </div>

      {/* TOP HALF (50%): BIG PREVIEW (LEFT) + BIG PROGRAM LIVE (RIGHT) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 gap-1.5 p-1.5 pb-0.5">
        {/* PREVIEW MONITOR */}
        <div className="relative bg-black border-2 border-[#25c471]/60 overflow-hidden flex items-center justify-center">
          <div className="obs-preview-frame w-full h-full max-w-full max-h-full aspect-video mx-auto overflow-hidden">
            <OverlayCanvas
              state={buildPatchedState(activePreviewOpt)}
              overrideScene={activePreviewOpt?.scene || null}
              heroMap={heroMap}
              clockOffset={clockOffset}
              previewBackdrop={true}
            />
          </div>
          <div className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 px-3 py-0.5 bg-black/75 border border-white/15 rounded font-mono text-[11px] font-bold text-[#d4b675]">
            Preview · {activePreviewOpt?.label || 'Scene'}
          </div>
        </div>

        {/* PROGRAM MONITOR */}
        <div className="relative bg-black border-2 border-rose-500/85 overflow-hidden flex items-center justify-center">
          <div className="obs-preview-frame w-full h-full max-w-full max-h-full aspect-video mx-auto overflow-hidden">
            <OverlayCanvas
              state={state}
              overrideScene={null}
              heroMap={heroMap}
              clockOffset={clockOffset}
              previewBackdrop={true}
            />
          </div>
          <div className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 px-3 py-0.5 bg-black/80 border border-rose-500/50 rounded font-mono text-[11px] font-bold text-white">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            Program (LIVE) · {activeScene.toUpperCase()}
          </div>
        </div>
      </div>

      {/* BOTTOM HALF (50%): 4x2 = 8 CUSTOMIZABLE MULTIVIEW TILES */}
      <div className="flex-1 min-h-0 grid grid-cols-2 md:grid-cols-4 grid-rows-2 gap-1.5 p-1.5">
        {slots.map((slotVal, idx) => {
          const opt = OPTION_MAP[slotVal] || OPTION_MAP.empty;
          const isCam = opt.kind === 'cam';
          const isScene = opt.kind === 'scene';
          const camOnline = isCam ? Boolean(camStatus?.[opt.slot]) : false;
          const camOnAir = isCam && visibleCamsOnPgm.includes(opt.slot);
          const sceneLive = isScene && isSceneLive(opt);
          const scenePvw = isScene && activePreviewOpt?.id === opt.id;

          const borderClass =
            sceneLive || camOnAir
              ? 'border-rose-500 shadow-[inset_0_0_0_1px_rgba(244,63,94,0.6)]'
              : scenePvw
                ? 'border-[#25c471]'
                : isCam && camOnline
                  ? 'border-[#25c471]/60'
                  : isCam && !camOnline
                    ? 'border-rose-500/35'
                    : 'border-white/[0.12]';

          const slotCfg = isCam && opt.slot !== 'gameplay' ? getCameraSlotConfig(broadcast, opt.slot) : null;

          return (
            <div
              key={idx}
              onClick={() => {
                if (!editMode) selectTileToPreview(opt);
              }}
              onDoubleClick={() => {
                if (!editMode) triggerTake(opt, true);
              }}
              className={`relative admin-bg-canvas border-2 ${borderClass} overflow-hidden flex items-center justify-center cursor-pointer group transition-colors`}
              title={
                editMode
                  ? 'Pilih sumber untuk slot ini'
                  : 'Klik = masuk Preview · Klik 2x = Transition langsung ke Program'
              }
            >
              {/* Content */}
              {isCam ? (
                camOnline ? (
                  <div className="w-full h-full bg-black overflow-hidden">
                    <LiveCameraFeed
                      slot={opt.slot}
                      mode={slotCfg?.mode || 'webrtc'}
                      externalUrl={slotCfg?.externalUrl || ''}
                      forceMuted={true}
                    />
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-1 text-center px-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                    <span className="font-mono text-[10px] font-bold text-rose-300 uppercase">
                      OFFLINE
                    </span>
                    <span className="text-[10px] text-white/40">{opt.label}</span>
                  </div>
                )
              ) : isScene ? (
                <div className="obs-preview-frame w-full h-full max-w-full max-h-full aspect-video mx-auto overflow-hidden pointer-events-none">
                  <OverlayCanvas
                    state={buildPatchedState(opt)}
                    overrideScene={opt.scene}
                    heroMap={heroMap}
                    clockOffset={clockOffset}
                    previewBackdrop={true}
                  />
                </div>
              ) : (
                <span className="font-mono text-[10px] text-white/25 uppercase">
                  Slot {idx + 1} Kosong
                </span>
              )}

              {/* Top-left Status Badge */}
              {(sceneLive || camOnAir || scenePvw || (isCam && camOnline)) && (
                <div className="pointer-events-none absolute top-1.5 left-1.5 z-10">
                  {sceneLive || camOnAir ? (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-600 text-white font-mono text-[8.5px] font-black uppercase">
                      <Radio className="w-2.5 h-2.5 animate-pulse" />
                      ON AIR
                    </span>
                  ) : scenePvw ? (
                    <span className="px-1.5 py-0.5 rounded bg-[#25c471] text-[#060807] font-mono text-[8.5px] font-black uppercase">
                      PVW
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.5 rounded bg-black/75 border border-[#25c471]/50 text-[#4be392] font-mono text-[8.5px] font-bold uppercase">
                      ONLINE
                    </span>
                  )}
                </div>
              )}

              {/* Bottom Center Label (Exact OBS Multiview style) */}
              {!editMode && opt.kind !== 'empty' && (
                <div className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 max-w-[92%] px-2 py-0.5 bg-black/80 rounded font-mono text-[10px] font-semibold text-white truncate">
                  {opt.label}
                </div>
              )}

              {/* Per-Tile Source Picker (visible when editMode is ON or hover gear) */}
              {editMode ? (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute inset-x-1.5 bottom-1.5 z-20"
                >
                  <select
                    value={slotVal}
                    onChange={(e) => updateSlot(idx, e.target.value)}
                    className="w-full admin-bg-surface border border-[#d4b675]/60 rounded-md px-2 py-1 text-[11px] font-medium text-white focus:outline-none shadow-lg"
                  >
                    {['Kamera Live', 'Scene Kamera', 'Scene Lainnya', 'Kosong'].map((grp) => (
                      <optgroup key={grp} label={grp} className="admin-bg-surface">
                        {MULTIVIEW_OPTIONS.filter((o) => o.group === grp).map((o) => (
                          <option key={o.id} value={o.id} className="admin-bg-surface text-white">
                            {o.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditMode(true);
                  }}
                  className="opacity-0 group-hover:opacity-100 absolute top-1.5 right-1.5 z-20 p-1 rounded bg-black/75 border border-white/15 text-white/75 hover:text-white transition"
                  title="Ganti isi slot Multiview ini"
                >
                  <Settings2 className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
