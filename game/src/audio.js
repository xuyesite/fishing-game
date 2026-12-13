// audio.js — every sound is synthesised here: no audio files ship.
// A soft lake bed (filtered noise), birds by day, and short pitched blips
// for the moments that matter. Starts on the first user gesture, as
// browsers require; M mutes.

let ctx = null;
let master = null;
let ambientNodes = null;
let muted = false;

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.9;
}
export function isMuted() {
  return muted;
}

// Call from any pointer/key handler; safe to call repeatedly.
export function wakeAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  startLakeBed();
}

function noiseBuffer(seconds) {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

// The lake itself: slow-breathing filtered noise, kept very quiet.
function startLakeBed() {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(4);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.035;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.016;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
  ambientNodes = { src, lfo };
}

function tone({ freq, end, type = 'sine', at = 0, dur = 0.18, gain = 0.16 }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (end) osc.frequency.exponentialRampToValueAtTime(Math.max(30, end), t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ at = 0, dur = 0.2, gain = 0.12, from = 900, to = 300, type = 'bandpass' }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur + 0.1);
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.Q.value = 0.9;
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.1);
}

export const sfx = {
  cast() {
    noiseBurst({ dur: 0.42, gain: 0.07, from: 500, to: 2400 });
  },
  plop(big = false) {
    tone({ freq: big ? 300 : 420, end: 90, dur: 0.22, gain: big ? 0.22 : 0.14 });
    noiseBurst({ dur: 0.16, gain: big ? 0.1 : 0.05, from: 1200, to: 400 });
  },
  nibble() {
    tone({ freq: 880, end: 660, type: 'triangle', dur: 0.09, gain: 0.07 });
  },
  bite() {
    tone({ freq: 1180, end: 1560, type: 'triangle', dur: 0.14, gain: 0.16 });
    noiseBurst({ dur: 0.28, gain: 0.13, from: 1600, to: 500 });
  },
  hook() {
    tone({ freq: 520, end: 980, type: 'square', dur: 0.12, gain: 0.06 });
    noiseBurst({ dur: 0.3, gain: 0.12, from: 900, to: 2400 });
  },
  reelClick() {
    noiseBurst({ dur: 0.03, gain: 0.035, from: 3200, to: 2600, type: 'highpass' });
  },
  creak() {
    tone({ freq: 140 + Math.random() * 60, end: 90, type: 'sawtooth', dur: 0.16, gain: 0.035 });
  },
  splash() {
    noiseBurst({ dur: 0.35, gain: 0.11, from: 1400, to: 350 });
  },
  snap() {
    noiseBurst({ dur: 0.08, gain: 0.2, from: 3800, to: 900, type: 'highpass' });
    tone({ freq: 740, end: 180, type: 'triangle', dur: 0.3, gain: 0.1, at: 0.03 });
  },
  miss() {
    tone({ freq: 392, end: 262, type: 'triangle', dur: 0.25, gain: 0.09 });
  },
  // A little pentatonic lift; rarer fish climb higher and ring longer.
  catchJingle(stars) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1318.5];
    const notes = 3 + stars;
    for (let i = 0; i < notes; i++) {
      tone({
        freq: scale[Math.min(i, scale.length - 1)],
        type: 'triangle',
        at: i * 0.09,
        dur: 0.34,
        gain: 0.13,
      });
    }
    if (stars >= 4) {
      tone({ freq: 1568, type: 'sine', at: notes * 0.09, dur: 0.7, gain: 0.1 });
      tone({ freq: 2093, type: 'sine', at: notes * 0.09 + 0.08, dur: 0.8, gain: 0.07 });
    }
  },
  coin() {
    tone({ freq: 1318.5, type: 'square', dur: 0.07, gain: 0.045 });
    tone({ freq: 1760, type: 'square', at: 0.06, dur: 0.16, gain: 0.045 });
  },
  buy() {
    tone({ freq: 659.25, type: 'triangle', dur: 0.12, gain: 0.1 });
    tone({ freq: 987.77, type: 'triangle', at: 0.09, dur: 0.22, gain: 0.1 });
    sfx.coin();
  },
  ui() {
    tone({ freq: 740, type: 'triangle', dur: 0.06, gain: 0.05 });
  },
  bird() {
    const base = 2100 + Math.random() * 900;
    tone({ freq: base, end: base * 1.35, type: 'sine', dur: 0.11, gain: 0.028 });
    tone({ freq: base * 1.2, end: base * 0.9, type: 'sine', at: 0.16, dur: 0.13, gain: 0.024 });
  },
  owl() {
    tone({ freq: 392, end: 370, type: 'sine', dur: 0.28, gain: 0.045 });
    tone({ freq: 370, end: 349, type: 'sine', at: 0.42, dur: 0.4, gain: 0.04 });
  },
};
