// Synthesised Christmas music on the Web Audio API (no audio files, works offline).
// Plays the public-domain "Jingle Bells" chorus with glockenspiel lead, oom-pah
// bass and sleigh bells, and exposes the beat clock so the capture countdown can
// land on the music.

import { audioManager } from '../utils/audioManager';

const TEMPO = 120;
const BEATS_PER_BAR = 4;
const LOOKAHEAD_SEC = 0.15;
const TICK_MS = 25;

const midiToFreq = (m) => 440 * 2 ** ((m - 69) / 12);

// [midi, beats] per bar, melody one octave above middle C.
const E = 76, F = 77, G = 79, C = 72, D = 74;
const MELODY_BARS = [
  [[E, 1], [E, 1], [E, 2]],
  [[E, 1], [E, 1], [E, 2]],
  [[E, 1], [G, 1], [C, 1.5], [D, 0.5]],
  [[E, 4]],
  [[F, 1], [F, 1], [F, 1.5], [F, 0.5]],
  [[F, 1], [E, 1], [E, 1], [E, 0.5], [E, 0.5]],
  [[E, 1], [D, 1], [D, 1], [E, 1]],
  [[D, 2], [G, 2]],
  [[E, 1], [E, 1], [E, 2]],
  [[E, 1], [E, 1], [E, 2]],
  [[E, 1], [G, 1], [C, 1.5], [D, 0.5]],
  [[E, 4]],
  [[F, 1], [F, 1], [F, 1.5], [F, 0.5]],
  [[F, 1], [E, 1], [E, 1], [E, 0.5], [E, 0.5]],
  [[G, 1], [G, 1], [F, 1], [D, 1]],
  [[C, 4]]
];
// Bass roots per bar (C, F, D, G around the second octave).
const BASS_ROOTS = [48, 48, 48, 48, 53, 48, 50, 43, 48, 48, 48, 48, 53, 48, 43, 48];

const buildEvents = () => {
  const events = [];
  MELODY_BARS.forEach((bar, barIndex) => {
    let beat = barIndex * BEATS_PER_BAR;
    bar.forEach(([midi, len]) => {
      events.push({ beat, type: 'bell', freq: midiToFreq(midi), dur: len * (60 / TEMPO) });
      beat += len;
    });
    const root = BASS_ROOTS[barIndex];
    events.push({ beat: barIndex * BEATS_PER_BAR, type: 'bass', freq: midiToFreq(root), dur: 0.45 });
    events.push({ beat: barIndex * BEATS_PER_BAR + 2, type: 'bass', freq: midiToFreq(root + 7), dur: 0.45 });
    for (let s = 0; s < BEATS_PER_BAR * 2; s++) {
      events.push({ beat: barIndex * BEATS_PER_BAR + s / 2, type: 'sleigh', accent: s % 4 === 2 });
    }
  });
  return events.sort((a, b) => a.beat - b.beat);
};

const EVENTS = buildEvents();
const LOOP_BEATS = MELODY_BARS.length * BEATS_PER_BAR;

class ChristmasMusic {
  constructor() {
    this.playing = false;
    this.master = null;
    this.timer = null;
    this.noise = null;
    this.startTime = 0;
    this.cursor = 0;
    this.loop = 0;
  }

  get beatSec() {
    return 60 / TEMPO;
  }

  get beatMs() {
    return this.beatSec * 1000;
  }

  get ctx() {
    audioManager.init();
    return audioManager.ctx;
  }

  start() {
    if (this.playing) return true;
    const ctx = this.ctx;
    if (!ctx) return false;
    if (ctx.state === 'suspended') ctx.resume();

    const now = ctx.currentTime;
    this.master = ctx.createGain();
    this.master.gain.setValueAtTime(0.0001, now);
    this.master.gain.exponentialRampToValueAtTime(0.7, now + 0.4);
    this.master.connect(ctx.destination);

    if (!this.noise) {
      const len = Math.floor(ctx.sampleRate * 0.12);
      this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }

    this.startTime = now + 0.1;
    this.cursor = 0;
    this.loop = 0;
    this.playing = true;
    this.schedule();
    this.timer = setInterval(() => this.schedule(), TICK_MS);
    return true;
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
    this.playing = false;
    const master = this.master;
    this.master = null;
    if (!master) return;
    const ctx = audioManager.ctx;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    setTimeout(() => master.disconnect(), 400);
  }

  schedule() {
    const ctx = audioManager.ctx;
    if (!ctx || !this.master) return;
    const horizon = ctx.currentTime + LOOKAHEAD_SEC;
    for (;;) {
      const ev = EVENTS[this.cursor];
      const t = this.startTime + (this.loop * LOOP_BEATS + ev.beat) * this.beatSec;
      if (t > horizon) break;
      // Skip events that fell behind (e.g. throttled background tab) instead of bursting them.
      if (t >= ctx.currentTime - 0.02) this.playEvent(ev, Math.max(t, ctx.currentTime));
      this.cursor += 1;
      if (this.cursor >= EVENTS.length) {
        this.cursor = 0;
        this.loop += 1;
      }
    }
  }

  playEvent(ev, t) {
    if (ev.type === 'bell') this.bell(t, ev.freq, ev.dur, 0.16, this.master);
    else if (ev.type === 'bass') this.bass(t, ev.freq, ev.dur);
    else this.sleigh(t, ev.accent);
  }

  bell(t, freq, dur, level, destination) {
    const ctx = audioManager.ctx;
    const decay = Math.min(1.4, Math.max(0.35, dur * 1.2));
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(level, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    gain.connect(destination);
    [[1, 1], [2.76, 0.28], [5.4, 0.08]].forEach(([ratio, amp]) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * ratio, t);
      g.gain.value = amp;
      osc.connect(g);
      g.connect(gain);
      osc.start(t);
      osc.stop(t + decay + 0.05);
    });
  }

  bass(t, freq, dur) {
    const ctx = audioManager.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.22, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  sleigh(t, accent) {
    const ctx = audioManager.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6500, t);
    const gain = ctx.createGain();
    const level = accent ? 0.07 : 0.035;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(level, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + (accent ? 0.11 : 0.06));
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t);
    src.stop(t + 0.12);
  }

  // Milliseconds until the next beat of the running song (0 when stopped).
  msUntilNextBeat() {
    const ctx = audioManager.ctx;
    if (!this.playing || !ctx) return 0;
    const elapsed = ctx.currentTime - this.startTime;
    if (elapsed < 0) return -elapsed * 1000;
    const beats = elapsed / this.beatSec;
    const next = Math.ceil(beats);
    return (next - beats) * this.beatMs;
  }

  // Countdown chime: rising pitch for 3-2-1, bright high note for the shutter.
  chime(step) {
    const ctx = this.ctx;
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    const notes = { 3: 79, 2: 81, 1: 83, snap: 88 };
    const midi = notes[step] ?? 84;
    this.bell(ctx.currentTime + 0.005, midiToFreq(midi), step === 'snap' ? 1 : 0.35, 0.22, ctx.destination);
  }
}

export const createChristmasMusic = () => new ChristmasMusic();
