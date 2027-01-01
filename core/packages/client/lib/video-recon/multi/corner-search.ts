import { meetFrontiers } from './cube-frontier';
import { rigidOrientations } from './cube-geometry';
import { applyTurn } from './geometry';
import type { CameraPose } from './projection';
import { puzzle, type CornerPose } from './corner-pose';
import { clamp } from './corner-observation';

export const rotations = rigidOrientations(puzzle);
const id = rotations.find((r) => r.to.every((i, k) => k === i))!;
const actions = [id, ...puzzle.turns.filter((t) => !t.rotation && !t.setupOnly)];
if (actions.length !== 19) throw new Error('Expected 18 face turns');
const faces = 'URFDLB';
const rFace = rotations.map((r) => faces.split('').map((_, j) => Math.floor(r.to[4 * j] / 4)));
export const rotMatrices = rFace.map((a) =>
  [1, 0, 2].map((j) => {
    const k = a[j],
      sign = k < 3 ? 1 : -1;
    return [sign, [1, 0, 2][k % 3]];
  }),
);
const permutation = rotations.map((r) => actions.map((a) => r.to.map((index) => a.to[index])));
const invPerm = permutation.map((t) =>
  t.map((p) => {
    const a = new Uint8Array(24);
    for (let i = 0; i < 24; i++) a[p[i]] = i;
    return a;
  }),
);

/** Match physical camera directions up to the 24 symmetries. */
function nearest(p: CameraPose, q: CameraPose) {
  const c = (i: number, j: number) => p.right[i] * q.right[j] + p.up[i] * q.up[j] + p.toward[i] * q.toward[j];
  const a = [c(0, 0), c(0, 1), c(0, 2), c(1, 0), c(1, 1), c(1, 2), c(2, 0), c(2, 1), c(2, 2)];
  let max = -3,
    r = 0;
  for (let k = 0; k < 24; k++) {
    const m = rotMatrices[k];
    const v = a[m[0][1]] * m[0][0] + a[3 + m[1][1]] * m[1][0] + a[6 + m[2][1]] * m[2][0];
    if (v > max) {
      max = v;
      r = k;
    }
  }
  return { r, angle: (Math.acos(clamp((max - 1) / 2, -1, 1)) * 180) / Math.PI };
}
/** Two stickers on each corner determine the third by handedness.
 * Sixteen base-six digits plus a pose index fit exactly in a JS number.
 * The key deliberately keeps the pose to make a join physically valid. */
function keyFromPerm(s: Uint8Array, inv: Uint8Array) {
  let b = 0;
  for (let k = 0; k < 4; k++) b = b * 6 + s[inv[k]];
  for (let k = 8; k < 16; k++) b = b * 6 + s[inv[k]];
  for (let k = 20; k < 24; k++) b = b * 6 + s[inv[k]];
  return b;
}
const identitySlots = Uint8Array.from({ length: 24 }, (_, i) => i);
export function stateKey(s: Uint8Array) {
  return keyFromPerm(s, identitySlots);
}
const K = 6 ** 16;
const roots = (s: Uint8Array) => rotations.map((r, k) => ({ state: applyTurn(s, r), r: k }));
export interface Particle {
  pose: number;
  state: Uint8Array;
  key: number;
  score: number;
  action: number;
  rotation: number;
  prior?: Particle;
  quality: number;
  frame: number;
}
type Params = {
  width: number;
  top: number;
  shift: number;
  gain: number;
  geom: number;
  angle: number;
  motion: number;
  half: number;
  scale: number;
};
const defaults: Params = {
  width: 180,
  top: 8,
  shift: 0.66,
  gain: 1.85,
  geom: 6,
  angle: 1.04,
  motion: 1.45,
  half: 1.32,
  scale: 10,
};
export interface View {
  pose: CornerPose;
  score: number;
  features: Float32Array;
  slots: Uint8Array;
  confidence: number;
}
export interface FrameProposals {
  time: number;
  poses: CornerPose[];
  /** Pixel change relative to the preceding frame. */
  movement: number;
}

/** A still object followed by a lift is probably on the mat. A bright
 * patch below the outline is more likely to belong to the table.
 * Keep a soft prior so held and overhead views remain possible. */
function beforeLift(input: FrameProposals[]) {
  let end = 1;
  while (end < input.length && input[end].movement < 0.16) end++;
  if (end === input.length || input[end - 1].time - input[0].time < 0.18) return 0;
  const anchor = input[0].poses[0];
  for (let j = end; j < input.length && input[j].time - input[end].time < 0.38; j++) {
    if (input[j].poses[0].y < anchor.y - 1.41 * anchor.scale) return end;
  }
  return 0;
}

function tablePoses(frame: FrameProposals) {
  const poses = frame.poses.map((p) => {
    const downside = Math.max(0, -p.toward[1] - 0.025);
    const upright = clamp(2 * (p.up[1] - 0.45), 0, 1);
    return { ...p, score: p.score - 2 * downside * upright };
  });
  return { ...frame, poses: poses.sort((a, b) => b.score - a.score) };
}
/** Keep competing attitudes while discounting mixtures at occlusion
 * boundaries. An unobserved sticker carries no positive or negative vote. */
function shortlist(raw: FrameProposals, config: Params) {
  const out: View[] = [];
  for (const p of raw.poses) {
    if (out.some(({ pose: q }) => Math.hypot(p.x - q.x, p.y - q.y) < 0.5 * q.scale && nearest(p, q).angle < 11))
      continue;
    const score = (p.score - raw.poses[0].score) * config.geom;
    const features = new Float32Array(144),
      slots: number[] = [];
    let confidence = 0;
    for (let j = 0; j < 24; j++) {
      let best = 0,
        sum = 0;
      for (let c = 0; c < 6; c++) {
        const v = p.appearance[j * 6 + c];
        best = Math.max(best, v);
        sum += v;
      }
      if (best < 0.08) continue;
      slots.push(j);
      const certainty = Math.max(0.15, (2 * best - sum) / best);
      confidence += certainty * best;
      for (let c = 0; c < 6; c++) {
        features[j * 6 + c] = (p.appearance[j * 6 + c] - config.shift * best) * config.gain * certainty;
      }
    }
    out.push({ pose: p, score, features, slots: Uint8Array.from(slots), confidence });
    if (out.length >= config.top) break;
  }
  return out;
}
/** The actual grip may move freely. Adjacent cameras pay for angular
 * change only after choosing the nearest physical cube symmetry. */
function bridge(a: View[], b: View[], config: Params) {
  return a.map(({ pose: p }) =>
    b.map(({ pose: q }) => {
      const { r, angle } = nearest(p, q);
      const center = Math.hypot(p.x - q.x, p.y - q.y) / (p.scale + q.scale);
      const diff = Math.log(p.scale / q.scale);
      const value = -(
        Math.min(2.5, center * center * 1.8) +
        config.scale * diff * diff +
        config.angle * (angle / 30) ** 1.7
      );
      return { r, value };
    }),
  );
}
const penalty = (a: number, cfg: Params) =>
  !a ? 0 : cfg.motion * (actions[a].token.endsWith('2') ? cfg.half : 1);
function emission(f: Float32Array, state: Uint8Array) {
  let value = 0;
  for (let i = 0; i < 24; i++) value += f[i * 6 + state[i]];
  return value;
}

function root(views: View[], initial: Uint8Array, frame: number) {
  const out: Particle[] = [],
    hypotheses = roots(initial);
  for (const [pose, row] of views.entries())
    for (const { state, r } of hypotheses) {
      const quality = emission(row.features, state);
      out.push({
        pose,
        state,
        key: pose * K + stateKey(state),
        score: row.score + quality,
        action: 0,
        rotation: r,
        quality,
        frame,
      });
    }
  out.sort((a, b) => b.score - a.score);
  return out;
}
interface Option {
  prior: Particle;
  action: number;
  rotation: number;
  pose: number;
  score: number;
  quality: number;
}
const direction = actions.map((a) => (a.token.endsWith('2') ? 2 : a.token.endsWith("'") ? 3 : 1));
function consecutive(first: number, second: number, rotation: number, reverse = false) {
  if (!first || !second) return 0;
  const face = rFace[rotation][faces.indexOf(actions[first].token[0])];
  if (face % 3 !== faces.indexOf(actions[second].token[0]) % 3) return 0;
  return (direction[first] + (reverse ? -1 : 1) * direction[second]) % 4 === 0 ? 4 : 1;
}
/** Permit a hold or one of the 18 physical layer changes between adjacent
 * samples. Retain several poses even in an apparently decisive frame. */
function extend(
  previous: Particle[],
  before: View[],
  after: View[],
  config: Params,
  frame: number,
  movement: number,
) {
  const links = bridge(before, after, config),
    options: Option[] = [];
  // A jittering grid fit on consecutive still frames should not count as
  // a physical turn. Use the same transition cost in both directions.
  const still = Math.max(0, 0.18 - movement) * 16;
  const penalties = actions.map((_, a) => penalty(a, config) + (a ? still : 0));
  const maxBest = new Float64Array(after.length);
  for (let k = 0; k < after.length; k++) maxBest[k] = after[k].confidence * config.gain * (1 - config.shift);
  let max = -Infinity;
  for (const p of previous) {
    const state = p.state;
    const map = links[p.pose];
    for (let v = 0; v < after.length; v++) {
      const { r, value } = map[v];
      const row = after[v],
        base = p.score + value + row.score;
      if (base + maxBest[v] < max - 6) continue;
      const perm = invPerm[r],
        { features: f, slots } = row;
      for (let a = 0; a < perm.length; a++) {
        const alias = perm[a];
        let quality = 0;
        // Pull just the observed slots back through this candidate.
        for (let i = 0; i < slots.length; i++) {
          const k = slots[i];
          quality += f[k * 6 + state[alias[k]]];
        }
        const score = base - penalties[a] + quality - consecutive(p.action, a, r);
        if (score < max - 6) continue;
        max = Math.max(max, score);
        options.push({ prior: p, action: a, rotation: r, pose: v, score, quality });
      }
    }
  }
  options.sort((a, b) => b.score - a.score);
  const out: Particle[] = [],
    keys = new Set<number>(),
    poseQuota = new Int32Array(after.length);
  for (const option of options) {
    const { prior, action, rotation, pose } = option;
    const inv = invPerm[rotation][action],
      s = prior.state;
    const key = pose * K + keyFromPerm(s, inv);
    if (keys.has(key) || poseQuota[pose] > 0.63 * config.width) continue;
    keys.add(key);
    poseQuota[pose]++;
    const state = new Uint8Array(24);
    for (let i = 0; i < 24; i++) state[i] = s[inv[i]];
    out.push({ ...option, key, state, frame });
    if (out.length >= config.width) break;
  }
  return out;
}

function chain(from: Particle) {
  const path: Particle[] = [];
  for (let n: Particle | undefined = from; n; n = n.prior) path.push(n);
  return path;
}
export interface Trajectory {
  path: Particle[];
  views: View[][];
  forward: Particle[];
  backward: Particle[];
  candidates: number;
  matches: number;
}
/** Start a backward pass at the observed finish. A supplied setup adds
 * a forward beam which must meet it at an identical oriented state.
 * Without a setup, an unrestricted forward pass provides a second,
 * per-frame consistency signal. It cannot supply a missing end state. */
export function cornerSearch(
  raw: FrameProposals[],
  opening?: Uint8Array,
  recovering = false,
  observe?: (index: number, pose: CameraPose, state: Uint8Array, reverse: boolean) => void,
): Trajectory | undefined {
  if (!raw.length || raw.some((f) => !f.poses.length)) return;
  const settings = recovering ? { ...defaults, width: 320 } : defaults;
  const lift = beforeLift(raw);
  const frames = raw.map((f, i) => shortlist(i < lift ? tablePoses(f) : f, settings));
  const n = frames.length;
  if (!n || frames.some((f) => !f.length)) return;
  let backward = root(frames[n - 1], puzzle.solved, n - 1);
  const cuts: Particle[][] = [];
  cuts[n - 1] = backward;
  let candidates = backward.length;
  for (let i = n - 2; i >= 0; i--) {
    backward = extend(backward, frames[i + 1], frames[i], settings, i, raw[i + 1].movement);
    if (!backward.length) return;
    candidates += backward.length;
    if (opening) cuts[i] = backward;
    observe?.(i, frames[i][backward[0].pose].pose, backward[0].state, true);
  }
  const direct = chain(backward[0]);
  let forward = root(frames[0], opening ?? backward[0].state, 0);
  let matches = 0;
  let meeting: { f: Particle; b: Particle; score: number } | undefined;
  for (let i = 0; i < n; i++) {
    if (i) forward = extend(forward, frames[i - 1], frames[i], settings, i, raw[i].movement);
    if (!forward.length) return;
    candidates += forward.length;
    if (!opening) continue;
    observe?.(i, frames[i][forward[0].pose].pose, forward[0].state, false);
    const hit = meetFrontiers(forward, cuts[i], node => node.key, (f, b) =>
      f.score + b.score - f.quality - frames[i][f.pose].score -
      consecutive(f.action, b.action, rotations.indexOf(id), true));
    matches += hit.matches;
    if (hit.best && (!meeting || hit.best.score > meeting.score)) meeting = hit.best;
  }
  if (opening && !meeting) return;
  const path = meeting ? chain(meeting.f).reverse().concat(chain(meeting.b).slice(1)) : direct;
  return { views: frames, path, forward: chain(forward[0]).reverse(), backward: direct, candidates, matches };
}
