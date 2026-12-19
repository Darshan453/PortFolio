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

};
