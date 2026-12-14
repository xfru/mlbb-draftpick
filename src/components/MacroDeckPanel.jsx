import React, { useRef, useState } from 'react';
import { Play, Square, Plus, Trash2, Edit3, Zap, X, Check } from 'lucide-react';
import { CAMERA_SLOTS } from '../constants/cameras.js';
import { BUILTIN_SOUNDBOARD } from '../utils/soundboardSfx.js';
import { useConfirm } from './ConfirmDialog.jsx';

const STEP_TYPES = [
  { id: 'scene', label: 'Ganti Scene' },
  { id: 'stinger', label: 'Mainkan Stinger Saja' },
  { id: 'delay', label: 'Jeda / Delay (detik)' },
  { id: 'mic', label: 'Atur Mic Kamera' },
  { id: 'bgm', label: 'Atur BGM Key' },
  { id: 'hype', label: 'Tampilkan Hype Banner' },
  { id: 'sfx', label: 'Putar Soundboard SFX' }
];

export default function MacroDeckPanel({
  macros = [],
  sceneOptions = [],
  state,
  emit,
  onToast
}) {
  const confirm = useConfirm();
  const [runningId, setRunningId] = useState(null);
  const [runningStep, setRunningStep] = useState(0);
  const [editing, setEditing] = useState(null);
  const cancelRef = useRef(false);

  const stopMacro = () => {
    cancelRef.current = true;
    setRunningId(null);
    setRunningStep(0);
    onToast?.('Macro dihentikan.');
  };

  const runMacro = async (macro) => {
    if (!macro || !Array.isArray(macro.steps) || macro.steps.length === 0) return;
    cancelRef.current = false;
    setRunningId(macro.id);

    for (let i = 0; i < macro.steps.length; i++) {
      if (cancelRef.current) break;
      setRunningStep(i + 1);
      const step = macro.steps[i];

      if (step.type === 'delay') {
        const ms = Math.max(100, Math.min(15000, (Number(step.seconds) || 1) * 1000));
        await new Promise((r) => setTimeout(r, ms));
      } else if (step.type === 'scene' && step.scene) {
        emit('broadcast:setScene', {
          scene: step.scene,
          withStinger: step.withStinger !== false
        });
        await new Promise((r) => setTimeout(r, 250));
      } else if (step.type === 'stinger') {
        emit('broadcast:triggerStinger');
        await new Promise((r) => setTimeout(r, 350));
      } else if (step.type === 'mic') {
        if (step.slot === 'all') {
          const cameras = {};
          CAMERA_SLOTS.forEach((c) => {
            cameras[c.id] = { audioEnabled: Boolean(step.enabled) };
          });
          emit('broadcast:update', { cameras });
        } else if (step.slot) {
          emit('broadcast:update', {
            cameras: { [step.slot]: { audioEnabled: Boolean(step.enabled) } }
          });
        }
      } else if (step.type === 'bgm' && step.audioKey) {
        const curMap = state?.broadcast?.sceneAudio || {};
        const existing = curMap[step.audioKey];
        if (existing) {
          emit('broadcast:update', {
            sceneAudio: {
              ...curMap,
              [step.audioKey]: { ...existing, enabled: Boolean(step.enabled) }
            }
          });
        }
      } else if (step.type === 'hype') {
        emit('broadcast:update', {
          quickTriggers: {
            hypeBanner: {
              id: `hype-${Date.now()}`,
              type: step.hypeType || 'first-blood',
              label: step.label || 'FIRST BLOOD!',
              sub: step.sub || '',
              shownAt: Date.now(),
              durationMs: 4500
            }
          }
        });
      } else if (step.type === 'sfx') {
        emit('sfx:trigger', { sfxId: step.sfxId || 'airhorn' });
      }
    }

    if (!cancelRef.current) {
      onToast?.(`Macro "${macro.name}" selesai dijalankan!`);
    }
    setRunningId(null);
    setRunningStep(0);
  };

  const openNew = () => {
    setEditing({
      id: '',
      name: 'Macro Custom',
      desc: 'Urutan aksi otomatis 1-klik',
      accent: '#25c471',
      steps: [
        { type: 'scene', scene: 'draft', withStinger: true },
        { type: 'mic', slot: 'caster1', enabled: true }
      ]
    });
  };

  const handleSave = () => {
    if (!editing) return;
    emit('macros:save', editing, (res) => {
      if (res?.ok) {
        onToast?.(`Macro "${res.item.name}" tersimpan!`);
        setEditing(null);
      }
    });
  };

  const handleDelete = async (m) => {
    const ok = await confirm({
      title: `Hapus Macro "${m.name}"?`,
      message: 'Macro ini akan dihapus dari daftar.',
      confirmText: 'Ya, Hapus',
      variant: 'danger'
    });
    if (!ok) return;
    emit('macros:delete', { id: m.id }, () => onToast?.(`Macro "${m.name}" dihapus.`));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] text-white/60">
          Jalankan beberapa aksi siaran (Ganti Scene + Stinger + BGM + Mic + SFX) dalam 1 klik!
        </div>
        <div className="flex items-center gap-1.5">
          {runningId && (
            <button
              type="button"
              onClick={stopMacro}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500 text-white text-xs font-bold"
            >
              <Square className="w-3 h-3" />
              Stop Macro
            </button>
          )}
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#25c471] hover:bg-[#34d982] text-[#060908] text-xs font-bold"
          >
            <Plus className="w-3.5 h-3.5" />
            Buat Macro Baru
          </button>
        </div>
      </div>

      {editing && (
        <div className="admin-bg-canvas border border-[#d4b675]/45 rounded-xl p-3.5 space-y-3">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
            <span className="font-mono text-xs font-bold uppercase text-[#d4b675]">
              Editor Macro Multi-Action
            </span>
            <button type="button" onClick={() => setEditing(null)} className="text-white/50 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              placeholder="Nama Macro"
              className="f-input px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              value={editing.desc}
              onChange={(e) => setEditing({ ...editing, desc: e.target.value })}
              placeholder="Deskripsi singkat"
              className="f-input px-2.5 py-1.5 text-xs"
            />
          </div>

          <div className="space-y-1.5">
            {(editing.steps || []).map((st, idx) => (
              <div key={idx} className="flex flex-wrap items-center gap-1.5 bg-black/40 border border-white/[0.08] rounded-lg p-2 text-xs">
                <span className="font-mono text-[10px] text-[#d4b675] w-5">#{idx + 1}</span>
                <select
                  value={st.type}
                  onChange={(e) => {
                    const next = [...editing.steps];
                    next[idx] = { type: e.target.value };
                    setEditing({ ...editing, steps: next });
                  }}
                  className="f-input px-2 py-1 text-[11px]"
                >
                  {STEP_TYPES.map((t) => (
                    <option key={t.id} value={t.id} className="admin-bg-surface">{t.label}</option>
                  ))}
                </select>

                {st.type === 'scene' && (
                  <select
                    value={st.scene || 'draft'}
                    onChange={(e) => {
                      const next = [...editing.steps];
                      next[idx] = { ...st, scene: e.target.value };
                      setEditing({ ...editing, steps: next });
                    }}
                    className="f-input px-2 py-1 text-[11px] flex-1 min-w-[140px]"
                  >
                    {sceneOptions.map((p) => (
                      <option key={p.id} value={p.scene} className="admin-bg-surface">
                        {p.key} · {p.label}
                      </option>
                    ))}
                  </select>
                )}

                {st.type === 'delay' && (
                  <input
                    type="number"
                    min={0.2}
                    max={15}
                    step={0.5}
                    value={st.seconds ?? 1}
                    onChange={(e) => {
                      const next = [...editing.steps];
                      next[idx] = { ...st, seconds: Number(e.target.value) };
                      setEditing({ ...editing, steps: next });
                    }}
                    className="f-input w-20 px-2 py-1 text-[11px]"
                  />
                )}

                {st.type === 'mic' && (
                  <>
                    <select
                      value={st.slot || 'caster1'}
                      onChange={(e) => {
                        const next = [...editing.steps];
                        next[idx] = { ...st, slot: e.target.value };
                        setEditing({ ...editing, steps: next });
                      }}
                      className="f-input px-2 py-1 text-[11px]"
                    >
                      <option value="all" className="admin-bg-surface">Semua Mic</option>
                      {CAMERA_SLOTS.map((c) => (
                        <option key={c.id} value={c.id} className="admin-bg-surface">{c.shortLabel}</option>
                      ))}
                    </select>
                    <select
                      value={st.enabled ? 'on' : 'off'}
                      onChange={(e) => {
                        const next = [...editing.steps];
                        next[idx] = { ...st, enabled: e.target.value === 'on' };
                        setEditing({ ...editing, steps: next });
                      }}
                      className="f-input px-2 py-1 text-[11px]"
                    >
                      <option value="on" className="admin-bg-surface">ON</option>
                      <option value="off" className="admin-bg-surface">MUTE</option>
                    </select>
                  </>
                )}

                {st.type === 'bgm' && (
                  <>
                    <input
                      type="text"
                      value={st.audioKey || 'draft'}
                      onChange={(e) => {
                        const next = [...editing.steps];
                        next[idx] = { ...st, audioKey: e.target.value };
                        setEditing({ ...editing, steps: next });
                      }}
                      placeholder="Key BGM (misal: draft)"
                      className="f-input w-32 px-2 py-1 text-[11px]"
                    />
                    <select
                      value={st.enabled ? 'on' : 'off'}
                      onChange={(e) => {
                        const next = [...editing.steps];
                        next[idx] = { ...st, enabled: e.target.value === 'on' };
                        setEditing({ ...editing, steps: next });
                      }}
                      className="f-input px-2 py-1 text-[11px]"
                    >
                      <option value="on" className="admin-bg-surface">BGM ON</option>
                      <option value="off" className="admin-bg-surface">BGM OFF</option>
                    </select>
                  </>
                )}

                {st.type === 'sfx' && (
                  <select
                    value={st.sfxId || 'airhorn'}
                    onChange={(e) => {
                      const next = [...editing.steps];
                      next[idx] = { ...st, sfxId: e.target.value };
                      setEditing({ ...editing, steps: next });
                    }}
                    className="f-input px-2 py-1 text-[11px]"
                  >
                    {BUILTIN_SOUNDBOARD.map((s) => (
                      <option key={s.id} value={s.id} className="admin-bg-surface">{s.label}</option>
                    ))}
                  </select>
                )}

                {st.type === 'hype' && (
                  <input
                    type="text"
                    value={st.label || 'FIRST BLOOD!'}
                    onChange={(e) => {
                      const next = [...editing.steps];
                      next[idx] = { ...st, label: e.target.value };
                      setEditing({ ...editing, steps: next });
                    }}
                    placeholder="Teks Banner"
                    className="f-input flex-1 px-2 py-1 text-[11px]"
                  />
                )}

                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      ...editing,
                      steps: editing.steps.filter((_, i) => i !== idx)
                    })
                  }
                  className="ml-auto p-1 text-white/45 hover:text-rose-300"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() =>
                setEditing({
                  ...editing,
                  steps: [...(editing.steps || []), { type: 'delay', seconds: 1 }]
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-white/15 text-[11px] text-white/80 hover:bg-white/[0.06]"
            >
              <Plus className="w-3 h-3" />
              Tambah Langkah
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-white/70"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1 px-4 py-1.5 rounded-lg bg-[#25c471] text-[#060908] text-xs font-bold"
              >
                <Check className="w-3.5 h-3.5" />
                Simpan Macro
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {macros.map((m) => {
          const isRunning = runningId === m.id;
          return (
            <div
              key={m.id}
              className={`admin-bg-canvas border rounded-xl p-3 flex flex-col justify-between gap-2.5 ${
                isRunning ? 'border-[#25c471] ring-1 ring-[#25c471]/40' : 'border-white/[0.09]'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white truncate">
                    <Zap className="w-3.5 h-3.5 shrink-0" style={{ color: m.accent || '#25c471' }} />
                    {m.name}
                  </span>
                  <span className="font-mono text-[9.5px] px-1.5 py-0.5 rounded bg-white/[0.06] text-white/55 shrink-0">
                    {(m.steps || []).length} langkah
                  </span>
                </div>
                <p className="text-[10.5px] text-white/50 leading-snug">{m.desc || 'Multi-action macro'}</p>
              </div>

              <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-white/[0.07]">
                <button
                  type="button"
                  disabled={Boolean(runningId)}
                  onClick={() => runMacro(m)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-[#25c471]/20 hover:bg-[#25c471]/35 border border-[#25c471]/50 text-[#4be392] text-[11px] font-bold disabled:opacity-45 transition"
                >
                  <Play className="w-3 h-3" />
                  <span>{isRunning ? `Langkah ${runningStep}/${m.steps.length}...` : 'Jalankan Macro'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditing({ ...m, steps: [...(m.steps || [])] })}
                  className="p-1.5 rounded-lg border border-white/10 text-white/60 hover:text-white"
                  title="Edit Macro"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(m)}
                  className="p-1.5 rounded-lg border border-white/10 text-white/55 hover:text-rose-300"
                  title="Hapus Macro"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
