import { evenModel, reducedIndex, type Grip } from './even-paths';
import type { PuzzleGeometry, Vec3 } from './geometry';
import { angleLoss, type GridPose } from './grid-fit';
import type { GridFrame } from './grid-observation';
import { dot, type CameraPose } from './projection';

const colorWeights = [.36, .94, 1, 1, 1, 1];

/** A dark orange sticker can be classified as red. Allow partial
 * compatibility without counting the same pixel twice in the mass. */
export function intensity(code: number, light: number) {
  const c = code & 15, confidence = (code >> 4) / 15;
  let amount = colorWeights[c] * (c === 0 ? .15 + .85 * confidence
    : c === 4 ? .52 + .48 * confidence : .27 + .73 * confidence);
  if (c === 1) amount *= .802 * (light > 135 ? .82 : 1);
  return amount;
}

export function sampleGeometry(puzzle: PuzzleGeometry) {
  const order = Number(puzzle.id[0]), size = order * order;
  const slots = puzzle.slots;
  const index = Uint8Array.from(slots, (_, i) => reducedIndex(i, order));
  const occupancy = new Uint8Array(96);
  for (const k of index) occupancy[k]++;
  const weights = Float32Array.from(index, i => 1 / occupancy[i]);
  const planes = Array.from({ length: 6 }, (_, i) => {
    const normal = slots[i * size].normal;
    const axis = normal.findIndex(c => c !== 0);
    return { normal, a: (axis + 1) % 3, b: (axis + 2) % 3 };
  });
  return { size, index, weights, slots, order, planes };
}

export type EvenGeometry = ReturnType<typeof sampleGeometry>;

/** A projected stripe can be one cap wide. Sample the actual face
 * geometry and only then aggregate evidence from a paired group. */
function sample(frame: GridFrame, pose: GridPose, geometry: EvenGeometry) {
  const { width: w, height: h, ink, light } = frame;
  const { size, order, slots, index, weights, planes } = geometry;
  const { right: r, up: u, scale, x, y } = pose;
  const values = new Float32Array(96 * 6), counts = new Float32Array(96);
  let mass = 0, mid = 0, best = 0;
  for (let f = 0; f < 6; f++) {
    const { normal, a, b } = planes[f];
    const cos = dot(normal, pose.toward);
    if (cos <= .042) continue;
    const step = scale * .87 / order;
    for (let k = size * f; k < size * (f + 1); k++) {
      const center = slots[k].center;
      const cx = x + scale * dot(r, center), cy = y - scale * dot(u, center);
      const id = index[k], gain = Math.min(1, 1.4 * cos + .05) * weights[k] / 9;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const px = Math.floor(cx + step * (i * r[a] + j * r[b]));
        const py = Math.floor(cy - step * (i * u[a] + j * u[b]));
        if (px < 0 || px >= w || py < 0 || py >= h) continue;
        const z = py * w + px, code = ink[z], c = code & 15;
        if (c > 5) continue;
        const amount = gain * intensity(code, light[z]);
        values[id * 6 + c] += amount;
        if (c === 1) values[id * 6 + 4] += .45 * amount;
        if (c === 4) values[id * 6 + 1] += .0765 * amount;
        counts[id] += amount;
        mass += amount;
      }
    }
  }
  const active: number[] = [];
  for (let i = 0; i < 96; i++) {
    if (counts[i] <= .001) continue;
    active.push(i);
    let top = 0;
    for (let c = 0; c < 6; c++) top = Math.max(top, values[i * 6 + c]);
    best += top;
    if (central(i)) mid += counts[i];
  }
  const colors = new Float32Array(active.length * 6);
  for (let k = 0; k < active.length; k++) for (let c = 0; c < 6; c++) {
    colors[k * 6 + c] = values[6 * active[k] + c];
  }
  return { pose, values, counts, active, colors, best, mass, mid };
}

type Sample = ReturnType<typeof sample>;
const central = (i: number) => (i & 3) > 0 && (i & 3) < 3 && (i & 12) > 0 && (i & 12) < 12;

function projection(v: Vec3, face: number) {
  const k = face % 3;
  return (face < 3 ? 1 : -1) * v[k === 0 ? 1 : k === 1 ? 0 : 2];
}

export function changeBasis<T extends CameraPose>(pose: T, faces: ArrayLike<number>): T {
  const basis = (v: Vec3): Vec3 => [projection(v, faces[1]), projection(v, faces[0]), projection(v, faces[2])];
  return { ...pose, right: basis(pose.right), up: basis(pose.up), toward: basis(pose.toward) };
}

/** Fix handedness along the visible horizontal axis. A simultaneous
 * two-handed turn can still rotate the entire puzzle around that axis. */
export function viewpointPrior(pose: CameraPose, grip: Grip) {
  const x = projection(pose.right, grip.colors[1]), y = projection(pose.up, grip.colors[0]);
  const z = projection(pose.toward, grip.colors[2]);
  const cost = .44 * (1 - Math.abs(x)) + .19 * Math.max(0, .68 - y) + .024 * (1 - Math.abs(z));
  return { direction: x > 0 ? 1 : -1, cost };
}

function orientations(read: Sample) {
  const { colors, active, mass, mid, best, pose } = read;
  const norm = 1 / (4 + .46 * mass);
  const penalty = (.64 * mass + .28 * (mass - best)) * norm - .073 * pose.score;
  return evenModel().grips.map(g => {
    let full = 0, middle = 0, same = 0, midSame = 0;
    const slots = Uint8Array.from(active, i => g.from[i]);
    for (let j = 0; j < slots.length; j++) {
      const i = slots[j], c = i >> 4, f = c % 3, off = j * 6;
      const v = colors[off + f] + colors[off + f + 3], z = colors[off + c];
      full += v;
      same += z;
      if (central(i)) { middle += v; midSame += z; }
    }
    const family = norm * (.43 * (full - .72 * mass) + 1.2 * (middle - .78 * mid)) + .086 * pose.score;
    const finish = same * norm - penalty;
    const boundary = norm * (.33 * (same - .70 * mass) + midSame - .7 * mid) + .086 * pose.score;
    return {
      slots, colors, pose: changeBasis(pose, g.faces), family, finish, boundary, norm, penalty,
      mass, fit: same / Math.max(.001, mass), prior: 0, next: 0, loss: 0,
    };
  });
}

export type EvenView = ReturnType<typeof orientations>[number];

/** Evidence of two coherent, opposing colours across a central cut.
 * This is also useful to separate a final parity sequence from earlier
 * ordinary last-layer turns on a much longer movie. */
function split(read: Sample) {
  const { values, counts, pose } = read;
  let best = 0;
  for (let f = 0; f < 96; f += 16) for (let c = 0; c < 6; c++) {
    const d = (c + 3) % 6;
    let outer = 0, edge = 0;
    for (let i = f; i < f + 16; i++) if (!central(i)) {
      outer += counts[i];
      edge += values[6 * i + c] + values[6 * i + d];
    }
    for (const step of [1, 4]) {
      const a = f + 5, b = a + step, u = a + 5 - step, v = a + 5;
      const left = values[a * 6 + c] + values[b * 6 + c], right = values[u * 6 + d] + values[v * 6 + d];
      const support = Math.min(1.8 * left - .8 * (counts[a] + counts[b]), 1.8 * right - .8 * (counts[u] + counts[v]));
      best = Math.max(best, support * (.5 + .5 * edge / (outer + .25)) * (.42 + .29 * pose.score));
    }
  }
  return best;
}

export function inspectFrame(frame: GridFrame, index: number, poses: GridPose[], geometry: EvenGeometry) {
  const reads = poses.map(p => sample(frame, p, geometry));
  const options = reads.flatMap(orientations);
  const solved = options.reduce((a, b) => a.finish > b.finish ? a : b);
  return { frame, index, pose: poses[0], split: Math.max(...reads.map(split)), options, solved };
}

export type EvenFrame = ReturnType<typeof inspectFrame>;

export function scoreView(view: EvenView, state: Uint8Array) {
  const { slots, colors } = view;
  let sum = 0;
  for (let i = 0; i < slots.length; i++) sum += colors[i * 6 + state[slots[i]]];
  return sum * view.norm - view.penalty;
}

/** A bidirectional smoothness prior on the three colour families.
 * Only use absolute centre colours near the two ends of the interval. */
export function stabilize(rows: EvenFrame[]) {
  for (let i = 0; i < rows.length; i++) for (const o of rows[i].options) {
    o.prior = o.next = i < 2 || i >= rows.length - 2 ? o.boundary : o.family;
  }
  for (const name of ['prior', 'next'] as const) {
    let last: EvenView[] = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[name === 'prior' ? i : rows.length - 1 - i];
      if (last.length) for (const o of row.options) {
        let best = -Infinity;
        for (const b of last) best = Math.max(best, b[name] - .10 * angleLoss(o.pose, b.pose));
        o[name] += best;
      }
      last = row.options.slice().sort((a, b) => b[name] - a[name]).slice(0, 24);
    }
  }
  for (let i = 0; i < rows.length; i++) {
    const options = rows[i].options;
    let peak = -Infinity;
    for (const o of options) {
      o.loss = o.prior + o.next - (i < 2 || i >= rows.length - 2 ? o.boundary : o.family);
      peak = Math.max(peak, o.loss);
    }
    for (const o of options) o.loss = peak - o.loss;
    options.sort((a, b) => a.loss - b.loss);
  }
}
