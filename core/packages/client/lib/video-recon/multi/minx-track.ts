import { dot, cross, normalize, type CameraPose } from './projection';
import { applyTurn, type Vec3, type Turn } from './geometry';
import {
  puzzle,
  n,
  mid,
  plane,
  slots,
  type Image,
  type Field,
  improve,
  toImage,
  fromImage,
  stateScore,
} from './minx-camera';
import { centerField, capScore } from './minx-outline';

// Track the fixed centres in their own coordinate system. A wide move is
// a shallow turn plus body rotation. Recover its notation after validation.
const turns = puzzle.turns.filter((t) => !t.rotation && !t.token.includes('++') && !t.token.includes('--'));
export const actions: Turn[] = [
  { token: '', inverse: '', spins: [], to: Uint16Array.from(puzzle.solved, (_, k) => k) },
  ...turns,
];
const identity = actions[0];
export type Node = {
  state: Uint8Array;
  pose: CameraPose;
  score: number;
  fit: number;
  action: Turn;
  gain: number;
  margin: number;
  k: number;
  prev?: Node;
};
export function path(node: Node) {
  const out: Node[] = [];
  for (let entry: Node | undefined = node; entry; entry = entry.prev) out.push(entry);
  return out.reverse();
}
function predict(pose: CameraPose, older?: CameraPose) {
  if (!older) return pose;
  const mix = (a: Vec3, b: Vec3): Vec3 => [
    a[0] + (a[0] - b[0]) * 0.66,
    a[1] + (a[1] - b[1]) * 0.66,
    a[2] + (a[2] - b[2]) * 0.66,
  ];
  const right = normalize(mix(pose.right, older.right)),
    toward = normalize(cross(right, mix(pose.up, older.up)));
  const up = cross(toward, right);
  return {
    ...pose,
    x: pose.x + 0.63 * (pose.x - older.x),
    y: pose.y + 0.63 * (pose.y - older.y),
    right,
    up,
    toward,
  };
}
const square = (v: number) => v * v;
export function cost(p: CameraPose, q: CameraPose) {
  const center = square(p.x - q.x) + square(p.y - q.y);
  const tilt = Math.max(0, 3 - dot(p.right, q.right) - dot(p.up, q.up) - dot(p.toward, q.toward));
  return Math.min(1.45, center * 0.019) + Math.min(2.45, tilt * 15) + square(p.scale - q.scale) * 0.23;
}
// Pose search and permutations share the same physical projection. Compute
// deltas on the 26 moving slots instead of rendering all 132 for every turn.
function gains(pose: CameraPose, state: Uint8Array, field: Field) {
  const { x, y, scale, perspective: p, right: r, up: u, toward: z } = pose;
  const { votes } = field;
  const colors = new Float32Array(132 * 12);
  let total = 0;
  for (let id = 0; id < 132; id++) {
    const { center: c, normal } = slots[id];
    const facing = dot(z, normal) - 1.44 * p;
    if (facing < 0.04) continue;
    const weight = Math.min(1, 0.1 + 1.15 * facing);
    total += weight;
    const factor = scale / (1 - p * dot(c, z));
    const px = Math.floor(x + factor * dot(c, r)),
      py = Math.floor(y - factor * dot(c, u));
    if (px < 0 || px >= n || py < 0 || py >= n) continue;
    const i = py * n + px;
    for (let j = 0; j < 12; j++) colors[id * 12 + j] = weight * votes[i + j * plane];
  }
  const options = actions.map((action) => {
    let g = 0;
    if (action.spins.length) {
      for (const slot of action.spins[0].slots) {
        const to = action.to[slot];
        g += colors[12 * to + state[slot]] - colors[12 * to + state[to]];
      }
    }
    g *= 33 / total;
    return { action, gain: g };
  });
  return options.sort((a, b) => b.gain - a.gain);
}

export function seed(state: Uint8Array, pose: CameraPose, k: number): Node {
  return { state, pose, k, score: 0, fit: 0, action: identity, gain: 0, margin: 0 };
}
type Trial = { img: Image; soft: Field; fine: Field };
type Config = { beam: number; candidates: number; penalty: number; steps: number[] };
const defaults = { beam: 12, candidates: 5, penalty: 2.5, steps: [2.5, 1.6, 1, 0.7] };
/** Joint pose/turn beam. Project each candidate before and after the
 * most plausible turns, including an explicit hold prediction. */
export function advance(paths: Node[], k: number, trial: Trial, config: Config = defaults) {
  const { img, soft, fine } = trial;
  const next: Node[] = [];
  const center = centerField(img);
  for (const current of paths) {
    const last = toImage(current.pose, img);
    const target = toImage(predict(current.pose, current.prev?.pose), img);
    const prior = (p: CameraPose) =>
      0.58 * cost(p, target) +
      0.15 * cost(p, last) +
      0.32 * square(p.scale - 20.61) +
      0.002 * (square(p.x - mid) + square(p.y - mid)) -
      center.score(p.x, p.y) * 1.35;
    const align = (p: CameraPose) => stateScore(p, soft, current.state, 0.16) - prior(p) * 0.46;
    let point = align(target) > align(last) ? target : last;
    for (const other of [
      { ...target, x: center.x, y: center.y },
      { ...last, x: center.x, y: center.y },
    ])
      if (align(other) > align(point)) point = other;
    const base = improve(point, align, config.steps);
    const fitted = improve(
      base.pose,
      (p) => stateScore(p, fine, current.state, 0.13) - prior(p) * 0.55,
      [1.1, 0.7, 0.45],
    );
    const options = gains(fitted.pose, current.state, fine);
    const active = options.slice(0, config.candidates);
    if (!active.some((a) => a.action === identity)) active.push({ action: identity, gain: 0 });
    for (const { action, gain } of active) {
      if (action !== identity && gain < 0.08) continue;
      const state = action === identity ? current.state : applyTurn(current.state, action);
      const adjusted = improve(
        fitted.pose,
        (p) => stateScore(p, fine, state, 0.13) - prior(p) * 0.55,
        [1.15, 0.65, 0.35],
      );
      const pose = adjusted.pose;
      const fit = 0.22 * stateScore(pose, fine, state, 0.13) + 0.78 * capScore(pose, fine, state);
      let penalty = 0;
      if (action !== identity) {
        if (dot(action.spins[0].axis, pose.toward) < -0.6) continue;
        penalty = config.penalty + (action.token.includes('2') ? 0.34 : 0);
        if (current.action !== identity) {
          if (action.token === current.action.inverse) penalty += 3;
          else if (action.token.replace(/['2]/g, '') === current.action.token.replace(/['2]/g, ''))
            penalty += 1.8;
          else penalty += 0.46;
        }
      }
      const score = current.score + fit - prior(pose) * 0.64 - penalty;
      next.push({
        state,
        pose: fromImage(pose, img),
        k,
        action,
        fit,
        gain,
        margin: adjusted.score - fitted.score,
        score,
        prev: current,
      });
    }
  }
  next.sort((a, b) => b.score - a.score);
  const out: Node[] = [],
    states = new Set<string>();
  for (const node of next) {
    if (out.length >= config.beam) break;
    const key = String.fromCharCode(...node.state);
    if (states.has(key)) continue;
    states.add(key);
    out.push(node);
  }
  return out;
}
