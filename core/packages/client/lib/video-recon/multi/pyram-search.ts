import { alignTips, initialBelief, evaluatePose } from './pyram-tips';
import type { Observation } from './pyram-observation';
import type { PuzzleGeometry, Turn } from './geometry';
import { R, type Model, type Pose, angle, agreement } from './pyram-pose';

export interface Choice {
  score: number;
  state: Uint8Array;
  key: string;
  pose: Pose;
  index: number;
  previous?: Choice;
  move?: Turn;
  lastTurnIndex: number;
  lastMove?: Turn;
  belief: Float32Array;
  delta: number;
  visual: number;
}
export interface Context {
  puzzle: PuzzleGeometry;
  frames: Observation[];
  poses: Pose[][];
  width: number;
  model: Model;
  rois: { x: number; y: number; size: number }[];
}
export function stateKey(state: Uint8Array) {
  let s = '';
  for (let i = 0; i < 36; i += 4)
    s += String.fromCharCode((state[i] << 6) | (state[i + 1] << 4) | (state[i + 2] << 2) | state[i + 3]);
  return s;
}
function actions(puzzle: PuzzleGeometry, back: boolean) {
  return puzzle.turns
    .filter((t) => !t.rotation && !t.setupOnly && t.token[0] < 'a')
    .map((t) => {
      const map = new Uint16Array(36);
      if (back) map.set(t.to);
      else for (let i = 0; i < 36; i++) map[t.to[i]] = i;
      return { turn: t, map };
    });
}

interface Neighbor {
  pose: Pose;
  cost: number;
}
function base(p: Pose) {
  return p.seed.score * 0.24 - p.total * 0.62;
}
export function matched(p: Pose, s: Uint8Array) {
  return agreement(p, s) + base(p);
}
export function poseCost(a: Pose, b: Pose, ratio: number, width: number, stiffness: number) {
  const x = a.verts,
    y = b.verts;
  let dot = 0;
  for (let i = 0; i < 12; i++) dot += x[i] * y[i];
  const angle = 1.5 - dot * (3 / (8 * R * R));
  const d2 = ((a.seed.x - b.seed.x) ** 2 + (a.seed.y - b.seed.y) ** 2) / (width * width);
  const dz = (a.seed.scale / b.seed.scale - 1) ** 2;
  const spread = (ratio + 0.3) * (0.8 + Math.min(2, d2 * 20));
  return Math.min(4, (angle * stiffness) / spread) + Math.min(1.2, d2 * 3 + dz * 7);
}
function neighborhood(prev: Pose[], next: Pose[], dt: number, width: number, limit: number) {
  const mx = Math.min(1.8, Math.max(0.6, dt * 30));
  const lists = new Map<Pose, Neighbor[]>();
  for (const a of prev) {
    const neighbors: Neighbor[] = [];
    for (const b of next) {
      const cost = poseCost(a, b, mx, width, 5.5);
      if (cost < 3.35) neighbors.push({ pose: b, cost });
    }
    neighbors.sort((x, y) => x.cost - y.cost);
    lists.set(a, neighbors.slice(0, limit));
  }
  return lists;
}
// Compare the colours carried by the proposed physical permutation
// against leaving the same stickers in place. Hidden samples contribute zero.
function transport(a: Pose, b: Pose, t: Turn, map: Uint16Array) {
  let sum = 0;
  const v = a.values,
    w = b.values,
    c = a.visible,
    d = b.visible;
  for (const i of t.spins[0].slots) {
    const j = map[i],
      u = 4 * i,
      s = 4 * j;
    sum +=
      w[u] * (v[s] - v[u]) +
      w[u + 1] * (v[s + 1] - v[u + 1]) +
      w[u + 2] * (v[s + 2] - v[u + 2]) +
      w[u + 3] * (v[s + 3] - v[u + 3]) -
      0.55 * d[i] * (c[j] - c[i]);
  }
  return sum;
}
function apply(m: Uint16Array, state: Uint8Array) {
  const now = new Uint8Array(36);
  for (let i = 0; i < 36; i++) now[i] = state[m[i]];
  return now;
}
function retain(rows: Choice[], limit: number) {
  rows.sort((a, b) => b.score - a.score);
  const chosen: Choice[] = [];
  const seen = new Map<string, Choice[]>();
  for (const row of rows) {
    const prev = seen.get(row.key);
    if (prev) {
      if (prev.length >= 2 || prev.some((v) => angle(v.pose.verts, row.pose.verts, [0, 1, 2, 3]) < 0.5))
        continue;
      prev.push(row);
    } else seen.set(row.key, [row]);
    chosen.push(row);
    if (chosen.length >= limit) break;
  }
  return chosen;
}
export interface Config {
  width: number;
  main: number;
  tip: number;
  flow: boolean;
}
/** One main turn or hold between neighbouring samples, with a separate
 * transition model for the tips. Run in both directions. The inverse pass
 * changes only the motion map, preserving the forward display token. */
export function beam(
  context: Context,
  state: Uint8Array,
  start: number,
  end: number,
  conf: Config,
  alternatives?: Choice[],
) {
  const { puzzle, frames, poses, width } = context;
  const back = start > end,
    step = back ? -1 : 1;
  const changes = actions(puzzle, back);
  const opening = state,
    prior = initialBelief(state);
  state = alignTips(state);
  const first = poses[start].map((p) => ({
    key: stateKey(state),
    score: matched(p, opening),
    state,
    pose: p,
    index: start,
    lastTurnIndex: start - step * 100,
    belief: prior,
    delta: 0,
    visual: matched(p, opening),
  }));
  let beam: Choice[] = alternatives ?? first.sort((a, b) => b.score - a.score).slice(0, 12);
  const history: Choice[][] = [];
  history[start] = beam;
  for (let k = start + step; back ? k >= end : k <= end; k += step) {
    const dt = Math.abs(frames[k].time - frames[k - step].time);
    const eligible = [...new Set(beam.map((q) => q.pose))];
    const neighbors = neighborhood(eligible, poses[k], dt, width, conf.flow ? 16 : 12);
    const next: Choice[] = [];
    let highest = -Infinity;
    for (const row of beam) {
      const near = neighbors.get(row.pose)!;
      if (!near.length) continue;
      let hold = 0;
      for (let op = -1; op < changes.length; op++) {
        const change = changes[op],
          t = change?.turn;
        const age = row.lastMove ? Math.abs(frames[k].time - frames[row.lastTurnIndex].time) : Infinity;
        let penalty = t ? conf.main : 0;
        if (t && row.lastMove && t.token[0] === row.lastMove.token[0]) {
          if (age < 0.05) continue;
          penalty += row.lastMove.token === t.token ? 3.4 : 1.2;
        }
        if (t && age < 0.07) penalty += Math.max(0, (0.07 - age) * 20);
        const nextState = t ? apply(change.map, row.state) : row.state;
        let value = -Infinity,
          which = -1;
        for (let j = 0; j < near.length; j++) {
          let score = evaluatePose(near[j].pose, nextState, row.belief, conf.tip) - near[j].cost;
          if (conf.flow && t) score += 0.5 * transport(row.pose, near[j].pose, t, change.map);
          if (score > value) {
            value = score;
            which = j;
          }
        }
        if (!t) hold = value;
        const score = row.score + value - penalty;
        if (score < highest - 10) continue;
        highest = Math.max(highest, score);
        const pose = near[which].pose;
        const belief = new Float32Array(12);
        evaluatePose(pose, nextState, row.belief, conf.tip, belief);
        next.push({
          score,
          key: t ? stateKey(nextState) : row.key,
          state: nextState,
          pose,
          index: k,
          previous: row,
          move: t,
          lastTurnIndex: t ? k : row.lastTurnIndex,
          lastMove: t ?? row.lastMove,
          belief,
          delta: value - hold,
          visual: value + near[which].cost,
        });
      }
    }
    if (!next.length) return;
    beam = retain(next, conf.width);
    history[k] = beam;
  }
  return history;
}
export function path(row: Choice | undefined, reverse = false) {
  const rows: Choice[] = [];
  for (let n = row; n; n = n.previous) rows.push(n);
  return reverse ? rows : rows.reverse();
}
export function cuts(context: Context) {
  const { frames, poses, puzzle, width } = context;
  const finish = poses.map((rows) => rows.reduce((s, p) => Math.max(s, matched(p, puzzle.solved)), -100));
  let start = 0,
    end = frames.length - 1;
  const change = poses.map((rows, k) => {
    if (!k) return 0;
    const v = rows[0].seed;
    const a = frames[k],
      b = frames[k - 1],
      w = a.width,
      h = a.height;
    const x0 = Math.max(0, Math.floor(v.x - width * 0.58)),
      x1 = Math.min(w, Math.ceil(v.x + width * 0.58));
    const y0 = Math.max(0, Math.floor(v.y - width * 0.58)),
      y1 = Math.min(h, Math.ceil(v.y + width * 0.58));
    let count = 0,
      mass = 0;
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const i = y * w + x,
          c = a.ink[i],
          d = b.ink[i];
        if (c < 32 && d < 32) continue;
        count++;
        if ((c & 15) !== (d & 15)) mass++;
      }
    return mass / Math.max(1, count);
  });
  // Preserve isolated changes between two pauses too. A low-rate clip
  // can contain an entire turn between consecutive stable frames.
  while (start < frames.length * 0.4) {
    const jump = change[start + 1];
    if (jump >= 0.18 && ((change[start + 2] ?? 0) >= 0.18 || jump > 0.35)) break;
    if (jump > 0.08 && change[start] < 0.06 && (change[start + 2] ?? 0) < 0.06) break;
    start++;
  }
  start = Math.max(0, start - 6);
  // A slow lift or a small tip can leave less image difference than a
  // full turn. Do not trim a continuously moving opening up to the
  // first obvious body turn. Keep looking back for an actual pause.
  while (start > 0) {
    let total = 0,
      n = 0;
    for (let i = start; i > 0 && frames[start].time - frames[i].time < 0.18; i--) {
      total += change[i];
      n++;
    }
    if (total < n * 0.085) break;
    start--;
  }
  const border = (k: number) => {
    const { x, y } = context.rois[k];
    const { width: w, height: h } = frames[k];
    return Math.min(x, y, w - x, h - y) / width;
  };
  function clipped(k: number) {
    const { width: w, height: h, ink } = frames[k];
    const { x, y } = context.rois[k];
    const r = Math.min(width * 0.55, w * 0.48, h * 0.48);
    let count = 0;
    if (y + r >= h - 1 || y - r < 1) {
      const row = y > h * 0.5 ? (h - 2) * w : w;
      for (let j = Math.max(0, Math.floor(x - r)); j < Math.min(w, x + r); j++)
        if (ink[row + j] > 90) count++;
    }
    if (x + r >= w - 1 || x - r < 1) {
      const u = x > w * 0.5 ? w - 2 : 1;
      for (let j = Math.max(0, Math.floor(y - r)); j < Math.min(h, y + r); j++)
        if (ink[j * w + u] > 90) count++;
    }
    return count > r * 0.13;
  }
  // A first turn can end before the puzzle has entered the image. Do not
  // promote the visible suffix to a complete solve, even if it replays.
  const beganAt = start;
  const partialView = (border(start) < 0.35 && clipped(start)) || (border(0) < 0.35 && clipped(0));
  if (border(start) < 0.245 && clipped(start)) while (start < frames.length * 0.32 && clipped(start)) start++;
  const croppedOpening = partialView && (start !== beganAt || frames[start].time - frames[0].time < 0.16);
  let top = -Infinity;
  for (let i = end; i >= frames.length * 0.6; i--) {
    if (border(i) < 0.3 && top > -Infinity) continue;
    const sustained = finish.slice(Math.max(start, i - 3), i + 2).reduce((s, v) => s + v, 0) * 0.18;
    const value = finish[i] * 0.52 + sustained + i / frames.length - Math.max(0, 0.39 - border(i)) * 9;
    if (value > top) {
      end = i;
      top = value;
    }
  }
  while (end > start + 6 && change[end] < 0.1 && finish[end - 1] > finish[end] * 0.7) end--;
  // Small tip rotations can follow a nearly monochrome body. Retain the
  // tail unless a large displacement indicates a release or a scene cut.
  {
    let released = false;
    const shift = (i: number) =>
      Math.hypot(context.rois[i].x - context.rois[i - 1].x, context.rois[i].y - context.rois[i - 1].y) /
      width;
    for (let i = end; i > start && frames[end].time - frames[i].time < 0.72; i--)
      if (shift(i) > 0.37) {
        released = true;
        break;
      }
    if (!released) {
      const limit = finish[end] * 0.73;
      for (let i = end + 1; i < frames.length; i++) {
        if (shift(i) > 0.37 || change[i] > 0.69) break;
        if (finish[i] >= limit && border(i) > 0.3) end = i;
      }
    }
  }
  // A monochrome face can reappear after a drop. A severe landing crop
  // can move the pose by a tetrahedral symmetry. Prefer the last clear
  // view before an occlusion if the same colour dominated both ends.
  function singleFace(index: number) {
    const best = poses[index].reduce((a, b) =>
      matched(a, puzzle.solved) > matched(b, puzzle.solved) ? a : b,
    );
    if (best.total < 4 || finish[index] < 1.7) return -1;
    const votes = [0, 0, 0, 0];
    for (let j = 0; j < 144; j++) votes[j & 3] += best.values[j];
    return votes.findIndex((q) => q > 0.94 * best.total);
  }
  const lastCandidate = end;
  let landing = end;
  for (let i = end - 1; i > start && border(i) < 0.6; i--) {
    if (
      Math.hypot(context.rois[i].x - context.rois[end].x, context.rois[i].y - context.rois[end].y) >
      width * 0.35
    )
      break;
    if (finish[i] > finish[landing] && singleFace(i) >= 0) landing = i;
  }
  const terminalFace = border(end) < 0.6 ? singleFace(landing) : -1;
  if (terminalFace >= 0) {
    let low = finish[landing];
    let best = -Infinity,
      anchor = end;
    for (let k = landing - 1; k > start + 2 && frames[landing].time - frames[k].time < 0.65; k--) {
      low = Math.min(low, finish[k]);
      if (low > finish[k] * 0.45 || finish[k] < best) continue;
      const distance = Math.hypot(
        context.rois[k].x - context.rois[end].x,
        context.rois[k].y - context.rois[end].y,
      );
      if (distance < width * 0.46 || border(k) < 0.5 || singleFace(k) !== terminalFace) continue;
      let i = k - 1;
      while (i >= start && frames[k].time - frames[i].time < 0.12 && singleFace(i) === terminalFace) i--;
      if (frames[k].time - frames[i + 1].time < 0.06) continue;
      best = finish[k];
      anchor = k;
    }
    end = anchor;
  }
  return { start, end, finish, change, croppedOpening, beforeDrop: end !== lastCandidate };
}
/** Join only identical physical edge and centre states. Tip offsets are
 * resolved independently after piecing together the two image paths. */
export function join(a: Choice[][], b: Choice[][], start: number, end: number) {
  let best = -Infinity,
    left: Choice | undefined,
    right: Choice | undefined;
  for (let i = start; i <= end; i++) {
    const lookup = new Map<string, Choice[]>();
    for (const row of b[i]) {
      if (!lookup.has(row.key)) lookup.set(row.key, []);
      lookup.get(row.key)!.push(row);
    }
    for (const row of a[i])
      for (const opp of lookup.get(row.key) ?? []) {
        const d = angle(row.pose.verts, opp.pose.verts, [0, 1, 2, 3]);
        const diff = Math.abs(opp.lastTurnIndex - row.lastTurnIndex);
        let tipMismatch = 0;
        for (let q = 0; q < 12; q += 3) {
          let m = Infinity;
          for (let j = q; j < q + 3; j++) m = Math.min(m, -row.belief[j] - opp.belief[j]);
          tipMismatch += Math.min(3, m);
        }
        const jointPenalty =
          (row.lastMove && opp.lastMove && row.lastMove.token[0] === opp.lastMove.token[0] ? 2 : 0) +
          tipMismatch +
          (diff <= 1 ? 0.65 : 0);
        const value =
          row.score + opp.score - (row.visual + opp.visual) * 0.5 - 3 * Math.min(1, d * d) - jointPenalty;
        if (value > best) {
          best = value;
          left = row;
          right = opp;
        }
      }
  }
  return { left, right };
}
