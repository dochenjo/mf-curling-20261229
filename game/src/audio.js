// audio.js — all sound is synthesised with WebAudio: stone rumble, the crack
// of a take-out, brush hiss while sweeping, and little score chimes. No files.
let ctx = null, master = null, rumbleGain = null, sweepGain = null, muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  const noise = noiseBuffer();
  rumbleGain = loopNoise(noise, 110, 0);   // low stone-on-pebble rumble
  sweepGain = loopNoise(noise, 2600, 0);   // brush hiss
}
function noiseBuffer() {
  const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}
function loopNoise(buffer, freq, gain) {
  const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(master); src.start();
  return g;
}
export function setRumble(level) { if (rumbleGain) rumbleGain.gain.value = Math.min(0.35, level); }
export function setSweepHiss(on) { if (sweepGain) sweepGain.gain.value = on ? 0.16 : 0; }
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function blip(freq, dur, type = 'sine', vol = 0.2, when = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(master); osc.start(t); osc.stop(t + dur + 0.02);
}
export function playRelease() { blip(220, 0.18, 'triangle', 0.12); }
export function playStoneHit(strength) {
  if (!ctx) return;
  blip(1400 + strength * 900, 0.09, 'square', Math.min(0.28, 0.06 + strength * 0.22));
  blip(320, 0.14, 'triangle', 0.18);
}
export function playScore(points) {
  for (let i = 0; i < Math.max(1, points); i++) blip(523 * Math.pow(1.335, i), 0.35, 'triangle', 0.2, i * 0.13);
}
export function playHog() { blip(196, 0.4, 'sawtooth', 0.12); blip(147, 0.5, 'sawtooth', 0.12, 0.16); }
export function playWin() { [523, 659, 784, 1046].forEach((f, i) => blip(f, 0.5, 'triangle', 0.22, i * 0.16)); }
