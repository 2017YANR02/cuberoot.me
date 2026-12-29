import type { Observation } from './pixels';
import { project, facing, type CameraPose } from './projection';
import { applyTurn, type Turn, type Vec3 } from './geometry';
import { slots } from './minx-camera';
import { actions, type Node } from './minx-track';

// The reverse pass favours the centre plus inner vertices. Forward
// verification uses disjoint geometric locations along inset edges.
const offsets = slots.map(({ center, vertices }) => [
  center,
  center,
  center,
  ...vertices.map(
    (v): Vec3 => [
      center[0] * 0.59 + v[0] * 0.41,
      center[1] * 0.59 + v[1] * 0.41,
      center[2] * 0.59 + v[2] * 0.41,
    ],
  ),
]);
const flanks = slots.map(({ center, vertices }) =>
  vertices.flatMap((a, j) => {
    const b = vertices[(j + 1) % vertices.length];
    return [0.32, 0.68].map(
      (f): Vec3 => [
        center[0] * 0.47 + 0.53 * (a[0] * f + b[0] * (1 - f)),
        center[1] * 0.47 + 0.53 * (a[1] * f + b[1] * (1 - f)),
        center[2] * 0.47 + 0.53 * (a[2] * f + b[2] * (1 - f)),
      ],
    );
  }),
);
const mix = Array.from({ length: 12 }, (_, j) =>
  Float32Array.from({ length: 12 }, (_, k) => {
    if (k === j) return 1;
    const a = Math.min(j, k),
      b = Math.max(j, k);
    if (a === 0 && b === 11) return 0.74;
    if (a === 0 && b === 6) return 0.38;
    if (a === 6 && b === 11) return 0.24;
    if (a === 5 && b === 10) return 0.31;
    if ((a === 4 && b === 7) || (a === 1 && b === 9)) return 0.2;
    if (a === 3 && b === 9) return 0.16;
    return 0;
  }),
);
export function readCaps(pose: CameraPose, obs: Observation, outer = false) {
  const tally = new Float32Array(132 * 12);
  const support = new Float32Array(132);
  const dominant = new Uint8Array(132).fill(15);
  const votes = new Float32Array(132 * 12);
  const { width, height, ink } = obs;
  let possible = 0,
    total = 0;
  for (const [id, s] of slots.entries()) {
    const coverage = facing(pose, s.center, s.normal);
    if (coverage < 0.045) continue;
    const visibility = Math.min(1, 0.13 + 1.55 * coverage);
    possible += visibility;
    const points = (outer ? flanks : offsets)[id];
    let intensity = 0,
      best = 0;
    for (const p of points) {
      const [x, y] = project(pose, p);
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      const code = ink[Math.floor(y) * width + Math.floor(x)];
      const c = code & 15;
      if (c >= 12) continue;
      const value = (code >> 4) / 15;
      intensity += value;
      const v = (tally[id * 12 + c] += value);
      if (v > best) {
        best = v;
        dominant[id] = c;
      }
    }
    if (!intensity) continue;
    const weight =
      visibility * Math.min(1, (1.46 * intensity) / points.length) * (0.46 + (0.54 * best) / intensity);
    support[id] = weight;
    total += weight;
    for (let j = 0; j < 12; j++) {
      let val = 0;
      for (let k = 0; k < 12; k++) val += tally[id * 12 + k] * mix[j][k];
      votes[12 * id + j] = weight * (val / intensity - 0.45);
    }
  }
  return { votes, possible, total, support, dominant };
}
export type CapRead = ReturnType<typeof readCaps>;
export function agreement(state: Uint8Array, read: CapRead) {
  const { votes, total, support, dominant } = read;
  let match = 0,
    score = 0,
    visible = 0;
  for (let i = 0; i < 132; i++) {
    score += votes[i * 12 + state[i]];
    const vis = support[i];
    if (vis < 0.19) continue;
    match += vis * mix[state[i]][dominant[i]];
    visible += vis;
  }
  return {
    fraction: match / Math.max(1, visible),
    score,
    visible,
    coverage: total / Math.max(1, read.possible),
  };
}

function altScores(before: Uint8Array, table: Float32Array) {
  const out = actions.map((turn) => {
    let value = 0;
    if (turn.spins.length)
      for (const source of turn.spins[0].slots) {
        const k = turn.to[source];
        value += table[12 * k + before[source]] - table[12 * k + before[k]];
      }
    return { turn, value };
  });
  return out.sort((a, b) => b.value - a.value);
}

/** Compare each turn with a hold and all other directions. Carry a
 * changed sticker through later turns so its emergence from behind a
 * finger contributes only to the original observation. */
export function spans(nodes: Node[], read: CapRead[], history = { window: 20, decay: 11 }) {
  const metrics = nodes.map((node, i) => agreement(node.state, read[i]));
  const cuts = nodes.map((node, i) => (node.action.token ? i : -1)).filter((i) => i > 0);
  const moves = cuts.map((i, index) => {
    const before = nodes[i - 1].state;
    const { action } = nodes[i];
    const horizon = Math.min(nodes.length, i + history.window);
    const next = cuts[index + 1] ?? nodes.length;
    const local = new Float32Array(132 * 12),
      hist = new Float32Array(local.length);
    const current = Uint16Array.from(before, (_, k) => k);
    for (let j = i; j < horizon; j++) {
      const { votes } = read[j];
      const influence = Math.exp((i - j) / history.decay) * Math.min(1, metrics[j].fraction * 1.2);
      for (let k = 0; k < 132; k++) {
        if (j > i) current[k] = nodes[j].action.to[current[k]];
        for (let c = 0; c < 12; c++) {
          const value = votes[12 * current[k] + c];
          if (j < next && j < i + 6) local[12 * k + c] += value;
          hist[12 * k + c] += value * influence;
        }
      }
    }
    const a = altScores(before, local),
      b = altScores(before, hist);
    const localGain = a.find((t) => t.turn === action)!.value;
    const historyGain = b.find((t) => t.turn === action)!.value;

    const runner = b.find((t) => t.turn !== action)!;
    const margin = historyGain - runner.value;
    const fit = metrics.slice(i, next).reduce((s, m) => s + m.fraction, 0) / (next - i);
    const coverage = metrics.slice(i, next).reduce((s, m) => s + m.coverage, 0) / (next - i);
    return { i, step: nodes[i].k, turn: action, localGain, historyGain, margin, fit, coverage };
  });
  return { metrics, moves };
}

const base = (t: Turn) => t.token.replace(/['2]/g, '');
const amount = (t: Turn) => (t.token ? (t.token.includes('2') ? 2 : 1) * (t.token.includes("'") ? -1 : 1) : 0);
const offset = (t: Turn, by: number) => {
  const angle = ((amount(t) + by + 7) % 5) - 2;
  if (!angle) return actions[0];
  return actions.find((a) => base(a) === base(t) && amount(a) === angle)!;
};
/** Individually confident twists around the same axis can hide a joint
 * ambiguity. Transfer up to two fifth-turns between them and reproject
 * every intervening and subsequent state, including the omitted pair. */
export function pairMargins(nodes: Node[], reads: CapRead[]) {
  const turns = nodes.flatMap((n, i) => (n.action.token ? [i] : []));
  const measured = nodes.map((n, i) => agreement(n.state, reads[i]).score);
  const pairs = [];
  for (let a = 0; a < turns.length; a++) {
    const start = turns[a],
      first = nodes[start].action;
    const b = turns.findIndex((index, j) => j > a && base(nodes[index].action) === base(first));
    if (b < 0 || b - a > 5) continue;
    const end = turns[b],
      second = nodes[end].action;
    const trials = [-2, -1, 1, 2].map((delta) => {
      const left = offset(first, delta),
        right = offset(second, -delta);
      let state = nodes[start - 1].state,
        total = 0;
      for (let j = start; j < nodes.length; j++) {
        const step = nodes[j];
        const turn = j === start ? left : j === end ? right : step.action;
        if (turn.token) state = applyTurn(state, turn);
        const score = measured[j] - agreement(state, reads[j]).score;
        total += score * Math.exp(-Math.max(0, j - end) / 14);
      }
      const deltaSize =
        Math.abs(amount(left)) + Math.abs(amount(right)) - Math.abs(amount(first)) - Math.abs(amount(second));
      const margin = total + deltaSize * 0.5;
      return margin;
    });
    pairs.push(Math.min(...trials));
  }
  return pairs;
}
