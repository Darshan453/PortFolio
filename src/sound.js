/* =========================================================
   Stadium sound design — 100% synthesised with Web Audio
   (no audio files to download). Off until the visitor opts in.
   ========================================================= */

let ctx = null;
let master = null;
let enabled = false;
let noiseBuf = null;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    // 2 seconds of white noise, reused by every noise-based sound
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn(enabled));

function noise(dur, when = 0) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  src.start(ctx.currentTime + when);
  src.stop(ctx.currentTime + when + dur);
  return src;
}

function env(gainNode, t0, attack, peak, decay) {
  const g = gainNode.gain;
  g.setValueAtTime(0.0001, t0);
  g.exponentialRampToValueAtTime(peak, t0 + attack);
  g.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
}

export const sound = {
  get on() { return enabled; },
  onChange(fn) { listeners.add(fn); },

  set(on) {
    if (on && !ensure()) return;
    enabled = on;
    if (ctx) master.gain.setTargetAtTime(on ? 0.55 : 0, ctx.currentTime, 0.05);
    emit();
  },
  toggle() { this.set(!enabled); },

  /* referee's kick-off whistle: pea whistle = high tone + fast warble */
  whistle(len = 0.85) {
    if (!enabled) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 2900;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 34;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain).connect(osc.frequency);

    const breath = noise(len + 0.1);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 2900; bp.Q.value = 6;
    const bGain = ctx.createGain(); bGain.gain.value = 0.12;
    breath.connect(bp).connect(bGain);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.03);
    g.gain.setValueAtTime(0.22, t + len - 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(g); bGain.connect(g); g.connect(master);
    osc.start(t); lfo.start(t);
    osc.stop(t + len + 0.05); lfo.stop(t + len + 0.05);
  },

  /* boot hitting the ball, far away */
  kick(vol = 0.5) {
    if (!enabled) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(160, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.16);
    const g = ctx.createGain();
    env(g, t, 0.004, vol, 0.22);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + 0.3);

    const n = noise(0.05);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1500;
    const ng = ctx.createGain(); env(ng, t, 0.002, vol * 0.4, 0.04);
    n.connect(hp).connect(ng).connect(master);
  },

  /* glass impact + shatter + tinkling shards */
  shatter() {
    if (!enabled) return;
    const t = ctx.currentTime;
    // low body of the impact
    this.kick(0.9);
    // crash
    const n = noise(1.4);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800;
    const g = ctx.createGain(); env(g, t, 0.005, 0.7, 1.1);
    n.connect(hp).connect(g).connect(master);
    // shards
    for (let i = 0; i < 22; i++) {
      const when = t + 0.05 + Math.random() * 0.9;
      const o = ctx.createOscillator();
      o.type = Math.random() < 0.5 ? 'sine' : 'triangle';
      o.frequency.value = 2600 + Math.random() * 5200;
      const og = ctx.createGain();
      env(og, when, 0.002, 0.05 + Math.random() * 0.06, 0.12 + Math.random() * 0.35);
      o.connect(og).connect(master);
      o.start(when); o.stop(when + 0.6);
    }
  },

  /* crowd roar swelling as the stadium appears */
  crowd(dur = 4.2) {
    if (!enabled) return;
    const t = ctx.currentTime;
    [[480, 0.7, 0.32], [1100, 0.9, 0.22], [2400, 1.2, 0.08]].forEach(([f, q, peak]) => {
      const n = noise(dur);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.7);
      g.gain.setTargetAtTime(peak * 0.6, t + 1.2, 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      // slow swell / chant movement
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.6 + Math.random() * 0.5;
      const lg = ctx.createGain(); lg.gain.value = peak * 0.25;
      lfo.connect(lg).connect(g.gain);
      lfo.start(t); lfo.stop(t + dur);
      n.connect(bp).connect(g).connect(master);
    });
  },

  /* tiny UI tick for hovers / toggles */
  tick(freq = 1900) {
    if (!enabled) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = freq;
    const g = ctx.createGain();
    env(g, t, 0.002, 0.035, 0.05);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + 0.08);
  },
};
