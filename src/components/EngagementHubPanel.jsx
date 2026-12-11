import React, { useState } from 'react';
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
  Unlink
} from 'lucide-react';
import { useDraft } from '../context/DraftContext.jsx';
import { adminFetch } from '../utils/adminAuth.js';

export default function EngagementHubPanel({ state, emit, onToast }) {
  const { ytChatFeed = [], ytStatus = {} } = useDraft();
  const popups = state?.broadcast?.popups || {};
  const comment = popups.comment || {};
  const vote = popups.vote || {};
  const sponsor = popups.sponsor || {};
  const sponsorItems = Array.isArray(sponsor.items) ? sponsor.items : [];

  const [ytUrl, setYtUrl] = useState(ytStatus.videoId || '');
  const [ytBusy, setYtBusy] = useState(false);
  const [simAuthor, setSimAuthor] = useState('Fajar KG2');
  const [simText, setSimText] = useState('#1 gas terus menang!');
  const [uploadingId, setUploadingId] = useState('');

  const isYtConnected = ytStatus.status === 'connected';
  const blueName = String(vote.opt1Label || '').trim() || state?.teams?.blue?.name || 'TIM BLUE';
  const redName = String(vote.opt2Label || '').trim() || state?.teams?.red?.name || 'TIM RED';
  const v1 = Math.max(0, Number(vote.opt1Votes) || 0);
  const v2 = Math.max(0, Number(vote.opt2Votes) || 0);
  const totalV = v1 + v2;
  const pct1 = totalV > 0 ? Math.round((v1 / totalV) * 100) : 50;
  const pct2 = totalV > 0 ? 100 - pct1 : 50;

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

  const handleSimulateChat = (e) => {
    e.preventDefault();
    if (!simText.trim()) return;
    emit('yt:simulate', { author: simAuthor.trim() || 'Viewer', text: simText.trim() });
    setSimText('');
  };

  const updateVote = (patch) => emit('popups:updateVote', patch);
  const updateSponsor = (patch) => emit('popups:updateSponsor', patch);

  const handleAddSponsor = () => {
    const id = `sp-${Date.now().toString(36)}`;
    const nextItems = [
      ...sponsorItems,
      {
        id,
        badge: 'SPONSOR RESMI',
        title: 'NAMA SPONSOR / PROMO',
        subtitle: 'Deskripsi singkat promo atau akun Instagram',
        imageUrl: ''
      }
    ];
    updateSponsor({ items: nextItems, activeId: id });
  };

  const handleEditSponsorItem = (id, patch) => {
    const nextItems = sponsorItems.map((it) => (it.id === id ? { ...it, ...patch } : it));
    updateSponsor({ items: nextItems });
  };

  const handleDeleteSponsorItem = (id) => {
    const nextItems = sponsorItems.filter((it) => it.id !== id);
    updateSponsor({ items: nextItems });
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
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
      {/* ==================== COL 1 (4 COLS): YOUTUBE LIVE CHAT & 1-KLIK PIN ==================== */}
      <div className="xl:col-span-4 bg-[#0f1311] border border-white/[0.09] p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#4be392]" />
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-white">
              1. YouTube Live Chat
            </h3>
          </div>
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

        {/* Connect YouTube Live URL */}
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={ytUrl}
            onChange={(e) => setYtUrl(e.target.value)}
            placeholder="Tempel Link / Video ID YouTube Live..."
            className="flex-1 bg-[#080a09] border border-white/15 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#25c471]"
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
        {ytStatus.message && (
          <div className="font-mono text-[10px] text-white/50 truncate">{ytStatus.message}</div>
        )}

        {/* Comment Popup Settings */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#080a09] border border-white/[0.07] px-2.5 py-2 font-mono text-[10px]">
          <select
            value={comment.position || 'bottom-center'}
            onChange={(e) =>
              emit('popups:pinComment', { ...comment, visible: comment.visible, position: e.target.value })
            }
            className="bg-[#0f1311] border border-white/15 px-2 py-1 text-white/80"
          >
            <option value="bottom-center">Posisi: Tengah Bawah</option>
            <option value="bottom-left">Posisi: Kiri Bawah</option>
            <option value="bottom-right">Posisi: Kanan Bawah</option>
          </select>

          <label className="inline-flex items-center gap-1 text-white/60">
            <span>Auto-Hide</span>
            <input
              type="number"
              min={0}
              max={60}
              value={comment.durationSec ?? 10}
              onChange={(e) =>
                emit('popups:pinComment', {
                  ...comment,
                  visible: Boolean(comment.visible),
                  durationSec: Number(e.target.value) || 0
                })
              }
              className="w-11 bg-[#0f1311] border border-white/15 px-1.5 py-0.5 text-center text-[#4be392]"
            />
            <span>dtk</span>
          </label>

          {comment.visible && (
            <button
              type="button"
              onClick={() => emit('popups:hideComment')}
              className="px-2 py-1 bg-rose-500/20 border border-rose-400/45 text-rose-200 font-bold uppercase"
            >
              Tutup Popup
            </button>
          )}
        </div>

        {/* Simulator / Test Comment */}
        <form onSubmit={handleSimulateChat} className="flex items-center gap-1.5">
          <input
            type="text"
            value={simAuthor}
            onChange={(e) => setSimAuthor(e.target.value)}
            placeholder="Nama"
            className="w-24 bg-[#080a09] border border-white/12 px-2 py-1 text-[11px] text-white/85"
          />
          <input
            type="text"
            value={simText}
            onChange={(e) => setSimText(e.target.value)}
            placeholder="Tes komentar / #1 / #2..."
            className="flex-1 bg-[#080a09] border border-white/12 px-2 py-1 text-[11px] text-white"
          />
          <button
            type="submit"
            className="px-2.5 py-1 bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-white text-[10.5px] font-mono inline-flex items-center gap-1"
            title="Kirim komentar simulasi untuk tes Pin OBS & Auto-Vote"
          >
            <Send className="w-3 h-3" />
            Tes
          </button>
        </form>

        {/* Live Chat Feed (Moderated 1-Click Pin to OBS) */}
        <div className="flex-1 min-h-[210px] max-h-[290px] overflow-y-auto space-y-1.5 bg-[#080a09] border border-white/[0.08] p-2">
          {ytChatFeed.length === 0 ? (
            <div className="h-full flex items-center justify-center text-center font-mono text-[10.5px] text-white/35 px-4">
              Hubungkan Link YouTube Live atau kirim Tes Chat di atas. Klik &quot;Pin OBS&quot; untuk memunculkan komentar ke layar siaran.
            </div>
          ) : (
            ytChatFeed.map((msg) => {
              const isPinned = comment.visible && comment.id === msg.id;
              return (
                <div
                  key={msg.id}
                  className={`p-2 border flex items-start justify-between gap-2 ${
                    isPinned
                      ? 'bg-[#12a859]/15 border-[#25c471]/60'
                      : 'bg-[#0f1311] border-white/[0.06]'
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
                        durationSec: comment.durationSec ?? 10,
                        position: comment.position || 'bottom-center'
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
      </div>

      {/* ==================== COL 2 (4 COLS): AUTO FAN VOTE POPUP ==================== */}
      <div className="xl:col-span-4 bg-[#0f1311] border border-white/[0.09] p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
          <div className="flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-[#d4b675]" />
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-white">
              2. Auto-Voting Penonton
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

        {/* Live Vote Scoreboard */}
        <div className="bg-[#080a09] border border-white/[0.08] p-3 space-y-2">
          <div className="flex items-center justify-between font-mono text-[11px]">
            <span className="text-sky-300 font-bold truncate">
              {vote.opt1Key || '#1'} {blueName} · {pct1}% ({v1})
            </span>
            <span className="text-rose-300 font-bold truncate">
              ({v2}) {pct2}% · {redName} {vote.opt2Key || '#2'}
            </span>
          </div>
          <div className="h-2.5 w-full bg-black border border-white/15 flex overflow-hidden">
            <div className="h-full bg-sky-400 transition-[width] duration-300" style={{ width: `${pct1}%` }} />
            <div className="h-full bg-rose-400 transition-[width] duration-300" style={{ width: `${pct2}%` }} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => updateVote({ listening: !vote.listening })}
              className={`px-2.5 py-1 font-mono text-[10px] uppercase border ${
                vote.listening !== false
                  ? 'bg-[#12a859]/20 border-[#25c471]/50 text-[#4be392] font-bold'
                  : 'bg-white/[0.04] border-white/15 text-white/50'
              }`}
            >
              Auto-Hitung Chat: {vote.listening !== false ? 'ON' : 'PAUSE'}
            </button>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => updateVote({ addVote: 1 })}
                className="px-2 py-1 bg-sky-500/15 border border-sky-400/35 text-sky-300 font-mono text-[10px]"
              >
                +1 Blue
              </button>
              <button
                type="button"
                onClick={() => updateVote({ addVote: 2 })}
                className="px-2 py-1 bg-rose-500/15 border border-rose-400/35 text-rose-300 font-mono text-[10px]"
              >
                +1 Red
              </button>
              <button
                type="button"
                onClick={() => updateVote({ resetVotes: true })}
                className="p-1 bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 text-white/70"
                title="Reset semua suara ke 0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Vote Configuration */}
        <div className="space-y-2 text-xs">
          <input
            type="text"
            value={vote.question || ''}
            onChange={(e) => updateVote({ question: e.target.value })}
            placeholder="Pertanyaan (misal: SIAPA YANG AKAN MENANG?)"
            className="w-full bg-[#080a09] border border-white/15 px-2.5 py-1.5 text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={vote.opt1Key || '#1'}
              onChange={(e) => updateVote({ opt1Key: e.target.value })}
              placeholder="Keyword 1 (#1)"
              className="bg-[#080a09] border border-sky-400/35 px-2.5 py-1.5 font-mono text-[11px] text-sky-300"
            />
            <input
              type="text"
              value={vote.opt2Key || '#2'}
              onChange={(e) => updateVote({ opt2Key: e.target.value })}
              placeholder="Keyword 2 (#2)"
              className="bg-[#080a09] border border-rose-400/35 px-2.5 py-1.5 font-mono text-[11px] text-rose-300"
            />
            <input
              type="text"
              value={vote.opt1Label || ''}
              onChange={(e) => updateVote({ opt1Label: e.target.value })}
              placeholder={`Auto: ${state?.teams?.blue?.name || 'Blue'}`}
              className="bg-[#080a09] border border-white/12 px-2.5 py-1.5 text-[11px] text-white"
            />
            <input
              type="text"
              value={vote.opt2Label || ''}
              onChange={(e) => updateVote({ opt2Label: e.target.value })}
              placeholder={`Auto: ${state?.teams?.red?.name || 'Red'}`}
              className="bg-[#080a09] border border-white/12 px-2.5 py-1.5 text-[11px] text-white"
            />
          </div>
          <div className="flex items-center justify-between gap-2 font-mono text-[10.5px]">
            <select
              value={vote.position || 'top-right'}
              onChange={(e) => updateVote({ position: e.target.value })}
              className="bg-[#080a09] border border-white/15 px-2 py-1 text-white/80"
            >
              <option value="top-right">Posisi: Kanan Atas</option>
              <option value="bottom-right">Posisi: Kanan Bawah</option>
              <option value="bottom-left">Posisi: Kiri Bawah</option>
            </select>
            <label className="inline-flex items-center gap-1 text-white/55">
              <span>Auto-Hide (0=manual)</span>
              <input
                type="number"
                min={0}
                max={120}
                value={vote.durationSec ?? 0}
                onChange={(e) => updateVote({ durationSec: Number(e.target.value) || 0 })}
                className="w-12 bg-[#080a09] border border-white/15 px-1.5 py-0.5 text-center text-[#d4b675]"
              />
              <span>dtk</span>
            </label>
          </div>
        </div>
      </div>

      {/* ==================== COL 3 (4 COLS): POPUP IKLAN & SPONSOR ==================== */}
      <div className="xl:col-span-4 bg-[#0f1311] border border-white/[0.09] p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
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

        {/* Sponsor Global Settings: Position, Duration, Auto-Rotate */}
        <div className="bg-[#080a09] border border-white/[0.08] p-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
          <select
            value={sponsor.position || 'bottom-left'}
            onChange={(e) => updateSponsor({ position: e.target.value })}
            className="bg-[#0f1311] border border-white/15 px-2 py-1 text-white/80"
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
              className="w-11 bg-[#0f1311] border border-white/15 px-1 py-0.5 text-center text-[#4be392]"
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
            Auto-Rotate: {sponsor.autoRotate ? `TIAP ${sponsor.rotateIntervalMin || 3}M` : 'OFF'}
          </button>

          {sponsor.autoRotate && (
            <label className="inline-flex items-center gap-1 text-white/55">
              <span>Tiap</span>
              <input
                type="number"
                min={1}
                max={30}
                value={sponsor.rotateIntervalMin ?? 3}
                onChange={(e) => updateSponsor({ rotateIntervalMin: Number(e.target.value) || 3 })}
                className="w-10 bg-[#0f1311] border border-white/15 px-1 py-0.5 text-center text-[#d4b675]"
              />
              <span>mnt</span>
            </label>
          )}
        </div>

        {/* Sponsor Cards List */}
        <div className="flex-1 max-h-[290px] overflow-y-auto space-y-2 pr-0.5">
          {sponsorItems.map((it) => {
            const isLive = sponsor.visible && sponsor.activeId === it.id;
            return (
              <div
                key={it.id}
                className={`p-2.5 border space-y-2 ${
                  isLive
                    ? 'bg-[#d4b675]/12 border-[#d4b675]/60'
                    : 'bg-[#080a09] border-white/[0.08]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={it.badge || ''}
                    onChange={(e) => handleEditSponsorItem(it.id, { badge: e.target.value })}
                    placeholder="BADGE (SPONSOR)"
                    className="w-32 bg-[#0f1311] border border-white/10 px-2 py-0.5 font-mono text-[10px] text-[#d4b675] uppercase"
                  />
                  <div className="flex items-center gap-1">
                    <label className="px-2 py-1 bg-white/[0.05] hover:bg-white/[0.12] border border-white/12 font-mono text-[9.5px] text-white/75 cursor-pointer inline-flex items-center gap-1">
                      <Upload className="w-3 h-3" />
                      {uploadingId === it.id ? '...' : 'Gambar'}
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
                <input
                  type="text"
                  value={it.title || ''}
                  onChange={(e) => handleEditSponsorItem(it.id, { title: e.target.value })}
                  placeholder="Judul Sponsor / Iklan"
                  className="w-full bg-[#0f1311] border border-white/10 px-2 py-1 text-xs font-semibold text-white"
                />
                <input
                  type="text"
                  value={it.subtitle || ''}
                  onChange={(e) => handleEditSponsorItem(it.id, { subtitle: e.target.value })}
                  placeholder="Subjudul / Promo / Website"
                  className="w-full bg-[#0f1311] border border-white/10 px-2 py-1 text-[11px] text-white/75"
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
