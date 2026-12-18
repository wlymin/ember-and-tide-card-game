// audio.js — tiny synthesized sounds, no audio files needed.
// Every effect is a short WebAudio tone shaped by an envelope:
// a soft pluck for playing a card, a thud for combat, a chime for healing,
// and a little four-note lantern melody for victory.

let ctx = null;
let enabled = true;

function ensureCtx() {
  if (!ctx) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    ctx = new AudioCtor();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, seconds, type = "sine", gain = 0.12, when = 0, slideTo = null) {
  if (!enabled) return;
  const audio = ensureCtx();
  if (!audio) return;
  const start = audio.currentTime + when;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(amp).connect(audio.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

export const sfx = {
  playCard() { tone(520, 0.14, "triangle", 0.14); tone(780, 0.18, "triangle", 0.1, 0.05); },
  draw() { tone(340, 0.09, "sine", 0.07, 0, 460); },
  attack() { tone(180, 0.16, "square", 0.09, 0, 70); tone(90, 0.2, "sine", 0.16, 0.01, 55); },
  hurt() { tone(220, 0.22, "sawtooth", 0.07, 0, 110); },
  heal() { tone(660, 0.16, "sine", 0.1); tone(880, 0.22, "sine", 0.1, 0.08); },
  select() { tone(700, 0.07, "triangle", 0.07); },
  error() { tone(160, 0.14, "square", 0.06); },
  turn() { tone(440, 0.12, "triangle", 0.09); tone(587, 0.16, "triangle", 0.09, 0.07); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, "triangle", 0.13, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, "triangle", 0.11, i * 0.15)); },
};

export function toggleSound() {
  enabled = !enabled;
  return enabled;
}
export function soundEnabled() { return enabled; }
