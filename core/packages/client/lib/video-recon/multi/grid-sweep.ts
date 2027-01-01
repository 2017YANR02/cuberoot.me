import type { ObserveCube } from './cube-preview';
import { fixedReadout, samplingCaps } from './evidence';
import type { PuzzleGeometry, Spin, Turn, Vec3 } from './geometry';
import type { GridFrame } from './grid-observation';
import { openTrack } from './grid-open-locate';
import { rotate, type CameraPose } from './projection';

// A fast double turn spans several pictures. Comparing just the two
// endpoints misreads the half-turned stickers as an extra layer change.
const WINDOW = 5;

function observe(frame: GridFrame, pose: CameraPose, puzzle: PuzzleGeometry, caps: ReturnType<typeof samplingCaps>) {
  // Expand one archived map once and release it with the sliding window.
  const pixels = { ...frame };
  function sample(view: CameraPose) {
    const { values, counts } = fixedReadout(puzzle, caps, openTrack(pixels, view));
    // Some caps pick up the seam of the layer in front of them. Reduce
    // the mismatch cost during search only. Verification uses the raw data.
    for (let i = 0, k = 0; i < counts.length; i++) {
      for (let c = 0; c < 6; c++) values[k++] += .16 * counts[i];
    }
    return values;
  }
  const fixed = sample(pose);
  const angles = new Map<number, Float32Array>();
  function moving(spin: Spin, remaining: number) {
    // Every width on one axis shares the same camera for a given angle.
    // cubeGeometry uses a fixed negative unit axis in each dimension.
    const angle = Math.round(remaining * spin.radians / Math.PI * 12);
    if (!angle) return fixed;
    const key = 32 * spin.axis.findIndex(v => v !== 0) + angle;
    let value = angles.get(key);
    if (!value) {
      const v = (u: Vec3) => rotate(u, spin.axis, angle * Math.PI / 12);
      value = sample({ ...pose, right: v(pose.right), up: v(pose.up), toward: v(pose.toward) });
      angles.set(key, value);
    }
    return value;
  }
  return { fixed, moving };
}

interface Action {
  turn: Turn;
  root: string;
  base: number;
  half: boolean;
  delta: Float32Array;
}

function actionsFor(puzzle: PuzzleGeometry, inner: boolean) {
  const n = Number(puzzle.id[0]);
  const actions: Action[] = [];
  for (const turn of puzzle.turns) {
    if (turn.setupOnly && !turn.token.endsWith("2'")) continue;
    const wide = /^(?:[URFDLB]|\d+[URFDLB]w)/.test(turn.token);
    if (!turn.rotation && !wide && !inner) continue;
    const { radians, slots } = turn.spins[0];
    const depth = (slots.length - n * n) / (4 * n);
    const half = Math.abs(radians) > 2;
    const cost = wide ? .55 * (Math.min(depth, n - depth) - 1) : 3;
    actions.push({
      turn, half, base: 3.05 + cost + (half ? .35 : 0), root: turn.token.replace(/2?'?$/, ''),
      delta: new Float32Array(slots.length * 6),
    });
  }
  return actions;
}

export interface SweepPoint {
  index: number;
  state: Uint8Array;
  gain: number;
  action?: Turn;
  score: number;
  next?: SweepPoint;
  last?: number;
  root?: string;
}

interface Proposal {
  score: number;
  gain: number;
  next: SweepPoint;
  action?: Action;
}

function bestPaths(proposals: Proposal[], index: number, width: number) {
  const output: SweepPoint[] = [];
  const seen = new Set<string>();
  proposals.sort((a, b) => b.score - a.score);
  for (const { action, next, gain, score } of proposals) {
    let state = next.state;
    if (action) {
      const { to } = action.turn;
      state = new Uint8Array(to.length);
      for (let j = 0; j < to.length; j++) state[j] = next.state[to[j]];
    }
    const key = String.fromCharCode(...state);
    if (seen.has(key)) continue;
    seen.add(key);
    output.push({
      score, state, gain, index, next, action: action?.turn, root: action?.root ?? next.root,
      last: action ? index : next.last,
    });
    if (output.length === width) break;
  }
  return output;
}

/** Estimate the path into an independently verified state. At each
 * picture compare all feasible starts of moves lasting one to five
 * samples against holding still. Only changed cells need to be rescored.
 * Keep signed half turns separate until after scoring the moving caps. */
export function sweepGrid(
  puzzle: PuzzleGeometry, frames: GridFrame[], poses: CameraPose[], terminal: Uint8Array | readonly Uint8Array[],
  progress: (fraction: number) => void, width = 40, inner = false,
  start?: Uint8Array | readonly Uint8Array[],
  options?: { observe?: ObserveCube; fromStart?: boolean; deadline?: number },
) {
  const caps = samplingCaps(puzzle);
  const actions = actionsFor(puzzle, inner);
  const end = poses.length - 1;
  const layers: SweepPoint[][] = [];
  const reads: ReturnType<typeof observe>[] = [];
  const terminals = Array.isArray(terminal) ? terminal : [terminal];
  layers[end] = terminals.map(state => ({ state, score: 0, gain: 0, index: end }));
  let candidates = 0;
  for (let i = end - 1; i >= 0; i--) {
    if (options?.deadline != null && performance.now() >= options.deadline) {
      // Discard the interrupted sweep. Never join a truncated half.
      return { path: [], candidates, layers: [] };
    }
    const row = reads[i % WINDOW] = observe(frames[i], poses[i], puzzle, caps);
    const proposals: Proposal[] = [];
    const base = row.fixed.slice();
    for (let d = 1; d <= Math.min(end - i, WINDOW); d++) {
      const j = i + d;
      if (d > 1) {
        const extra = reads[(j - 1) % WINDOW].fixed;
        for (let k = 0; k < base.length; k++) base[k] += extra[k];
      }
      for (const { turn, half, delta } of actions) {
        if (half && d < 2) continue;
        const spin = turn.spins[0], slots = spin.slots;
        for (let k = 0, h = 0; k < slots.length; k++) {
          let p = 6 * slots[k], q = 6 * turn.to[slots[k]];
          for (let z = 0; z < 6; z++) delta[h++] = row.fixed[p++] - base[q++];
        }
        for (let t = 1; t < d; t++) {
          const view = reads[(i + t) % WINDOW].moving(spin, 1 - t / d);
          for (let k = 0, h = 0; k < slots.length; k++) {
            let q = 6 * turn.to[slots[k]];
            for (let z = 0; z < 6; z++) delta[h++] += view[q++];
          }
        }
      }
      for (const next of layers[j]) {
        const { state } = next;
        let fixed = 0;
        for (let k = 0; k < state.length; k++) fixed += base[6 * k + state[k]];
        const prior = next.score + fixed;
        if (d === 1) proposals.push({ next, score: prior, gain: 0 });
        for (const action of actions) {
          const { turn, half, delta, root } = action;
          if (half && d < 2) continue;
          const slots = turn.spins[0].slots;
          let gain = 0;
          for (let k = 0; k < slots.length; k++) gain += delta[6 * k + state[turn.to[slots[k]]]];
          if (gain < -2 && d > 1) continue;
          const repeat = next.root === root && next.last !== undefined ? 3 / (1 + .3 * (next.last - j)) : 0;
          const cost = action.base + .14 * (d / (half ? 1.55 : 1) - 2.6) ** 2;
          proposals.push({ action, next, gain, score: prior + gain - cost - repeat });
        }
      }
    }
    candidates += proposals.length;
    layers[i] = bestPaths(proposals, i, width);
    options?.observe?.(frames[i].time, frames[i].width, poses[i], layers[i][0].state, !options.fromStart);
    if (!(i & 7)) progress(1 - i / end);
  }
  const path: SweepPoint[] = [];
  const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((value, i) => value === b[i]);
  const starts = !start ? [] : Array.isArray(start) ? start : [start];
  const root = starts.length ? layers[0].find(row => starts.some(state => same(row.state, state))) || layers[0][0] : layers[0][0];
  for (let p: SweepPoint | undefined = root; p; p = p.next) path.push(p);
  return { path, candidates, layers };
}
