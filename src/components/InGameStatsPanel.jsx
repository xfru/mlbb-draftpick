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
    const raw = String(ingame[field] ?? 0).replace(/[^0-9.-]/g, '');
    const cur = parseFloat(raw) || 0;
    const next = Math.max(min, Number((cur + delta * step).toFixed(1)));
    updateIngame({ [field]: field.includes('Gold') ? `${next.toFixed(1)}K` : next });
  };

  const statRows = [
    { label: 'Kill', icon: Swords, blueKey: 'blueKills', redKey: 'redKills', step: 1 },
    { label: 'Gold (K)', icon: Coins, blueKey: 'blueGold', redKey: 'redGold', step: 0.5, isText: true },
    { label: 'Turret', icon: Shield, blueKey: 'blueTurrets', redKey: 'redTurrets', step: 1 },
    { label: 'Turtle', icon: Flame, blueKey: 'blueTurtles', redKey: 'redTurtles', step: 1 },
    { label: 'Lord', icon: Crown, blueKey: 'blueLords', redKey: 'redLords', step: 1 }
  ];

  return (
    <div className="space-y-2">
      {/* Compact 1-Row Toolbar: Header Style + Caster Cam + Clock + Reset */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 bg-[#0b0d0e] border border-white/[0.08] rounded-lg px-2 py-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={ingame.headerStyle || 'm7-lightning'}
            onChange={(e) => updateIngame({ headerStyle: e.target.value, mode: 'custom' })}
            className="bg-[#111416] border border-white/[0.12] rounded-md text-white text-[11px] font-medium px-2 py-1 focus:outline-none"
          >
            {HEADER_STYLES.map((h) => (
              <option key={h.id} value={h.id} className="bg-[#111416] text-white">
                {h.name}
              </option>
            ))}
          </select>

          {controlScene === 'ingame-caster' && (
            <select
              value={ingame.casterCamSlot || 'caster1'}
              onChange={(e) => updateIngame({ casterCamSlot: e.target.value })}
              className="bg-[#111416] border border-[#d4b675]/45 rounded-md text-[#d4b675] text-[11px] font-medium px-2 py-1 focus:outline-none"
            >
              <option value="caster1" className="bg-[#111416] text-white">
                Cam: Caster 1
              </option>
              <option value="caster2" className="bg-[#111416] text-white">
                Cam: Caster 2
              </option>
              <option value="dual" className="bg-[#111416] text-white">
                Cam: 2 Caster
              </option>
              <option value="casterFull" className="bg-[#111416] text-white">
                Cam: Caster Full
              </option>
            </select>
          )}
        </div>

        <div className="flex items-center gap-1">
          <Clock className="w-3.5 h-3.5 text-[#4be392] shrink-0" />
          <input
            type="text"
            value={ingame.gameTime || '00:00'}
            onChange={(e) => updateIngame({ gameTime: e.target.value })}
            placeholder="00:00"
            className="bg-[#111416] border border-white/[0.12] rounded-md w-16 px-1.5 py-1 text-center font-mono text-[11px] font-bold text-white focus:outline-none"
          />
          {['00:00', '10:00', '15:00'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => updateIngame({ gameTime: t })}
              className="hidden sm:inline px-1.5 py-1 rounded bg-white/[0.05] hover:bg-white/[0.1] font-mono text-[9.5px] text-white/60 hover:text-white"
            >
              {t}
            </button>
          ))}
          <button
            type="button"
            onClick={() => emit('broadcast:resetIngame')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-[10.5px] text-white/75"
            title="Reset semua statistik In-Game"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Compact Blue vs Red Stat Counters */}
      <div className="space-y-1">
        <div className="grid grid-cols-11 gap-1.5 px-2 font-mono text-[9.5px] uppercase tracking-wider text-white/45">
          <div className="col-span-4 text-sky-300 font-bold truncate">{teams.blue.name}</div>
          <div className="col-span-3 text-center">STAT</div>
          <div className="col-span-4 text-right text-rose-300 font-bold truncate">
            {teams.red.name}
          </div>
        </div>

        {statRows.map((row) => {
          const Icon = row.icon;
          return (
            <div
              key={row.label}
              className="grid grid-cols-11 items-center gap-1.5 px-2 py-1 rounded-lg bg-[#0b0d0e] border border-white/[0.07]"
            >
              {/* Blue Counter */}
              <div className="col-span-4 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => adjustNum(row.blueKey, -1, row.step)}
                  className="w-6 h-6 rounded flex items-center justify-center bg-white/[0.05] hover:bg-white/[0.12] text-white/75 shrink-0"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <input
                  type={row.isText ? 'text' : 'number'}
                  step={row.step}
                  value={ingame[row.blueKey] ?? (row.isText ? '0.0K' : 0)}
                  onChange={(e) =>
                    updateIngame({
                      [row.blueKey]: row.isText ? e.target.value : Number(e.target.value) || 0
                    })
                  }
                  className="bg-[#111416] border border-white/[0.1] rounded w-14 px-1 py-0.5 text-center font-mono text-[11px] font-bold text-sky-300 tabular-nums focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => adjustNum(row.blueKey, 1, row.step)}
                  className="w-6 h-6 rounded flex items-center justify-center bg-sky-500/20 hover:bg-sky-500/35 text-sky-200 shrink-0"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              {/* Stat Label */}
              <div className="col-span-3 flex items-center justify-center gap-1 font-mono text-[10px] font-bold uppercase text-white/75">
                <Icon className="w-3 h-3 text-[#d4b675] shrink-0" />
                <span className="truncate">{row.label}</span>
              </div>

              {/* Red Counter */}
              <div className="col-span-4 flex items-center justify-end gap-1">
                <button
                  type="button"
                  onClick={() => adjustNum(row.redKey, -1, row.step)}
                  className="w-6 h-6 rounded flex items-center justify-center bg-white/[0.05] hover:bg-white/[0.12] text-white/75 shrink-0"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <input
                  type={row.isText ? 'text' : 'number'}
                  step={row.step}
                  value={ingame[row.redKey] ?? (row.isText ? '0.0K' : 0)}
                  onChange={(e) =>
                    updateIngame({
                      [row.redKey]: row.isText ? e.target.value : Number(e.target.value) || 0
                    })
                  }
                  className="bg-[#111416] border border-white/[0.1] rounded w-14 px-1 py-0.5 text-center font-mono text-[11px] font-bold text-rose-300 tabular-nums focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => adjustNum(row.redKey, 1, row.step)}
                  className="w-6 h-6 rounded flex items-center justify-center bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 shrink-0"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
