import React, { useEffect, useState } from 'react';
import {
  Upload,
  Save,
  Trash2,
  ArrowLeftRight,
  Users,
  Trophy,
  Check,
  Plus
} from 'lucide-react';
import RoleIcon, {
  DEFAULT_PLAYER_ROLES,
  LANE_ROLES,
  getRoleDisplayIndices
} from './RoleIcon.jsx';
import { adminFetch } from '../utils/adminAuth.js';

async function uploadImageFile(file) {
  const fd = new FormData();
  fd.append('file', file);
  const res = await adminFetch('/api/upload', { method: 'POST', body: fd });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Upload gagal');
  return data.url;
}

export default function TeamMatchTab({ state, savedTeams, emit }) {
  const [matchForm, setMatchForm] = useState(state.match);
  const [blueForm, setBlueForm] = useState(state.teams.blue);
  const [redForm, setRedForm] = useState(state.teams.red);
  const [toast, setToast] = useState('');

  useEffect(() => {
    setMatchForm(state.match);
    setBlueForm(state.teams.blue);
    setRedForm(state.teams.red);
  }, [state.match, state.teams.blue, state.teams.red]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2400);
  };

  const applyChanges = (nextMatch = matchForm, nextBlue = blueForm, nextRed = redForm) => {
    emit('match:update', {
      match: nextMatch,
      blue: {
        name: nextBlue.name,
        shortName: nextBlue.shortName,
        logo: nextBlue.logo,
        score: Number(nextBlue.score) || 0,
        players: nextBlue.players,
        roles: nextBlue.roles || [...DEFAULT_PLAYER_ROLES]
      },
      red: {
        name: nextRed.name,
        shortName: nextRed.shortName,
        logo: nextRed.logo,
        score: Number(nextRed.score) || 0,
        players: nextRed.players,
        roles: nextRed.roles || [...DEFAULT_PLAYER_ROLES]
      }
    });
  };

  const handleSavePreset = async (side) => {
    const src = side === 'blue' ? blueForm : redForm;
    const res = await adminFetch('/api/teams', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: src.name,
        shortName: src.shortName,
        logo: src.logo,
        players: src.players,
        roles: src.roles || [...DEFAULT_PLAYER_ROLES]
      })
    });
    if (res.ok) {
      showToast(`Tim "${src.name}" disimpan ke daftar preset!`);
    }
  };

  const handleLoadPreset = (side, presetId) => {
    const found = savedTeams.find((t) => t.id === presetId);
    if (!found) return;
    const patch = {
      ...(side === 'blue' ? blueForm : redForm),
      name: found.name,
      shortName: found.shortName,
      logo: found.logo || '',
      players: [...found.players],
      roles: Array.isArray(found.roles)
        ? [...found.roles]
        : [...DEFAULT_PLAYER_ROLES]
    };
    if (side === 'blue') {
      setBlueForm(patch);
      applyChanges(matchForm, patch, redForm);
    } else {
      setRedForm(patch);
      applyChanges(matchForm, blueForm, patch);
    }
    showToast(`Preset "${found.name}" diterapkan ke ${side === 'blue' ? 'Blue' : 'Red'} Side`);
  };

  const handleDeletePreset = async (id) => {
    await adminFetch(`/api/teams/${id}`, { method: 'DELETE' });
    showToast('Preset tim dihapus');
  };

  const renderTeamEditor = (side, form, setForm, accentHex) => {
    const isBlue = side === 'blue';
    return (
      <div className="admin-bg-surface border border-white/[0.07] rounded-2xl p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] pb-3">
          <div className="flex items-center gap-2.5">
            <span
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: accentHex }}
            />
            <h3 className="font-bold text-white text-sm tracking-wider uppercase">
              {isBlue ? 'Tim Kiri (Blue Side)' : 'Tim Kanan (Red Side)'}
            </h3>
          </div>

          {/* Load from Saved Team Preset */}
          <select
            value=""
            onChange={(e) => handleLoadPreset(side, e.target.value)}
            className="bg-white/[0.06] border border-white/[0.12] text-xs text-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
          >
            <option value="">Pilih dari Preset Tim...</option>
            {savedTeams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.shortName})
              </option>
            ))}
          </select>
        </div>

        {/* Logo + Name + Short Tag + Score */}
        <div className="flex items-start gap-4">
          <div className="flex flex-col items-center gap-1.5 shrink-0">
            <div className="w-16 h-16 rounded-xl bg-black/40 border border-white/[0.07] flex items-center justify-center overflow-hidden">
              {form.logo ? (
                <img src={form.logo} alt={form.name} className="w-full h-full object-contain p-1.5" />
              ) : (
                <span className="text-xs font-bold text-slate-500">LOGO</span>
              )}
            </div>
            <label className="cursor-pointer text-[11px] font-medium text-blue-400 hover:text-blue-300 flex items-center gap-1">
              <Upload className="w-3 h-3" />
              <span>Upload</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const url = await uploadImageFile(file);
                  const next = { ...form, logo: url };
                  setForm(next);
                  isBlue
                    ? applyChanges(matchForm, next, redForm)
                    : applyChanges(matchForm, blueForm, next);
                }}
              />
            </label>
            {form.logo && (
              <button
                type="button"
                onClick={() => {
                  const next = { ...form, logo: '' };
                  setForm(next);
                  isBlue
                    ? applyChanges(matchForm, next, redForm)
                    : applyChanges(matchForm, blueForm, next);
                }}
                className="text-[10px] text-slate-500 hover:text-rose-400"
              >
                Hapus
              </button>
            )}
          </div>

          <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                Nama Tim
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                onBlur={() => applyChanges()}
                placeholder="Contoh: ONIC ESPORTS"
                className="w-full bg-black/40 border border-white/[0.07] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                Singkatan
              </label>
              <input
                type="text"
                maxLength={5}
                value={form.shortName}
                onChange={(e) =>
                  setForm({ ...form, shortName: e.target.value.toUpperCase() })
                }
                onBlur={() => applyChanges()}
                placeholder="ONIC"
                className="w-full bg-black/40 border border-white/[0.07] rounded-lg px-3 py-2 text-sm text-white uppercase focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                Skor Saat Ini
              </label>
              <input
                type="number"
                min={0}
                max={9}
                value={form.score}
                onChange={(e) => {
                  const next = { ...form, score: Number(e.target.value) || 0 };
                  setForm(next);
                  isBlue
                    ? applyChanges(matchForm, next, redForm)
                    : applyChanges(matchForm, blueForm, next);
                }}
                className="w-full bg-black/40 border border-white/[0.07] rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        {/* 5 Players & Lane Roles Input */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Daftar 5 Pemain & Role Lane (Urutan Slot 1 - 5)
          </label>
          <div className="space-y-2">
            {getRoleDisplayIndices(form.roles || DEFAULT_PLAYER_ROLES).map((idx) => {
              const currentRole =
                form.roles?.[idx] || DEFAULT_PLAYER_ROLES[idx] || 'exp';
              return (
                <div key={idx} className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-black/40 border border-white/[0.07] text-amber-300/85 flex items-center justify-center shrink-0">
                    <RoleIcon role={currentRole} className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={form.players[idx] || ''}
                    onChange={(e) => {
                      const nextPlayers = [...form.players];
                      nextPlayers[idx] = e.target.value;
                      setForm({ ...form, players: nextPlayers });
                    }}
                    onBlur={() => applyChanges()}
                    placeholder={`Nama Pemain ${idx + 1}`}
                    className="flex-1 bg-black/40 border border-white/[0.07] rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                  <select
                    value={currentRole}
                    onChange={(e) => {
                      const nextRoles = Array.from(
                        { length: 5 },
                        (_, i) => form.roles?.[i] || DEFAULT_PLAYER_ROLES[i]
                      );
                      nextRoles[idx] = e.target.value;
                      const nextForm = { ...form, roles: nextRoles };
                      setForm(nextForm);
                      isBlue
                        ? applyChanges(matchForm, nextForm, redForm)
                        : applyChanges(matchForm, blueForm, nextForm);
                    }}
                    className="bg-black/40 border border-white/[0.07] rounded-lg px-2.5 py-1.5 text-xs text-amber-300 font-semibold focus:outline-none focus:border-amber-400 cursor-pointer"
                  >
                    {LANE_ROLES.map((r) => (
                      <option key={r.id} value={r.id} className="admin-bg-surface">
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-white/[0.07]/80">
          <button
            type="button"
            onClick={() => handleSavePreset(side)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white bg-white/[0.06] hover:bg-white/[0.12] px-3 py-1.5 rounded-lg transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Simpan ke Preset Tim
          </button>

          <button
            type="button"
            onClick={() => {
              applyChanges();
              showToast('Data tim diperbarui ke OBS!');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 px-3.5 py-1.5 rounded-lg transition"
          >
            <Check className="w-3.5 h-3.5" />
            Update ke OBS
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-emerald-600 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2">
          <Check className="w-4 h-4" />
          {toast}
        </div>
      )}

      {/* Info Turnamen & Format Series */}
      <div className="admin-bg-surface border border-white/[0.07] rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <h2 className="font-bold text-white text-sm uppercase tracking-wider">
              Informasi Turnamen & Match
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              emit('draft:swapSides');
              showToast('Posisi Blue Side & Red Side berhasil ditukar!');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 px-3.5 py-2 rounded-xl border border-white/[0.12] transition"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-amber-400" />
            Tukar Side (Blue ↔ Red)
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Nama Turnamen
            </label>
            <input
              type="text"
              value={matchForm.tournamentName || ''}
              onChange={(e) =>
                setMatchForm({ ...matchForm, tournamentName: e.target.value })
              }
              onBlur={() => applyChanges()}
              placeholder="Contoh: MLBB COMMUNITY CUP"
              className="w-full bg-black/40 border border-white/[0.07] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Judul Babak / Game
            </label>
            <input
              type="text"
              value={matchForm.matchLabel || ''}
              onChange={(e) =>
                setMatchForm({ ...matchForm, matchLabel: e.target.value })
              }
              onBlur={() => applyChanges()}
              placeholder="Contoh: GRAND FINAL • GAME 1"
              className="w-full bg-black/40 border border-white/[0.07] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Format Series (Best Of)
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[1, 3, 5, 7].map((bo) => (
                <button
                  key={bo}
                  type="button"
                  onClick={() => {
                    const next = { ...matchForm, bestOf: bo };
                    setMatchForm(next);
                    applyChanges(next, blueForm, redForm);
                  }}
                  className={`py-2 rounded-lg text-xs font-bold border transition ${
                    Number(matchForm.bestOf) === bo
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                      : 'bg-black/40 border-white/[0.07] text-slate-400 hover:text-white'
                  }`}
                >
                  BO{bo}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Blue & Red Team Editors */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {renderTeamEditor('blue', blueForm, setBlueForm, state.theme.blueColor)}
        {renderTeamEditor('red', redForm, setRedForm, state.theme.redColor)}
      </div>

      {/* Saved Team Presets List */}
      <div className="admin-bg-surface border border-white/[0.07] rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Users className="w-4 h-4 text-blue-400" />
          <h3 className="font-bold text-white text-sm uppercase tracking-wider">
            Daftar Preset Tim Tersimpan ({savedTeams.length})
          </h3>
        </div>
        {savedTeams.length === 0 ? (
          <p className="text-xs text-slate-500">
            Belum ada preset tim tersimpan. Isi data tim di atas lalu klik "Simpan ke Preset Tim".
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {savedTeams.map((team) => (
              <div
                key={team.id}
                className="bg-black/40 border border-white/[0.07] rounded-xl p-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {team.logo ? (
                    <img
                      src={team.logo}
                      alt={team.name}
                      className="w-9 h-9 rounded-lg object-contain bg-slate-900 p-1 shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-lg bg-slate-900 border border-white/[0.07] flex items-center justify-center text-xs font-bold text-slate-300 shrink-0">
                      {team.shortName}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      {team.name}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {team.players.join(', ')}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleLoadPreset('blue', team.id)}
                    className="px-2 py-1 rounded bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 text-[10px] font-bold"
                    title="Pakai di Blue Side"
                  >
                    BLUE
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLoadPreset('red', team.id)}
                    className="px-2 py-1 rounded bg-rose-600/20 text-rose-400 hover:bg-rose-600/30 text-[10px] font-bold"
                    title="Pakai di Red Side"
                  >
                    RED
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePreset(team.id)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 transition"
                    title="Hapus Preset"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

