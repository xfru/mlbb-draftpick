export const MLBB_THEME_PACKS = [
  {
    id: 'kg2-mythic-emerald',
    name: '1. KG2 Mythic Emerald',
    badge: 'Signature KG2 × MLBB',
    description:
      'Perpaduan khas KG2 Emerald & Mythic Gold dengan sayap kristal Land of Dawn, petir M-Series, dan atmosfer panggung hijau-emas.',
    template: 'kg2-arena',
    headerStyle: 'm7-lightning',
    bgColor: '#08120e',
    bgMid: '#10261d',
    bgOpacity: 95,
    accentColor: '#d6bd7c',
    secondaryColor: '#25c471',
    blueColor: '#38bdf8',
    redColor: '#f43f5e'
  },
  {
    id: 'mseries-gold-thunder',
    name: '2. M-Series Sovereign Gold',
    badge: 'World Championship',
    description:
      'Nuansa kejuaraan dunia M-Series dengan emas mahkota menyala, kilatan petir ganda, dan kontras Obsidian mewah.',
    template: 'kg2-grid',
    headerStyle: 'm7-lightning',
    bgColor: '#110c05',
    bgMid: '#2a1e0c',
    bgOpacity: 95,
    accentColor: '#f0c869',
    secondaryColor: '#d97706',
    blueColor: '#3b82f6',
    redColor: '#ef4444'
  },
  {
    id: 'mpl-immortal-clash',
    name: '3. MPL Pro Arena Clash',
    badge: 'Official Pro League',
    description:
      'Tema kontras tinggi MPL dengan energi Sanctuary Blue di kiri, Crimson Flame di kanan, dan aksen emas turnamen.',
    template: 'split-wings',
    headerStyle: 'mpl-slim',
    bgColor: '#070c18',
    bgMid: '#121d38',
    bgOpacity: 95,
    accentColor: '#f59e0b',
    secondaryColor: '#3b82f6',
    blueColor: '#2563eb',
    redColor: '#e11d48'
  },
  {
    id: 'celestial-sanctuary',
    name: '4. Celestial Lord Sanctuary',
    badge: 'Land of Dawn',
    description:
      'Atmosfer suci Lord Sanctuary di Land of Dawn dengan kristal Astral Cyan, lingkaran rune kuno, dan cahaya emas pucat.',
    template: 'golden-throne',
    headerStyle: 'arena-crest',
    bgColor: '#06131c',
    bgMid: '#0d293b',
    bgOpacity: 94,
    accentColor: '#e8cf8c',
    secondaryColor: '#06b6d4',
    blueColor: '#06b6d4',
    redColor: '#ec4899'
  },
  {
    id: 'abyssal-knockout',
    name: '5. Abyssal Knockout Finals',
    badge: 'Playoff & Grand Final',
    description:
      'Tema dramatis babak gugur dengan bara merah Abyss, emas membara, serta pilar tim kiri-kanan bergaya final MLBB.',
    template: 'side-pillars',
    headerStyle: 'kg2-editorial',
    bgColor: '#13070a',
    bgMid: '#2c1017',
    bgOpacity: 95,
    accentColor: '#eab308',
    secondaryColor: '#e11d48',
    blueColor: '#60a5fa',
    redColor: '#ef4444'
  }
];

export function getActiveThemePack(theme = {}) {
  return (
    MLBB_THEME_PACKS.find((p) => p.id === theme?.packId) ||
    MLBB_THEME_PACKS[0]
  );
}

export function resolveThemePalette(theme = {}) {
  const pack = getActiveThemePack(theme);
  return {
    pack,
    bg: theme?.bgColor || pack.bgColor || '#08120e',
    bgMid: pack.bgMid || theme?.bgColor || '#10261d',
    primary: theme?.secondaryColor || pack.secondaryColor || '#25c471',
    accent: theme?.accentColor || pack.accentColor || '#d6bd7c',
    blue: theme?.blueColor || pack.blueColor || '#38bdf8',
    red: theme?.redColor || pack.redColor || '#f43f5e'
  };
}

export function resolveBrandLogos(match = {}, tournament = null) {
  const rawTournamentLogo = match?.tournamentLogo || tournament?.logo || '';
  const tournamentLogo =
    !rawTournamentLogo || rawTournamentLogo === '/brand/kg2-main-logo.png'
      ? '/brand/kg2-tournament-logo.png'
      : rawTournamentLogo;
  const rawEsportsLogo = match?.organizerLogo || '';
  const esportsLogo =
    !rawEsportsLogo || rawEsportsLogo === '/brand/kg2-emblem.png'
      ? '/brand/kg2-esports-logo.png'
      : rawEsportsLogo;
  return { tournamentLogo, esportsLogo };
}

export const OVERLAY_TEMPLATES = [
  {
    id: 'kg2-grid',
    name: '1. KG2 Signature Grid',
    badge: 'Rekomendasi Utama',
    description:
      'Garis tepi emas tegas arsitektural & blok header Champagne Gold teks hitam ala poster Timeline KG2 Clash.'
  },
  {
    id: 'golden-throne',
    name: '2. Tahta Rim-Light',
    badge: 'Modern Luxury',
    description:
      'Kartu melengkung elegan dengan efek cahaya kilau emas (golden rim-light) di tepi atas ala poster "21 Tahta Tertinggi".'
  },
  {
    id: 'split-wings',
    name: '3. Pro Split Wings',
    badge: 'Scoreboard Atas',
    description:
      'Papan skor, timer & slot Ban berada di Bar Atas, sedangkan 10 kartu hero terbagi di 2 sayap kiri-kanan bawah.'
  },
  {
    id: 'side-pillars',
    name: '4. Side Pillars (Vertikal)',
    badge: 'Kiri - Kanan Layar',
    description:
      '5 slot pemain tersusun vertikal di pinggir kiri & kanan layar dengan area tengah sangat luas untuk kamera caster.'
  },
  {
    id: 'minimal-slim',
    name: '5. Ultra-Clean Slim Bar',
    badge: 'Super Ringkas',
    description:
      'Bar bawah berprofil tipis & ringkas (hemat ruang vertikal) sehingga area kamera atas jauh lebih lega.'
  },
  {
    id: 'kg2-arena',
    name: '6. KG2 Grand Arena',
    badge: 'Baru • Grand Final',
    description:
      'Panggung kejuaraan dengan menara skor tengah menjulang, 10 kartu hero paling tinggi + pembatas petir, dan tray Ban di bagian bawah.'
  }
];

export const COLOR_PRESETS = [
  {
    name: 'KG2 Pure Champagne Gold (Sesuai Poster)',
    bgColor: '#110d07',
    bgOpacity: 95,
    blueColor: '#e0c888',
    redColor: '#be9b5b',
    accentColor: '#d6bd7c'
  },
  {
    name: 'KG2 Gold + Aksen Tim Blue/Red Halus',
    bgColor: '#110d07',
    bgOpacity: 95,
    blueColor: '#5889b8',
    redColor: '#c45147',
    accentColor: '#d6bd7c'
  },
  {
    name: 'KG2 Tahta Amber Glow (Warm Bronze)',
    bgColor: '#140f08',
    bgOpacity: 94,
    blueColor: '#f0d58c',
    redColor: '#c98a4b',
    accentColor: '#e6c26e'
  },
  {
    name: 'Obsidian Matte Glass (Transparan Halus)',
    bgColor: '#0c0a06',
    bgOpacity: 84,
    blueColor: '#d6bd7c',
    redColor: '#a8874c',
    accentColor: '#e5cf94'
  },
  {
    name: 'MPL Classic Dark (Biru & Merah Standar)',
    bgColor: '#0b0f19',
    bgOpacity: 94,
    blueColor: '#2563eb',
    redColor: '#e11d48',
    accentColor: '#f59e0b'
  }
];

