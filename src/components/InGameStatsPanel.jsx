import React from 'react';
import { RotateCcw, Plus, Minus, Swords, Coins, Shield, Flame, Crown, Clock } from 'lucide-react';
import { HEADER_STYLES } from './InGameHudScene.jsx';

export default function InGameStatsPanel({ state, controlScene, emit }) {
  const { teams, broadcast } = state;
  const ingame = broadcast?.ingame || {};

  const updateIngame = (patch) => {
    emit('broadcast:update', { ingame: { ...ingame, ...patch } });
  };

  const adjustNum = (field, delta, step = 1, min = 0) => {
    const cur = Number(ingame[field]) || 0;
    const next = Math.max(min, Number((cur + delta * step).toFixed(1)));
    updateIngame({ [field]: next });
  };

  const statRows = [
    { label: 'Kill', icon: Swords, blueKey: 'blueKills', redKey: 'redKills', step: 1 },
    { label: 'Gold (k)', icon: Coins, blueKey: 'blueGold', redKey: 'redGold', step: 0.5 },
    { label: 'Tower', icon: Shield, blueKey: 'blueTowers', redKey: 'redTowers', step: 1 },
    { label: 'Turtle', icon: Flame, blueKey: 'blueTurtles', redKey: 'redTurtles', step: 1 },
    { label: 'Lord', icon: Crown, blueKey: 'blueLords', redKey: 'redLords', step: 1 }
  ];

  return (
    <div className="bg-[#0f1311] border border-white/[0.09] p-5 space-y-5">
      {/* Header Row: Style + Caster Slot (K11B only) + Reset */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-white">
            Statistik &amp; Header In-Game
          </h3>
          <p className="text-[11px] text-white/45">
            Atur style header atas, kill, gold, tower, turtle, lord, dan waktu pertandingan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={ingame.headerStyle || 'm7-lightning'}
            onChange={(e) => updateIngame({ headerStyle: e.target.value, mode: 'custom' })}
            className="bg-[#080a09] border border-white/15 text-white text-xs font-semibold px-3 py-1.5 focus:outline-none"
          >
            {HEADER_STYLES.map((h) => (
              <option key={h.id} value={h.id} className="bg-[#0f1311] text-white">
                Header: {h.name}
              </option>
            ))}
          </select>

          {controlScene === 'ingame-caster' && (
            <select
              value={ingame.casterCamSlot || 'casterFull'}
              onChange={(e) => updateIngame({ casterCamSlot: e.target.value })}
              className="bg-[#080a09] border border-[#d4b675]/45 text-[#d4b675] text-xs font-semibold px-3 py-1.5 focus:outline-none"
            >
              <option value="casterFull" className="bg-[#0f1311] text-white">
                Cam: Caster Full (Desk)
              </option>
              <option value="dual" className="bg-[#0f1311] text-white">
                Cam: Dual Caster 1 &amp; 2
              </option>
              <option value="caster1" className="bg-[#0f1311] text-white">
                Cam: Caster 1 Saja
              </option>
              <option value="caster2" className="bg-[#0f1311] text-white">
                Cam: Caster 2 Saja
              </option>
            </select>
          )}

          <button
            type="button"
            onClick={() => emit('broadcast:resetIngame')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs text-white/75"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Stats
          </button>
        </div>
      </div>

      {/* Game Timer Input */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[#080a09] border border-white/[0.08]">
        <div className="flex items-center gap-2 text-xs text-white/75">
          <Clock className="w-4 h-4 text-[#25c471]" />
          <span className="font-mono uppercase text-[11px]">Waktu Game (In-Game Clock)</span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={ingame.gameTime || '00:00'}
            onChange={(e) => updateIngame({ gameTime: e.target.value })}
            placeholder="00:00"
            className="f-input w-24 px-2.5 py-1 text-center font-mono text-xs font-bold"
          />
          {['00:00', '05:00', '10:00', '15:00'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => updateIngame({ gameTime: t })}
              className="px-2 py-1 bg-white/[0.05] hover:bg-white/[0.1] font-mono text-[10px] text-white/65"
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Blue vs Red Stat Counters */}
      <div className="space-y-2">
        <div className="grid grid-cols-11 gap-2 px-3 font-mono text-[10px] uppercase tracking-wider text-white/45">
          <div className="col-span-4 text-sky-300 font-bold truncate">{teams.blue.name} (BLUE)</div>
          <div className="col-span-3 text-center">STATISTIK</div>
          <div className="col-span-4 text-right text-rose-300 font-bold truncate">
            (RED) {teams.red.name}
          </div>
        </div>

        {statRows.map((row) => {
          const Icon = row.icon;
          return (
            <div
              key={row.label}
              className="grid grid-cols-11 items-center gap-2 px-3 py-2 bg-[#080a09] border border-white/[0.07]"
            >
              {/* Blue Counter */}
              <div className="col-span-4 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustNum(row.blueKey, -1, row.step)}
                  className="w-7 h-7 flex items-center justify-center bg-white/[0.05] hover:bg-white/[0.12] text-white/75"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  type="number"
                  step={row.step}
                  value={ingame[row.blueKey] ?? 0}
                  onChange={(e) => updateIngame({ [row.blueKey]: Number(e.target.value) || 0 })}
                  className="f-input w-16 px-2 py-1 text-center font-mono text-xs font-bold text-sky-300 tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => adjustNum(row.blueKey, 1, row.step)}
                  className="w-7 h-7 flex items-center justify-center bg-sky-500/20 hover:bg-sky-500/35 text-sky-200"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Stat Label */}
              <div className="col-span-3 flex items-center justify-center gap-1.5 font-mono text-[11px] font-bold uppercase text-white/75">
                <Icon className="w-3.5 h-3.5 text-[#d4b675]" />
                <span>{row.label}</span>
              </div>

              {/* Red Counter */}
              <div className="col-span-4 flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustNum(row.redKey, -1, row.step)}
                  className="w-7 h-7 flex items-center justify-center bg-white/[0.05] hover:bg-white/[0.12] text-white/75"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  type="number"
                  step={row.step}
                  value={ingame[row.redKey] ?? 0}
                  onChange={(e) => updateIngame({ [row.redKey]: Number(e.target.value) || 0 })}
                  className="f-input w-16 px-2 py-1 text-center font-mono text-xs font-bold text-rose-300 tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => adjustNum(row.redKey, 1, row.step)}
                  className="w-7 h-7 flex items-center justify-center bg-rose-500/20 hover:bg-rose-500/35 text-rose-200"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
