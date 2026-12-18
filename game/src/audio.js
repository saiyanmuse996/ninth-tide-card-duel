// audio.js — tiny WebAudio synth: card thocks, clash bells, win arpeggio.
// No audio files; everything is oscillators and filtered noise.

let ctx = null;
let muted = false;

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slideTo = null) {
  if (muted) return;
  try {
    const a = ac();
    const t = a.currentTime + when;
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(a.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch { /* audio is garnish, never a blocker */ }
}

export const sfx = {
  pick()  { tone(660, 0.07, 'triangle', 0.06); },
  play()  { tone(220, 0.12, 'triangle', 0.14, 0, 140); tone(880, 0.08, 'sine', 0.05, 0.02); },
  flip()  { tone(520, 0.09, 'sine', 0.07, 0, 980); },
  clash() { tone(196, 0.35, 'sawtooth', 0.08); tone(392, 0.3, 'triangle', 0.12, 0.03); tone(98, 0.4, 'sine', 0.16); },
  hurt()  { tone(160, 0.25, 'square', 0.07, 0, 90); },
  combo() { [523, 659, 784].forEach((f, i) => tone(f, 0.16, 'triangle', 0.1, i * 0.07)); },
  win()   { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.12, i * 0.13)); },
  lose()  { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.45, 'sine', 0.12, i * 0.16)); },
};
