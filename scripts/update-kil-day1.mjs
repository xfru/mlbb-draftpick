import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  computeGroupStandings,
  generateRoundRobinMatches,
  generatePlayoffBracket,
  parseDurationToSec
} from '../shared/tournamentEngine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const TOURNAMENTS_FILE = path.join(ROOT, 'data', 'tournaments.json');
const LEGACY_TOURNAMENT_FILE = path.join(ROOT, 'data', 'tournament.json');

const db = JSON.parse(fs.readFileSync(TOURNAMENTS_FILE, 'utf-8'));
const list = db.list || db.tournaments || [];
const trn = list.find((t) => t.id === 'trn-kg2-internal-league') || list[0];
if (!trn) throw new Error('KIL S1 tournament not found');

// Ensure BO1 for group stage & set status live
trn.status = 'live';
trn.config = {
  ...trn.config,
  groupBestOf: 1,
  enableGroupStage: true,
  enableRunnerUpQual: true,
  qualGroupCount: 2,
  playoffSize: 8,
  playoffFormat: 'double'
};

const byName = new Map(trn.participants.map((p) => [p.name.toUpperCase().trim(), p.id]));
const tid = (name) => {
  const id = byName.get(name.toUpperCase().trim());
  if (!id) throw new Error(`Team not found: ${name}`);
  return id;
};

function applyMatches(group, results) {
  group.matches = results.map((r, i) => {
    const blueId = tid(r.blue);
    const redId = tid(r.red);
    const winnerId = tid(r.winner);
    const blueWon = winnerId === blueId;
    const isWo = Boolean(r.wo);
    const durStr = isWo ? '15:00' : r.dur || '';
    const durSec = isWo ? 900 : parseDurationToSec(durStr);
    const obj = {
      id: `${group.id}-m${i + 1}`,
      blueId,
      redId,
      blueScore: blueWon ? 1 : 0,
      redScore: blueWon ? 0 : 1,
      completed: true,
      isWo,
      durationStr: isWo ? 'WO (15:00)' : durStr,
      durationSec: durSec,
      scheduleTime: r.time || ''
    };
    if (Number.isFinite(r.bk)) obj.blueKills = r.bk;
    if (Number.isFinite(r.rk)) obj.redKills = r.rk;
    return obj;
  });
}

// ==================== GROUP A (10 Match BO1 — Full Kills & Durations) ====================
const grpA = trn.groups.find((g) => g.name.toUpperCase() === 'GROUP A');
applyMatches(grpA, [
  { time: '08:30', blue: 'NECRO PHANTOM', red: 'TKJ IS BACK', winner: 'NECRO PHANTOM', dur: '14:26', bk: 28, rk: 15 },
  { time: '08:30', blue: 'KACIW', red: 'THE GENDENG', winner: 'KACIW', dur: '20:28', bk: 20, rk: 13 },
  { time: '09:15', blue: 'ABUNAWAS', red: 'TKJ IS BACK', winner: 'TKJ IS BACK', dur: '12:42', bk: 7, rk: 32 },
  { time: '09:15', blue: 'NECRO PHANTOM', red: 'KACIW', winner: 'NECRO PHANTOM', dur: '14:41', bk: 20, rk: 16 },
  { time: '10:00', blue: 'ABUNAWAS', red: 'THE GENDENG', winner: 'THE GENDENG', wo: true },
  { time: '10:00', blue: 'TKJ IS BACK', red: 'KACIW', winner: 'KACIW', dur: '14:14', bk: 14, rk: 15 },
  { time: '10:45', blue: 'ABUNAWAS', red: 'KACIW', winner: 'KACIW', wo: true },
  { time: '10:45', blue: 'THE GENDENG', red: 'NECRO PHANTOM', winner: 'NECRO PHANTOM', dur: '10:58', bk: 5, rk: 21 },
  { time: '13:00', blue: 'ABUNAWAS', red: 'NECRO PHANTOM', winner: 'NECRO PHANTOM', wo: true },
  { time: '13:00', blue: 'THE GENDENG', red: 'TKJ IS BACK', winner: 'TKJ IS BACK', dur: '15:40', bk: 18, rk: 38 }
]);

// ==================== GROUP B (10 Match BO1 — Full Log, Durations & Kills) ====================
const grpB = trn.groups.find((g) => g.name.toUpperCase() === 'GROUP B');
delete grpB.teamStats;
applyMatches(grpB, [
  { time: '08:30', blue: 'RRQ OTW MSC', red: 'KELUARGA RONALDO', winner: 'RRQ OTW MSC', dur: '09:42', bk: 19 },
  { time: '08:30', blue: 'SEC HALIMA', red: 'ONC B', winner: 'ONC B', dur: '11:32', rk: 17 },
  { time: '09:15', blue: 'OPLOS PRIME', red: 'KELUARGA RONALDO', winner: 'KELUARGA RONALDO', dur: '25:40', rk: 25 },
  { time: '09:15', blue: 'RRQ OTW MSC', red: 'SEC HALIMA', winner: 'RRQ OTW MSC', dur: '10:29', bk: 15 },
  { time: '10:00', blue: 'OPLOS PRIME', red: 'ONC B', winner: 'OPLOS PRIME', dur: '15:39', bk: 21 },
  { time: '10:00', blue: 'KELUARGA RONALDO', red: 'SEC HALIMA', winner: 'KELUARGA RONALDO', wo: true },
  { time: '10:45', blue: 'OPLOS PRIME', red: 'SEC HALIMA', winner: 'OPLOS PRIME', wo: true },
  { time: '10:45', blue: 'ONC B', red: 'RRQ OTW MSC', winner: 'RRQ OTW MSC', dur: '13:19', rk: 19 },
  { time: '13:00', blue: 'OPLOS PRIME', red: 'RRQ OTW MSC', winner: 'RRQ OTW MSC', dur: '13:23', rk: 30 },
  { time: '13:00', blue: 'ONC B', red: 'KELUARGA RONALDO', winner: 'KELUARGA RONALDO', dur: '14:18', rk: 24 }
]);

// ==================== GROUP C (4 Tim termasuk *OKER — Tie-Breaker 3 Tim Teratas tanpa vs #4) ====================
const grpC = trn.groups.find((g) => g.name.toUpperCase() === 'GROUP C');
grpC.teamIds = [tid('PACE 900'), tid('BLOOD CRY'), tid('*OKER'), tid('PTPIWPIW')];
grpC.tieBreakerOrder = 'minileague-duration-kill';
applyMatches(grpC, [
  { time: '08:30', blue: 'PACE 900', red: 'PTPIWPIW', winner: 'PACE 900', dur: '13:30', bk: 12, rk: 3 },
  { time: '09:15', blue: 'BLOOD CRY', red: '*OKER', winner: 'BLOOD CRY', dur: '24:39', bk: 23, rk: 21 },
  { time: '10:00', blue: 'PACE 900', red: '*OKER', winner: 'PACE 900', dur: '24:41', bk: 24, rk: 16 },
  { time: '10:45', blue: 'PTPIWPIW', red: 'BLOOD CRY', winner: 'PTPIWPIW', dur: '16:59', bk: 24, rk: 8 },
  { time: '13:00', blue: 'PACE 900', red: 'BLOOD CRY', winner: 'BLOOD CRY', dur: '15:14', bk: 2, rk: 12 },
  { time: '13:45', blue: '*OKER', red: 'PTPIWPIW', winner: 'PTPIWPIW', wo: true }
]);

// ==================== GROUP D (6 Match BO1) ====================
const grpD = trn.groups.find((g) => g.name.toUpperCase() === 'GROUP D');
applyMatches(grpD, [
  { time: '08:30', blue: 'SHADOW 77', red: 'ONC C', winner: 'ONC C', wo: true },
  { time: '09:15', blue: 'OBRAK ABRIK TKJ 1', red: 'AWAS ADA RAJUU', winner: 'AWAS ADA RAJUU', dur: '15:23', rk: 22 },
  { time: '10:00', blue: 'SHADOW 77', red: 'AWAS ADA RAJUU', winner: 'AWAS ADA RAJUU', wo: true },
  { time: '10:45', blue: 'ONC C', red: 'OBRAK ABRIK TKJ 1', winner: 'OBRAK ABRIK TKJ 1', dur: '12:01', rk: 20 },
  { time: '13:00', blue: 'SHADOW 77', red: 'OBRAK ABRIK TKJ 1', winner: 'OBRAK ABRIK TKJ 1', wo: true },
  { time: '13:45', blue: 'AWAS ADA RAJUU', red: 'ONC C', winner: 'AWAS ADA RAJUU', dur: '14:46', bk: 23 }
]);

// ==================== GROUP E (6 Match BO1) ====================
const grpE = trn.groups.find((g) => g.name.toUpperCase() === 'GROUP E');
applyMatches(grpE, [
  { time: '08:30', blue: 'ONC A', red: 'KASI SLOW', winner: 'ONC A', wo: true },
  { time: '09:15', blue: 'TKJ3 X HALIMA', red: 'BIAWAK TKJ3', winner: 'TKJ3 X HALIMA', dur: '12:31', bk: 23, rk: 5 },
  { time: '10:00', blue: 'ONC A', red: 'BIAWAK TKJ3', winner: 'ONC A', dur: '19:37', bk: 21, rk: 17 },
  { time: '10:45', blue: 'KASI SLOW', red: 'TKJ3 X HALIMA', winner: 'TKJ3 X HALIMA', wo: true },
  { time: '13:00', blue: 'ONC A', red: 'TKJ3 X HALIMA', winner: 'TKJ3 X HALIMA', dur: '17:07', bk: 4, rk: 16 },
  { time: '13:45', blue: 'BIAWAK TKJ3', red: 'KASI SLOW', winner: 'BIAWAK TKJ3', wo: true }
]);

// ==================== GROUP F (6 Match BO1) ====================
const grpF = trn.groups.find((g) => g.name.toUpperCase() === 'GROUP F');
applyMatches(grpF, [
  { time: '08:30', blue: 'ROKCYGERUNG', red: 'EVOS TANGGUL', winner: 'EVOS TANGGUL', dur: '17:41', rk: 22 },
  { time: '09:15', blue: 'CAPCIPCUP', red: 'TIT4N DYN4STY', winner: 'TIT4N DYN4STY', dur: '13:03', rk: 17 },
  { time: '10:00', blue: 'ROKCYGERUNG', red: 'TIT4N DYN4STY', winner: 'TIT4N DYN4STY', dur: '15:17', rk: 22 },
  { time: '10:45', blue: 'EVOS TANGGUL', red: 'CAPCIPCUP', winner: 'EVOS TANGGUL', dur: '11:18', bk: 12 },
  { time: '13:00', blue: 'ROKCYGERUNG', red: 'CAPCIPCUP', winner: 'CAPCIPCUP', wo: true },
  { time: '13:45', blue: 'TIT4N DYN4STY', red: 'EVOS TANGGUL', winner: 'TIT4N DYN4STY', dur: '12:25', bk: 19 }
]);

// Compute winners & runner-ups from all 6 groups
const tm = new Map(trn.participants.map((p) => [p.id, p.name]));
const groupWinners = [];
const runnerUps = [];

console.log('\n=== VERIFIKASI KLASEMEN AKHIR GRUP A - F ===');
for (const g of trn.groups) {
  const st = computeGroupStandings(g);
  groupWinners.push(st[0].teamId);
  runnerUps.push(st[1].teamId);
  console.log(`\n${g.name}:`);
  st.forEach((r, idx) => {
    const tag = idx === 0 ? ' [JUARA GRUP]' : idx === 1 ? ' [RUNNER-UP]' : '';
    const tie = r.tieReason ? ` | Tie-Breaker: ${r.tieReason}` : '';
    console.log(
      `  #${idx + 1} ${tm.get(r.teamId).padEnd(20)} ${r.wins}W-${r.losses}L | ${String(r.points).padStart(2)} pts | Dur: ${r.winDurationStr}${tag}${tie}`
    );
  });
}

// Leave Runner-Up Qualification & Playoff Bracket empty/TBD until Live Roulette Draw!
trn.qualGroups = [
  {
    id: 'qual-1',
    name: 'QUAL GROUP 1 (MENUNGGU UNDIAN LIVE)',
    teamIds: [],
    matches: []
  },
  {
    id: 'qual-2',
    name: 'QUAL GROUP 2 (MENUNGGU UNDIAN LIVE)',
    teamIds: [],
    matches: []
  }
];

trn.playoffMatches = generatePlayoffBracket(
  [null, null, null, null, null, null, null, null],
  'double',
  8
);

trn.qualifiedPool = {
  groupWinners,
  runnerUps
};
trn.updatedAt = Date.now();

// Save to data/tournaments.json and sync legacy data/tournament.json
fs.writeFileSync(TOURNAMENTS_FILE, JSON.stringify(db, null, 2), 'utf-8');
if (fs.existsSync(LEGACY_TOURNAMENT_FILE)) {
  fs.writeFileSync(LEGACY_TOURNAMENT_FILE, JSON.stringify(trn, null, 2), 'utf-8');
}
console.log('\nSaved KIL S1 Day 1 full results! Runner-Up Qual & Playoff set to TBD (ready for Live Roulette Draw).');
