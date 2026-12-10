export const CAMERA_SLOTS = [
  {
    id: 'blue',
    shortLabel: 'Tim Kiri',
    label: '1. Kamera Tim Kiri (Blue)',
    usage: 'K11 Header + Cam (Kiri)',
    accent: '#38bdf8'
  },
  {
    id: 'red',
    shortLabel: 'Tim Kanan',
    label: '2. Kamera Tim Kanan (Red)',
    usage: 'K11 Header + Cam (Kanan)',
    accent: '#f43f5e'
  },
  {
    id: 'caster1',
    shortLabel: 'Caster 1',
    label: '3. Kamera Caster 1 (Kiri)',
    usage: 'K12 UI Caster (2) — Kiri',
    accent: '#25c471'
  },
  {
    id: 'caster2',
    shortLabel: 'Caster 2',
    label: '4. Kamera Caster 2 (Kanan)',
    usage: 'K12 UI Caster (2) — Kanan',
    accent: '#2dd4bf'
  },
  {
    id: 'casterFull',
    shortLabel: 'Caster Full',
    label: '5. Kamera Caster Full (Desk)',
    usage: 'K13 Caster Full · K21 Skor + Caster',
    accent: '#60a5fa'
  },
  {
    id: 'audience',
    shortLabel: 'Penonton',
    label: '6. Kamera Penonton / Venue',
    usage: 'K14 Penonton (Crowd Cam)',
    accent: '#d4b675'
  },
  {
    id: 'breakCam',
    shortLabel: 'Jeda / Stage',
    label: '7. Kamera Jeda Skor / Stage',
    usage: 'K19 Skor Tengah · K20 Skor Kiri · K21 Skor + Caster',
    accent: '#f59e0b'
  },
  {
    id: 'draftCam',
    shortLabel: 'Latar Draft',
    label: '8. Kamera Latar Draft Pick',
    usage: 'K6 Draft Pick (Background Kamera)',
    accent: '#a78bfa'
  }
];

export const CAMERA_SLOT_MAP = Object.fromEntries(
  CAMERA_SLOTS.map((slot) => [slot.id, slot])
);

export const DEFAULT_CAMERA_SLOT_CONFIG = {
  mode: 'webrtc', // 'webrtc' | 'url' | 'obs-transparent'
  url: '',
  audioEnabled: false,
  volume: 0.85
};

export function getCameraSlotConfig(broadcast, slotId) {
  const cfg = broadcast?.cameras?.[slotId] || {};
  const legacyUrl =
    slotId === 'blue'
      ? broadcast?.ingame?.leftCamUrl || ''
      : slotId === 'red'
        ? broadcast?.ingame?.rightCamUrl || ''
        : '';

  const url = cfg.url !== undefined && cfg.url !== '' ? cfg.url : legacyUrl;
  const mode =
    cfg.mode || (url ? 'url' : DEFAULT_CAMERA_SLOT_CONFIG.mode);

  return {
    ...DEFAULT_CAMERA_SLOT_CONFIG,
    ...cfg,
    mode,
    url
  };
}
