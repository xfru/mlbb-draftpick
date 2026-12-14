import React, { useState } from 'react';
import {
  Settings2,
  Users,
  Trophy,
  Palette,
  ChevronRight,
  Plus,
  Trash2,
  Upload,
  ChevronDown,
  ChevronUp,
  Check,
  Radio,
  Database,
  Volume2
} from 'lucide-react';
import TournamentTab from './TournamentTab.jsx';
import CustomThemeTab from './CustomThemeTab.jsx';
import HeroManagerTab from './HeroManagerTab.jsx';
import BroadcastTab from './BroadcastTab.jsx';
import RoleIcon, { DEFAULT_PLAYER_ROLES, LANE_ROLES, getRoleDisplayIndices } from './RoleIcon.jsx';
import { adminFetch } from '../utils/adminAuth.js';

async function uploadFile(file) {
  const fd = new FormData();
  fd.append('file', file);
  const res = await adminFetch('/api/upload', { method: 'POST', body: fd });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Upload gagal');
  return data.url;
}

const SETUP_STEPS = [
  { id: 1, title: 'Info & Alur', desc: 'Format grup & playoff', icon: Settings2 },
  { id: 2, title: 'Tim & Roster', desc: '1 Database tunggal', icon: Users },
  { id: 3, title: 'Undian & Bagan', desc: 'Grup, Qual & Playoff', icon: Trophy },
  { id: 4, title: 'Tampilan & Hero', desc: 'Tema OBS, SFX & Hero', icon: Palette }
];

export default function SetupModeView({
  state,
  tournament,
  heroes,
  heroMap,
  clockOffset,
  emit,
  onEnterLiveMode
}) {
  const [step, setStep] = useState(1);
  const [step4Tab, setStep4Tab] = useState('theme'); // theme | sfx | heroes
  const [expandedTeamId, setExpandedTeamId] = useState(null);
  const [newTeamName, setNewTeamName] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [toast, setToast] = useState('');

  if (!tournament || !state) return null;

  const { config, participants } = tournament;

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2400);
  };

  const saveTournament = (patch) => {
    emit('tournament:save', { ...tournament, ...patch });
  };

  const updateConfig = (cfgPatch) => {
    saveTournament({ config: { ...config, ...cfgPatch } });
  };

  const handleBulkImport = () => {
    const lines = bulkText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      showToast('Masukkan minimal 2 nama tim (1 baris per tim)');
      return;
    }
    const next = lines.map((name, i) => ({
      id: `t-${Date.now()}-${i + 1}`,
      name,
      shortName: name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || `T${i + 1}`,
      logo: '',
      players: ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5'],
      roles: [...DEFAULT_PLAYER_ROLES]
    }));
    saveTournament({
      participants: next,
      groups: [],
      qualGroups: [],
      playoffMatches: []
    });
    setBulkText('');
    showToast(`${next.length} tim berhasil diimport!`);
  };

  const handleAddTeam = () => {
    if (!newTeamName.trim()) return;
    const name = newTeamName.trim();
    const id = `t-${Date.now()}`;
    saveTournament({
      participants: [
        ...participants,
        {
          id,
          name,
          shortName: name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'TIM',
          logo: '',
          players: ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5'],
          roles: [...DEFAULT_PLAYER_ROLES]
        }
      ]
    });
    setNewTeamName('');
    setExpandedTeamId(id);
  };

  const updateTeam = (teamId, patch) => {
    saveTournament({
      participants: participants.map((p) => (p.id === teamId ? { ...p, ...patch } : p))
    });
  };

  return (
    <div className="max-w-[1380px] mx-auto space-y-6 pb-12">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-emerald-600 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2">
          <Check className="w-4 h-4" />
          {toast}
        </div>
      )}

      {/* Clean 4-Step Linear Progress Header */}
      <div className="admin-bg-surface border border-white/[0.07] rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 flex-1">
          {SETUP_STEPS.map((s, idx) => {
            const Icon = s.icon;
            const active = step === s.id;
            const done = step > s.id;
            return (
              <React.Fragment key={s.id}>
                <button
                  type="button"
                  onClick={() => setStep(s.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-left transition ${
                    active
                      ? 'bg-[#d6bd7c] text-[#09090b]'
                      : 'bg-black/35 hover:bg-white/[0.05] text-stone-300 border border-white/[0.06]'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-extrabold shrink-0 ${
                      active
                        ? 'bg-[#09090b] text-[#d6bd7c]'
                        : done
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-white/[0.06] text-stone-400'
                    }`}
                  >
                    {done ? <Check className="w-3.5 h-3.5" /> : s.id}
                  </span>
                  <div className="leading-tight">
                    <div className="text-xs font-bold flex items-center gap-1.5">
                      <Icon className="w-3.5 h-3.5 hidden sm:inline" />
                      {s.title}
                    </div>
                    <div
                      className={`text-[10px] hidden md:block ${
                        active ? 'text-[#09090b]/70 font-medium' : 'text-stone-500'
                      }`}
                    >
                      {s.desc}
                    </div>
                  </div>
                </button>
                {idx < SETUP_STEPS.length - 1 && (
                  <ChevronRight className="w-4 h-4 text-stone-700 hidden sm:block" />
                )}
              </React.Fragment>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onEnterLiveMode}
          className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl shadow-lg shadow-emerald-600/20 transition"
        >
          <Radio className="w-3.5 h-3.5 animate-pulse" />
          <span>Masuk Mode Live Siaran</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* ================= STEP 1: INFO & ALUR TURNAMEN ================= */}
      {step === 1 && (
        <div className="max-w-3xl mx-auto admin-bg-surface border border-white/[0.07] rounded-2xl p-6 space-y-6">
          <div>
            <h2 className="text-base font-bold text-white">
              Langkah 1 — Info & Alur Turnamen
            </h2>
            <p className="text-xs text-stone-400 mt-1">
              Atur nama turnamen dan format pertandingan. Secara default sudah disetel sesuai alur <b>KG2 Clash</b> (26 Tim → 6 Grup → 2 Grup Runner-Up → 8 Tim Upper/Lower Playoff).
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                Nama Turnamen (tampil di OBS & Portal Publik)
              </label>
              <input
                type="text"
                value={state.match.tournamentName || ''}
                onChange={(e) =>
                  emit('match:update', {
                    match: { ...state.match, tournamentName: e.target.value }
                  })
                }
                placeholder="KG2 CLASH INTERNAL LEAGUE"
                className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#d6bd7c]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                  Jumlah Grup Group Stage
                </label>
                <select
                  value={config.groupCount}
                  onChange={(e) => updateConfig({ groupCount: Number(e.target.value) })}
                  className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs text-white"
                >
                  {[2, 4, 6, 8].map((n) => (
                    <option key={n} value={n} className="admin-bg-surface">
                      {n} Grup {n === 6 ? '(Default KG2)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                  Format Playoff Bracket
                </label>
                <select
                  value={config.playoffFormat}
                  onChange={(e) => updateConfig({ playoffFormat: e.target.value })}
                  className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs text-white"
                >
                  <option value="double" className="admin-bg-surface">
                    Double Elimination (Upper & Lower Bracket)
                  </option>
                  <option value="single" className="admin-bg-surface">
                    Single Elimination (Gugur Langsung)
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                  Jumlah Tim Lolos Playoff
                </label>
                <select
                  value={config.playoffSize}
                  onChange={(e) => updateConfig({ playoffSize: Number(e.target.value) })}
                  className="w-full bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs text-white"
                >
                  <option value={8} className="admin-bg-surface">8 Tim (Default KG2)</option>
                  <option value={4} className="admin-bg-surface">4 Tim</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                  Format Series Default (Group / Playoff / GF)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: 'groupBestOf', label: 'Grp' },
                    { key: 'playoffBestOf', label: 'PO' },
                    { key: 'grandFinalBestOf', label: 'GF' }
                  ].map((bo) => (
                    <select
                      key={bo.key}
                      value={config[bo.key] || 3}
                      onChange={(e) => updateConfig({ [bo.key]: Number(e.target.value) })}
                      className="bg-black/40 border border-white/[0.08] rounded-xl px-2 py-2.5 text-xs text-[#d6bd7c] font-bold"
                    >
                      {[1, 3, 5, 7].map((n) => (
                        <option key={n} value={n} className="admin-bg-surface">
                          {bo.label}: BO{n}
                        </option>
                      ))}
                    </select>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                updateConfig({ enableRunnerUpQual: !config.enableRunnerUpQual })
              }
              className="w-full bg-black/40 border border-white/[0.07] rounded-xl p-4 flex items-center justify-between text-left"
            >
              <div>
                <div className="text-xs font-bold text-white">
                  Aktifkan Babak Runner-Up Qualification ({config.qualGroupCount || 2} Grup)
                </div>
                <div className="text-[11px] text-stone-500 mt-0.5">
                  Runner-Up dari tiap grup diundi lagi ke 2 grup kualifikasi untuk merebut 2 tiket Playoff
                </div>
              </div>
              <div
                className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                  config.enableRunnerUpQual ? 'bg-[#d6bd7c]' : 'bg-white/10'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    config.enableRunnerUpQual ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </div>
            </button>
          </div>

          <div className="flex justify-end pt-2 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1.5 bg-[#d6bd7c] hover:bg-[#e5cf94] text-[#09090b] text-xs font-extrabold px-5 py-2.5 rounded-xl transition"
            >
              Lanjut: Daftar Tim & Roster ({participants.length} Tim)
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ================= STEP 2: DATABASE TIM & ROSTER TUNGGAL ================= */}
      {step === 2 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Quick Add & Bulk Import */}
          <div className="lg:col-span-4 space-y-4">
            <div className="admin-bg-surface border border-white/[0.07] rounded-2xl p-5 space-y-4">
              <div>
                <h2 className="text-sm font-bold text-white">
                  Database Tim Tunggal ({participants.length} Tim)
                </h2>
                <p className="text-[11px] text-stone-400 mt-1">
                  Cukup isi tim & 5 pemain di sini sekali saja — otomatis terpakai untuk Undian Grup, Playoff, Draft Pick, Match VS, dan Kamera OBS.
                </p>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddTeam()}
                  placeholder="Tambah 1 tim baru..."
                  className="flex-1 bg-black/40 border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#d6bd7c]"
                />
                <button
                  type="button"
                  onClick={handleAddTeam}
                  className="inline-flex items-center gap-1 bg-[#d6bd7c] hover:bg-[#e5cf94] text-[#09090b] text-xs font-extrabold px-3.5 py-2 rounded-xl"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah
                </button>
              </div>

              <div className="pt-3 border-t border-white/[0.06] space-y-2">
                <label className="block text-[11px] font-semibold text-stone-300">
                  Import Massal Cepat (1 baris = 1 nama tim):
                </label>
                <textarea
                  rows={6}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={'ONIC ESPORTS\nRRQ HOSHI\nEVOS GLORY\n... (paste 26 tim)'}
                  className="w-full bg-black/40 border border-white/[0.08] rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#d6bd7c]"
                />
                <button
                  type="button"
                  onClick={handleBulkImport}
                  className="w-full py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-white text-xs font-bold transition"
                >
                  Import & Ganti Daftar Tim
                </button>
              </div>

              <button
                type="button"
                onClick={() => setStep(3)}
                className="w-full py-2.5 rounded-xl bg-[#d6bd7c] hover:bg-[#e5cf94] text-[#09090b] text-xs font-extrabold flex items-center justify-center gap-1.5 transition"
              >
                Lanjut: Undian Grup & Bagan
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right: Unified Team + Expandable 5-Player Roster List */}
          <div className="lg:col-span-8 admin-bg-surface border border-white/[0.07] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-300">
                Klik "Roster" pada tim untuk edit 5 nama pemain & role
              </span>
              <span className="text-[11px] text-stone-500">
                Tersimpan otomatis
              </span>
            </div>

            <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
              {participants.map((team, idx) => {
                const isExpanded = expandedTeamId === team.id;
                const players = team.players || ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5'];
                const roles = team.roles || DEFAULT_PLAYER_ROLES;

                return (
                  <div
                    key={team.id}
                    className="bg-black/35 border border-white/[0.07] rounded-xl overflow-hidden"
                  >
                    <div className="p-2.5 flex items-center gap-2.5">
                      <span className="text-[10px] font-bold text-stone-500 w-5 text-center">
                        {idx + 1}
                      </span>

                      <label className="w-9 h-9 rounded-lg bg-[#18181c] border border-white/[0.08] flex items-center justify-center overflow-hidden cursor-pointer shrink-0">
                        {team.logo ? (
                          <img
                            src={team.logo}
                            alt=""
                            className="w-full h-full object-contain p-0.5"
                          />
                        ) : (
                          <Upload className="w-3.5 h-3.5 text-stone-500" />
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const url = await uploadFile(file);
                            updateTeam(team.id, { logo: url });
                          }}
                        />
                      </label>

                      <input
                        type="text"
                        value={team.name}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateTeam(team.id, {
                            name: val,
                            shortName:
                              val.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() ||
                              team.shortName
                          });
                        }}
                        className="flex-1 min-w-0 bg-transparent text-xs font-bold text-white focus:outline-none focus:bg-white/[0.05] rounded px-2 py-1"
                      />

                      <input
                        type="text"
                        maxLength={5}
                        value={team.shortName || ''}
                        onChange={(e) =>
                          updateTeam(team.id, {
                            shortName: e.target.value.toUpperCase()
                          })
                        }
                        className="w-16 bg-black/40 border border-white/[0.06] rounded-lg px-2 py-1 text-center text-[11px] font-bold text-[#d6bd7c] uppercase"
                        title="Singkatan Tim"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedTeamId(isExpanded ? null : team.id)
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition shrink-0 ${
                          isExpanded
                            ? 'bg-[#d6bd7c] text-[#09090b]'
                            : 'bg-white/[0.05] hover:bg-white/[0.1] text-stone-300'
                        }`}
                      >
                        <span>Roster (5)</span>
                        {isExpanded ? (
                          <ChevronUp className="w-3 h-3" />
                        ) : (
                          <ChevronDown className="w-3 h-3" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          saveTournament({
                            participants: participants.filter((p) => p.id !== team.id)
                          })
                        }
                        className="p-1.5 text-stone-600 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Expandable 5-Player Roster & Lane Role Editor */}
                    {isExpanded && (
                      <div className="px-4 pb-3.5 pt-2 border-t border-white/[0.06] bg-black/25 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {getRoleDisplayIndices(roles).map((pIdx) => {
                          const rId = roles[pIdx] || DEFAULT_PLAYER_ROLES[pIdx];
                          return (
                            <div key={pIdx} className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-lg bg-[#16161a] border border-white/[0.07] flex items-center justify-center text-[#d6bd7c] shrink-0">
                                <RoleIcon role={rId} className="w-3.5 h-3.5" />
                              </div>
                              <input
                                type="text"
                                value={players[pIdx] || ''}
                                onChange={(e) => {
                                  const nextP = [...players];
                                  nextP[pIdx] = e.target.value;
                                  updateTeam(team.id, { players: nextP });
                                }}
                                placeholder={`Player ${pIdx + 1}`}
                                className="flex-1 bg-black/50 border border-white/[0.07] rounded-lg px-2.5 py-1 text-xs text-white"
                              />
                              <select
                                value={rId}
                                onChange={(e) => {
                                  const nextR = [...roles];
                                  nextR[pIdx] = e.target.value;
                                  updateTeam(team.id, { roles: nextR });
                                }}
                                className="bg-black/50 border border-white/[0.07] rounded-lg px-2 py-1 text-[11px] font-semibold text-[#d6bd7c]"
                              >
                                {LANE_ROLES.map((lr) => (
                                  <option key={lr.id} value={lr.id} className="admin-bg-surface">
                                    {lr.short}
                                  </option>
                                ))}
                              </select>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================= STEP 3: UNDIAN GRUP & BAGAN ================= */}
      {step === 3 && (
        <TournamentTab
          tournament={tournament}
          emit={emit}
          hideSetupTab={true}
          onSendMatchToDraft={onEnterLiveMode}
        />
      )}

      {/* ================= STEP 4: TAMPILAN OBS, SFX & HERO ================= */}
      {step === 4 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5 admin-bg-surface border border-white/[0.07] p-1 rounded-xl w-fit">
            {[
              { id: 'theme', label: 'Template Draft, Warna & Logo', icon: Palette },
              { id: 'sfx', label: 'Header In-Game, Kamera & SFX', icon: Volume2 },
              { id: 'heroes', label: `Database Hero (${heroes.length})`, icon: Database }
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStep4Tab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                    step4Tab === t.id
                      ? 'bg-[#d6bd7c] text-[#09090b] font-bold'
                      : 'text-stone-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {step4Tab === 'theme' && (
            <CustomThemeTab
              state={state}
              heroMap={heroMap}
              clockOffset={clockOffset}
              emit={emit}
            />
          )}
          {step4Tab === 'sfx' && (
            <BroadcastTab
              state={state}
              heroMap={heroMap}
              clockOffset={clockOffset}
              emit={emit}
            />
          )}
          {step4Tab === 'heroes' && <HeroManagerTab heroes={heroes} />}
        </div>
      )}
    </div>
  );
}

