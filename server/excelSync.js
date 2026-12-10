import * as XLSX from 'xlsx';

export const VALID_ROLES = ['exp', 'jungle', 'mid', 'gold', 'roam'];

const ROLE_DISPLAY = {
  exp: 'EXP',
  jungle: 'Jungle',
  mid: 'Mid',
  gold: 'Gold',
  roam: 'Roam'
};

export function normalizeRole(raw, fallbackIdx = 0) {
  const s = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  if (!s) return VALID_ROLES[fallbackIdx % 5] || 'exp';
  if (s.includes('exp') || s.includes('offlane') || s.includes('fighter') || s === 'top') return 'exp';
  if (s.includes('jung') || s === 'jg' || s === 'jgl' || s.includes('core') || s.includes('hyper')) return 'jungle';
  if (s.includes('mid') || s.includes('mage')) return 'mid';
  if (s.includes('gold') || s === 'gld' || s === 'mm' || s.includes('marksman') || s.includes('adc') || s === 'bot') return 'gold';
  if (s.includes('roam') || s === 'rom' || s.includes('supp') || s.includes('tank')) return 'roam';
  return VALID_ROLES[fallbackIdx % 5] || 'exp';
}

export function normalizeBo(raw, fallback = 3) {
  const digits = String(raw || '').replace(/[^0-9]/g, '');
  const n = Number(digits);
  if ([1, 3, 5, 7].includes(n)) return n;
  return fallback;
}

function makeShortName(name, shortName) {
  const s = String(shortName || '').trim();
  if (s) return s.slice(0, 5).toUpperCase();
  const clean = String(name || '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 4)
    .toUpperCase();
  return clean || 'TEAM';
}

export function buildExcelWorkbookBuffer(tournament, state) {
  const wb = XLSX.utils.book_new();

  // 1. Gather current teams or sample teams
  const participants =
    Array.isArray(tournament?.participants) && tournament.participants.length > 0
      ? tournament.participants
      : [
          {
            id: 'sample-1',
            name: state?.teams?.blue?.name || 'RRQ HOSHI',
            shortName: state?.teams?.blue?.shortName || 'RRQ',
            players: state?.teams?.blue?.players || ['Dyrennn', 'Sutsujin', 'Rinz', 'Skylar', 'Idok'],
            roles: state?.teams?.blue?.roles || [...VALID_ROLES],
            logo: state?.teams?.blue?.logo || ''
          },
          {
            id: 'sample-2',
            name: state?.teams?.red?.name || 'ONIC ESPORTS',
            shortName: state?.teams?.red?.shortName || 'ONIC',
            players: state?.teams?.red?.players || ['Lutpiii', 'Kairi', 'Sanz', 'CW', 'Kiboy'],
            roles: state?.teams?.red?.roles || [...VALID_ROLES],
            logo: state?.teams?.red?.logo || ''
          }
        ];

  const teamMap = new Map(participants.map((t) => [t.id, t]));

  // Sheet 1: Tim & Player (1 row per team, easy overview)
  const teamRows = participants.map((t) => {
    const players = Array.isArray(t.players) ? t.players : [];
    const roles = Array.isArray(t.roles) ? t.roles : VALID_ROLES;
    const byRole = {};
    players.forEach((p, idx) => {
      const r = normalizeRole(roles[idx], idx);
      if (!byRole[r]) byRole[r] = p;
    });
    return {
      Tim: t.name || '',
      Singkatan: makeShortName(t.name, t.shortName),
      'EXP Lane': byRole.exp || players[0] || '',
      Jungler: byRole.jungle || players[1] || '',
      'Mid Lane': byRole.mid || players[2] || '',
      'Gold Lane': byRole.gold || players[3] || '',
      Roamer: byRole.roam || players[4] || '',
      'Logo URL': t.logo || ''
    };
  });

  const wsTeams = XLSX.utils.json_to_sheet(teamRows);
  wsTeams['!cols'] = [
    { wch: 24 },
    { wch: 12 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 28 }
  ];
  XLSX.utils.book_append_sheet(wb, wsTeams, 'Tim & Player');

  // Sheet 2: Player & Role (1 row per player with explicit Role type: EXP / Jungle / Mid / Gold / Roam)
  const playerRows = [];
  participants.forEach((t) => {
    const players = Array.isArray(t.players) ? t.players : [];
    const roles = Array.isArray(t.roles) ? t.roles : VALID_ROLES;
    for (let i = 0; i < 5; i++) {
      const r = normalizeRole(roles[i], i);
      playerRows.push({
        Tim: t.name || '',
        Singkatan: makeShortName(t.name, t.shortName),
        Player: players[i] || `Player ${i + 1}`,
        Role: ROLE_DISPLAY[r] || 'EXP'
      });
    }
  });

  const wsPlayers = XLSX.utils.json_to_sheet(playerRows);
  wsPlayers['!cols'] = [{ wch: 24 }, { wch: 12 }, { wch: 22 }, { wch: 14 }];
  XLSX.utils.book_append_sheet(wb, wsPlayers, 'Player & Role');

  // Sheet 3: Jadwal & BO
  const scheduleRows = [];
  if (tournament) {
    (tournament.groups || []).forEach((g) => {
      (g.matches || []).forEach((m, idx) => {
        const b = teamMap.get(m.blueId);
        const r = teamMap.get(m.redId);
        scheduleRows.push({
          Fase: 'Group',
          'Grup / Round': g.name || 'GROUP A',
          'Label Match': m.label || `MATCH ${idx + 1}`,
          'Tim Blue': b?.name || '',
          'Tim Red': r?.name || '',
          BO: normalizeBo(m.bestOf || tournament.config?.groupBestOf, 3),
          'Skor Blue': Number(m.blueScore) || 0,
          'Skor Red': Number(m.redScore) || 0,
          Waktu: m.scheduleTime || '',
          Status: m.completed ? 'SELESAI' : 'UPCOMING'
        });
      });
    });

    (tournament.qualGroups || []).forEach((g) => {
      (g.matches || []).forEach((m, idx) => {
        const b = teamMap.get(m.blueId);
        const r = teamMap.get(m.redId);
        scheduleRows.push({
          Fase: 'Qual',
          'Grup / Round': g.name || 'QUAL',
          'Label Match': m.label || `MATCH ${idx + 1}`,
          'Tim Blue': b?.name || '',
          'Tim Red': r?.name || '',
          BO: normalizeBo(m.bestOf || tournament.config?.qualBestOf, 3),
          'Skor Blue': Number(m.blueScore) || 0,
          'Skor Red': Number(m.redScore) || 0,
          Waktu: m.scheduleTime || '',
          Status: m.completed ? 'SELESAI' : 'UPCOMING'
        });
      });
    });

    (tournament.playoffMatches || []).forEach((m, idx) => {
      const b = teamMap.get(m.blueId);
      const r = teamMap.get(m.redId);
      const defaultBo =
        m.bracket === 'final'
          ? tournament.config?.grandFinalBestOf || 5
          : tournament.config?.playoffBestOf || 3;
      scheduleRows.push({
        Fase: 'Playoff',
        'Grup / Round': m.round || 'PLAYOFF',
        'Label Match': m.label || `PO-${idx + 1}`,
        'Tim Blue': b?.name || '',
        'Tim Red': r?.name || '',
        BO: normalizeBo(m.bestOf || defaultBo, defaultBo),
        'Skor Blue': Number(m.blueScore) || 0,
        'Skor Red': Number(m.redScore) || 0,
        Waktu: m.scheduleTime || '',
        Status: m.completed ? 'SELESAI' : 'UPCOMING'
      });
    });
  }

  if (scheduleRows.length === 0) {
    scheduleRows.push({
      Fase: 'Group',
      'Grup / Round': 'GROUP A',
      'Label Match': 'MATCH 1',
      'Tim Blue': participants[0]?.name || 'RRQ HOSHI',
      'Tim Red': participants[1]?.name || 'ONIC ESPORTS',
      BO: state?.match?.bestOf || 3,
      'Skor Blue': 0,
      'Skor Red': 0,
      Waktu: '19:00 WIB',
      Status: 'UPCOMING'
    });
  }

  const wsSchedule = XLSX.utils.json_to_sheet(scheduleRows);
  wsSchedule['!cols'] = [
    { wch: 12 },
    { wch: 18 },
    { wch: 16 },
    { wch: 22 },
    { wch: 22 },
    { wch: 8 },
    { wch: 11 },
    { wch: 11 },
    { wch: 14 },
    { wch: 12 }
  ];
  XLSX.utils.book_append_sheet(wb, wsSchedule, 'Jadwal & BO');

  // Sheet 4: Panduan
  const guideRows = [
    { Bagian: 'Role Valid (MLBB)', Nilai: 'EXP, Jungle, Mid, Gold, Roam', Catatan: 'Bisa ditulis singkat seperti EXP, JGL, MID, GLD, ROAM / Roamer / Jungler' },
    { Bagian: 'Format BO Valid', Nilai: '1, 3, 5, 7', Catatan: 'Boleh ditulis angka saja (3) atau BO3' },
    { Bagian: 'Fase Jadwal', Nilai: 'Group, Qual, Playoff', Catatan: 'Gunakan Group untuk babak grup, Playoff untuk bagan gugur' },
    { Bagian: 'Status Match', Nilai: 'UPCOMING / SELESAI', Catatan: 'Isi SELESAI jika pertandingan sudah berakhir beserta skornya' },
    { Bagian: 'Cara Sinkron', Nilai: 'Edit -> Save -> Import di Admin', Catatan: 'Upload file ini di menu Turnamen untuk otomatis sinkron ke Draft Pick, Match VS, Schedule & OBS!' }
  ];
  const wsGuide = XLSX.utils.json_to_sheet(guideRows);
  wsGuide['!cols'] = [{ wch: 22 }, { wch: 30 }, { wch: 68 }];
  XLSX.utils.book_append_sheet(wb, wsGuide, 'Panduan');

  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}

function getCol(row, candidates) {
  const keys = Object.keys(row || {});
  for (const cand of candidates) {
    const target = cand.toLowerCase().replace(/[^a-z0-9]/g, '');
    const found = keys.find(
      (k) => k.toLowerCase().replace(/[^a-z0-9]/g, '') === target
    );
    if (found !== undefined && row[found] !== undefined && String(row[found]).trim() !== '') {
      return String(row[found]).trim();
    }
  }
  return '';
}

export function parseExcelBuffer(buffer) {
  const wb = XLSX.read(buffer, { type: 'buffer' });
  const sheetNames = wb.SheetNames || [];

  const findSheet = (patterns) => {
    for (const p of patterns) {
      const hit = sheetNames.find((n) => n.toLowerCase().includes(p));
      if (hit) return wb.Sheets[hit];
    }
    return null;
  };

  const teamsMap = new Map(); // normalized team name -> team object

  // 1. Parse "Tim & Player" (wide format: 1 row per team)
  const wsTeams = findSheet(['tim & player', 'tim', 'team']);
  if (wsTeams) {
    const rows = XLSX.utils.sheet_to_json(wsTeams, { defval: '' });
    rows.forEach((row) => {
      const name = getCol(row, ['Tim', 'Nama Tim', 'Team', 'Team Name']);
      if (!name) return;
      const shortName = makeShortName(
        name,
        getCol(row, ['Singkatan', 'Short', 'ShortName', 'Tag', 'Kode'])
      );
      const logo = getCol(row, ['Logo URL', 'Logo', 'LogoUrl']);
      const players = [
        getCol(row, ['EXP Lane', 'EXP', 'Explaner', 'Player 1']) || 'Player 1',
        getCol(row, ['Jungler', 'Jungle', 'JGL', 'Player 2']) || 'Player 2',
        getCol(row, ['Mid Lane', 'Mid', 'Midlaner', 'Player 3']) || 'Player 3',
        getCol(row, ['Gold Lane', 'Gold', 'Goldlaner', 'MM', 'Player 4']) || 'Player 4',
        getCol(row, ['Roamer', 'Roam', 'Support', 'Player 5']) || 'Player 5'
      ];
      teamsMap.set(name.toLowerCase(), {
        name,
        shortName,
        logo,
        players,
        roles: [...VALID_ROLES]
      });
    });
  }

  // 2. Parse "Player & Role" (tall format: 1 row per player with explicit Role column)
  const wsPlayers = findSheet(['player & role', 'roster', 'player']);
  if (wsPlayers && wsPlayers !== wsTeams) {
    const rows = XLSX.utils.sheet_to_json(wsPlayers, { defval: '' });
    const grouped = new Map();
    rows.forEach((row) => {
      const teamName = getCol(row, ['Tim', 'Nama Tim', 'Team']);
      const playerName = getCol(row, ['Player', 'Nama Player', 'IGN', 'Nickname']);
      if (!teamName || !playerName) return;
      const key = teamName.toLowerCase();
      if (!grouped.has(key)) {
        grouped.set(key, {
          name: teamName,
          shortName: makeShortName(
            teamName,
            getCol(row, ['Singkatan', 'Short', 'Tag'])
          ),
          entries: []
        });
      }
      const roleRaw = getCol(row, ['Role', 'Lane', 'Type', 'Tipe', 'Posisi']);
      grouped.get(key).entries.push({
        player: playerName,
        role: normalizeRole(roleRaw, grouped.get(key).entries.length)
      });
    });

    grouped.forEach((g, key) => {
      const existing = teamsMap.get(key) || {
        name: g.name,
        shortName: g.shortName,
        logo: '',
        players: ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5'],
        roles: [...VALID_ROLES]
      };
      const players = [...existing.players];
      const roles = [...existing.roles];
      g.entries.slice(0, 5).forEach((entry, idx) => {
        players[idx] = entry.player;
        roles[idx] = entry.role;
      });
      teamsMap.set(key, {
        ...existing,
        name: g.name || existing.name,
        shortName: g.shortName || existing.shortName,
        players,
        roles
      });
    });
  }

  // 3. Parse "Jadwal & BO"
  const schedules = [];
  const wsSchedule = findSheet(['jadwal', 'schedule', 'match']);
  if (wsSchedule) {
    const rows = XLSX.utils.sheet_to_json(wsSchedule, { defval: '' });
    rows.forEach((row) => {
      const blueTeam = getCol(row, ['Tim Blue', 'Blue', 'Team Blue', 'Tim A', 'Tim Kiri']);
      const redTeam = getCol(row, ['Tim Red', 'Red', 'Team Red', 'Tim B', 'Tim Kanan']);
      if (!blueTeam && !redTeam) return;

      const phaseRaw = getCol(row, ['Fase', 'Phase', 'Stage', 'Tipe']).toLowerCase();
      const phase = phaseRaw.includes('play') || phaseRaw.includes('final')
        ? 'playoff'
        : phaseRaw.includes('qual')
          ? 'qual'
          : 'group';
      const groupOrRound =
        getCol(row, ['Grup / Round', 'Grup', 'Group', 'Round']) ||
        (phase === 'playoff' ? 'PLAYOFF' : 'GROUP A');
      const label = getCol(row, ['Label Match', 'Match', 'Label']) || '';
      const bestOf = normalizeBo(getCol(row, ['BO', 'Best Of', 'BestOf']), 3);
      const blueScore = Number(getCol(row, ['Skor Blue', 'Blue Score', 'Skor A'])) || 0;
      const redScore = Number(getCol(row, ['Skor Red', 'Red Score', 'Skor B'])) || 0;
      const scheduleTime = getCol(row, ['Waktu', 'Jam', 'Time', 'Jadwal']);
      const statusRaw = getCol(row, ['Status']).toLowerCase();
      const completed =
        statusRaw.includes('selesai') ||
        statusRaw.includes('done') ||
        statusRaw.includes('finish') ||
        statusRaw === 'true';

      schedules.push({
        phase,
        groupOrRound,
        label,
        blueTeam,
        redTeam,
        bestOf,
        blueScore,
        redScore,
        scheduleTime,
        completed
      });
    });
  }

  return {
    teams: Array.from(teamsMap.values()),
    schedules
  };
}
