/**
 * Real-Time Broadcast Audio DSP Chain (Web Audio API)
 * Processes raw microphone input BEFORE sending over WebRTC to OBS:
 *   Mic -> High-Pass Filter -> De-Mud EQ -> Voice Presence EQ
 *       -> Auto Noise Gate -> Broadcast Compressor/Limiter -> Preamp Gain / Mute
 *       -> WebRTC Destination (+ optional Headphone Self-Monitor)
 */

export const AUDIO_PRESETS = {
  'caster-pro': {
    id: 'caster-pro',
    label: 'Caster Pro',
    desc: 'Jernih, vokal tebal, anti-pecah saat teriak',
    hpfHz: 100,
    deMudDb: -2.5,
    clarityDb: 3.5,
    gateThreshold: 6, // 0..50 (gentle so normal voices are never muted)
    compressor: true,
    gainPct: 125
  },
  'noisy-room': {
    id: 'noisy-room',
    label: 'Ruangan Ramai',
    desc: 'Potong bising aula, kipas, AC & penonton',
    hpfHz: 135,
    deMudDb: -3.5,
    clarityDb: 4.0,
    gateThreshold: 18,
    compressor: true,
    gainPct: 135
  },
  'webcam-boost': {
    id: 'webcam-boost',
    label: 'Boost Mic Pelan',
    desc: 'Untuk mic webcam / HP yang suaranya kecil',
    hpfHz: 95,
    deMudDb: -2.0,
    clarityDb: 4.5,
    gateThreshold: 6,
    compressor: true,
    gainPct: 185
  },
  'venue-natural': {
    id: 'venue-natural',
    label: 'Venue Natural',
    desc: 'Tanpa noise gate — cocok untuk suara penonton',
    hpfHz: 80,
    deMudDb: 0,
    clarityDb: 1.0,
    gateThreshold: 0,
    compressor: true,
    gainPct: 110
  },
  raw: {
    id: 'raw',
    label: 'Original (Raw)',
    desc: 'Tanpa pemrosesan DSP',
    hpfHz: 20,
    deMudDb: 0,
    clarityDb: 0,
    gateThreshold: 0,
    compressor: false,
    gainPct: 100
  }
};

export function createBroadcastAudioChain(rawStream, initialOpts = {}, onMeter) {
  const audioTracks = rawStream?.getAudioTracks?.() || [];
  if (audioTracks.length === 0) return null;

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx({ latencyHint: 'interactive' });
  const ensureResumed = () => {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  };
  ensureResumed();
  window.addEventListener('pointerdown', ensureResumed, { passive: true });
  window.addEventListener('touchstart', ensureResumed, { passive: true });
  window.addEventListener('keydown', ensureResumed, { passive: true });

  const source = ctx.createMediaStreamSource(new MediaStream([audioTracks[0]]));

  // 1. High-Pass Filter (cuts low-frequency rumble, AC, desk thumps, wind)
  const hpf = ctx.createBiquadFilter();
  hpf.type = 'highpass';
  hpf.Q.value = 0.707;

  // 2. De-Mud EQ (gentle 300Hz cut removes boxy/muffled indoor tone)
  const deMud = ctx.createBiquadFilter();
  deMud.type = 'peaking';
  deMud.frequency.value = 300;
  deMud.Q.value = 1.1;

  // 3. Voice Clarity Presence EQ (3.2kHz lift makes caster speech cut through game SFX)
  const clarity = ctx.createBiquadFilter();
  clarity.type = 'peaking';
  clarity.frequency.value = 3200;
  clarity.Q.value = 1.0;

  // 4. Pre-Gate Analyser (reads raw voice energy for accurate Noise Gate)
  const gateAnalyser = ctx.createAnalyser();
  gateAnalyser.fftSize = 256;

  // 5. Noise Gate Gain Node
  const gateGain = ctx.createGain();
  gateGain.gain.value = 1;

  // 6. Broadcast Dynamics Compressor + Anti-Clipping Limiter
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -18;
  compressor.knee.value = 12;
  compressor.ratio.value = 6;
  compressor.attack.value = 0.004;
  compressor.release.value = 0.14;

  // 7. Master Preamp Gain + Instant Mute
  const masterGain = ctx.createGain();
  masterGain.gain.value = 1;

  // 8. Post-Processing VU Meter Analyser
  const postAnalyser = ctx.createAnalyser();
  postAnalyser.fftSize = 256;

  // 9. WebRTC Outbound Destination
  const dest = ctx.createMediaStreamDestination();

  // 10. Optional Local Headphone Self-Monitor
  const monitorGain = ctx.createGain();
  monitorGain.gain.value = 0;

  // Connect graph
  source.connect(hpf);
  hpf.connect(deMud);
  deMud.connect(clarity);
  clarity.connect(gateAnalyser);
  clarity.connect(gateGain);
  gateGain.connect(compressor);
  compressor.connect(masterGain);
  masterGain.connect(postAnalyser);
  masterGain.connect(dest);
  masterGain.connect(monitorGain);
  monitorGain.connect(ctx.destination);

  let opts = {
    ...AUDIO_PRESETS['caster-pro'],
    muted: false,
    monitor: false,
    ...initialOpts
  };

  const applyParams = () => {
    const now = ctx.currentTime;
    hpf.frequency.setTargetAtTime(Math.max(20, Number(opts.hpfHz) || 100), now, 0.02);
    deMud.gain.setTargetAtTime(Number(opts.deMudDb) || 0, now, 0.02);
    clarity.gain.setTargetAtTime(Number(opts.clarityDb) || 0, now, 0.02);

    if (opts.compressor) {
      compressor.threshold.setTargetAtTime(-18, now, 0.02);
      compressor.ratio.setTargetAtTime(6, now, 0.02);
    } else {
      compressor.threshold.setTargetAtTime(0, now, 0.02);
      compressor.ratio.setTargetAtTime(1, now, 0.02);
    }

    const gainVal = opts.muted ? 0 : Math.max(0.2, Math.min(2.6, (Number(opts.gainPct) || 100) / 100));
    masterGain.gain.setTargetAtTime(gainVal, now, 0.015);
    monitorGain.gain.setTargetAtTime(opts.monitor && !opts.muted ? 0.85 : 0, now, 0.02);
  };

  applyParams();

  // Real-time Noise Gate & VU Meter loop (setInterval instead of rAF so background tabs NEVER freeze gate closed!)
  const gateBuf = new Uint8Array(gateAnalyser.frequencyBinCount);
  const postBuf = new Uint8Array(postAnalyser.frequencyBinCount);
  let gateOpen = true;
  let lastOpenAt = performance.now();
  let intervalId = null;
  let destroyed = false;

  const tick = () => {
    if (destroyed) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    gateAnalyser.getByteTimeDomainData(gateBuf);
    let preSum = 0;
    for (let i = 0; i < gateBuf.length; i++) {
      const v = (gateBuf[i] - 128) / 128;
      preSum += v * v;
    }
    const preRms = Math.sqrt(preSum / gateBuf.length);
    const prePct = Math.min(100, preRms * 320);

    const thresh = Math.max(0, Number(opts.gateThreshold) || 0);
    const nowMs = performance.now();
    if (thresh <= 0) {
      gateOpen = true;
    } else if (prePct >= thresh) {
      gateOpen = true;
      lastOpenAt = nowMs;
    } else if (nowMs - lastOpenAt > 300) {
      // 300ms hold time prevents choppy word endings
      gateOpen = false;
    }

    const targetGate = gateOpen ? 1 : 0.05;
    gateGain.gain.setTargetAtTime(targetGate, ctx.currentTime, gateOpen ? 0.012 : 0.09);

    // Post-processed VU & Peak
    postAnalyser.getByteTimeDomainData(postBuf);
    let postSum = 0;
    let peak = 0;
    for (let i = 0; i < postBuf.length; i++) {
      const v = Math.abs((postBuf[i] - 128) / 128);
      postSum += v * v;
      if (v > peak) peak = v;
    }
    const postPct = opts.muted ? 0 : Math.min(100, Math.round(Math.sqrt(postSum / postBuf.length) * 320));
    const clipping = !opts.muted && peak > 0.94;

    if (onMeter) {
      onMeter({ level: postPct, gateOpen: !opts.muted && gateOpen, clipping });
    }
  };
  intervalId = setInterval(tick, 50);
  tick();

  return {
    outputTrack: dest.stream.getAudioTracks()[0] || null,
    updateOptions(patch = {}) {
      opts = { ...opts, ...patch };
      ensureResumed();
      applyParams();
    },
    destroy() {
      destroyed = true;
      if (intervalId) clearInterval(intervalId);
      window.removeEventListener('pointerdown', ensureResumed);
      window.removeEventListener('touchstart', ensureResumed);
      window.removeEventListener('keydown', ensureResumed);
      try {
        source.disconnect();
        ctx.close();
      } catch {}
    }
  };
}
