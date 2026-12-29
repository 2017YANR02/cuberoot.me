import {
  CORNER_WIDTH as W,
  CORNER_SIDE as SIDE,
  basis,
  cornerMap,
  type CornerMap,
  type Spot,
} from './corner-observation';
import { polyGeometry } from './poly-geometry';
import { type CameraPose } from './projection';
import type { Observation } from './pixels';

export const puzzle = polyGeometry('skewb');
const mid = W / 2;
export interface SkewbPose extends CameraPose {
  score: number;
  appearance: Float32Array;
}
type Param = { x: number; y: number; side: number; yaw: number; pitch: number; roll: number; score: number };
// Sticker ids 0..23 are corner triangles, 24..29 are the six centre
// diamonds. Determine each face's in-plane order from its local axes.
const normals = [1, 1, 2, 2, 0, 0],
  signs = [1, -1, 1, -1, 1, -1];
const faces = normals.map((i, k) => {
  const a = (i + 1) % 3,
    b = (i + 2) % 3;
  const get = (s: number, t: number) =>
    puzzle.slots.findIndex((c) => c.normal[i] === signs[k] && s * c.center[a] > 0.4 && t * c.center[b] > 0.4);
  return [24 + k, get(-1, -1), get(-1, 1), get(1, -1), get(1, 1)];
});
// Coordinates are fractions of one face width about its centre.
const stencil = [
  [
    [0, 0],
    [0.24, 0],
    [-0.24, 0],
    [0, 0.24],
    [0, -0.24],
    [0.13, 0.13],
    [0.13, -0.13],
    [-0.13, 0.13],
    [-0.13, -0.13],
  ],
  ...[1, 2, 3, 4].map((i) => {
    const a = i > 2 ? 1 : -1,
      b = i % 2 === 0 ? 1 : -1;
    return [
      [0.33, 0.33],
      [0.4, 0.4],
      [0.4, 0.23],
      [0.23, 0.4],
    ].map(([u, v]) => [u * a, v * b]);
  }),
];
const lines: number[][] = [];
for (let a = -1; a <= 1; a += 2)
  for (let b = -1; b <= 1; b += 2) {
    for (let k = 1; k < 5; k++) lines.push([a * k * 0.1, b * (5 - k) * 0.1]);
  }
for (let a = -1; a <= 1; a += 2)
  for (let k = 0; k < 4; k++) {
    lines.push([a * 0.5, (k - 1.5) * 0.25], [(k - 1.5) * 0.25, a * 0.5]);
  }
const edgeSamples = lines.length;
function blank() {
  return {
    count: 0,
    weight: 0,
    weights: new Float32Array(3),
    indices: new Int16Array(3 * (25 + edgeSamples)),
    ring: new Int16Array(48),
    outside: 0,
  };
}
type Template = ReturnType<typeof blank>;
// 24-fold symmetry lets us search the normal of the most visible face,
// with at most 45 degrees of roll, then recover real axes by permutation.
function build(t: Template, yaw: number, pitch: number, roll: number, side: number) {
  const { right: x, up: y, toward: z } = basis(yaw, pitch, roll);
  let count = 0,
    weight = 0,
    k = 0,
    outside = 0;
  for (let f = 0; f < 6; f++) {
    const i = normals[f],
      s = signs[f],
      v = s * z[i];
    if (v < 0.08) continue;
    t.weights[count++] = v;
    weight += v;
    const a = (i + 1) % 3,
      b = (i + 2) % 3;
    const cx = x[i] * s * side * 0.5,
      cy = -y[i] * s * side * 0.5;
    const ax = x[a] * side,
      ay = -y[a] * side,
      bx = x[b] * side,
      by = -y[b] * side;
    const pix = (u: number, v: number, scale = 1) =>
      Math.round((cx + u * ax + v * bx) * scale) + W * Math.round((cy + u * ay + v * by) * scale);
    for (let j = 0; j < stencil.length; j++) {
      const items = stencil[j];
      for (let l = 0; l < items.length; l++) t.indices[k++] = pix(items[l][0], items[l][1]);
    }
    for (let l = 0; l < lines.length; l++) {
      const u = lines[l][0],
        v = lines[l][1];
      t.indices[k++] = pix(u, v);
      if ((Math.abs(u) === 0.5 && u * z[a] < 0.04) || (Math.abs(v) === 0.5 && v * z[b] < 0.04))
        t.ring[outside++] = pix(u, v, 1.16);
    }
  }
  t.count = count;
  t.weight = weight;
  t.outside = outside;
  return t;
}
// A candidate should have homogeneous stickers, internal seams,
// support along the cube boundary and little plastic just outside.
const votes = new Int16Array(7);
function score(t: Template, ink: Uint8Array, edge: Float32Array, origin: number) {
  let total = 0,
    k = 0;
  for (let f = 0; f < t.count; f++) {
    let agree = 0,
      support = 0;
    for (let j = 0; j < 5; j++) {
      votes[0] = votes[1] = votes[2] = votes[3] = votes[4] = votes[5] = votes[6] = 0;
      let max = 0,
        sum = 0;
      for (let u = 0; u < (j === 0 ? 9 : 4); u++) {
        const v = ink[origin + t.indices[k++]],
          w = v >>> 4;
        const value = (votes[v & 15] += w);
        if (value > max) max = value;
        sum += w;
      }
      agree += max - 1.6 * (sum - max);
    }
    for (let u = 0; u < edgeSamples; u++) support += edge[origin + t.indices[k++]];
    total += t.weights[f] * (agree / 375 + (2.1 * support) / edgeSamples);
  }
  let exterior = 0;
  for (let m = 0; m < t.outside; m++) {
    const v = ink[origin + t.ring[m]];
    exterior += (v >>> 4) * ((v & 15) === 0 ? 0.29 : 1);
  }
  return total / t.weight + 0.16 * (t.weight - 1) - (0.62 * exterior) / (15 * t.outside);
}
// A cheap pass over the centre and alternating seam samples keeps
// five translations for an exact score at each orientation and scale.
function coarse(t: Template, ink: Uint8Array, edge: Float32Array, origin: number) {
  let total = 0,
    k = 0;
  const q = t.indices;
  for (let f = 0; f < t.count; f++) {
    const center = ink[origin + q[k]],
      color = center & 15;
    let agree = center >>> 4;
    for (let i = 1; i < 5; i++) {
      const v = ink[origin + q[k + i]];
      agree += (v >>> 4) * ((v & 15) === color ? 1 : -0.9);
    }
    k += 25;
    let support = 0;
    for (let j = 0; j < 32; j += 2) support += edge[origin + q[k + j + ((j >> 3) & 1)]];
    total += t.weights[f] * (agree * 0.0067 + (2.1 * support) / 16);
    k += 32;
  }
  let exterior = 0;
  for (let i = 0; i < t.outside; i += 3) exterior += ink[origin + t.ring[i]] >>> 4;
  return total / t.weight - (0.62 * exterior) / (5 * t.outside);
}
type Entry = { yaw: number; pitch: number; roll: number; side: number; t: Template };
let bank: Entry[] | undefined;
function makeBank() {
  const out: Entry[] = [];
  for (let yaw = -45; yaw <= 45; yaw += 15)
    for (let pitch = -45; pitch <= 45; pitch += 15) {
      if (Math.abs(Math.tan((pitch * Math.PI) / 180)) > Math.cos((yaw * Math.PI) / 180) + 0.001) continue;
      for (let roll = -45; roll < 45; roll += 15)
        for (const side of [36, 43, 50])
          out.push({ yaw, pitch, roll, side, t: build(blank(), yaw, pitch, roll, side) });
    }
  return out;
}
const grid = Array.from({ length: 25 }, (_, i) => {
  const x = ((i % 5) - 2) * 5,
    y = (Math.floor(i / 5) - 2) * 5;
  return { x, y, origin: (y + mid) * W + x + mid, penalty: 0.00027 * (x * x + y * y) };
});
// On an undersampled face, adjacent probes may hit the same source
// pixel. Blend in wider, lightly smoothed colour and luminance edges.
function strengthenEdges(map: CornerMap) {
  const { obs, cx, cy, pitch, ink, edge } = map;
  const w = W,
    s = 2;
  const light = new Uint8Array(w * w);
  const res = new Float32Array(w * w);
  for (let y = 0, i = 0; y < w; y++) {
    const q = Math.floor(cy + (y - mid) * pitch);
    for (let x = 0; x < w; x++, i++) {
      const p = Math.floor(cx + (x - mid) * pitch);
      if (p < 0 || q < 0 || p >= obs.width || q >= obs.height) continue;
      light[i] = obs.light[q * obs.width + p];
    }
  }
  for (let y = s; y < w - s; y++)
    for (let i = y * w + s, end = (y + 1) * w - s; i < end; i++) {
      const a = i - s,
        b = i + s,
        c = i - s * w,
        d = i + s * w;
      const l = Math.max(Math.abs(light[a] - light[b]), Math.abs(light[c] - light[d]));
      const u = ((ink[a] ^ ink[b]) & 15) === 0 ? 0 : (ink[a] >>> 4) + (ink[b] >>> 4);
      const v = ((ink[c] ^ ink[d]) & 15) === 0 ? 0 : (ink[c] >>> 4) + (ink[d] >>> 4);
      res[i] = Math.min(1, Math.max(u, v) / 26 + Math.max(0, l - 10) / 115);
    }
  const tmp = new Float32Array(res.length);
  for (let y = 0; y < w; y++)
    for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) tmp[i] = (res[i - 1] + res[i] + res[i + 1]) / 3;
  for (let i = w; i < res.length - w; i++) res[i] = (tmp[i - w] + tmp[i] + tmp[i + w]) / 3;
  const mix = 0.65,
    scale = 0.83;
  for (let i = 0; i < edge.length; i++) edge[i] = edge[i] * (1 - mix) + scale * mix * res[i];
}

export function skewbPoses(obs: Observation, spot: Spot, side: number, small = false) {
  const map = cornerMap(obs, spot, side);
  if (small) strengthenEdges(map);
  const { ink, edge } = map;
  bank ??= makeBank();
  const broad: Param[] = [];
  const keep = 5,
    values = new Float32Array(keep),
    indices = new Int8Array(keep);
  for (const { yaw, pitch, roll, side, t } of bank) {
    let best = -100,
      bx = 0,
      by = 0;
    values.fill(-100);
    for (let i = 0; i < grid.length; i++) {
      const g = grid[i],
        v = coarse(t, ink, edge, g.origin) - g.penalty;
      if (v <= values[keep - 1]) continue;
      let j = keep - 1;
      while (j && v > values[j - 1]) {
        values[j] = values[j - 1];
        indices[j] = indices[j - 1];
        j--;
      }
      indices[j] = i;
      values[j] = v;
    }
    for (let i = 0; i < keep; i++) {
      const g = grid[indices[i]],
        value = score(t, ink, edge, g.origin) - g.penalty;
      if (value > best) {
        best = value;
        bx = g.x;
        by = g.y;
      }
    }
    broad.push({ yaw, pitch, roll, side, x: bx, y: by, score: best - 0.0012 * (side - SIDE) ** 2 });
  }
  broad.sort((a, b) => b.score - a.score);
  const distinct: Param[] = [];
  for (const p of broad) {
    if (
      distinct.some(
        (q) =>
          (p.yaw - q.yaw) ** 2 +
            (p.pitch - q.pitch) ** 2 +
            (p.roll - q.roll) ** 2 +
            5 * ((p.x - q.x) ** 2 + (p.y - q.y) ** 2 + (p.side - q.side) ** 2) <
          510,
      )
    )
      continue;
    distinct.push(p);
    if (distinct.length === 22) break;
  }
  const t = blank();
  for (const p of distinct) {
    let yaw = Infinity,
      pitch = Infinity,
      roll = Infinity,
      size = Infinity;
    const fit = () => {
      if (Math.max(Math.abs(p.x), Math.abs(p.y)) + p.side > mid - 1) return -100;
      if (yaw !== p.yaw || pitch !== p.pitch || roll !== p.roll || size !== p.side)
        build(t, (yaw = p.yaw), (pitch = p.pitch), (roll = p.roll), (size = p.side));
      return (
        score(t, ink, edge, (p.y + mid) * W + (p.x + mid)) -
        0.00027 * (p.x * p.x + p.y * p.y) -
        0.0012 * (p.side - SIDE) ** 2
      );
    };
    for (const step of [3, 2, 2, 1, 1]) {
      for (const axis of ['x', 'y', 'side', 'yaw', 'pitch', 'roll'] as const) {
        const d = axis === 'x' || axis === 'y' ? step : axis === 'side' ? Math.ceil(1.33 * step) : 2 * step;
        const old = p[axis];
        let after = old;
        p[axis] = old + d;
        const up = fit();
        if (up > p.score) {
          after = p[axis];
          p.score = up;
        }
        p[axis] = old - d;
        const down = fit();
        if (down > p.score) {
          after = p[axis];
          p.score = down;
        }
        p[axis] = after;
      }
    }
  }
  distinct.sort((a, b) => b.score - a.score);
  const poses: SkewbPose[] = [];
  for (const p of distinct) {
    const pose: SkewbPose = {
      ...basis(p.yaw, p.pitch, p.roll),
      x: map.cx + p.x * map.pitch,
      y: map.cy + p.y * map.pitch,
      scale: (p.side * map.pitch) / 3,
      perspective: 0,
      score: p.score,
      appearance: new Float32Array(30 * 6),
    };
    readColor(pose, obs);
    poses.push(pose);
  }
  return poses;
}
// Once the geometry is fixed, read fresh pixels with a denser stencil
// inside each sticker. Keep all six votes, including ambiguous colours.
const readStencil = stencil.map((s, i) => {
  const count = i === 0 ? 5 : 4;
  const samples: number[][] = [];
  for (let u = -count; u <= count; u++)
    for (let v = -count; v <= count; v++) {
      if (Math.abs(u) + Math.abs(v) > count) continue;
      const a = s[0][0],
        b = s[0][1],
        d = i === 0 ? 0.067 : 0.037;
      const x = a + u * d,
        y = b + v * d;
      if (i && (Math.abs(x) + Math.abs(y) < 0.542 || Math.max(Math.abs(x), Math.abs(y)) > 0.453)) continue;
      samples.push([x, y]);
    }
  return samples;
});
function readColor(pose: SkewbPose, obs: Observation) {
  const { right: x, up: y, toward: z, appearance } = pose;
  const side = pose.scale * 3;
  const { width: w, height: h } = obs;

  for (let f = 0; f < 6; f++) {
    const i = normals[f],
      s = signs[f],
      factor = z[i] * s;
    if (factor < 0.07) continue;
    const a = (i + 1) % 3,
      b = (i + 2) % 3;
    const cx = pose.x + x[i] * s * side * 0.5,
      cy = pose.y - y[i] * s * side * 0.5;
    const ax = x[a] * side,
      ay = -y[a] * side,
      bx = x[b] * side,
      by = -y[b] * side;
    for (let j = 0; j < 5; j++) {
      const slots = readStencil[j],
        offset = faces[f][j] * 6;
      const weight = ((j ? 1 : 1.85) * Math.sqrt(factor)) / (15 * slots.length);
      for (const [u, v] of slots) {
        const px = Math.floor(cx + u * ax + v * bx),
          py = Math.floor(cy + u * ay + v * by);
        if (px < 0 || py < 0 || px >= w || py >= h) continue;
        const code = obs.ink[py * w + px],
          label = code & 15;
        if (label >= 6) continue;
        const gain = (code >>> 4) * weight;
        appearance[offset + label] += gain;
      }
    }
  }
}
