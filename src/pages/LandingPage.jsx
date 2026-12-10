import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  Trophy,
  Swords,
  Tv,
  Users,
  Sparkles,
  Instagram,
  Youtube,
  Globe,
  Gamepad2,
  Flame,
  Crosshair,
  Shield,
  Target,
  Zap,
  Plus
} from 'lucide-react';
import { useDraft } from '../context/DraftContext.jsx';

const GAME_DIVISIONS = [
  {
    id: 'mlbb',
    name: 'Mobile Legends',
    short: 'MLBB',
    genre: 'MOBA · 5V5',
    mode: 'DRAFT PICK 5V5',
    status: 'AKTIF · KIL S1',
    accent: '#25c471',
    image: '/games/mlbb.jpg',
    bgGrad: 'linear-gradient(135deg, #0b2e1f 0%, #07130e 100%)',
    icon: Swords,
    desc: 'Liga & piala kompetitif 5v5 lengkap dengan sistem Draft Pick, Live Bracket, dan siaran langsung KG2 Esports.'
  },
  {
    id: 'ff',
    name: 'Free Fire',
    short: 'FF',
    genre: 'BATTLE ROYALE · SQUAD',
    mode: 'BOOYAH POINTS',
    status: 'DIVISI RESMI',
    accent: '#f59e0b',
    image: '/games/freefire.jpg',
    bgGrad: 'linear-gradient(135deg, #332008 0%, #120d06 100%)',
    icon: Flame,
    desc: 'Pertarungan squad cepat, perebutan poin Booyah, dan turnamen internal maupun terbuka antar pelajar.'
  },
  {
    id: 'pubgm',
    name: 'PUBG Mobile',
    short: 'PUBGM',
    genre: 'BATTLE ROYALE · SQUAD',
    mode: 'WWCD TOURNAMENT',
    status: 'DIVISI RESMI',
    accent: '#38bdf8',
    image: '/games/pubgm.jpg',
    bgGrad: 'linear-gradient(135deg, #0a2538 0%, #071017 100%)',
    icon: Crosshair,
    desc: 'Adu strategi rotasi zona, koordinasi tim, dan perburuan Winner Winner Chicken Dinner di arena KG2.'
  },
  {
    id: 'valorant',
    name: 'Valorant',
    short: 'VALO',
    genre: 'TACTICAL FPS · 5V5',
    mode: 'PLANT & DEFUSE',
    status: 'DIVISI RESMI',
    accent: '#f43f5e',
    image: '/games/valorant.jpg',
    bgGrad: 'linear-gradient(135deg, #360c18 0%, #12080b 100%)',
    icon: Target,
    desc: 'Pertarungan taktis 5v5 PC dengan koordinasi agent, eksekusi site, dan duel aim presisi tinggi.'
  },
  {
    id: 'pb',
    name: 'Point Blank',
    short: 'PB',
    genre: 'TACTICAL FPS · 5V5',
    mode: 'BOMB MISSION',
    status: 'DIVISI RESMI',
    accent: '#fb923c',
    image: '/games/pb.jpg',
    bgGrad: 'linear-gradient(135deg, #331909 0%, #120c07 100%)',
    icon: Crosshair,
    desc: 'Adu refleks klasik Bomb Mission 5v5 antar skuad FPS terbaik di panggung kompetisi KG2 Esports.'
  },
  {
    id: 'bloodstrike',
    name: 'Blood Strike',
    short: 'BS',
    genre: 'FPS BATTLE ROYALE',
    mode: 'FAST-PACED SQUAD',
    status: 'DIVISI RESMI',
    accent: '#ef4444',
    image: '/games/bloodstrike.jpg',
    bgGrad: 'linear-gradient(135deg, #360d0d 0%, #120808 100%)',
    icon: Zap,
    desc: 'Pertempuran FPS Battle Royale tempo cepat dengan mekanik striker dinamis dan aksi squad nonstop.'
  },
  {
    id: 'efootball',
    name: 'eFootball',
    short: 'EFB',
    genre: 'SPORTS · 1V1 / CO-OP',
    mode: 'COMPETITIVE MATCH',
    status: 'DIVISI RESMI',
    accent: '#d4b675',
    image: '/games/efootball.jpg',
    bgGrad: 'linear-gradient(135deg, #2b230d 0%, #100e07 100%)',
    icon: Shield,
    desc: 'Kompetisi sepak bola digital 1v1 & 2v2 untuk mempertemukan pemain konsol dan mobile terbaik SMK Karya Guna 2 Bekasi.'
  }
];

function detectTournamentGame(t) {
  const raw = String(t?.game || t?.name || '').toLowerCase();
  if (raw.includes('free fire') || /\bff\b/.test(raw)) return { id: 'ff', label: 'Free Fire' };
  if (raw.includes('pubg') || raw.includes('pubgm')) return { id: 'pubgm', label: 'PUBG Mobile' };
  if (raw.includes('valorant') || /\bvalo\b/.test(raw)) return { id: 'valorant', label: 'Valorant' };
  if (raw.includes('point blank') || /\bpb\b/.test(raw)) return { id: 'pb', label: 'Point Blank' };
  if (raw.includes('blood strike') || raw.includes('bloodstroke') || raw.includes('blood stroke')) {
    return { id: 'bloodstrike', label: 'Blood Strike' };
  }
  if (raw.includes('efootball') || raw.includes('pes') || raw.includes('fifa') || raw.includes('fc')) {
    return { id: 'efootball', label: 'eFootball' };
  }
  return { id: 'mlbb', label: 'Mobile Legends' };
}

const MULTI_GAME_WALL_ROWS = [
  [
    { code: 'VALO', title: 'Valorant', sub: 'TACTICAL FPS · 5V5', accent: '#f43f5e', img: '/games/valorant.jpg' },
    { code: 'FF', title: 'Free Fire', sub: 'BOOYAH · SQUAD', accent: '#f59e0b', img: '/games/freefire.jpg' },
    { code: 'PUBGM', title: 'PUBG Mobile', sub: 'WWCD · BATTLE ROYALE', accent: '#38bdf8', img: '/games/pubgm.jpg' },
    { code: 'BS', title: 'Blood Strike', sub: 'STRIKER · FPS ROYALE', accent: '#ef4444', img: '/games/bloodstrike.jpg' },
    { code: 'PB', title: 'Point Blank', sub: 'BOMB MISSION · 5V5', accent: '#fb923c', img: '/games/pb.jpg' },
    { code: 'EFB', title: 'eFootball', sub: 'PRO MATCH · 1V1', accent: '#d4b675', img: '/games/efootball.jpg' },
    { code: 'MLBB', title: 'Mobile Legends', sub: 'MOBA ARENA · 5V5', accent: '#25c471', img: '/games/mlbb.jpg' }
  ],
  [
    { code: 'PB', title: 'Point Blank', sub: 'CLAN WAR · FPS', accent: '#fb923c', img: '/games/pb.jpg' },
    { code: 'EFB', title: 'eFootball', sub: 'STADIUM CUP · CO-OP', accent: '#d4b675', img: '/games/efootball.jpg' },
    { code: 'VALO', title: 'Valorant', sub: 'SPIKE RUSH · AGENT', accent: '#f43f5e', img: '/games/valorant.jpg' },
    { code: 'BS', title: 'Blood Strike', sub: 'RAPID FIRE · SQUAD', accent: '#ef4444', img: '/games/bloodstrike.jpg' },
    { code: 'FF', title: 'Free Fire', sub: 'CLASH SQUAD · 4V4', accent: '#f59e0b', img: '/games/freefire.jpg' },
    { code: 'PUBGM', title: 'PUBG Mobile', sub: 'ERANGEL · MIRAMAR', accent: '#38bdf8', img: '/games/pubgm.jpg' },
    { code: 'MLBB', title: 'Mobile Legends', sub: 'KIL SEASON 1', accent: '#25c471', img: '/games/mlbb.jpg' }
  ]
];

const DEFAULT_MOSAIC_HEROES = [
  { name: 'Aamon', tag: 'INTERNAL LEAGUE', img: '/heroes/portraits/109-aamon.png', tint: '#0d3b2e' },
  { name: 'Benedetta', tag: 'MVP PICK', img: '/heroes/portraits/97-benedetta.png', tint: '#1f2937' },
  { name: 'Arlott', tag: 'EXP LANE', img: '/heroes/portraits/120-arlott.png', tint: '#143322' },
  { name: 'Aurora', tag: 'MID LANE', img: '/heroes/portraits/36-aurora.png', tint: '#1e3a5f' },
  { name: 'Beatrix', tag: 'GOLD LANE', img: '/heroes/portraits/105-beatrix.png', tint: '#3b2f16' },
  { name: 'Angela', tag: 'ROAMER', img: '/heroes/portraits/55-angela.png', tint: '#233824' },
  { name: 'Brody', tag: 'SHOWDOWN', img: '/heroes/portraits/100-brody.png', tint: '#332614' },

  { name: 'Alucard', tag: 'JUNGLER', img: '/heroes/portraits/7-alucard.png', tint: '#2a1c17' },
  { name: 'Alice', tag: 'INTERNAL CUP', img: '/heroes/portraits/4-alice.png', tint: '#3d1920' },
  { name: 'Alpha', tag: 'FIGHTER', img: '/heroes/portraits/28-alpha.png', tint: '#1c2a38' },
  { name: 'Argus', tag: 'LEGEND', img: '/heroes/portraits/45-argus.png', tint: '#133826' },
  { name: 'Aldous', tag: 'LATE GAME', img: '/heroes/portraits/64-aldous.png', tint: '#3d2e14' },
  { name: 'Atlas', tag: 'INITIATOR', img: '/heroes/portraits/93-atlas.png', tint: '#132f3d' },
  { name: 'Badang', tag: 'COMBO', img: '/heroes/portraits/77-badang.png', tint: '#3b2b12' },

  { name: 'Akai', tag: 'HEAVY SPIN', img: '/heroes/portraits/9-akai.png', tint: '#163828' },
  { name: 'Baxia', tag: 'ANTI HEAL', img: '/heroes/portraits/87-baxia.png', tint: '#2c1f16' },
  { name: 'Barats', tag: 'DINO RIDER', img: '/heroes/portraits/99-barats.png', tint: '#332915' },
  { name: 'Bane', tag: 'PUSHER', img: '/heroes/portraits/11-bane.png', tint: '#122838' },
  { name: 'Aulus', tag: 'WAR AXE', img: '/heroes/portraits/108-aulus.png', tint: '#382214' },
  { name: 'Belerick', tag: 'GUARDIAN', img: '/heroes/portraits/70-belerick.png', tint: '#143822' },
  { name: 'Balmond', tag: 'EXECUTION', img: '/heroes/portraits/2-balmond.png', tint: '#361818' }
];

const FALLBACK_LANDING = {
  brandMain: 'KG2',
  brandAccent: 'esports',
  heroPill: 'One Community',
  heroLine1Prefix: 'One',
  heroLine1Italic: 'community',
  heroLine2Italic: 'three competitions',
  heroLine2Suffix: 'on stage',
  heroSubtitle:
    'KG2 Esports SMK Karya Guna 2 Bekasi adalah rumah kompetisi multi-game — Mobile Legends, Free Fire, PUBG Mobile, Valorant, Point Blank, Blood Strike, hingga eFootball — dalam tiga panggung resmi KIC, KIL, dan KSL.',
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

function Kg2SeasonCrest({ bg = '#12a859', fg = '#ffffff', tier = 'S1', logo = '', size = 56 }) {
  return (
    <div
      className="relative flex items-center justify-center overflow-hidden shrink-0 select-none"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.24),
        backgroundColor: bg,
        border: '1px solid rgba(255,255,255,0.18)'
      }}
    >
      {tier && (
        <span
          className="absolute top-1 right-1.5 font-sans text-[9px] font-bold tracking-tight leading-none"
          style={{ color: bg === '#f4f2ec' ? '#9e8043' : fg }}
        >
          {tier}
        </span>
      )}
      <img
        src={logo || '/brand/kg2-emblem.png'}
        alt="KG2"
        className="w-[68%] h-[68%] object-contain translate-y-0.5"
        style={{
          filter:
            !logo && bg === '#f4f2ec'
              ? 'sepia(1) saturate(2.2) hue-rotate(8deg) brightness(0.78)'
              : 'brightness(1.12)'
        }}
      />
    </div>
  );
}

export default function LandingPage() {
  const navigate = useNavigate();
  const { publicTournamentsList, landingConfig, heroes, connected } = useDraft();
  const [fallbackList, setFallbackList] = useState([]);
  const [activeSlide, setActiveSlide] = useState(1);
  const [quickSearch, setQuickSearch] = useState('');
  const [selectedGameFilter, setSelectedGameFilter] = useState('all');
  const [activeGameIdx, setActiveGameIdx] = useState(0);
  const [pauseGameCycle, setPauseGameCycle] = useState(false);

  useEffect(() => {
    if (pauseGameCycle) return undefined;
    const id = setInterval(() => {
      setActiveGameIdx((prev) => (prev + 1) % GAME_DIVISIONS.length);
    }, 6000);
    return () => clearInterval(id);
  }, [pauseGameCycle]);

  const featuredGame = GAME_DIVISIONS[activeGameIdx] || GAME_DIVISIONS[0];
  const FeaturedGameIcon = featuredGame.icon;

  const cfg = useMemo(
    () => ({
      ...FALLBACK_LANDING,
      ...(landingConfig || {}),
      competitions:
        Array.isArray(landingConfig?.competitions) && landingConfig.competitions.length > 0
          ? landingConfig.competitions
          : FALLBACK_LANDING.competitions
    }),
    [landingConfig]
  );

  useEffect(() => {
    document.title = 'KG2 Esports — Website Resmi Esports SMK Karya Guna 2 Bekasi';
    fetch('/api/public/tournaments')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setFallbackList(data);
      })
      .catch(() => {});
  }, [cfg.brandMain, cfg.brandAccent, cfg.heroPill]);

  const publicTournaments = useMemo(
    () => (publicTournamentsList.length > 0 ? publicTournamentsList : fallbackList),
    [publicTournamentsList, fallbackList]
  );

  const filteredTournaments = useMemo(() => {
    if (selectedGameFilter === 'all') return publicTournaments;
    return publicTournaments.filter((t) => detectTournamentGame(t).id === selectedGameFilter);
  }, [publicTournaments, selectedGameFilter]);

  // Arrange informational competition cards (KIC, KIL, KSL) so activeSlide sits in the center glow
  const orderedCompetitions = useMemo(() => {
    const list = cfg.competitions;
    if (list.length <= 2) {
      return list.map((c, i) => ({ ...c, isCenter: i === 0 }));
    }
    const len = list.length;
    const center = ((activeSlide % len) + len) % len;
    const left = (center - 1 + len) % len;
    const right = (center + 1) % len;
    return [
      { ...list[left], isCenter: false, origIdx: left },
      { ...list[center], isCenter: true, origIdx: center },
      { ...list[right], isCenter: false, origIdx: right }
    ];
  }, [cfg.competitions, activeSlide]);

  const mosaicRows = useMemo(() => {
    const pool =
      heroes && heroes.length >= 21
        ? heroes.slice(0, 21).map((h, i) => ({
            name: h.name,
            tag: (h.roles && h.roles[0]) || 'MLBB',
            img: h.portrait || h.icon,
            tint: DEFAULT_MOSAIC_HEROES[i % DEFAULT_MOSAIC_HEROES.length].tint
          }))
        : DEFAULT_MOSAIC_HEROES;
    return [pool.slice(0, 7), pool.slice(7, 14), pool.slice(14, 21)];
  }, [heroes]);

  const handleQuickJump = (e) => {
    e.preventDefault();
    const q = quickSearch.trim().toLowerCase();
    if (!q) {
      if (publicTournaments[0]) navigate(`/t/${publicTournaments[0].slug}`);
      return;
    }
    const found = publicTournaments.find(
      (t) =>
        t.slug.toLowerCase().includes(q) ||
        (t.name || '').toLowerCase().includes(q)
    );
    if (found) {
      navigate(`/t/${found.slug}`);
    } else {
      document.getElementById('turnamen')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-[#080a09] text-[#f3f3f1] overflow-x-hidden select-none">
      {/* Top Ambient Radial Stage Light */}
      <div
        className="pointer-events-none absolute -top-36 left-1/2 -translate-x-1/2 w-[960px] h-[460px] rounded-full opacity-35 blur-3xl"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(22,168,92,0.32) 0%, rgba(202,171,104,0.16) 45%, rgba(8,10,9,0) 75%)'
        }}
      />

      {/* Delicate Background Star Dots */}
      <div className="pointer-events-none absolute inset-x-0 top-16 h-[440px] max-w-[1280px] mx-auto overflow-hidden opacity-35">
        <span className="absolute top-16 left-[18%] text-[10px] text-[#c8ab6a]">✦</span>
        <span className="absolute top-28 right-[21%] text-[9px] text-[#22c56e]">✦</span>
        <span className="absolute top-52 left-[27%] text-[8px] text-white/50">+</span>
        <span className="absolute top-44 right-[29%] text-[8px] text-white/40">+</span>
        <span className="absolute top-72 left-[14%] text-[7px] text-[#c8ab6a]/70">✦</span>
        <span className="absolute top-64 right-[14%] text-[7px] text-[#22c56e]/70">✦</span>
      </div>

      {/* 1. TOP NAVBAR */}
      <header className="relative z-20 max-w-[1200px] mx-auto px-6 sm:px-10 pt-7 pb-4 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-baseline gap-1">
          <span className="text-[19px] font-semibold tracking-[-0.03em] text-white">
            {cfg.brandMain}
          </span>
          <span className="font-editorial italic text-[21px] font-normal text-[#c8ab6a]">
            {cfg.brandAccent}
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-5 text-[12px] text-white/65">
          <a href="#beranda" className="hover:text-white transition-colors">
            Home
          </a>
          <a href="#divisi" className="hover:text-white transition-colors">
            Divisi Game
          </a>
          <a
            href="#kompetisi"
            className="px-3.5 py-1 rounded-full border border-white/20 bg-white/[0.04] text-white font-medium"
          >
            Competitions
          </a>
          <a href="#turnamen" className="hover:text-white transition-colors">
            Live Bracket
          </a>
          <a href="#partner" className="hover:text-white transition-colors">
            Partner
          </a>
        </nav>

        <div className="flex items-center gap-4 text-[12px]">
          <a
            href="#turnamen"
            className="px-4 py-1.5 border border-white/20 bg-white/[0.04] hover:bg-white/[0.1] text-white font-medium transition-colors"
          >
            Brackets
          </a>
        </div>
      </header>

      {/* 2. HERO HEADLINE */}
      <section
        id="beranda"
        className="relative z-10 max-w-[1200px] mx-auto px-6 sm:px-10 pt-10 sm:pt-16 pb-12 text-center"
      >
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border border-white/15 bg-white/[0.04] text-[11px] text-white/80 mb-6">
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: connected ? '#1db968' : '#c8ab6a' }}
          />
          {cfg.heroPill}
        </div>

        <h1 className="max-w-2xl mx-auto text-[36px] sm:text-[56px] font-normal tracking-[-0.035em] leading-[1.06] text-white">
          {cfg.heroLine1Prefix}{' '}
          <span className="font-editorial italic font-normal text-[#25c471] pr-1">
            {cfg.heroLine1Italic}
          </span>
          <br />
          <span className="font-editorial italic font-normal text-[#d4b675] pr-2">
            {cfg.heroLine2Italic}
          </span>
          {cfg.heroLine2Suffix}
        </h1>

        <p className="max-w-xl mx-auto mt-5 text-[12.5px] sm:text-[13.5px] text-white/55 leading-[1.65]">
          {cfg.heroSubtitle}
        </p>

        {/* Multi-Game Division Strip */}
        <div className="mt-7 flex items-center justify-center gap-2 flex-wrap">
          {GAME_DIVISIONS.map((g) => (
            <a
              key={g.id}
              href="#divisi"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 border border-white/12 bg-white/[0.03] hover:border-white/30 hover:bg-white/[0.07] text-[11px] font-mono uppercase tracking-wider text-white/80 transition-colors"
            >
              <span className="w-1.5 h-1.5" style={{ backgroundColor: g.accent }} />
              {g.name}
            </a>
          ))}
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-dashed border-white/15 text-[10.5px] font-mono uppercase tracking-wider text-white/45">
            <Gamepad2 className="w-3 h-3" />
            &amp; More Games
          </span>
        </div>
      </section>

      {/* 3. THREE COMPETITION EXPLAINER CARDS (KIC Internal, KIL Internal, KSL Umum) */}
      {cfg.showCompetitions !== false && (
        <section id="kompetisi" className="relative z-10 max-w-[1200px] mx-auto px-6 sm:px-10 pb-16">
          <div
            className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-6 w-[340px] h-[140px] rounded-full blur-3xl opacity-55"
            style={{
              background:
                'radial-gradient(circle, rgba(27,175,98,0.55) 0%, rgba(200,171,106,0.28) 55%, transparent 80%)'
            }}
          />

          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
            {cfg.competitions.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveSlide((prev) => (prev - 1 + cfg.competitions.length) % cfg.competitions.length)
                  }
                  aria-label="Sebelumnya"
                  className="hidden md:flex absolute -left-4 top-1/2 -translate-y-1/2 z-30 w-9 h-9 rounded-full bg-[#151917]/95 hover:bg-[#202723] border border-white/15 items-center justify-center text-white/75 hover:text-white transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveSlide((prev) => (prev + 1) % cfg.competitions.length)
                  }
                  aria-label="Berikutnya"
                  className="hidden md:flex absolute -right-4 top-1/2 -translate-y-1/2 z-30 w-9 h-9 rounded-full bg-[#151917]/95 hover:bg-[#202723] border border-white/15 items-center justify-center text-white/75 hover:text-white transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}

            {orderedCompetitions.map((card, i) => {
              const isCenter = card.isCenter;
              const isUmum = String(card.scope || '').toUpperCase() === 'UMUM';
              return (
                <div
                  key={`${card.key || i}`}
                  onClick={() => {
                    if (!isCenter && card.origIdx !== undefined) {
                      setActiveSlide(card.origIdx);
                    }
                  }}
                  className={`relative rounded-[20px] p-6 flex flex-col justify-between min-h-[296px] border transition-all duration-300 ${
                    isCenter
                      ? 'border-[#38b877]/45'
                      : 'cursor-pointer border-white/[0.08] hover:border-white/20 bg-[#0d100e]/90'
                  }`}
                  style={
                    isCenter
                      ? {
                          background:
                            'radial-gradient(120% 95% at 50% 85%, rgba(29, 138, 82, 0.42) 0%, rgba(164, 138, 78, 0.24) 42%, rgba(15, 20, 17, 0.96) 100%)'
                        }
                      : undefined
                  }
                >
                  {/* Top Row: 3 Mini Circular Icon Pills + Scope Pill (INTERNAL vs UMUM) */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="w-7 h-7 rounded-full bg-white/[0.06] border border-white/10 flex items-center justify-center text-white/70">
                        <Trophy className="w-3 h-3" />
                      </span>
                      <span className="w-7 h-7 rounded-full bg-white/[0.06] border border-white/10 flex items-center justify-center text-white/70">
                        <Swords className="w-3 h-3" />
                      </span>
                      <span className="w-7 h-7 rounded-full bg-white/[0.06] border border-white/10 flex items-center justify-center text-white/70">
                        <Tv className="w-3 h-3" />
                      </span>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider border ${
                        isUmum
                          ? 'bg-[#12a859]/20 border-[#25c471]/45 text-[#4be392]'
                          : 'bg-[#c8ab6a]/15 border-[#d4b675]/45 text-[#d4b675]'
                      }`}
                    >
                      {card.code ? `${card.code} · ` : ''}
                      {isUmum ? 'UMUM' : 'INTERNAL'}
                    </span>
                  </div>

                  {/* Center S1 Crest + Title + Scope + Description */}
                  <div className="text-center flex flex-col items-center my-4">
                    <div className="mb-3">
                      <Kg2SeasonCrest
                        bg={card.crestBg}
                        fg={card.crestFg}
                        tier={card.tierBadge}
                        logo={card.logo}
                        size={56}
                      />
                    </div>
                    <span className="inline-block px-2 py-0.5 rounded bg-white/[0.07] text-[9px] font-medium tracking-wide text-white/75 mb-1">
                      {card.gameLabel || 'Multi-Game Esports'}
                    </span>
                    <h2 className="text-[15.5px] font-medium tracking-[-0.015em] text-white">
                      {card.title}
                    </h2>
                    <div
                      className="text-[11px] mt-0.5"
                      style={{ color: isUmum ? '#4be392' : '#d4b675' }}
                    >
                      {card.handle}
                    </div>
                    <p className="text-[11.5px] text-white/60 leading-[1.6] mt-3 max-w-[260px]">
                      {card.desc}
                    </p>
                  </div>

                  {/* Bottom Row: 3 Informational Tags */}
                  <div className="flex items-center justify-center gap-1.5 flex-wrap pt-2.5 border-t border-white/[0.07]">
                    {(card.tags || []).slice(0, 3).map((tag, ti) => (
                      <span
                        key={ti}
                        className="px-2.5 py-1 rounded-full bg-black/35 border border-white/[0.08] text-[10px] text-white/75"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 3B. INTERACTIVE MULTI-GAME ESPORTS SPOTLIGHT STAGE + 7-GAME POSTER DOCK */}
      <section
        id="divisi"
        className="relative z-10 max-w-[1200px] mx-auto px-6 sm:px-10 pt-4 pb-16"
        onMouseEnter={() => setPauseGameCycle(true)}
        onMouseLeave={() => setPauseGameCycle(false)}
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#25c471]">
              [KG2] MULTI-GAME ESPORTS ECOSYSTEM
            </div>
            <h2 className="text-2xl sm:text-3xl font-normal tracking-[-0.03em] text-white mt-1">
              Cabang &amp;{' '}
              <span className="font-editorial italic text-[#d4b675]">Divisi Game</span>
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] text-white/45 mr-2">
              0{activeGameIdx + 1} / 0{GAME_DIVISIONS.length}
            </span>
            <button
              type="button"
              onClick={() =>
                setActiveGameIdx((prev) => (prev - 1 + GAME_DIVISIONS.length) % GAME_DIVISIONS.length)
              }
              aria-label="Game Sebelumnya"
              className="w-8 h-8 border border-white/15 bg-white/[0.04] hover:bg-white/[0.12] flex items-center justify-center text-white/75 hover:text-white transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveGameIdx((prev) => (prev + 1) % GAME_DIVISIONS.length)}
              aria-label="Game Berikutnya"
              className="w-8 h-8 border border-white/15 bg-white/[0.04] hover:bg-white/[0.12] flex items-center justify-center text-white/75 hover:text-white transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* GIANT CINEMATIC FEATURED GAME SPOTLIGHT STAGE */}
        <div
          key={featuredGame.id}
          className="relative w-full min-h-[380px] sm:min-h-[430px] overflow-hidden border border-white/[0.12] bg-[#0a0d0b] flex items-end sm:items-center animate-scene-enter"
        >
          {/* Full-Bleed Animated HD Key Art */}
          <img
            src={featuredGame.image}
            alt={featuredGame.name}
            className="absolute inset-0 w-full h-full object-cover object-center animate-ken-burns"
          />

          {/* Cinematic Left-to-Right Editorial Mask + Subtle Accent Glow */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(95deg, rgba(6,9,8,0.96) 0%, rgba(6,9,8,0.84) 44%, rgba(6,9,8,0.32) 76%, rgba(6,9,8,0.18) 100%), linear-gradient(180deg, rgba(6,9,8,0.22) 0%, transparent 35%, rgba(6,9,8,0.92) 100%)'
            }}
          />
          <div
            className="pointer-events-none absolute -left-24 -bottom-24 w-[420px] h-[420px] rounded-full blur-[110px] opacity-30"
            style={{ backgroundColor: featuredGame.accent }}
          />

          {/* Subtle Giant Monogram Watermark on Far Right */}
          <div className="pointer-events-none hidden md:block absolute right-8 bottom-4 font-display text-[140px] font-black uppercase leading-none text-white/[0.06] select-none">
            {featuredGame.short}
          </div>

          {/* Spotlight Content (Left Editorial Column) */}
          <div className="relative z-10 w-full max-w-[580px] p-7 sm:p-11 space-y-4">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-mono font-extrabold uppercase tracking-[0.18em] bg-black/70 border"
                style={{ color: featuredGame.accent, borderColor: `${featuredGame.accent}66` }}
              >
                <FeaturedGameIcon className="w-3.5 h-3.5" />
                {featuredGame.status}
              </span>
              <span className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.18em] bg-white/[0.07] text-white/80">
                {featuredGame.genre}
              </span>
            </div>

            <h3 className="font-display text-[44px] sm:text-[62px] font-black uppercase tracking-[0.02em] leading-[0.9] text-white drop-shadow-[0_6px_22px_rgba(0,0,0,0.8)]">
              {featuredGame.name}
            </h3>

            <p className="text-[13px] sm:text-[14px] text-white/75 leading-[1.65] max-w-md">
              {featuredGame.desc}
            </p>

            <div className="flex items-center gap-2 flex-wrap pt-1">
              <span className="px-3 py-1 bg-black/60 border border-white/12 font-mono text-[10px] uppercase tracking-wider text-white/80">
                {featuredGame.mode}
              </span>
              <span className="px-3 py-1 bg-black/60 border border-white/12 font-mono text-[10px] uppercase tracking-wider text-white/70">
                INTERNAL &amp; UMUM
              </span>
              <span className="px-3 py-1 bg-black/60 border border-white/12 font-mono text-[10px] uppercase tracking-wider text-white/70">
                KG2 ESPORTS
              </span>
            </div>

            <div className="pt-2 flex items-center gap-3 flex-wrap">
              <a
                href="#turnamen"
                onClick={() => setSelectedGameFilter(featuredGame.id)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#060908] transition-transform hover:scale-[1.02]"
                style={{ backgroundColor: featuredGame.accent }}
              >
                Lihat Turnamen {featuredGame.short}
                <ArrowUpRight className="w-4 h-4" />
              </a>
              <a
                href="#partner"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white/80 hover:text-white border border-white/20 bg-black/45 hover:bg-black/70 transition-colors"
              >
                Daftar / Usulkan Divisi
              </a>
            </div>
          </div>
        </div>

        {/* 7-GAME INTERACTIVE VISUAL POSTER DOCK */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 mt-3">
          {GAME_DIVISIONS.map((g, idx) => {
            const isActive = idx === activeGameIdx;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setActiveGameIdx(idx)}
                className={`group relative h-[126px] overflow-hidden text-left border transition-all duration-300 ${
                  isActive
                    ? 'scale-[1.02] shadow-2xl'
                    : 'border-white/[0.08] opacity-65 hover:opacity-100 hover:border-white/25'
                }`}
                style={{
                  borderColor: isActive ? g.accent : undefined,
                  boxShadow: isActive ? `0 8px 28px ${g.accent}33` : undefined
                }}
              >
                <img
                  src={g.image}
                  alt={g.name}
                  loading="lazy"
                  className="w-full h-full object-cover object-center group-hover:scale-108 transition-transform duration-500"
                />
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: isActive
                      ? 'linear-gradient(180deg, rgba(6,9,8,0.12) 0%, rgba(6,9,8,0.45) 55%, rgba(6,9,8,0.95) 100%)'
                      : 'linear-gradient(180deg, rgba(6,9,8,0.28) 0%, rgba(6,9,8,0.6) 55%, rgba(6,9,8,0.96) 100%)'
                  }}
                />
                <div className="absolute inset-x-0 bottom-0 p-2.5 z-10">
                  <div
                    className="font-mono text-[9px] font-extrabold uppercase tracking-[0.18em]"
                    style={{ color: isActive ? g.accent : 'rgba(255,255,255,0.55)' }}
                  >
                    {g.short}
                  </div>
                  <div className="text-[12.5px] font-semibold text-white leading-tight truncate mt-0.5">
                    {g.name}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. SLEEK SINGLE-LINE CONTINUOUS MULTI-GAME TICKER RIBBON */}
      {cfg.showGallery !== false && (
        <section
          id="tentang"
          className="relative w-full py-4 overflow-hidden border-y border-white/[0.07] bg-[#060907]"
          aria-label="KG2 Multi-Game Esports Ticker"
        >
          <div className="pointer-events-none absolute inset-y-0 left-0 w-24 sm:w-44 z-20 bg-gradient-to-r from-[#060907] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-24 sm:w-44 z-20 bg-gradient-to-l from-[#060907] to-transparent" />

          <div className="flex items-center gap-10 whitespace-nowrap animate-broadcast-ticker">
            {[...GAME_DIVISIONS, ...GAME_DIVISIONS, ...GAME_DIVISIONS].map((g, idx) => (
              <div key={`${g.id}-${idx}`} className="inline-flex items-center gap-4">
                <span className="w-1.5 h-1.5" style={{ backgroundColor: g.accent }} />
                <span className="font-display text-[20px] font-black uppercase tracking-[0.08em] text-white/85">
                  {g.name}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/40">
                  {g.genre}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5. TURNAMEN BERJALAN & LINK BRACKET */}
      {cfg.showTournaments !== false && (
        <section
          id="turnamen"
          className="relative z-10 max-w-[1200px] mx-auto px-6 sm:px-10 pt-16 pb-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#25c471]">
                {cfg.tournamentsEyebrow}
              </div>
              <h2 className="text-2xl sm:text-3xl font-normal tracking-[-0.03em] text-white mt-1">
                {cfg.tournamentsTitle}{' '}
                <span className="font-editorial italic text-[#d4b675]">
                  {cfg.tournamentsTitleItalic}
                </span>
              </h2>
            </div>
            <span className="text-xs text-white/45 max-w-sm sm:text-right">
              {cfg.tournamentsSubtitle}
            </span>
          </div>

          {/* Game Filter Bar */}
          <div className="flex items-center gap-2 flex-wrap mb-5">
            {[
              { id: 'all', label: 'Semua Game' },
              ...GAME_DIVISIONS.map((g) => ({ id: g.id, label: g.name }))
            ].map((f) => {
              const active = selectedGameFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedGameFilter(f.id)}
                  className={`px-3.5 py-1.5 text-[11px] font-mono uppercase tracking-wider border transition-colors ${
                    active
                      ? 'bg-[#25c471] text-[#070a08] border-[#25c471] font-bold'
                      : 'bg-white/[0.03] text-white/65 border-white/12 hover:border-white/30 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          {filteredTournaments.length === 0 ? (
            <div className="rounded-[18px] bg-[#0f1311] border border-white/[0.08] py-14 text-center space-y-2">
              <Trophy className="w-6 h-6 text-[#d4b675] mx-auto" />
              <div className="text-sm text-white">
                {selectedGameFilter === 'all'
                  ? 'Belum ada turnamen publik yang sedang berjalan'
                  : 'Belum ada turnamen aktif untuk cabang game ini'}
              </div>
              <p className="text-xs text-white/45">
                {selectedGameFilter === 'all'
                  ? 'Link bracket akan otomatis tampil di sini saat turnamen dipublikasikan.'
                  : 'Pantau terus jadwal terbaru KG2 Esports atau pilih tab "Semua Game".'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTournaments.map((t, idx) => {
                const gameMeta = detectTournamentGame(t);
                const crestPalette =
                  idx % 3 === 0
                    ? { bg: '#c8ab6a', fg: '#ffffff' }
                    : idx % 3 === 1
                      ? { bg: '#12a859', fg: '#ffffff' }
                      : { bg: '#f4f2ec', fg: '#c5a663' };
                const pct =
                  t.totalMatches > 0
                    ? Math.round((t.completedMatches / t.totalMatches) * 100)
                    : 0;

                return (
                  <Link
                    key={t.id || t.slug}
                    to={`/t/${t.slug}`}
                    className="group rounded-[16px] bg-[#101512] hover:bg-[#151c18] border border-white/[0.08] hover:border-[#c8ab6a]/45 p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <Kg2SeasonCrest
                        bg={crestPalette.bg}
                        fg={crestPalette.fg}
                        tier="S1"
                        size={48}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 bg-white/[0.07] text-[9.5px] font-medium text-white/80">
                            {gameMeta.label}
                          </span>
                          {t.isOnStream && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#12a859]/20 border border-[#25c471]/40 text-[9.5px] text-[#4be392]">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#25c471]" />
                              ON STREAM
                            </span>
                          )}
                          <span className="text-[10px] font-mono uppercase text-[#c8ab6a]">
                            {t.status === 'completed' ? 'SELESAI' : 'BERLANGSUNG'}
                          </span>
                        </div>
                        <h3 className="text-base sm:text-lg font-medium tracking-[-0.02em] text-white group-hover:text-[#d4b675] transition-colors truncate mt-0.5">
                          {t.name}
                        </h3>
                        <div className="text-[11px] text-white/45 font-mono truncate">
                          {window.location.origin}/t/{t.slug}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-5 shrink-0">
                      <div className="text-left sm:text-right">
                        <div className="text-xs text-white/80 inline-flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-[#25c471]" />
                          {t.teamCount} Tim ·{' '}
                          {t.enableGroupStage && t.groupCount > 0
                            ? `${t.groupCount} Grup`
                            : 'Playoff'}
                        </div>
                        {t.totalMatches > 0 && (
                          <div className="text-[11px] text-white/45 mt-0.5">
                            {t.completedMatches}/{t.totalMatches} Match ({pct}%)
                          </div>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/[0.07] group-hover:bg-white text-xs font-medium text-white group-hover:text-[#0a0d0b] border border-white/15 transition-colors">
                        Lihat Bracket
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 6. CALL SPONSOR & PARTNER / JOIN THE COMMUNITY */}
      {cfg.showPartnerSection !== false && (
        <section
          id="partner"
          className="relative z-10 max-w-[1200px] mx-auto px-6 sm:px-10 pt-16 pb-16"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
            <div className="md:col-span-5 space-y-6">
              <div className="text-xs text-white/60">
                <span className="text-white/35 font-mono mr-1.5">[kg2]</span>
                {cfg.partnerEyebrow}
              </div>

              <div className="relative w-32 h-32 flex items-center justify-center">
                <svg
                  viewBox="0 0 120 120"
                  className="w-full h-full animate-ring-spin opacity-70"
                >
                  <defs>
                    <path
                      id="kg2CircleText"
                      d="M 60, 60 m -44, 0 a 44,44 0 1,1 88,0 a 44,44 0 1,1 -88,0"
                    />
                  </defs>
                  <circle
                    cx="60"
                    cy="60"
                    r="54"
                    fill="none"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="1"
                  />
                  <text
                    fill="rgba(255,255,255,0.55)"
                    fontSize="7.4"
                    letterSpacing="2.1"
                  >
                    <textPath href="#kg2CircleText">{cfg.partnerSealText}</textPath>
                  </text>
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="font-editorial italic text-2xl text-[#d4b675]">
                    {String(cfg.brandMain || 'kg2').toLowerCase()}
                  </span>
                </div>
              </div>
            </div>

            <div className="md:col-span-7 md:text-right space-y-3">
              <div className="inline-flex items-center gap-2 text-sm text-white/45">
                <span className="relative inline-block px-3 py-0.5 text-xs font-semibold text-[#25c471]">
                  {cfg.partnerBadge}
                  <svg
                    viewBox="0 0 120 36"
                    className="pointer-events-none absolute -inset-x-1 -inset-y-1 w-[calc(100%+8px)] h-[calc(100%+8px)]"
                    fill="none"
                  >
                    <ellipse
                      cx="60"
                      cy="18"
                      rx="56"
                      ry="14"
                      stroke="#d4b675"
                      strokeWidth="1.4"
                      transform="rotate(-4 60 18)"
                    />
                  </svg>
                </span>
                <span>· Let&apos;s start</span>
              </div>

              <h2 className="text-[40px] sm:text-[56px] font-normal tracking-[-0.035em] leading-[1.03] text-white">
                {cfg.partnerTitleLine1}
                <br />
                <span className="font-editorial italic text-[#c8ab6a]">
                  {cfg.partnerTitleItalic}
                </span>
              </h2>

              <div className="pt-3 flex md:justify-end">
                <a
                  href={cfg.partnerCtaUrl || '#turnamen'}
                  target={
                    String(cfg.partnerCtaUrl || '').startsWith('http')
                      ? '_blank'
                      : undefined
                  }
                  rel="noreferrer"
                  className="group inline-flex items-center gap-2.5 text-xs text-white/85 hover:text-white"
                >
                  <span className="underline underline-offset-4 decoration-white/40 group-hover:decoration-white">
                    {cfg.partnerCtaText}
                  </span>
                  <span className="w-6 h-6 rounded-full bg-white text-[#0a0d0b] flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 7. FOOTER */}
      <footer className="relative z-10 max-w-[1200px] mx-auto px-6 sm:px-10 pb-14 space-y-4">
        <div
          className="pointer-events-none fixed bottom-0 left-0 w-[420px] h-[220px] rounded-full blur-3xl opacity-25 -z-10"
          style={{ background: 'radial-gradient(circle, #12a859 0%, transparent 70%)' }}
        />
        <div
          className="pointer-events-none fixed bottom-0 right-0 w-[460px] h-[220px] rounded-full blur-3xl opacity-25 -z-10"
          style={{ background: 'radial-gradient(circle, #c8ab6a 0%, transparent 70%)' }}
        />

        <div className="flex items-center justify-between text-[10.5px] text-white/40 pb-2 border-b border-white/[0.08]">
          <span>{cfg.footerLeftNote}</span>
          <span>{cfg.footerRightNote}</span>
        </div>

        <div className="relative grid grid-cols-1 md:grid-cols-12 gap-5 pt-2">
          <div className="relative overflow-hidden md:col-span-7 rounded-[20px] bg-[#0e1210]/95 border border-white/[0.08] p-7 min-h-[230px] flex flex-col justify-between">
            <div className="pointer-events-none select-none absolute -bottom-10 left-1/2 -translate-x-1/3 font-editorial italic text-[180px] leading-none text-white/[0.03]">
              {String(cfg.brandMain || 'kg2').toLowerCase()}
            </div>

            <div className="relative z-10 space-y-2.5 max-w-xs">
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-semibold tracking-[-0.03em] text-white">
                  {cfg.brandMain}
                </span>
                <span className="font-editorial italic text-2xl text-[#c8ab6a]">
                  {cfg.brandAccent}
                </span>
              </div>
              <p className="text-[11.5px] text-white/50 leading-[1.6]">
                {cfg.footerDescription}
              </p>
            </div>

            <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-8">
              <span className="text-[10.5px] text-white/40">
                {cfg.footerCopyright}
              </span>

              <div className="flex flex-col sm:items-end gap-1.5 text-[10.5px]">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <a
                    href="#beranda"
                    className="px-3 py-1 rounded-full border border-white/15 bg-white/[0.03] hover:bg-white/[0.09] text-white/75"
                  >
                    Home
                  </a>
                  <a
                    href="#kompetisi"
                    className="px-3 py-1 rounded-full border border-white/15 bg-white/[0.03] hover:bg-white/[0.09] text-white/75"
                  >
                    Competitions
                  </a>
                  <a
                    href="#partner"
                    className="px-3 py-1 rounded-full border border-white/15 bg-white/[0.03] hover:bg-white/[0.09] text-white/75"
                  >
                    Partner
                  </a>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <a
                    href="#turnamen"
                    className="px-3 py-1 border border-white/15 bg-white/[0.03] hover:bg-white/[0.09] text-white/75"
                  >
                    Live Brackets
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="md:col-span-5 rounded-[20px] bg-[#111613]/95 border border-white/[0.08] p-7 min-h-[230px] flex flex-col justify-between">
            <div className="space-y-4">
              <h3 className="text-[15px] font-normal leading-snug text-white/90">
                Explore the Arena
                <br />
                of {cfg.brandMain} {cfg.brandAccent}
              </h3>
              <div className="flex items-center gap-2">
                <a
                  href={cfg.socialWebsite || '#turnamen'}
                  target={String(cfg.socialWebsite || '').startsWith('http') ? '_blank' : undefined}
                  rel="noreferrer"
                  aria-label="Website"
                  className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 flex items-center justify-center text-white/75"
                >
                  <Globe className="w-3.5 h-3.5" />
                </a>
                <a
                  href={cfg.socialInstagram || '#'}
                  target={String(cfg.socialInstagram || '').startsWith('http') ? '_blank' : undefined}
                  rel="noreferrer"
                  aria-label="Instagram"
                  className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 flex items-center justify-center text-white/75"
                >
                  <Instagram className="w-3.5 h-3.5" />
                </a>
                <a
                  href={cfg.socialYoutube || '#'}
                  target={String(cfg.socialYoutube || '').startsWith('http') ? '_blank' : undefined}
                  rel="noreferrer"
                  aria-label="YouTube"
                  className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 flex items-center justify-center text-white/75"
                >
                  <Youtube className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <form onSubmit={handleQuickJump} className="space-y-2 pt-6">
              <div className="text-[10.5px] text-white/65 flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-[#d4b675]" />
                Quick Bracket Lookup
              </div>
              <div className="relative flex items-center">
                <input
                  type="text"
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                  placeholder="Cari nama turnamen (misal: league / cup)..."
                  className="w-full pl-3.5 pr-10 py-2 rounded-full bg-black/45 border border-white/15 text-[11.5px] text-white placeholder:text-white/35 focus:outline-none focus:border-[#c8ab6a]"
                />
                <button
                  type="submit"
                  aria-label="Buka Bracket"
                  className="absolute right-1.5 w-6 h-6 rounded-full bg-white hover:bg-[#d4b675] text-[#0a0d0b] flex items-center justify-center transition-colors"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="text-[10px] text-white/35">
                Terhubung langsung ke sistem{' '}
                <a href="#turnamen" className="underline text-white/60 hover:text-white">
                  Live Bracket KG2
                </a>
              </div>
            </form>
          </div>
        </div>
      </footer>
    </div>
  );
}
