import { expandBlocks, inColorFrame, type Plan } from './even-paths';
import { viewpointPrior, scoreView, type EvenFrame, type EvenGeometry, type EvenView } from './even-readout';
import { alignPhases, type EvenCandidate } from './even-search';
import { angleLoss, type GridPose } from './grid-fit';
import type { GridFrame } from './grid-observation';
import type { Vec3 } from './geometry';
import { dot } from './projection';

const width = 112, middle = width / 2, unit = 48, area = width * width;
const weights = [.46, 1, .99, .99, 1, 1];

/** A second measurement at higher spatial precision. Small shifts in
 * the fitted pose must not decide whether an outside column moved. */
function projector(geometry: EvenGeometry, side: number) {
  const { slots, planes, size, index } = geometry;
  const scale = side / unit;
  const raw = new Float32Array(area * 7), blurred = new Float32Array(area * 7);
  let x0 = 0, y0 = 0, hit = 0, mass = 0;
  function paint(frame: GridFrame, pose: GridPose) {
    const { width: w, height: h, ink, light } = frame;
    x0 = pose.x; y0 = pose.y;
    raw.fill(0);
    for (let j = 0; j < width; j++) {
      const y = (y0 + (j - middle) * scale) | 0;
      if (y < 0 || y >= h) continue;
      for (let i = 0; i < width; i++) {
        const x = (x0 + (i - middle) * scale) | 0;
        if (x < 0 || x >= w) continue;
        const id = w * y + x, v = ink[id], c = v & 15;
        if (c > 5) continue;
        const off = i + width * j, confidence = (v >> 4) / 15;
        let amount = weights[c] * (c === 4 ? .55 + .45 * confidence : .24 + .76 * confidence);
        if (c === 1) {
          amount *= .802 * (light[id] > 135 ? .82 : 1);
          raw[off + 4 * area] = .45 * amount;
        }
        if (c === 4) raw[off + area] = .0765 * amount;
        raw[off + area * c] = raw[off + 6 * area] = amount;
      }
    }
    for (let i = width + 1; i < blurred.length - width - 1; i++) {
      const a = i - width, b = i + width;
      blurred[i] = .1 * (raw[a - 1] + raw[a] + raw[a + 1] + raw[i - 1] + 2 * raw[i] + raw[i + 1]
        + raw[b - 1] + raw[b] + raw[b + 1]);
    }
  }
  function read(pose: GridPose, state: Uint8Array) {
    const { right, up, toward } = pose;
    const x = (pose.x - x0) / scale + middle + .5, y = (pose.y - y0) / scale + middle + .5;
    const z = pose.scale / scale;
    hit = 0; mass = 0;
    for (let f = 0; f < 6; f++) {
      const angle = dot(toward, planes[f].normal);
      if (angle < .06) continue;
      const inc = Math.min(1, 1.45 * angle);
      for (let k = f * size; k < (f + 1) * size; k++) {
        const p = slots[k].center;
        const i = (x + z * dot(right, p)) | 0, j = (y - z * dot(up, p)) | 0;
        // The entire 3 x 3 kernel must lie inside this colour plane.
        if (i <= 0 || i >= width - 1 || j <= 0 || j >= width - 1) continue;
        const idx = i + j * width, gain = geometry.weights[k] * inc;
        hit += gain * blurred[idx + area * state[index[k]]];
        mass += gain * blurred[idx + 6 * area];
      }
    }
    return (hit - .6 * mass) / (4 + .45 * mass);
  }
  return { paint, read, stats: () => ({ fit: hit / Math.max(.001, mass), mass }) };
}

function change(pose: GridPose, k: number, shift: number): GridPose {
  if (k < 3) {
    const key = k === 0 ? 'x' : k === 1 ? 'y' : 'scale';
    return { ...pose, [key]: pose[key] + shift };
  }
  // Rotate the camera basis directly, including at a pole.
  const a = k === 3 ? 'up' : 'right', b = k === 5 ? 'up' : 'toward';
  const u = pose[a], v = pose[b], c = Math.cos(shift), s = Math.sin(shift);
  const x: Vec3 = [c * u[0] - s * v[0], c * u[1] - s * v[1], c * u[2] - s * v[2]];
  const y: Vec3 = [s * u[0] + c * v[0], s * u[1] + c * v[1], s * u[2] + c * v[2]];
  return { ...pose, [a]: x, [b]: y };
}

type Projector = ReturnType<typeof projector>;

function fitState(sample: Projector, seed: GridPose, cost: number, state: Uint8Array, side: number) {
  const prior = .043 * seed.score - .47 * cost;
  function evaluate(p: GridPose) {
    const shift = ((p.x - seed.x) ** 2 + (p.y - seed.y) ** 2) / (side * side);
    const grew = (p.scale - seed.scale) * 3 / side;
    return sample.read(p, state) - (1.7 * shift + 2.55 * grew * grew + .22 * angleLoss(p, seed)) + prior;
  }
  let pose = seed, score = evaluate(seed);
  for (const h of [.086, .049, .022, .011]) for (let k = 0; k < 6; k++) {
    const d = h * (k < 2 ? side : k === 2 ? .28 * side : k === 3 ? 2.5 : k === 4 ? 1.97 : 1.57);
    const base = pose;
    for (const sign of [-1, 1]) {
      const next = change(base, k, d * sign), value = evaluate(next);
      if (value > score) { score = value; pose = next; }
    }
  }
  const value = sample.read(pose, state);
  return { pose, score, value, ...sample.stats() };
}

interface FrameFit extends ReturnType<typeof fitState> {
  before: number;
  after: number;
  stationary: number;
}

interface StateFit {
  state: Uint8Array;
  frame: number;
  best?: ReturnType<typeof fitState>;
}

type View = { view: EvenView; cost: number };

function fitPhase(
  sample: Projector, views: View[], side: number, frame: number,
  phases: StateFit[][], plan: Plan, k: number,
): FrameFit | undefined {
  let best: ReturnType<typeof fitState> | undefined;
  for (const cell of phases[k]) {
    if (cell.frame !== frame) {
      let found, value = -Infinity;
      for (const entry of views) {
        const score = scoreView(entry.view, cell.state) + .041 * entry.view.pose.score - .49 * entry.cost;
        if (score > value) { value = score; found = entry; }
      }
      cell.frame = frame;
      cell.best = found && fitState(sample, found.view.pose, found.cost, cell.state, side);
    }
    if (cell.best && (!best || cell.best.score > best.score)) best = cell.best;
  }
  if (!best) return;
  const { value, pose } = best;
  const prev = plan.boundaries.findLast(i => i < k);
  const next = plan.boundaries.find(i => i > k);
  const read = (at: number) => sample.read(pose, phases[at][0].state);
  const before = prev === undefined ? 0 : value - read(prev);
  const after = next === undefined ? 0 : value - read(next);
  const stationary = value - Math.max(read(0), read(phases.length - 1));
  return { ...best, before, after, stationary };
}

function schedule(candidate: EvenCandidate, n: number, bind: (state: Uint8Array) => StateFit) {
  const { plan } = candidate;
  const phases = plan.phases.map(group => group.map(bind)), m = phases.length;
  const scores = phases.map(() => new Float32Array(n).fill(-Infinity));
  const observations: FrameFit[][] = [];
  function inspect(sample: Projector, views: View[], side: number, i: number) {
    const at = (m - 1) * i / (n - 1), fits: FrameFit[] = [];
    for (let k = 0; k < m; k++) {
      if (Math.abs(k - at) > 3.5) continue;
      const best = fitPhase(sample, views, side, i, phases, plan, k);
      if (!best) continue;
      scores[k][i] = Math.max(-.1, best.score);
      fits[k] = best;
    }
    observations.push(fits);
  }
  function finish() {
    const { score, path } = alignPhases(scores, true);
    if (!Number.isFinite(score)) return;
    const fits = path.map((k, i) => observations[i][k]);
    return { candidate, path, fits, score: score + .55 * candidate.score };
  }
  return { inspect, finish };
}

export interface EvenAlignment {
  candidate: EvenCandidate;
  path: number[];
  fits: FrameFit[];
  score: number;
}

/** Paint a frame once. A physical configuration duplicated across
 * several paths also needs only one pose search per frame and grip. */
export function alignEven(
  candidates: EvenCandidate[], frames: EvenFrame[], geometry: EvenGeometry, side: number,
) {
  const sample = projector(geometry, side), decoder = new TextDecoder();
  const groups = new Map<EvenCandidate['option'], {
    pool: Map<string, StateFit>; runs: ReturnType<typeof schedule>[];
  }>();
  let count = 0;
  for (const candidate of candidates) {
    if (candidate.score < candidates[0].score - 3 || count >= 8) break;
    const { option } = candidate;
    let group = groups.get(option);
    if (!group) groups.set(option, group = { pool: new Map(), runs: [] });
    const { pool, runs } = group;
    const bind = (state: Uint8Array) => {
      const key = decoder.decode(state);
      let cell = pool.get(key);
      if (!cell) pool.set(key, cell = { state: inColorFrame(state, option.grip), frame: -1 });
      return cell;
    };
    const variants = geometry.order === 4 ? [candidate.plan] : expandBlocks(candidate.plan);
    // Two adjacent interior layers may also move as one contiguous block.
    if (geometry.order === 6 && candidate.plan.moves.some(t => t.token.startsWith('2'))) {
      variants.push(candidate.plan);
    }
    for (const plan of variants) runs.push(schedule({ ...candidate, plan }, frames.length, bind));
    count += variants.length;
  }
  for (const [i, row] of frames.entries()) {
    sample.paint(row.frame, row.pose);
    for (const [option, { runs }] of groups) {
      const views = row.options.flatMap(view => {
        const { direction, cost } = viewpointPrior(view.pose, option.grip);
        return direction === option.direction && cost <= .48 ? [{ view, cost }] : [];
      });
      for (const run of runs) run.inspect(sample, views, side, i);
    }
  }
  const results: EvenAlignment[] = [];
  for (const { runs } of groups.values()) for (const run of runs) {
    const result = run.finish();
    if (result) results.push(result);
  }
  return results.sort((a, b) => b.score - a.score);
}
