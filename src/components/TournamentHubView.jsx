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
  Settings2
} from 'lucide-react';
import { useDraft } from '../context/DraftContext.jsx';
import { useConfirm } from './ConfirmDialog.jsx';

const STATUS_META = {
  setup: { label: 'Setup', color: 'rgba(255,255,255,0.6)' },
  draw: { label: 'Undian Grup', color: '#d4b675' },
  live: { label: 'Berlangsung', color: '#4be392' },
  completed: { label: 'Selesai', color: '#c8ab6a' }
};

export default function TournamentHubView({
  onCreateNew,
  onOpenTournament,
  onOpenStreamDeck,
  onOpenGlobalSettings
}) {
  const { tournamentsList, activeTournamentId, emit } = useDraft();
  const confirm = useConfirm();
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tournamentsList;
    return tournamentsList.filter(
      (t) =>
        (t.name || '').toLowerCase().includes(q) ||
        (t.slug || '').toLowerCase().includes(q)
    );
  }, [tournamentsList, query]);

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
    <div className="max-w-[1220px] mx-auto px-5 sm:px-8 py-8 space-y-8">
      {/* Minimalist Studio Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 border-b border-white/[0.08]">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-white/[0.1] bg-white/[0.03] text-[10.5px] font-medium text-white/75">
            <span className="w-1.5 h-1.5 rounded-full bg-[#25c471]" />
            Admin Workspace
          </div>
          <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-white">
            Manage{' '}
            <span className="font-editorial italic text-[#d4b675]">
              Competitions
            </span>
          </h1>
          <p className="text-xs text-white/50">
            Buat turnamen baru, atur visibilitas Public/Private, kelola skor bagan, atau kirim match ke Live Studio OBS.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenGlobalSettings}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.09] text-xs font-medium text-white/80 hover:text-white transition"
          >
            <Settings2 className="w-3.5 h-3.5 text-[#d4b675]" />
            Pengaturan
          </button>

          <button
            type="button"
            onClick={onOpenStreamDeck}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.09] text-xs font-medium text-white/80 hover:text-white transition"
          >
            <Radio className="w-3.5 h-3.5 text-[#25c471]" />
            Live Studio
          </button>

          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white hover:bg-white/90 text-[#0b0d0e] text-xs font-semibold transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Buat Turnamen
          </button>
        </div>
      </div>

      {/* Search & Public Portal Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari kompetisi atau slug..."
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-[#111416] border border-white/[0.09] text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#d4b675]/60"
          />
        </div>

        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-xs text-white/55 hover:text-[#d4b675] transition-colors"
        >
          <Globe className="w-3.5 h-3.5 text-[#25c471]" />
          Lihat Landing Page Publik
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {/* Competition Cards Grid */}
      {filtered.length === 0 ? (
        <div className="border border-white/[0.08] rounded-xl py-16 text-center space-y-4 bg-[#111416]">
          <Trophy className="w-7 h-7 text-[#d4b675] mx-auto" />
          <div className="text-sm text-white">Belum ada turnamen ditemukan</div>
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white hover:bg-white/90 text-[#0b0d0e] text-xs font-semibold transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Buat Turnamen Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((t, idx) => {
            const st = STATUS_META[t.status] || STATUS_META.setup;
            const isPublic = t.visibility === 'public';
            const isActive = t.id === activeTournamentId;
            const crestBg =
              idx % 3 === 0 ? '#c8ab6a' : idx % 3 === 1 ? '#12a859' : '#f4f2ec';

            return (
              <div
                key={t.id}
                onClick={() => onOpenTournament(t)}
                className={`group cursor-pointer rounded-xl p-5 flex flex-col justify-between gap-4 border transition-all bg-[#111416] ${
                  isActive
                    ? 'border-[#25c471]/45 shadow-[0_0_24px_rgba(37,196,113,0.08)]'
                    : 'border-white/[0.08] hover:border-white/[0.16]'
                }`}
              >
                <div className="space-y-4">
                  {/* Top Row: S1 Crest + Status Pills */}
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className="relative w-12 h-12 rounded-[12px] flex items-center justify-center p-2 shrink-0 border border-white/15"
                      style={{ backgroundColor: crestBg }}
                    >
                      <span
                        className="absolute top-1 right-1.5 text-[8px] font-bold leading-none"
                        style={{ color: crestBg === '#f4f2ec' ? '#9e8043' : '#ffffff' }}
                      >
                        S1
                      </span>
                      <img
                        src={t.logo || '/brand/kg2-emblem.png'}
                        alt=""
                        className="w-7 h-7 object-contain translate-y-0.5"
                        style={
                          crestBg === '#f4f2ec'
                            ? { filter: 'sepia(1) saturate(2) brightness(0.75)' }
                            : undefined
                        }
                      />
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      {t.isOnStream && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#12a859]/20 border border-[#25c471]/40 text-[10px] font-medium text-[#4be392]">
                          <Radio className="w-2.5 h-2.5" />
                          LIVE
                        </span>
                      )}
                      <span
                        className="px-2.5 py-0.5 rounded-full bg-black/35 border border-white/10 text-[10.5px]"
                        style={{ color: st.color }}
                      >
                        {st.label}
                      </span>
                    </div>
                  </div>

                  {/* Title & Slug */}
                  <div>
                    <h3 className="text-base font-medium tracking-[-0.015em] text-white group-hover:text-[#d4b675] transition-colors line-clamp-1">
                      {t.name}
                    </h3>
                    <div className="font-mono text-[11px] text-white/45 truncate mt-0.5">
                      /t/{t.slug}
                    </div>
                  </div>

                  {/* Metric Pills */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-black/35 border border-white/[0.08] text-[10.5px] text-white/75">
                      <strong className="text-white font-medium">{t.teamCount}</strong> Tim
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-black/35 border border-white/[0.08] text-[10.5px] text-white/75">
                      {t.enableGroupStage ? `${t.groupCount} Grup` : 'Knockout'}
                    </span>
                    {t.totalMatches > 0 && (
                      <span className="px-2.5 py-0.5 rounded-full bg-black/35 border border-white/[0.08] text-[10.5px] text-white/75">
                        {t.completedMatches}/{t.totalMatches} Match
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
                          ? 'bg-[#12a859]/15 border-[#25c471]/40 text-[#4be392]'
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
                    className="w-full py-2 rounded-lg bg-white/[0.05] group-hover:bg-white border border-white/[0.1] text-xs font-medium text-white group-hover:text-[#0b0d0e] flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {t.status === 'setup' || t.status === 'draw'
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
    </div>
  );
}
