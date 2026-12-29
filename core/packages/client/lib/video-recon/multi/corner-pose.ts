import { cubeGeometry } from './cube-geometry';
import type { Observation } from './pixels';
import type { CameraPose } from './projection';
import { basis, CORNER_SIDE as SIDE, CORNER_WIDTH as W, type CornerMap } from './corner-observation';

const MID = W / 2,
  D = Math.PI / 180;
export const puzzle = cubeGeometry(2);
export interface CornerPose extends CameraPose {
  yaw: number;
  pitch: number;
  roll: number;
  score: number;
  appearance: Float32Array;
  strength: number;
}
const normals = [1, 0, 2, 1, 0, 2];
const signs = [1, 1, 1, -1, -1, -1];
const centers = puzzle.slots.map((s) => s.center.map((x) => Math.sign(x) * 0.25));
type Params = { x: number; y: number; side: number; yaw: number; pitch: number; roll: number; score: number };
function template() {
  return {
    weights: new Float32Array(3),
    samples: new Int16Array(3 * (20 + 24)),
    n: 0,
    area: 0,
    outside: new Int16Array(32),
    border: 0,
  };
}
type Template = ReturnType<typeof template>;
/** Precompute image offsets of the four quadrants of each visible face.
 * The five interior taps vote for a colour before any state is assumed.
 * Sample all three parallel grid lines and the exterior of the silhouette. */
function build(t: Template, yaw: number, pitch: number, roll: number, side: number) {
  const { right: x, up: y, toward: z } = basis(yaw, pitch, roll);
  let n = 0,
    k = 0,
    area = 0,
    border = 0;
  for (let face = 0; face < 6; face++) {
    const i = normals[face],
      v = signs[face],
      factor = z[i] * v;
    if (factor < 0.06) continue;
    t.weights[n++] = factor;
    area += factor;
    const a = (i + 1) % 3,
      b = (i + 2) % 3;
    const cx = x[i] * v * side * 0.5,
      cy = -y[i] * v * side * 0.5;
    const ax = x[a] * side,
      ay = -y[a] * side,
      bx = x[b] * side,
      by = -y[b] * side;
    for (let j = 4 * face; j < 4 * face + 4; j++) {
      const q = centers[j],
        tx = cx + q[a] * ax + q[b] * bx,
        ty = cy + q[a] * ay + q[b] * by;
      t.samples[k++] = Math.round(tx) + W * Math.round(ty);
      for (let uv = 0; uv < 4; uv++) {
        const u = uv & 1 ? 0.135 : -0.135,
          v = uv & 2 ? 0.135 : -0.135;
        t.samples[k++] = Math.round(tx + u * ax + v * bx) + W * Math.round(ty + u * ay + v * by);
      }
    }
    for (let j = -1; j <= 1; j++)
      for (let h = 0; h < 4; h++) {
        const u = 0.5 * j,
          v = (h - 1.5) * 0.25;
        t.samples[k++] = Math.round(cx + u * ax + v * bx) + W * Math.round(cy + u * ay + v * by);
        t.samples[k++] = Math.round(cx + v * ax + u * bx) + W * Math.round(cy + v * ay + u * by);
        if (j !== 0 && j * z[a] < 0.06)
          t.outside[border++] =
            Math.round(1.165 * (cx + u * ax + v * bx)) + W * Math.round(1.165 * (cy + u * ay + v * by));
        if (j !== 0 && j * z[b] < 0.06)
          t.outside[border++] =
            Math.round(1.165 * (cx + v * ax + u * bx)) + W * Math.round(1.165 * (cy + v * ay + u * by));
      }
  }
  t.n = n;
  t.area = area;
  t.border = border;
  return t;
}

// Bucket six has zero opacity and absorbs hands, seams and background.
const votes = new Int16Array(7);
function score(t: Template, ink: Uint8Array, edge: Float32Array, origin: number) {
  let total = 0,
    r = 0;
  const taps = t.samples;
  for (let f = 0; f < t.n; f++) {
    let agree = 0,
      support = 0;
    for (let j = 0; j < 4; j++) {
      // Most five-point samples contain a single hue plus invisible pixels.
      // Only competing colours need six weighted counters in this hot loop.
      const a = ink[origin + taps[r++]],
        b = ink[origin + taps[r++]],
        c = ink[origin + taps[r++]],
        d = ink[origin + taps[r++]],
        e = ink[origin + taps[r++]];
      const x = a & 15,
        y = b & 15,
        z = c & 15,
        u = d & 15,
        v = e & 15;
      const ia = a >>> 4,
        ib = b >>> 4,
        ic = c >>> 4,
        id = d >>> 4,
        ie = e >>> 4;
      const sum = ia + ib + ic + id + ie;
      const mask = ((1 << x) | (1 << y) | (1 << z) | (1 << u) | (1 << v)) & 63;
      if ((mask & (mask - 1)) === 0) {
        agree += sum;
      } else {
        votes[0] = votes[1] = votes[2] = votes[3] = votes[4] = votes[5] = votes[6] = 0;
        votes[x] = ia;
        votes[y] += ib;
        votes[z] += ic;
        votes[u] += id;
        votes[v] += ie;
        const max = Math.max(votes[x], votes[y], votes[z], votes[u], votes[v]);
        agree += max - 1.6 * (sum - max);
      }
    }
    for (let k = 0; k < 24; k++) support += edge[origin + taps[r++]];
    total += t.weights[f] * (agree / 300 + (2.3 * support) / 24);
  }
  let exterior = 0;
  for (let m = 0; m < t.border; m++) {
    const v = ink[origin + t.outside[m]];
    exterior += (v >>> 4) * ((v & 15) === 0 ? 0.26 : 1);
  }
  return total / t.area + 0.28 * (t.area - 1) - (0.62 * exterior) / (15 * t.border);
}
type BankEntry = { yaw: number; pitch: number; roll: number; side: number; t: Template };
let bank: BankEntry[] | undefined;
/** Only sample the nearest front face modulo the 24 rigid orientations. */
function createBank() {
  const out: BankEntry[] = [];
  for (let yaw = -45; yaw <= 45; yaw += 15) {
    for (let pitch = -45; pitch <= 45; pitch += 15) {
      if (Math.abs(Math.tan(pitch * D)) > Math.cos(yaw * D) + 0.001) continue;
      for (let roll = -45; roll < 45; roll += 15) {
        for (const side of [39, 45, 51])
          out.push({ yaw, pitch, roll, side, t: build(template(), yaw, pitch, roll, side) });
      }
    }
  }
  return out;
}
const penalties = Array.from({ length: 49 }, (_, i) => {
  const x = ((i % 7) - 3) * 5,
    y = (Math.floor(i / 7) - 3) * 5;
  return { x, y, origin: (y + MID) * W + x + MID, penalty: 0.00021 * (x * x + y * y) };
});
/** Coarse search over templates, then coordinate ascent on a small set
 * of distinct local maxima. The temporal beam can reject a strong isolated
 * maximum when adjacent frames disagree with it. */
export function proposals(map: CornerMap) {
  const { ink, edge } = map;
  bank ??= createBank();
  const broad: Params[] = [];
  for (const { yaw, pitch, roll, side, t } of bank) {
    let s = -100,
      bx = 0,
      by = 0;
    for (let i = 0; i < penalties.length; i++) {
      const p = penalties[i],
        val = score(t, ink, edge, p.origin) - p.penalty;
      if (val > s) {
        s = val;
        bx = p.x;
        by = p.y;
      }
    }
    broad.push({ x: bx, y: by, side, yaw, pitch, roll, score: s - 0.0022 * (side - SIDE) ** 2 });
  }
  broad.sort((a, b) => b.score - a.score);
  const distinct: Params[] = [];
  for (const c of broad) {
    if (
      distinct.some(
        (b) =>
          (c.yaw - b.yaw) ** 2 +
            (c.pitch - b.pitch) ** 2 +
            (c.roll - b.roll) ** 2 +
            5 * ((c.x - b.x) ** 2 + (c.y - b.y) ** 2 + (c.side - b.side) ** 2) <
          540,
      )
    )
      continue;
    distinct.push(c);
    if (distinct.length === 18) break;
  }
  const t = template();
  for (const p of distinct) {
    const fit = () => {
      if (Math.abs(p.x) + p.side * 1.01 > MID - 1 || Math.abs(p.y) + p.side * 1.01 > MID - 1) return -100;
      build(t, p.yaw, p.pitch, p.roll, p.side);
      return (
        score(t, ink, edge, (p.y + MID) * W + (p.x + MID)) -
        0.00021 * (p.x * p.x + p.y * p.y) -
        0.0022 * (p.side - SIDE) ** 2
      );
    };
    for (const step of [3, 2, 2, 1, 1, 1]) {
      for (const axis of ['x', 'y', 'side', 'yaw', 'pitch', 'roll'] as const) {
        const d = axis === 'x' || axis === 'y' ? step : axis === 'side' ? Math.ceil(1.33 * step) : 2 * step;
        const b = p[axis];
        let target = b;
        p[axis] = b + d;
        const a = fit();
        if (a > p.score) {
          target = p[axis];
          p.score = a;
        }
        p[axis] = b - d;
        const c = fit();
        if (c > p.score) {
          target = p[axis];
          p.score = c;
        }
        p[axis] = target;
      }
    }
  }
  distinct.sort((a, b) => b.score - a.score);
  const out: CornerPose[] = [];
  for (const c of distinct) {
    const pose: CornerPose = {
      ...basis(c.yaw, c.pitch, c.roll),
      yaw: c.yaw,
      pitch: c.pitch,
      roll: c.roll,
      x: map.cx + c.x * map.pitch,
      y: map.cy + c.y * map.pitch,
      scale: (c.side * map.pitch) / 3,
      perspective: 0,
      score: c.score,
      appearance: new Float32Array(24 * 6),
      strength: 0,
    };
    readColors(pose, map.obs);
    out.push(pose);
  }
  return out;
}

/** Estimate six independent label masses per sticker using a denser 5x5
 * patch. Low visibility contributes less. Empty patches are not evidence. */
function readColors(pose: CornerPose, obs: Observation) {
  const { right: x, up: y, toward: z, appearance } = pose;
  const side = pose.scale * 3;
  const { width: w, height: h } = obs;
  appearance.fill(0);
  let strength = 0;
  for (let face = 0; face < 6; face++) {
    const i = normals[face],
      v = signs[face],
      factor = z[i] * v;
    if (factor < 0.08) continue;
    const a = (i + 1) % 3,
      b = (i + 2) % 3;
    const cx = pose.x + x[i] * v * side * 0.5,
      cy = pose.y - y[i] * v * side * 0.5;
    const ax = x[a] * side,
      ay = -y[a] * side,
      bx = x[b] * side,
      by = -y[b] * side;
    for (let j = 4 * face; j < 4 * face + 4; j++) {
      const q = centers[j],
        tx = cx + q[a] * ax + q[b] * bx,
        ty = cy + q[a] * ay + q[b] * by;
      for (let va = -2; va <= 2; va++)
        for (let vb = -2; vb <= 2; vb++) {
          const u = va * 0.073,
            v = vb * 0.073;
          const rx = Math.floor(tx + u * ax + v * bx),
            ry = Math.floor(ty + u * ay + v * by);
          if (rx < 0 || ry < 0 || rx >= w || ry >= h) continue;
          const pixel = obs.ink[ry * w + rx],
            label = pixel & 15;
          if (label > 5) continue;
          const s = ((pixel >>> 4) / 375) * Math.sqrt(factor);
          appearance[j * 6 + label] += s;
          strength += s;
        }
    }
  }
  pose.strength = strength;
}
