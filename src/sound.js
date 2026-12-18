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

};
