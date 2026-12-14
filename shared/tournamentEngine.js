// Flexible Tournament Engine: Custom Teams, Group Draw, Group Stage, Runner-Up Qual, & Double/Single Elim Playoff

export function slugify(text = '') {
  const base = String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return base || `turnamen-${Date.now().toString(36)}`;
}

export function createDefaultParticipants(count = 26) {
  const n = Math.max(2, Math.min(64, Number(count) || 8));
  return Array.from({ length: n }, (_, i) => ({
    id: `t-${i + 1}`,
    name: `TIM ${String(i + 1).padStart(2, '0')}`,
    shortName: `T${String(i + 1).padStart(2, '0')}`,
    logo: '',
    players: ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5'],
    roles: ['exp', 'jungle', 'mid', 'roam', 'gold']
  }));
}

export const GAME_PRESETS = {
  mlbb: {
    id: 'mlbb',
    label: 'Mobile Legends',
    shortLabel: 'MLBB',
    subtitle: 'MOBILE LEGENDS: BANG BANG',
    format: 'versus',
    brPreset: 'ff',
    defaultTeamCount: 8,
    accent: '#25c471',
    desc: 'MOBA 5v5 · Group Stage, Playoff Bracket, Draft Pick Hero & HUD In-Game'
  },
  freefire: {
    id: 'freefire',
    label: 'Free Fire',
    shortLabel: 'FREE FIRE',
    subtitle: 'FREE FIRE BATTLE ROYALE',
    format: 'battle-royale',
    brPreset: 'ff',
    defaultTeamCount: 12,
    accent: '#f59e0b',
    desc: 'Battle Royale · Lobby 12 Squad, Poin Resmi FF (Booyah 12pt + Kill 1pt) & Overlay BR'
  },
  pubgm: {
    id: 'pubgm',
    label: 'PUBG Mobile',
    shortLabel: 'PUBG MOBILE',
    subtitle: 'PUBG MOBILE TOURNAMENT',
    format: 'battle-royale',
    brPreset: 'pubgm',
    defaultTeamCount: 16,
    accent: '#38bdf8',
    desc: 'Battle Royale · Lobby 16 Squad, Poin Resmi PUBGM (WWCD 10pt + Kill 1pt) & Overlay BR'
  }
};

export function resolveTournamentGame(t = {}) {
  if (t.game === 'freefire' || t.game === 'pubgm' || t.game === 'mlbb') return t.game;
  if (t.format === 'battle-royale') return t.brPreset === 'pubgm' ? 'pubgm' : 'freefire';
  return 'mlbb';
}

export function createDefaultTournament(overrides = {}) {
  const game = resolveTournamentGame(overrides);
  const preset = GAME_PRESETS[game] || GAME_PRESETS.mlbb;
  const name = overrides.name || (game === 'freefire' ? 'KG2 FREE FIRE CUP' : game === 'pubgm' ? 'KG2 PUBG MOBILE CUP' : 'KG2 CLASH INTERNAL LEAGUE');
  const teamCount = overrides.teamCount ?? (game === 'mlbb' ? 26 : preset.defaultTeamCount);
  const defaultTeams = overrides.participants || createDefaultParticipants(teamCount);

  return {
    id: overrides.id || `trn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    slug: overrides.slug || slugify(name),
    name,
    game,
    subtitle: overrides.subtitle || preset.subtitle,
    logo: overrides.logo || '/brand/kg2-main-logo.png',
    visibility: overrides.visibility || 'public', // 'public' | 'private'
    status: overrides.status || 'setup', // 'setup' | 'draw' | 'live' | 'completed'
    format: overrides.format || preset.format, // 'versus' (5v5/1v1) | 'battle-royale' (FF/PUBGM)
    brPreset: overrides.brPreset || preset.brPreset, // 'ff' | 'pubgm'
    wizardStep: overrides.wizardStep || 1,
    config: {
      enableGroupStage: true,
      groupCount: 6, // Default KG2: 6 Groups (A-F)
      groupAdvanceCount: 1,
      enableRunnerUpQual: true, // Default KG2: 6 Runner-ups -> 2 Qual Groups
      qualGroupCount: 2,
      qualAdvanceCount: 1,
      playoffSize: 8, // 8 or 4
      playoffFormat: 'double', // 'double' (Upper+Lower) | 'single'
      groupBestOf: 3,
      qualBestOf: 3,
      playoffBestOf: 3,
      grandFinalBestOf: 5,
      ...(overrides.config || {})
    },
    participants: defaultTeams,
    groups: overrides.groups || [], // [{ id, name, teamIds: [], matches: [{ id, blueId, redId, blueScore, redScore, completed }] }]
    qualGroups: overrides.qualGroups || [], // Same structure for Runner-Up Qualification
    playoffMatches: overrides.playoffMatches || [], // Double or Single Elimination bracket matches
    brRounds: overrides.brRounds || [], // Battle Royale rounds: [{ id, name, map, completed, entries: [{ teamId, rank, kills }] }]
    overlayGroupPage: overrides.overlayGroupPage || 'groups', // 'groups' | 'qual'
    createdAt: overrides.createdAt || Date.now(),
    updatedAt: Date.now()
  };
}

export function buildEmptyGroups(groupCount, prefix = 'grp', labelPrefix = 'GROUP') {
  const count = Math.max(1, Math.min(12, Number(groupCount) || 4));
  const letters = 'ABCDEFGHIJKL';
  return Array.from({ length: count }, (_, i) => ({
    id: `${prefix}-${i + 1}`,
    name:
      labelPrefix === 'GROUP'
        ? `GROUP ${letters[i] || i + 1}`
        : `${labelPrefix} ${i + 1}`,
    teamIds: [],
    matches: []
  }));
}

export function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateRoundRobinMatches(prefix, teamIds) {
  const matches = [];
  let idx = 1;
  for (let i = 0; i < teamIds.length; i++) {
    for (let j = i + 1; j < teamIds.length; j++) {
      matches.push({
        id: `${prefix}-m${idx++}`,
        blueId: teamIds[i],
        redId: teamIds[j],
        blueScore: 0,
        redScore: 0,
        completed: false
      });
    }
  }
  return matches;
}

// Evenly distribute N teams across G groups (e.g., 26 teams / 6 groups -> 5, 5, 4, 4, 4, 4)
export function drawGroups(teamIds, groupCount, prefix = 'grp', labelPrefix = 'GROUP') {
  const count = Math.max(1, Math.min(12, Number(groupCount) || 6));
  const shuffled = shuffleArray(teamIds);
  const buckets = Array.from({ length: count }, () => []);
  shuffled.forEach((tid, i) => {
    buckets[i % count].push(tid);
  });

  const letters = 'ABCDEFGHIJKL';
  return buckets.map((ids, i) => ({
    id: `${prefix}-${i + 1}`,
    name:
      labelPrefix === 'GROUP'
        ? `GROUP ${letters[i] || i + 1}`
        : `${labelPrefix} ${i + 1}`,
    teamIds: ids,
    matches: generateRoundRobinMatches(`${prefix}-${i + 1}`, ids)
  }));
}

export function formatDurationSec(totalSec) {
  const s = Math.max(0, Math.round(Number(totalSec) || 0));
  if (!s) return '—';
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function parseDurationToSec(val) {
  if (typeof val === 'number' && Number.isFinite(val)) return Math.max(0, Math.round(val));
  const str = String(val || '').trim();
  if (!str) return 0;
  if (/^wo$/i.test(str)) return 900; // Official WO rule: 15:00
  const m = str.match(/^(\d{1,3})[:.](\d{2})$/);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  return 0;
}

export function computeGroupStandings(group) {
  const rows = {};
  (group.teamIds || []).forEach((tid) => {
    rows[tid] = {
      teamId: tid,
      played: 0,
      wins: 0,
      losses: 0,
      gameWin: 0,
      gameLoss: 0,
      gameDiff: 0,
      points: 0,
      winDurationSec: 0,
      winDurationCount: 0,
      kills: 0,
      deaths: 0,
      killDiff: 0,
      woWins: 0,
      woLosses: 0,
      isTiedPoints: false,
      tieMethod: null,
      tieReason: ''
    };
  });

  const completedMatches = (group.matches || []).filter((m) => m.completed);

  completedMatches.forEach((m) => {
    const b = rows[m.blueId];
    const r = rows[m.redId];
    if (!b || !r) return;

    const bs = Number(m.blueScore) || 0;
    const rs = Number(m.redScore) || 0;
    const isWo = Boolean(m.isWo);
    const durSec =
      Number(m.durationSec) > 0
        ? Number(m.durationSec)
        : m.durationStr
          ? parseDurationToSec(m.durationStr)
          : isWo
            ? 900
            : 0;

    const bKills = Number.isFinite(Number(m.blueKills))
      ? Number(m.blueKills)
      : isWo
        ? bs > rs
          ? 10
          : 0
        : 0;
    const rKills = Number.isFinite(Number(m.redKills))
      ? Number(m.redKills)
      : isWo
        ? rs > bs
          ? 10
          : 0
        : 0;

    b.played += 1;
    r.played += 1;
    b.gameWin += bs;
    b.gameLoss += rs;
    r.gameWin += rs;
    r.gameLoss += bs;
    b.kills += bKills;
    b.deaths += rKills;
    r.kills += rKills;
    r.deaths += bKills;

    if (bs > rs) {
      b.wins += 1;
      b.points += 3;
      r.losses += 1;
      if (isWo) {
        b.woWins += 1;
        r.woLosses += 1;
      }
      if (durSec > 0) {
        b.winDurationSec += durSec;
        b.winDurationCount += 1;
      }
    } else if (rs > bs) {
      r.wins += 1;
      r.points += 3;
      b.losses += 1;
      if (isWo) {
        r.woWins += 1;
        b.woLosses += 1;
      }
      if (durSec > 0) {
        r.winDurationSec += durSec;
        r.winDurationCount += 1;
      }
    } else {
      b.points += 1;
      r.points += 1;
    }
  });

  // Allow optional group-level manual stats override (e.g., when only summary table is recorded like Group B)
  const statOverrides = group.teamStats || {};
  const list = Object.values(rows).map((row) => {
    const ov = statOverrides[row.teamId];
    const winDur =
      ov && Number(ov.winDurationSec) > 0 ? Number(ov.winDurationSec) : row.winDurationSec;
    const kills = ov && Number.isFinite(Number(ov.kills)) ? Number(ov.kills) : row.kills;
    const deaths = ov && Number.isFinite(Number(ov.deaths)) ? Number(ov.deaths) : row.deaths;
    return {
      ...row,
      winDurationSec: winDur,
      winDurationStr: formatDurationSec(winDur),
      kills,
      deaths,
      killDiff: kills - deaths,
      gameDiff: row.gameWin - row.gameLoss
    };
  });

  // Group rows by points to evaluate official tie-breaker chain:
  // (1) Head-to-Head -> (2) Total Durasi Menang Tercepat -> (3) Selisih Kill (+/-) -> (4) Game Diff
  const byPoints = new Map();
  list.forEach((row) => {
    if (!byPoints.has(row.points)) byPoints.set(row.points, []);
    byPoints.get(row.points).push(row);
  });

  const sortedPoints = Array.from(byPoints.keys()).sort((a, b) => b - a);
  const finalSorted = [];

  for (const pts of sortedPoints) {
    const bucket = byPoints.get(pts);
    if (bucket.length === 1) {
      finalSorted.push(bucket[0]);
      continue;
    }

    // Multiple teams tied on points (only annotate if they actually played & scored > 0)
    const tiedIds = new Set(bucket.map((r) => r.teamId));
    const h2hPts = new Map(bucket.map((r) => [r.teamId, 0]));
    completedMatches.forEach((m) => {
      if (!tiedIds.has(m.blueId) || !tiedIds.has(m.redId)) return;
      const bs = Number(m.blueScore) || 0;
      const rs = Number(m.redScore) || 0;
      if (bs > rs) h2hPts.set(m.blueId, (h2hPts.get(m.blueId) || 0) + 3);
      else if (rs > bs) h2hPts.set(m.redId, (h2hPts.get(m.redId) || 0) + 3);
    });

    const h2hValues = Array.from(h2hPts.values());
    const h2hDifferentiates = new Set(h2hValues).size > 1;
    const hasDurations = bucket.some((r) => r.winDurationSec > 0);
    const hasKillDiff = new Set(bucket.map((r) => r.killDiff)).size > 1;
    const killFirst = group.tieBreakerOrder === 'h2h-kill-duration';
    const miniLeagueKillDur = group.tieBreakerOrder === 'minileague-kill-duration';
    const miniLeagueDurKill = group.tieBreakerOrder === 'minileague-duration-kill';

    // Compute Mini-League stats strictly among tied teams (excluding bottom/WO teams!)
    const miniStats = new Map(
      bucket.map((r) => [r.teamId, { kills: 0, deaths: 0, winDurSec: 0 }])
    );
    completedMatches.forEach((m) => {
      if (!tiedIds.has(m.blueId) || !tiedIds.has(m.redId)) return;
      const bStat = miniStats.get(m.blueId);
      const rStat = miniStats.get(m.redId);
      const bs = Number(m.blueScore) || 0;
      const rs = Number(m.redScore) || 0;
      const bk = Number(m.blueKills) || 0;
      const rk = Number(m.redKills) || 0;
      const dur =
        Number(m.durationSec) > 0
          ? Number(m.durationSec)
          : m.durationStr
            ? parseDurationToSec(m.durationStr)
            : 0;
      bStat.kills += bk;
      bStat.deaths += rk;
      rStat.kills += rk;
      rStat.deaths += bk;
      if (bs > rs && dur > 0) bStat.winDurSec += dur;
      else if (rs > bs && dur > 0) rStat.winDurSec += dur;
    });

    bucket.sort((a, b) => {
      const ha = h2hPts.get(a.teamId) || 0;
      const hb = h2hPts.get(b.teamId) || 0;
      if (hb !== ha) return hb - ha;

      if (miniLeagueDurKill) {
        const ma = miniStats.get(a.teamId);
        const mb = miniStats.get(b.teamId);
        if (ma.winDurSec > 0 && mb.winDurSec > 0 && ma.winDurSec !== mb.winDurSec) {
          return ma.winDurSec - mb.winDurSec;
        }
        const kdA = ma.kills - ma.deaths;
        const kdB = mb.kills - mb.deaths;
        if (kdB !== kdA) return kdB - kdA;
      } else if (miniLeagueKillDur) {
        const ma = miniStats.get(a.teamId);
        const mb = miniStats.get(b.teamId);
        const kdA = ma.kills - ma.deaths;
        const kdB = mb.kills - mb.deaths;
        if (kdB !== kdA) return kdB - kdA;
        if (ma.winDurSec > 0 && mb.winDurSec > 0 && ma.winDurSec !== mb.winDurSec) {
          return ma.winDurSec - mb.winDurSec;
        }
      } else if (killFirst) {
        if (b.killDiff !== a.killDiff) return b.killDiff - a.killDiff;
        if (a.winDurationSec > 0 && b.winDurationSec > 0 && a.winDurationSec !== b.winDurationSec) {
          return a.winDurationSec - b.winDurationSec;
        }
      } else {
        // Faster total win duration ranks higher (smaller non-zero winDurationSec wins)
        if (a.winDurationSec > 0 && b.winDurationSec > 0 && a.winDurationSec !== b.winDurationSec) {
          return a.winDurationSec - b.winDurationSec;
        }
        if (b.killDiff !== a.killDiff) return b.killDiff - a.killDiff;
      }

      if (b.gameDiff !== a.gameDiff) return b.gameDiff - a.gameDiff;
      if (b.wins !== a.wins) return b.wins - a.wins;
      return b.gameWin - a.gameWin;
    });

    if (pts > 0) {
      bucket.forEach((row, idx) => {
        row.isTiedPoints = true;
        row.h2hPoints = h2hPts.get(row.teamId) || 0;
        const kdSign = row.killDiff >= 0 ? `+${row.killDiff}` : `${row.killDiff}`;
        if (h2hDifferentiates) {
          row.tieMethod = 'h2h';
          row.tieReason =
            idx === 0 ? 'Unggul Head-to-Head' : 'Kalah Head-to-Head';
        } else if (miniLeagueDurKill || miniLeagueKillDur) {
          const ms = miniStats.get(row.teamId);
          const mkd = ms.kills - ms.deaths;
          const mkdSign = mkd >= 0 ? `+${mkd}` : `${mkd}`;
          row.miniKills = ms.kills;
          row.miniDeaths = ms.deaths;
          row.miniKillDiff = mkd;
          row.miniWinDurStr = formatDurationSec(ms.winDurSec);
          row.tieMethod = miniLeagueDurKill ? 'minileague-duration-kill' : 'minileague-kill-duration';
          row.tieReason = miniLeagueDurKill
            ? `Durasi Win ${row.miniWinDurStr} · K/D ${mkdSign}`
            : `Mini-League: K/D ${ms.kills}/${ms.deaths} (${mkdSign}) · Durasi Win ${row.miniWinDurStr}`;
        } else if (killFirst) {
          row.tieMethod = 'kill-duration';
          const durPart = row.winDurationSec > 0 ? ` · Durasi ${row.winDurationStr}` : '';
          row.tieReason = `K/D ${row.kills}/${row.deaths} (${kdSign})${durPart}`;
        } else if (hasDurations && row.winDurationSec > 0) {
          row.tieMethod = 'duration';
          row.tieReason =
            idx === 0
              ? `Durasi Win ${row.winDurationStr} (Tercepat)`
              : `Durasi Win ${row.winDurationStr} (#${idx + 1})`;
        } else if (hasKillDiff) {
          row.tieMethod = 'killDiff';
          row.tieReason = `Selisih Kill ${kdSign}`;
        } else {
          row.tieMethod = 'gameDiff';
          row.tieReason = `Selisih Game ${row.gameDiff >= 0 ? '+' : ''}${row.gameDiff}`;
        }
      });
    }

    finalSorted.push(...bucket);
  }

  return finalSorted;
}

export function getGroupTieBreakerNotes(group, standings, teamMap) {
  const tiedBuckets = new Map();
  standings.forEach((row, idx) => {
    if (!row.isTiedPoints) return;
    if (!tiedBuckets.has(row.points)) tiedBuckets.set(row.points, []);
    tiedBuckets.get(row.points).push({ ...row, rank: idx + 1 });
  });

  const notes = [];
  for (const [pts, rows] of tiedBuckets.entries()) {
    const names = rows.map((r) => teamMap.get(r.teamId)?.name || r.teamId);
    const method = rows[0]?.tieMethod || 'duration';
    let title = `Penjelasan Tie-Breaker (${pts} Poin)`;
    let detail = '';

    if (method === 'minileague-duration-kill') {
      title = `Tie-Breaker ${pts} Poin (Tanpa vs #4)`;
      detail = 'Durasi menang tercepat lalu K/D (tanpa lawan peringkat #4):';
      const items = rows.map((r) => {
        const mkdSign = r.miniKillDiff >= 0 ? `+${r.miniKillDiff}` : `${r.miniKillDiff}`;
        return {
          rank: r.rank,
          name: teamMap.get(r.teamId)?.name || r.teamId,
          stat: `${r.miniWinDurStr} · K/D ${mkdSign}`
        };
      });
      notes.push({ points: pts, title, detail, items });
      continue;
    } else if (method === 'minileague-kill-duration') {
      title = `Tie-Breaker ${pts} Poin (Tanpa vs #4)`;
      detail = 'Cek K/D tertinggi lalu durasi menang tercepat:';
      const items = rows.map((r) => {
        const mkdSign = r.miniKillDiff >= 0 ? `+${r.miniKillDiff}` : `${r.miniKillDiff}`;
        return {
          rank: r.rank,
          name: teamMap.get(r.teamId)?.name || r.teamId,
          stat: `K/D ${mkdSign} · ${r.miniWinDurStr}`
        };
      });
      notes.push({ points: pts, title, detail, items });
      continue;
    } else if (method === 'kill-duration') {
      const rankSummary = rows
        .map((r) => {
          const nm = teamMap.get(r.teamId)?.name || r.teamId;
          const badge = r.rank === 1 ? 'Juara Grup' : r.rank === 2 ? 'Runner-Up' : `Pos #${r.rank}`;
          const kdSign = r.killDiff >= 0 ? `+${r.killDiff}` : `${r.killDiff}`;
          const woTag = r.woWins > 0 ? ', incl. WO' : '';
          return `#${r.rank} ${nm} (K/D ${r.kills}/${r.deaths} [${kdSign}] · Durasi ${r.winDurationStr}${woTag} → ${badge})`;
        })
        .join(' · ');
      detail = `${names.join(', ')} sama-sama meraih ${pts} poin dan saling mengalahkan (Head-to-Head seri), sehingga peringkat ditentukan berdasarkan Selisih Kill/Death (+/-) terlebih dahulu, lalu Total Durasi Menang Tercepat (WO = 15:00 & 10-0 Kill): ${rankSummary}.`;
    } else if (method === 'duration') {
      const rankSummary = rows
        .map((r) => {
          const nm = teamMap.get(r.teamId)?.name || r.teamId;
          const badge = r.rank === 1 ? 'Juara Grup' : r.rank === 2 ? 'Runner-Up' : `Pos #${r.rank}`;
          const woTag = r.woWins > 0 ? ' · incl. WO 15:00' : '';
          return `#${r.rank} ${nm} (${r.winDurationStr}${woTag} → ${badge})`;
        })
        .join(' · ');
      detail = `${names.join(', ')} sama-sama meraih ${pts} poin dan saling mengalahkan (Head-to-Head seri), sehingga peringkat ditentukan berdasarkan Total Durasi Menang Tercepat: ${rankSummary}.`;
    } else if (method === 'h2h') {
      const rankSummary = rows
        .map((r) => `#${r.rank} ${teamMap.get(r.teamId)?.name || r.teamId}`)
        .join(' → ');
      detail = `${names.join(' & ')} sama-sama meraih ${pts} poin. Peringkat ditentukan berdasarkan keunggulan Head-to-Head langsung: ${rankSummary}.`;
    } else if (method === 'killDiff') {
      const rankSummary = rows
        .map((r) => `#${r.rank} ${teamMap.get(r.teamId)?.name || r.teamId} (${r.killDiff >= 0 ? '+' : ''}${r.killDiff} Kill)`)
        .join(' · ');
      detail = `${names.join(', ')} sama-sama meraih ${pts} poin. Peringkat ditentukan berdasarkan Selisih Kill (+/-): ${rankSummary}.`;
    }

    if (detail) notes.push({ points: pts, title, detail });
  }
  return notes;
}

// Generate 8-Team or 4-Team Double Elimination (Upper + Lower + Grand Final) or Single Elimination
export function generatePlayoffBracket(seedTeamIds, format = 'double', size = 8) {
  const bracketSize = Number(size) === 4 ? 4 : 8;
  const seeds = Array.from({ length: bracketSize }, (_, i) => seedTeamIds[i] || null);

  if (format === 'single') {
    if (bracketSize === 4) {
      return [
        { id: 'sf-1', round: 'SEMIFINAL', bracket: 'upper', label: 'Semifinal 1', blueId: seeds[0], redId: seeds[3], blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'gf', slot: 'blue' } },
        { id: 'sf-2', round: 'SEMIFINAL', bracket: 'upper', label: 'Semifinal 2', blueId: seeds[1], redId: seeds[2], blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'gf', slot: 'red' } },
        { id: 'gf', round: 'GRAND FINAL', bracket: 'final', label: 'GRAND FINAL', blueId: null, redId: null, blueScore: 0, redScore: 0, completed: false }
      ];
    }
    return [
      { id: 'qf-1', round: 'QUARTERFINAL', bracket: 'upper', label: 'QF 1', blueId: seeds[0], redId: seeds[7], blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'sf-1', slot: 'blue' } },
      { id: 'qf-2', round: 'QUARTERFINAL', bracket: 'upper', label: 'QF 2', blueId: seeds[3], redId: seeds[4], blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'sf-1', slot: 'red' } },
      { id: 'qf-3', round: 'QUARTERFINAL', bracket: 'upper', label: 'QF 3', blueId: seeds[1], redId: seeds[6], blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'sf-2', slot: 'blue' } },
      { id: 'qf-4', round: 'QUARTERFINAL', bracket: 'upper', label: 'QF 4', blueId: seeds[2], redId: seeds[5], blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'sf-2', slot: 'red' } },
      { id: 'sf-1', round: 'SEMIFINAL', bracket: 'upper', label: 'Semifinal 1', blueId: null, redId: null, blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'gf', slot: 'blue' } },
      { id: 'sf-2', round: 'SEMIFINAL', bracket: 'upper', label: 'Semifinal 2', blueId: null, redId: null, blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'gf', slot: 'red' } },
      { id: 'gf', round: 'GRAND FINAL', bracket: 'final', label: 'GRAND FINAL', blueId: null, redId: null, blueScore: 0, redScore: 0, completed: false }
    ];
  }

  // Double Elimination (Upper + Lower + Grand Final)
  if (bracketSize === 4) {
    return [
      { id: 'ub-sf1', round: 'UB SEMIFINAL', bracket: 'upper', label: 'UB SF 1', blueId: seeds[0], redId: seeds[3], blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'ub-f', slot: 'blue' }, loseNext: { matchId: 'lb-sf', slot: 'blue' } },
      { id: 'ub-sf2', round: 'UB SEMIFINAL', bracket: 'upper', label: 'UB SF 2', blueId: seeds[1], redId: seeds[2], blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'ub-f', slot: 'red' }, loseNext: { matchId: 'lb-sf', slot: 'red' } },
      { id: 'ub-f', round: 'UPPER FINAL', bracket: 'upper', label: 'Upper Final', blueId: null, redId: null, blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'gf', slot: 'blue' }, loseNext: { matchId: 'lb-f', slot: 'blue' } },
      { id: 'lb-sf', round: 'LB SEMIFINAL', bracket: 'lower', label: 'LB Semifinal', blueId: null, redId: null, blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'lb-f', slot: 'red' } },
      { id: 'lb-f', round: 'LOWER FINAL', bracket: 'lower', label: 'Lower Final', blueId: null, redId: null, blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'gf', slot: 'red' } },
      { id: 'gf', round: 'GRAND FINAL', bracket: 'final', label: 'GRAND FINAL', blueId: null, redId: null, blueScore: 0, redScore: 0, completed: false }
    ];
  }

  // Standard 8-Team Double Elimination (KG2 Clash Playoff Bracket!)
  return [
    // Upper Bracket Quarterfinals (4 matches)
    { id: 'ub-qf1', round: 'UB QUARTERFINAL', bracket: 'upper', label: 'UB QF 1', blueId: seeds[0], redId: seeds[7], blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'ub-sf1', slot: 'blue' }, loseNext: { matchId: 'lb-r1-1', slot: 'blue' } },
    { id: 'ub-qf2', round: 'UB QUARTERFINAL', bracket: 'upper', label: 'UB QF 2', blueId: seeds[3], redId: seeds[4], blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'ub-sf1', slot: 'red' }, loseNext: { matchId: 'lb-r1-1', slot: 'red' } },
    { id: 'ub-qf3', round: 'UB QUARTERFINAL', bracket: 'upper', label: 'UB QF 3', blueId: seeds[1], redId: seeds[6], blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'ub-sf2', slot: 'blue' }, loseNext: { matchId: 'lb-r1-2', slot: 'blue' } },
    { id: 'ub-qf4', round: 'UB QUARTERFINAL', bracket: 'upper', label: 'UB QF 4', blueId: seeds[2], redId: seeds[5], blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'ub-sf2', slot: 'red' }, loseNext: { matchId: 'lb-r1-2', slot: 'red' } },

    // Upper Bracket Semifinals (2 matches)
    { id: 'ub-sf1', round: 'UB SEMIFINAL', bracket: 'upper', label: 'UB SF 1', blueId: null, redId: null, blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'ub-f', slot: 'blue' }, loseNext: { matchId: 'lb-qf2', slot: 'blue' } },
    { id: 'ub-sf2', round: 'UB SEMIFINAL', bracket: 'upper', label: 'UB SF 2', blueId: null, redId: null, blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'ub-f', slot: 'red' }, loseNext: { matchId: 'lb-qf1', slot: 'blue' } },

    // Upper Bracket Final (1 match)
    { id: 'ub-f', round: 'UPPER FINAL', bracket: 'upper', label: 'Upper Final', blueId: null, redId: null, blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'gf', slot: 'blue' }, loseNext: { matchId: 'lb-f', slot: 'blue' } },

    // Lower Bracket Round 1 (2 matches: UB QF losers)
    { id: 'lb-r1-1', round: 'LB ROUND 1', bracket: 'lower', label: 'LB R1-1', blueId: null, redId: null, blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'lb-qf1', slot: 'red' } },
    { id: 'lb-r1-2', round: 'LB ROUND 1', bracket: 'lower', label: 'LB R1-2', blueId: null, redId: null, blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'lb-qf2', slot: 'red' } },

    // Lower Bracket Quarterfinals (2 matches: UB SF losers vs LB R1 winners)
    { id: 'lb-qf1', round: 'LB QUARTERFINAL', bracket: 'lower', label: 'LB QF 1', blueId: null, redId: null, blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'lb-sf', slot: 'blue' } },
    { id: 'lb-qf2', round: 'LB QUARTERFINAL', bracket: 'lower', label: 'LB QF 2', blueId: null, redId: null, blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'lb-sf', slot: 'red' } },

    // Lower Bracket Semifinal (1 match)
    { id: 'lb-sf', round: 'LB SEMIFINAL', bracket: 'lower', label: 'LB Semifinal', blueId: null, redId: null, blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'lb-f', slot: 'red' } },

    // Lower Bracket Final (1 match: UB Final loser vs LB SF winner)
    { id: 'lb-f', round: 'LOWER FINAL', bracket: 'lower', label: 'Lower Final', blueId: null, redId: null, blueScore: 0, redScore: 0, completed: false, winNext: { matchId: 'gf', slot: 'red' } },

    // GRAND FINAL
    { id: 'gf', round: 'GRAND FINAL', bracket: 'final', label: 'GRAND FINAL', blueId: null, redId: null, blueScore: 0, redScore: 0, completed: false }
  ];
}

// Repair Excel imports that contain only four UB quarterfinal results.
// Keep their IDs and scores so linked Live Studio sessions remain valid.
export function continueImportedPlayoffBracket(matches, config = {}) {
  if (!Array.isArray(matches) || matches.length !== 4 ||
      config.playoffFormat !== 'double' || Number(config.playoffSize) !== 8) return matches;

  const byNumber = new Map();
  const teams = new Set();
  for (const match of matches) {
    const label = String(match.label || '');
    const round = String(match.round || '');
    const numberMatch = (label.match(/\b(?:UB\s*)?(?:QF|QUARTER[\s-]?FINAL)\s*([1-4])\b/i) ||
      round.match(/\b(?:UB\s*)?(?:QF|QUARTER[\s-]?FINAL)\s*([1-4])\b/i));
    const number = Number(numberMatch?.[1]);
    if (!number || byNumber.has(number) || !match.blueId || !match.redId || match.blueId === match.redId) return matches;
    byNumber.set(number, match);
    teams.add(match.blueId);
    teams.add(match.redId);
  }
  if (byNumber.size !== 4 || teams.size !== 8) return matches;

  const template = generatePlayoffBracket([], 'double', 8);
  const futureIds = new Set(template.slice(4).map((match) => match.id));
  if (matches.some((match) => futureIds.has(match.id))) return matches;
  const firstRound = template.slice(0, 4).map((slot, index) => ({
    ...byNumber.get(index + 1),
    round: slot.round,
    bracket: 'upper',
    winNext: slot.winNext,
    loseNext: slot.loseNext
  }));
  return [...firstRound, ...template.slice(4)];
}

// Re-propagate all completed playoff match winners & losers cleanly
export function propagatePlayoffBracket(matches) {
  const list = matches.map((m) => ({ ...m }));
  const byId = new Map(list.map((m) => [m.id, m]));

  const derivedSlots = new Map();
  for (const match of list) {
    for (const edge of [match.winNext, match.loseNext]) {
      if (!edge || !byId.has(edge.matchId)) continue;
      if (!derivedSlots.has(edge.matchId)) derivedSlots.set(edge.matchId, new Set());
      derivedSlots.get(edge.matchId).add(edge.slot === 'blue' ? 'blueId' : 'redId');
    }
  }
  for (const match of list) {
    for (const slot of derivedSlots.get(match.id) || []) match[slot] = null;
  }

  for (const m of list) {
    const previous = matches.find((match) => match.id === m.id);
    if (derivedSlots.has(m.id) &&
        (m.blueId !== previous?.blueId || m.redId !== previous?.redId)) {
      m.blueScore = 0;
      m.redScore = 0;
      m.completed = false;
    }
    if (!m.completed || !m.blueId || !m.redId) continue;
    const bs = Number(m.blueScore) || 0;
    const rs = Number(m.redScore) || 0;
    if (bs === rs) continue;

    const winnerId = bs > rs ? m.blueId : m.redId;
    const loserId = bs > rs ? m.redId : m.blueId;

    if (m.winNext && byId.has(m.winNext.matchId)) {
      const target = byId.get(m.winNext.matchId);
      target[m.winNext.slot === 'blue' ? 'blueId' : 'redId'] = winnerId;
    }
    if (m.loseNext && byId.has(m.loseNext.matchId)) {
      const target = byId.get(m.loseNext.matchId);
      target[m.loseNext.slot === 'blue' ? 'blueId' : 'redId'] = loserId;
    }
  }
  return list;
}

// ==================== BATTLE ROYALE SCORING ENGINE (FREE FIRE / PUBGM / BLOOD STRIKE) ====================
export const BR_POINT_PRESETS = {
  ff: {
    name: 'Free Fire (FFWS Standard)',
    winLabel: 'BOOYAH',
    killPoint: 1,
    placement: [12, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 0]
  },
  pubgm: {
    name: 'PUBG Mobile (PMGC Standard)',
    winLabel: 'WWCD',
    killPoint: 1,
    placement: [10, 6, 5, 4, 3, 2, 1, 1, 0, 0, 0, 0]
  }
};

export function getBrPlacementPoints(rank, preset = 'ff') {
  const r = Number(rank) || 0;
  if (r <= 0) return 0;
  const table = (BR_POINT_PRESETS[preset] || BR_POINT_PRESETS.ff).placement;
  return table[r - 1] ?? 0;
}

export function createDefaultBrRounds(participants = [], count = 4, preset = 'ff') {
  const maps =
    preset === 'pubgm'
      ? ['ERANGEL', 'MIRAMAR', 'SANHOK', 'VIKENDI', 'RONDO', 'ERANGEL']
      : ['BERMUDA', 'PURGATORY', 'KALAHARI', 'ALPINE', 'NEXTERRA', 'SOLARA'];
  const n = Math.max(1, Math.min(12, Number(count) || 4));
  return Array.from({ length: n }, (_, i) => ({
    id: `br-r${i + 1}`,
    name: `MATCH ${i + 1}`,
    map: maps[i % maps.length],
    completed: false,
    entries: participants.map((t) => ({
      teamId: t.id,
      rank: 0,
      kills: 0
    }))
  }));
}

export function computeBrStandings(brRounds = [], participants = [], preset = 'ff') {
  const cfg = BR_POINT_PRESETS[preset] || BR_POINT_PRESETS.ff;
  const statsMap = new Map();

  participants.forEach((t) => {
    statsMap.set(t.id, {
      teamId: t.id,
      played: 0,
      booyah: 0,
      placementPts: 0,
      killPts: 0,
      totalPts: 0,
      bestRank: 99
    });
  });

  (brRounds || []).forEach((round) => {
    (round.entries || []).forEach((entry) => {
      if (!entry?.teamId) return;
      if (!statsMap.has(entry.teamId)) {
        statsMap.set(entry.teamId, {
          teamId: entry.teamId,
          played: 0,
          booyah: 0,
          placementPts: 0,
          killPts: 0,
          totalPts: 0,
          bestRank: 99
        });
      }
      const row = statsMap.get(entry.teamId);
      const rank = Number(entry.rank) || 0;
      const kills = Math.max(0, Number(entry.kills) || 0);
      if (rank > 0 || kills > 0 || round.completed) {
        if (rank > 0 || kills > 0) row.played += 1;
        if (rank === 1) row.booyah += 1;
        if (rank > 0 && rank < row.bestRank) row.bestRank = rank;
        const pPts = getBrPlacementPoints(rank, preset);
        const kPts = kills * cfg.killPoint;
        row.placementPts += pPts;
        row.killPts += kPts;
        row.totalPts += pPts + kPts;
      }
    });
  });

  return Array.from(statsMap.values()).sort((a, b) => {
    if (b.totalPts !== a.totalPts) return b.totalPts - a.totalPts;
    if (b.booyah !== a.booyah) return b.booyah - a.booyah;
    if (b.placementPts !== a.placementPts) return b.placementPts - a.placementPts;
    if (b.killPts !== a.killPts) return b.killPts - a.killPts;
    return a.bestRank - b.bestRank;
  });
}

