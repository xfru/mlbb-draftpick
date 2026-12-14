/**
 * Broadcast Soundboard Engine (6 Built-in Web Audio Synth SFX + Custom Uploaded MP3 Playback)
 * Zero external asset dependencies for built-in SFX, plays instantly in OBS /overlay & Admin test.
 */
export const BUILTIN_SOUNDBOARD = [
  { id: 'airhorn', label: 'Airhorn Hype', sub: 'Klakson Esports', accent: '#f59e0b' },
  { id: 'applause', label: 'Crowd Cheer', sub: 'Tepuk Tangan', accent: '#25c471' },
  { id: 'drumroll', label: 'Drumroll', sub: 'Tegang / Undian', accent: '#38bdf8' },
  { id: 'hype-drop', label: 'Bass Hype Drop', sub: 'Momen Savage/Lord', accent: '#f43f5e' },
  { id: 'victory-fanfare', label: 'Victory Fanfare', sub: 'Selebrasi Juara', accent: '#facc15' },
  { id: 'alert-ding', label: 'Broadcast Ding', sub: 'Info / Breaking', accent: '#a78bfa' }
];

let sharedCtx = null;
function getAudioCtx() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedCtx) sharedCtx = new Ctx();
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

export function playSoundboardSfx({ sfxId = '', customUrl = '', volume = 0.85 } = {}) {
  const vol = Math.max(0, Math.min(1, Number(volume ?? 0.85)));
  if (vol <= 0) return;

  // Custom uploaded MP3/WAV/OGG playback
  if (customUrl) {
    try {
      const audio = new Audio(customUrl);
      audio.volume = vol;
      audio.play().catch(() => {});
    } catch {}
    return;
  }

  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(vol * 0.45, now);
  master.connect(ctx.destination);

  if (sfxId === 'airhorn') {
    // Classic 3-oscillator detuned brass airhorn
    const freqs = [392, 493.88, 587.33];
    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f * 0.96, now);
      osc.frequency.exponentialRampToValueAtTime(f, now + 0.06);
      osc.frequency.setValueAtTime(f, now + 0.7);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.35, now + 0.03);
      g.gain.setValueAtTime(0.32, now + 0.65);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 1.0);
    });
    return;
  }

  if (sfxId === 'applause') {
    // Filtered pink/white noise swell simulating stadium crowd cheer
    const duration = 1.8;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.sin(i / 600));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.Q.setValueAtTime(0.7, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.75, now + 0.25);
    g.gain.setValueAtTime(0.65, now + 1.1);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    noise.connect(filter);
    filter.connect(g);
    g.connect(master);
    noise.start(now);
    return;
  }

  if (sfxId === 'drumroll') {
    // Fast snare hits building up to a cymbal hit
    for (let i = 0; i < 16; i++) {
      const t = now + i * 0.075;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160 + i * 4, t);
      osc.frequency.exponentialRampToValueAtTime(75, t + 0.05);
      g.gain.setValueAtTime(0.15 + (i / 16) * 0.4, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.07);
    }
    return;
  }

  if (sfxId === 'hype-drop') {
    // Sub-bass cinematic drop impact
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.9);
    g.gain.setValueAtTime(0.9, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 1.15);
    return;
  }

  if (sfxId === 'victory-fanfare') {
    // Epic major brass chord progression (C5 -> E5 -> G5 -> C6)
    const notes = [
      { f: 523.25, t: 0, d: 0.22 },
      { f: 659.25, t: 0.18, d: 0.22 },
      { f: 783.99, t: 0.36, d: 0.25 },
      { f: 1046.5, t: 0.56, d: 0.95 }
    ];
    notes.forEach(({ f, t, d }) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + t);
      g.gain.setValueAtTime(0.001, now + t);
      g.gain.linearRampToValueAtTime(0.55, now + t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + t + d);
      osc.connect(g);
      g.connect(master);
      osc.start(now + t);
      osc.stop(now + t + d + 0.05);
    });
    return;
  }

  // Default: alert-ding (clean 2-tone broadcast chime)
  [880, 1318.5].forEach((f, idx) => {
    const t = now + idx * 0.11;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.45, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + 0.6);
  });
}
