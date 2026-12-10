// Mobile Legends: Bang Bang (MLBB) Style Broadcast Sound Effects Engine
// Uses rich multi-layered Web Audio API synthesis + optional custom MP3/WAV overrides

let audioCtx = null;
let unlockBound = false;

function bindAutoUnlock() {
  if (unlockBound || typeof window === 'undefined') return;
  unlockBound = true;
  const unlock = () => {
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}

function getCtx() {
  if (typeof window === 'undefined') return null;
  bindAutoUnlock();
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function createNoiseBuffer(ctx, duration = 0.8) {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function playBroadcastSfx(
  type,
  { enabled = true, volume = 0.75, customUrls = null } = {}
) {
  if (!enabled || volume <= 0.01) return;

  // If user uploaded a custom MP3/WAV for this SFX type, play it directly
  const customUrl = customUrls?.[type];
  if (customUrl) {
    try {
      const audio = new Audio(customUrl);
      audio.volume = Math.max(0, Math.min(1, volume));
      audio.play().catch(() => {});
      return;
    } catch {}
  }

  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(Math.max(0, Math.min(1, volume)), now);
  master.connect(ctx.destination);

  if (type === 'pick') {
    // MLBB Hero Lock-In: Metallic blade shimmer + crystalline fifth chime + deep taiko thud
    // 1. Punchy orchestral impact thud
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(165, now);
    sub.frequency.exponentialRampToValueAtTime(44, now + 0.34);
    subGain.gain.setValueAtTime(0.9, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    sub.connect(subGain);
    subGain.connect(master);
    sub.start(now);
    sub.stop(now + 0.44);

    // 2. Sharp metallic sword/blade ring sweep
    const blade = ctx.createBufferSource();
    blade.buffer = createNoiseBuffer(ctx, 0.32);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 6.5;
    bp.frequency.setValueAtTime(2400, now);
    bp.frequency.exponentialRampToValueAtTime(5200, now + 0.16);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.42, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    blade.connect(bp);
    bp.connect(bg);
    bg.connect(master);
    blade.start(now);

    // 3. Crystalline MLBB heroic lock chord (E5 -> B5 -> E6 -> G#6)
    [659.25, 987.77, 1318.51, 1661.22].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i < 2 ? 'triangle' : 'sine';
      const start = now + i * 0.025;
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.22 / (i * 0.6 + 1), start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.72);
      osc.connect(g);
      g.connect(master);
      osc.start(start);
      osc.stop(start + 0.75);
    });
    return;
  }

  if (type === 'ban') {
    // MLBB Ban Hammer / Iron Lock Shatter: Heavy slam + dark descending brass + metallic shatter
    const slam = ctx.createOscillator();
    const sg = ctx.createGain();
    slam.type = 'sawtooth';
    slam.frequency.setValueAtTime(135, now);
    slam.frequency.exponentialRampToValueAtTime(38, now + 0.36);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(750, now);
    lp.frequency.exponentialRampToValueAtTime(110, now + 0.38);

    sg.gain.setValueAtTime(0.82, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    slam.connect(lp);
    lp.connect(sg);
    sg.connect(master);
    slam.start(now);
    slam.stop(now + 0.45);

    // Ominous descending tritone clang (F#4 -> C4)
    [369.99, 261.63].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      const lp2 = ctx.createBiquadFilter();
      lp2.type = 'lowpass';
      lp2.frequency.setValueAtTime(1100, now);
      osc.frequency.setValueAtTime(f, now + idx * 0.045);
      g.gain.setValueAtTime(0.14, now + idx * 0.045);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.32);
      osc.connect(lp2);
      lp2.connect(g);
      g.connect(master);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.34);
    });

    // Metallic slash / shatter burst
    const shatter = ctx.createBufferSource();
    shatter.buffer = createNoiseBuffer(ctx, 0.25);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1900, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.45, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    shatter.connect(hp);
    hp.connect(ng);
    ng.connect(master);
    shatter.start(now);
    return;
  }

  if (type === 'swap') {
    // MLBB Hero Swap: Crisp sparkling ascending arpeggio + airy whoosh
    [587.33, 880, 1174.66, 1567.98].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.28);
    });
    return;
  }

  if (type === 'phase') {
    // MLBB Draft Phase Transition: Double War Drum + Epic Arena Brass Horn
    [0, 0.14].forEach((offset, hit) => {
      const drum = ctx.createOscillator();
      const dg = ctx.createGain();
      drum.type = 'sine';
      drum.frequency.setValueAtTime(hit === 0 ? 115 : 140, now + offset);
      drum.frequency.exponentialRampToValueAtTime(42, now + offset + 0.28);
      dg.gain.setValueAtTime(hit === 0 ? 0.65 : 0.9, now + offset);
      dg.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.34);
      drum.connect(dg);
      dg.connect(master);
      drum.start(now + offset);
      drum.stop(now + offset + 0.36);
    });

    // Brass fifth horn chord (D4 + A4 + D5)
    [293.66, 440, 587.33].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(1600, now + 0.12);
      filt.frequency.exponentialRampToValueAtTime(480, now + 1.05);
      osc.frequency.setValueAtTime(freq, now + 0.12);
      g.gain.setValueAtTime(0.001, now + 0.12);
      g.gain.linearRampToValueAtTime(0.2 / (idx * 0.5 + 1), now + 0.2);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
      osc.connect(filt);
      filt.connect(g);
      g.connect(master);
      osc.start(now + 0.12);
      osc.stop(now + 1.12);
    });
    return;
  }

  if (type === 'stinger') {
    // MLBB Esports Stinger: High-velocity blade whoosh + midpoint bass boom + golden shimmer
    const noise = ctx.createBufferSource();
    noise.buffer = createNoiseBuffer(ctx, 1.05);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.2;
    bp.frequency.setValueAtTime(180, now);
    bp.frequency.exponentialRampToValueAtTime(3400, now + 0.38);
    bp.frequency.exponentialRampToValueAtTime(260, now + 0.98);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.01, now);
    ng.gain.linearRampToValueAtTime(0.75, now + 0.36);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(master);
    noise.start(now);

    // Midpoint impact boom at 0.36s
    const drop = ctx.createOscillator();
    const dg = ctx.createGain();
    drop.type = 'sine';
    drop.frequency.setValueAtTime(150, now + 0.34);
    drop.frequency.exponentialRampToValueAtTime(36, now + 0.92);
    dg.gain.setValueAtTime(0.001, now + 0.33);
    dg.gain.linearRampToValueAtTime(0.95, now + 0.37);
    dg.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    drop.connect(dg);
    dg.connect(master);
    drop.start(now + 0.33);
    drop.stop(now + 0.96);

    // Golden shimmer chime at midpoint
    [880, 1318.51].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + 0.36);
      g.gain.setValueAtTime(0.16 / (i + 1), now + 0.36);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.96);
      osc.connect(g);
      g.connect(master);
      osc.start(now + 0.36);
      osc.stop(now + 0.98);
    });
    return;
  }

  if (type === 'tick') {
    // MLBB Final 5 Seconds Countdown: Sharp metallic tick + low tension heartbeat
    const tick = ctx.createOscillator();
    const tg = ctx.createGain();
    tick.type = 'triangle';
    tick.frequency.setValueAtTime(1320, now);
    tick.frequency.exponentialRampToValueAtTime(880, now + 0.06);
    tg.gain.setValueAtTime(0.28, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    tick.connect(tg);
    tg.connect(master);
    tick.start(now);
    tick.stop(now + 0.09);

    const pulse = ctx.createOscillator();
    const pg = ctx.createGain();
    pulse.type = 'sine';
    pulse.frequency.setValueAtTime(92, now);
    pulse.frequency.exponentialRampToValueAtTime(48, now + 0.14);
    pg.gain.setValueAtTime(0.45, now);
    pg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    pulse.connect(pg);
    pg.connect(master);
    pulse.start(now);
    pulse.stop(now + 0.17);
  }
}
