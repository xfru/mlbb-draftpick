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
    roles: ['exp', 'jungle', 'mid', 'gold', 'roam']
  }));
}

export function createDefaultTournament(overrides = {}) {
  const name = overrides.name || 'KG2 CLASH INTERNAL LEAGUE';
  const teamCount = overrides.teamCount ?? 26;
  const defaultTeams = overrides.participants || createDefaultParticipants(teamCount);

  return {
    id: overrides.id || `trn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    slug: overrides.slug || slugify(name),
    name,
    subtitle: overrides.subtitle || 'MOBILE LEGENDS: BANG BANG',
    logo: overrides.logo || '/brand/kg2-main-logo.png',
    visibility: overrides.visibility || 'public', // 'public' | 'private'
    status: overrides.status || 'setup', // 'setup' | 'draw' | 'live' | 'completed'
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
      points: 0
    };
  });

  (group.matches || []).forEach((m) => {
    if (!m.completed) return;
    const b = rows[m.blueId];
    const r = rows[m.redId];
    if (!b || !r) return;

    const bs = Number(m.blueScore) || 0;
    const rs = Number(m.redScore) || 0;
    b.played += 1;
    r.played += 1;
    b.gameWin += bs;
    b.gameLoss += rs;
    r.gameWin += rs;
    r.gameLoss += bs;

    if (bs > rs) {
      b.wins += 1;
      b.points += 3;
      r.losses += 1;
    } else if (rs > bs) {
      r.wins += 1;
      r.points += 3;
      b.losses += 1;
    } else {
      b.points += 1;
      r.points += 1;
    }
  });

  return Object.values(rows)
    .map((row) => ({ ...row, gameDiff: row.gameWin - row.gameLoss }))
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.gameDiff !== a.gameDiff) return b.gameDiff - a.gameDiff;
      if (b.wins !== a.wins) return b.wins - a.wins;
      return b.gameWin - a.gameWin;
    });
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

// Re-propagate all completed playoff match winners & losers cleanly
export function propagatePlayoffBracket(matches) {
  const list = matches.map((m) => ({ ...m }));
  const byId = new Map(list.map((m) => [m.id, m]));

  for (const m of list) {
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

