import React, { useEffect } from 'react';
import {
  Tv,
  Swords,
  Users,
  Video,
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
  Play,
  ExternalLink
} from 'lucide-react';
import OverlayCanvas from './OverlayCanvas.jsx';
import { HEADER_STYLES } from './InGameHudScene.jsx';
import { OVERLAY_TEMPLATES } from '../constants/templates.js';
import { playBroadcastSfx } from '../utils/sfx.js';

const DECK_PADS = [
  { id: 'opening', key: '1', label: 'Opening', sub: 'Logo & Countdown', icon: Tv },
  { id: 'vs', key: '2', label: 'Match VS', sub: 'Tim A vs Tim B', icon: Users },
  { id: 'draft', key: '3', label: 'Draft Pick', sub: 'Ban & Pick Hero', icon: Swords },
  { id: 'ingame-clean', key: '4', label: 'Header Saja', sub: 'In-Game Tanpa Cam', icon: Monitor },
  { id: 'ingame', key: '5', label: 'Header + Cam', sub: 'In-Game & Kamera', icon: Video },
  { id: 'fullcam', key: '6', label: 'Full Kamera', sub: 'Studio / Caster', icon: Video },
  { id: 'standings', key: '7', label: 'Klasemen', sub: 'Tabel Group Stage', icon: LayoutGrid },
  { id: 'bracket', key: '8', label: 'Bracket', sub: 'Playoff & Final', icon: Trophy },
  { id: 'hidden', key: '9', label: 'Layar Bersih', sub: 'Sembunyikan HUD', icon: EyeOff }
];

const FLOW_ORDER = ['opening', 'vs', 'draft', 'ingame', 'standings', 'bracket'];

export default function StreamDeckTab({
  state,
  heroMap,
  clockOffset,
  camStatus,
  emit,
  onNavigateTab
}) {
  const broadcast = state.broadcast || {};
  const ingame = broadcast.ingame || {};
  const activeScene = broadcast.activeScene || 'draft';
  const sfxEnabled = broadcast.sfxEnabled !== false;
  const sfxVolume = broadcast.sfxVolume ?? 0.75;

  // Keyboard shortcuts (1-9 for scenes, S for stinger, M for mute SFX) when not typing
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const pad = DECK_PADS.find((p) => p.key === e.key);
      if (pad) {
        e.preventDefault();
        emit('broadcast:setScene', { scene: pad.id });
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
  }, [emit, sfxEnabled]);

  const updateScore = (side, delta) => {
    const cur = Number(state.teams[side].score) || 0;
    emit('match:update', {
      [side]: { ...state.teams[side], score: Math.max(0, cur + delta) }
    });
  };

  const stepKill = (side, delta) => {
    const key = `${side}Kills`;
    const cur = Number(ingame[key]) || 0;
    emit('broadcast:update', {
      ingame: { [key]: Math.max(0, cur + delta) }
    });
  };

  const currentFlowIdx = FLOW_ORDER.indexOf(
    activeScene === 'ingame-clean' ? 'ingame' : activeScene
  );
  const nextFlowScene =
    FLOW_ORDER[(currentFlowIdx + 1) % FLOW_ORDER.length] || 'draft';
  const nextPadMeta = DECK_PADS.find((p) => p.id === nextFlowScene);

  return (
    <div className="max-w-[1460px] mx-auto space-y-5 pb-10">
      {/* Top Flow Guide Banner */}
      <div className="admin-bg-surface border border-white/[0.07] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-2 py-0.5 rounded-md bg-[#d6bd7c]/15 text-[#d6bd7c] font-bold text-[10px] uppercase tracking-wider">
            ALUR SIARAN
          </span>
          {['1. Opening', '2. Match VS', '3. Draft Pick', '4. In-Game', '5. Klasemen / Bracket'].map(
            (step, idx) => (
              <span key={step} className="inline-flex items-center gap-1.5 text-stone-400">
                {idx > 0 && <ChevronRight className="w-3 h-3 text-stone-600" />}
                <span className="text-[11px] font-medium">{step}</span>
              </span>
            )
          )}
        </div>

        <button
          type="button"
          onClick={() => emit('broadcast:setScene', { scene: nextFlowScene })}
          className="inline-flex items-center gap-1.5 bg-[#d6bd7c] hover:bg-[#e5cf94] text-[#09090b] text-xs font-extrabold px-3.5 py-1.5 rounded-xl transition"
        >
          <span>Lanjut ke {nextPadMeta?.label}</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Main Split: Left Tactile Stream Deck (7 cols) | Right Program Monitor & Quick Match Control (5 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT: STREAM DECK PADS */}
        <div className="xl:col-span-7 space-y-4">
          <div className="admin-bg-surface border border-white/[0.07] rounded-2xl p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-white">
                  Stream Deck — Scene Switcher
                </h2>
                <p className="text-[11px] text-stone-500">
                  Klik pad atau tekan angka <span className="font-mono text-stone-300">1–9</span> di keyboard untuk pindah frame dengan transisi otomatis.
                </p>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
                ON AIR: {DECK_PADS.find((p) => p.id === activeScene)?.label}
              </span>
            </div>

            {/* 3x3 Tactile Deck Grid */}
            <div className="grid grid-cols-3 gap-2.5">
              {DECK_PADS.map((pad) => {
                const Icon = pad.icon;
                const isLive = activeScene === pad.id;
                return (
                  <button
                    key={pad.id}
                    type="button"
                    onClick={() => emit('broadcast:setScene', { scene: pad.id })}
                    className={`group relative rounded-2xl p-4 text-left border transition-all duration-200 flex flex-col justify-between min-h-[96px] ${
                      isLive
                        ? 'bg-[#d6bd7c]/15 border-[#d6bd7c] shadow-[0_0_24px_rgba(214,189,124,0.18)]'
                        : 'bg-black/40 hover:bg-white/[0.04] border-white/[0.07] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                          isLive
                            ? 'bg-[#d6bd7c] text-[#09090b]'
                            : 'bg-white/[0.05] text-stone-300 group-hover:text-white'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <span
                        className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          isLive
                            ? 'bg-[#d6bd7c] text-[#09090b]'
                            : 'bg-white/[0.05] text-stone-500'
                        }`}
                      >
                        {pad.key}
                      </span>
                    </div>

                    <div className="mt-3">
                      <div
                        className={`text-xs font-bold ${
                          isLive ? 'text-[#f5e7be]' : 'text-white'
                        }`}
                      >
                        {pad.label}
                      </div>
                      <div className="text-[10.5px] text-stone-500 truncate">
                        {pad.sub}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Tactile Action Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              <button
                type="button"
                onClick={() => emit('broadcast:triggerStinger')}
                className="py-2.5 px-3 rounded-xl bg-[#d6bd7c] hover:bg-[#e5cf94] text-[#09090b] text-xs font-extrabold flex items-center justify-center gap-1.5 transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Stinger (S)</span>
              </button>

              <button
                type="button"
                onClick={() => emit('broadcast:update', { sfxEnabled: !sfxEnabled })}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition ${
                  sfxEnabled
                    ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                    : 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                }`}
              >
                {sfxEnabled ? (
                  <Volume2 className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
                <span>{sfxEnabled ? 'SFX On (M)' : 'SFX Mute (M)'}</span>
              </button>

              <button
                type="button"
                onClick={() => emit('draft:swapSides')}
                className="py-2.5 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-stone-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-[#d6bd7c]" />
                <span>Tukar Side</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  emit('draft:resetDraft');
                  emit('broadcast:resetIngame');
                }}
                className="py-2.5 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Game Baru</span>
              </button>
            </div>
          </div>

          {/* Quick Camera + SFX Soundboard Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Live Camera Status & 1-Click Connect */}
            <div className="admin-bg-surface border border-white/[0.07] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-stone-300">
                  Kamera Live Tim
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateTab('studio')}
                  className="text-[11px] text-[#d6bd7c] hover:underline"
                >
                  Atur Kamera / OCR →
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { slot: 'blue', label: state.teams.blue.shortName || 'Kiri', url: ingame.leftCamUrl },
                  { slot: 'red', label: state.teams.red.shortName || 'Kanan', url: ingame.rightCamUrl }
                ].map((c) => {
                  const online = Boolean(camStatus?.[c.slot] || c.url);
                  return (
                    <a
                      key={c.slot}
                      href={`/cam/${c.slot}`}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-black/40 hover:bg-white/[0.05] border border-white/[0.07] rounded-xl p-2.5 flex items-center justify-between transition"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          Cam {c.label}
                        </div>
                        <div
                          className={`text-[10px] font-semibold ${
                            online ? 'text-emerald-400' : 'text-stone-500'
                          }`}
                        >
                          {online ? '● Terhubung' : '○ Klik konekin'}
                        </div>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                    </a>
                  );
                })}
              </div>
            </div>

            {/* Quick MLBB SFX Pads */}
            <div className="admin-bg-surface border border-white/[0.07] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-stone-300">
                  Soundboard MLBB Cepat
                </span>
                <span className="text-[10px] font-mono text-[#d6bd7c]">
                  Vol {Math.round(sfxVolume * 100)}%
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'pick', label: 'Pick' },
                  { id: 'ban', label: 'Ban' },
                  { id: 'phase', label: 'Fase' },
                  { id: 'stinger', label: 'Stinger' },
                  { id: 'swap', label: 'Swap' },
                  { id: 'tick', label: 'Tick' }
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() =>
                      playBroadcastSfx(s.id, {
                        enabled: true,
                        volume: sfxVolume,
                        customUrls: broadcast.sfxCustomUrls
                      })
                    }
                    className="bg-black/40 hover:bg-white/[0.07] border border-white/[0.07] rounded-lg py-1.5 px-2 text-[11px] font-semibold text-stone-200 inline-flex items-center justify-center gap-1 transition"
                  >
                    <Play className="w-2.5 h-2.5 text-[#d6bd7c]" />
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: LIVE PROGRAM MONITOR & QUICK MATCH SCORE */}
        <div className="xl:col-span-5 space-y-4">
          <div className="admin-bg-surface border border-white/[0.07] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-stone-300 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                PROGRAM MONITOR (OBS LIVE)
              </span>
              <div className="flex items-center gap-1.5">
                {activeScene === 'draft' && (
                  <select
                    value={state.theme.template || 'kg2-grid'}
                    onChange={(e) =>
                      emit('theme:update', { template: e.target.value })
                    }
                    className="bg-black/50 border border-white/[0.1] text-[#d6bd7c] text-[10.5px] font-semibold rounded-lg px-2 py-0.5"
                  >
                    {OVERLAY_TEMPLATES.map((t) => (
                      <option key={t.id} value={t.id} className="admin-bg-surface">
                        {t.name}
                      </option>
                    ))}
                  </select>
                )}
                {(activeScene === 'ingame' || activeScene === 'ingame-clean') && (
                  <select
                    value={ingame.headerStyle || 'm7-lightning'}
                    onChange={(e) =>
                      emit('broadcast:update', {
                        ingame: { headerStyle: e.target.value, mode: 'custom' }
                      })
                    }
                    className="bg-black/50 border border-white/[0.1] text-[#d6bd7c] text-[10.5px] font-semibold rounded-lg px-2 py-0.5"
                  >
                    {HEADER_STYLES.map((h) => (
                      <option key={h.id} value={h.id} className="admin-bg-surface">
                        {h.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="w-full aspect-video rounded-xl overflow-hidden border border-white/[0.08] bg-black">
              <OverlayCanvas
                state={state}
                heroMap={heroMap}
                clockOffset={clockOffset}
                previewBackdrop={true}
              />
            </div>

            {/* Quick Match Score & In-Game Kills Controller */}
            <div className="bg-black/35 border border-white/[0.06] rounded-xl p-3 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-bold text-white truncate max-w-[120px]">
                    {state.teams.blue.name}
                  </span>
                  <div className="flex items-center gap-1 bg-white/[0.05] rounded-lg px-1 py-0.5">
                    <button
                      type="button"
                      onClick={() => updateScore('blue', -1)}
                      className="p-0.5 text-stone-400 hover:text-white"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-sm font-extrabold text-[#d6bd7c] px-1.5 tabular-nums">
                      {state.teams.blue.score ?? 0}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateScore('blue', 1)}
                      className="p-0.5 text-stone-400 hover:text-white"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <span className="text-[10px] font-bold text-stone-500 uppercase">
                  BO{state.match.bestOf || 3}
                </span>

                <div className="flex items-center gap-2 min-w-0">
                  <div className="flex items-center gap-1 bg-white/[0.05] rounded-lg px-1 py-0.5">
                    <button
                      type="button"
                      onClick={() => updateScore('red', -1)}
                      className="p-0.5 text-stone-400 hover:text-white"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-sm font-extrabold text-[#d6bd7c] px-1.5 tabular-nums">
                      {state.teams.red.score ?? 0}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateScore('red', 1)}
                      className="p-0.5 text-stone-400 hover:text-white"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <span className="text-xs font-bold text-white truncate max-w-[120px] text-right">
                    {state.teams.red.name}
                  </span>
                </div>
              </div>

              {/* Quick Kill Controls when in In-Game Scene */}
              {(activeScene === 'ingame' || activeScene === 'ingame-clean') && (
                <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-stone-400">Kill Kiri:</span>
                    <button
                      type="button"
                      onClick={() => stepKill('blue', -1)}
                      className="p-1 bg-white/[0.05] rounded hover:bg-white/[0.1]"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="font-bold text-white w-6 text-center tabular-nums">
                      {ingame.blueKills ?? 0}
                    </span>
                    <button
                      type="button"
                      onClick={() => stepKill('blue', 1)}
                      className="p-1 bg-white/[0.05] rounded hover:bg-white/[0.1]"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-stone-400">Kill Kanan:</span>
                    <button
                      type="button"
                      onClick={() => stepKill('red', -1)}
                      className="p-1 bg-white/[0.05] rounded hover:bg-white/[0.1]"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="font-bold text-white w-6 text-center tabular-nums">
                      {ingame.redKills ?? 0}
                    </span>
                    <button
                      type="button"
                      onClick={() => stepKill('red', 1)}
                      className="p-1 bg-white/[0.05] rounded hover:bg-white/[0.1]"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigateTab('draft')}
                  className="py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-stone-200 text-xs font-semibold transition"
                >
                  Buka Kontrol Draft Pick →
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('tournament')}
                  className="py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-stone-200 text-xs font-semibold transition"
                >
                  Pilih Match di Turnamen →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

