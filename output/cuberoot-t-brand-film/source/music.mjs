// CubeRoot · T — 15 s score and sound design, synthesised from scratch.
// Every cut in the film plays one note, so the edit itself carries the melody.
// Usage: node music.mjs <out.wav>
import { writeFileSync } from 'node:fs';
import { CUTS, LOGO, BLACK, FPS } from './timeline.mjs';

const SR = 48000;
const DUR = 15.0;
const N = Math.round(SR * DUR);
const L = new Float32Array(N), R = new Float32Array(N);
const sendL = new Float32Array(N), sendR = new Float32Array(N);

let seed = 20261207;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
const midi = m => 440 * 2 ** ((m - 69) / 12);
const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const n2m = s => { const [, p, o] = s.match(/^([A-G]#?)(-?\d)$/); return NOTE[p] + (+o + 1) * 12; };
const hz = s => midi(n2m(s));

function put(i, l, r, send = 0) {
  if (i < 0 || i >= N) return;
  L[i] += l; R[i] += r;
  if (send) { sendL[i] += l * send; sendR[i] += r * send; }
}
const panLR = p => [Math.cos((p + 1) * Math.PI / 4), Math.sin((p + 1) * Math.PI / 4)];

// ---------- RBJ biquad ----------
class Biquad {
  constructor() { this.x1 = this.x2 = this.y1 = this.y2 = 0; }
  set(type, f, q, sr = SR) {
    const w = 2 * Math.PI * Math.min(f, sr * 0.45) / sr, c = Math.cos(w), s = Math.sin(w), a = s / (2 * q);
    let b0, b1, b2, a0, a1, a2;
    if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; }
    else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; }
    else { b0 = a; b1 = 0; b2 = -a; } // band-pass, 0 dB peak
    a0 = 1 + a; a1 = -2 * c; a2 = 1 - a;
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0;
    return this;
  }
  run(x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y;
  }
}

// ---------- felt piano ----------
function piano(t, note, vel = 0.5, pan = 0, send = 0.45, len = 4) {
  const f = hz(note), i0 = Math.round(t * SR), n = Math.round(len * SR);
  const [gl, gr] = panLR(pan);
  const B = 0.00035, parts = [];
  for (let k = 1; k <= 10; k++) {
    const fk = k * f * Math.sqrt(1 + B * k * k);
    if (fk > 16000) break;
    const amp = (1 / k ** 1.35) * (k === 1 ? 1 : 0.8) * (1 + 0.25 * Math.sin(k * 1.7));
    const tau = (2.6 / (1 + 0.55 * (k - 1))) * (f > 600 ? 0.6 : 1);
    parts.push([fk, amp, tau, fk * 1.0006]);
  }
  const felt = new Biquad().set('lp', 900, 0.7);
  for (let j = 0; j < n; j++) {
    const tt = j / SR, att = Math.min(1, tt / 0.004);
    let s = 0;
    for (const [fk, a, tau, fk2] of parts) {
      const e = Math.exp(-tt / tau);
      s += a * e * (Math.sin(2 * Math.PI * fk * tt) + 0.6 * Math.sin(2 * Math.PI * fk2 * tt + 0.3));
    }
    s = s * att * 0.32;
    if (tt < 0.03) s += felt.run(rnd()) * 0.25 * Math.exp(-tt / 0.006);
    const rel = j > n - 2400 ? (n - j) / 2400 : 1;
    s *= vel * rel;
    put(i0 + j, s * gl, s * gr, send);
  }
}

// ---------- FM bell / glass chime ----------
function bell(t, note, vel = 0.3, pan = 0, send = 0.7, len = 5) {
  const f = hz(note), i0 = Math.round(t * SR), n = Math.round(len * SR);
  const [gl, gr] = panLR(pan);
  for (let j = 0; j < n; j++) {
    const tt = j / SR, idx = 2.2 * Math.exp(-tt / 0.35);
    const m = Math.sin(2 * Math.PI * f * 3.5 * tt) * idx;
    let s = Math.sin(2 * Math.PI * f * tt + m) * Math.exp(-tt / 1.6);
    s += 0.35 * Math.sin(2 * Math.PI * f * 2.76 * tt) * Math.exp(-tt / 0.7);
    s += 0.18 * Math.sin(2 * Math.PI * f * 5.4 * tt) * Math.exp(-tt / 0.3);
    s *= vel * Math.min(1, tt / 0.002) * (j > n - 4800 ? (n - j) / 4800 : 1) * 0.5;
    put(i0 + j, s * gl, s * gr, send);
  }
}

// ---------- warm pad (polyBLEP saws through a breathing low-pass) ----------
function pad(t0, t1, notes, vel, cutoff0, cutoff1, fadeIn = 0.6, fadeOut = 0.8) {
  const i0 = Math.round(t0 * SR), i1 = Math.round(t1 * SR);
  const voices = [];
  notes.forEach((nt, k) => {
    for (const d of [-9, 0, 8]) voices.push({ f: hz(nt) * 2 ** (d / 1200), ph: Math.abs(rnd()), pan: ((k % 2 ? 1 : -1) * 0.25 + d / 40) });
  });
  const fl = new Biquad(), fr = new Biquad();
  const blep = (p, dt) => {
    if (p < dt) { p /= dt; return p + p - p * p - 1; }
    if (p > 1 - dt) { p = (p - 1) / dt; return p * p + p + p + 1; }
    return 0;
  };
  for (let i = i0; i < i1; i++) {
    const tt = (i - i0) / SR, u = (i - i0) / (i1 - i0);
    if ((i - i0) % 32 === 0) {
      const fc = cutoff0 * (cutoff1 / cutoff0) ** u * (1 + 0.12 * Math.sin(2 * Math.PI * 0.35 * tt));
      fl.set('lp', fc, 0.75); fr.set('lp', fc * 1.04, 0.75);
    }
    let sl = 0, sr = 0;
    for (const v of voices) {
      const dt = v.f / SR;
      v.ph += dt; if (v.ph >= 1) v.ph -= 1;
      const s = (2 * v.ph - 1) - blep(v.ph, dt);
      const [gl, gr] = panLR(v.pan);
      sl += s * gl; sr += s * gr;
    }
    const env = Math.min(1, tt / fadeIn) * Math.min(1, (t1 - t0 - tt) / fadeOut);
    const g = vel * env / voices.length * 2.2;
    put(i, fl.run(sl) * g, fr.run(sr) * g, 0.55);
  }
}

// ---------- percussion & sound design ----------
function heartbeat(t, vel) {
  const i0 = Math.round(t * SR);
  let ph = 0;
  for (let j = 0; j < SR * 0.45; j++) {
    const tt = j / SR, f = 42 + 80 * Math.exp(-tt / 0.03);
    ph += 2 * Math.PI * f / SR;
    const s = Math.sin(ph) * Math.exp(-tt / 0.16) * Math.min(1, tt / 0.002) * vel;
    put(i0 + j, s, s, 0.05);
  }
}
function tick(t, vel, pan = 0) {
  const i0 = Math.round(t * SR), hp = new Biquad().set('hp', 7000, 0.7);
  const [gl, gr] = panLR(pan);
  for (let j = 0; j < SR * 0.03; j++) {
    const s = hp.run(rnd()) * Math.exp(-j / SR / 0.006) * vel;
    put(i0 + j, s * gl, s * gr, 0.2);
  }
}
// Plastic "clack" of a cube layer locking into place: two quick resonant transients.
function clack(t, vel = 0.5, pan = 0, pitch = 1) {
  const [gl, gr] = panLR(pan);
  for (const [dt, f, q, a] of [[0, 2300, 5, 1], [0.011, 3900, 7, 0.7], [0.022, 1500, 4, 0.5]]) {
    const i0 = Math.round((t + dt) * SR), bp = new Biquad().set('bp', f * pitch, q);
    for (let j = 0; j < SR * 0.06; j++) {
      const tt = j / SR;
      const s = (bp.run(rnd()) * 2.4 + Math.sin(2 * Math.PI * 780 * pitch * tt) * 0.35) * Math.exp(-tt / 0.009) * a * vel;
      put(i0 + j, s * gl, s * gr, 0.25);
    }
  }
}
function whoosh(t, len, vel, panFrom = -0.7, panTo = 0.7, f0 = 400, fpk = 3200) {
  const i0 = Math.round(t * SR), n = Math.round(len * SR), bp = new Biquad();
  for (let j = 0; j < n; j++) {
    const u = j / n;
    if (j % 16 === 0) bp.set('bp', f0 + (fpk - f0) * Math.sin(Math.PI * u) ** 1.5, 1.4);
    const env = Math.sin(Math.PI * u) ** 2 * vel;
    const s = bp.run(rnd()) * env * 1.6;
    const [gl, gr] = panLR(panFrom + (panTo - panFrom) * u);
    put(i0 + j, s * gl, s * gr, 0.35);
  }
}
function riser(t0, t1, vel) {
  const i0 = Math.round(t0 * SR), n = Math.round((t1 - t0) * SR), bpl = new Biquad(), bpr = new Biquad();
  let ph = 0;
  for (let j = 0; j < n; j++) {
    const u = j / n;
    if (j % 16 === 0) { const f = 250 * (9000 / 250) ** (u ** 1.6); bpl.set('bp', f, 2.2); bpr.set('bp', f * 1.07, 2.2); }
    const env = u ** 2.6 * vel;
    ph += 2 * Math.PI * (180 * 2 ** (u * 2.2)) / SR;
    const tone = Math.sin(ph) * 0.18 * u ** 3;
    put(i0 + j, (bpl.run(rnd()) * 2 + tone) * env, (bpr.run(rnd()) * 2 + tone) * env, 0.4);
  }
}
function impact(t, vel) {
  const i0 = Math.round(t * SR), lp = new Biquad().set('lp', 2500, 0.7);
  let ph = 0;
  for (let j = 0; j < SR * 2.6; j++) {
    const tt = j / SR, f = 34 + 60 * Math.exp(-tt / 0.08);
    ph += 2 * Math.PI * f / SR;
    let s = Math.sin(ph) * Math.exp(-tt / 0.9) * 0.9;
    s += lp.run(rnd()) * Math.exp(-tt / 0.05) * 0.6;
    s *= vel * Math.min(1, tt / 0.001);
    put(i0 + j, s, s, 0.2);
  }
}
function shimmer(t, len, vel) {
  // A soft cloud of high glass grains that sparkles over the end card.
  const notes = ['A5', 'D6', 'E6', 'F#6', 'A6', 'C#7', 'E7'];
  for (let k = 0; k < 18; k++) {
    const tt = t + (k / 18) * len + rnd() * 0.04;
    bell(tt, notes[(k * 5) % notes.length], vel * (0.4 + 0.6 * Math.abs(rnd())) * (1 - k / 24), rnd() * 0.8, 0.85, 2.5);
  }
}

// ---------- the score ----------
const cut = CUTS.map(c => c.t);
// Pads: D maj9 → B m11 (tension) → breath → G maj7#11 (drop) → D maj9 (home)
pad(0.0, 4.75, ['D3', 'A3', 'E4', 'F#4', 'C#5'], 0.20, 500, 1400, 1.2, 0.5);
pad(4.4, BLACK, ['B2', 'F#3', 'A3', 'D4', 'E4'], 0.22, 900, 4200, 0.4, 0.05);
pad(LOGO.drop, 11.3, ['G2', 'D3', 'F#3', 'B3', 'C#4'], 0.22, 2600, 1200, 0.02, 0.6);
pad(11.0, 15.0, ['D2', 'D3', 'A3', 'E4', 'F#4', 'A4'], 0.23, 1500, 700, 0.5, 2.2);

// One piano note per cut — a rising, accelerating phrase in D major.
const melody = ['D5', 'A4', 'F#5', 'E5', 'B4', 'C#5', 'E5', 'A5'];
cut.forEach((t, k) => piano(t, melody[k], 0.42 + k * 0.03, (k % 2 ? 0.25 : -0.25), 0.45, 3.5));
piano(0, 'D3', 0.35, -0.1, 0.4, 4);
piano(cut[3], 'B2', 0.3, 0, 0.4, 3);

// Stackmat-like ticks on the eighths, then a heartbeat that quickens into the riser.
for (let t = cut[1]; t < BLACK - 0.1; t += 0.25) tick(t, 0.05 + 0.05 * (t / 8), (Math.round(t * 4) % 2 ? 0.35 : -0.35));
for (let t = cut[3]; t < BLACK - 0.1; t += (t < cut[7] ? 0.5 : 0.25)) heartbeat(t, 0.35 + 0.35 * ((t - cut[3]) / 4));
// Whooshes on the faster cuts (direction alternates with the edit).
[cut[2], cut[4], cut[5], cut[6], cut[7]].forEach((t, k) => whoosh(t - 0.16, 0.34, 0.12 + 0.03 * k, k % 2 ? 0.7 : -0.7, k % 2 ? -0.7 : 0.7));
riser(cut[7], BLACK, 0.55);

// Neon: an electrical stutter that follows the picture's flicker, then a low mains hum.
(function neon(t0) {
  const seq = [0.7, 0.04, 0.0, 1.0, 0.25, 1.1, 0.85], i0 = Math.round(t0 * SR), n = Math.round(1.0 * SR);
  const lp = new Biquad().set('lp', 1800, 0.9), hp = new Biquad().set('hp', 90, 0.7);
  let ph = 0;
  for (let j = 0; j < n; j++) {
    const tt = j / SR, f = Math.floor(tt * FPS), k = f < seq.length ? seq[f] : 1;
    ph += 2 * Math.PI * 100 / SR;
    const saw = ((ph / (2 * Math.PI)) % 1) * 2 - 1;
    const crackle = f < seq.length ? rnd() * 0.6 * (Math.abs(rnd()) > 0.7 ? 1 : 0) : 0;
    const env = (f < seq.length ? 1 : Math.exp(-(tt - seq.length / FPS) / 0.35)) * Math.min(1, (n - j) / 2400);
    const s = hp.run(lp.run(saw * 0.5 * k + crackle)) * env * 0.05;
    put(i0 + j, s * 0.9, s, 0.1);
  }
})(cut[3]);

// Portal: a sub-bass swell under the riser as we fly into the light.
(function rumble(t0, t1) {
  const i0 = Math.round(t0 * SR), n = Math.round((t1 - t0) * SR), lp = new Biquad().set('lp', 120, 0.8);
  let ph = 0;
  for (let j = 0; j < n; j++) {
    const u = j / n; ph += 2 * Math.PI * (38 + 10 * u) / SR;
    const s = (Math.sin(ph) * 0.5 + lp.run(rnd()) * 2.5) * u ** 1.8 * 0.35 * Math.min(1, (n - j) / 240);
    put(i0 + j, s, s, 0.05);
  }
})(cut[7], BLACK);

// Drop: one breath of silence, then the hit as the flat red T lands on ivory.
impact(LOGO.drop, 0.9);
bell(LOGO.drop, 'D6', 0.35, 0, 0.8, 4);
piano(LOGO.drop, 'G2', 0.45, 0, 0.35, 3);
piano(LOGO.drop, 'B4', 0.35, 0.2, 0.5, 3);
piano(LOGO.drop, 'F#5', 0.3, -0.2, 0.5, 3);

// The T separates into five tiles (a single layer click), then four blue tiles lock in.
clack(LOGO.split, 0.55, 0);
LOGO.blue.forEach((t, k) => { clack(t, 0.32, [-0.5, 0.5, -0.3, 0.3][k], 1 + k * 0.06); bell(t, ['B5', 'C#6', 'E6', 'F#6'][k], 0.13, [-0.5, 0.5, -0.3, 0.3][k], 0.7, 2); });
whoosh(LOGO.assemble - 0.05, 0.6, 0.12, 0.4, -0.2, 300, 1800);

// Logo resolves home: D major 9 on piano + bell, a gentle sub, then the URL sparkle.
heartbeat(LOGO.word, 0.5);
['D3', 'A3', 'E4', 'F#4', 'C#5'].forEach((nt, k) => piano(LOGO.word + k * 0.035, nt, 0.36, -0.4 + k * 0.2, 0.5, 4));
bell(LOGO.word, 'D6', 0.28, 0, 0.8, 4);
bell(LOGO.url, 'A6', 0.16, 0.3, 0.85, 3);
piano(LOGO.url, 'A5', 0.22, 0.3, 0.6, 3);
shimmer(LOGO.url + 0.05, 1.6, 0.06);

// ---------- Freeverb ----------
function freeverb(inp, spread) {
  const k = SR / 44100;
  const combT = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map(x => Math.round((x + spread) * k));
  const apT = [556, 441, 341, 225].map(x => Math.round((x + spread) * k));
  const room = 0.88, damp = 0.32;
  const combs = combT.map(n => ({ b: new Float32Array(n), i: 0, s: 0 }));
  const aps = apT.map(n => ({ b: new Float32Array(n), i: 0 }));
  const pre = Math.round(0.022 * SR), out = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const x = (i >= pre ? inp[i - pre] : 0) * 0.015;
    let y = 0;
    for (const c of combs) {
      const o = c.b[c.i];
      c.s = o * (1 - damp) + c.s * damp;
      c.b[c.i] = x + c.s * room;
      if (++c.i >= c.b.length) c.i = 0;
      y += o;
    }
    for (const a of aps) {
      const o = a.b[a.i];
      a.b[a.i] = y + o * 0.5;
      y = o - y;
      if (++a.i >= a.b.length) a.i = 0;
    }
    out[i] = y;
  }
  return out;
}
const wetL = freeverb(sendL, 0), wetR = freeverb(sendR, 23);
const hpL = new Biquad().set('hp', 30, 0.7), hpR = new Biquad().set('hp', 30, 0.7);
// The breath: everything (reverb included) drops away on the black frames before the hit.
const gate = i => { const t = i / SR; if (t < BLACK || t >= LOGO.drop) return 1; return Math.max(0.03, Math.exp(-(t - BLACK) / 0.012)); };
let peak = 0;
for (let i = 0; i < N; i++) {
  const g = gate(i);
  L[i] = hpL.run((L[i] + wetL[i] * 2.4) * g);
  R[i] = hpR.run((R[i] + wetR[i] * 2.4) * g);
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
// Gentle soft-clip, then normalise to −1 dBFS; final 0.6 s fade.
const drive = 1.6 / peak, ceil = 10 ** (-1 / 20) / Math.tanh(1.6);
const fadeStart = Math.round((DUR - 0.6) * SR);
const pcm = Buffer.alloc(44 + N * 4);
for (let i = 0; i < N; i++) {
  const f = i > fadeStart ? Math.cos(((i - fadeStart) / (N - fadeStart)) * Math.PI / 2) : 1;
  const l = Math.tanh(L[i] * drive) * ceil * f, r = Math.tanh(R[i] * drive) * ceil * f;
  pcm.writeInt16LE(Math.round(l * 32767), 44 + i * 4);
  pcm.writeInt16LE(Math.round(r * 32767), 46 + i * 4);
}
pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + N * 4, 4); pcm.write('WAVE', 8); pcm.write('fmt ', 12);
pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(2, 22); pcm.writeUInt32LE(SR, 24);
pcm.writeUInt32LE(SR * 4, 28); pcm.writeUInt16LE(4, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(N * 4, 40);
writeFileSync(process.argv[2] || 'score.wav', pcm);
console.log('wrote', process.argv[2] || 'score.wav', 'peak before norm', peak.toFixed(3));
