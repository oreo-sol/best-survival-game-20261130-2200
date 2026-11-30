// Pulau Karang — sound, synthesized live with WebAudio.
// No audio files ship with the game: every effect is an oscillator or a
// filtered noise burst built in code, so the game loads nothing over the
// network and still sounds like a reef island — waves, chops, chimes, howls.
let audioCtx = null;
let muted = false;
let waveTimer = 0;

/** Create the audio context on the first user gesture (browsers require it). */
export function ensureAudio() {
  if (audioCtx) return audioCtx;
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    audioCtx = null;
  }
  return audioCtx;
}

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }

/** A short oscillator blip: frequency slides from `from` to `to`. */
function blip(from, to, duration, type, gainValue) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), ctx.currentTime + duration);
  gain.gain.setValueAtTime(gainValue, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration + 0.02);
}

/** A burst of filtered noise: chops, splashes, and the rain's hush. */
function noiseBurst(duration, filterFreq, gainValue) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = gainValue;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

export const sfx = {
  pickup() { blip(660, 990, 0.12, 'sine', 0.12); },
  chop() { noiseBurst(0.09, 900, 0.22); blip(180, 90, 0.08, 'triangle', 0.15); },
  craft() { blip(523, 523, 0.1, 'sine', 0.12); setTimeout(() => blip(784, 784, 0.14, 'sine', 0.12), 90); },
  hurt() { blip(220, 70, 0.25, 'sawtooth', 0.16); },
  hit() { noiseBurst(0.07, 1400, 0.18); blip(300, 160, 0.08, 'square', 0.1); },
  eat() { blip(440, 660, 0.1, 'sine', 0.1); },
  howl() { blip(620, 380, 0.9, 'sine', 0.07); setTimeout(() => blip(520, 300, 0.8, 'sine', 0.06), 250); },
  splash() { noiseBurst(0.18, 700, 0.14); blip(500, 900, 0.12, 'sine', 0.07); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, f, 0.22, 'sine', 0.13), i * 130)); },
  thunder() { noiseBurst(0.7, 220, 0.2); },
};

/** Gentle wave wash every few seconds while the game runs. */
export function updateAmbience(dt) {
  if (muted) return;
  waveTimer -= dt;
  if (waveTimer <= 0) {
    waveTimer = 4 + Math.random() * 3;
    noiseBurst(1.4, 420, 0.045);
  }
}
