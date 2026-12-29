import type { Observation } from './pyram-observation';
import type { Region } from './pixels';
import type { PuzzleGeometry, Vec3 } from './geometry';
import { dot } from './projection';
import { camera, type Viewpoint } from './camera-fit';
const axes: Vec3[] = [
  [0, 1, 0],
  [-0.81649658, -1 / 3, 0.47140452],
  [0.81649658, -1 / 3, 0.47140452],
  [0, -1 / 3, -0.94280904],
];
// Radius in the /sim tetrahedron chart, with vertices U, L, R, B.
export const R = 2.3;
const deg = Math.PI / 180;
const clamp = (x: number, l: number, h: number) => Math.max(l, Math.min(h, x));

interface Pattern {
  // slot, projected incidence, centroid and three inset corners
  cells: Float32Array;
  // tetra projected vertices x,y,z
  vertices: Float32Array;
  // average visible center and weight
  dx: number;
  dy: number;
  area: number;
}
interface Candidate extends Viewpoint {
  score: number;
  vertices: Float32Array;
}
interface Seed extends Candidate {
  cells: Float32Array;
}
const opposite = [3, 0, 1, 2];
export function buildGeometry(p: PuzzleGeometry) {
  const base = p.slots.map((slot, k) => {
    const weights = (v: Vec3) => axes.map((a) => 0.25 + (0.75 * dot(v, a)) / R);
    const center = weights(slot.center);
    const corners = slot.vertices.filter((_, i) => i % 4 === 1).map(weights);
    const oppositeFace = opposite.indexOf(p.solved[k]);
    return { center, corners, oppositeFace };
  });
  const groups = axes.map((_, i) => base.flatMap((s, k) => (s.oppositeFace === i ? [k] : [])));
  // Optimise one representative of each physical view. The twelve even
  // permutations lift it back to all legal orientations, excluding mirrors.
  const permutations: number[][] = [];
  const masks: number[][] = [];
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++)
      if (i !== j) {
        const [a, b] = [0, 1, 2, 3].filter((k) => k !== i && k !== j);
        const parity = (i + j + (i > j ? 1 : 0)) % 2;
        const perm = parity ? [i, j, a, b] : [i, j, b, a];
        permutations.push(perm);
        masks.push(
          base.map(({ center }) => {
            let best = Infinity,
              match = 0;
            base.forEach((t, k) => {
              let dist = 0;
              for (let v = 0; v < 4; v++) dist += (center[v] - t.center[perm[v]]) ** 2;
              if (dist < best) {
                best = dist;
                match = k;
              }
            });
            if (best > 0.00001) throw Error('Bad symmetry ' + best);
            return match;
          }),
        );
      }
  const v = new Float32Array(12),
    cs = new Float32Array(36 * 10);
  function pattern(view: Viewpoint, copy = false): Pattern {
    const { right: r, up: u, toward: n, perspective: p } = camera(view);
    for (let i = 0; i < 4; i++) {
      const axis = axes[i];
      v[3 * i] = R * dot(axis, r);
      v[3 * i + 1] = -R * dot(axis, u);
      v[3 * i + 2] = R * dot(axis, n);
    }
    let count = 0,
      dx = 0,
      dy = 0,
      area = 0;
    for (let j = 0; j < 4; j++) {
      const amount = -v[j * 3 + 2] / R - (p * R) / 3;
      if (amount <= 0) continue;
      for (const slot of groups[j]) {
        const { center: co, corners } = base[slot];
        const z = co[0] * v[2] + co[1] * v[5] + co[2] * v[8] + co[3] * v[11];
        const k = 1 / (1 - p * z);
        const weight = amount * k * k * k;
        const x = (co[0] * v[0] + co[1] * v[3] + co[2] * v[6] + co[3] * v[9]) * k;
        const y = (co[0] * v[1] + co[1] * v[4] + co[2] * v[7] + co[3] * v[10]) * k;
        dx += x * weight;
        dy += y * weight;
        area += weight;
        cs[count++] = slot;
        cs[count++] = weight;
        cs[count++] = x;
        cs[count++] = y;
        for (let q = 0; q < 3; q++) {
          const cv = corners[q];
          const f = 0.68 / (1 - p * (cv[0] * v[2] + cv[1] * v[5] + cv[2] * v[8] + cv[3] * v[11]));
          cs[count++] = 0.32 * x + (cv[0] * v[0] + cv[1] * v[3] + cv[2] * v[6] + cv[3] * v[9]) * f;
          cs[count++] = 0.32 * y + (cv[0] * v[1] + cv[1] * v[4] + cv[2] * v[7] + cv[3] * v[10]) * f;
        }
      }
    }
    const cells = copy ? cs.slice(0, count) : cs.subarray(0, count);
    return { cells, vertices: copy ? v.slice() : v, dx: dx / area, dy: dy / area, area };
  }
  return { permutations, masks, pattern };
}
export type Model = ReturnType<typeof buildGeometry>;
/** One fundamental domain of camera orientations. The opposite face at
 * the bottom is the most visible. Its three-fold symmetry bounds yaw. */
export function bank(model: Model, step = 13) {
  const samples = [];
  for (let pitch = -90; pitch < -18; pitch += step) {
    const p = pitch * deg;
    const count = Math.max(1, Math.round((120 * Math.cos(p)) / step));
    for (let i = 0; i < count; i++) {
      const yaw = (((i - (count - 1) * 0.5) * 120) / count) * deg;
      if (Math.tan(p) > -0.613 * Math.abs(Math.sin(yaw)) - 0.354 * Math.cos(yaw)) continue;
      for (let angle = -180; angle < 180; angle += step) {
        const view = { x: 0, y: 0, scale: 1, yaw, pitch: p, roll: angle * deg, perspective: 0.04 };
        samples.push({ ...view, ...model.pattern(view, true) });
      }
    }
  }
  return samples;
}
export type Bank = ReturnType<typeof bank>;
function evaluate(o: Observation, region: Region, median: number, extent: number) {
  const { ink, width: w, height: h } = o;
  const colors = new Float32Array(4);
  const expected = clamp(region.size, median * 0.87, median * 1.18) / extent;
  function score(x: number, y: number, scale: number, cells: Float32Array, extra = false) {
    let weighted = 0,
      total = 0;
    for (let i = 0; i < cells.length; i += 10) {
      const amt = cells[i + 1];
      colors.fill(0);
      let mass = 0;
      for (let j = i + 2; j < i + 10; j += 2) {
        const px = Math.floor(x + scale * cells[j]),
          py = Math.floor(y + scale * cells[j + 1]);
        if (px < 0 || py < 0 || px >= w || py >= h) continue;
        const v = ink[py * w + px];
        if (v < 32) continue;
        const a = v >> 4;
        colors[v & 15] += a;
        mass += a;
      }
      if (extra)
        for (let j = 0; j < 3; j++) {
          const k = i + 4 + 2 * j,
            t = i + 4 + 2 * ((j + 1) % 3);
          const px = Math.floor(x + scale * (cells[k] + cells[t]) * 0.5),
            py = Math.floor(y + scale * (cells[k + 1] + cells[t + 1]) * 0.5);
          if (px < 0 || py < 0 || px >= w || py >= h) continue;
          const v = ink[py * w + px];
          if (v < 32) continue;
          const a = v >> 4;
          colors[v & 15] += a;
          mass += a;
        }
      const best = Math.max(colors[0], colors[1], colors[2], colors[3]);
      weighted += amt * (best - (mass - best) * 0.7);
      total += amt;
    }
    const dd = ((x - region.x) ** 2 + (y - region.y) ** 2) / (median * median);
    const ds = scale / expected;
    return (weighted / (extra ? 105 : 60) - total * 0.3) * ds ** 1.5 - 32 * dd - 17 * (ds - 1) ** 2;
  }
  return score;
}
function refine(model: Model, score: ReturnType<typeof evaluate>, seed: Candidate, broad = true): Seed {
  const v = { ...seed };
  const keys = ['x', 'y', 'scale', 'yaw', 'pitch', 'roll'] as const;
  function get() {
    const p = model.pattern(v);
    return score(v.x, v.y, v.scale, p.cells, true);
  }
  let best = get();
  const factor = [1, 1, 0.64, 0.88, 0.8, 0.7];
  for (const step of broad ? [0.25, 0.16, 0.1, 0.065, 0.04] : [0.16, 0.1, 0.065, 0.04]) {
    for (let k = 0; k < keys.length; k++) {
      const key = keys[k],
        old = v[key],
        delta = factor[k] * step * (k < 3 ? v.scale : 1);
      let choose = old;
      for (let sign = -1; sign <= 1; sign += 2) {
        v[key] = old + sign * delta;
        const val = get();
        if (val > best) {
          best = val;
          choose = v[key];
        }
      }
      v[key] = choose;
    }
  }
  const p = model.pattern(v, true);
  return { ...v, score: best, cells: p.cells, vertices: p.vertices };
}
export function angle(a: Float32Array, b: Float32Array, perm: number[]) {
  let sum = 0;
  for (let i = 0; i < 4; i++)
    sum += a[i * 3] * b[perm[i] * 3] + a[i * 3 + 1] * b[perm[i] * 3 + 1] + a[i * 3 + 2] * b[perm[i] * 3 + 2];
  return Math.acos(clamp(((sum * 3) / (4 * R * R) - 1) * 0.5, -1, 1));
}
function closest(model: Model, a: Float32Array, b: Float32Array) {
  let best = 100,
    index = 0;
  for (let i = 0; i < 12; i++) {
    const d = angle(a, b, model.permutations[i]);
    if (d < best) {
      best = d;
      index = i;
    }
  }
  return { angle: best, index };
}
function seeds(model: Model, samples: Bank, o: Observation, roi: Region, median: number, extent: number) {
  const score = evaluate(o, roi, median, extent);
  const scale = clamp(roi.size, median * 0.87, median * 1.18) / extent;
  const candidates: Candidate[] = [];
  for (const sample of samples) {
    let best = -Infinity,
      x = 0,
      y = 0,
      sz = 0;
    for (const mul of [0.93, 1.08]) {
      const d = mul * scale;
      const tx = roi.x - d * sample.dx * 0.78,
        ty = roi.y - d * sample.dy * 0.78;
      const value = score(tx, ty, d, sample.cells);
      if (value > best) {
        best = value;
        x = tx;
        y = ty;
        sz = d;
      }
    }
    const { yaw, pitch, roll, vertices } = sample;
    candidates.push({ x, y, scale: sz, yaw, pitch, roll, perspective: 0.04, score: best, vertices });
  }
  candidates.sort((a, b) => b.score - a.score);
  const top: Candidate[] = [];
  for (const c of candidates) {
    if (top.some((t) => closest(model, t.vertices, c.vertices).angle < 0.3)) continue;
    top.push(c);
    if (top.length === 10) break;
  }
  return top.map((q) => refine(model, score, q)).sort((a, b) => b.score - a.score);
}

export interface Pose {
  seed: Seed;
  spin: number;
  verts: Float32Array;
  values: Float32Array;
  visible: Float32Array;
  total: number;
  best: number;
  weight: number;
}
function sample(frame: Observation, seed: Seed) {
  const { width: w, height: h, ink } = frame;
  const { cells, x, y, scale } = seed;
  const values = new Float32Array(36 * 4),
    visible = new Float32Array(36);
  let total = 0,
    best = 0,
    weight = 0;
  for (let i = 0; i < cells.length; i += 10) {
    const amt = Math.min(1, cells[i + 1] * 1.35);
    const slot = cells[i];
    for (let j = 0; j < 7; j++) {
      const k = i + 2 + (j <= 3 ? j : j - 3) * 2,
        t = j <= 3 ? k : i + 4 + ((j - 3) % 3) * 2;
      const px = Math.floor(x + scale * (cells[k] + cells[t]) * 0.5),
        py = Math.floor(y + scale * (cells[k + 1] + cells[t + 1]) * 0.5);
      if (px < 0 || py < 0 || px >= w || py >= h) continue;
      const v = ink[py * w + px];
      if (v < 32) continue;
      const amount = (amt * (v >> 4)) / 105;
      values[slot * 4 + (v & 15)] += amount;
      visible[slot] += amount;
      total += amount;
    }
    const j = slot * 4;
    best += Math.max(values[j], values[j + 1], values[j + 2], values[j + 3]);
    weight += amt;
  }
  return { values, visible, total, best, weight };
}

function emit(model: Model, frame: Observation, seed: Seed): Pose[] {
  const p = sample(frame, seed);
  return model.masks.map((m, spin) => {
    const values = new Float32Array(36 * 4),
      visible = new Float32Array(36);
    const verts = new Float32Array(12);
    const perm = model.permutations[spin];
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) verts[i * 3 + k] = seed.vertices[perm[i] * 3 + k];
    for (let i = 0; i < 36; i++) {
      visible[i] = p.visible[m[i]];
      for (let j = 0; j < 4; j++) values[4 * i + j] = p.values[4 * m[i] + j];
    }
    return { ...p, seed, spin, values, visible, verts };
  });
}
export function agreement(p: Pose, s: Uint8Array) {
  let score = 0;
  for (let i = 0; i < 36; i++) score += p.values[i * 4 + s[i]];
  return score;
}
// A spatial moment underestimates the long edge of a near-frontal face.
// In dense, uncluttered views the area of coloured caps provides another
// scale estimate. A tetrahedron face has area 6.1 in /sim coordinates,
// about 4.8 after the sticker margins. Never shrink an existing proposal.
function capArea(frame: Observation, roi: Region, width: number) {
  const { x, y } = roi;
  const radius = width * 0.84;
  let sum = 0;
  for (let v = Math.max(0, Math.floor(y - radius)); v < Math.min(frame.height, y + radius); v += 2)
    for (let u = Math.max(0, Math.floor(x - radius)); u < Math.min(frame.width, x + radius); u += 2) {
      if ((v - y) ** 2 + (u - x) ** 2 > radius ** 2) continue;
      sum += frame.ink[v * frame.width + u] >> 4;
    }
  return (sum * 4) / 15;
}

/** Form local pose proposals on the triangular grid. Also project the
 * best poses from both neighbours onto the present image and refit them
 * to retain orientation candidates through a partially obscuring hand. */
export function projectFrames(
  model: Model,
  frames: Observation[],
  samples: Bank,
  rois: Region[],
  width: number,
  extent: number,
  flow: boolean,
  progress: (value: number) => void,
) {
  if (extent <= 3.8) {
    const area = rois.map((r, i) => capArea(frames[i], r, width));
    const median = area.slice().sort((a, b) => a - b)[Math.floor(area.length / 2)];
    const density = median / (width * width);
    if (density > 0.37 && density < 0.92) {
      const factor = extent / Math.sqrt(4.8);
      width = Math.max(width, Math.sqrt(median) * factor);
      rois = rois.map((r, i) => ({ ...r, size: Math.max(r.size, Math.sqrt(area[i]) * factor) }));
    }
  }
  const raw = rois.map((r, i) => {
    if (!(i % 6)) progress((0.72 * i) / rois.length);
    return seeds(model, samples, frames[i], r, width, extent);
  });
  return raw.map((arr, i) => {
    if (!(i % 6)) progress(0.72 + (0.28 * i) / rois.length);
    const out = arr.slice(0, 8);
    if (!flow) return out.flatMap((s) => emit(model, frames[i], s));
    const local = evaluate(frames[i], rois[i], width, extent);
    for (const d of [-1, 1]) {
      const neighbor = raw[i + d];
      if (!neighbor) continue;
      let extra = 0;
      for (const s of neighbor.slice(0, 5)) {
        const x = s.x + rois[i].x - rois[i + d].x,
          y = s.y + rois[i].y - rois[i + d].y;
        const target = { ...s, x, y };
        const fit = refine(model, local, target, false);
        if (
          out.some(
            (t) =>
              Math.hypot(t.x - fit.x, t.y - fit.y) < width * 0.08 &&
              closest(model, t.vertices, fit.vertices).angle < 0.21,
          )
        )
          continue;
        out.push(fit);
        if (++extra >= 3) break;
      }
    }
    return out.flatMap((s) => emit(model, frames[i], s));
  });
}

export function rotation(pose: Pose): [number, number, number, number, number, number, number] {
  const { x, y, scale, perspective } = pose.seed;
  // Invert the tetrahedral basis. The four unit axes have covariance I/3.
  const a = 3 / (4 * R);
  let tx = 0,
    ty = 0,
    tz = 0,
    ry = 0,
    uy = 0;
  for (let j = 0; j < 4; j++) {
    const basis = axes[j],
      v = pose.verts;
    tx += a * v[3 * j + 2] * basis[0];
    ty += a * v[3 * j + 2] * basis[1];
    tz += a * v[3 * j + 2] * basis[2];
    ry += a * v[3 * j] * basis[1];
    uy -= a * v[3 * j + 1] * basis[1];
  }
  return [x, y, scale, Math.atan2(tx, -tz), Math.asin(clamp(ty, -1, 1)), Math.atan2(ry, uy), perspective];
}
