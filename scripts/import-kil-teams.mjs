import fs from 'fs';
import { drawGroups } from '../shared/tournamentEngine.js';

// 26 Official KIL Teams from "MEET THE TEAMS" poster
const KIL_TEAMS = [
  ['OBRAK ABRIK TKJ 1', 'OAT1'],
  ['TIT4N DYN4STY', 'T4DN'],
  ['BIAWAK TKJ3', 'BWTK'],
  ['BLOOD CRY', 'BCRY'],
  ['SHADOW 77', 'SH77'],
  ['*OKER', 'OKER'],
  ['TKJ IS BACK', 'TKJB'],
  ['THE GENDENG', 'GDDG'],
  ['PTPIWPIW', 'PIWP'],
  ['PACE 900', 'P900'],
  ['RRQ OTW MSC', 'RRQM'],
  ['KACIW', 'KCIW'],
  ['ONC A', 'ONCA'],
  ['ONC B', 'ONCB'],
  ['ONC C', 'ONCC'],
  ['KELUARGA RONALDO', 'KRNL'],
  ['ROKCYGERUNG', 'RCKG'],
  ['TKJ3 X HALIMA', 'TKJH'],
  ['SEC HALIMA', 'SECH'],
  ['CAPCIPCUP', 'CAPC'],
  ['AWAS ADA RAJUU', 'RAJU'],
  ['OPLOS PRIME', 'OPLS'],
  ['NECRO PHANTOM', 'NCRP'],
  ['EVOS TANGGUL', 'EVTG'],
  ['ABUNAWAS', 'ABNW'],
  ['KASI SLOW', 'KSLW']
];

const ROLES = ['exp', 'jungle', 'mid', 'gold', 'roam'];
const LOGO_URL = '/brand/kg2-esports-logo.png';

const participants = KIL_TEAMS.map(([name, shortName], idx) => ({
  id: `t-${idx + 1}`,
  name,
  shortName,
  logo: LOGO_URL,
  players: ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5'],
  roles: [...ROLES]
}));

const tournamentsPath = 'd:/Projects/mlbb-draftpick/data/tournaments.json';
const store = JSON.parse(fs.readFileSync(tournamentsPath, 'utf-8'));

const kilIdx = store.list.findIndex(
  (t) => t.slug === 'kil-kg2clash-internal-league' || t.id === 'trn-kg2-internal-league'
);

if (kilIdx >= 0) {
  const kil = store.list[kilIdx];
  // Re-draw 6 clean groups with the 26 official KIL teams (scores 0-0 ready for tournament / re-draw via Roulette)
  const freshGroups = drawGroups(
    participants.map((p) => p.id),
    kil.config?.groupCount || 6,
    'grp',
    'GROUP'
  );
  store.list[kilIdx] = {
    ...kil,
    logo: LOGO_URL,
    participants,
    groups: freshGroups,
    qualGroups: [],
    playoffMatches: [],
    updatedAt: Date.now()
  };

  // Also apply KG2 logo to all other teams across store if they have no logo
  store.list = store.list.map((t) => ({
    ...t,
    participants: (t.participants || []).map((p) => ({
      ...p,
      logo: p.logo || LOGO_URL
    }))
  }));

  fs.writeFileSync(tournamentsPath, JSON.stringify(store, null, 2), 'utf-8');
  fs.writeFileSync(
    'd:/Projects/mlbb-draftpick/data/tournament.json',
    JSON.stringify(store.list[kilIdx], null, 2),
    'utf-8'
  );
  console.log(`Updated KIL with ${participants.length} official teams & KG2 logo!`);
} else {
  console.error('KIL tournament not found in tournaments.json');
  process.exit(1);
}
