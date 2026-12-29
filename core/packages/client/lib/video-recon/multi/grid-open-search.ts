import { applyTurn, type Vec3 } from './geometry';
import { fixedReadout, samplingCaps } from './evidence';
import { angleLoss } from './grid-fit';
import type { GridFrame } from './grid-observation';
import { openTrack, type OpenAnchor } from './grid-open-locate';
import { openField, refineOpeningPose, type OpenAction, type OpeningModel } from './grid-open-votes';
import { nearestCubePose } from './locator-orientation';
import { cross, normalize, type CameraPose } from './projection';

export interface OpenPath {
  index: number;
  score: number;
  pose: CameraPose;
  state: Uint8Array;
  action?: OpenAction;
  parent?: OpenPath;
  last?: OpenPath;
  gain: number;
}

interface Proposal {
  index: number;
  pose: CameraPose;
  parent: OpenPath;
  score: number;
  gain: number;
  action?: OpenAction;
}

function distinct(proposals: Proposal[], limit: number) {
  const list: OpenPath[] = [], seen = new Set<string>();
  for (const candidate of proposals.sort((a, b) => b.score - a.score)) {
    const { action, parent } = candidate;
    const state = action ? applyTurn(parent.state, action.turn) : parent.state;
    const key = String.fromCharCode(...state);
    if (seen.has(key)) continue;
    seen.add(key);
    const path: OpenPath = { ...candidate, state };
    path.last = action ? path : parent.last;
    list.push(path);
    if (list.length >= limit) break;
  }
  return list;
}

export function openHistory(t: OpenPath) {
  const rows: OpenPath[] = [];
  for (let row: OpenPath | undefined = t; row; row = row.parent) rows.push(row);
  return rows.reverse();
}

function extrapolate(p: CameraPose, q: CameraPose): CameraPose {
  const at = (a: number, b: number) => a + .75 * (a - b);
  const next = (u: Vec3, v: Vec3) => normalize([at(u[0], v[0]), at(u[1], v[1]), at(u[2], v[2])]);
  const toward = next(p.toward, q.toward), right = normalize(cross(next(p.up, q.up), toward));
  return { ...p, x: at(p.x, q.x), y: at(p.y, q.y), right, toward, up: cross(toward, right) };
}

function seeds(anchor: OpenAnchor, parent: OpenPath, i: number) {
  const r = anchor.regions[i], before = anchor.regions[i - 1], p = parent.pose;
  const drift = { ...p, x: p.x + (r.x - before.x), y: p.y + (r.y - before.y) };
  const predicted = parent.parent ? extrapolate(p, parent.parent.pose) : drift;
  const list = [p, drift, predicted, { ...p, x: r.x, y: r.y }, { ...predicted, x: drift.x, y: drift.y }];
  if (r.pose) {
    const near = nearestCubePose({ ...r.pose, perspective: .014 }, p);
    list.push(near, { ...near, scale: p.scale }, { ...near, x: drift.x, y: drift.y, scale: p.scale });
    if (r.refined) {
      const local = nearestCubePose({ ...r.refined, perspective: .014 }, p);
      list.push(local, { ...local, scale: p.scale });
    }
  }
  return list;
}

function sameLayer(a: OpenAction, b: OpenAction) {
  return a.axis === b.axis && a.low === b.low && a.high === b.high;
}

function cost(a: OpenAction, n: number) {
  return (a.interior ? 4 : .22 * (Math.min(a.width, n - a.width) - 1)) + (a.half ? .7 : 0);
}

interface CameraOptions {
  whiteWeight?: number;
  /** Stronger scale and angle continuity for a fixed camera. */
  steady?: boolean;
  /** Allow a fast change of grip but penalize matching a single row
   * on the background at the wrong scale. */
  regrip?: boolean;
  /** Independent lattice fits, indexed like the frames passed to this search. */
  alternatives?: CameraPose[];
  /** Follow a short optical flow track while the hands pick up the puzzle. */
  lift?: boolean;
}

/** Alternate local camera search with a choice of physical turns. The
 * rough path provides camera proposals only. Its moves are never emitted. */
function cameraBranch(
  model: OpeningModel, field: ReturnType<typeof openField>, anchor: OpenAnchor, parent: OpenPath,
  i: number, startsLimit: number, options: CameraOptions,
) {
  const { steady, alternatives } = options;
  const { n, actions } = model, { pose } = parent;
  const read = model.register(field, model.pattern(parent.state));
  const raw = anchor.regions[i], weight = (n / 7) ** 1.45;
  const deltas = new Float64Array(actions.length);
  const last = parent.last;
  const recent = last && i - last.index <= 4 ? last.action : undefined;
  const penalties = Float64Array.from(actions, move => {
    const repeat = recent && recent.axis === move.axis ? (sameLayer(recent, move) ? 6 : 1) : 0;
    const rapid = last?.index === i - 1 ? (steady ? 6 : 8) : 0;
    return ((steady ? 6 : 7) + cost(move, n) + rapid + repeat) * weight;
  });
  function regular(p: CameraPose) {
    const travel = ((p.x - raw.x) ** 2 + (p.y - raw.y) ** 2) / (pose.scale ** 2);
    const spin = angleLoss(pose, p), change = (p.scale / pose.scale - 1) ** 2;
    const size = (3 * p.scale / anchor.typical - 1) ** 2;
    // A grip can obscure the puzzle for several frames. The nearest
    // colourful logo may be a full cube width away. Penalise both the jump
    // and the acceleration so a smooth lift remains a viable hypothesis.
    let lift = 0;
    if (options.lift) {
      const prior = parent.parent?.pose ?? pose;
      const dx = (p.x - pose.x) / pose.scale, dy = (p.y - pose.y) / pose.scale;
      const accel = (dx - .72 * (pose.x - prior.x) / pose.scale) ** 2 +
        (dy - .72 * (pose.y - prior.y) / pose.scale) ** 2;
      lift = Math.max(0, dx * dx + dy * dy - 2.05) * 4 + Math.min(10, accel * 2);
    }
    if (steady) return weight * (lift + Math.min(5, 8 * travel) + Math.min(5, 25 * spin) + 40 * change + 550 * size);
    const scaleWeight = options.regrip ? 100 : 8;
    const angleWeight = options.regrip ? 9 : 7.5;
    return weight * (lift + Math.min(5, 5 * travel) + Math.min(5, angleWeight * spin) + 44 * change + scaleWeight * size);
  }
  function score(p: CameraPose) {
    const base = read(p, deltas);
    let gain = 0;
    for (let j = 0; j < deltas.length; j++) gain = Math.max(gain, deltas[j] - penalties[j] * .56);
    return base + gain - regular(p);
  }
  const candidates = seeds(anchor, parent, i);
  if (alternatives?.[i]) candidates.push(nearestCubePose(alternatives[i], pose));
  const starts = candidates.map(p => ({ pose: p, score: score(p) }));
  const chosen: CameraPose[] = [];
  const best = new Map<number, Proposal>();
  for (const { pose: src } of starts.sort((a, b) => b.score - a.score)) {
    if (chosen.length >= startsLimit) break;
    if (chosen.some(t => angleLoss(t, src) < .012 && Math.hypot(t.x - src.x, t.y - src.y) < pose.scale * .18
      && Math.abs(t.scale / src.scale - 1) < .08)) continue;
    chosen.push(src);
    const p = refineOpeningPose(src, score).pose;
    const base = read(p, deltas), smooth = regular(p);
    const ids: number[] = [];
    for (let j = 0; j < deltas.length; j++) if (deltas[j] > weight) ids.push(j);
    ids.sort((a, b) => deltas[b] - penalties[b] - deltas[a] + penalties[a]);
    for (const j of [-1, ...ids.slice(0, 7)]) {
      const gain = j < 0 ? 0 : deltas[j], penalty = j < 0 ? 0 : penalties[j];
      const evidence = Math.max(-weight * 2, base + gain) - smooth - penalty;
      const value = parent.score + evidence;
      if (value <= (best.get(j)?.score ?? -Infinity)) continue;
      best.set(j, { action: actions[j], score: value, pose: p, gain, index: i, parent });
    }
  }
  return [...best.values()];
}

export function cameraSearch(
  frames: GridFrame[], model: OpeningModel, anchor: OpenAnchor, wide: boolean,
  progress: (value: number) => void, options: CameraOptions = {},
) {
  let frontier: OpenPath[] = [{ index: anchor.index, pose: anchor.pose, score: 0, gain: 0, state: anchor.state }];
  let candidates = 0;
  for (let i = anchor.index + 1; i < frames.length; i++) {
    const field = openField(frames[i], anchor.regions[i], anchor.typical * (options.lift ? 1.43 : 1.15), options.whiteWeight);
    const proposals = frontier.flatMap(p => cameraBranch(model, field, anchor, p, i, wide && !options.steady ? 4 : 3, options));
    candidates += proposals.length;
    frontier = distinct(proposals, options.steady ? 9 : wide ? 7 : 5);
    if (!(i & 3)) progress((i - anchor.index) / (frames.length - anchor.index));
  }
  return { path: openHistory(frontier[0]), candidates };
}

/** Re-read every physical sticker along the proposed camera path. Keeping
 * the camera fixed here allows many possible histories to survive an
 * occlusion. A hidden first turn can be recovered when its stickers reappear. */
export function layerSearch(
  frames: GridFrame[], model: OpeningModel, camera: OpenPath[],
  progress: (value: number) => void, width = 84,
) {
  const { puzzle, n, actions } = model, caps = samplingCaps(puzzle);
  const reads = camera.map(({ pose, index }) => fixedReadout(puzzle, caps, openTrack(frames[index], pose)));
  const scale = (n / 7) ** 1.4;
  const price = actions.map(a => 7.5 + cost(a, n) + (a.interior ? 1 : 0) + (a.half ? .14 : 0));
  const deltas = new Float64Array(actions.length);
  let frontier: OpenPath[] = [camera[0]], candidates = 0;
  for (let k = 1; k < camera.length; k++) {
    const { pose, index } = camera[k], observe = model.observe(reads[k]);
    const proposals: Proposal[] = [];
    for (const parent of frontier) {
      const base = observe(parent.state, deltas);
      const last = parent.last, dt = last ? frames[index].time - frames[last.index].time : Infinity;
      proposals.push({ index, pose, gain: 0, parent, score: parent.score + Math.max(0, base) });
      for (let j = 0; j < actions.length; j++) {
        const gain = deltas[j];
        if (gain < -1.25 * scale) continue;
        const action = actions[j];
        let charge = price[j] + (dt < .047 ? 5 : 0);
        if (last?.action && index - last.index < 6 && last.action.axis === action.axis) {
          charge += (sameLayer(last.action, action) ? 8 : 1.6) / (1 + .3 * (index - last.index - 1));
        }
        if (dt < .08 && action.half) charge += 2.2;
        const score = parent.score + Math.max(0, base + gain) - charge * scale;
        proposals.push({ index, pose, gain, parent, action, score });
      }
    }
    candidates += proposals.length;
    frontier = distinct(proposals, width);
    if (!(k & 3)) progress(k / camera.length);
  }
  return { path: openHistory(frontier[0]), reads, candidates };
}
export type OpenSearch = ReturnType<typeof layerSearch>;
