import React, { useMemo, useState } from 'react';
import {
  Plus,
  Trophy,
  Globe,
  Lock,
  Copy,
  Check,
  Radio,
  Trash2,
  ArrowUpRight,
  ExternalLink,
  Search,
  Settings2,
  Swords,
  Flame,
  Crosshair,
  X
} from 'lucide-react';
import { useDraft } from '../context/DraftContext.jsx';
import { useConfirm } from './ConfirmDialog.jsx';
import { GAME_PRESETS, resolveTournamentGame } from '../../shared/tournamentEngine.js';

const statusLabels = { setup: 'Setup', draw: 'Undian grup', live: 'Berlangsung', completed: 'Selesai' };

const GAME_OPTIONS = [
  {
    ...GAME_PRESETS.mlbb,
    icon: Swords,
    badgeClass: 'bg-[#25c471]/15 border-[#25c471]/40 text-[#4be392]'
  },
  {
    ...GAME_PRESETS.freefire,
    icon: Flame,
    badgeClass: 'bg-amber-500/15 border-amber-500/40 text-amber-300'
  },
  {
    ...GAME_PRESETS.pubgm,
    icon: Crosshair,
    badgeClass: 'bg-sky-500/15 border-sky-500/40 text-sky-300'
  }
];

export default function TournamentHubView({
  onCreateNew,
  onOpenTournament,
  onOpenStreamDeck,
  onOpenGlobalSettings
}) {
  const { tournamentsList, activeTournamentId, emit } = useDraft();
  const confirm = useConfirm();
  const [query, setQuery] = useState('');
  const [gameFilter, setGameFilter] = useState('all'); // 'all' | 'mlbb' | 'freefire' | 'pubgm'
  const [showGamePicker, setShowGamePicker] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tournamentsList.filter((t) => {
      const g = resolveTournamentGame(t);
      if (gameFilter !== 'all' && g !== gameFilter) return false;
      if (!q) return true;
      return (
        (t.name || '').toLowerCase().includes(q) ||
        (t.slug || '').toLowerCase().includes(q)
      );
    });
  }, [tournamentsList, query, gameFilter]);

  const copyPublicLink = (t) => {
    const url = `${window.location.origin}/t/${t.slug}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedId(t.id);
    setTimeout(() => setCopiedId((cur) => (cur === t.id ? null : cur)), 1800);
  };

  const toggleVisibility = (e, t) => {
    e.stopPropagation();
    const next = t.visibility === 'public' ? 'private' : 'public';
    emit('tournaments:update', { id: t.id, visibility: next });
  };

  const handleDelete = async (e, t) => {
    e.stopPropagation();
    const ok = await confirm({
      title: `Hapus Turnamen "${t.name}"?`,
      message: 'Data tim, grup, skor, dan bagan turnamen ini akan dihapus secara permanen.',
      confirmText: 'Ya, Hapus Permanen',
      variant: 'danger'
    });
    if (!ok) return;
    emit('tournaments:delete', { id: t.id });
  };

  return (
    <div className="admin-hub max-w-[1220px] mx-auto px-5 sm:px-8 py-6 sm:py-8 space-y-6">
      {/* Minimalist Studio Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-white">Turnamen</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGamePicker(true)}
            className="admin-primary-button inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Buat Turnamen Baru
          </button>
        </div>
      </div>

      {/* Game Filter Pills + Search & Public Portal Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg admin-bg-surface border border-white/[0.08]">
            {[
              { id: 'all', label: `Semua (${tournamentsList.length})` },
              {
                id: 'mlbb',
                label: `MLBB (${tournamentsList.filter((t) => resolveTournamentGame(t) === 'mlbb').length})`
              },
              {
                id: 'freefire',
                label: `Free Fire (${tournamentsList.filter((t) => resolveTournamentGame(t) === 'freefire').length})`
              },
              {
                id: 'pubgm',
                label: `PUBG Mobile (${tournamentsList.filter((t) => resolveTournamentGame(t) === 'pubgm').length})`
              }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setGameFilter(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
                  gameFilter === tab.id
                    ? 'bg-white/[0.12] text-white'
                    : 'text-white/55 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari kompetisi atau slug..."
              className="w-full pl-9 pr-4 py-2 rounded-lg admin-bg-surface border border-white/[0.09] text-sm text-white placeholder:text-white/35 focus:outline-none"
            />
          </div>
        </div>

        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-xs text-white/55 hover:text-white transition-colors"
        >
          <Globe className="w-3.5 h-3.5" />
          Halaman publik
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {/* Competition Cards Grid */}
      {filtered.length === 0 ? (
        <div className="admin-card border border-white/[0.08] rounded-xl py-16 text-center space-y-4 admin-bg-surface">
          <Trophy className="w-7 h-7 text-[#d4b675] mx-auto" />
          <div className="text-sm text-white">Belum ada turnamen ditemukan</div>
          <button
            type="button"
            onClick={() => setShowGamePicker(true)}
            className="admin-primary-button inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Buat Turnamen Baru
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((t) => {
            const status = statusLabels[t.status] || statusLabels.setup;
            const isPublic = t.visibility === 'public';
            const isActive = t.id === activeTournamentId;
            const gameId = resolveTournamentGame(t);
            const gameMeta = GAME_OPTIONS.find((g) => g.id === gameId) || GAME_OPTIONS[0];
            const isBr = gameId === 'freefire' || gameId === 'pubgm';

            return (
              <div
                key={t.id}
                onClick={() => onOpenTournament(t)}
                className={`admin-card admin-tournament-card group cursor-pointer rounded-xl p-5 flex flex-col justify-between gap-4 border transition-all admin-bg-surface ${
                  isActive
                    ? 'border-sky-400/45'
                    : 'border-white/[0.08] hover:border-white/[0.22]'
                }`}
              >
                <div className="space-y-4">
                  {/* Tournament logo and status */}
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className="admin-tournament-crest relative w-11 h-11 rounded-lg flex items-center justify-center p-2 shrink-0 border border-white/15"
                    >
                      <img
                        src={t.logo || '/brand/kg2-emblem.png'}
                        alt=""
                        className="w-7 h-7 object-contain"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-mono text-[9.5px] font-bold uppercase ${gameMeta.badgeClass}`}
                      >
                        {gameMeta.shortLabel}
                      </span>
                      {t.isOnStream && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-400/10 border border-sky-400/40 text-[10px] font-medium text-sky-400">
                          <Radio className="w-2.5 h-2.5" />
                          LIVE
                        </span>
                      )}
                      <span className="admin-caption">
                        {status}
                      </span>
                    </div>
                  </div>

                  {/* Title & Slug */}
                  <div>
                    <h3 className="text-base font-semibold tracking-[-0.015em] text-white transition-colors line-clamp-1">
                      {t.name}
                    </h3>
                    <div className="font-mono text-[11px] text-white/45 truncate mt-0.5">
                      /t/{t.slug}
                    </div>
                  </div>

                  {/* Metric Pills */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] text-white/65">
                      <strong className="text-white font-medium">{t.teamCount}</strong> {isBr ? 'Squad' : 'Tim'}
                    </span>
                    <span className="text-[11px] text-white/65">
                      {isBr
                        ? `${t.brRoundCount || 4} Match BR`
                        : t.enableGroupStage
                          ? `${t.groupCount} Grup`
                          : 'Knockout'}
                    </span>
                    {t.totalMatches > 0 && (
                      <span className="text-[11px] text-white/65">
                        {t.completedMatches}/{t.totalMatches} Selesai
                      </span>
                    )}
                  </div>
                </div>

                {/* Footer Controls */}
                <div className="pt-4 border-t border-white/[0.08] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={(e) => toggleVisibility(e, t)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10.5px] border transition-colors ${
                        isPublic
                        ? 'bg-white/[0.08] border-white/20 text-white/80'
                          : 'bg-white/[0.04] border-white/15 text-white/55 hover:text-white'
                      }`}
                    >
                      {isPublic ? (
                        <>
                          <Globe className="w-3 h-3" /> Public
                        </>
                      ) : (
                        <>
                          <Lock className="w-3 h-3" /> Private
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          copyPublicLink(t);
                        }}
                        className="w-7 h-7 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 flex items-center justify-center text-white/70 hover:text-white"
                        title="Salin Link Publik"
                      >
                        {copiedId === t.id ? (
                          <Check className="w-3.5 h-3.5 text-[#4be392]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => handleDelete(e, t)}
                        className="w-7 h-7 rounded-full bg-white/[0.05] hover:bg-rose-500/20 border border-white/10 hover:border-rose-500/40 flex items-center justify-center text-white/55 hover:text-rose-300"
                        title="Hapus Turnamen"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenTournament(t);
                    }}
                    className="w-full py-2 rounded-lg bg-white/[0.05] group-hover:bg-white/[0.1] border border-white/[0.1] text-xs font-medium text-white flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {isBr
                      ? t.status === 'setup'
                        ? `Setup ${gameMeta.label}`
                        : `Kelola Klasemen ${gameMeta.shortLabel}`
                      : t.status === 'setup' || t.status === 'draw'
                        ? 'Lanjutkan Setup & Undian'
                        : 'Kelola Bagan & Skor'}
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Pilih Cabang Game Saat Buat Turnamen Baru */}
      {showGamePicker && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowGamePicker(false)}
        >
          <div
            className="w-full max-w-2xl admin-bg-surface border border-white/15 rounded-2xl p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="f-eyebrow">BUAT TURNAMEN BARU</div>
                <h2 className="text-lg font-semibold text-white mt-0.5">
                  Pilih Cabang Game Turnamen
                </h2>
                <p className="text-xs text-white/55 mt-1">
                  Setiap game memiliki alur setup, sistem poin, dan layout Stream Deck khusus agar tidak tercampur.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGamePicker(false)}
                className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-white/70"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {GAME_OPTIONS.map((g) => {
                const Icon = g.icon;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      setShowGamePicker(false);
                      onCreateNew(g.id);
                    }}
                    className="group text-left p-4 rounded-xl admin-bg-canvas border border-white/10 hover:border-white/30 transition flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="w-10 h-10 rounded-xl flex items-center justify-center border"
                          style={{
                            backgroundColor: `${g.accent}18`,
                            borderColor: `${g.accent}55`,
                            color: g.accent
                          }}
                        >
                          <Icon className="w-5 h-5" />
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full border font-mono text-[9px] font-bold uppercase ${g.badgeClass}`}
                        >
                          {g.shortLabel}
                        </span>
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white group-hover:text-white">
                          {g.label}
                        </div>
                        <p className="text-[11px] text-white/55 leading-relaxed mt-1">
                          {g.desc}
                        </p>
                      </div>
                    </div>

                    <div
                      className="inline-flex items-center gap-1 text-[11px] font-semibold"
                      style={{ color: g.accent }}
                    >
                      <span>Mulai Setup {g.label}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
