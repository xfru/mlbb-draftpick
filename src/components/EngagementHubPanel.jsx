import React, { useMemo, useState } from 'react';
import {
  MessageSquare,
  BarChart2,
  Megaphone,
  Pin,
  Eye,
  EyeOff,
  RotateCcw,
  Plus,
  Trash2,
  Upload,
  Send,
  Link2,
  Unlink,
  Search,
  Pause,
  Play,
  ShieldAlert,
  Sparkles
} from 'lucide-react';
import { useDraft } from '../context/DraftContext.jsx';
import { adminFetch } from '../utils/adminAuth.js';

const VOTE_COLORS = ['#38bdf8', '#fb7185', '#25c471', '#d4b675'];

export default function EngagementHubPanel({ state, emit, onToast }) {
  const { ytChatFeed = [], ytStatus = {} } = useDraft();
  const popups = state?.broadcast?.popups || {};
  const comment = popups.comment || {};
  const vote = popups.vote || {};
  const sponsor = popups.sponsor || {};
  const sponsorItems = Array.isArray(sponsor.items) ? sponsor.items : [];

  const [ytUrl, setYtUrl] = useState(ytStatus.videoId || '');
  const [ytBusy, setYtBusy] = useState(false);
  const [chatSearch, setChatSearch] = useState('');
  const [onlyQuestions, setOnlyQuestions] = useState(false);
  const [pauseFeed, setPauseFeed] = useState(false);
  const [frozenFeed, setFrozenFeed] = useState([]);
  const [showBlacklist, setShowBlacklist] = useState(false);
  const [simAuthor, setSimAuthor] = useState('Fajar KG2');
  const [simText, setSimText] = useState('#1 gas menang!');
  const [uploadingId, setUploadingId] = useState('');

  const isYtConnected = ytStatus.status === 'connected';
  const activeFeed = pauseFeed ? frozenFeed : ytChatFeed;

  const filteredFeed = useMemo(() => {
    const q = chatSearch.trim().toLowerCase();
    return activeFeed.filter((m) => {
      if (onlyQuestions && !String(m.text || '').includes('?')) return false;
      if (q) {
        return (
          String(m.author || '').toLowerCase().includes(q) ||
          String(m.text || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeFeed, chatSearch, onlyQuestions]);

  // Normalize 2-4 voting options
  const voteOptions = useMemo(() => {
    if (Array.isArray(vote.options) && vote.options.length >= 2) {
      return vote.options;
    }
    return [
      { id: 'v1', key: vote.opt1Key || '#1', label: vote.opt1Label || '', votes: Number(vote.opt1Votes) || 0, color: VOTE_COLORS[0] },
      { id: 'v2', key: vote.opt2Key || '#2', label: vote.opt2Label || '', votes: Number(vote.opt2Votes) || 0, color: VOTE_COLORS[1] }
    ];
  }, [vote]);

  const totalVotes = voteOptions.reduce((sum, o) => sum + (Number(o.votes) || 0), 0);

  const handleConnectYt = () => {
    if (!ytUrl.trim()) return;
    setYtBusy(true);
    emit('yt:connect', { url: ytUrl.trim() }, (res) => {
      setYtBusy(false);
      if (res?.ok) {
        onToast?.(`YouTube Live Chat terhubung (${res.videoId})!`);
      } else {
        onToast?.(res?.error || 'Gagal menghubungkan ke YouTube Live Chat.');
      }
    });
  };

  const handleDisconnectYt = () => {
    emit('yt:disconnect', {}, () => {
      onToast?.('YouTube Live Chat diputus.');
    });
  };

  const handleTogglePause = () => {
    if (!pauseFeed) {
      setFrozenFeed(ytChatFeed);
      setPauseFeed(true);
    } else {
      setPauseFeed(false);
    }
  };

  const handleSimulateChat = (e) => {
    e.preventDefault();
    if (!simText.trim()) return;
    emit('yt:simulate', { author: simAuthor.trim() || 'Viewer', text: simText.trim() });
    setSimText('');
  };

  const updateCommentCfg = (patch) =>
    emit('popups:pinComment', { ...comment, visible: Boolean(comment.visible), ...patch });

  const updateVote = (patch) => emit('popups:updateVote', patch);
  const updateSponsor = (patch) => emit('popups:updateSponsor', patch);

  const applyVotePreset = (presetType) => {
    const bName = state?.teams?.blue?.name || 'TIM BLUE';
    const rName = state?.teams?.red?.name || 'TIM RED';
    if (presetType === 'winner') {
      updateVote({
        question: 'SIAPA YANG AKAN MENANG?',
        style: 'split',
        resetVotes: true,
        options: [
          { id: 'v1', key: '#1', label: '', votes: 0, color: VOTE_COLORS[0] },
          { id: 'v2', key: '#2', label: '', votes: 0, color: VOTE_COLORS[1] }
        ]
      });
    } else if (presetType === 'mvp') {
      updateVote({
        question: 'SIAPA MVP MATCH INI?',
        style: 'bars',
        resetVotes: true,
        options: [
          { id: 'v1', key: '#1', label: state?.teams?.blue?.players?.[1] || 'JUNGLER BLUE', votes: 0, color: VOTE_COLORS[0] },
          { id: 'v2', key: '#2', label: state?.teams?.blue?.players?.[3] || 'GOLD BLUE', votes: 0, color: VOTE_COLORS[2] },
          { id: 'v3', key: '#3', label: state?.teams?.red?.players?.[1] || 'JUNGLER RED', votes: 0, color: VOTE_COLORS[1] },
          { id: 'v4', key: '#4', label: state?.teams?.red?.players?.[3] || 'GOLD RED', votes: 0, color: VOTE_COLORS[3] }
        ]
      });
    } else if (presetType === 'score') {
      updateVote({
        question: 'TEBAK SKOR AKHIR BO3!',
        style: 'bars',
        resetVotes: true,
        options: [
          { id: 'v1', key: '#1', label: `2-0 ${bName}`, votes: 0, color: VOTE_COLORS[0] },
          { id: 'v2', key: '#2', label: `2-1 ${bName}`, votes: 0, color: VOTE_COLORS[2] },
          { id: 'v3', key: '#3', label: `2-0 ${rName}`, votes: 0, color: VOTE_COLORS[1] },
          { id: 'v4', key: '#4', label: `2-1 ${rName}`, votes: 0, color: VOTE_COLORS[3] }
        ]
      });
    }
    onToast?.('Preset voting diterapkan!');
  };

  const handleAddVoteOption = () => {
    if (voteOptions.length >= 4) return;
    const idx = voteOptions.length;
    updateVote({
      style: 'bars',
      options: [
        ...voteOptions,
        { id: `v${idx + 1}`, key: `#${idx + 1}`, label: `PILIHAN ${idx + 1}`, votes: 0, color: VOTE_COLORS[idx % 4] }
      ]
    });
  };

  const handleRemoveVoteOption = (idx) => {
    if (voteOptions.length <= 2) return;
    updateVote({ options: voteOptions.filter((_, i) => i !== idx) });
  };

  const handleUpdateVoteOption = (idx, patch) => {
    const next = voteOptions.map((o, i) => (i === idx ? { ...o, ...patch } : o));
    updateVote({ options: next });
  };

  const handleAddSponsor = () => {
    const id = `sp-${Date.now().toString(36)}`;
    updateSponsor({
      items: [
        ...sponsorItems,
        {
          id,
          badge: 'SPONSOR RESMI',
          title: 'NAMA SPONSOR / PROMO',
          subtitle: 'Deskripsi singkat promo atau akun Instagram',
          cta: '@SPONSOR',
          layout: 'card',
          imageUrl: ''
        }
      ],
      activeId: id
    });
  };

  const handleEditSponsorItem = (id, patch) => {
    updateSponsor({ items: sponsorItems.map((it) => (it.id === id ? { ...it, ...patch } : it)) });
  };

  const handleDeleteSponsorItem = (id) => {
    updateSponsor({ items: sponsorItems.filter((it) => it.id !== id) });
  };

  const handleUploadSponsorImg = async (id, file) => {
    if (!file) return;
    setUploadingId(id);
    try {
      const fd = new FormData();
      fd.append('logo', file);
      const res = await adminFetch('/api/upload-logo', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok && data.url) {
        handleEditSponsorItem(id, { imageUrl: data.url });
        onToast?.('Gambar sponsor berhasil diunggah!');
      }
    } catch {
      onToast?.('Gagal mengunggah gambar sponsor.');
    } finally {
      setUploadingId('');
    }
  };

  return (
    <div className="@container grid grid-cols-1 @4xl:grid-cols-12 gap-3">
      {/* ==================== COL 1 (4 COLS): YOUTUBE LIVE CHAT & PRO MODERATION ==================== */}
      <div className="@4xl:col-span-4 admin-bg-surface border border-white/[0.09] p-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.08]">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#4be392]" />
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-white">
              1. YouTube Live Chat
            </h3>
          </div>
          <div className="flex items-center gap-1.5">
            {comment.visible && (
              <button
                type="button"
                onClick={() => emit('popups:hideComment')}
                className="px-2 py-0.5 bg-rose-500/25 border border-rose-400/55 text-rose-200 font-mono text-[9.5px] font-bold uppercase"
              >
                Tutup OBS
              </button>
            )}
            <span
              className={`px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase border ${
                isYtConnected
                  ? 'bg-[#12a859]/20 border-[#25c471]/50 text-[#4be392]'
                  : ytStatus.status === 'error'
                    ? 'bg-rose-500/20 border-rose-400/50 text-rose-300'
                    : 'bg-white/[0.04] border-white/10 text-white/45'
              }`}
            >
              {isYtConnected ? 'LIVE SYNC' : ytStatus.status === 'connecting' ? 'CONNECTING' : 'OFFLINE'}
            </span>
          </div>
        </div>

        {/* Connect YouTube Live URL */}
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={ytUrl}
            onChange={(e) => setYtUrl(e.target.value)}
            placeholder="Tempel Link / Video ID YouTube Live..."
            className="flex-1 min-w-0 admin-bg-canvas border border-white/15 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#25c471]"
          />
          {isYtConnected ? (
            <button
              type="button"
              onClick={handleDisconnectYt}
              className="px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/45 text-rose-200 font-mono text-[10.5px] font-bold uppercase inline-flex items-center gap-1"
            >
              <Unlink className="w-3.5 h-3.5" />
              Putus
            </button>
          ) : (
            <button
              type="button"
              disabled={ytBusy || !ytUrl.trim()}
              onClick={handleConnectYt}
              className="px-3 py-1.5 bg-[#25c471] hover:bg-[#34d982] disabled:opacity-40 text-[#060807] font-mono text-[10.5px] font-black uppercase inline-flex items-center gap-1"
            >
              <Link2 className="w-3.5 h-3.5" />
              Hubungkan
            </button>
          )}
        </div>

        {/* Style + Position + Scale + Auto-Hide */}
        <div className="admin-bg-canvas border border-white/[0.07] p-2.5 space-y-2 font-mono text-[10px]">
          <div className="grid grid-cols-2 gap-1.5">
            <select
              value={comment.style || 'card'}
              onChange={(e) => updateCommentCfg({ style: e.target.value })}
              className="admin-bg-surface border border-white/15 px-1.5 py-1 text-white/85"
              title="Gaya tampilan komentar di OBS"
            >
              <option value="card">Gaya: Card Pro</option>
              <option value="lower-third">Gaya: Lower-Third</option>
              <option value="compact">Gaya: Compact</option>
            </select>
            <select
              value={comment.position || 'bottom-center'}
              onChange={(e) => updateCommentCfg({ position: e.target.value })}
              className="admin-bg-surface border border-white/15 px-1.5 py-1 text-white/85"
            >
              <option value="bottom-center">Tengah Bawah</option>
              <option value="bottom-left">Kiri Bawah</option>
              <option value="bottom-right">Kanan Bawah</option>
              <option value="top-right">Kanan Atas</option>
            </select>
            <label className="col-span-2 inline-flex items-center justify-between gap-1 text-white/60">
              <span>Hide</span>
              <input
                type="number"
                min={0}
                max={60}
                value={comment.durationSec ?? 10}
                onChange={(e) => updateCommentCfg({ durationSec: Number(e.target.value) || 0 })}
                className="w-14 admin-bg-surface border border-white/15 px-1 py-0.5 text-center text-[#4be392]"
              />
              <span>dtk</span>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-white/50">UKURAN</span>
            <input
              type="range"
              min={75}
              max={120}
              step={5}
              value={comment.scale ?? 100}
              onChange={(e) => updateCommentCfg({ scale: Number(e.target.value) })}
              className="flex-1 accent-[#25c471]"
            />
            <span className="text-[#4be392] font-bold w-8 text-right">{comment.scale ?? 100}%</span>
            <button
              type="button"
              onClick={() => setShowBlacklist((v) => !v)}
              className={`px-1.5 py-0.5 border inline-flex items-center gap-1 ${
                showBlacklist || comment.blacklist
                  ? 'border-amber-400/50 text-amber-300 bg-amber-500/10'
                  : 'border-white/12 text-white/50'
              }`}
              title="Filter kata kasar / spam otomatis"
            >
              <ShieldAlert className="w-3 h-3" />
              Filter
            </button>
          </div>

          {showBlacklist && (
            <input
              type="text"
              value={comment.blacklist || ''}
              onChange={(e) => updateCommentCfg({ blacklist: e.target.value })}
              placeholder="Kata dilarang (pisah koma, misal: judol, slot, kasar)"
              className="w-full admin-bg-surface border border-amber-400/35 px-2 py-1 text-[10.5px] text-amber-200"
            />
          )}
        </div>

        {/* Search + Pause Scroll + Only Questions Filter */}
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search className="w-3 h-3 text-white/40 absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={chatSearch}
              onChange={(e) => setChatSearch(e.target.value)}
              placeholder="Cari chat / username..."
              className="w-full admin-bg-canvas border border-white/12 pl-6 pr-2 py-1 text-[11px] text-white"
            />
          </div>
          <button
            type="button"
            onClick={() => setOnlyQuestions((v) => !v)}
            className={`px-2 py-1 font-mono text-[10px] border ${
              onlyQuestions
                ? 'bg-[#d4b675]/20 border-[#d4b675]/55 text-[#f0dca4] font-bold'
                : 'admin-bg-canvas border-white/12 text-white/55'
            }`}
            title="Hanya tampilkan chat berisi tanda tanya (?)"
          >
            ? Tanya
          </button>
          <button
            type="button"
            onClick={handleTogglePause}
            className={`px-2 py-1 font-mono text-[10px] border inline-flex items-center gap-1 ${
              pauseFeed
                ? 'bg-amber-500/20 border-amber-400/55 text-amber-300 font-bold'
                : 'admin-bg-canvas border-white/12 text-white/60'
            }`}
            title="Pause daftar chat biar tidak lari saat mau klik Pin OBS"
          >
            {pauseFeed ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            {pauseFeed ? 'Lanjut' : 'Pause'}
          </button>
        </div>

        {/* Live Chat Feed */}
        <div className="flex-1 min-h-[210px] max-h-[265px] overflow-y-auto space-y-1.5 admin-bg-canvas border border-white/[0.08] p-2">
          {filteredFeed.length === 0 ? (
            <div className="h-full flex items-center justify-center text-center font-mono text-[10.5px] text-white/35 px-4">
              {ytChatFeed.length === 0
                ? 'Hubungkan YouTube Live atau kirim Tes Chat di bawah.'
                : 'Tidak ada chat yang cocok dengan filter.'}
            </div>
          ) : (
            filteredFeed.map((msg) => {
              const isPinned = comment.visible && comment.id === msg.id;
              return (
                <div
                  key={msg.id}
                  className={`p-2 border flex items-start justify-between gap-2 ${
                    isPinned
                      ? 'bg-[#12a859]/15 border-[#25c471]/60'
                      : 'admin-bg-surface border-white/[0.06]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-[10px] font-bold text-[#d4b675] truncate">
                      {msg.author}
                    </div>
                    <div className="text-xs text-white/90 break-words leading-snug">{msg.text}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      emit('popups:pinComment', {
                        id: msg.id,
                        author: msg.author,
                        avatar: msg.avatar,
                        text: msg.text,
                        visible: true
                      })
                    }
                    className={`px-2 py-1 font-mono text-[9.5px] font-bold uppercase border shrink-0 inline-flex items-center gap-1 ${
                      isPinned
                        ? 'bg-[#25c471] text-[#060807] border-[#25c471]'
                        : 'bg-white/[0.05] hover:bg-[#25c471]/25 border-white/15 text-white/80'
                    }`}
                  >
                    <Pin className="w-3 h-3" />
                    {isPinned ? 'TAYANG' : 'Pin OBS'}
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Simulator */}
        <form onSubmit={handleSimulateChat} className="flex items-center gap-1.5">
          <input
            type="text"
            value={simAuthor}
            onChange={(e) => setSimAuthor(e.target.value)}
            placeholder="Nama"
            className="w-20 admin-bg-canvas border border-white/12 px-2 py-1 text-[10.5px] text-white/85"
          />
          <input
            type="text"
            value={simText}
            onChange={(e) => setSimText(e.target.value)}
            placeholder="Tes komentar / #1 / #2..."
            className="flex-1 admin-bg-canvas border border-white/12 px-2 py-1 text-[10.5px] text-white"
          />
          <button
            type="submit"
            className="px-2.5 py-1 bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-white text-[10px] font-mono inline-flex items-center gap-1"
          >
            <Send className="w-3 h-3" />
            Tes
          </button>
        </form>
      </div>

      {/* ==================== COL 2 (4 COLS): FLEXIBLE 2–4 OPTION AUTO-VOTING ==================== */}
      <div className="@4xl:col-span-4 admin-bg-surface border border-white/[0.09] p-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.08]">
          <div className="flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-[#d4b675]" />
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-white">
              2. Auto-Voting (2–4 Opsi)
            </h3>
          </div>
          <button
            type="button"
            onClick={() => updateVote({ visible: !vote.visible })}
            className={`px-3 py-1 font-mono text-[10.5px] font-black uppercase border inline-flex items-center gap-1.5 ${
              vote.visible
                ? 'bg-[#25c471] text-[#060807] border-[#25c471]'
                : 'bg-white/[0.06] hover:bg-white/[0.12] border-white/15 text-white'
            }`}
          >
            {vote.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            {vote.visible ? 'TAYANG DI OBS' : 'Tampilkan OBS'}
          </button>
        </div>

        {/* 1-Click Vote Presets */}
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
          <span className="text-white/45 inline-flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-[#d4b675]" /> PRESET:
          </span>
          <button
            type="button"
            onClick={() => applyVotePreset('winner')}
            className="px-2 py-1 admin-bg-canvas hover:bg-white/[0.08] border border-white/12 text-white/80"
          >
            Siapa Menang (2)
          </button>
          <button
            type="button"
            onClick={() => applyVotePreset('mvp')}
            className="px-2 py-1 admin-bg-canvas hover:bg-white/[0.08] border border-white/12 text-white/80"
          >
            MVP Match (4)
          </button>
          <button
            type="button"
            onClick={() => applyVotePreset('score')}
            className="px-2 py-1 admin-bg-canvas hover:bg-white/[0.08] border border-white/12 text-white/80"
          >
            Tebak Skor BO3 (4)
          </button>
        </div>

        {/* Question + Live Controls */}
        <input
          type="text"
          value={vote.question || ''}
          onChange={(e) => updateVote({ question: e.target.value })}
          placeholder="Pertanyaan Voting..."
          className="w-full admin-bg-canvas border border-white/15 px-2.5 py-1.5 text-xs font-semibold text-white"
        />

        {/* Dynamic 2–4 Vote Options with Live Bar + +1 Test Button */}
        <div className="space-y-1.5 admin-bg-canvas border border-white/[0.08] p-2.5">
          {voteOptions.map((o, idx) => {
            const pct = totalVotes > 0 ? Math.round(((Number(o.votes) || 0) / totalVotes) * 100) : 0;
            const autoPlaceholder =
              idx === 0
                ? `Auto: ${state?.teams?.blue?.name || 'Blue'}`
                : idx === 1
                  ? `Auto: ${state?.teams?.red?.name || 'Red'}`
                  : `Label Opsi ${idx + 1}`;
            return (
              <div key={o.id || idx} className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={o.key || `#${idx + 1}`}
                    onChange={(e) => handleUpdateVoteOption(idx, { key: e.target.value })}
                    className="w-12 admin-bg-surface border border-white/15 px-1.5 py-1 font-mono text-[10.5px] font-bold text-center"
                    style={{ color: o.color || VOTE_COLORS[idx % 4] }}
                  />
                  <input
                    type="text"
                    value={o.label || ''}
                    onChange={(e) => handleUpdateVoteOption(idx, { label: e.target.value })}
                    placeholder={autoPlaceholder}
                    className="flex-1 min-w-0 admin-bg-surface border border-white/12 px-2 py-1 text-[11px] text-white"
                  />
                  <span className="font-mono text-[10px] text-white/70 tabular-nums w-14 text-right">
                    {pct}% ({o.votes || 0})
                  </span>
                  <button
                    type="button"
                    onClick={() => updateVote({ addVoteIdx: idx })}
                    className="px-1.5 py-1 bg-white/[0.06] hover:bg-white/[0.15] border border-white/12 font-mono text-[9.5px] text-white"
                    title="Tambah +1 suara tes"
                  >
                    +1
                  </button>
                  {voteOptions.length > 2 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveVoteOption(idx)}
                      className="p-1 text-rose-300/70 hover:text-rose-300"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <div className="h-1.5 w-full admin-bg-raised overflow-hidden rounded-full">
                  <div
                    className="h-full transition-[width] duration-300"
                    style={{ width: `${pct}%`, backgroundColor: o.color || VOTE_COLORS[idx % 4] }}
                  />
                </div>
              </div>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={() => updateVote({ listening: !vote.listening })}
              className={`px-2 py-1 font-mono text-[10px] uppercase border ${
                vote.listening !== false
                  ? 'bg-[#12a859]/20 border-[#25c471]/50 text-[#4be392] font-bold'
                  : 'bg-white/[0.04] border-white/15 text-white/50'
              }`}
            >
              Auto-Chat: {vote.listening !== false ? 'ON' : 'PAUSE'}
            </button>
            <div className="flex items-center gap-1.5">
              {voteOptions.length < 4 && (
                <button
                  type="button"
                  onClick={handleAddVoteOption}
                  className="px-2 py-1 bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 font-mono text-[10px] text-[#d4b675] inline-flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Opsi
                </button>
              )}
              <button
                type="button"
                onClick={() => updateVote({ resetVotes: true })}
                className="px-2 py-1 bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 font-mono text-[10px] text-white/75 inline-flex items-center gap-1"
                title="Reset semua suara ke 0"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </div>
          </div>
        </div>

        {/* Vote Layout, Position, Scale, Auto-Hide */}
        <div className="admin-bg-canvas border border-white/[0.07] p-2.5 space-y-2 font-mono text-[10px]">
          <div className="grid grid-cols-2 gap-1.5">
            <select
              value={vote.style || 'split'}
              onChange={(e) => updateVote({ style: e.target.value })}
              className="admin-bg-surface border border-white/15 px-1.5 py-1 text-white/85"
            >
              <option value="split">Gaya: Split MPL</option>
              <option value="bars">Gaya: Bar Vertikal</option>
            </select>
            <select
              value={vote.position || 'top-right'}
              onChange={(e) => updateVote({ position: e.target.value })}
              className="admin-bg-surface border border-white/15 px-1.5 py-1 text-white/85"
            >
              <option value="top-right">Kanan Atas</option>
              <option value="bottom-right">Kanan Bawah</option>
              <option value="bottom-left">Kiri Bawah</option>
              <option value="bottom-center">Tengah Bawah</option>
            </select>
            <label className="col-span-2 inline-flex items-center justify-between gap-1 text-white/60">
              <span>Hide</span>
              <input
                type="number"
                min={0}
                max={180}
                value={vote.durationSec ?? 0}
                onChange={(e) => updateVote({ durationSec: Number(e.target.value) || 0 })}
                className="w-14 admin-bg-surface border border-white/15 px-1 py-0.5 text-center text-[#d4b675]"
              />
              <span>dtk</span>
            </label>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-white/50">UKURAN</span>
            <input
              type="range"
              min={75}
              max={120}
              step={5}
              value={vote.scale ?? 100}
              onChange={(e) => updateVote({ scale: Number(e.target.value) })}
              className="flex-1 accent-[#d4b675]"
            />
            <span className="text-[#d4b675] font-bold w-8 text-right">{vote.scale ?? 100}%</span>
          </div>
        </div>
      </div>

      {/* ==================== COL 3 (4 COLS): FLEXIBLE SPONSOR & AD POPUPS ==================== */}
      <div className="@4xl:col-span-4 admin-bg-surface border border-white/[0.09] p-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.08]">
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#d4b675]" />
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-white">
              3. Popup Iklan &amp; Sponsor
            </h3>
          </div>
          <div className="flex items-center gap-1.5">
            {sponsor.visible && (
              <button
                type="button"
                onClick={() => updateSponsor({ visible: false })}
                className="px-2.5 py-1 bg-rose-500/20 border border-rose-400/45 text-rose-200 font-mono text-[10px] font-bold uppercase"
              >
                Tutup
              </button>
            )}
            <button
              type="button"
              onClick={handleAddSponsor}
              className="px-2.5 py-1 bg-[#d4b675]/20 hover:bg-[#d4b675]/30 border border-[#d4b675]/50 text-[#f0dca4] font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              Iklan
            </button>
          </div>
        </div>

        {/* Sponsor Global Settings: Position, Duration, Scale, Auto-Rotate */}
        <div className="admin-bg-canvas border border-white/[0.08] p-2.5 space-y-2 font-mono text-[10px]">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <select
              value={sponsor.position || 'bottom-left'}
              onChange={(e) => updateSponsor({ position: e.target.value })}
              className="admin-bg-surface border border-white/15 px-2 py-1 text-white/85"
            >
              <option value="bottom-left">Kiri Bawah</option>
              <option value="bottom-right">Kanan Bawah</option>
              <option value="top-right">Kanan Atas</option>
              <option value="bottom-center">Tengah Bawah</option>
            </select>

            <label className="inline-flex items-center gap-1 text-white/60">
              <span>Tampil</span>
              <input
                type="number"
                min={3}
                max={60}
                value={sponsor.durationSec ?? 12}
                onChange={(e) => updateSponsor({ durationSec: Number(e.target.value) || 12 })}
                className="w-14 admin-bg-surface border border-white/15 px-1 py-0.5 text-center text-[#4be392]"
              />
              <span>dtk</span>
            </label>

            <button
              type="button"
              onClick={() => updateSponsor({ autoRotate: !sponsor.autoRotate })}
              className={`px-2 py-1 uppercase border ${
                sponsor.autoRotate
                  ? 'bg-[#12a859]/20 border-[#25c471]/55 text-[#4be392] font-bold'
                  : 'bg-white/[0.04] border-white/12 text-white/55'
              }`}
            >
              Auto: {sponsor.autoRotate ? `${sponsor.rotateIntervalMin || 3}M` : 'OFF'}
            </button>

            {sponsor.autoRotate && (
              <input
                type="number"
                min={1}
                max={30}
                value={sponsor.rotateIntervalMin ?? 3}
                onChange={(e) => updateSponsor({ rotateIntervalMin: Number(e.target.value) || 3 })}
                title="Interval auto-rotate (menit)"
                className="w-14 admin-bg-surface border border-white/15 px-1 py-0.5 text-center text-[#d4b675]"
              />
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-white/50">UKURAN</span>
            <input
              type="range"
              min={75}
              max={120}
              step={5}
              value={sponsor.scale ?? 100}
              onChange={(e) => updateSponsor({ scale: Number(e.target.value) })}
              className="flex-1 accent-[#d4b675]"
            />
            <span className="text-[#d4b675] font-bold w-8 text-right">{sponsor.scale ?? 100}%</span>
          </div>
        </div>

        {/* Sponsor Cards List with Thumbnail Preview + 3 Layout Modes + CTA */}
        <div className="flex-1 max-h-[300px] overflow-y-auto space-y-2 pr-0.5">
          {sponsorItems.map((it) => {
            const isLive = sponsor.visible && sponsor.activeId === it.id;
            return (
              <div
                key={it.id}
                className={`p-2.5 border space-y-2 ${
                  isLive
                    ? 'bg-[#d4b675]/12 border-[#d4b675]/60'
                    : 'admin-bg-canvas border-white/[0.08]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <select
                    value={it.layout || 'card'}
                    onChange={(e) => handleEditSponsorItem(it.id, { layout: e.target.value })}
                    className="admin-bg-surface border border-white/12 px-1.5 py-1 font-mono text-[9.5px] text-white/80"
                    title="Pilih bentuk iklan di OBS"
                  >
                    <option value="card">Card Logo+Teks</option>
                    <option value="banner">Poster Penuh</option>
                    <option value="strip">Strip Tipis</option>
                    <option value="transition">⚡ Transisi Lewat (Semi-Transparan)</option>
                  </select>

                  <div className="flex items-center gap-1">
                    <label className="px-2 py-1 bg-white/[0.05] hover:bg-white/[0.12] border border-white/12 font-mono text-[9.5px] text-white/75 cursor-pointer inline-flex items-center gap-1">
                      <Upload className="w-3 h-3" />
                      {uploadingId === it.id ? '...' : 'Img'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleUploadSponsorImg(it.id, e.target.files?.[0])}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => updateSponsor({ triggerNowId: it.id })}
                      className="px-2.5 py-1 bg-[#25c471] hover:bg-[#34d982] text-[#060807] font-mono text-[9.5px] font-black uppercase"
                    >
                      {isLive ? 'TAYANG' : 'Munculkan'}
                    </button>
                    {sponsorItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteSponsorItem(it.id)}
                        className="p-1 text-rose-300/75 hover:text-rose-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  {it.imageUrl && (
                    <img
                      src={it.imageUrl}
                      alt=""
                      className="w-11 h-11 object-contain bg-black/60 border border-white/12 p-1 shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0 space-y-1">
                    <input
                      type="text"
                      value={it.title || ''}
                      onChange={(e) => handleEditSponsorItem(it.id, { title: e.target.value })}
                      placeholder="Judul Sponsor / Iklan"
                      className="w-full admin-bg-surface border border-white/10 px-2 py-1 text-xs font-semibold text-white"
                    />
                    <input
                      type="text"
                      value={it.subtitle || ''}
                      onChange={(e) => handleEditSponsorItem(it.id, { subtitle: e.target.value })}
                      placeholder="Subjudul / Promo"
                      className="w-full admin-bg-surface border border-white/10 px-2 py-0.5 text-[11px] text-white/75"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    value={it.badge || ''}
                    onChange={(e) => handleEditSponsorItem(it.id, { badge: e.target.value })}
                    placeholder="BADGE (SPONSOR)"
                    className="admin-bg-surface border border-white/10 px-2 py-0.5 font-mono text-[10px] text-[#d4b675] uppercase"
                  />
                  <input
                    type="text"
                    value={it.cta || ''}
                    onChange={(e) => handleEditSponsorItem(it.id, { cta: e.target.value })}
                    placeholder="CTA / IG (@inkscod.garment)"
                    className="admin-bg-surface border border-white/10 px-2 py-0.5 font-mono text-[10px] text-[#4be392]"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
