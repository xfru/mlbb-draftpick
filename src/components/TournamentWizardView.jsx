import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  Upload,
  Globe,
  Lock
} from 'lucide-react';
import {
  BR_POINT_PRESETS,
  GAME_PRESETS,
  createDefaultBrRounds,
  createDefaultParticipants,
  resolveTournamentGame,
  slugify
} from '../../shared/tournamentEngine.js';
import RouletteDrawPanel from './RouletteDrawPanel.jsx';
import { useConfirm } from './ConfirmDialog.jsx';
import { adminFetch } from '../utils/adminAuth.js';
import ExcelSyncBar from './ExcelSyncBar.jsx';
import { getRoleDisplayIndices } from './RoleIcon.jsx';

const ROLES = ['exp', 'jungle', 'mid', 'roam', 'gold'];

export default function TournamentWizardView({
  tournament,
  state,
  emit,
  onBackToHub,
  onFinishWizard
}) {
  const [step, setStep] = useState(tournament?.wizardStep || 1);
  const [expandedTeamId, setExpandedTeamId] = useState(null);
  const [bulkText, setBulkText] = useState('');
  const [showBulk, setShowBulk] = useState(false);
  const confirm = useConfirm();

  if (!tournament) return null;

  const config = tournament.config || {};
  const participants = tournament.participants || [];
  const gameId = resolveTournamentGame(tournament);
  const gameMeta = GAME_PRESETS[gameId] || GAME_PRESETS.mlbb;
  const isBattleRoyale =
    tournament.format === 'battle-royale' || gameId === 'freefire' || gameId === 'pubgm';
  const brPreset = tournament.brPreset === 'pubgm' || gameId === 'pubgm' ? 'pubgm' : 'ff';
  const brPresetCfg = BR_POINT_PRESETS[brPreset] || BR_POINT_PRESETS.ff;
  const brRoundsCount = Array.isArray(tournament.brRounds) && tournament.brRounds.length > 0
    ? tournament.brRounds.length
    : 4;

  const savePatch = (patch) => {
    emit('tournaments:update', {
      id: tournament.id,
      ...patch
    });
  };

  const updateConfig = (cfgPatch) => {
    savePatch({
      config: { ...config, ...cfgPatch }
    });
  };

  const handleTeamCountChange = (nextCount) => {
    const n = Math.max(2, Math.min(64, Number(nextCount) || 2));
    if (n === participants.length) return;
    let nextList = [...participants];
    if (n > nextList.length) {
      const extra = createDefaultParticipants(n).slice(nextList.length);
      nextList = [...nextList, ...extra];
    } else {
      nextList = nextList.slice(0, n);
    }
    savePatch({ participants: nextList });
  };

  const updateTeam = (teamId, patch) => {
    const nextList = participants.map((t) =>
      t.id === teamId ? { ...t, ...patch } : t
    );
    savePatch({ participants: nextList });
  };

  const handleLogoUpload = async (teamId, file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await adminFetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (data.url) {
        if (teamId === '__TOURNAMENT__') {
          savePatch({ logo: data.url });
        } else {
          updateTeam(teamId, { logo: data.url });
        }
      }
    } catch {}
  };

  const handlePlayerPhotoUpload = async (team, playerIdx, file) => {
    if (!file || !team) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await adminFetch('/api/upload-photo', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok && data?.url) {
        const nextPhotos = Array.isArray(team.playerPhotos)
          ? [...team.playerPhotos]
          : ['', '', '', '', ''];
        while (nextPhotos.length < 5) nextPhotos.push('');
        nextPhotos[playerIdx] = data.url;
        updateTeam(team.id, { playerPhotos: nextPhotos });
      } else {
        window.alert(data?.error || 'Gagal upload foto roster. Pastikan format JPG/PNG/WEBP (maks 15MB).');
      }
    } catch {
      window.alert('Gagal upload foto roster ke server.');
    }
  };

  const clearPlayerPhoto = (team, playerIdx) => {
    if (!team) return;
    const nextPhotos = Array.isArray(team.playerPhotos)
      ? [...team.playerPhotos]
      : ['', '', '', '', ''];
    while (nextPhotos.length < 5) nextPhotos.push('');
    nextPhotos[playerIdx] = '';
    updateTeam(team.id, { playerPhotos: nextPhotos });
  };

  const handleBulkImport = async () => {
    const lines = bulkText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    const ok = await confirm({
      title: `Terapkan & Simpan ${lines.length} Tim?`,
      message: 'Daftar tim saat ini akan diganti dengan daftar tim baru dari teks yang Anda masukkan.',
      confirmText: 'Ya, Terapkan Tim',
      variant: 'save'
    });
    if (!ok) return;
    const imported = lines.map((line, idx) => {
      const parts = line.split('|').map((s) => s.trim());
      const name = parts[0] || `TIM ${String(idx + 1).padStart(2, '0')}`;
      const players =
        parts.length >= 6
          ? parts.slice(1, 6)
          : ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5'];
      return {
        id: `t-${idx + 1}-${Date.now().toString(36)}`,
        name,
        shortName:
          name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || `T${idx + 1}`,
        logo: '',
        players,
        roles: [...ROLES]
      };
    });
    savePatch({ participants: imported });
    setBulkText('');
    setShowBulk(false);
  };

  const handleBrRoundCountChange = (nextCount) => {
    const n = Math.max(1, Math.min(12, Number(nextCount) || 4));
    const freshRounds = createDefaultBrRounds(participants, n, brPreset);
    savePatch({ brRounds: freshRounds });
  };

  const handleBrPresetChange = (nextPreset) => {
    const nextGame = nextPreset === 'pubgm' ? 'pubgm' : 'freefire';
    const nextMeta = GAME_PRESETS[nextGame];
    const freshRounds = createDefaultBrRounds(participants, brRoundsCount, nextPreset);
    savePatch({
      game: nextGame,
      format: 'battle-royale',
      brPreset: nextPreset,
      subtitle: nextMeta.subtitle,
      brRounds: freshRounds
    });
  };

  const goStep = (nextStep) => {
    setStep(nextStep);
    savePatch({
      wizardStep: nextStep,
      status: nextStep === 3 && !isBattleRoyale ? 'draw' : tournament.status
    });
  };

  const steps = isBattleRoyale
    ? [
        { id: 1, title: `01 SETUP ${gameMeta.shortLabel}` },
        { id: 2, title: '02 DAFTAR SQUAD' }
      ]
    : [
        { id: 1, title: '01 FORMAT MLBB' },
        { id: 2, title: '02 TIM & ROSTER' },
        { id: 3, title: '03 UNDIAN ROULETTE' }
      ];

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header + Stepper */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/[0.09]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToHub}
            className="p-2 rounded-[12px] bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.09] text-white/70 hover:text-[#f3f3f1]"
            title="Kembali ke Daftar Turnamen"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <div>
            <div className="f-eyebrow">
              SETUP KHUSUS {gameMeta.shortLabel}
            </div>
            <h1 className="text-xl font-semibold tracking-[-0.02em] text-[#f3f3f1]">
              {tournament.name}
            </h1>
          </div>
        </div>

        {/* Minimalist 3-Step Pill Bar */}
        <div className="admin-steps flex items-center gap-1 p-1 rounded-lg border border-white/15 bg-white/[0.03] max-w-full overflow-x-auto">
          {steps.map((s) => {
            const active = step === s.id;
            const done = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                aria-current={active ? 'step' : undefined}
                onClick={() => goStep(s.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-white/[0.12] text-white font-semibold'
                    : done
                      ? 'text-[#4be392] hover:bg-white/[0.06]'
                      : 'text-white/55 hover:text-white'
                }`}
              >
                {done && <Check className="w-3 h-3" />}
                <span>{s.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP 1: INFO & CUSTOM FORMAT */}
      {step === 1 && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Identitas Turnamen */}
            <div className="admin-card admin-bg-surface border border-white/[0.09] rounded-[18px] p-6 space-y-5">
              <div className="f-eyebrow">IDENTITAS & PRIVASI</div>

              <div className="space-y-1.5">
                <label className="text-xs text-white/70">Nama Turnamen</label>
                <input
                  type="text"
                  value={tournament.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    savePatch({ name, slug: slugify(name) });
                  }}
                  className="f-input w-full px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-white/70">Link Publik Turnamen</label>
                <div className="flex items-center rounded-[12px] admin-bg-canvas border border-white/[0.09] overflow-hidden">
                  <span className="px-3 py-2 font-mono text-xs text-white/45 admin-bg-surface border-r border-white/[0.09]">
                    /t/
                  </span>
                  <input
                    type="text"
                    value={tournament.slug}
                    onChange={(e) => savePatch({ slug: slugify(e.target.value) })}
                    className="flex-1 px-3 py-2 bg-transparent font-mono text-xs text-[#f3f3f1] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-white/70">Subjudul / Musim</label>
                <input
                  type="text"
                  value={tournament.subtitle || ''}
                  onChange={(e) => savePatch({ subtitle: e.target.value })}
                  placeholder="MOBILE LEGENDS: BANG BANG"
                  className="f-input w-full px-3 py-2 text-xs placeholder:text-white/45"
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/[0.09]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-[12px] admin-bg-canvas border border-white/[0.09] flex items-center justify-center p-1.5">
                    {tournament.logo ? (
                      <img src={tournament.logo} alt="" className="w-full h-full object-contain" />
                    ) : (
                      <Upload className="w-4 h-4 text-white/45" />
                    )}
                  </div>
                  <label className="f-btn-dark px-3 py-1.5 text-xs cursor-pointer">
                    Upload Logo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleLogoUpload('__TOURNAMENT__', e.target.files?.[0])}
                    />
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    savePatch({
                      visibility: tournament.visibility === 'public' ? 'private' : 'public'
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] admin-bg-canvas border border-white/[0.09] hover:border-[#d4b675]/50 font-mono text-[11px] uppercase tracking-[0.06em]"
                  style={{
                    color: tournament.visibility === 'public' ? '#25c471' : '#8a8380'
                  }}
                >
                  {tournament.visibility === 'public' ? (
                    <>
                      <Globe className="w-3.5 h-3.5" /> PUBLIC
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" /> PRIVATE
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Format Turnamen — Terpisah Otomatis untuk Battle Royale (Free Fire / PUBG) vs MLBB */}
            {isBattleRoyale ? (
              <div className="admin-card admin-bg-surface border border-amber-400/25 rounded-[18px] p-6 space-y-5">
                <div className="f-eyebrow text-amber-300">
                  SETUP FORMAT {gameMeta.shortLabel} (BATTLE ROYALE)
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-white/70">Sistem Poin Resmi</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'ff', label: 'Free Fire Official', sub: 'Booyah 12pt · Kill 1pt' },
                      { id: 'pubgm', label: 'PUBG Mobile Official', sub: 'WWCD 10pt · Kill 1pt' }
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleBrPresetChange(opt.id)}
                        className={`p-3 rounded-xl border text-left transition ${
                          brPreset === opt.id
                            ? 'bg-amber-400/15 border-amber-400/60 text-white'
                            : 'admin-bg-canvas border-white/10 text-white/65 hover:border-white/25'
                        }`}
                      >
                        <div className="text-xs font-semibold">{opt.label}</div>
                        <div className="text-[10.5px] text-white/50 mt-0.5">{opt.sub}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs text-white/70">Jumlah Squad (Lobby)</label>
                    <input
                      type="number"
                      min={2}
                      max={64}
                      value={participants.length}
                      onChange={(e) => handleTeamCountChange(e.target.value)}
                      className="f-input w-full px-3 py-2 font-mono text-sm"
                    />
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {[12, 16, 18, 24].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => handleTeamCountChange(n)}
                          className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                            participants.length === n
                              ? 'bg-amber-400/20 border-amber-400/60 text-amber-300'
                              : 'bg-white/[0.04] border-white/10 text-white/55 hover:text-white'
                          }`}
                        >
                          {n} Tim
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs text-white/70">Jumlah Match / Round</label>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={brRoundsCount}
                      onChange={(e) => handleBrRoundCountChange(e.target.value)}
                      className="f-input w-full px-3 py-2 font-mono text-sm"
                    />
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {[4, 5, 6, 8].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => handleBrRoundCountChange(n)}
                          className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                            brRoundsCount === n
                              ? 'bg-amber-400/20 border-amber-400/60 text-amber-300'
                              : 'bg-white/[0.04] border-white/10 text-white/55 hover:text-white'
                          }`}
                        >
                          {n} Match
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl admin-bg-canvas border border-white/[0.08] space-y-1.5 text-[11px] text-white/65">
                  <div className="font-semibold text-white/85">
                    Skema Poin Aktif ({brPresetCfg.label}):
                  </div>
                  <div className="font-mono text-[10.5px] text-amber-300/90">
                    Rank #1 = {brPresetCfg.placement[1]}pt · #2 = {brPresetCfg.placement[2]}pt · #3 = {brPresetCfg.placement[3]}pt · #4 = {brPresetCfg.placement[4]}pt · Kill = +{brPresetCfg.killPoint}pt
                  </div>
                  <div className="text-[10.5px] text-white/45">
                    Overlay &amp; Stream Deck turnamen ini otomatis fokus ke mode {gameMeta.label} (Klasemen BR, Booyah/WWCD, Caster, Sponsor &amp; Giveaway).
                  </div>
                </div>
              </div>
            ) : (
            <div className="admin-card admin-bg-surface border border-white/[0.09] rounded-[18px] p-6 space-y-5">
              <div className="f-eyebrow">FORMAT TURNAMEN MLBB (CUSTOM PENUH)</div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs text-white/70">Jumlah Tim</label>
                  <input
                    type="number"
                    min={2}
                    max={64}
                    value={participants.length}
                    onChange={(e) => handleTeamCountChange(e.target.value)}
                    className="f-input w-full px-3 py-2 font-mono text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-white/70">Ukuran Playoff</label>
                  <select
                    value={config.playoffSize || 8}
                    onChange={(e) => updateConfig({ playoffSize: Number(e.target.value) })}
                    className="f-input w-full px-3 py-2 text-xs"
                  >
                    <option value={4}>4 Tim Playoff</option>
                    <option value={8}>8 Tim Playoff</option>
                  </select>
                </div>
              </div>

              <div className="p-4 rounded-[12px] admin-bg-canvas border border-white/[0.09] space-y-3.5">
                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="text-xs text-[#f3f3f1]">Gunakan Babak Grup (Group Stage)</div>
                    <div className="text-[11px] text-white/45">
                      Matikan untuk langsung sistem gugur (Knockout)
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.enableGroupStage !== false}
                    onChange={(e) => updateConfig({ enableGroupStage: e.target.checked })}
                    className="w-4 h-4 accent-[#25c471]"
                  />
                </label>

                {config.enableGroupStage !== false && (
                  <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/[0.09]">
                    <div className="space-y-1">
                      <label className="font-mono text-[10px] uppercase text-white/45">
                        Jumlah Grup
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={config.groupCount || 6}
                        onChange={(e) => updateConfig({ groupCount: Number(e.target.value) })}
                        className="f-input w-full px-2.5 py-1.5 font-mono text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-mono text-[10px] uppercase text-white/45">
                        BO Group Stage
                      </label>
                      <select
                        value={config.groupBestOf || 3}
                        onChange={(e) => updateConfig({ groupBestOf: Number(e.target.value) })}
                        className="f-input w-full px-2.5 py-1.5 font-mono text-xs"
                      >
                        <option value={1}>BO1</option>
                        <option value={2}>BO2</option>
                        <option value={3}>BO3</option>
                      </select>
                    </div>

                    <label className="col-span-2 flex items-center justify-between pt-1 cursor-pointer">
                      <span className="text-xs text-white/70">
                        Aktifkan Kualifikasi Runner-Up (Play-In)
                      </span>
                      <input
                        type="checkbox"
                        checked={Boolean(config.enableRunnerUpQual)}
                        onChange={(e) => updateConfig({ enableRunnerUpQual: e.target.checked })}
                        className="w-4 h-4 accent-[#25c471]"
                      />
                    </label>

                    {config.enableRunnerUpQual && (
                      <div className="col-span-2 flex items-center justify-between gap-3">
                        <span className="font-mono text-[10px] uppercase text-white/45">
                          Jumlah Grup Runner-Up
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={4}
                          value={config.qualGroupCount || 2}
                          onChange={(e) => updateConfig({ qualGroupCount: Number(e.target.value) })}
                          className="f-input w-20 px-2.5 py-1 font-mono text-xs text-center"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-mono text-[10px] uppercase text-white/45">
                    Sistem Playoff
                  </label>
                  <select
                    value={config.playoffFormat || 'double'}
                    onChange={(e) => updateConfig({ playoffFormat: e.target.value })}
                    className="f-input w-full px-2.5 py-1.5 text-xs"
                  >
                    <option value="double">Upper & Lower</option>
                    <option value="single">Single Elim</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-mono text-[10px] uppercase text-white/45">
                    BO Playoff
                  </label>
                  <select
                    value={config.playoffBestOf || 3}
                    onChange={(e) => updateConfig({ playoffBestOf: Number(e.target.value) })}
                    className="f-input w-full px-2.5 py-1.5 font-mono text-xs"
                  >
                    <option value={1}>BO1</option>
                    <option value={3}>BO3</option>
                    <option value={5}>BO5</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-mono text-[10px] uppercase text-white/45">
                    BO Grand Final
                  </label>
                  <select
                    value={config.grandFinalBestOf || 5}
                    onChange={(e) => updateConfig({ grandFinalBestOf: Number(e.target.value) })}
                    className="f-input w-full px-2.5 py-1.5 font-mono text-xs"
                  >
                    <option value={3}>BO3</option>
                    <option value={5}>BO5</option>
                    <option value={7}>BO7</option>
                  </select>
                </div>
              </div>
            </div>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => goStep(2)}
              className="f-btn-light inline-flex items-center gap-2 px-5 py-2.5 text-xs"
            >
              Lanjut: Daftar Tim & Roster
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: DAFTAR TIM & ROSTER */}
      {step === 2 && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="f-eyebrow">SINGLE SOURCE OF TRUTH</div>
              <h2 className="text-base font-normal text-[#f3f3f1] mt-0.5">
                Daftar Tim & Roster ({participants.length} Tim)
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowBulk((v) => !v)}
                className="f-btn-dark px-3 py-1.5 text-xs"
              >
                Import Cepat (Paste)
              </button>
              <button
                type="button"
                onClick={() => handleTeamCountChange(participants.length + 1)}
                className="f-btn-light inline-flex items-center gap-1 px-3 py-1.5 text-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Tim
              </button>
            </div>
          </div>

          <ExcelSyncBar compact={true} />

          {showBulk && (
            <div className="admin-bg-surface border border-white/[0.09] rounded-[18px] p-4 space-y-3">
              <div className="text-xs text-white/70">
                1 baris = 1 tim. Opsional tambah roster dengan tanda{' '}
                <code className="text-[#f3f3f1]">|</code> (contoh:{' '}
                <code className="text-white/45">ONIC | Lutpiii | Kairi | Sanz | CW | Kiboy</code>)
              </div>
              <textarea
                rows={5}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={
                  'ONIC ESPORTS | Lutpiii | Kairi | Sanz | CW | Kiboy\nRRQ HOSHI | Dyrennn | Sutsujin | Rinz | Skylar | Idok'
                }
                className="f-input w-full p-3 font-mono text-xs placeholder:text-white/45"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBulk(false)}
                  className="f-btn-dark px-3 py-1.5 text-xs"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleBulkImport}
                  className="f-btn-light px-4 py-1.5 text-xs"
                >
                  Terapkan Daftar Tim
                </button>
              </div>
            </div>
          )}

          {/* Team List */}
          <div className="border border-white/[0.09] rounded-[18px] divide-y divide-white/[0.07] admin-bg-surface max-h-[540px] overflow-y-auto">
            {participants.map((team, idx) => {
              const isOpen = expandedTeamId === team.id;
              return (
                <div key={team.id}>
                  <div className="px-3.5 py-2.5 flex items-center gap-3">
                    <span className="font-mono text-[11px] text-white/45 w-6">
                      {String(idx + 1).padStart(2, '0')}
                    </span>

                    <label className="w-8 h-8 rounded-[12px] admin-bg-canvas border border-white/[0.09] flex items-center justify-center cursor-pointer overflow-hidden shrink-0">
                      {team.logo ? (
                        <img src={team.logo} alt="" className="w-full h-full object-contain p-0.5" />
                      ) : (
                        <Upload className="w-3.5 h-3.5 text-white/45" />
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleLogoUpload(team.id, e.target.files?.[0])}
                      />
                    </label>

                    <input
                      type="text"
                      value={team.name}
                      onChange={(e) => updateTeam(team.id, { name: e.target.value })}
                      className="f-input flex-1 px-2.5 py-1.5 text-xs"
                    />

                    <input
                      type="text"
                      value={team.shortName || ''}
                      onChange={(e) =>
                        updateTeam(team.id, {
                          shortName: e.target.value.toUpperCase().slice(0, 5)
                        })
                      }
                      placeholder="TAG"
                      className="f-input w-16 px-2 py-1.5 font-mono text-xs text-center uppercase"
                    />

                    <button
                      type="button"
                      onClick={() => setExpandedTeamId(isOpen ? null : team.id)}
                      className="f-btn-dark inline-flex items-center gap-1 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.06em]"
                    >
                      ROSTER
                      {isOpen ? (
                        <ChevronUp className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3 h-3" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (participants.length <= 2) return;
                        savePatch({
                          participants: participants.filter((p) => p.id !== team.id)
                        });
                      }}
                      className="p-1.5 rounded-[12px] text-white/45 hover:text-[#d4b675]"
                      title="Hapus Tim"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {isOpen && (
                    <div className="px-4 py-3 admin-bg-canvas border-t border-white/[0.09] grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                      {getRoleDisplayIndices(team.roles || ROLES).map((pi) => {
                        const pPhoto = Array.isArray(team.playerPhotos) ? team.playerPhotos[pi] || '' : '';
                        return (
                          <div key={pi} className="space-y-1.5 admin-bg-surface border border-white/[0.07] rounded-lg p-2">
                            <div className="relative aspect-[3/4] w-full rounded-md bg-black/60 border border-white/[0.08] overflow-hidden flex items-center justify-center">
                              {pPhoto ? (
                                <>
                                  <img
                                    src={pPhoto}
                                    alt={team.players?.[pi] || `Player ${pi + 1}`}
                                    className="w-full h-full object-cover object-top"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => clearPlayerPhoto(team, pi)}
                                    className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-black/80 hover:bg-rose-600 text-[9px] font-mono font-bold text-white transition"
                                    title="Hapus foto player"
                                  >
                                    ×
                                  </button>
                                </>
                              ) : (
                                <span className="font-mono text-[9px] text-white/35 text-center px-1">
                                  Foto Player {pi + 1}
                                </span>
                              )}
                            </div>

                            <label className="block w-full py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-center font-mono text-[9.5px] font-semibold text-[#d4b675] cursor-pointer transition">
                              {pPhoto ? 'Ganti Foto' : 'Upload Foto'}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  e.target.value = '';
                                  if (f) handlePlayerPhotoUpload(team, pi, f);
                                }}
                              />
                            </label>

                            {!isBattleRoyale ? (
                              <select
                                value={team.roles?.[pi] || ROLES[pi]}
                                onChange={(e) => {
                                  const nextRoles = [...(team.roles || ROLES)];
                                  nextRoles[pi] = e.target.value;
                                  updateTeam(team.id, { roles: nextRoles });
                                }}
                                className="f-input w-full px-2 py-1 font-mono text-[10px] uppercase text-white/70"
                              >
                                {ROLES.map((r) => (
                                  <option key={r} value={r}>
                                    {r.toUpperCase()}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <div className="font-mono text-[9.5px] uppercase text-amber-300/80 text-center py-0.5">
                                {pi < 4 ? `Squad Player ${pi + 1}` : 'Cadangan / Sub'}
                              </div>
                            )}
                            <input
                              type="text"
                              value={team.players?.[pi] || ''}
                              onChange={(e) => {
                                const nextPlayers = [...(team.players || [])];
                                nextPlayers[pi] = e.target.value;
                                updateTeam(team.id, { players: nextPlayers });
                              }}
                              placeholder={`Player ${pi + 1}`}
                              className="f-input w-full px-2 py-1 text-xs"
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => goStep(1)}
              className="f-btn-dark inline-flex items-center gap-1.5 px-4 py-2 text-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali ke Format
            </button>

            {isBattleRoyale ? (
              <button
                type="button"
                onClick={() => {
                  savePatch({ status: 'live', wizardStep: 2 });
                  onFinishWizard?.();
                }}
                className="f-btn-light inline-flex items-center gap-2 px-5 py-2.5 text-xs"
              >
                Selesai Setup &amp; Masuk Klasemen {gameMeta.shortLabel}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => goStep(3)}
                className="f-btn-light inline-flex items-center gap-2 px-5 py-2.5 text-xs"
              >
                Lanjut: Undian Roulette
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* STEP 3: UNDIAN ROULETTE (MLBB ONLY) */}
      {!isBattleRoyale && step === 3 && (
        <div className="space-y-5">
          <RouletteDrawPanel
            tournament={tournament}
            state={state}
            emit={emit}
            onSaveTournament={savePatch}
            onPublishComplete={onFinishWizard}
          />
          <div className="flex justify-start">
            <button
              type="button"
              onClick={() => goStep(2)}
              className="f-btn-dark inline-flex items-center gap-1.5 px-4 py-2 text-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali ke Daftar Tim
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
