import { applyTurn, type Turn } from './geometry';
import { puzzle } from './skewb-pose';

// Factor a blind opening into two legal orbits with UFR held fixed.
// Enumerating 8,748 corner patterns and 360 centre permutations separately
// keeps the complete 3,149,280-state product out of memory. This is a
// permutation index only. It contains no moves leading to a solution.
const generators = puzzle.turns.filter(
  (t) => !t.rotation && t.to[0] === 0 && t.to[1] === 1 && t.to[2] === 2 && !t.token.endsWith("'"),
);
function orbit(lo: number, hi: number) {
  const home = puzzle.solved.slice(lo, hi);
  const queue = [home],
    seen = new Set([String.fromCharCode(...home)]);
  for (const state of queue) {
    for (const turn of generators) {
      const next = new Uint8Array(hi - lo);
      for (let i = lo; i < hi; i++) next[turn.to[i] - lo] = state[i - lo];
      const key = String.fromCharCode(...next);
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push(next);
    }
  }
  return queue;
}
let corners: Uint8Array[] | undefined, centres: Uint8Array[] | undefined;
function evidence(group: Uint8Array[], offset: number, features: Float32Array, g: Turn, threshold: number) {
  const values = new Float32Array(group.length);
  let max = -Infinity;
  const width = group[0].length;
  for (let i = 0; i < group.length; i++) {
    let value = 0;
    const row = group[i];
    for (let j = 0; j < width; j++) value += features[g.to[j + offset] * 6 + row[j]];
    values[i] = value;
    max = Math.max(max, value);
  }
  const items: { i: number; score: number }[] = [];
  for (let i = 0; i < group.length; i++) if (values[i] >= max - threshold) items.push({ i, score: values[i] });
  items.sort((a, b) => b.score - a.score);
  return { items, max };
}
export function openingCandidates(
  frames: { features: Float32Array; score: number }[],
  rotations: Turn[],
  width: number,
) {
  corners ??= orbit(0, 24);
  centres ??= orbit(24, 30);
  type Option = { v: number; r: number; quality: number; score: number; c: number; z: number };
  const list: Option[] = [];
  let peak = -Infinity;
  for (let v = 0; v < Math.min(frames.length, 5); v++) {
    const { features, score } = frames[v];
    for (let r = 0; r < rotations.length; r++) {
      const g = rotations[r];
      const cs = evidence(corners, 0, features, g, 1.2);
      const zs = evidence(centres, 24, features, g, 1.2);
      const bound = score + cs.max + zs.max;
      if (bound < peak - 1.15) continue;
      peak = Math.max(peak, bound);
      let added = 0;
      for (const c of cs.items) {
        if (added >= width || score + c.score + zs.max < peak - 1.15) break;
        for (const z of zs.items) {
          const quality = c.score + z.score;
          if (score + quality < peak - 1.15 || added >= width) break;
          list.push({ v, r, quality, score: score + quality, c: c.i, z: z.i });
          added++;
        }
      }
    }
  }
  list.sort((a, b) => b.score - a.score);
  const out = [];
  for (const p of list.slice(0, width)) {
    const s = new Uint8Array(30);
    s.set(corners[p.c]);
    s.set(centres[p.z], 24);
    const state = applyTurn(s, rotations[p.r]);
    out.push({ v: p.v, last: 0, age: 99, score: p.score, quality: p.quality, state });
  }
  return out;
}
