import type { PuzzleGeometry } from './geometry';
import type { Pose } from './pyram-pose';
import { angle } from './pyram-pose';
import { tipValues } from './pyram-tips';
import { type Choice, stateKey } from './pyram-search';

interface Option {
  perm: number;
  value: number;
}
const edgeSlots = [0, 1, 2, 3, 4, 5];
/** Build hypotheses for the first frame only. Edge pairs in /sim are
 * slots 24..35. Choose each pair once, with even permutation parity and
 * even total flips. This search has no distance-to-solved information. */
function edgePermutations(p: PuzzleGeometry, pose: Pose, top: number) {
  const v = pose.values;
  const pairs = new Float32Array(72);
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 12; j++) {
      const a = p.solved[24 + j],
        b = p.solved[24 + (j ^ 1)];
      pairs[i * 12 + j] = v[4 * (24 + i * 2) + a] + v[4 * (25 + i * 2) + b];
    }
  const order = edgeSlots
    .slice()
    .sort(
      (i, j) => Math.max(...pairs.subarray(12 * j, 12 * j + 12)) - Math.max(...pairs.subarray(12 * i, 12 * i + 12)),
    );
  const best = new Float32Array(7);
  const ranks = order.map((i) => {
    const ids = Array.from({ length: 12 }, (_, j) => j);
    return ids.sort((a, b) => pairs[12 * i + b] - pairs[12 * i + a]);
  });
  for (let i = 5; i >= 0; i--) best[i] = best[i + 1] + pairs[order[i] * 12 + ranks[i][0]];
  const options: Option[] = [];
  let threshold = -Infinity;
  function dfs(pos: number, perm: number, mask: number, odd: number, flip: number, score: number) {
    if (pos === 6) {
      if (odd || flip || score <= threshold + 1e-5) return;
      options.push({ perm, value: score });
      options.sort((a, b) => b.value - a.value);
      if (options.length > top) options.pop();
      if (options.length === top) threshold = options.at(-1)!.value;
      return;
    }
    const i = order[pos];
    for (const j of ranks[pos]) {
      const piece = j >> 1;
      if (mask & (1 << piece)) continue;
      if (pos === 5 && (j & 1) !== flip) continue;
      const value = score + pairs[i * 12 + j];
      if (value + best[pos + 1] <= threshold + 1e-5) break;
      let parity = odd;
      for (let k = 0; k < pos; k++) {
        const r = order[k];
        if (((perm >> (4 * r + 1)) & 7) > piece !== r > i) parity ^= 1;
      }
      dfs(pos + 1, perm | (j << (i * 4)), mask | (1 << piece), parity, flip ^ (j & 1), value);
    }
  }
  dfs(0, 0, 0, 0, 0, 0);
  return options;
}
export function starts(p: PuzzleGeometry, rows: Pose[], index: number, capacity: number) {
  const candidates: Choice[] = [];
  let highest = -Infinity;
  const seen = new Map<string, Choice[]>();
  for (const pose of rows) {
    const v = pose.values;
    const upper = pose.best - pose.total * 0.62 + pose.seed.score * 0.24;
    if (upper < highest - 2.5) continue;
    const initial = p.solved;
    const ctrs: Option[][] = [];
    const tips = new Float32Array(12);
    for (let i = 0; i < 4; i++) {
      const n = i * 6 + 3;
      const opts: Option[] = [];
      for (let t = 0; t < 3; t++) {
        let total = 0;
        for (let j = 0; j < 3; j++) total += v[(n + j) * 4 + initial[n + ((j + t) % 3)]];
        opts.push({ perm: t, value: total });
      }
      ctrs.push(opts.sort((a, b) => b.value - a.value));
    }
    // The four centre orientations are independent trits.
    const center: Option[] = [];
    for (let code = 0; code < 81; code++) {
      let ix = code,
        perm = 0,
        value = 0;
      for (let k = 0; k < 4; k++) {
        const op = ctrs[k][ix % 3];
        ix = (ix / 3) | 0;
        perm |= op.perm << (k * 2);
        value += op.value;
      }
      center.push({ perm, value });
    }
    center.sort((a, b) => b.value - a.value);
    let tipMass = 0;
    for (let i = 0; i < 4; i++) {
      tipValues(v, initial, i, tips);
      tipMass += Math.max(tips[i * 3], tips[i * 3 + 1], tips[i * 3 + 2]);
    }
    const base = tipMass + pose.seed.score * 0.24 - pose.total * 0.62;
    const edges = edgePermutations(p, pose, 24);
    const top = base + center[0].value + edges[0].value;
    if (top < highest - 2.2) continue;
    highest = Math.max(highest, top);
    for (let i = 0; i < Math.min(6, center.length); i++) {
      const c = center[i];
      if (c.value < center[0].value - 0.85) break;
      const s = p.solved.slice();
      const belief = new Float32Array(12);
      for (let k = 0; k < 4; k++) {
        const r = k * 6,
          t = (c.perm >> (k * 2)) & 3;
        for (let j = 0; j < 3; j++) s[r + j] = s[r + j + 3] = initial[r + ((j + t) % 3)];
        tipValues(v, s, k, belief);
        const best = Math.max(belief[k * 3], belief[k * 3 + 1], belief[k * 3 + 2]);
        for (let j = k * 3; j < k * 3 + 3; j++) belief[j] -= best;
      }
      for (const edge of edges) {
        const score = base + c.value + edge.value;
        if (score < highest - 2.2) break;
        const state = s.slice();
        for (let k = 0; k < 6; k++) {
          const j = (edge.perm >> (k * 4)) & 15;
          state[24 + k * 2] = p.solved[24 + j];
          state[25 + k * 2] = p.solved[24 + (j ^ 1)];
        }
        candidates.push({
          state,
          score,
          key: stateKey(state),
          pose,
          index,
          lastTurnIndex: index - 100,
          belief,
          delta: 0,
          visual: score,
        });
      }
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  const output: Choice[] = [];
  for (const q of candidates) {
    const list = seen.get(q.key);
    if (list) {
      if (list.length >= 2 || list.some((z) => angle(z.pose.verts, q.pose.verts, [0, 1, 2, 3]) < 0.7)) continue;
      list.push(q);
    } else seen.set(q.key, [q]);
    output.push(q);
    if (output.length >= capacity) break;
  }
  return output;
}
