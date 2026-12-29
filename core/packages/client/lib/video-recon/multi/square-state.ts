import { EMPTY } from './geometry';
import { sq1Geometry } from './sq1-geometry';

export const puzzle = sq1Geometry();
const side = [-1, 0, 1, -1, 2, 3];
export const sideColors = [1, 2, 4, 5];

/**
 * Each ring has 12 units, one per 30 degrees. Bits 0–1 encode the side,
 * bit 2 selects the white cap, and 8/16 identify the two halves of a
 * corner. Ring winding reverses at the bottom. Byte 24 is waist parity.
 * Convert to the existing sticker chart at both public API boundaries.
 */
export function compact(stickers: Uint8Array) {
  const state = new Uint8Array(25);
  for (let j = 0; j < 24; j++) {
    const k = j * 5;
    if (stickers[k] !== EMPTY) {
      state[j] = side[stickers[k + 1]] + (stickers[k] === 3 ? 4 : 0);
    } else if (stickers[k + 2] !== EMPTY) {
      const white = stickers[k + 2] === 3 ? 4 : 0;
      state[j] = 8 + white + side[stickers[k + (j < 12 ? 3 : 4)]];
      const next = (j < 12 ? 0 : 12) + (j + 1) % 12;
      state[next] = 16 + white + side[stickers[k + (j < 12 ? 4 : 3)]];
    }
  }
  state[24] = Number(stickers[120] === EMPTY);
  return state;
}

export function expand(state: Uint8Array) {
  const stickers = new Uint8Array(132).fill(EMPTY);
  for (let j = 0; j < 24; j++) {
    const code = state[j], k = j * 5;
    if (code & 16) continue;
    const color = code & 4 ? 3 : 0;
    if (code & 8) {
      const next = (j < 12 ? 0 : 12) + (j + 1) % 12;
      stickers[k + 2] = color;
      stickers[k + (j < 12 ? 3 : 4)] = sideColors[code & 3];
      stickers[k + (j < 12 ? 4 : 3)] = sideColors[state[next] & 3];
    } else {
      stickers[k] = color;
      stickers[k + 1] = sideColors[code & 3];
    }
  }
  stickers.set(puzzle.solved.subarray(120), 120);
  if (state[24]) {
    stickers.copyWithin(123, 120, 123);
    stickers.fill(EMPTY, 120, 123);
  }
  return stickers;
}

export const solved = compact(puzzle.solved);
export const keyOf = (state: Uint8Array) => String.fromCharCode(...state);
export const units = (n: number) => (n + 17) % 12 - 5;
export const tuple = (a: number, b: number) => a || b ? '(' + units(a) + ',' + units(b) + ')' : '';

/** Turn both rings, then optionally cross the two right halves. */
export function shift(state: Uint8Array, a: number, b: number, slice = false) {
  const next = new Uint8Array(25);
  for (let i = 0; i < 12; i++) {
    next[slice && i >= 6 ? i + 6 : i] = state[(i + 12 - a) % 12];
    next[slice && i < 6 ? i + 6 : i + 12] = state[12 + (i + 12 - b) % 12];
  }
  next[24] = state[24] ^ Number(slice);
  return next;
}

export function ringMask(state: Uint8Array, base: number, flag = 8) {
  let n = 0;
  for (let j = 0; j < 12; j++) if (state[base + j] & flag) n |= 1 << j;
  return n;
}

const rotate = (mask: number, k: number) => ((mask << k) | (mask >>> (12 - k))) & 4095;
const normal = new Uint16Array(4096);
export const shifts = Array.from({ length: 4096 }, (_, mask) => {
  const allowed: number[] = [];
  let smallest = mask;
  for (let j = 0; j < 12; j++) {
    const next = rotate(mask, j);
    smallest = Math.min(smallest, next);
    // A corner beginning at slot 5 or 11 would bridge a cut.
    if (!(next & ((1 << 5) | (1 << 11)))) allowed.push(j);
  }
  normal[mask] = smallest;
  return allowed;
});

const square = 0x249;
const shapeKey = (a: number, b: number) => (normal[a] << 12) | normal[b];
const afterTop = (a: number, b: number) => (a & 63) | ((b & 63) << 6);
const afterBottom = (a: number, b: number) => (b & 4032) | ((a & 4032) >>> 6);
const phase = (mask: number) => mask & 1 ? 0 : mask & 2 ? 1 : 2;

function capKey(mask: number, start: number) {
  const base = rotate(mask, (12 - start) % 12);
  return Math.min(base, rotate(base, 3), rotate(base, 6), rotate(base, 9));
}

// These very small quotient graphs only know piece widths (170 shapes)
// or cap colours (336 orientations). No piece identities or solutions.
function shapes() {
  const map = new Map([[shapeKey(square, square), 0]]);
  for (const [key, depth] of map) {
    const a = key >>> 12, b = key & 4095;
    for (const t of shifts[a]) for (const u of shifts[b]) {
      const top = rotate(a, t), bot = rotate(b, u);
      const k = shapeKey(afterTop(top, bot), afterBottom(top, bot));
      if (!map.has(k)) map.set(k, depth + 1);
    }
  }
  return map;
}

function orientations() {
  const map = new Map([[4095, 0]]);
  for (const [key, depth] of map) {
    for (let offset = 0; offset < 2; offset++) {
      for (let t = offset; t < 12; t += 3) for (let u = offset; u < 12; u += 3) {
        const top = rotate(key >>> 12, t), bot = rotate(key & 4095, u);
        const k = (capKey(afterTop(top, bot), offset) << 12) | capKey(afterBottom(top, bot), offset);
        if (!map.has(k)) map.set(k, depth + 1);
      }
    }
  }
  return map;
}
let shapeMap: Map<number, number> | undefined;
let capMap: Map<number, number> | undefined;

export function shapeDepth(state: Uint8Array) {
  const key = shapeKey(ringMask(state, 0), ringMask(state, 12));
  return (shapeMap ??= shapes()).get(key) ?? Infinity;
}

export function capDepth(state: Uint8Array) {
  const a = ringMask(state, 0), b = ringMask(state, 12);
  if (normal[a] !== square || normal[b] !== square) return Infinity;
  const top = capKey(ringMask(state, 0, 4), phase(a));
  const bot = capKey(ringMask(state, 12, 4), phase(b));
  return (capMap ??= orientations()).get((top << 12) | bot) ?? Infinity;
}
