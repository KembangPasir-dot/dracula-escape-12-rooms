// Original WebAudio sounds, composed in code. No audio files, no network.
let ctx = null, muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function tone(freq, t0, dur, type = "sine", gain = 0.12) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, ctx.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t0 + dur);
    o.connect(g).connect(ctx.destination);
    o.start(ctx.currentTime + t0); o.stop(ctx.currentTime + t0 + dur);
  } catch (e) { /* sound is decoration */ }
}
export const sfx = {
  click: () => tone(660, 0, 0.07, "triangle", 0.06),
  clue: () => { tone(880, 0, 0.15); tone(1318, 0.1, 0.22); },
  unlock: () => { tone(392, 0, 0.12, "square", 0.05); tone(587, 0.1, 0.14, "square", 0.05); tone(784, 0.2, 0.3); },
  wrong: () => tone(160, 0, 0.28, "sawtooth", 0.07),
  mirror: () => { tone(1568, 0, 0.35, "sine", 0.05); tone(2093, 0.08, 0.4, "sine", 0.04); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.14, 0.4)),
  dawn: () => [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.16, 0.55)),
};
