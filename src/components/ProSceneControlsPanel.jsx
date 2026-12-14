import React, { useState } from 'react';
import { Upload } from 'lucide-react';
import { CAMERA_SLOTS } from '../constants/cameras.js';
import { adminFetch } from '../utils/adminAuth.js';

export default function ProSceneControlsPanel({
  controlScene,
  state,
  heroes = [],
  emit,
  onToast
}) {
  const pro = state?.broadcast?.proScenes || {};
  const [uploadingSponsor, setUploadingSponsor] = useState(false);

  const updatePro = (section, patch) => {
    emit('broadcast:update', {
      proScenes: { [section]: patch }
    });
  };

  if (controlScene === 'post-match-stats') {
    const cfg = pro.postMatch || {};
    return (
      <div className="admin-bg-surface border border-white/[0.09] rounded-xl p-4 space-y-3">
        <div className="f-eyebrow">P1 · POST-MATCH STATISTICS</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <label className="space-y-1">
            <span className="text-white/55">Judul Layar</span>
            <input
              type="text"
              value={cfg.title || ''}
              onChange={(e) => updatePro('postMatch', { title: e.target.value })}
              className="f-input w-full px-2.5 py-1.5 text-xs"
            />
          </label>
          <label className="space-y-1">
            <span className="text-white/55">Total Damage Blue</span>
            <input
              type="text"
              value={cfg.blueDmg || ''}
              onChange={(e) => updatePro('postMatch', { blueDmg: e.target.value })}
              placeholder="142.5K"
              className="f-input w-full px-2.5 py-1.5 text-xs font-mono"
            />
          </label>
          <label className="space-y-1">
            <span className="text-white/55">Total Damage Red</span>
            <input
              type="text"
              value={cfg.redDmg || ''}
              onChange={(e) => updatePro('postMatch', { redDmg: e.target.value })}
              placeholder="118.2K"
              className="f-input w-full px-2.5 py-1.5 text-xs font-mono"
            />
          </label>
        </div>
        <p className="text-[11px] text-white/45">
          Kill, Gold, Turret, Turtle, Lord, Durasi, dan 5v5 Hero Pick otomatis ditarik dari data In-Game &amp; Draft aktif.
        </p>
      </div>
    );
  }

  if (controlScene === 'head-to-head') {
    const cfg = pro.headToHead || {};
    return (
      <div className="admin-bg-surface border border-white/[0.09] rounded-xl p-4 space-y-3">
        <div className="f-eyebrow">P2 · HEAD-TO-HEAD TEAM COMPARISON</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
          <label className="space-y-1">
            <span className="text-sky-300">Win Rate Blue</span>
            <input type="text" value={cfg.blueWinRate || ''} onChange={(e) => updatePro('headToHead', { blueWinRate: e.target.value })} className="f-input w-full px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="space-y-1">
            <span className="text-rose-300">Win Rate Red</span>
            <input type="text" value={cfg.redWinRate || ''} onChange={(e) => updatePro('headToHead', { redWinRate: e.target.value })} className="f-input w-full px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="space-y-1">
            <span className="text-sky-300">Avg Duration Blue</span>
            <input type="text" value={cfg.blueAvgTime || ''} onChange={(e) => updatePro('headToHead', { blueAvgTime: e.target.value })} className="f-input w-full px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="space-y-1">
            <span className="text-rose-300">Avg Duration Red</span>
            <input type="text" value={cfg.redAvgTime || ''} onChange={(e) => updatePro('headToHead', { redAvgTime: e.target.value })} className="f-input w-full px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="space-y-1">
            <span className="text-sky-300">First Blood Blue</span>
            <input type="text" value={cfg.blueFirstBlood || ''} onChange={(e) => updatePro('headToHead', { blueFirstBlood: e.target.value })} className="f-input w-full px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="space-y-1">
            <span className="text-rose-300">First Blood Red</span>
            <input type="text" value={cfg.redFirstBlood || ''} onChange={(e) => updatePro('headToHead', { redFirstBlood: e.target.value })} className="f-input w-full px-2.5 py-1.5 text-xs font-mono" />
          </label>
        </div>
      </div>
    );
  }

  if (controlScene === 'winner-interview') {
    const cfg = pro.interview || {};
    return (
      <div className="admin-bg-surface border border-white/[0.09] rounded-xl p-4 space-y-3">
        <div className="f-eyebrow">P3 · WINNER INTERVIEW CONTROLS</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
          <label className="space-y-1">
            <span className="text-white/55">Sumber Kamera</span>
            <select
              value={cfg.camSlot || 'casterFull'}
              onChange={(e) => updatePro('interview', { camSlot: e.target.value })}
              className="f-input w-full px-2 py-1.5 text-xs"
            >
              <option value="obs-transparent" className="admin-bg-surface">Transparan OBS</option>
              {CAMERA_SLOTS.map((c) => (
                <option key={c.id} value={c.id} className="admin-bg-surface">{c.shortLabel}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-white/55">Nama Pemain / Narasumber</span>
            <input type="text" value={cfg.guestName || ''} onChange={(e) => updatePro('interview', { guestName: e.target.value })} className="f-input w-full px-2.5 py-1.5 text-xs" />
          </label>
          <label className="space-y-1">
            <span className="text-white/55">Tim</span>
            <input type="text" value={cfg.guestTeam || ''} onChange={(e) => updatePro('interview', { guestTeam: e.target.value })} className="f-input w-full px-2.5 py-1.5 text-xs" />
          </label>
          <label className="space-y-1">
            <span className="text-white/55">Role</span>
            <input type="text" value={cfg.guestRole || ''} onChange={(e) => updatePro('interview', { guestRole: e.target.value })} className="f-input w-full px-2.5 py-1.5 text-xs" />
          </label>
          <label className="space-y-1">
            <span className="text-white/55">Topik Wawancara</span>
            <input type="text" value={cfg.topic || ''} onChange={(e) => updatePro('interview', { topic: e.target.value })} className="f-input w-full px-2.5 py-1.5 text-xs" />
          </label>
        </div>
      </div>
    );
  }

  if (controlScene === 'sponsor-full') {
    const cfg = pro.sponsor || {};
    const handleSponsorUpload = async (file) => {
      if (!file) return;
      setUploadingSponsor(true);
      try {
        const fd = new FormData();
        fd.append('file', file);
        const res = await adminFetch('/api/upload-media', { method: 'POST', body: fd });
        const json = await res.json();
        if (res.ok && json?.ok && json.url) {
          const isVideo = /\.(mp4|webm|mov)$/i.test(json.url);
          updatePro('sponsor', { mediaUrl: json.url, mediaType: isVideo ? 'video' : 'image' });
          onToast?.('Media sponsor ter-upload!');
        }
      } catch {
        onToast?.('Gagal upload media sponsor');
      } finally {
        setUploadingSponsor(false);
      }
    };

    return (
      <div className="admin-bg-surface border border-white/[0.09] rounded-xl p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="f-eyebrow">P4 · SPONSOR / IKLAN FULLSCREEN</div>
          <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#25c471]/20 border border-[#25c471]/50 text-[#4be392] font-semibold cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>{uploadingSponsor ? 'Uploading...' : 'Upload Poster / Video MP4'}</span>
            <input
              type="file"
              accept="image/*,video/mp4,video/webm"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                handleSponsorUpload(f);
              }}
            />
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <label className="space-y-1">
            <span className="text-white/55">Mode Tampilan</span>
            <select value={cfg.mediaType || 'poster'} onChange={(e) => updatePro('sponsor', { mediaType: e.target.value })} className="f-input w-full px-2 py-1.5 text-xs">
              <option value="poster" className="admin-bg-surface">Poster Teks + QR KG2</option>
              <option value="image" className="admin-bg-surface">Gambar Fullscreen</option>
              <option value="video" className="admin-bg-surface">Video MP4/WebM Fullscreen</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-white/55">Judul Sponsor</span>
            <input type="text" value={cfg.title || ''} onChange={(e) => updatePro('sponsor', { title: e.target.value })} className="f-input w-full px-2.5 py-1.5 text-xs" />
          </label>
          <label className="space-y-1">
            <span className="text-white/55">URL QR Promo</span>
            <input type="text" value={cfg.qrUrl || ''} onChange={(e) => updatePro('sponsor', { qrUrl: e.target.value })} placeholder="https://..." className="f-input w-full px-2.5 py-1.5 text-xs" />
          </label>
        </div>
      </div>
    );
  }

  if (controlScene === 'replay-frame') {
    const cfg = pro.replay || {};
    return (
      <div className="admin-bg-surface border border-white/[0.09] rounded-xl p-4 space-y-3 text-xs">
        <div className="f-eyebrow">P5 · INSTANT REPLAY / HIGHLIGHT FRAME</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <label className="space-y-1">
            <span className="text-white/55">Badge Pojok Kiri</span>
            <input type="text" value={cfg.badge || ''} onChange={(e) => updatePro('replay', { badge: e.target.value })} placeholder="REPLAY" className="f-input w-full px-2.5 py-1.5 text-xs" />
          </label>
          <label className="space-y-1">
            <span className="text-white/55">Sub-Label</span>
            <input type="text" value={cfg.label || ''} onChange={(e) => updatePro('replay', { label: e.target.value })} placeholder="INSTANT REPLAY" className="f-input w-full px-2.5 py-1.5 text-xs" />
          </label>
          <label className="space-y-1">
            <span className="text-white/55">Keterangan Momen (Bawah)</span>
            <input type="text" value={cfg.moment || ''} onChange={(e) => updatePro('replay', { moment: e.target.value })} placeholder="LORD STEAL / TEAMFIGHT WIPEOUT" className="f-input w-full px-2.5 py-1.5 text-xs" />
          </label>
        </div>
      </div>
    );
  }

  if (controlScene === 'meta-stats') {
    const cfg = pro.metaStats || {};
    const topPicks = Array.isArray(cfg.topPicks) ? cfg.topPicks : [];
    const topBans = Array.isArray(cfg.topBans) ? cfg.topBans : [];
    return (
      <div className="admin-bg-surface border border-white/[0.09] rounded-xl p-4 space-y-3 text-xs">
        <div className="f-eyebrow">P6 · TOP PICK &amp; BAN META STATS</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <div className="font-mono text-[10px] text-[#4be392] uppercase font-bold">Top 5 Picked Heroes</div>
            {topPicks.slice(0, 5).map((item, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <select
                  value={item.heroId || ''}
                  onChange={(e) => {
                    const next = [...topPicks];
                    next[i] = { ...item, heroId: e.target.value };
                    updatePro('metaStats', { topPicks: next });
                  }}
                  className="f-input flex-1 px-2 py-1 text-[11px]"
                >
                  {heroes.map((h) => (
                    <option key={h.id} value={h.id} className="admin-bg-surface">{h.name}</option>
                  ))}
                </select>
                <input
                  type="number"
                  value={item.picks ?? 0}
                  onChange={(e) => {
                    const next = [...topPicks];
                    next[i] = { ...item, picks: Number(e.target.value) || 0 };
                    updatePro('metaStats', { topPicks: next });
                  }}
                  className="f-input w-14 px-2 py-1 text-[11px] font-mono text-center"
                />
                <input
                  type="text"
                  value={item.winRate || ''}
                  onChange={(e) => {
                    const next = [...topPicks];
                    next[i] = { ...item, winRate: e.target.value };
                    updatePro('metaStats', { topPicks: next });
                  }}
                  placeholder="64%"
                  className="f-input w-14 px-2 py-1 text-[11px] font-mono text-center"
                />
              </div>
            ))}
          </div>
          <div className="space-y-1.5">
            <div className="font-mono text-[10px] text-rose-300 uppercase font-bold">Top 5 Banned Heroes</div>
            {topBans.slice(0, 5).map((item, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <select
                  value={item.heroId || ''}
                  onChange={(e) => {
                    const next = [...topBans];
                    next[i] = { ...item, heroId: e.target.value };
                    updatePro('metaStats', { topBans: next });
                  }}
                  className="f-input flex-1 px-2 py-1 text-[11px]"
                >
                  {heroes.map((h) => (
                    <option key={h.id} value={h.id} className="admin-bg-surface">{h.name}</option>
                  ))}
                </select>
                <input
                  type="number"
                  value={item.bans ?? 0}
                  onChange={(e) => {
                    const next = [...topBans];
                    next[i] = { ...item, bans: Number(e.target.value) || 0 };
                    updatePro('metaStats', { topBans: next });
                  }}
                  className="f-input w-16 px-2 py-1 text-[11px] font-mono text-center"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (controlScene === 'giveaway-full') {
    const cfg = pro.giveaway || {};
    return (
      <div className="admin-bg-surface border border-white/[0.09] rounded-xl p-4 space-y-3 text-xs">
        <div className="f-eyebrow">P7 · GIVEAWAY &amp; QR POLL FULLSCREEN</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <label className="space-y-1">
            <span className="text-white/55">Judul Giveaway</span>
            <input type="text" value={cfg.title || ''} onChange={(e) => updatePro('giveaway', { title: e.target.value })} className="f-input w-full px-2.5 py-1.5 text-xs" />
          </label>
          <label className="space-y-1">
            <span className="text-white/55">Kode Giveaway</span>
            <input type="text" value={cfg.code || ''} onChange={(e) => updatePro('giveaway', { code: e.target.value })} className="f-input w-full px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="space-y-1">
            <span className="text-white/55">Hadiah</span>
            <input type="text" value={cfg.prize || ''} onChange={(e) => updatePro('giveaway', { prize: e.target.value })} className="f-input w-full px-2.5 py-1.5 text-xs" />
          </label>
          <label className="space-y-1">
            <span className="text-white/55">Link / URL QR Code</span>
            <input type="text" value={cfg.url || ''} onChange={(e) => updatePro('giveaway', { url: e.target.value })} className="f-input w-full px-2.5 py-1.5 text-xs" />
          </label>
        </div>
      </div>
    );
  }

  if (controlScene === 'br-booyah') {
    const cfg = pro.brBooyah || {};
    return (
      <div className="admin-bg-surface border border-white/[0.09] rounded-xl p-4 space-y-3 text-xs">
        <div className="f-eyebrow">BR2 · BOOYAH! / WWCD CELEBRATION</div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          <label className="space-y-1">
            <span className="text-white/55">Label Kemenangan</span>
            <select value={cfg.gameLabel || 'BOOYAH!'} onChange={(e) => updatePro('brBooyah', { gameLabel: e.target.value })} className="f-input w-full px-2 py-1.5 text-xs">
              <option value="BOOYAH!" className="admin-bg-surface">BOOYAH! (Free Fire)</option>
              <option value="WWCD!" className="admin-bg-surface">WWCD! (PUBG Mobile)</option>
              <option value="VICTORY!" className="admin-bg-surface">VICTORY!</option>
            </select>
          </label>
          <label className="space-y-1 col-span-2">
            <span className="text-white/55">Nama Squad Juara</span>
            <input type="text" value={cfg.teamName || ''} onChange={(e) => updatePro('brBooyah', { teamName: e.target.value })} className="f-input w-full px-2.5 py-1.5 text-xs" />
          </label>
          <label className="space-y-1">
            <span className="text-white/55">Elims / Kills</span>
            <input type="number" value={cfg.kills ?? 0} onChange={(e) => updatePro('brBooyah', { kills: Number(e.target.value) || 0, totalPts: (Number(e.target.value) || 0) + (Number(cfg.placementPts) || 0) })} className="f-input w-full px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="space-y-1">
            <span className="text-white/55">Placement Pts</span>
            <input type="number" value={cfg.placementPts ?? 12} onChange={(e) => updatePro('brBooyah', { placementPts: Number(e.target.value) || 0, totalPts: (Number(cfg.kills) || 0) + (Number(e.target.value) || 0) })} className="f-input w-full px-2.5 py-1.5 text-xs font-mono" />
          </label>
        </div>
      </div>
    );
  }

  return null;
}
