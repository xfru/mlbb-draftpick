import express from 'express';
import http from 'http';
import https from 'https';
import { Server as SocketIOServer } from 'socket.io';
import * as selfsigned from 'selfsigned';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';
import {
  getSequence,
  getActiveTarget,
  findNextEmptyStepIndex,
  getUsedHeroIds
} from '../shared/draftSequence.js';
import { syncOfficialHeroes } from '../scripts/sync-heroes.js';
import {
  createDefaultTournament,
  createDefaultBrRounds,
  resolveTournamentGame,
  propagatePlayoffBracket,
  continueImportedPlayoffBracket,
  slugify
} from '../shared/tournamentEngine.js';
import crypto from 'crypto';
import { AsyncLocalStorage } from 'async_hooks';
import {
  buildExcelWorkbookBuffer,
  parseExcelBuffer,
  normalizeBo,
  VALID_ROLES
} from './excelSync.js';
import { YouTubeLiveChatPoller } from './youtubeLiveChat.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const DATA_DIR = process.env.KG2_DATA_DIR || path.join(ROOT_DIR, 'data');
const CERTS_DIR = path.join(DATA_DIR, 'certs');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const HEROES_DIR = path.join(DATA_DIR, 'heroes');
const HEROES_CUSTOM_DIR = path.join(HEROES_DIR, 'custom');
const HEROES_JSON = path.join(DATA_DIR, 'heroes.json');
const TEAMS_JSON = path.join(DATA_DIR, 'teams.json');
const STATE_JSON = path.join(DATA_DIR, 'state.json');
const LIVE_SESSIONS_DIR = path.join(DATA_DIR, 'live-sessions');
const BROADCAST_PROFILES_JSON = path.join(DATA_DIR, 'broadcast-profiles.json');
const OVERLAY_TARGET_JSON = path.join(DATA_DIR, 'overlay-target.json');
const TOURNAMENT_JSON = path.join(DATA_DIR, 'tournament.json');
const TOURNAMENTS_JSON = path.join(DATA_DIR, 'tournaments.json');
const ADMIN_AUTH_JSON = path.join(DATA_DIR, 'admin-auth.json');
const ADMIN_SESSIONS_JSON = path.join(DATA_DIR, 'admin-sessions.json');
const LANDING_JSON = path.join(DATA_DIR, 'landing.json');
const CUSTOM_KEYS_JSON = path.join(DATA_DIR, 'custom-keys.json');
const MACROS_JSON = path.join(DATA_DIR, 'macros.json');
const SOUNDBOARD_JSON = path.join(DATA_DIR, 'soundboard.json');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

[DATA_DIR, UPLOADS_DIR, HEROES_DIR, HEROES_CUSTOM_DIR].forEach((dir) => {
  fs.mkdirSync(dir, { recursive: true });
});

export const DEFAULT_BROADCAST = {
  activeScene: 'draft', // 'opening' | 'vs' | 'draft' | 'ingame' | 'hidden'
  transitionTrigger: null,
  autoStinger: true,
  openingTitle: 'STARTING SOON',
  openingSubtitle: 'OPEN QUALIFIERS & GROUP STAGE',
  openingStyle: 'tactical-reticle', // 'tactical-reticle' | 'live-now'
  openingCountdownEndsAt: null,
  openingCountdownMinutes: 5,
  countdownVideoUrl: '',
  countdownVideoMuted: true,
  countdownTagline: 'ESPORT SMK KARYA GUNA 2 BEKASI',
  countdownLocation: 'BEKASI - INDONESIA',
  sfxEnabled: true,
  sfxVolume: 0.75,
  sfxCustomUrls: {},
  fullCamLayout: 'dual', // 'dual' | 'single'
  caster1Role: 'SHOUTCASTER',
  caster2Role: 'ANALYST',
  championSide: 'auto', // 'auto' | 'blue' | 'red'
  schedule: {
    dayLabel: 'DAY 01',
    stageLabel: 'GROUP STAGE',
    page: 0
  },
  lineup: {
    mode: 'both', // 'blue' | 'red' | 'both'
    showHeroNames: true,
    showBans: true
  },
  breakScore: {
    layout: 'bottom-center', // 'bottom-center' | 'bottom-left' | 'bottom-center-caster'
    stageLabel: 'GROUP STAGE',
    matchNumberLabel: '',
    casters: 'CASTER A | CASTER B',
    showTeamNames: true
  },
  audienceOverlay: {
    showScoreBar: true,
    badgeText: 'LIVE VENUE · CROWD CAM'
  },
  victory: {
    winnerSide: 'auto', // 'auto' | 'blue' | 'red'
    subtitle: 'MATCH VICTORY'
  },
  mvp: {
    side: 'auto', // 'auto' | 'blue' | 'red'
    playerIndex: 0,
    playerName: '',
    role: '',
    heroId: '',
    photoUrl: '',
    gpm: '820',
    totalDmg: '48.2K',
    kda: '8/1/6',
    note: 'PLAYER OF THE MATCH'
  },
  techPause: {
    reason: 'MASALAH JARINGAN / PERANGKAT',
    note: 'PERTANDINGAN AKAN SEGERA DILANJUTKAN'
  },
  brb: {
    title: 'BE RIGHT BACK',
    subtitle: 'ISTIRAHAT ANTAR PERTANDINGAN'
  },
  nextMatch: {
    mode: 'auto', // 'auto' | 'pick' | 'manual'
    selectedUid: '',
    subtitle: 'PERTANDINGAN SELANJUTNYA',
    stageLabel: '',
    matchTime: '',
    bestOf: 3,
    blueName: '',
    blueLogo: '',
    redName: '',
    redLogo: ''
  },
  ffSoon: {
    giantText: 'FF 2026 S1',
    title: 'KG2 FREE FIRE LEAGUE',
    dateLabel: 'COMING SOON · 2026',
    dateStack: 'SOON|20|26',
    note: 'PENDAFTARAN SEGERA DIBUKA · SQUAD BATTLE ROYALE'
  },
  sceneAudio: {},
  closing: {
    title: 'THANKS FOR WATCHING',
    subtitle: 'SAMPAI JUMPA DI PERTANDINGAN BERIKUTNYA',
    socials: '@KG2ESPORTS · YOUTUBE · INSTAGRAM · TIKTOK'
  },
  brandSplash: {
    title: 'KG2 ESPORTS',
    subtitle: 'ESPORT SMK KARYA GUNA 2 BEKASI',
    badgeLeft: 'OFFICIAL BROADCAST',
    badgeTag: 'KIL S1'
  },
  grandFinal: {
    title: 'GRAND FINAL',
    matchTime: '13:00 WIB',
    featuredIndex: 0,
    autoRotate: true,
    bluePhotos: ['', '', '', '', ''],
    redPhotos: ['', '', '', '', '']
  },
  cameras: {
    blue: { mode: 'webrtc', url: '', audioEnabled: false, volume: 0.85 },
    red: { mode: 'webrtc', url: '', audioEnabled: false, volume: 0.85 },
    caster1: { mode: 'webrtc', url: '', audioEnabled: false, volume: 0.85 },
    caster2: { mode: 'webrtc', url: '', audioEnabled: false, volume: 0.85 },
    casterFull: { mode: 'webrtc', url: '', audioEnabled: false, volume: 0.85 },
    audience: { mode: 'webrtc', url: '', audioEnabled: false, volume: 0.85 },
    breakCam: { mode: 'webrtc', url: '', audioEnabled: false, volume: 0.85 },
    draftCam: { mode: 'webrtc', url: '', audioEnabled: false, volume: 0.85 }
  },
  stingerTemplates: [
    'dual-gate',
    'diagonal-wipe',
    'vertical-slam',
    'prism-bars',
    'glitch-flash'
  ],
  stingerMode: 'cycle', // 'cycle' | 'random'
  stingerLastIndex: -1,
  cameraTransition: true,
  draftSfxEnabled: false, // Default OFF: use pure MLBB in-game audio during Draft Pick
  stingerSfxEnabled: true, // Default ON: keep Stinger Transition sound effects active
  activeCustomKeyId: '',
  soundboardVolume: 0.85,
  proScenes: {
    postMatch: {
      title: 'POST-MATCH STATISTICS',
      subtitle: 'GAME SUMMARY & TEAM PERFORMANCE',
      blueDmg: '142.5K',
      redDmg: '118.2K',
      blueDmgTaken: '198.0K',
      redDmgTaken: '224.6K',
      mvpName: ''
    },
    headToHead: {
      title: 'HEAD TO HEAD',
      subtitle: 'TEAM COMPARISON & SEASON RECORD',
      blueWinRate: '68%',
      redWinRate: '62%',
      blueAvgTime: '14:20',
      redAvgTime: '15:45',
      blueFirstBlood: '64%',
      redFirstBlood: '58%'
    },
    interview: {
      camSlot: 'casterFull',
      guestName: 'PLAYER MVP',
      guestTeam: 'WINNER TEAM',
      guestRole: 'GOLD LANER',
      topic: 'POST-MATCH WINNER INTERVIEW'
    },
    sponsor: {
      title: 'OFFICIAL PARTNER & SPONSOR',
      subtitle: 'DIDUKUNG OLEH MITRA RESMI KG2 ESPORTS',
      mediaType: 'poster', // 'poster' | 'image' | 'video'
      mediaUrl: '',
      ctaText: 'SCAN QR UNTUK PROMO SPESIAL',
      qrUrl: '',
      loop: true,
      muted: false,
      volume: 80
    },
    replay: {
      label: 'INSTANT REPLAY',
      moment: 'KEY TEAMFIGHT HIGHLIGHT',
      badge: 'REPLAY'
    },
    metaStats: {
      title: 'TOURNAMENT META STATS',
      subtitle: 'TOP PICKED & BANNED HEROES',
      topPicks: [
        { heroId: 'mlbb-126', picks: 14, winRate: '64%' },
        { heroId: 'mlbb-117', picks: 12, winRate: '58%' },
        { heroId: 'mlbb-125', picks: 11, winRate: '61%' },
        { heroId: 'mlbb-122', picks: 10, winRate: '55%' },
        { heroId: 'mlbb-105', picks: 9, winRate: '67%' }
      ],
      topBans: [
        { heroId: 'mlbb-127', bans: 18 },
        { heroId: 'mlbb-128', bans: 15 },
        { heroId: 'mlbb-129', bans: 13 },
        { heroId: 'mlbb-118', bans: 11 },
        { heroId: 'mlbb-119', bans: 9 }
      ]
    },
    giveaway: {
      badge: 'LIVE GIVEAWAY & VOTING',
      title: 'IKUTI GIVEAWAY DIAMOND MLBB!',
      subtitle: 'Scan QR Code di samping atau kunjungi link di bawah untuk berpartisipasi.',
      code: 'KG2CLASH-S1',
      url: 'https://kg2esports.id',
      prize: '1000+ DIAMONDS & MERCHANDISE'
    },
    brBooyah: {
      gameLabel: 'BOOYAH!',
      teamName: 'SQUAD CHAMPION',
      kills: 16,
      placementPts: 12,
      totalPts: 28,
      matchLabel: 'MATCH 1 · BERMUDA'
    }
  },
  quickTriggers: {
    lowerThird: {
      visible: false,
      title: 'CASTER DESK LIVE',
      subtitle: 'KG2 CLASH INTERNAL LEAGUE',
      position: 'left'
    },
    ticker: {
      visible: false,
      label: 'BREAKING NEWS',
      text: 'Saksikan seluruh pertandingan KG2 Clash Internal League secara live! Subscribe & dukung tim favoritmu di kolom chat!'
    },
    qrCard: {
      visible: false,
      title: 'VOTE MVP SEKARANG',
      subtitle: 'Scan QR dengan HP kamu',
      url: 'https://kg2esports.id',
      position: 'top-right'
    },
    hypeBanner: {
      id: '',
      type: 'first-blood',
      label: 'FIRST BLOOD!',
      sub: '',
      shownAt: 0,
      durationMs: 4500
    }
  },
  popups: {
    comment: {
      visible: false,
      id: '',
      author: '',
      avatar: '',
      text: '',
      durationSec: 10,
      shownAt: 0,
      position: 'bottom-center',
      style: 'card', // 'card' | 'lower-third' | 'compact'
      scale: 100, // 75..120
      blacklist: '' // comma-separated banned words
    },
    vote: {
      visible: false,
      listening: true,
      question: 'SIAPA YANG AKAN MENANG?',
      opt1Label: '',
      opt2Label: '',
      opt1Key: '#1',
      opt2Key: '#2',
      opt1Votes: 0,
      opt2Votes: 0,
      options: [
        { id: 'v1', key: '#1', label: '', votes: 0, color: '#38bdf8' },
        { id: 'v2', key: '#2', label: '', votes: 0, color: '#fb7185' }
      ],
      style: 'split', // 'split' | 'bars'
      scale: 100,
      durationSec: 0,
      shownAt: 0,
      position: 'top-right'
    },
    sponsor: {
      visible: false,
      activeId: 'sp-kg2',
      durationSec: 12,
      shownAt: 0,
      autoRotate: false,
      rotateIntervalMin: 3,
      position: 'bottom-left',
      scale: 100,
      items: [
        {
          id: 'sp-kg2',
          badge: 'OFFICIAL BROADCAST',
          title: 'SMK KARYA GUNA 2 BEKASI',
          subtitle: 'Website Resmi Esports & Turnamen · esport.smkkg2.sch.id',
          cta: 'ESPORT.SMKKG2.SCH.ID',
          layout: 'card', // 'card' | 'banner' | 'strip'
          imageUrl: '/brand/kg2-esports-logo.png'
        }
      ]
    }
  },
  ingame: {
    mode: 'custom', // 'frame' (Transparent HUD cutout) | 'custom' (Auto-OCR + Manual)
    headerStyle: 'm7-lightning', // 'm7-lightning' | 'mpl-slim' | 'kg2-editorial' | 'arena-crest'
    blueKills: 0,
    redKills: 0,
    blueGold: '0.0K',
    redGold: '0.0K',
    blueTurrets: 0,
    redTurrets: 0,
    blueLords: 0,
    redLords: 0,
    blueTurtles: 0,
    redTurtles: 0,
    gameTime: '00:00',
    casters: '',
    showCameras: true,
    leftCamUrl: '',
    rightCamUrl: ''
  }
};

export const DEFAULT_THEME = {
  template: 'kg2-grid',
  bgColor: '#110d07',
  bgOpacity: 95,
  blueColor: '#e0c888',
  redColor: '#be9b5b',
  accentColor: '#d6bd7c',
  showHeroNames: true,
  showSpotlight: false,
  showTopHeader: true,
  showCornerLogos: true,
  animateOverlay: true,
  zigzagCards: true
};

function createDefaultTeam(side) {
  const isBlue = side === 'blue';
  return {
    name: isBlue ? 'TEAM BLUE' : 'TEAM RED',
    shortName: isBlue ? 'BLU' : 'RED',
    logo: '',
    score: 0,
    players: isBlue
      ? ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5']
      : ['Player 6', 'Player 7', 'Player 8', 'Player 9', 'Player 10'],
    roles: ['exp', 'jungle', 'mid', 'roam', 'gold'],
    bans: [null, null, null, null, null],
    picks: [null, null, null, null, null]
  };
}

function createInitialState() {
  const duration = 35;
  return {
    banMode: 5, // 5 or 3 bans per team
    selectionMode: 'instant', // 'instant' | 'preview'
    currentStepIndex: 0,
    manualTarget: null,
    previewHeroId: null,
    lastLocked: null,
    timer: {
      enabled: true,
      duration,
      paused: false,
      endsAt: Date.now() + duration * 1000,
      remainingWhenPaused: duration
    },
    match: {
      tournamentName: 'KG2 CLASH INTERNAL LEAGUE',
      matchLabel: 'PLAYOFF BRACKET • GAME 1',
      bestOf: 3,
      tournamentLogo: '/brand/kg2-tournament-logo.png',
      organizerLogo: '/brand/kg2-esports-logo.png',
      accentGraphic: '/brand/kg2-accent-wheel.png',
      activeMatchRef: null // { source: 'group'|'qual'|'playoff'|'quick', groupId, matchId, blueId, redId }
    },
    teams: {
      blue: createDefaultTeam('blue'),
      red: createDefaultTeam('red')
    },
    theme: { ...DEFAULT_THEME },
    broadcast: {
      ...DEFAULT_BROADCAST,
      ingame: { ...DEFAULT_BROADCAST.ingame }
    },
    draw: {
      tournamentId: null,
      tournamentName: '',
      spinning: false,
      targetGroupIndex: 0,
      targetGroupName: 'GROUP A',
      winnerTeamId: null,
      winnerTeamName: '',
      winnerTeamLogo: '',
      remainingTeamIds: [],
      spinNonce: 0,
      lastAssigned: null
    }
  };
}

// Load or initialize persistent files
function loadJson(filePath, fallback) {
  if (fs.existsSync(filePath)) {
    try {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    } catch (e) {
      console.warn(`Failed reading ${filePath}:`, e.message);
    }
  }
  return fallback;
}

function saveJson(filePath, data) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (e) {
    console.error(`Failed saving ${filePath}:`, e.message);
  }
}

let heroes = loadJson(HEROES_JSON, []);
let savedTeams = loadJson(TEAMS_JSON, [
  {
    id: 'preset-onic',
    name: 'ONIC ESPORTS',
    shortName: 'ONIC',
    logo: '',
    players: ['Lutpiii', 'Kairi', 'SANZ', 'CW', 'Kiboy']
  },
  {
    id: 'preset-rrq',
    name: 'RRQ HOSHI',
    shortName: 'RRQ',
    logo: '',
    players: ['Dyrennn', 'Sutsujin', 'Rinz', 'Skylar', 'Idok']
  }
]);
if (!fs.existsSync(TEAMS_JSON)) saveJson(TEAMS_JSON, savedTeams);

// Landing Page CMS Config (100% editable from Admin)
export const DEFAULT_LANDING_CONFIG = {
  brandMain: 'KG2',
  brandAccent: 'esports',
  heroPill: 'One Community',
  heroLine1Prefix: 'One',
  heroLine1Italic: 'community',
  heroLine2Italic: 'three competitions',
  heroLine2Suffix: 'on stage',
  heroSubtitle:
    'KG2 Esports menghadirkan satu ekosistem komunitas Mobile Legends dengan tiga kompetisi resmi — KIC & KIL khusus internal, serta KSL terbuka untuk umum.',
  showCompetitions: true,
  showGallery: true,
  showTournaments: true,
  showPartnerSection: true,
  competitions: [
    {
      key: 'kic',
      code: 'KIC',
      scope: 'INTERNAL',
      tierBadge: 'S1',
      gameLabel: 'Mobile Legends',
      title: 'KG2 Clash Internal Cup',
      handle: 'Khusus Internal KG2',
      desc: 'Turnamen piala khusus anggota internal KG2 Esports dengan format grup cepat dan sistem gugur yang seru & kompetitif.',
      crestBg: '#12a859',
      crestFg: '#ffffff',
      logo: '',
      tags: ['Internal', 'Cup Series', 'Season 1']
    },
    {
      key: 'kil',
      code: 'KIL',
      scope: 'INTERNAL',
      tierBadge: 'S1',
      gameLabel: 'Mobile Legends',
      title: 'KG2 Clash Internal League',
      handle: 'Khusus Internal KG2',
      desc: 'Kasta utama liga internal KG2 Esports. Fase grup penuh, kualifikasi runner-up, hingga Upper & Lower Bracket Grand Final.',
      crestBg: '#c8ab6a',
      crestFg: '#ffffff',
      logo: '',
      tags: ['Internal', 'Main League', 'Season 1']
    },
    {
      key: 'ksl',
      code: 'KSL',
      scope: 'UMUM',
      tierBadge: 'S1',
      gameLabel: 'Mobile Legends',
      title: 'KG2 Clash Showdown League',
      handle: 'Terbuka Untuk Umum',
      desc: 'Kompetisi terbuka untuk umum yang mempertemukan tim komunitas & publik terbaik di panggung bergengsi KG2 Esports.',
      crestBg: '#f4f2ec',
      crestFg: '#c5a663',
      logo: '',
      tags: ['Umum', 'Open League', 'Season 1']
    }
  ],
  tournamentsEyebrow: '[KG2] LIVE TOURNAMENTS & BRACKETS',
  tournamentsTitle: 'Turnamen Berjalan &',
  tournamentsTitleItalic: 'Link Bracket',
  tournamentsSubtitle:
    'Klik salah satu turnamen aktif di bawah untuk melihat klasemen grup & bagan playoff secara real-time.',
  partnerEyebrow: 'Call Sponsor & Partner',
  partnerSealText: '• KG2 ESPORTS • ONE COMMUNITY • THREE COMPETITIONS',
  partnerBadge: 'Call Sponsor & Partner',
  partnerTitleLine1: 'Join the',
  partnerTitleItalic: 'Community',
  partnerCtaText: 'Lihat Bracket & Kompetisi',
  partnerCtaUrl: '#turnamen',
  footerLeftNote: '+ One Community',
  footerRightNote: '+ Three Competitions',
  footerDescription:
    'Kami membangun panggung kompetisi komunitas untuk mempertemukan tim-tim terbaik dalam satu ekosistem turnamen KG2 Esports.',
  footerCopyright: 'KG2 Esports © 2026. All Rights Reserved',
  socialWebsite: '#turnamen',
  socialInstagram: 'https://instagram.com',
  socialYoutube: 'https://youtube.com'
};

const DEFAULT_MACROS = [
  {
    id: 'macro-draft',
    name: 'Masuk Draft Pick',
    desc: 'Stinger → Draft Pick → Nyalakan BGM Draft → Unmute Caster 1 & 2',
    accent: '#25c471',
    isPreset: true,
    steps: [
      { type: 'scene', scene: 'draft', withStinger: true },
      { type: 'bgm', audioKey: 'draft', enabled: true },
      { type: 'mic', slot: 'caster1', enabled: true },
      { type: 'mic', slot: 'caster2', enabled: true }
    ]
  },
  {
    id: 'macro-ingame',
    name: 'Masuk In-Game Live',
    desc: 'Stinger → Header + Tim → Matikan BGM → Unmute Caster',
    accent: '#38bdf8',
    isPreset: true,
    steps: [
      { type: 'scene', scene: 'ingame', withStinger: true },
      { type: 'bgm', audioKey: 'draft', enabled: false },
      { type: 'mic', slot: 'caster1', enabled: true },
      { type: 'mic', slot: 'caster2', enabled: true }
    ]
  },
  {
    id: 'macro-break',
    name: 'Jeda Antar Game (BO3/BO5)',
    desc: 'Stinger → Skor Tengah → Nyalakan BGM Jeda',
    accent: '#d4b675',
    isPreset: true,
    steps: [
      { type: 'scene', scene: 'break-score', withStinger: true },
      { type: 'bgm', audioKey: 'break-center', enabled: true }
    ]
  },
  {
    id: 'macro-sponsor',
    name: 'Mode Iklan / Sponsor',
    desc: 'Stinger → Sponsor Fullscreen → Mute Semua Mic → Nyalakan BGM Sponsor',
    accent: '#f59e0b',
    isPreset: true,
    steps: [
      { type: 'mic', slot: 'all', enabled: false },
      { type: 'scene', scene: 'sponsor-full', withStinger: true },
      { type: 'bgm', audioKey: 'sponsor-full', enabled: true }
    ]
  },
  {
    id: 'macro-champion',
    name: 'Selebrasi Juara #1',
    desc: 'Stinger → Champion #1 → Putar SFX Victory Fanfare → Hype Banner',
    accent: '#facc15',
    isPreset: true,
    steps: [
      { type: 'scene', scene: 'champion', withStinger: true },
      { type: 'sfx', sfxId: 'victory-fanfare' },
      { type: 'hype', hypeType: 'champion', label: 'GRAND CHAMPION!', sub: 'SELAMAT KEPADA JUARA #1' }
    ]
  }
];

let customKeysStore = (() => {
  const loaded = loadJson(CUSTOM_KEYS_JSON, []);
  return Array.isArray(loaded) ? loaded : [];
})();

let macrosStore = (() => {
  const loaded = loadJson(MACROS_JSON, null);
  if (Array.isArray(loaded) && loaded.length > 0) return loaded;
  saveJson(MACROS_JSON, DEFAULT_MACROS);
  return [...DEFAULT_MACROS];
})();

let soundboardStore = (() => {
  const loaded = loadJson(SOUNDBOARD_JSON, []);
  return Array.isArray(loaded) ? loaded : [];
})();

let landingConfig = (() => {
  const loaded = loadJson(LANDING_JSON, null);
  if (!loaded || typeof loaded !== 'object') {
    saveJson(LANDING_JSON, DEFAULT_LANDING_CONFIG);
    return { ...DEFAULT_LANDING_CONFIG };
  }
  return {
    ...DEFAULT_LANDING_CONFIG,
    ...loaded,
    competitions:
      Array.isArray(loaded.competitions) && loaded.competitions.length > 0
        ? loaded.competitions
        : DEFAULT_LANDING_CONFIG.competitions
  };
})();

// Single-Admin Auth Store (1 Admin only, no create account)
let adminAuth = (() => {
  const loaded = loadJson(ADMIN_AUTH_JSON, null);
  if (loaded && typeof loaded === 'object') {
    return {
      enabled: loaded.enabled !== false,
      pin: String(loaded.pin || 'kg2admin')
    };
  }
  const initial = { enabled: true, pin: 'kg2admin' };
  saveJson(ADMIN_AUTH_JSON, initial);
  return initial;
})();

// Persistent admin sessions: stay logged in until explicitly logged out (or PIN changed)
const adminSessions = new Set();
(() => {
  const loaded = loadJson(ADMIN_SESSIONS_JSON, null);
  if (Array.isArray(loaded)) {
    loaded.forEach((tok) => {
      if (typeof tok === 'string' && tok.length >= 32) adminSessions.add(tok);
    });
  } else if (loaded && typeof loaded === 'object') {
    Object.keys(loaded).forEach((tok) => {
      if (typeof tok === 'string' && tok.length >= 32) adminSessions.add(tok);
    });
  }
})();

function saveAdminSessions() {
  saveJson(ADMIN_SESSIONS_JSON, Array.from(adminSessions));
}

function issueAdminSession() {
  const token = crypto.randomBytes(32).toString('hex');
  adminSessions.add(token);
  saveAdminSessions();
  return token;
}

function revokeAdminSession(token) {
  if (!token) return;
  if (adminSessions.delete(token)) {
    saveAdminSessions();
  }
}

function revokeAllAdminSessions(exceptToken = null) {
  for (const tok of Array.from(adminSessions)) {
    if (tok !== exceptToken) adminSessions.delete(tok);
  }
  saveAdminSessions();
}

function isValidAdminToken(token) {
  if (!adminAuth.enabled) return true;
  const t = String(token || '').trim();
  return Boolean(t && adminSessions.has(t));
}

function verifyPinSafe(inputPin, expectedPin) {
  const a = Buffer.from(String(inputPin || ''), 'utf8');
  const b = Buffer.from(String(expectedPin || ''), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// Simple in-memory login brute-force rate limiter (per IP)
const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 5 * 60 * 1000;
const loginAttempts = new Map(); // ip -> { count, lockedUntil }

function getClientIp(req) {
  return String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'local')
    .split(',')[0]
    .trim();
}

function isAdminRequest(req) {
  if (!adminAuth.enabled) return true;
  const token = String(req.headers['x-admin-token'] || '').trim();
  return isValidAdminToken(token);
}

function requireAdmin(req, res, next) {
  if (!isAdminRequest(req)) {
    return res.status(401).json({ ok: false, error: 'Akses ditolak. Login Admin diperlukan.' });
  }
  return next();
}

function isSocketAdmin(socket) {
  if (!adminAuth.enabled) return true;
  return Boolean(socket.data?.isAdmin && isValidAdminToken(socket.data?.adminToken));
}

function syncSocketAdminRoom(socket, isAdmin) {
  if (isAdmin) {
    socket.join('admins');
  } else {
    socket.leave('admins');
  }
}

const PUBLIC_SOCKET_EVENTS = new Set([
  'auth:authenticate',
  'auth:logout',
  'cam:watch',
  'cam:answer',
  'cam:ice'
]);

function normalizeTournament(raw = {}) {
  const resolvedGame = resolveTournamentGame(raw);
  const resolvedFormat =
    raw.format === 'battle-royale' || resolvedGame === 'freefire' || resolvedGame === 'pubgm'
      ? 'battle-royale'
      : 'versus';
  const resolvedBrPreset =
    raw.brPreset === 'pubgm' || resolvedGame === 'pubgm' ? 'pubgm' : 'ff';
  const base = createDefaultTournament({
    id: raw.id,
    name: raw.name || (resolvedGame === 'freefire' ? 'KG2 FREE FIRE CUP' : resolvedGame === 'pubgm' ? 'KG2 PUBG MOBILE CUP' : 'KG2 CLASH INTERNAL LEAGUE'),
    slug: raw.slug,
    game: resolvedGame,
    format: resolvedFormat,
    brPreset: resolvedBrPreset,
    teamCount: raw.teamCount
  });
  const hasSchedule =
    (Array.isArray(raw.groups) && raw.groups.length > 0) ||
    (Array.isArray(raw.playoffMatches) && raw.playoffMatches.length > 0) ||
    (resolvedFormat === 'battle-royale' && Array.isArray(raw.brRounds) && raw.brRounds.length > 0);
  const config = { ...base.config, ...(raw.config || {}) };
  const importedPlayoff = Array.isArray(raw.playoffMatches)
    ? continueImportedPlayoffBracket(raw.playoffMatches, config)
    : [];
  const repairedPlayoff = importedPlayoff.length > (raw.playoffMatches?.length || 0);
  if (repairedPlayoff && Number(config.grandFinalBestOf) === 1 &&
      raw.playoffMatches.every((match) => Number(match.bestOf) === 1)) {
    config.grandFinalBestOf = base.config.grandFinalBestOf;
  }

  const normalizedParticipants = (Array.isArray(raw.participants) ? raw.participants : base.participants).map((p, idx) => ({
    id: p.id || `t-${idx + 1}`,
    name: String(p.name || `TIM ${String(idx + 1).padStart(2, '0')}`).trim(),
    shortName: String(p.shortName || `T${String(idx + 1).padStart(2, '0')}`).trim().toUpperCase(),
    logo: p.logo || '',
    players:
      Array.isArray(p.players) && p.players.length === 5
        ? p.players
        : ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5'],
    roles:
      Array.isArray(p.roles) && p.roles.length === 5
        ? p.roles
        : ['exp', 'jungle', 'mid', 'roam', 'gold'],
    playerPhotos: Array.from({ length: 5 }, (_, i) =>
      Array.isArray(p.playerPhotos) ? String(p.playerPhotos[i] || '').trim() : ''
    )
  }));

  const normalizedBrRounds =
    Array.isArray(raw.brRounds) && raw.brRounds.length > 0
      ? raw.brRounds
      : resolvedFormat === 'battle-royale'
        ? createDefaultBrRounds(normalizedParticipants, Number(raw.brRoundCount) || 4, resolvedBrPreset)
        : [];

  return {
    ...base,
    ...raw,
    id: raw.id || base.id,
    name: String(raw.name || base.name).trim(),
    slug: slugify(raw.slug || raw.name || base.slug),
    game: resolvedGame,
    visibility: raw.visibility === 'private' ? 'private' : 'public',
    status: repairedPlayoff && raw.status === 'completed' ? 'live' : raw.status || (hasSchedule ? 'live' : 'setup'),
    format: resolvedFormat,
    brPreset: resolvedBrPreset,
    wizardStep: Number(raw.wizardStep) || (hasSchedule ? 3 : 1),
    config,
    participants: normalizedParticipants,
    groups: Array.isArray(raw.groups) ? raw.groups : [],
    qualGroups: Array.isArray(raw.qualGroups) ? raw.qualGroups : [],
    playoffMatches: propagatePlayoffBracket(importedPlayoff),
    brRounds: normalizedBrRounds,
    createdAt: raw.createdAt || Date.now(),
    updatedAt: raw.updatedAt || Date.now()
  };
}

function ensureUniqueSlug(desiredSlug, excludeId = null, list = []) {
  const base = slugify(desiredSlug);
  let candidate = base;
  let counter = 2;
  while (list.some((t) => t.slug === candidate && t.id !== excludeId)) {
    candidate = `${base}-${counter++}`;
  }
  return candidate;
}

// Multi-Tournament Store (auto-migrates legacy tournament.json)
let tournamentsStore = (() => {
  const loaded = loadJson(TOURNAMENTS_JSON, null);
  if (loaded && Array.isArray(loaded.list) && loaded.list.length > 0) {
    const normalized = loaded.list.map((t) => normalizeTournament(t));
    const activeId = normalized.some((t) => t.id === loaded.activeTournamentId)
      ? loaded.activeTournamentId
      : normalized[0].id;
    return { activeTournamentId: activeId, list: normalized };
  }
  const legacy = loadJson(TOURNAMENT_JSON, null);
  const first = normalizeTournament(
    legacy
      ? {
          ...legacy,
          id: 'trn-kg2-main',
          name: legacy.name || 'KG2 CLASH INTERNAL LEAGUE',
          slug: 'kg2-clash-internal-league',
          visibility: 'public'
        }
      : {
          id: 'trn-kg2-main',
          name: 'KG2 CLASH INTERNAL LEAGUE',
          slug: 'kg2-clash-internal-league',
          visibility: 'public'
        }
  );
  const store = { activeTournamentId: first.id, list: [first] };
  saveJson(TOURNAMENTS_JSON, store);
  return store;
})();

let broadcastProfiles = loadJson(BROADCAST_PROFILES_JSON, {});
if (!broadcastProfiles || typeof broadcastProfiles !== 'object' || Array.isArray(broadcastProfiles)) {
  broadcastProfiles = {};
}
let overlayTarget = loadJson(OVERLAY_TARGET_JSON, null);

const PROFILE_BROADCAST_KEYS = [
  'autoStinger', 'openingTitle', 'openingSubtitle', 'openingStyle',
  'openingCountdownMinutes', 'countdownVideoUrl', 'countdownVideoMuted',
  'countdownTagline', 'countdownLocation', 'sfxEnabled', 'sfxVolume',
  'sfxCustomUrls', 'fullCamLayout', 'caster1Role', 'caster2Role',
  'lineup', 'audienceOverlay', 'techPause', 'brb', 'ffSoon', 'sceneAudio',
  'closing', 'brandSplash', 'cameras', 'stingerTemplates', 'stingerMode',
  'cameraTransition', 'draftSfxEnabled', 'stingerSfxEnabled'
];

function snapshotBroadcastProfile(source) {
  const broadcast = source.broadcast || DEFAULT_BROADCAST;
  const picked = {};
  for (const key of PROFILE_BROADCAST_KEYS) {
    if (broadcast[key] !== undefined) picked[key] = structuredClone(broadcast[key]);
  }
  picked.schedule = { ...broadcast.schedule, page: 0 };
  picked.breakScore = { ...broadcast.breakScore, matchNumberLabel: '' };
  picked.victory = { subtitle: broadcast.victory?.subtitle || DEFAULT_BROADCAST.victory.subtitle, winnerSide: 'auto' };
  picked.grandFinal = { ...broadcast.grandFinal, bluePhotos: ['', '', '', '', ''], redPhotos: ['', '', '', '', ''] };
  picked.ingame = {
    mode: broadcast.ingame?.mode || DEFAULT_BROADCAST.ingame.mode,
    headerStyle: broadcast.ingame?.headerStyle || DEFAULT_BROADCAST.ingame.headerStyle,
    casters: broadcast.ingame?.casters || '',
    showCameras: broadcast.ingame?.showCameras !== false,
    leftCamUrl: broadcast.ingame?.leftCamUrl || '',
    rightCamUrl: broadcast.ingame?.rightCamUrl || ''
  };
  const popups = broadcast.popups || DEFAULT_BROADCAST.popups;
  picked.popups = {
    comment: { ...popups.comment, visible: false, id: '', author: '', avatar: '', text: '', shownAt: 0 },
    vote: { ...popups.vote, visible: false, shownAt: 0, opt1Votes: 0, opt2Votes: 0,
      options: (popups.vote?.options || []).map((option) => ({ ...option, votes: 0 })) },
    sponsor: { ...popups.sponsor, visible: false, shownAt: 0 }
  };
  return { version: 1, savedAt: Date.now(), theme: structuredClone(source.theme || DEFAULT_THEME), broadcast: structuredClone(picked) };
}

function applyBroadcastProfile(target, profile) {
  if (!profile?.broadcast || !profile?.theme) return target;
  const copied = structuredClone(profile.broadcast);
  target.theme = { ...target.theme, ...structuredClone(profile.theme) };
  target.broadcast = {
    ...target.broadcast,
    ...copied,
    activeScene: target.broadcast.activeScene,
    transitionTrigger: null,
    openingCountdownEndsAt: null,
    ingame: { ...target.broadcast.ingame, ...(copied.ingame || {}) }
  };
  return target;
}

function getActiveTournament() {
  const found = tournamentsStore.list.find((t) => t.id === tournamentsStore.activeTournamentId);
  if (found) return found;
  if (tournamentsStore.list.length === 0) {
    const fresh = normalizeTournament({});
    tournamentsStore.list.push(fresh);
    tournamentsStore.activeTournamentId = fresh.id;
  } else {
    tournamentsStore.activeTournamentId = tournamentsStore.list[0].id;
  }
  return tournamentsStore.list[0];
}

function buildTournamentSummary(t) {
  const groupMatches = (t.groups || []).reduce((acc, g) => acc + (g.matches?.length || 0), 0);
  const groupDone = (t.groups || []).reduce(
    (acc, g) => acc + (g.matches || []).filter((m) => m.completed).length,
    0
  );
  const playoffMatches = (t.playoffMatches || []).length;
  const playoffDone = (t.playoffMatches || []).filter((m) => m.completed).length;
  const activeRef = state?.match?.activeMatchRef;
  const liveSession = typeof liveSessions !== 'undefined'
    ? [...liveSessions.values()].find((item) =>
      item.state.match?.activeMatchRef?.tournamentId === t.id &&
      (io.sockets.adapter.rooms.get(item.room)?.size || 0) > 0)
    : null;
  const isOnStream = Boolean(liveSession) || (
    Boolean(activeRef) &&
    activeRef.source !== 'quick' &&
    (activeRef.tournamentId ? activeRef.tournamentId === t.id : t.id === tournamentsStore.activeTournamentId));

  const brRounds = Array.isArray(t.brRounds) ? t.brRounds : [];
  const brCompletedRounds = brRounds.filter((r) => r.completed).length;
  const game = resolveTournamentGame(t);

  return {
    id: t.id,
    slug: t.slug,
    name: t.name,
    subtitle: t.subtitle,
    logo: t.logo,
    game,
    format: t.format || (game === 'mlbb' ? 'versus' : 'battle-royale'),
    brPreset: t.brPreset || (game === 'pubgm' ? 'pubgm' : 'ff'),
    brRoundCount: brRounds.length,
    brCompletedRounds,
    visibility: t.visibility,
    status: t.status,
    wizardStep: t.wizardStep,
    teamCount: (t.participants || []).length,
    groupCount: t.config?.enableGroupStage === false ? 0 : (t.groups?.length || t.config?.groupCount || 0),
    playoffFormat: t.config?.playoffFormat || 'double',
    enableGroupStage: t.config?.enableGroupStage !== false,
    totalMatches: t.format === 'battle-royale' ? brRounds.length : groupMatches + playoffMatches,
    completedMatches: t.format === 'battle-royale' ? brCompletedRounds : groupDone + playoffDone,
    isOnStream,
    liveMatchLabel: isOnStream ? liveSession?.state.match?.matchLabel || state?.match?.matchLabel || '' : '',
    createdAt: t.createdAt,
    updatedAt: t.updatedAt
  };
}

function persistAndBroadcastTournaments(updatedTournament = null) {
  saveJson(TOURNAMENTS_JSON, tournamentsStore);
  const active = getActiveTournament();
  saveJson(TOURNAMENT_JSON, active);
  if (active) io.emit('tournament:update', active);
  if (updatedTournament && updatedTournament.id !== active?.id) {
    io.emit('tournament:update', updatedTournament);
  }
  const allSummaries = tournamentsStore.list.map(buildTournamentSummary);
  io.to('admins').emit('tournaments:list', {
    activeTournamentId: tournamentsStore.activeTournamentId,
    list: allSummaries
  });
  io.emit(
    'tournaments:publicList',
    allSummaries.filter((s) => s.visibility === 'public')
  );
}

let legacyState = (() => {
  const base = createInitialState();
  const loaded = loadJson(STATE_JSON, null);
  if (!loaded) return base;
  return {
    ...base,
    ...loaded,
    timer: {
      ...base.timer,
      ...(loaded.timer || {}),
      endsAt:
        loaded.timer?.enabled && !loaded.timer?.paused
          ? Date.now() + (loaded.timer?.duration || 35) * 1000
          : null
    },
    match: {
      ...base.match,
      ...(loaded.match || {}),
      tournamentLogo: loaded.match?.tournamentLogo || '/brand/kg2-tournament-logo.png',
      organizerLogo: loaded.match?.organizerLogo || '/brand/kg2-esports-logo.png',
      accentGraphic: loaded.match?.accentGraphic || '/brand/kg2-accent-wheel.png'
    },
    teams: {
      blue: { ...base.teams.blue, ...(loaded.teams?.blue || {}) },
      red: { ...base.teams.red, ...(loaded.teams?.red || {}) }
    },
    theme: { ...DEFAULT_THEME, ...(loaded.theme || {}) },
    broadcast: {
      ...DEFAULT_BROADCAST,
      ...(loaded.broadcast || {}),
      ingame: {
        ...DEFAULT_BROADCAST.ingame,
        ...(loaded.broadcast?.ingame || {})
      }
    }
  };
})();

const liveContext = new AsyncLocalStorage();
const cameraContext = new AsyncLocalStorage();
const liveSessions = new Map();
let legacyHistory = [];
const activeLive = () => liveContext.getStore();
const currentState = () => activeLive()?.state || legacyState;
const state = new Proxy({}, {
  get: (_, key) => currentState()[key],
  set: (_, key, value) => { currentState()[key] = value; return true; },
  has: (_, key) => key in currentState(),
  ownKeys: () => Reflect.ownKeys(currentState()),
  getOwnPropertyDescriptor: (_, key) => Object.getOwnPropertyDescriptor(currentState(), key)
});
const currentHistory = () => activeLive()?.history || legacyHistory;

function findLiveMatch(tournamentId, matchId) {
  const tournament = tournamentsStore.list.find((item) => item.id === tournamentId);
  if (!tournament) return null;
  for (const [source, groups] of [['group', tournament.groups], ['qual', tournament.qualGroups]]) {
    for (const group of groups || []) {
      const match = (group.matches || []).find((item) => item.id === matchId);
      if (match) return { tournament, match, source, groupId: group.id, group };
    }
  }
  const match = (tournament.playoffMatches || []).find((item) => item.id === matchId);
  return match ? { tournament, match, source: 'playoff', groupId: null } : null;
}

function currentOverlayTarget() {
  if (overlayTarget && findLiveMatch(overlayTarget.tournamentId, overlayTarget.matchId)) return overlayTarget;
  if (overlayTarget) {
    overlayTarget = null;
    saveJson(OVERLAY_TARGET_JSON, null);
  }
  return null;
}

function getLiveSession(tournamentId, matchId) {
  const found = findLiveMatch(tournamentId, matchId);
  if (!found) return null;
  const key = `${tournamentId}:${matchId}`;
  if (liveSessions.has(key)) return liveSessions.get(key);
  fs.mkdirSync(LIVE_SESSIONS_DIR, { recursive: true });
  const file = path.join(LIVE_SESSIONS_DIR, `${crypto.createHash('sha256').update(key).digest('hex')}.json`);
  const saved = loadJson(file, null);
  const { tournament, match, source, groupId, group } = found;
  const groupMatchNumber = group ? (group.matches || []).findIndex((item) => item.id === matchId) + 1 : 0;
  const bestOf = Number(match.bestOf) || (source === 'group'
    ? Number(tournament.config?.groupBestOf) || 1
    : source === 'qual'
      ? Number(tournament.config?.qualBestOf) || 1
      : match.bracket === 'final'
        ? Number(tournament.config?.grandFinalBestOf) || 5
        : Number(tournament.config?.playoffBestOf) || 3);
  const matchLabel = group
    ? `${group.name} · MATCH ${groupMatchNumber}`
    : `${match.round || 'PLAYOFF'} · ${match.label || match.name || matchId}`;
  const blue = (tournament.participants || []).find((team) => team.id === match.blueId);
  const red = (tournament.participants || []).find((team) => team.id === match.redId);
  const initial = createInitialState();
  if (!saved) applyBroadcastProfile(initial, broadcastProfiles[tournamentId]);
  initial.match = { ...initial.match, tournamentName: tournament.name, tournamentLogo: tournament.logo || initial.match.tournamentLogo,
    bestOf, matchLabel,
    activeMatchRef: { tournamentId, matchId, source, groupId, blueId: match.blueId, redId: match.redId } };
  for (const [side, team] of [['blue', blue], ['red', red]]) {
    if (team) initial.teams[side] = { ...initial.teams[side], ...team, teamId: team.id,
      score: Number(match[`${side}Score`]) || 0, bans: [null, null, null, null, null], picks: [null, null, null, null, null] };
  }
  const session = { key, file, room: `live:${key}`, history: [], state: saved ? {
    ...initial, ...saved, match: { ...initial.match, ...(saved.match || {}), bestOf, activeMatchRef: initial.match.activeMatchRef },
    teams: { blue: { ...initial.teams.blue, ...(saved.teams?.blue || {}) }, red: { ...initial.teams.red, ...(saved.teams?.red || {}) } },
    broadcast: { ...initial.broadcast, ...(saved.broadcast || {}) }
  } : initial };
  liveSessions.set(key, session);
  return session;
}

function connectedLiveSessions() {
  return [...liveSessions.values()]
    .filter((session) => (io.sockets.adapter.rooms.get(session.room)?.size || 0) > 0)
    .map((session) => ({
      tournamentId: session.state.match.activeMatchRef.tournamentId,
      matchId: session.state.match.activeMatchRef.matchId
    }));
}

function broadcastLivePresence() {
  io.to('admins').emit('live:sessions', connectedLiveSessions());
  io.to('admins').emit('tournaments:list', {
    activeTournamentId: tournamentsStore.activeTournamentId,
    list: tournamentsStore.list.map(buildTournamentSummary)
  });
}
const CAMERA_SLOTS = ['blue', 'red', 'caster1', 'caster2', 'casterFull', 'audience', 'breakCam', 'draftCam', 'gameplay'];
const SHARED_CAMERA_SLOTS = new Set(['caster1', 'caster2', 'casterFull', 'audience', 'breakCam', 'draftCam']);
const makeCameraRuntime = () => ({
  senders: Object.fromEntries(CAMERA_SLOTS.map((s) => [s, null])),
  locks: Object.fromEntries(CAMERA_SLOTS.map((s) => [s, false])),
  watchers: Object.fromEntries(CAMERA_SLOTS.map((s) => [s, new Set()]))
});
const legacyCameraRuntime = makeCameraRuntime();
const tournamentCameraRuntimes = new Map();
const cameraTournamentId = () => activeLive()?.state.match?.activeMatchRef?.tournamentId || cameraContext.getStore() || null;
const currentCameraRuntime = (slot) => {
  const tournamentId = cameraTournamentId();
  if (SHARED_CAMERA_SLOTS.has(slot) && tournamentId) {
    if (!tournamentCameraRuntimes.has(tournamentId)) tournamentCameraRuntimes.set(tournamentId, makeCameraRuntime());
    return tournamentCameraRuntimes.get(tournamentId);
  }
  const session = activeLive();
  if (!session) return legacyCameraRuntime;
  return session.cameraRuntime ||= makeCameraRuntime();
};
const cameraSenders = new Proxy({}, {
  get: (_, slot) => currentCameraRuntime(slot).senders[slot],
  set: (_, slot, value) => { currentCameraRuntime(slot).senders[slot] = value; return true; }
});
const cameraLocks = new Proxy({}, {
  get: (_, slot) => currentCameraRuntime(slot).locks[slot],
  set: (_, slot, value) => { currentCameraRuntime(slot).locks[slot] = value; return true; },
  ownKeys: () => CAMERA_SLOTS,
  getOwnPropertyDescriptor: (_, slot) => Object.getOwnPropertyDescriptor(currentCameraRuntime(slot).locks, slot)
});

function isSocketAlive(id) {
  return Boolean(id && io.sockets.sockets.has(id));
}

function findCameraRuntimeForWatch(slot, watcherSocket) {
  const primary = currentCameraRuntime(slot);
  if (isSocketAlive(primary.senders[slot])) return primary;

  if (SHARED_CAMERA_SLOTS.has(slot)) {
    const activeTrnId = tournamentsStore.activeTournamentId;
    if (activeTrnId && tournamentCameraRuntimes.has(activeTrnId)) {
      const rt = tournamentCameraRuntimes.get(activeTrnId);
      if (isSocketAlive(rt.senders[slot])) return rt;
    }
    if (isSocketAlive(legacyCameraRuntime.senders[slot])) return legacyCameraRuntime;
    if (!watcherSocket?.data?.selectedTournamentId) {
      for (const rt of tournamentCameraRuntimes.values()) {
        if (isSocketAlive(rt.senders[slot])) return rt;
      }
    }
    return primary;
  }

  // Match-scoped slots ('blue', 'red', 'gameplay'):
  // 1. If watcher is in a match session with no dedicated sender, fallback to legacy /cam/<slot>
  if (watcherSocket?.data?.liveSession && isSocketAlive(legacyCameraRuntime.senders[slot])) {
    return legacyCameraRuntime;
  }
  // 2. If watcher is in live:legacy (e.g. /overlay without overlayTarget set), fallback to active match session
  if (!watcherSocket?.data?.liveSession) {
    const target = currentOverlayTarget();
    if (target) {
      const targetSession = liveSessions.get(`${target.tournamentId}:${target.matchId}`);
      if (targetSession?.cameraRuntime && isSocketAlive(targetSession.cameraRuntime.senders[slot])) {
        return targetSession.cameraRuntime;
      }
    }
    for (const session of liveSessions.values()) {
      if (session.cameraRuntime && isSocketAlive(session.cameraRuntime.senders[slot])) {
        return session.cameraRuntime;
      }
    }
  }
  return primary;
}

function getAllCameraRuntimes() {
  const list = [legacyCameraRuntime];
  for (const rt of tournamentCameraRuntimes.values()) list.push(rt);
  for (const session of liveSessions.values()) {
    if (session.cameraRuntime) list.push(session.cameraRuntime);
  }
  return list;
}

function buildCamStatus(watcherSocket = null) {
  const status = { locks: {} };
  CAMERA_SLOTS.forEach((slot) => {
    const rt = findCameraRuntimeForWatch(slot, watcherSocket);
    status[slot] = isSocketAlive(rt.senders[slot]);
    status.locks[slot] = Boolean(rt.locks[slot]);
  });
  return status;
}

function emitCameraStatus(slot, socket, senderChanged = true) {
  const senderId = currentCameraRuntime(slot).senders[slot];
  const notified = new Set();
  const notifyPeer = (peer) => {
    if (!peer || notified.has(peer.id)) return;
    notified.add(peer.id);
    const peerStatus = liveContext.run(peer.data.liveSession, () =>
      cameraContext.run(peer.data.selectedTournamentId, () => buildCamStatus(peer))
    );
    peer.emit('cam:status', peerStatus);
    if (senderChanged && isSocketAlive(senderId)) {
      const peerRt = liveContext.run(peer.data.liveSession, () =>
        cameraContext.run(peer.data.selectedTournamentId, () => findCameraRuntimeForWatch(slot, peer))
      );
      if (peerRt.senders[slot] === senderId) {
        peer.emit('cam:sender-available', { slot, senderId });
      }
    }
  };

  const tournamentId = socket.data.selectedTournamentId;
  if (SHARED_CAMERA_SLOTS.has(slot) && tournamentId) {
    const room = `cameras:tournament:${tournamentId}`;
    for (const id of io.sockets.adapter.rooms.get(room) || []) {
      notifyPeer(io.sockets.sockets.get(id));
    }
  } else {
    for (const id of io.sockets.adapter.rooms.get(socket.data.liveRoom) || []) {
      notifyPeer(io.sockets.sockets.get(id));
    }
  }
  // Always sync fallback watchers in live:legacy (e.g. OBS /overlay before overlayTarget is set)
  // and live match sessions when a legacy /cam/<slot> connects
  for (const id of io.sockets.adapter.rooms.get('live:legacy') || []) {
    notifyPeer(io.sockets.sockets.get(id));
  }
  if (!socket.data.liveSession) {
    for (const session of liveSessions.values()) {
      for (const id of io.sockets.adapter.rooms.get(session.room) || []) {
        notifyPeer(io.sockets.sockets.get(id));
      }
    }
  }
}

function pushHistory() {
  const snapshot = {
    currentStepIndex: state.currentStepIndex,
    manualTarget: state.manualTarget ? { ...state.manualTarget } : null,
    blueBans: [...state.teams.blue.bans],
    bluePicks: [...state.teams.blue.picks],
    redBans: [...state.teams.red.bans],
    redPicks: [...state.teams.red.picks]
  };
  currentHistory().push(snapshot);
  if (currentHistory().length > 35) currentHistory().shift();
}

function resetTurnTimer() {
  const seq = getSequence(state.banMode);
  const isFinished = state.currentStepIndex >= seq.length && !state.manualTarget;
  if (!state.timer.enabled || isFinished) {
    state.timer.endsAt = null;
    state.timer.remainingWhenPaused = 0;
    return;
  }
  state.timer.remainingWhenPaused = state.timer.duration;
  if (!state.timer.paused) {
    state.timer.endsAt = Date.now() + state.timer.duration * 1000;
  } else {
    state.timer.endsAt = null;
  }
}

function persistAndBroadcast(io) {
  const session = activeLive();
  saveJson(session?.file || STATE_JSON, currentState());
  io.to(session?.room || 'live:legacy').emit('state:update', {
    ...state,
    canUndo: currentHistory().length > 0,
    serverTime: Date.now()
  });
}

// Configure Express & Socket.io
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // Read real client IP behind Cloudflare Tunnel / Nginx
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: { origin: '*' },
  pingInterval: 20000,
  pingTimeout: 20000
});

// Global Security & Cloudflare-Friendly Cache Headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  if (req.path.startsWith('/api')) {
    res.setHeader('Cache-Control', 'no-store');
  }
  next();
});

app.use(express.json({ limit: '10mb' }));
app.use(
  '/heroes',
  express.static(HEROES_DIR, {
    maxAge: '7d',
    etag: true,
    setHeaders: (res) => {
      res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=2592000');
    }
  })
);
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    maxAge: '1d',
    etag: true,
    setHeaders: (res) => {
      res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'none'; script-src 'none'"
      );
    }
  })
);
app.use(
  '/brand',
  express.static(path.join(ROOT_DIR, 'public', 'brand'), {
    maxAge: '7d',
    etag: true,
    setHeaders: (res) => {
      res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=2592000');
    }
  })
);

// Multer setup for general uploads (logos/audio) & custom hero uploads (SVG blocked to prevent XSS)
const uploadStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folder = req.path.includes('/heroes') ? HEROES_CUSTOM_DIR : UPLOADS_DIR;
    cb(null, folder);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.png';
    const safeExt = [
      '.png',
      '.jpg',
      '.jpeg',
      '.webp',
      '.gif',
      '.mp3',
      '.wav',
      '.ogg'
    ].includes(ext)
      ? ext
      : '.png';
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${safeExt}`);
  }
});
const upload = multer({
  storage: uploadStorage,
  limits: { fileSize: 20 * 1024 * 1024 }
});
const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

function syncActiveMatchFromTournament(merged) {
  let stateTouched = false;
  if (!merged) return false;

  if (tournamentsStore.activeTournamentId === merged.id) {
    if (state.match.tournamentName !== merged.name) {
      state.match.tournamentName = merged.name;
      stateTouched = true;
    }
    if (merged.logo && state.match.tournamentLogo !== merged.logo) {
      state.match.tournamentLogo = merged.logo;
      stateTouched = true;
    }
  }

  // Sync live team rosters, roles, logos, and names by teamId or name match
  const pList = merged.participants || [];
  ['blue', 'red'].forEach((side) => {
    const curTeam = state.teams?.[side];
    if (!curTeam) return;
    const found =
      (curTeam.teamId && pList.find((p) => p.id === curTeam.teamId)) ||
      pList.find(
        (p) =>
          p.name &&
          curTeam.name &&
          p.name.toLowerCase() === curTeam.name.toLowerCase()
      );
    if (found) {
      curTeam.teamId = found.id;
      curTeam.name = found.name;
      curTeam.shortName =
        found.shortName || found.name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase();
      if (found.logo) curTeam.logo = found.logo;
      if (Array.isArray(found.players) && found.players.length === 5) {
        curTeam.players = [...found.players];
      }
      if (Array.isArray(found.roles) && found.roles.length === 5) {
        curTeam.roles = [...found.roles];
      }
      if (Array.isArray(found.playerPhotos)) {
        const photos5 = Array.from({ length: 5 }, (_, i) => String(found.playerPhotos[i] || '').trim());
        curTeam.playerPhotos = photos5;
        if (!state.broadcast) state.broadcast = { ...DEFAULT_BROADCAST };
        if (!state.broadcast.grandFinal) state.broadcast.grandFinal = { ...DEFAULT_BROADCAST.grandFinal };
        state.broadcast.grandFinal[side === 'red' ? 'redPhotos' : 'bluePhotos'] = [...photos5];
      }
      stateTouched = true;
    }
  });

  // Sync live score & BO from the active tournament match
  const ref = state.match?.activeMatchRef;
  if (
    ref &&
    ref.source !== 'quick' &&
    (!ref.tournamentId || ref.tournamentId === merged.id)
  ) {
    let matched = null;
    let stageBo = 3;
    if (ref.source === 'group' || ref.source === 'qual') {
      const grp = (merged[ref.source === 'qual' ? 'qualGroups' : 'groups'] || []).find(
        (g) => g.id === ref.groupId
      );
      matched = (grp?.matches || []).find((m) => m.id === ref.matchId) || null;
      stageBo =
        ref.source === 'qual'
          ? merged.config?.qualBestOf || 3
          : merged.config?.groupBestOf || 3;
    } else if (ref.source === 'playoff') {
      matched = (merged.playoffMatches || []).find((m) => m.id === ref.matchId) || null;
      stageBo =
        matched?.bracket === 'final'
          ? merged.config?.grandFinalBestOf || 5
          : merged.config?.playoffBestOf || 3;
    }

    if (matched) {
      const nextBo = normalizeBo(matched.bestOf || stageBo, stageBo);
      if (state.match.bestOf !== nextBo) {
        state.match.bestOf = nextBo;
        stateTouched = true;
      }
      const swapped =
        state.teams.blue.teamId &&
        ref.redId &&
        state.teams.blue.teamId === ref.redId;
      const nextBlue = swapped ? Number(matched.redScore) || 0 : Number(matched.blueScore) || 0;
      const nextRed = swapped ? Number(matched.blueScore) || 0 : Number(matched.redScore) || 0;
      if (state.teams.blue.score !== nextBlue || state.teams.red.score !== nextRed) {
        state.teams.blue.score = nextBlue;
        state.teams.red.score = nextRed;
        stateTouched = true;
      }
    }
  }

  return stateTouched;
}

function getLocalIPs() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  const privateIp = (ip) => /^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./.test(ip);
  return ips.sort((a, b) => Number(privateIp(b)) - Number(privateIp(a)));
}

// REST Endpoints
app.get('/api/network', requireAdmin, (req, res) => {
  const port = server.address()?.port || 3000;
  res.json({
    port,
    httpsPort: activeHttpsPort,
    ips: getLocalIPs()
  });
});

// Single-Admin PIN Auth Endpoints (No register / create account)
app.get('/api/auth/status', (req, res) => {
  res.json({
    enabled: adminAuth.enabled,
    authenticated: isAdminRequest(req)
  });
});

app.post('/api/auth/login', (req, res) => {
  if (!adminAuth.enabled) {
    return res.json({ ok: true, token: 'open' });
  }
  const ip = getClientIp(req);
  const now = Date.now();
  const rec = loginAttempts.get(ip);
  if (rec && rec.lockedUntil && rec.lockedUntil > now) {
    const waitSec = Math.ceil((rec.lockedUntil - now) / 1000);
    return res.status(429).json({
      ok: false,
      error: `Terlalu banyak percobaan gagal. Coba lagi dalam ${waitSec} detik.`
    });
  }

  const pin = String(req.body?.pin || '').trim();
  if (!verifyPinSafe(pin, adminAuth.pin)) {
    const nextCount = (rec?.count || 0) + 1;
    const lockedUntil = nextCount >= LOGIN_MAX_ATTEMPTS ? now + LOGIN_WINDOW_MS : 0;
    loginAttempts.set(ip, { count: nextCount, lockedUntil });
    return res.status(401).json({ ok: false, error: 'PIN / Password Admin salah.' });
  }

  loginAttempts.delete(ip);
  const token = issueAdminSession();
  res.json({ ok: true, token });
});

app.post('/api/auth/logout', (req, res) => {
  const token = String(req.headers['x-admin-token'] || '').trim();
  if (token) revokeAdminSession(token);
  res.json({ ok: true });
});

app.post('/api/auth/settings', requireAdmin, (req, res) => {
  const nextEnabled = typeof req.body?.enabled === 'boolean' ? req.body.enabled : adminAuth.enabled;
  const pinChanged = Boolean(req.body?.pin !== undefined && String(req.body.pin).trim());
  const nextPin = pinChanged ? String(req.body.pin).trim() : adminAuth.pin;
  if (pinChanged && nextPin.length < 4) {
    return res.status(400).json({ ok: false, error: 'PIN / Password Admin minimal 4 karakter.' });
  }
  adminAuth = { enabled: nextEnabled, pin: nextPin };
  saveJson(ADMIN_AUTH_JSON, adminAuth);

  let rotatedToken = null;
  if (pinChanged && nextEnabled) {
    // Revoke all old sessions and issue a fresh token for the current admin
    revokeAllAdminSessions();
    rotatedToken = issueAdminSession();
    // Disconnect/downgrade any other admin sockets that held old tokens
    for (const [, s] of io.sockets.sockets) {
      if (s.data?.adminToken && !isValidAdminToken(s.data.adminToken)) {
        s.data.isAdmin = false;
        s.data.adminToken = '';
        syncSocketAdminRoom(s, false);
      }
    }
  }
  res.json({ ok: true, enabled: adminAuth.enabled, token: rotatedToken });
});

// Landing Page CMS API
app.get('/api/landing', (req, res) => {
  res.json(landingConfig);
});

// WebRTC ICE Servers Config (Multi-STUN + Optional TURN via env for hybrid LAN/4G-5G cameras)
app.get('/api/rtc-config', (req, res) => {
  const iceServers = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' }
  ];
  const turnUrl = String(process.env.TURN_URL || '').trim();
  if (turnUrl) {
    const turnEntry = { urls: turnUrl.split(',').map((u) => u.trim()).filter(Boolean) };
    if (process.env.TURN_USERNAME) turnEntry.username = process.env.TURN_USERNAME;
    if (process.env.TURN_CREDENTIAL) turnEntry.credential = process.env.TURN_CREDENTIAL;
    iceServers.push(turnEntry);
  }
  res.json({
    iceServers,
    hasTurn: Boolean(turnUrl)
  });
});

// ==================== DATABASE BACKUP & RESTORE (ADMIN ONLY — FOR DEPLOY) ====================
app.get('/api/backup/download', requireAdmin, (req, res) => {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    app: 'KG2 Esports Multi-Game Hub & MLBB Broadcast Studio',
    tournaments: tournamentsStore,
    broadcastProfiles,
    state,
    teams: savedTeams,
    landing: landingConfig,
    heroes
  };
  const dateStr = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="kg2-esports-db-${dateStr}.json"`);
  res.setHeader('Cache-Control', 'no-store');
  res.send(JSON.stringify(payload, null, 2));
});

app.post('/api/backup/restore', requireAdmin, (req, res) => {
  try {
    const body = req.body || {};
    if (!body || typeof body !== 'object') {
      return res.status(400).json({ error: 'Format file backup JSON tidak valid.' });
    }

    if (body.tournaments && Array.isArray(body.tournaments.list)) {
      tournamentsStore = body.tournaments;
      persistAndBroadcastTournaments();
    }
    if (body.broadcastProfiles && typeof body.broadcastProfiles === 'object' && !Array.isArray(body.broadcastProfiles)) {
      broadcastProfiles = body.broadcastProfiles;
      saveJson(BROADCAST_PROFILES_JSON, broadcastProfiles);
      for (const socket of io.sockets.sockets.values()) {
        if (!isSocketAdmin(socket)) continue;
        const tournamentId = socket.data.selectedTournamentId || tournamentsStore.activeTournamentId;
        socket.emit('broadcast-profile:status', {
          tournamentId,
          savedAt: broadcastProfiles[tournamentId]?.savedAt || null
        });
      }
    }
    if (body.state && typeof body.state === 'object') {
      legacyState = { ...legacyState, ...body.state };
      saveJson(STATE_JSON, legacyState);
      io.to('live:legacy').emit('state:update', legacyState);
    }
    if (Array.isArray(body.teams)) {
      savedTeams = body.teams;
      saveJson(TEAMS_JSON, savedTeams);
      io.emit('teams:update', savedTeams);
    }
    if (body.landing && typeof body.landing === 'object') {
      landingConfig = { ...landingConfig, ...body.landing };
      saveJson(LANDING_JSON, landingConfig);
      io.emit('landing:update', landingConfig);
    }
    if (Array.isArray(body.heroes) && body.heroes.length > 0) {
      heroes = body.heroes;
      saveJson(HEROES_JSON, heroes);
      io.emit('heroes:update', heroes);
    }

    res.json({ ok: true, restoredAt: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Gagal restore database.' });
  }
});

// Public Landing Page & Public Tournament API (respects Public / Private visibility)
app.get('/api/public/tournaments', (req, res) => {
  const list = tournamentsStore.list
    .filter((t) => t.visibility === 'public')
    .map(buildTournamentSummary)
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  res.json(list);
});

app.get('/api/public/tournaments/:slug', (req, res) => {
  const key = String(req.params.slug || '').trim().toLowerCase();
  const found =
    key === 'latest'
      ? tournamentsStore.list.find((t) => t.id === tournamentsStore.activeTournamentId && t.visibility === 'public') ||
        tournamentsStore.list.find((t) => t.visibility === 'public')
      : tournamentsStore.list.find((t) => t.slug.toLowerCase() === key || t.id === req.params.slug);

  if (!found) {
    return res.status(404).json({ error: 'NOT_FOUND' });
  }
  if (found.visibility === 'private' && !isAdminRequest(req)) {
    return res.status(403).json({
      error: 'PRIVATE',
      private: true,
      name: found.name,
      slug: found.slug
    });
  }
  const activeRef = state?.match?.activeMatchRef || null;
  const isThisTournamentLive =
    Boolean(activeRef) &&
    activeRef.source !== 'quick' &&
    (activeRef.tournamentId ? activeRef.tournamentId === found.id : found.id === tournamentsStore.activeTournamentId);

  res.json({
    tournament: found,
    liveMatch: isThisTournamentLive
      ? {
          activeMatchRef: activeRef,
          matchLabel: state.match?.matchLabel || '',
          blue: {
            name: state.teams?.blue?.name,
            score: state.teams?.blue?.score
          },
          red: {
            name: state.teams?.red?.name,
            score: state.teams?.red?.score
          }
        }
      : null
  });
});

app.get('/api/heroes', (req, res) => {
  res.json(heroes);
});

// Upload logo (team logo or tournament logo) - ADMIN ONLY
app.post('/api/upload', requireAdmin, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Tidak ada file yang diupload' });
  const url = `/uploads/${req.file.filename}`;
  res.json({ url });
});

// Add custom hero - ADMIN ONLY
app.post(
  '/api/heroes/custom',
  requireAdmin,
  upload.fields([
    { name: 'icon', maxCount: 1 },
    { name: 'portrait', maxCount: 1 }
  ]),
  (req, res) => {
    const name = String(req.body.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Nama hero wajib diisi' });

    let roles = [];
    try {
      roles = JSON.parse(req.body.roles || '[]');
    } catch {
      roles = String(req.body.roles || 'Fighter')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    if (roles.length === 0) roles = ['Fighter'];

    const iconFile = req.files?.icon?.[0];
    const portraitFile = req.files?.portrait?.[0];

    if (!iconFile && !portraitFile) {
      return res.status(400).json({ error: 'Minimal upload 1 gambar hero (Icon atau Portrait)' });
    }

    const iconUrl = iconFile
      ? `/heroes/custom/${iconFile.filename}`
      : `/heroes/custom/${portraitFile.filename}`;
    const portraitUrl = portraitFile
      ? `/heroes/custom/${portraitFile.filename}`
      : `/heroes/custom/${iconFile.filename}`;

    const newHero = {
      id: `custom-${Date.now()}`,
      heroId: 9000 + heroes.length + 1,
      name,
      roles,
      icon: iconUrl,
      portrait: portraitUrl,
      isCustom: true
    };

    heroes.push(newHero);
    heroes.sort((a, b) => a.name.localeCompare(b.name));
    saveJson(HEROES_JSON, heroes);
    io.emit('heroes:update', heroes);
    res.json(newHero);
  }
);

// Delete custom hero - ADMIN ONLY
app.delete('/api/heroes/:id', requireAdmin, (req, res) => {
  const idx = heroes.findIndex((h) => h.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Hero tidak ditemukan' });
  heroes.splice(idx, 1);
  saveJson(HEROES_JSON, heroes);
  io.emit('heroes:update', heroes);
  res.json({ ok: true });
});

// Sync official MLBB heroes on demand - ADMIN ONLY
app.post('/api/heroes/sync', requireAdmin, async (req, res) => {
  try {
    const result = await syncOfficialHeroes();
    heroes = loadJson(HEROES_JSON, []);
    io.emit('heroes:update', heroes);
    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Gagal sinkronisasi hero resmi' });
  }
});

// Team Presets CRUD - ADMIN ONLY
app.get('/api/teams', requireAdmin, (req, res) => {
  res.json(savedTeams);
});

app.post('/api/teams', requireAdmin, (req, res) => {
  const { id, name, shortName, logo, players, roles } = req.body;
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Nama tim wajib diisi' });
  }
  const defaultRoles = ['exp', 'jungle', 'mid', 'roam', 'gold'];
  const cleanPlayers = Array.from({ length: 5 }, (_, i) =>
    String(players?.[i] || `Player ${i + 1}`).trim()
  );
  const cleanRoles = Array.from({ length: 5 }, (_, i) =>
    String(roles?.[i] || defaultRoles[i]).trim().toLowerCase()
  );
  const preset = {
    id: id || `team-${Date.now()}`,
    name: String(name).trim(),
    shortName: String(shortName || String(name).slice(0, 4)).trim().toUpperCase(),
    logo: logo || '',
    players: cleanPlayers,
    roles: cleanRoles
  };

  const existingIdx = savedTeams.findIndex((t) => t.id === preset.id);
  if (existingIdx >= 0) {
    savedTeams[existingIdx] = preset;
  } else {
    savedTeams.push(preset);
  }
  saveJson(TEAMS_JSON, savedTeams);
  io.to('admins').emit('teams:update', savedTeams);
  res.json(preset);
});

app.delete('/api/teams/:id', requireAdmin, (req, res) => {
  savedTeams = savedTeams.filter((t) => t.id !== req.params.id);
  saveJson(TEAMS_JSON, savedTeams);
  io.to('admins').emit('teams:update', savedTeams);
  res.json({ ok: true });
});

// ================= VIDEO UPLOAD FOR COUNTDOWN / SCHOOL PROFILE (ADMIN ONLY) =================
const videoUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '.mp4').toLowerCase() || '.mp4';
      const safeExt = ['.mp4', '.webm', '.mov', '.ogg', '.m4v'].includes(ext) ? ext : '.mp4';
      cb(null, `video-${Date.now()}${safeExt}`);
    }
  }),
  limits: { fileSize: 250 * 1024 * 1024 } // up to 250MB
});

app.post('/api/upload-video', requireAdmin, videoUpload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ ok: false, error: 'File video tidak ditemukan.' });
  }
  const url = `/uploads/${req.file.filename}`;
  res.json({ ok: true, url, name: req.file.originalname });
});

// ================= AUDIO BACKSOUND UPLOAD PER STREAM KEY (ADMIN ONLY) =================
const audioUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '.mp3').toLowerCase() || '.mp3';
      const safeExt = ['.mp3', '.wav', '.ogg', '.m4a', '.aac', '.flac', '.webm'].includes(ext)
        ? ext
        : '.mp3';
      cb(null, `audio-${Date.now()}-${Math.floor(Math.random() * 999)}${safeExt}`);
    }
  }),
  limits: { fileSize: 40 * 1024 * 1024 } // up to 40MB
});

app.post('/api/upload-audio', requireAdmin, audioUpload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ ok: false, error: 'File audio tidak ditemukan.' });
  }
  const url = `/uploads/${req.file.filename}`;
  res.json({ ok: true, url, name: req.file.originalname });
});

// ================= ROSTER PHOTO UPLOAD FOR GRAND FINAL OVERLAYS (ADMIN ONLY) =================
const photoUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '.png').toLowerCase() || '.png';
      const safeExt = ['.png', '.jpg', '.jpeg', '.webp'].includes(ext) ? ext : '.png';
      cb(null, `roster-${Date.now()}-${Math.floor(Math.random() * 999)}${safeExt}`);
    }
  }),
  limits: { fileSize: 15 * 1024 * 1024 } // up to 15MB
});

app.post('/api/upload-photo', requireAdmin, photoUpload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ ok: false, error: 'File foto tidak ditemukan.' });
  }
  const url = `/uploads/${req.file.filename}`;
  res.json({ ok: true, url, name: req.file.originalname });
});

// ================= UNIVERSAL MEDIA UPLOAD (CUSTOM STREAM KEYS, SPONSOR VIDEO & SOUNDBOARD SFX) =================
const mediaUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '.png').toLowerCase() || '.png';
      const allowedExts = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.mp4', '.webm', '.mov', '.mp3', '.wav', '.ogg', '.m4a'];
      const safeExt = allowedExts.includes(ext) ? ext : '.bin';
      cb(null, `media-${Date.now()}-${Math.floor(Math.random() * 999)}${safeExt}`);
    }
  }),
  limits: { fileSize: 60 * 1024 * 1024 } // up to 60MB
});

app.post('/api/upload-media', requireAdmin, mediaUpload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ ok: false, error: 'File media tidak ditemukan.' });
  }
  const url = `/uploads/${req.file.filename}`;
  res.json({ ok: true, url, name: req.file.originalname, mime: req.file.mimetype });
});

// ================= EXCEL TEMPLATE DOWNLOAD & AUTO-SYNC IMPORT (ADMIN ONLY) =================
app.get('/api/excel/template', requireAdmin, (req, res) => {
  try {
    const active = getActiveTournament();
    const buf = buildExcelWorkbookBuffer(active, state);
    const safeName = String(active?.slug || 'kg2-tournament').replace(/[^a-z0-9-_]/gi, '_');
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="Template-${safeName}.xlsx"`
    );
    res.send(buf);
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message || 'Gagal membuat template Excel.' });
  }
});

app.post('/api/excel/import', requireAdmin, memoryUpload.single('file'), (req, res) => {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({ ok: false, error: 'File Excel (.xlsx/.csv) tidak ditemukan.' });
    }
    const parsed = parseExcelBuffer(req.file.buffer);
    if (parsed.teams.length === 0 && parsed.schedules.length === 0) {
      return res.status(400).json({
        ok: false,
        error: 'Tidak ada data Tim/Player atau Jadwal yang terbaca dari file Excel.'
      });
    }

    const activeIdx = tournamentsStore.list.findIndex(
      (t) => t.id === tournamentsStore.activeTournamentId
    );
    const active = activeIdx >= 0 ? tournamentsStore.list[activeIdx] : null;

    // 1. Sync Teams & Players + Roles into active tournament & savedTeams presets
    const existingParticipants = active ? [...(active.participants || [])] : [];
    const byName = new Map();
    existingParticipants.forEach((p) => {
      if (p.name) byName.set(p.name.toLowerCase(), p);
      if (p.shortName) byName.set(p.shortName.toLowerCase(), p);
    });

    const syncedTeams = [];
    parsed.teams.forEach((t, idx) => {
      const existing =
        byName.get(t.name.toLowerCase()) || byName.get(t.shortName.toLowerCase());
      const mergedTeam = {
        id: existing?.id || `team-xls-${Date.now()}-${idx}`,
        name: t.name,
        shortName: t.shortName,
        logo: t.logo || existing?.logo || '',
        players: t.players.length === 5 ? t.players : ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5'],
        roles: t.roles.length === 5 ? t.roles : [...VALID_ROLES]
      };
      syncedTeams.push(mergedTeam);
      byName.set(mergedTeam.name.toLowerCase(), mergedTeam);
      byName.set(mergedTeam.shortName.toLowerCase(), mergedTeam);

      const presetIdx = savedTeams.findIndex(
        (st) => st.id === mergedTeam.id || st.name.toLowerCase() === mergedTeam.name.toLowerCase()
      );
      if (presetIdx >= 0) {
        savedTeams[presetIdx] = { ...savedTeams[presetIdx], ...mergedTeam };
      } else {
        savedTeams.push(mergedTeam);
      }
    });

    if (syncedTeams.length > 0) {
      saveJson(TEAMS_JSON, savedTeams);
      io.to('admins').emit('teams:update', savedTeams);
    }

    let updatedSchedulesCount = 0;

    if (active) {
      const nextParticipants =
        syncedTeams.length > 0
          ? [
              ...syncedTeams,
              ...existingParticipants.filter(
                (ep) =>
                  !syncedTeams.some(
                    (st) =>
                      st.id === ep.id ||
                      st.name.toLowerCase() === String(ep.name || '').toLowerCase()
                  )
              )
            ]
          : existingParticipants;

      const lookupTeamId = (rawName) => {
        if (!rawName) return null;
        const key = rawName.toLowerCase();
        const found =
          nextParticipants.find((p) => p.name?.toLowerCase() === key) ||
          nextParticipants.find((p) => p.shortName?.toLowerCase() === key);
        if (found) return found.id;
        const autoTeam = {
          id: `team-xls-${Date.now()}-${nextParticipants.length}`,
          name: rawName,
          shortName: rawName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'TEAM',
          logo: '',
          players: ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5'],
          roles: [...VALID_ROLES]
        };
        nextParticipants.push(autoTeam);
        return autoTeam.id;
      };

      let nextGroups = active.groups || [];
      let nextQualGroups = active.qualGroups || [];
      let nextPlayoffMatches = active.playoffMatches || [];
      const nextConfig = { ...(active.config || {}) };

      if (parsed.schedules.length > 0) {
        const groupMap = new Map();
        const qualMap = new Map();
        const newPlayoffs = [];

        parsed.schedules.forEach((row, idx) => {
          const blueId = lookupTeamId(row.blueTeam);
          const redId = lookupTeamId(row.redTeam);
          const matchObj = {
            id: `xls-m-${idx + 1}`,
            label: row.label || `MATCH ${idx + 1}`,
            blueId,
            redId,
            blueScore: row.blueScore,
            redScore: row.redScore,
            bestOf: row.bestOf,
            scheduleTime: row.scheduleTime || '',
            completed: row.completed
          };
          updatedSchedulesCount++;

          if (row.phase === 'playoff') {
            const label = String(row.label || '').toLowerCase();
            const round = String(row.groupOrRound || '').toLowerCase();
            const isQuarterfinal = /\b(?:ub\s*)?(?:qf|quarter[\s-]?final)\b/i.test(label);
            const isFinal = !isQuarterfinal &&
              (round.includes('grand final') || label.includes('grand final') || /\bgf\b/.test(label));
            const isLower = /\b(?:lb|lower)\b/.test(`${label} ${round}`);
            if (isFinal) nextConfig.grandFinalBestOf = row.bestOf;
            else nextConfig.playoffBestOf = row.bestOf;
            newPlayoffs.push({
              ...matchObj,
              round: row.groupOrRound || 'PLAYOFF',
              bracket: isFinal ? 'final' : isLower ? 'lower' : 'upper'
            });
          } else if (row.phase === 'qual') {
            nextConfig.qualBestOf = row.bestOf;
            const gKey = row.groupOrRound || 'QUAL';
            if (!qualMap.has(gKey)) {
              qualMap.set(gKey, { id: `qual-${qualMap.size + 1}`, name: gKey, teamIds: [], matches: [] });
            }
            const g = qualMap.get(gKey);
            if (blueId && !g.teamIds.includes(blueId)) g.teamIds.push(blueId);
            if (redId && !g.teamIds.includes(redId)) g.teamIds.push(redId);
            g.matches.push(matchObj);
          } else {
            nextConfig.groupBestOf = row.bestOf;
            const gKey = row.groupOrRound || 'GROUP A';
            if (!groupMap.has(gKey)) {
              groupMap.set(gKey, { id: `group-${groupMap.size + 1}`, name: gKey, teamIds: [], matches: [] });
            }
            const g = groupMap.get(gKey);
            if (blueId && !g.teamIds.includes(blueId)) g.teamIds.push(blueId);
            if (redId && !g.teamIds.includes(redId)) g.teamIds.push(redId);
            g.matches.push(matchObj);
          }
        });

        if (groupMap.size > 0) nextGroups = Array.from(groupMap.values());
        if (qualMap.size > 0) nextQualGroups = Array.from(qualMap.values());
        if (newPlayoffs.length > 0) nextPlayoffMatches = newPlayoffs;
      }

      const merged = normalizeTournament({
        ...active,
        teamCount: nextParticipants.length,
        participants: nextParticipants,
        groups: nextGroups,
        qualGroups: nextQualGroups,
        playoffMatches: nextPlayoffMatches,
        config: nextConfig,
        updatedAt: Date.now()
      });

      tournamentsStore.list[activeIdx] = merged;
      const touched = syncActiveMatchFromTournament(merged);
      if (touched) persistAndBroadcast(io);
      persistAndBroadcastTournaments();
    } else if (syncedTeams.length >= 2) {
      state.teams.blue = { ...state.teams.blue, ...syncedTeams[0] };
      state.teams.red = { ...state.teams.red, ...syncedTeams[1] };
      if (parsed.schedules[0]?.bestOf) {
        state.match.bestOf = parsed.schedules[0].bestOf;
      }
      persistAndBroadcast(io);
    }

    res.json({
      ok: true,
      teamsCount: syncedTeams.length,
      playersCount: syncedTeams.length * 5,
      schedulesCount: updatedSchedulesCount
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message || 'Gagal membaca file Excel.' });
  }
});

// Lock a hero into the active target slot
function lockHeroIntoTarget(heroId) {
  const target = getActiveTarget(state);
  if (!target || !heroId) return false;

  // Prevent duplicate hero unless overwriting the exact slot that already holds it
  const used = getUsedHeroIds(state.teams, state.banMode);
  const currentArr =
    target.type === 'ban' ? state.teams[target.side].bans : state.teams[target.side].picks;
  const existingInTarget = currentArr[target.index];
  if (used.has(heroId) && existingInTarget !== heroId) {
    return false;
  }

  pushHistory();
  currentArr[target.index] = heroId;
  state.previewHeroId = null;
  state.lastLocked = {
    heroId,
    side: target.side,
    type: target.type,
    index: target.index,
    timestamp: Date.now()
  };

  // Clear manualTarget and advance to the next empty step in official sequence
  state.manualTarget = null;
  state.currentStepIndex = findNextEmptyStepIndex(state.teams, state.banMode);
  resetTurnTimer();
  return true;
}

// ==================== SERVER-SIDE YOUTUBE LIVE CHAT, AUTO-VOTING & SPONSOR POPUPS ENGINE ====================
const makeYtRuntime = (session) => {
  const runtime = { feed: [], status: { status: 'idle', message: 'Belum terhubung', videoId: '' }, voters: new Map(), flushTimer: null };
  runtime.poller = new YouTubeLiveChatPoller({
    onMessages: (messages) => liveContext.run(session, () => handleIncomingChatMessages(messages)),
    onStatus: (status) => liveContext.run(session, () => {
      runtime.status = status;
      io.to(session?.room || 'live:legacy').emit('yt:status', status);
    })
  });
  return runtime;
};
let legacyYtRuntime;
const currentYtRuntime = () => {
  const session = activeLive();
  if (!session) return legacyYtRuntime ||= makeYtRuntime(null);
  return session.ytRuntime ||= makeYtRuntime(session);
};
const legacyPopupRuntime = { timers: { comment: null, vote: null, sponsor: null }, sponsorRotateTimer: null, sponsorRotateIdx: 0 };
const currentPopupRuntime = () => {
  const session = activeLive();
  if (!session) return legacyPopupRuntime;
  session.popupRuntime ||= { timers: { comment: null, vote: null, sponsor: null }, sponsorRotateTimer: null, sponsorRotateIdx: 0 };
  return session.popupRuntime;
};
const popupTimers = new Proxy({}, {
  get: (_, key) => currentPopupRuntime().timers[key],
  set: (_, key, value) => { currentPopupRuntime().timers[key] = value; return true; }
});

function ensurePopupsState() {
  if (!state.broadcast) state.broadcast = { ...DEFAULT_BROADCAST };
  const def = DEFAULT_BROADCAST.popups;
  const cur = state.broadcast.popups || {};
  state.broadcast.popups = {
    comment: { ...def.comment, ...(cur.comment || {}) },
    vote: { ...def.vote, ...(cur.vote || {}) },
    sponsor: {
      ...def.sponsor,
      ...(cur.sponsor || {}),
      items: Array.isArray(cur.sponsor?.items) && cur.sponsor.items.length > 0 ? cur.sponsor.items : def.sponsor.items
    }
  };
  return state.broadcast.popups;
}

function schedulePopupAutoHide(key, durationSec) {
  if (popupTimers[key]) {
    clearTimeout(popupTimers[key]);
    popupTimers[key] = null;
  }
  const sec = Number(durationSec) || 0;
  if (sec <= 0) return;
  popupTimers[key] = setTimeout(() => {
    popupTimers[key] = null;
    const popups = ensurePopupsState();
    if (popups[key]?.visible) {
      popups[key] = { ...popups[key], visible: false };
      persistAndBroadcast(io);
    }
  }, sec * 1000);
}

function syncSponsorAutoRotate() {
  if (currentPopupRuntime().sponsorRotateTimer) {
    clearInterval(currentPopupRuntime().sponsorRotateTimer);
    currentPopupRuntime().sponsorRotateTimer = null;
  }
  const popups = ensurePopupsState();
  const sp = popups.sponsor;
  if (!sp.autoRotate || !Array.isArray(sp.items) || sp.items.length === 0) return;
  const intervalMs = Math.max(1, Number(sp.rotateIntervalMin) || 3) * 60 * 1000;
  currentPopupRuntime().sponsorRotateTimer = setInterval(() => {
    const p = ensurePopupsState();
    const list = p.sponsor.items || [];
    if (!p.sponsor.autoRotate || list.length === 0) return;
    const item = list[currentPopupRuntime().sponsorRotateIdx % list.length];
    currentPopupRuntime().sponsorRotateIdx += 1;
    p.sponsor = {
      ...p.sponsor,
      activeId: item.id,
      visible: true,
      shownAt: Date.now()
    };
    schedulePopupAutoHide('sponsor', Number(p.sponsor.durationSec) || 12);
    persistAndBroadcast(io);
  }, intervalMs);
}

function scheduleVoteFlush() {
  if (currentYtRuntime().flushTimer) return;
  currentYtRuntime().flushTimer = setTimeout(() => {
    currentYtRuntime().flushTimer = null;
    persistAndBroadcast(io);
  }, 500);
}

function handleIncomingChatMessages(fresh = []) {
  if (!Array.isArray(fresh) || fresh.length === 0) return;
  const popups = ensurePopupsState();

  // Filter out blacklisted words if configured
  const bannedWords = String(popups.comment?.blacklist || '')
    .split(',')
    .map((w) => w.trim().toLowerCase())
    .filter(Boolean);

  const cleanFresh =
    bannedWords.length > 0
      ? fresh.filter((m) => {
          const low = String(m.text || '').toLowerCase();
          return !bannedWords.some((w) => low.includes(w));
        })
      : fresh;

  if (cleanFresh.length === 0) return;

  // Keep latest 100 messages in memory (sent ONLY to admin room — zero load on OBS!)
  currentYtRuntime().feed = [...cleanFresh.reverse(), ...currentYtRuntime().feed].slice(0, 100);
  io.to(activeLive()?.room || 'live:legacy').emit('yt:chatFeed', currentYtRuntime().feed);

  // Auto-Vote parser supporting 2 to 4 dynamic options (1 fair vote per authorId, throttled 500ms!)
  const v = popups.vote;
  if (!v.listening) return;

  const opts =
    Array.isArray(v.options) && v.options.length >= 2
      ? v.options
      : [
          { id: 'v1', key: v.opt1Key || '#1', label: v.opt1Label || '', votes: Number(v.opt1Votes) || 0, color: '#38bdf8' },
          { id: 'v2', key: v.opt2Key || '#2', label: v.opt2Label || '', votes: Number(v.opt2Votes) || 0, color: '#fb7185' }
        ];
  v.options = opts;

  const blueShort = String(state?.teams?.blue?.shortName || '').trim().toLowerCase();
  const redShort = String(state?.teams?.red?.shortName || '').trim().toLowerCase();

  let voteChanged = false;
  for (const msg of cleanFresh) {
    const lower = String(msg.text || '').toLowerCase();
    let pickIdx = -1;
    for (let i = 0; i < opts.length; i++) {
      const kw = String(opts[i].key || `#${i + 1}`).trim().toLowerCase();
      if (kw && lower.includes(kw)) {
        pickIdx = i;
        break;
      }
    }
    if (pickIdx === -1 && opts.length === 2) {
      if (lower.includes('#blue') || (blueShort && lower.includes(`#${blueShort}`))) pickIdx = 0;
      else if (lower.includes('#red') || (redShort && lower.includes(`#${redShort}`))) pickIdx = 1;
    }
    if (pickIdx < 0) continue;

    const prevIdx = currentYtRuntime().voters.get(msg.authorId);
    if (prevIdx === pickIdx) continue;
    if (typeof prevIdx === 'number' && opts[prevIdx]) {
      opts[prevIdx].votes = Math.max(0, (Number(opts[prevIdx].votes) || 0) - 1);
    }
    opts[pickIdx].votes = (Number(opts[pickIdx].votes) || 0) + 1;
    currentYtRuntime().voters.set(msg.authorId, pickIdx);
    // Keep legacy opt1Votes/opt2Votes synced
    v.opt1Votes = opts[0]?.votes || 0;
    v.opt2Votes = opts[1]?.votes || 0;
    voteChanged = true;
  }

  if (voteChanged) {
    scheduleVoteFlush();
  }
}

const ytPoller = {
  start: (url) => currentYtRuntime().poller.start(url),
  stop: () => currentYtRuntime().poller.stop()
};

// Helper: migrate a followOverlay socket in-place to the current overlayTarget without disconnecting
function syncFollowSocketToOverlayTarget(sock) {
  if (!sock || !sock.data?.followOverlay) return;
  const target = currentOverlayTarget();
  const nextSession = target ? getLiveSession(target.tournamentId, target.matchId) : null;
  const nextRoom = nextSession?.room || 'live:legacy';
  const nextTrnId = target?.tournamentId && tournamentsStore.list.some((item) => item.id === target.tournamentId)
    ? target.tournamentId
    : null;

  if (sock.data.liveRoom && sock.data.liveRoom !== nextRoom) {
    sock.leave(sock.data.liveRoom);
    sock.join(nextRoom);
  }
  if (sock.data.selectedTournamentId && sock.data.selectedTournamentId !== nextTrnId) {
    sock.leave(`cameras:tournament:${sock.data.selectedTournamentId}`);
  }
  if (nextTrnId && sock.data.selectedTournamentId !== nextTrnId) {
    sock.join(`cameras:tournament:${nextTrnId}`);
  }

  sock.data.liveRoom = nextRoom;
  sock.data.liveSession = nextSession;
  sock.data.selectedTournamentId = nextTrnId;

  sock.emit('state:update', {
    ...(nextSession?.state || legacyState),
    canUndo: (nextSession?.history || legacyHistory).length > 0,
    serverTime: Date.now()
  });
  sock.emit('tournament:update',
    tournamentsStore.list.find((item) => item.id === nextTrnId) || getActiveTournament()
  );
  sock.emit('cam:status', liveContext.run(nextSession, () =>
    cameraContext.run(nextTrnId, () => buildCamStatus(sock))
  ));
}

function broadcastOverlayTargetChange() {
  const target = currentOverlayTarget();
  for (const peer of io.sockets.sockets.values()) {
    if (peer.data?.followOverlay) {
      syncFollowSocketToOverlayTarget(peer);
    }
  }
  io.emit('overlay:target', target);
  broadcastLivePresence();
}

// Socket.io Real-time Events
io.on('connection', (socket) => {
  const isFollowOverlay = socket.handshake.query?.followOverlay === '1';
  const fixedOverlayTarget = isFollowOverlay ? currentOverlayTarget() : null;
  socket.emit('overlay:target', currentOverlayTarget());
  const requestedTournamentId = String(fixedOverlayTarget?.tournamentId || socket.handshake.query?.tournamentId || '');
  if (requestedTournamentId && !tournamentsStore.list.some((item) => item.id === requestedTournamentId)) {
    socket.emit('live:error', { message: 'Turnamen tidak ditemukan.' });
    socket.disconnect(true);
    return;
  }
  const requestedMatchId = String(fixedOverlayTarget?.matchId || socket.handshake.query?.matchId || '');
  const requestedLiveSession = Boolean(requestedMatchId);
  const liveSession = getLiveSession(
    requestedTournamentId,
    requestedMatchId
  );
  if (requestedLiveSession && !liveSession) {
    socket.emit('live:error', { message: 'Pertandingan tidak ditemukan.' });
    socket.disconnect(true);
    return;
  }
  socket.data.followOverlay = isFollowOverlay;
  socket.join(liveSession?.room || 'live:legacy');
  socket.data.liveRoom = liveSession?.room || 'live:legacy';
  socket.data.selectedTournamentId = tournamentsStore.list.some((item) => item.id === requestedTournamentId)
    ? requestedTournamentId
    : null;
  socket.data.liveSession = liveSession;
  if (socket.data.selectedTournamentId) socket.join(`cameras:tournament:${socket.data.selectedTournamentId}`);

  // If no main overlayTarget is set yet and a live match session opens, auto-sync /overlay, /draft-only & other admins to it!
  if (liveSession && !isFollowOverlay && !currentOverlayTarget() && requestedTournamentId && requestedMatchId) {
    overlayTarget = { tournamentId: requestedTournamentId, matchId: requestedMatchId };
    saveJson(OVERLAY_TARGET_JSON, overlayTarget);
    broadcastOverlayTargetChange();
  } else if (liveSession) {
    broadcastLivePresence();
  }

  const registerHandler = socket.on.bind(socket);
  socket.on = (event, handler) => registerHandler(event, (...args) =>
    liveContext.run(socket.data.liveSession, () => cameraContext.run(socket.data.selectedTournamentId, () => handler(...args))));
  const handshakeToken = String(socket.handshake?.auth?.token || '').trim();
  const initialAdmin = !adminAuth.enabled || isValidAdminToken(handshakeToken);
  socket.data.adminToken = isValidAdminToken(handshakeToken) ? handshakeToken : '';
  socket.data.isAdmin = initialAdmin;
  syncSocketAdminRoom(socket, initialAdmin);

  const sendAdminInitialData = () => {
    const yt = liveContext.run(socket.data.liveSession, currentYtRuntime);
    socket.emit('teams:update', savedTeams);
    socket.emit('tournaments:list', {
      activeTournamentId: socket.data.selectedTournamentId || tournamentsStore.activeTournamentId,
      list: tournamentsStore.list.map(buildTournamentSummary)
    });
    socket.emit('yt:status', yt.status);
    socket.emit('yt:chatFeed', yt.feed);
    socket.emit('live:sessions', connectedLiveSessions());
    socket.emit('macros:update', macrosStore);
    const profileTournamentId = socket.data.selectedTournamentId || tournamentsStore.activeTournamentId;
    socket.emit('broadcast-profile:status', {
      tournamentId: profileTournamentId,
      savedAt: broadcastProfiles[profileTournamentId]?.savedAt || null
    });
  };

  // Default-deny middleware: block all admin/mutating socket events unless authenticated
  socket.use(([event, ...args], next) => {
    if (PUBLIC_SOCKET_EVENTS.has(event) || isSocketAdmin(socket)) {
      return next();
    }
    const maybeAck = args[args.length - 1];
    if (typeof maybeAck === 'function') {
      maybeAck({ ok: false, error: 'Akses ditolak. Login Admin diperlukan.' });
    }
    socket.emit('auth:unauthorized', { event });
  });

  socket.on('auth:authenticate', ({ token } = {}, ack) => {
    const t = String(token || '').trim();
    const ok = isValidAdminToken(t);
    socket.data.adminToken = ok ? t : '';
    socket.data.isAdmin = ok;
    syncSocketAdminRoom(socket, ok);
    if (ok) sendAdminInitialData();
    ack?.({ ok });
  });

  socket.on('auth:logout', (ack) => {
    if (socket.data.adminToken) {
      revokeAdminSession(socket.data.adminToken);
    }
    socket.data.adminToken = '';
    socket.data.isAdmin = false;
    syncSocketAdminRoom(socket, false);
    ack?.({ ok: true });
  });

  socket.on('live:switch-match', ({ tournamentId = '', matchId = '', quick = false, setAsMainOverlay = true } = {}, ack) => {
    const leaveAndJoin = (nextSession, nextTrnId) => {
      const nextRoom = nextSession?.room || 'live:legacy';
      if (socket.data.liveRoom && socket.data.liveRoom !== nextRoom) {
        socket.leave(socket.data.liveRoom);
        socket.join(nextRoom);
      }
      if (socket.data.selectedTournamentId && socket.data.selectedTournamentId !== nextTrnId) {
        socket.leave(`cameras:tournament:${socket.data.selectedTournamentId}`);
      }
      if (nextTrnId && socket.data.selectedTournamentId !== nextTrnId) {
        socket.join(`cameras:tournament:${nextTrnId}`);
      }
      socket.data.liveRoom = nextRoom;
      socket.data.liveSession = nextSession;
      socket.data.selectedTournamentId = nextTrnId;
      socket.emit('state:update', {
        ...(nextSession?.state || legacyState),
        canUndo: (nextSession?.history || legacyHistory).length > 0,
        serverTime: Date.now()
      });
      socket.emit('tournament:update',
        tournamentsStore.list.find((item) => item.id === nextTrnId) || getActiveTournament()
      );
      socket.emit('cam:status', liveContext.run(nextSession, () =>
        cameraContext.run(nextTrnId, () => buildCamStatus(socket))
      ));
    };

    if (quick || (!tournamentId && !matchId)) {
      leaveAndJoin(null, socket.data.selectedTournamentId || tournamentsStore.activeTournamentId || null);
      if (setAsMainOverlay) {
        overlayTarget = null;
        saveJson(OVERLAY_TARGET_JSON, null);
        broadcastOverlayTargetChange();
      } else {
        broadcastLivePresence();
      }
      ack?.({ ok: true, mode: 'quick' });
      return;
    }

    const targetTrnId = String(tournamentId || '');
    const targetMatchId = String(matchId || '');
    const nextSession = getLiveSession(targetTrnId, targetMatchId);
    if (!nextSession) {
      ack?.({ ok: false, error: 'Match turnamen tidak ditemukan.' });
      return;
    }
    leaveAndJoin(nextSession, targetTrnId);
    if (setAsMainOverlay) {
      overlayTarget = { tournamentId: targetTrnId, matchId: targetMatchId };
      saveJson(OVERLAY_TARGET_JSON, overlayTarget);
      broadcastOverlayTargetChange();
    } else {
      broadcastLivePresence();
    }
    ack?.({ ok: true, tournamentId: targetTrnId, matchId: targetMatchId });
  });

  socket.on('overlay:set-target', ({ tournamentId, matchId } = {}, ack) => {
    const targetTournamentId = String(tournamentId || '');
    const targetMatchId = String(matchId || '');
    if (!targetTournamentId && !targetMatchId) {
      overlayTarget = null;
      saveJson(OVERLAY_TARGET_JSON, null);
      broadcastOverlayTargetChange();
      ack?.({ ok: true, target: null });
      return;
    }
    if (!findLiveMatch(targetTournamentId, targetMatchId)) {
      ack?.({ ok: false, error: 'Match turnamen tidak ditemukan.' });
      return;
    }
    overlayTarget = { tournamentId: targetTournamentId, matchId: targetMatchId };
    saveJson(OVERLAY_TARGET_JSON, overlayTarget);
    broadcastOverlayTargetChange();
    ack?.({ ok: true, target: overlayTarget });
  });

  socket.emit('state:update', {
    ...(liveSession?.state || legacyState),
    canUndo: (liveSession?.history || legacyHistory).length > 0,
    serverTime: Date.now()
  });
  socket.emit('heroes:update', heroes);
  socket.emit('landing:update', landingConfig);
  socket.emit('customKeys:update', customKeysStore);
  socket.emit('soundboard:update', soundboardStore);
  socket.emit('tournament:update',
    tournamentsStore.list.find((item) => item.id === socket.data.selectedTournamentId) || getActiveTournament());
  const initialSummaries = tournamentsStore.list.map(buildTournamentSummary);
  socket.emit(
    'tournaments:publicList',
    initialSummaries.filter((s) => s.visibility === 'public')
  );
  if (initialAdmin) {
    sendAdminInitialData();
  }

  socket.on('draft:clickHero', ({ heroId, forceLock = false }) => {
    const target = getActiveTarget(state);
    if (!target || !heroId) return;

    if (state.selectionMode === 'preview' && !forceLock) {
      // If clicking the same previewed hero again, lock it cleanly
      if (state.previewHeroId === heroId) {
        if (lockHeroIntoTarget(heroId)) persistAndBroadcast(io);
      } else {
        state.previewHeroId = heroId;
        persistAndBroadcast(io);
      }
    } else {
      if (lockHeroIntoTarget(heroId)) persistAndBroadcast(io);
    }
  });

  socket.on('draft:lockPreview', () => {
    if (state.previewHeroId && lockHeroIntoTarget(state.previewHeroId)) {
      persistAndBroadcast(io);
    }
  });

  socket.on('draft:cancelPreview', () => {
    state.previewHeroId = null;
    persistAndBroadcast(io);
  });

  socket.on('draft:selectSlot', (slot) => {
    if (!slot) {
      state.manualTarget = null;
    } else {
      const same =
        state.manualTarget &&
        state.manualTarget.side === slot.side &&
        state.manualTarget.type === slot.type &&
        state.manualTarget.index === slot.index;
      state.manualTarget = same
        ? null
        : { side: slot.side, type: slot.type, index: Number(slot.index) };
    }
    state.previewHeroId = null;
    persistAndBroadcast(io);
  });

  socket.on('draft:clearSlot', ({ side, type, index }) => {
    if (!['blue', 'red'].includes(side) || !['ban', 'pick'].includes(type)) return;
    const arr = type === 'ban' ? state.teams[side].bans : state.teams[side].picks;
    if (!arr[index]) return;
    pushHistory();
    arr[index] = null;
    state.previewHeroId = null;
    state.manualTarget = { side, type, index: Number(index) };
    state.currentStepIndex = findNextEmptyStepIndex(state.teams, state.banMode);
    persistAndBroadcast(io);
  });

  socket.on('draft:swapPicks', ({ side, fromIndex, toIndex }) => {
    if (!['blue', 'red'].includes(side)) return;
    if (fromIndex === toIndex) return;
    const picks = state.teams[side].picks;
    if (fromIndex < 0 || fromIndex > 4 || toIndex < 0 || toIndex > 4) return;
    pushHistory();
    const temp = picks[fromIndex];
    picks[fromIndex] = picks[toIndex];
    picks[toIndex] = temp;
    state.lastSwap = {
      side,
      fromIndex,
      toIndex,
      timestamp: Date.now()
    };
    persistAndBroadcast(io);
  });

  socket.on('draft:undo', () => {
    if (currentHistory().length === 0) return;
    const prev = currentHistory().pop();
    state.currentStepIndex = prev.currentStepIndex;
    state.manualTarget = prev.manualTarget;
    state.teams.blue.bans = prev.blueBans;
    state.teams.blue.picks = prev.bluePicks;
    state.teams.red.bans = prev.redBans;
    state.teams.red.picks = prev.redPicks;
    state.previewHeroId = null;
    state.lastLocked = null;
    resetTurnTimer();
    persistAndBroadcast(io);
  });

  socket.on('draft:resetDraft', () => {
    if (activeLive()) activeLive().history = [];
    else legacyHistory = [];
    state.teams.blue.bans = [null, null, null, null, null];
    state.teams.blue.picks = [null, null, null, null, null];
    state.teams.red.bans = [null, null, null, null, null];
    state.teams.red.picks = [null, null, null, null, null];
    state.currentStepIndex = 0;
    state.manualTarget = null;
    state.previewHeroId = null;
    state.lastLocked = null;
    if (state.broadcast?.mvp) {
      state.broadcast.mvp.heroId = '';
    }
    resetTurnTimer();
    persistAndBroadcast(io);
  });

  socket.on('draft:swapSides', () => {
    const prevBlue = state.teams.blue;
    state.teams.blue = state.teams.red;
    state.teams.red = prevBlue;
    state.manualTarget = null;
    state.previewHeroId = null;
    state.currentStepIndex = findNextEmptyStepIndex(state.teams, state.banMode);
    persistAndBroadcast(io);
  });

  socket.on('draft:setConfig', (cfg) => {
    if (cfg.banMode && [3, 5].includes(Number(cfg.banMode))) {
      state.banMode = Number(cfg.banMode);
      if (state.banMode === 3) {
        state.teams.blue.bans[3] = null;
        state.teams.blue.bans[4] = null;
        state.teams.red.bans[3] = null;
        state.teams.red.bans[4] = null;
      }
      state.manualTarget = null;
      state.currentStepIndex = findNextEmptyStepIndex(state.teams, state.banMode);
      resetTurnTimer();
    }
    if (cfg.selectionMode && ['instant', 'preview'].includes(cfg.selectionMode)) {
      state.selectionMode = cfg.selectionMode;
      if (state.selectionMode === 'instant') state.previewHeroId = null;
    }
    persistAndBroadcast(io);
  });

  socket.on('timer:action', (payload) => {
    const { action, duration, enabled } = payload || {};
    if (typeof enabled === 'boolean') {
      state.timer.enabled = enabled;
      resetTurnTimer();
    }
    if (typeof duration === 'number' && duration >= 5 && duration <= 180) {
      state.timer.duration = Math.round(duration);
      resetTurnTimer();
    }
    if (action === 'togglePause') {
      if (!state.timer.paused) {
        const rem = state.timer.endsAt
          ? Math.max(0, Math.ceil((state.timer.endsAt - Date.now()) / 1000))
          : state.timer.duration;
        state.timer.paused = true;
        state.timer.remainingWhenPaused = rem;
        state.timer.endsAt = null;
      } else {
        state.timer.paused = false;
        const rem = state.timer.remainingWhenPaused || state.timer.duration;
        state.timer.endsAt = Date.now() + rem * 1000;
      }
    } else if (action === 'reset') {
      state.timer.paused = false;
      resetTurnTimer();
    }
    persistAndBroadcast(io);
  });

  // Helper: sync live OBS score into the linked tournament match (keeps live & bracket 100% synced)
  function syncActiveLiveScoreToTournament({ completed = null } = {}) {
    const ref = state.match?.activeMatchRef;
    if (!ref || !ref.source || ref.source === 'quick') {
      return { ok: false, error: 'Match ini adalah Quick Match (tidak terhubung ke bagan turnamen).' };
    }

    let idx = tournamentsStore.list.findIndex(
      (t) => t.id === (ref.tournamentId || tournamentsStore.activeTournamentId)
    );
    // Fallback: locate tournament containing ref.matchId if tournamentId was missing/changed
    if (idx === -1 && ref.matchId) {
      idx = tournamentsStore.list.findIndex((t) =>
        (t.groups || []).some((g) => (g.matches || []).some((m) => m.id === ref.matchId)) ||
        (t.qualGroups || []).some((g) => (g.matches || []).some((m) => m.id === ref.matchId)) ||
        (t.playoffMatches || []).some((m) => m.id === ref.matchId)
      );
    }
    if (idx === -1) {
      return { ok: false, error: 'Turnamen untuk match ini tidak ditemukan.' };
    }
    let targetTrn = tournamentsStore.list[idx];

    const liveBlueScore = Number(state.teams.blue.score) || 0;
    const liveRedScore = Number(state.teams.red.score) || 0;
    const swapped =
      state.teams.blue.teamId &&
      ref.redId &&
      state.teams.blue.teamId === ref.redId;
    const blueScore = swapped ? liveRedScore : liveBlueScore;
    const redScore = swapped ? liveBlueScore : liveRedScore;

    let matchUpdated = false;
    if (ref.source === 'group' || ref.source === 'qual') {
      const listKey = ref.source === 'qual' ? 'qualGroups' : 'groups';
      targetTrn = {
        ...targetTrn,
        [listKey]: (targetTrn[listKey] || []).map((g) => {
          if (ref.groupId && g.id !== ref.groupId) return g;
          return {
            ...g,
            matches: (g.matches || []).map((m) => {
              if (m.id !== ref.matchId) return m;
              matchUpdated = true;
              return {
                ...m,
                blueScore,
                redScore,
                completed: completed === null ? m.completed : completed
              };
            })
          };
        }),
        updatedAt: Date.now()
      };
    } else if (ref.source === 'playoff') {
      const updated = (targetTrn.playoffMatches || []).map((m) => {
        if (m.id !== ref.matchId) return m;
        matchUpdated = true;
        return {
          ...m,
          blueScore,
          redScore,
          completed: completed === null ? m.completed : completed
        };
      });
      const propagated = propagatePlayoffBracket(updated);
      const gf = propagated.find((m) => m.id === 'gf');
      const isFinished = Boolean(gf?.completed && gf.blueScore !== gf.redScore);
      targetTrn = {
        ...targetTrn,
        playoffMatches: propagated,
        status: isFinished ? 'completed' : targetTrn.status,
        updatedAt: Date.now()
      };
    }

    if (!matchUpdated) {
      return { ok: false, error: 'Match tidak ditemukan di jadwal turnamen.' };
    }

    tournamentsStore.list[idx] = targetTrn;
    persistAndBroadcastTournaments(targetTrn);
    return { ok: true, tournamentId: targetTrn.id, matchId: ref.matchId, blueScore, redScore };
  }

  socket.on('match:update', (payload = {}) => {
    if (activeLive() && payload.match && Object.hasOwn(payload.match, 'activeMatchRef')) {
      payload = {
        ...payload,
        match: { ...payload.match, activeMatchRef: state.match.activeMatchRef }
      };
    }
    const prevRef = state.match?.activeMatchRef || null;
    const prevBlueId = state.teams?.blue?.teamId ?? null;
    const prevRedId = state.teams?.red?.teamId ?? null;
    const prevBlueName = state.teams?.blue?.name || '';
    const prevRedName = state.teams?.red?.name || '';

    const scoreChanged =
      payload.blue?.score !== undefined || payload.red?.score !== undefined;
    const refChanged = payload.match?.activeMatchRef !== undefined;

    if (payload.match) {
      state.match = { ...state.match, ...payload.match };
    }
    if (payload.blue) {
      state.teams.blue = {
        ...state.teams.blue,
        ...payload.blue,
        players: Array.isArray(payload.blue.players)
          ? payload.blue.players.slice(0, 5)
          : state.teams.blue.players,
        roles: Array.isArray(payload.blue.roles)
          ? payload.blue.roles.slice(0, 5)
          : state.teams.blue.roles || [...VALID_ROLES]
      };
    }
    if (payload.red) {
      state.teams.red = {
        ...state.teams.red,
        ...payload.red,
        players: Array.isArray(payload.red.players)
          ? payload.red.players.slice(0, 5)
          : state.teams.red.players,
        roles: Array.isArray(payload.red.roles)
          ? payload.red.roles.slice(0, 5)
          : state.teams.red.roles || [...VALID_ROLES]
      };
    }

    // Automatically reset Draft Pick & In-Game stats whenever switching to a different match or matchup!
    const nextRef = state.match?.activeMatchRef || null;
    const matchRefSwitched =
      refChanged &&
      (prevRef?.matchId !== nextRef?.matchId ||
        prevRef?.source !== nextRef?.source ||
        prevRef?.groupId !== nextRef?.groupId ||
        prevRef?.blueId !== nextRef?.blueId ||
        prevRef?.redId !== nextRef?.redId ||
        nextRef?.source === 'quick');
    const teamIdSwitched =
      (payload.blue?.teamId !== undefined && payload.blue.teamId !== prevBlueId) ||
      (payload.red?.teamId !== undefined && payload.red.teamId !== prevRedId);
    const bothNamesChanged =
      payload.blue?.name !== undefined &&
      payload.red?.name !== undefined &&
      (payload.blue.name !== prevBlueName || payload.red.name !== prevRedName);

    if (payload.resetDraft === true || matchRefSwitched || teamIdSwitched || bothNamesChanged) {
      if (activeLive()) activeLive().history = [];
      else legacyHistory = [];
      state.teams.blue.bans = [null, null, null, null, null];
      state.teams.blue.picks = [null, null, null, null, null];
      state.teams.red.bans = [null, null, null, null, null];
      state.teams.red.picks = [null, null, null, null, null];
      state.currentStepIndex = 0;
      state.manualTarget = null;
      state.previewHeroId = null;
      state.lastLocked = null;
      resetTurnTimer();
      state.broadcast = {
        ...DEFAULT_BROADCAST,
        ...(state.broadcast || {}),
        ingame: {
          ...DEFAULT_BROADCAST.ingame,
          ...(state.broadcast?.ingame || {}),
          blueKills: 0,
          redKills: 0,
          blueGold: '0.0K',
          redGold: '0.0K',
          blueTurrets: 0,
          redTurrets: 0,
          blueTurtles: 0,
          redTurtles: 0,
          blueLords: 0,
          redLords: 0,
          gameTime: '00:00'
        }
      };
    }

    persistAndBroadcast(io);

    // Keep tournament bracket/standings & live stream badges in real-time sync!
    if (scoreChanged && !refChanged) {
      syncActiveLiveScoreToTournament({ completed: null });
    } else if (refChanged) {
      persistAndBroadcastTournaments();
    }
  });

  socket.on('theme:update', (patch) => {
    state.theme = { ...state.theme, ...patch };
    persistAndBroadcast(io);
  });

  socket.on('theme:reset', () => {
    state.theme = { ...DEFAULT_THEME };
    persistAndBroadcast(io);
  });

  socket.on('broadcast-profile:save', (_, ack) => {
    const tournamentId = activeLive()?.state.match?.activeMatchRef?.tournamentId;
    if (!tournamentId || !tournamentsStore.list.some((item) => item.id === tournamentId)) {
      ack?.({ ok: false, error: 'Buka Live Studio dari match turnamen terlebih dahulu.' });
      return;
    }
    broadcastProfiles[tournamentId] = snapshotBroadcastProfile(currentState());
    saveJson(BROADCAST_PROFILES_JSON, broadcastProfiles);
    const status = { tournamentId, savedAt: broadcastProfiles[tournamentId].savedAt };
    io.to('admins').emit('broadcast-profile:status', status);
    ack?.({ ok: true, ...status });
  });

  socket.on('broadcast-profile:apply', (_, ack) => {
    const session = activeLive();
    const tournamentId = session?.state.match?.activeMatchRef?.tournamentId;
    const profile = tournamentId && broadcastProfiles[tournamentId];
    if (!session || !profile) {
      ack?.({ ok: false, error: 'Profil turnamen belum disimpan.' });
      return;
    }
    Object.values(currentPopupRuntime().timers).forEach((timer) => { if (timer) clearTimeout(timer); });
    currentPopupRuntime().timers = { comment: null, vote: null, sponsor: null };
    applyBroadcastProfile(session.state, profile);
    syncSponsorAutoRotate();
    persistAndBroadcast(io);
    ack?.({ ok: true });
  });

  // Broadcast Scene Switcher, Stinger Transition, SFX & In-Game HUD Events
  const VALID_STINGER_TEMPLATES = [
    'dual-gate',
    'diagonal-wipe',
    'vertical-slam',
    'prism-bars',
    'glitch-flash',
    'time-tunnel'
  ];

  const pickNextStinger = (bcast = {}, forcedTemplate = null) => {
    if (forcedTemplate && VALID_STINGER_TEMPLATES.includes(forcedTemplate)) {
      return { template: forcedTemplate, nextIndex: bcast.stingerLastIndex ?? -1 };
    }
    const pool =
      Array.isArray(bcast.stingerTemplates) && bcast.stingerTemplates.length > 0
        ? bcast.stingerTemplates.filter((id) => VALID_STINGER_TEMPLATES.includes(id))
        : VALID_STINGER_TEMPLATES;
    const safePool = pool.length > 0 ? pool : ['dual-gate'];
    const lastIdx = Number.isInteger(bcast.stingerLastIndex) ? bcast.stingerLastIndex : -1;

    if (bcast.stingerMode === 'random' && safePool.length > 1) {
      let idx = Math.floor(Math.random() * safePool.length);
      if (idx === lastIdx % safePool.length) {
        idx = (idx + 1) % safePool.length;
      }
      return { template: safePool[idx], nextIndex: idx };
    }
    const nextIndex = (lastIdx + 1) % safePool.length;
    return { template: safePool[nextIndex], nextIndex };
  };

  socket.on('broadcast:setScene', ({ scene, withStinger, template } = {}) => {
    const allowed = [
      'opening',
      'brand-splash',
      'ff-soon',
      'schedule',
      'next-match',
      'vs',
      'draft',
      'lineup',
      'ingame-clean',
      'ingame',
      'ingame-caster',
      'fullcam',
      'audience',
      'break-score',
      'victory',
      'mvp',
      'tech-pause',
      'brb',
      'standings',
      'bracket',
      'draw',
      'champion',
      'closing',
      'gf-countdown',
      'gf-faceoff',
      'gf-roster-blue',
      'gf-roster-red',
      'gf-champion',
      'post-match-stats',
      'head-to-head',
      'winner-interview',
      'sponsor-full',
      'replay-frame',
      'meta-stats',
      'giveaway-full',
      'br-leaderboard',
      'br-booyah',
      'custom-key',
      'hidden'
    ];
    if (!allowed.includes(scene)) return;
    const shouldStinger =
      typeof withStinger === 'boolean'
        ? withStinger
        : state.broadcast?.autoStinger !== false;

    const cur = state.broadcast || DEFAULT_BROADCAST;
    // Automatically use the dramatic Time-Tunnel Warp transition when entering MVP Match!
    const effectiveForcedTemplate = template || (scene === 'mvp' ? 'time-tunnel' : null);
    const picked = shouldStinger ? pickNextStinger(cur, effectiveForcedTemplate) : null;

    state.broadcast = {
      ...DEFAULT_BROADCAST,
      ...cur,
      activeScene: scene,
      stingerLastIndex: picked ? picked.nextIndex : cur.stingerLastIndex ?? -1,
      transitionTrigger: shouldStinger
        ? {
            id: Date.now(),
            targetScene: scene,
            template: picked.template,
            speed: 'normal',
            badgeLabel: scene === 'mvp' ? 'MVP OF THE MATCH' : 'OFFICIAL LIVE BROADCAST'
          }
        : cur.transitionTrigger || null
    };
    persistAndBroadcast(io);
  });

  socket.on('broadcast:triggerStinger', (payload = {}) => {
    const cur = state.broadcast || DEFAULT_BROADCAST;
    const picked = pickNextStinger(cur, payload?.template || null);
    state.broadcast = {
      ...DEFAULT_BROADCAST,
      ...cur,
      stingerLastIndex: picked.nextIndex,
      transitionTrigger: {
        id: Date.now(),
        targetScene: cur.activeScene || 'draft',
        template: picked.template,
        speed: payload?.speed === 'fast' ? 'fast' : 'normal',
        badgeLabel: payload?.badgeLabel || 'OFFICIAL LIVE BROADCAST'
      }
    };
    persistAndBroadcast(io);
  });

  socket.on('broadcast:update', (patch = {}) => {
    const cur = state.broadcast || DEFAULT_BROADCAST;
    const nextBreakScore = patch.breakScore
      ? { ...DEFAULT_BROADCAST.breakScore, ...(cur.breakScore || {}), ...patch.breakScore }
      : { ...DEFAULT_BROADCAST.breakScore, ...(cur.breakScore || {}) };

    // Detect camera switch on Draft Pick, Break Score, or Full Cam layout
    const cameraChanged =
      (patch.draftBgCamSlot !== undefined && patch.draftBgCamSlot !== cur.draftBgCamSlot) ||
      (patch.breakScore?.bgCamSlot !== undefined &&
        patch.breakScore.bgCamSlot !== (cur.breakScore?.bgCamSlot || 'none')) ||
      (patch.fullCamLayout !== undefined && patch.fullCamLayout !== cur.fullCamLayout);

    const camTransEnabled =
      patch.cameraTransition !== undefined
        ? patch.cameraTransition !== false
        : cur.cameraTransition !== false;

    const camPicked =
      cameraChanged && camTransEnabled ? pickNextStinger({ ...cur, ...patch }) : null;

    state.broadcast = {
      ...DEFAULT_BROADCAST,
      ...cur,
      ...patch,
      stingerLastIndex: camPicked
        ? camPicked.nextIndex
        : (patch.stingerLastIndex ?? cur.stingerLastIndex ?? -1),
      transitionTrigger: camPicked
        ? {
            id: Date.now(),
            targetScene: cur.activeScene || 'draft',
            template: camPicked.template,
            speed: 'fast',
            badgeLabel: 'CAMERA SWITCH'
          }
        : patch.transitionTrigger !== undefined
          ? patch.transitionTrigger
          : cur.transitionTrigger || null,
      schedule: patch.schedule
        ? { ...DEFAULT_BROADCAST.schedule, ...(cur.schedule || {}), ...patch.schedule }
        : { ...DEFAULT_BROADCAST.schedule, ...(cur.schedule || {}) },
      lineup: patch.lineup
        ? { ...DEFAULT_BROADCAST.lineup, ...(cur.lineup || {}), ...patch.lineup }
        : { ...DEFAULT_BROADCAST.lineup, ...(cur.lineup || {}) },
      breakScore: nextBreakScore,
      audienceOverlay: patch.audienceOverlay
        ? { ...DEFAULT_BROADCAST.audienceOverlay, ...(cur.audienceOverlay || {}), ...patch.audienceOverlay }
        : { ...DEFAULT_BROADCAST.audienceOverlay, ...(cur.audienceOverlay || {}) },
      victory: patch.victory
        ? { ...DEFAULT_BROADCAST.victory, ...(cur.victory || {}), ...patch.victory }
        : { ...DEFAULT_BROADCAST.victory, ...(cur.victory || {}) },
      mvp: patch.mvp
        ? { ...DEFAULT_BROADCAST.mvp, ...(cur.mvp || {}), ...patch.mvp }
        : { ...DEFAULT_BROADCAST.mvp, ...(cur.mvp || {}) },
      techPause: patch.techPause
        ? { ...DEFAULT_BROADCAST.techPause, ...(cur.techPause || {}), ...patch.techPause }
        : { ...DEFAULT_BROADCAST.techPause, ...(cur.techPause || {}) },
      brb: patch.brb
        ? { ...DEFAULT_BROADCAST.brb, ...(cur.brb || {}), ...patch.brb }
        : { ...DEFAULT_BROADCAST.brb, ...(cur.brb || {}) },
      nextMatch: patch.nextMatch
        ? { ...DEFAULT_BROADCAST.nextMatch, ...(cur.nextMatch || {}), ...patch.nextMatch }
        : { ...DEFAULT_BROADCAST.nextMatch, ...(cur.nextMatch || {}) },
      ffSoon: patch.ffSoon
        ? { ...DEFAULT_BROADCAST.ffSoon, ...(cur.ffSoon || {}), ...patch.ffSoon }
        : { ...DEFAULT_BROADCAST.ffSoon, ...(cur.ffSoon || {}) },
      sceneAudio:
        patch.sceneAudio && typeof patch.sceneAudio === 'object'
          ? patch.sceneAudio
          : cur.sceneAudio || {},
      closing: patch.closing
        ? { ...DEFAULT_BROADCAST.closing, ...(cur.closing || {}), ...patch.closing }
        : { ...DEFAULT_BROADCAST.closing, ...(cur.closing || {}) },
      brandSplash: patch.brandSplash
        ? { ...DEFAULT_BROADCAST.brandSplash, ...(cur.brandSplash || {}), ...patch.brandSplash }
        : { ...DEFAULT_BROADCAST.brandSplash, ...(cur.brandSplash || {}) },
      grandFinal: patch.grandFinal
        ? { ...DEFAULT_BROADCAST.grandFinal, ...(cur.grandFinal || {}), ...patch.grandFinal }
        : { ...DEFAULT_BROADCAST.grandFinal, ...(cur.grandFinal || {}) },
      proScenes: (() => {
        const basePro = DEFAULT_BROADCAST.proScenes;
        const curPro = cur.proScenes || {};
        const patchPro = patch.proScenes || {};
        const merged = {};
        Object.keys(basePro).forEach((k) => {
          merged[k] = {
            ...basePro[k],
            ...(curPro[k] || {}),
            ...(patchPro[k] || {})
          };
        });
        return merged;
      })(),
      quickTriggers: (() => {
        const baseQt = DEFAULT_BROADCAST.quickTriggers;
        const curQt = cur.quickTriggers || {};
        const patchQt = patch.quickTriggers || {};
        const merged = {};
        Object.keys(baseQt).forEach((k) => {
          merged[k] = {
            ...baseQt[k],
            ...(curQt[k] || {}),
            ...(patchQt[k] || {})
          };
        });
        return merged;
      })(),
      cameras: (() => {
        const nextCameras = {};
        CAMERA_SLOTS.forEach((slot) => {
          if (slot === 'gameplay') return;
          nextCameras[slot] = {
            mirror: false,
            flipY: false,
            rotate: 0,
            zoom: 1,
            brightness: 100,
            contrast: 100,
            saturate: 100,
            ...(DEFAULT_BROADCAST.cameras[slot] || { mode: 'webrtc', url: '', audioEnabled: false, volume: 0.85 }),
            ...(cur.cameras?.[slot] || {}),
            ...(patch.cameras?.[slot] || {})
          };
        });
        return nextCameras;
      })(),
      ingame: patch.ingame
        ? { ...DEFAULT_BROADCAST.ingame, ...(cur.ingame || {}), ...patch.ingame }
        : { ...DEFAULT_BROADCAST.ingame, ...(cur.ingame || {}) }
    };
    if (patch.grandFinal?.bluePhotos && Array.isArray(patch.grandFinal.bluePhotos)) {
      state.teams.blue.playerPhotos = Array.from({ length: 5 }, (_, i) => String(patch.grandFinal.bluePhotos[i] || '').trim());
    }
    if (patch.grandFinal?.redPhotos && Array.isArray(patch.grandFinal.redPhotos)) {
      state.teams.red.playerPhotos = Array.from({ length: 5 }, (_, i) => String(patch.grandFinal.redPhotos[i] || '').trim());
    }
    persistAndBroadcast(io);

    // Sync shared camera settings (Mirror, Flip, Rotate, Zoom, Brightness, Audio ON, Volume, URL, Mode)
    // across legacyState & all active match sessions in the same tournament so /cam/<slot>, /admin & /overlay ALWAYS stay 100% in sync!
    if (patch.cameras && typeof patch.cameras === 'object') {
      const sharedPatches = Object.entries(patch.cameras).filter(([slot]) => SHARED_CAMERA_SLOTS.has(slot));
      if (sharedPatches.length > 0) {
        const curSession = activeLive();
        const scopeTournamentId = curSession?.state?.match?.activeMatchRef?.tournamentId || socket.data.selectedTournamentId || null;

        const applySharedToTarget = (targetState, targetFile, targetRoom, targetHistory) => {
          if (!targetState) return;
          if (!targetState.broadcast) targetState.broadcast = { ...DEFAULT_BROADCAST };
          if (!targetState.broadcast.cameras) targetState.broadcast.cameras = {};
          for (const [slot, slotPatch] of sharedPatches) {
            targetState.broadcast.cameras[slot] = {
              ...(DEFAULT_BROADCAST.cameras[slot] || { mode: 'webrtc', url: '', audioEnabled: false, volume: 0.85 }),
              ...(targetState.broadcast.cameras[slot] || {}),
              ...(slotPatch || {})
            };
          }
          saveJson(targetFile, targetState);
          io.to(targetRoom).emit('state:update', {
            ...targetState,
            canUndo: (targetHistory || []).length > 0,
            serverTime: Date.now()
          });
        };

        if (curSession) {
          applySharedToTarget(legacyState, STATE_JSON, 'live:legacy', legacyHistory);
        }
        for (const sess of liveSessions.values()) {
          if (sess === curSession) continue;
          const sessTrnId = sess.state?.match?.activeMatchRef?.tournamentId || null;
          if (!scopeTournamentId || !sessTrnId || sessTrnId === scopeTournamentId) {
            applySharedToTarget(sess.state, sess.file, sess.room, sess.history);
          }
        }
      }
    }
  });

  socket.on('landing:save', (patch = {}, ack) => {
    if (!patch || typeof patch !== 'object') return;
    landingConfig = {
      ...DEFAULT_LANDING_CONFIG,
      ...landingConfig,
      ...patch
    };
    saveJson(LANDING_JSON, landingConfig);
    io.emit('landing:update', landingConfig);
    if (typeof ack === 'function') ack({ ok: true, landing: landingConfig });
  });

  socket.on('landing:reset', (ack) => {
    landingConfig = { ...DEFAULT_LANDING_CONFIG };
    saveJson(LANDING_JSON, landingConfig);
    io.emit('landing:update', landingConfig);
    if (typeof ack === 'function') ack({ ok: true, landing: landingConfig });
  });

  // ================= CUSTOM STREAM KEYS, MACROS & SOUNDBOARD SFX =================
  socket.on('customKeys:save', (item = {}, ack) => {
    const id = String(item.id || `ck-${Date.now()}-${Math.floor(Math.random() * 999)}`).trim();
    const clean = {
      id,
      keyCode: String(item.keyCode || `C${customKeysStore.length + 1}`).trim().slice(0, 6).toUpperCase(),
      label: String(item.label || 'Custom Key').trim().slice(0, 32),
      sub: String(item.sub || 'Custom Overlay').trim().slice(0, 40),
      type: ['image', 'video', 'text', 'iframe'].includes(item.type) ? item.type : 'text',
      mediaUrl: String(item.mediaUrl || '').trim(),
      fit: item.fit === 'contain' ? 'contain' : 'cover',
      loop: item.loop !== false,
      muted: Boolean(item.muted),
      volume: Math.max(0, Math.min(100, Number(item.volume ?? 80))),
      badge: String(item.badge || 'KG2 STUDIO').trim().slice(0, 48),
      title: String(item.title || item.label || 'CUSTOM OVERLAY').trim().slice(0, 120),
      subtitle: String(item.subtitle || '').trim().slice(0, 200),
      bullets: Array.isArray(item.bullets)
        ? item.bullets.map((b) => String(b || '').trim()).filter(Boolean).slice(0, 6)
        : [],
      qrUrl: String(item.qrUrl || '').trim(),
      accent: String(item.accent || '#25c471').trim(),
      createdAt: item.createdAt || Date.now(),
      updatedAt: Date.now()
    };
    const idx = customKeysStore.findIndex((k) => k.id === id);
    if (idx >= 0) {
      customKeysStore[idx] = clean;
    } else {
      customKeysStore.push(clean);
    }
    saveJson(CUSTOM_KEYS_JSON, customKeysStore);
    io.emit('customKeys:update', customKeysStore);
    ack?.({ ok: true, item: clean });
  });

  socket.on('customKeys:delete', ({ id } = {}, ack) => {
    if (!id) return ack?.({ ok: false });
    customKeysStore = customKeysStore.filter((k) => k.id !== id);
    saveJson(CUSTOM_KEYS_JSON, customKeysStore);
    io.emit('customKeys:update', customKeysStore);
    ack?.({ ok: true });
  });

  socket.on('customKeys:reorder', ({ ids } = {}, ack) => {
    if (!Array.isArray(ids)) return ack?.({ ok: false });
    const map = new Map(customKeysStore.map((k) => [k.id, k]));
    const next = [];
    ids.forEach((id) => {
      if (map.has(id)) {
        next.push(map.get(id));
        map.delete(id);
      }
    });
    for (const rest of map.values()) next.push(rest);
    customKeysStore = next;
    saveJson(CUSTOM_KEYS_JSON, customKeysStore);
    io.emit('customKeys:update', customKeysStore);
    ack?.({ ok: true });
  });

  socket.on('macros:save', (item = {}, ack) => {
    const id = String(item.id || `macro-${Date.now()}-${Math.floor(Math.random() * 999)}`).trim();
    const clean = {
      id,
      name: String(item.name || 'Macro Baru').trim().slice(0, 48),
      desc: String(item.desc || '').trim().slice(0, 120),
      accent: String(item.accent || '#25c471').trim(),
      isPreset: Boolean(item.isPreset),
      steps: Array.isArray(item.steps) ? item.steps.slice(0, 12) : [],
      updatedAt: Date.now()
    };
    const idx = macrosStore.findIndex((m) => m.id === id);
    if (idx >= 0) {
      macrosStore[idx] = clean;
    } else {
      macrosStore.push(clean);
    }
    saveJson(MACROS_JSON, macrosStore);
    io.to('admins').emit('macros:update', macrosStore);
    ack?.({ ok: true, item: clean });
  });

  socket.on('macros:delete', ({ id } = {}, ack) => {
    if (!id) return ack?.({ ok: false });
    macrosStore = macrosStore.filter((m) => m.id !== id);
    saveJson(MACROS_JSON, macrosStore);
    io.to('admins').emit('macros:update', macrosStore);
    ack?.({ ok: true });
  });

  socket.on('soundboard:save', (item = {}, ack) => {
    const id = String(item.id || `sfx-${Date.now()}-${Math.floor(Math.random() * 999)}`).trim();
    const clean = {
      id,
      label: String(item.label || 'Custom SFX').trim().slice(0, 28),
      url: String(item.url || '').trim(),
      accent: String(item.accent || '#d4b675').trim(),
      createdAt: item.createdAt || Date.now()
    };
    if (!clean.url) return ack?.({ ok: false, error: 'URL audio SFX wajib diisi.' });
    const idx = soundboardStore.findIndex((s) => s.id === id);
    if (idx >= 0) soundboardStore[idx] = clean;
    else soundboardStore.push(clean);
    saveJson(SOUNDBOARD_JSON, soundboardStore);
    io.emit('soundboard:update', soundboardStore);
    ack?.({ ok: true, item: clean });
  });

  socket.on('soundboard:delete', ({ id } = {}, ack) => {
    if (!id) return ack?.({ ok: false });
    soundboardStore = soundboardStore.filter((s) => s.id !== id);
    saveJson(SOUNDBOARD_JSON, soundboardStore);
    io.emit('soundboard:update', soundboardStore);
    ack?.({ ok: true });
  });

  socket.on('sfx:trigger', ({ sfxId = '', customUrl = '', volume = null } = {}) => {
    const vol = volume !== null && volume !== undefined
      ? Math.max(0, Math.min(1, Number(volume)))
      : Number(state.broadcast?.soundboardVolume ?? 0.85);
    io.to(socket.data.liveRoom || 'live:legacy').emit('sfx:play', {
      sfxId,
      customUrl,
      volume: vol,
      ts: Date.now()
    });
  });

  socket.on('draw:update', (patch = {}) => {
    state.draw = {
      ...(state.draw || {}),
      ...patch
    };
    persistAndBroadcast(io);
  });

  // ==================== YOUTUBE LIVE CHAT, AUTO-VOTING & SPONSOR POPUPS ====================
  socket.on('yt:connect', async ({ url } = {}, ack) => {
    const res = await ytPoller.start(url);
    ack?.(res);
  });

  socket.on('yt:disconnect', (ack) => {
    ytPoller.stop();
    ack?.({ ok: true });
  });

  socket.on('yt:clearFeed', () => {
    currentYtRuntime().feed = [];
    io.to(activeLive()?.room || 'live:legacy').emit('yt:chatFeed', currentYtRuntime().feed);
  });

  socket.on('yt:simulate', ({ author = 'Penonton KG2', text = '#1 gas menang!' } = {}) => {
    const cleanText = String(text || '').trim();
    if (!cleanText) return;
    handleIncomingChatMessages([
      {
        id: `sim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        author: String(author || 'Penonton KG2').trim(),
        authorId: `sim-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        avatar: '',
        text: cleanText,
        timestamp: Date.now()
      }
    ]);
  });

  socket.on('popups:pinComment', (payload = {}) => {
    const popups = ensurePopupsState();
    const durationSec = Math.max(0, Math.min(60, Number(payload.durationSec ?? popups.comment.durationSec ?? 10)));
    const nextVisible = payload.visible !== undefined ? Boolean(payload.visible) : true;
    popups.comment = {
      ...popups.comment,
      ...payload,
      visible: nextVisible,
      id: payload.id ?? popups.comment.id ?? `pin-${Date.now()}`,
      author: payload.author !== undefined ? String(payload.author) : popups.comment.author,
      avatar: payload.avatar !== undefined ? String(payload.avatar) : popups.comment.avatar,
      text: payload.text !== undefined ? String(payload.text) : popups.comment.text,
      durationSec,
      position: payload.position || popups.comment.position || 'bottom-center',
      style: payload.style || popups.comment.style || 'card',
      scale: Math.max(75, Math.min(125, Number(payload.scale ?? popups.comment.scale ?? 100))),
      shownAt: nextVisible ? Date.now() : popups.comment.shownAt
    };
    if (nextVisible) {
      schedulePopupAutoHide('comment', durationSec);
    }
    persistAndBroadcast(io);
  });

  socket.on('popups:hideComment', () => {
    const popups = ensurePopupsState();
    if (popupTimers.comment) {
      clearTimeout(popupTimers.comment);
      popupTimers.comment = null;
    }
    popups.comment = { ...popups.comment, visible: false };
    persistAndBroadcast(io);
  });

  socket.on('popups:updateVote', (patch = {}) => {
    const popups = ensurePopupsState();
    const curOpts =
      Array.isArray(popups.vote.options) && popups.vote.options.length >= 2
        ? popups.vote.options
        : [
            { id: 'v1', key: popups.vote.opt1Key || '#1', label: popups.vote.opt1Label || '', votes: Number(popups.vote.opt1Votes) || 0, color: '#38bdf8' },
            { id: 'v2', key: popups.vote.opt2Key || '#2', label: popups.vote.opt2Label || '', votes: Number(popups.vote.opt2Votes) || 0, color: '#fb7185' }
          ];

    let nextOpts = Array.isArray(patch.options) ? patch.options : curOpts;

    if (patch.resetVotes) {
      currentYtRuntime().voters.clear();
      nextOpts = nextOpts.map((o) => ({ ...o, votes: 0 }));
    }
    if (typeof patch.addVoteIdx === 'number' && nextOpts[patch.addVoteIdx]) {
      nextOpts = nextOpts.map((o, idx) =>
        idx === patch.addVoteIdx ? { ...o, votes: (Number(o.votes) || 0) + 1 } : o
      );
    } else if (patch.addVote === 1 && nextOpts[0]) {
      nextOpts = nextOpts.map((o, idx) => (idx === 0 ? { ...o, votes: (Number(o.votes) || 0) + 1 } : o));
    } else if (patch.addVote === 2 && nextOpts[1]) {
      nextOpts = nextOpts.map((o, idx) => (idx === 1 ? { ...o, votes: (Number(o.votes) || 0) + 1 } : o));
    }

    const { resetVotes, addVote, addVoteIdx, ...rest } = patch;
    const wasVisible = Boolean(popups.vote.visible);
    popups.vote = {
      ...popups.vote,
      ...rest,
      options: nextOpts,
      opt1Votes: nextOpts[0]?.votes || 0,
      opt2Votes: nextOpts[1]?.votes || 0,
      shownAt: rest.visible && !wasVisible ? Date.now() : popups.vote.shownAt
    };
    if (popups.vote.visible && Number(popups.vote.durationSec) > 0) {
      schedulePopupAutoHide('vote', Number(popups.vote.durationSec));
    } else if (!popups.vote.visible && popupTimers.vote) {
      clearTimeout(popupTimers.vote);
      popupTimers.vote = null;
    }
    persistAndBroadcast(io);
  });

  socket.on('popups:updateSponsor', (patch = {}) => {
    const popups = ensurePopupsState();
    const { triggerNowId, ...rest } = patch;
    popups.sponsor = {
      ...popups.sponsor,
      ...rest
    };
    if (triggerNowId) {
      popups.sponsor.activeId = triggerNowId;
      popups.sponsor.visible = true;
      popups.sponsor.shownAt = Date.now();
      schedulePopupAutoHide('sponsor', Number(popups.sponsor.durationSec) || 12);
    } else if (rest.visible === true) {
      popups.sponsor.shownAt = Date.now();
      schedulePopupAutoHide('sponsor', Number(popups.sponsor.durationSec) || 12);
    } else if (rest.visible === false && popupTimers.sponsor) {
      clearTimeout(popupTimers.sponsor);
      popupTimers.sponsor = null;
    }
    syncSponsorAutoRotate();
    persistAndBroadcast(io);
  });

  // Multi-Tournament CRUD
  socket.on('tournaments:create', (payload = {}, ack) => {
    const uniqueSlug = ensureUniqueSlug(payload.slug || payload.name || 'turnamen-baru', null, tournamentsStore.list);
    const created = normalizeTournament({
      ...payload,
      id: `trn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      slug: uniqueSlug,
      visibility: payload.visibility === 'private' ? 'private' : 'public',
      status: payload.status || 'setup',
      wizardStep: payload.wizardStep || 1,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
    tournamentsStore.list.unshift(created);
    tournamentsStore.activeTournamentId = created.id;
    state.match.tournamentName = created.name;
    if (created.logo) state.match.tournamentLogo = created.logo;
    persistAndBroadcast(io);
    persistAndBroadcastTournaments();
    if (typeof ack === 'function') ack({ ok: true, tournament: created });
  });

  socket.on('tournaments:select', ({ id } = {}, ack) => {
    const found = tournamentsStore.list.find((t) => t.id === id);
    if (!found) {
      if (typeof ack === 'function') ack({ ok: false });
      return;
    }
    if (socket.data.selectedTournamentId) socket.leave(`cameras:tournament:${socket.data.selectedTournamentId}`);
    socket.data.selectedTournamentId = found.id;
    socket.join(`cameras:tournament:${found.id}`);
    socket.emit('tournament:update', found);
    socket.emit('tournaments:list', {
      activeTournamentId: found.id,
      list: tournamentsStore.list.map(buildTournamentSummary)
    });
    if (typeof ack === 'function') ack({ ok: true, tournament: found });
  });

  socket.on('tournaments:update', (nextData, ack) => {
    if (!nextData || !nextData.id) return;
    const idx = tournamentsStore.list.findIndex((t) => t.id === nextData.id);
    if (idx === -1) return;
    const prev = tournamentsStore.list[idx];
    const desiredSlug = nextData.slug !== undefined ? nextData.slug : prev.slug;
    const uniqueSlug = ensureUniqueSlug(desiredSlug, prev.id, tournamentsStore.list);
    const merged = normalizeTournament({
      ...prev,
      ...nextData,
      id: prev.id,
      slug: uniqueSlug,
      config: { ...prev.config, ...(nextData.config || {}) },
      createdAt: prev.createdAt,
      updatedAt: Date.now()
    });
    tournamentsStore.list[idx] = merged;
    if (overlayTarget?.tournamentId === merged.id && !currentOverlayTarget()) io.emit('overlay:target', null);
    const stateTouched = syncActiveMatchFromTournament(merged);
    if (stateTouched) persistAndBroadcast(io);
    // Also sync roster/photos/scores to any other open live sessions for this tournament & legacyState
    const curSess = activeLive();
    if (curSess) {
      liveContext.run(null, () => {
        if (syncActiveMatchFromTournament(merged)) persistAndBroadcast(io);
      });
    }
    for (const sess of liveSessions.values()) {
      if (sess === curSess) continue;
      if (sess.state?.match?.activeMatchRef?.tournamentId === merged.id) {
        liveContext.run(sess, () => {
          if (syncActiveMatchFromTournament(merged)) persistAndBroadcast(io);
        });
      }
    }
    persistAndBroadcastTournaments(merged);
    if (typeof ack === 'function') ack({ ok: true, tournament: merged });
  });

  socket.on('tournaments:delete', ({ id } = {}, ack) => {
    tournamentsStore.list = tournamentsStore.list.filter((t) => t.id !== id);
    if (overlayTarget?.tournamentId === id) {
      overlayTarget = null;
      saveJson(OVERLAY_TARGET_JSON, null);
      io.emit('overlay:target', null);
    }
    if (broadcastProfiles[id]) {
      delete broadcastProfiles[id];
      saveJson(BROADCAST_PROFILES_JSON, broadcastProfiles);
      io.to('admins').emit('broadcast-profile:status', { tournamentId: id, savedAt: null });
    }
    if (tournamentsStore.list.length === 0) {
      const fresh = normalizeTournament({
        name: 'TURNAMEN BARU',
        slug: 'turnamen-baru',
        visibility: 'private',
        status: 'setup'
      });
      tournamentsStore.list.push(fresh);
      tournamentsStore.activeTournamentId = fresh.id;
    } else if (tournamentsStore.activeTournamentId === id) {
      tournamentsStore.activeTournamentId = tournamentsStore.list[0].id;
    }
    persistAndBroadcastTournaments();
    if (typeof ack === 'function') ack({ ok: true });
  });

  socket.on('tournament:save', (nextData) => {
    if (!nextData || typeof nextData !== 'object') return;
    const active = getActiveTournament();
    const targetId = nextData.id || active.id;
    const idx = tournamentsStore.list.findIndex((t) => t.id === targetId);
    const prev = idx >= 0 ? tournamentsStore.list[idx] : active;
    const uniqueSlug = ensureUniqueSlug(nextData.slug || prev.slug, prev.id, tournamentsStore.list);
    const merged = normalizeTournament({
      ...prev,
      ...nextData,
      id: prev.id,
      slug: uniqueSlug,
      config: { ...prev.config, ...(nextData.config || {}) },
      createdAt: prev.createdAt,
      updatedAt: Date.now()
    });
    if (idx >= 0) {
      tournamentsStore.list[idx] = merged;
    } else {
      tournamentsStore.list.unshift(merged);
      tournamentsStore.activeTournamentId = merged.id;
    }
    persistAndBroadcastTournaments();
  });

  // Auto-commit current live match series score directly into Group Stage / Qual / Playoff Bracket!
  socket.on('tournament:commitActiveMatch', ({ completed = true } = {}, ack) => {
    const result = syncActiveLiveScoreToTournament({ completed });
    ack?.(result);
  });

  socket.on('broadcast:resetIngame', () => {
    const cur = state.broadcast || DEFAULT_BROADCAST;
    state.broadcast = {
      ...cur,
      ingame: {
        ...DEFAULT_BROADCAST.ingame,
        mode: cur.ingame?.mode || 'custom',
        headerStyle: cur.ingame?.headerStyle || DEFAULT_BROADCAST.ingame.headerStyle,
        casterCamSlot: cur.ingame?.casterCamSlot || DEFAULT_BROADCAST.ingame.casterCamSlot,
        casters: cur.ingame?.casters || DEFAULT_BROADCAST.ingame.casters,
        showCameras: cur.ingame?.showCameras !== false,
        leftCamUrl: cur.ingame?.leftCamUrl || '',
        rightCamUrl: cur.ingame?.rightCamUrl || ''
      }
    };
    persistAndBroadcast(io);
  });

  // Real-time WebRTC Camera Signaling (slots: 'blue' | 'red' | casters | gameplay)
  socket.emit('cam:status', liveContext.run(liveSession, () =>
    cameraContext.run(socket.data.selectedTournamentId, () => buildCamStatus(socket))));

  socket.on('cam:register-sender', ({ slot, locked = true } = {}, ack) => {
    if (!CAMERA_SLOTS.includes(slot)) {
      ack?.({ ok: false, error: 'Slot kamera tidak valid.' });
      return;
    }
    if (socket.data.selectedTournamentId && !socket.data.liveSession && !SHARED_CAMERA_SLOTS.has(slot)) {
      ack?.({ ok: false, error: 'Kamera tim dan gameplay memerlukan link match tertentu.' });
      return;
    }
    const existingId = cameraSenders[slot];
    const existingAlive = Boolean(existingId && io.sockets.sockets.has(existingId));
    if (existingAlive && existingId !== socket.id && cameraLocks[slot]) {
      ack?.({
        ok: false,
        locked: true,
        error: `Slot kamera "${slot}" sedang dikunci oleh perangkat/tab lain. Buka kunci terlebih dahulu sebelum mengambil alih.`
      });
      return;
    }
    cameraSenders[slot] = socket.id;
    cameraLocks[slot] = Boolean(locked);
    emitCameraStatus(slot, socket);
    ack?.({
      ok: true,
      locked: cameraLocks[slot],
      scope: {
        tournamentId: socket.data.selectedTournamentId || null,
        matchId: socket.data.liveSession?.state.match?.activeMatchRef?.matchId || null
      }
    });
  });

  socket.on('cam:set-lock', ({ slot, locked } = {}, ack) => {
    if (!CAMERA_SLOTS.includes(slot)) return;
    if (cameraSenders[slot] !== socket.id) {
      ack?.({ ok: false, error: 'Bukan pemilik aktif slot kamera ini.' });
      return;
    }
    cameraLocks[slot] = Boolean(locked);
    emitCameraStatus(slot, socket, false);
    ack?.({ ok: true, locked: cameraLocks[slot] });
  });

  socket.on('cam:unregister-sender', ({ slot } = {}) => {
    if (!CAMERA_SLOTS.includes(slot)) return;
    if (cameraSenders[slot] === socket.id) {
      cameraSenders[slot] = null;
      cameraLocks[slot] = false;
      emitCameraStatus(slot, socket);
    }
  });

  socket.on('cam:watch', ({ slot } = {}) => {
    if (!CAMERA_SLOTS.includes(slot)) return;
    const rt = findCameraRuntimeForWatch(slot, socket);
    rt.watchers[slot].add(socket.id);
    currentCameraRuntime(slot).watchers[slot].add(socket.id);
    const senderId = rt.senders[slot];
    if (isSocketAlive(senderId) && senderId !== socket.id) {
      io.to(senderId).emit('cam:watcher-joined', { slot, watcherId: socket.id });
    }
  });

  socket.on('cam:offer', ({ to, slot, sdp } = {}) => {
    if (!CAMERA_SLOTS.includes(slot) || cameraSenders[slot] !== socket.id || !to || !sdp) return;
    const rt = currentCameraRuntime(slot);
    if (!rt.watchers[slot].has(to)) return;
    io.to(to).emit('cam:offer', { from: socket.id, slot, sdp });
  });

  socket.on('cam:answer', ({ to, slot, sdp } = {}) => {
    if (!CAMERA_SLOTS.includes(slot) || !to || !sdp) return;
    const rt = findCameraRuntimeForWatch(slot, socket);
    if (rt.senders[slot] === to && rt.watchers[slot].has(socket.id)) {
      io.to(to).emit('cam:answer', { from: socket.id, slot, sdp });
    }
  });

  socket.on('cam:ice', ({ to, slot, candidate } = {}) => {
    if (!CAMERA_SLOTS.includes(slot) || !to) return;
    const senderRt = currentCameraRuntime(slot);
    const senderToWatcher = senderRt.senders[slot] === socket.id && senderRt.watchers[slot].has(to);
    const watchRt = findCameraRuntimeForWatch(slot, socket);
    const watcherToSender = watchRt.senders[slot] === to && watchRt.watchers[slot].has(socket.id);
    if (senderToWatcher || watcherToSender) {
      io.to(to).emit('cam:ice', { from: socket.id, slot, candidate });
    }
  });

  socket.on('disconnect', () => {
    for (const rt of getAllCameraRuntimes()) {
      CAMERA_SLOTS.forEach((slot) => rt.watchers[slot].delete(socket.id));
    }
    CAMERA_SLOTS.forEach((slot) => {
      if (cameraSenders[slot] === socket.id) {
        cameraSenders[slot] = null;
        cameraLocks[slot] = false;
        emitCameraStatus(slot, socket);
      }
    });
    if (socket.data.liveSession) broadcastLivePresence();
  });
});

// Serve built frontend if dist/ exists (Cloudflare Edge Cache optimized!)
if (fs.existsSync(DIST_DIR)) {
  app.use(
    '/assets',
    express.static(path.join(DIST_DIR, 'assets'), {
      maxAge: '1y',
      immutable: true,
      setHeaders: (res) => {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    })
  );
  app.use(
    express.static(DIST_DIR, {
      index: false,
      maxAge: '1d',
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-store');
        } else {
          res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
        }
      }
    })
  );
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/heroes') || req.path.startsWith('/uploads')) {
      return next();
    }
    res.setHeader('Cache-Control', 'no-store');
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

const PORT = Number(process.env.PORT || 3000);
const HTTPS_PORT = Number(process.env.HTTPS_PORT || 3443);
let activeHttpsPort = null;

async function ensureLocalHttpsCert(ips) {
  fs.mkdirSync(CERTS_DIR, { recursive: true });
  const keyPath = path.join(CERTS_DIR, 'server.key');
  const certPath = path.join(CERTS_DIR, 'server.crt');
  const metaPath = path.join(CERTS_DIR, 'meta.json');
  const ipSignature = [...ips].sort().join(',');

  if (fs.existsSync(keyPath) && fs.existsSync(certPath) && fs.existsSync(metaPath)) {
    const meta = loadJson(metaPath, {});
    if (meta.ipSignature === ipSignature) {
      return {
        key: fs.readFileSync(keyPath, 'utf8'),
        cert: fs.readFileSync(certPath, 'utf8')
      };
    }
  }

  const altNames = [
    { type: 2, value: 'localhost' },
    { type: 7, ip: '127.0.0.1' },
    ...ips.map((ip) => ({ type: 7, ip }))
  ];
  const generateFn = selfsigned.generate || selfsigned.default?.generate;
  const notAfterDate = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
  const pems = await generateFn(
    [{ name: 'commonName', value: ips[0] || 'localhost' }],
    {
      keySize: 2048,
      notAfterDate,
      extensions: [
        { name: 'basicConstraints', cA: false },
        {
          name: 'keyUsage',
          digitalSignature: true,
          keyEncipherment: true
        },
        {
          name: 'extKeyUsage',
          serverAuth: true
        },
        {
          name: 'subjectAltName',
          altNames
        }
      ]
    }
  );

  fs.writeFileSync(keyPath, pems.private, 'utf8');
  fs.writeFileSync(certPath, pems.cert, 'utf8');
  saveJson(metaPath, { ipSignature, createdAt: Date.now() });
  return { key: pems.private, cert: pems.cert };
}

server.listen(PORT, '0.0.0.0', async () => {
  const ips = getLocalIPs();
  try {
    const creds = await ensureLocalHttpsCert(ips);
    const httpsServer = https.createServer(creds, app);
    io.attach(httpsServer);
    await new Promise((resolve, reject) => {
      httpsServer.once('error', reject);
      httpsServer.listen(HTTPS_PORT, '0.0.0.0', () => {
        activeHttpsPort = HTTPS_PORT;
        resolve();
      });
    });
  } catch (err) {
    console.warn('HTTPS lokal tidak aktif:', err.message);
  }

  console.log(`\n==================================================`);
  console.log(`  MLBB Draft Pick & OBS Server Aktif!`);
  console.log(`  Panel Operator (PC ini) : http://localhost:${PORT}/admin`);
  if (ips.length > 0) {
    console.log(`  Panel Operator (WiFi)   : http://${ips[0]}:${PORT}/admin`);
    if (activeHttpsPort) {
      console.log(`  Kamera HP / LAN (HTTPS) : https://${ips[0]}:${activeHttpsPort}/cam/audience`);
    }
  }
  console.log(`  OBS Browser Source      : http://localhost:${PORT}/overlay`);
  console.log(`==================================================\n`);
});

