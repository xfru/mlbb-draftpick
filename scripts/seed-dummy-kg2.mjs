import fs from 'fs';
import {
  drawGroups,
  generatePlayoffBracket,
  propagatePlayoffBracket
} from '../shared/tournamentEngine.js';

const ROLES = ['exp', 'jungle', 'mid', 'gold', 'roam'];

const TEAM_POOL = [
  ['AURA VALKYRIE', 'AURA', ['Raze', 'Kael', 'Vynn', 'Clover', 'Haze']],
  ['SHADOW REIGN', 'SHDW', ['Dante', 'Kuro', 'Zeph', 'Luxe', 'Nyx']],
  ['EMERALD KINGS', 'EMRK', ['fang', 'Sora', 'Miko', 'Vex', 'Atlas']],
  ['GOLDEN GUARD', 'GLDG', ['Leon', 'Kain', 'Riku', 'ciel', 'Bram']],
  ['OBSIDIAN WOLVES', 'OBSW', ['Fenrir', 'Jett', 'Ares', 'Nova', 'Rook']],
  ['VALIANT NOVA', 'VLNT', ['zer0', 'Kira', 'Lynx', 'Echo', 'Tusk']],
  ['PHANTOM BLADE', 'PHTM', ['Shin', 'Rei', 'Yoru', 'Kaze', 'zen']],
  ['CRIMSON TITANS', 'CRMS', ['Magnus', 'Axel', 'Pyro', 'Bolt', 'Crag']],
  ['CELESTIAL RADIANT', 'CLST', ['Orion', 'Sol', 'Vega', 'Lyra', 'Halo']],
  ['IRON LEGION', 'IRON', ['Knox', 'Grit', 'Slade', 'Flint', 'Ward']],
  ['TEMPEST FURY', 'TMPS', ['Gale', 'Surge', 'Volt', 'Frost', 'Cloud']],
  ['APEX PREDATOR', 'APEX', ['Rex', 'Hawk', 'Wolf', 'Viper', 'Bear']],
  ['ROYAL SOVEREIGN', 'ROYL', ['Duke', 'Earl', 'Baron', 'Knight', 'Page']],
  ['MYTHIC SYNDICATE', 'MYTH', ['Cipher', 'Ghost', 'Proxy', 'Glitch', 'Pulse']],
  ['VERDANT VIPERS', 'VRDN', ['Cobra', 'Mamba', 'Adder', 'Asp', 'Fangz']],
  ['SOLAR ECLIPSE', 'SOLR', ['Dusk', 'Dawn', 'Noon', 'Umbra', 'Flare']],
  ['ARCTIC ZERO', 'ARCT', ['hail', 'Rime', 'Glacier', 'Sleet', 'Drift']],
  ['STORM BREAKERS', 'STRM', ['Thor', 'Loki', 'Odin', 'Frey', 'Tyr']],
  ['VANGUARD ELITE', 'VNGD', ['Prime', 'Core', 'Edge', 'Peak', 'Base']],
  ['NIGHTFALL CREW', 'NGHT', ['Crow', 'Owl', 'Bat', 'Moth', 'Wren']],
  ['ZENITH FORCE', 'ZNTH', ['Sky', 'Star', 'Moon', 'Comet', 'Orbit']],
  ['SAVAGE DYNASTY', 'SVGE', ['Khan', 'zar', 'Shogun', 'Emir', 'Raja']],
  ['PRIME HORIZON', 'PRME', ['East', 'West', 'North', 'South', 'Axis']],
  ['OMEGA PROTOCOL', 'OMGA', ['Alpha', 'Beta', 'Delta', 'Sigma', 'Zeta']],
  ['HYPERION SQUAD', 'HYPR', ['Titan', 'Chrono', 'Hyper', 'Helios', 'Selene']],
  ['KG2 ALLSTARS', 'KG2A', ['Cawren', 'KairiX', 'SanzZ', 'Skylr', 'KiboyY']]
];

function makeTeams(count, offset = 0) {
  return Array.from({ length: count }, (_, i) => {
    const [name, shortName, players] = TEAM_POOL[(i + offset) % TEAM_POOL.length];
    return {
      id: `t-${i + 1}`,
      name,
      shortName,
      logo: '',
      players: [...players],
      roles: [...ROLES]
    };
  });
}

function simulateSomeMatches(groups, ratio = 0.65) {
  return groups.map((g, gi) => ({
    ...g,
    matches: g.matches.map((m, mi) => {
      const idx = gi * 7 + mi;
      if ((mi + gi) % 3 === 2 && ratio < 1) {
        return m;
      }
      const scores = [
        [2, 0],
        [2, 1],
        [1, 2],
        [0, 2]
      ][idx % 4];
      return {
        ...m,
        blueScore: scores[0],
        redScore: scores[1],
        completed: true
      };
    })
  }));
}

// 1. KG2 CLASH INTERNAL LEAGUE (26 Teams, 6 Groups + 2 Qual Groups + 8-Team Double Elim)
const kilTeams = makeTeams(26, 0);
const kilGroups = simulateSomeMatches(
  drawGroups(kilTeams.map((t) => t.id), 6, 'grp', 'GROUP'),
  0.7
);
const kilQualTeams = kilTeams.slice(6, 12).map((t) => t.id);
const kilQualGroups = simulateSomeMatches(
  drawGroups(kilQualTeams, 2, 'qual', 'QUAL GROUP'),
  0.5
);
let kilPlayoff = generatePlayoffBracket(
  kilTeams.slice(0, 8).map((t) => t.id),
  'double',
  8
);
kilPlayoff[0] = { ...kilPlayoff[0], blueScore: 2, redScore: 1, completed: true };
kilPlayoff[1] = { ...kilPlayoff[1], blueScore: 0, redScore: 2, completed: true };
kilPlayoff = propagatePlayoffBracket(kilPlayoff);

const trnLeague = {
  id: 'trn-kg2-internal-league',
  slug: 'kil-kg2clash-internal-league',
  name: 'KG2 CLASH INTERNAL LEAGUE',
  subtitle: 'SEASON 1 · MOBILE LEGENDS MAIN LEAGUE',
  logo: '/brand/kg2-main-logo.png',
  visibility: 'public',
  status: 'live',
  wizardStep: 3,
  config: {
    enableGroupStage: true,
    groupCount: 6,
    groupAdvanceCount: 1,
    enableRunnerUpQual: true,
    qualGroupCount: 2,
    qualAdvanceCount: 1,
    playoffSize: 8,
    playoffFormat: 'double',
    groupBestOf: 3,
    qualBestOf: 3,
    playoffBestOf: 3,
    grandFinalBestOf: 5
  },
  participants: kilTeams,
  groups: kilGroups,
  qualGroups: kilQualGroups,
  playoffMatches: kilPlayoff,
  overlayGroupPage: 'groups',
  createdAt: Date.now() - 86400000 * 5,
  updatedAt: Date.now()
};

// 2. KG2 CLASH INTERNAL CUP (16 Teams, 4 Groups + 8-Team Single Elim)
const cupTeams = makeTeams(16, 4);
const cupGroups = simulateSomeMatches(
  drawGroups(cupTeams.map((t) => t.id), 4, 'grp', 'GROUP'),
  1
);
let cupPlayoff = generatePlayoffBracket(
  cupTeams.slice(0, 8).map((t) => t.id),
  'single',
  8
);
cupPlayoff[0] = { ...cupPlayoff[0], blueScore: 2, redScore: 0, completed: true };
cupPlayoff[1] = { ...cupPlayoff[1], blueScore: 2, redScore: 1, completed: true };
cupPlayoff[2] = { ...cupPlayoff[2], blueScore: 1, redScore: 2, completed: true };
cupPlayoff[3] = { ...cupPlayoff[3], blueScore: 2, redScore: 0, completed: true };
cupPlayoff = propagatePlayoffBracket(cupPlayoff);

const trnCup = {
  id: 'trn-kg2-internal-cup',
  slug: 'kg2-clash-internal-cup',
  name: 'KG2 CLASH INTERNAL CUP',
  subtitle: 'SEASON 1 · COMMUNITY KNOCKOUT CUP',
  logo: '/brand/kg2-emblem.png',
  visibility: 'public',
  status: 'live',
  wizardStep: 3,
  config: {
    enableGroupStage: true,
    groupCount: 4,
    groupAdvanceCount: 2,
    enableRunnerUpQual: false,
    qualGroupCount: 2,
    qualAdvanceCount: 1,
    playoffSize: 8,
    playoffFormat: 'single',
    groupBestOf: 3,
    qualBestOf: 3,
    playoffBestOf: 3,
    grandFinalBestOf: 5
  },
  participants: cupTeams,
  groups: cupGroups,
  qualGroups: [],
  playoffMatches: cupPlayoff,
  overlayGroupPage: 'groups',
  createdAt: Date.now() - 86400000 * 10,
  updatedAt: Date.now() - 3600000 * 3
};

// 3. KG2 CLASH SHOWDOWN LEAGUE (8 Elite Teams, Direct Double Elim Playoff)
const showdownTeams = makeTeams(8, 12);
let showdownPlayoff = generatePlayoffBracket(
  showdownTeams.map((t) => t.id),
  'double',
  8
);
showdownPlayoff[0] = { ...showdownPlayoff[0], blueScore: 2, redScore: 1, completed: true };
showdownPlayoff[1] = { ...showdownPlayoff[1], blueScore: 2, redScore: 0, completed: true };
showdownPlayoff[2] = { ...showdownPlayoff[2], blueScore: 0, redScore: 2, completed: true };
showdownPlayoff[3] = { ...showdownPlayoff[3], blueScore: 1, redScore: 2, completed: true };
showdownPlayoff = propagatePlayoffBracket(showdownPlayoff);

const trnShowdown = {
  id: 'trn-kg2-showdown-league',
  slug: 'kg2-clash-showdown-league',
  name: 'KG2 CLASH SHOWDOWN LEAGUE',
  subtitle: 'SEASON 1 · INVITATIONAL SHOWDOWN',
  logo: '/brand/kg2-emblem.png',
  visibility: 'public',
  status: 'live',
  wizardStep: 3,
  config: {
    enableGroupStage: false,
    groupCount: 2,
    groupAdvanceCount: 1,
    enableRunnerUpQual: false,
    qualGroupCount: 2,
    qualAdvanceCount: 1,
    playoffSize: 8,
    playoffFormat: 'double',
    groupBestOf: 3,
    qualBestOf: 3,
    playoffBestOf: 3,
    grandFinalBestOf: 5
  },
  participants: showdownTeams,
  groups: [],
  qualGroups: [],
  playoffMatches: showdownPlayoff,
  overlayGroupPage: 'groups',
  createdAt: Date.now() - 86400000 * 2,
  updatedAt: Date.now() - 3600000
};

const store = {
  activeTournamentId: trnLeague.id,
  list: [trnLeague, trnCup, trnShowdown]
};

fs.writeFileSync('data/tournaments.json', JSON.stringify(store, null, 2), 'utf-8');
fs.writeFileSync('data/tournament.json', JSON.stringify(trnLeague, null, 2), 'utf-8');
console.log('Seeded 3 KG2 dummy tournaments cleanly!');
