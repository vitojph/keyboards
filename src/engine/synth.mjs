// Web Audio synthesizer for piano, Jarre synth patches, and metronome clicks.

function piano(ctx, m, h, start, duration, destination, level, pedalExtra = 0) {
  const freq = 440 * 2 ** ((m - 69) / 12);
  const volume = level * (h ? 0.118 : 0.092) * Math.min(1, Math.sqrt(700 / freq));
  const pedaled = pedalExtra > 0.01;
  const decay = Math.min(pedaled ? 4.2 : 2.8, (pedaled ? 1.65 : 1.25) * Math.sqrt(330 / freq));
  const release = ctx.createGain();
  const lift = start + Math.max(0.05, duration + Math.max(0, pedalExtra) - 0.02);
  release.gain.setTargetAtTime(0, lift, pedaled ? 0.135 : 0.085);
  release.connect(destination);
  const partials = m < 48
    ? [0.68, 0.72, 0.48, 0.23, 0.16, 0.08, 0.08, 0.055]
    : [1, 0.42, 0.23, 0.12, 0.07, 0.05, 0.028];
  function string(f, amp, life) {
    if (f > Math.min(12000, ctx.sampleRate * 0.46)) return;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.frequency.value = f;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(amp * volume, start + 0.005);
    g.gain.setTargetAtTime(amp * volume * (pedaled ? 0.6 : 0.53), start + 0.005, 0.065);
    g.gain.setTargetAtTime(0, start + 0.12, life);
    osc.connect(g).connect(release);
    osc.start(start);
    osc.stop(lift + (pedaled ? 0.85 : 0.6));
  }
  partials.forEach((amp, i) => {
    const k = i + 1;
    string(freq * k * Math.sqrt(1 + 0.0002 * (k * k - 1)), amp, decay / (1 + i * 0.65));
  });
  if (m >= 40) string(freq * 1.0013, pedaled ? 0.34 : 0.29, decay * 0.93);
}

function tone(ctx, m, h, start, duration, destination, voice, accent = false, dynamics = 1, pedalExtra = 0) {
  if (!ctx || !destination) return;
  const dyn = Math.max(0.3, Math.min(1.25, Number(dynamics) || 1));
  if (voice === 'piano') return piano(ctx, m, h, start, duration, destination, dyn * (accent ? 1.12 : 1), pedalExtra);
  const bass = h === 0;
  const bell = !bass && voice === 'bell';
  const brass = !bass && voice === 'brass';
  const solo = !bass && voice === 'solo';
  const strings = !bass && (voice === 'strings' || voice === 'pad');
  const freq = 440 * 2 ** ((m - 69) / 12);
  const env = ctx.createGain();
  const length = Math.max(0.045, duration + Math.max(0, pedalExtra) - 0.014);
  const attack = Math.min(length * 0.23, bass ? 0.009 : bell ? 0.005 : strings ? 0.066 : 0.018);
  const level = dyn * (accent ? 1.09 : 0.92) * (bass ? 0.185 : bell ? 0.137 : solo ? 0.118 : 0.093) * Math.min(1, Math.sqrt(850 / freq));
  env.gain.setValueAtTime(0.0001, start);
  env.gain.linearRampToValueAtTime(level, start + attack);
  const sustain = bell ? 0.28 : bass ? 0.64 : brass ? 0.61 : 0.84;
  env.gain.setTargetAtTime(level * sustain, start + attack, bell ? 0.23 : 0.13);
  env.gain.setTargetAtTime(0, start + length, strings ? 0.075 : bass ? 0.026 : 0.047);
  env.connect(destination);
  const layers = bass ? [['triangle', 1, 1], ['sine', 2, 0.27], ['sine', 0.5, 0.30]] :
    bell ? [['sine', 1, 1], ['sine', 2.006, 0.29], ['sine', 3.01, 0.12], ['sine', 4.23, 0.08]] :
    solo ? [['triangle', 1, 1], ['sawtooth', 1.003, 0.40], ['sine', 2, 0.23]] :
    brass ? [['sawtooth', 0.997, 0.60], ['sawtooth', 1.004, 0.51], ['triangle', 1, 0.64]] :
    [['sawtooth', 0.995, 0.43], ['triangle', 1, 1], ['sawtooth', 1.005, 0.46], ['sine', 2, 0.21]];
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.value = 0.65;
  const bright = 0.78 + 0.26 * dyn;
  filter.frequency.setValueAtTime(Math.min(9500, freq * (bass ? 9 : bell ? 7 : brass ? 8 : 5) * bright), start);
  filter.frequency.setTargetAtTime(Math.min(6200, freq * (bass ? 3.4 : brass ? 3 : solo ? 4 : 2.6) * bright), start + attack, 0.17);
  filter.connect(env);
  let vibrato;
  if (solo && length > 0.28) {
    const lfo = ctx.createOscillator();
    vibrato = ctx.createGain();
    lfo.frequency.value = 5.3;
    vibrato.gain.setValueAtTime(0, start + 0.14);
    vibrato.gain.linearRampToValueAtTime(12, start + Math.min(length, 0.48));
    lfo.connect(vibrato);
    lfo.start(start);
    lfo.stop(start + length + 0.35);
  }
  for (const [wave, ratio, amp] of layers) {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.frequency.value = freq * ratio;
    osc.type = wave;
    g.gain.value = amp;
    if (vibrato) vibrato.connect(osc.detune);
    if (solo && length > 0.25) {
      osc.detune.setValueAtTime(-24, start);
      osc.detune.setTargetAtTime(0, start, 0.014);
    }
    osc.connect(g).connect(filter);
    osc.start(start);
    osc.stop(start + length + 0.36);
  }
}

function tick(ctx, bus, at, downbeat, accent) {
  if (!ctx || !bus) return;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.frequency.value = downbeat ? 1440 : accent ? 1150 : 960;
  g.gain.setValueAtTime(downbeat || accent ? 0.11 : 0.065, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.055);
  osc.connect(g).connect(bus);
  osc.start(at);
  osc.stop(at + 0.06);
}

function createAudioEngine({ getMuted = () => false, onUnavailable = () => {} } = {}) {
  let ctx = null;
  let master = null;
  let bus = null;

  const now = () => (ctx ? ctx.currentTime : performance.now() / 1000);

  function unlock() {
    if (!ctx) {
      try {
        ctx = new AudioContext();
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -14;
        limiter.knee.value = 9;
        limiter.ratio.value = 5;
        master = ctx.createGain();
        master.gain.value = getMuted() ? 0 : 0.8;
        master.connect(limiter).connect(ctx.destination);
      } catch {
        onUnavailable();
      }
    }
    if (ctx?.state === 'suspended') ctx.resume();
  }

  function silence() {
    if (!bus) return;
    const old = bus;
    old.gain.setTargetAtTime(0, ctx.currentTime, 0.007);
    setTimeout(() => old.disconnect(), 80);
    bus = null;
  }

  function resetBus() {
    silence();
    if (ctx) {
      bus = ctx.createGain();
      bus.connect(master);
    }
  }

  function setMuted(muted) {
    if (ctx && master) master.gain.setTargetAtTime(muted ? 0 : 0.8, now(), 0.007);
  }

  function playNote(m, h, start, duration, voice, accent = false, dynamics = 1, toMaster = false, pedalExtra = 0) {
    if (!ctx) return;
    const dest = toMaster ? master : bus;
    if (!dest) return;
    tone(ctx, m, h, start, duration, dest, voice, accent, dynamics, pedalExtra);
  }

  function playTick(at, downbeat, accent) {
    tick(ctx, bus, at, downbeat, accent);
  }

  return {
    now,
    unlock,
    silence,
    resetBus,
    setMuted,
    playNote,
    playTick,
    isReady: () => Boolean(ctx),
    hasBus: () => Boolean(ctx && bus)
  };
}

export { piano, tone, tick, createAudioEngine };
