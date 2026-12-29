import type { Vec3 } from './geometry';
import { dot, normalize, cross, type CameraPose } from './projection';
import {
  puzzle,
  slots,
  n,
  mid,
  plane,
  groups,
  type Image,
  type Field,
  improve,
  toImage,
  fromImage,
  fieldAt,
} from './minx-camera';
import { clamp } from './minx-observation';

/** Circular sums provide a soft centre prior. Hand occlusion can mask
 * a sizeable fraction of a dodecahedron, so no hard contour is needed. */
const masks = [0.2, 1, 1, 1, 0.56, 0.94, 0.22, 0.79, 0.82, 1, 1, 0.08, 0, 0, 0, 0];
const rings = [31, 35, 38].map((r) => {
  return Int32Array.from({ length: r * 2 + 1 }, (_, k) => Math.floor(Math.sqrt(r * r - (k - r) ** 2)));
});
export function centerField(img: Image) {
  const { ink } = img,
    lengths = new Float32Array(plane);
  for (let row = 0; row < plane; row += n) {
    let sum = 0;
    for (let x = 0; x < n; x++) {
      const code = ink[row + x];
      sum += (masks[code & 15] * (code >> 4)) / 15;
      lengths[row + x] = sum;
    }
  }
  const field = new Float32Array(plane);
  let best = -Infinity,
    px = 0,
    py = 0;
  for (let y = 39; y < n - 39; y++)
    for (let x = 39; x < n - 39; x++) {
      let mass = 0;
      for (let j = 0; j < rings.length; j++) {
        const row = rings[j];
        let total = 0;
        for (let k = 0, idx = (y - (row.length >> 1)) * n + x; k < row.length; k++, idx += n) {
          total += lengths[idx + row[k]] - lengths[idx - row[k] - 1];
        }
        mass += total * (j === 1 ? 0.65 : j === 0 ? 0.08 : 0.27);
      }
      const score = mass * 0.009 - 0.0012 * ((x - mid) ** 2 + (y - mid) ** 2);
      field[y * n + x] = score;
      if (score > best) {
        best = score;
        px = x;
        py = y;
      }
    }
  const score = (x: number, y: number) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      v = y - j,
      k = i + j * n;
    if (i < 39 || j < 39 || i >= n - 40 || j >= n - 40) return -6;
    return clamp(
      (1 - v) * ((1 - u) * field[k] + u * field[k + 1]) +
        v * ((1 - u) * field[k + n] + u * field[k + n + 1]) -
        best,
      -6,
      0,
    );
  };
  return { x: px, y: py, score };
}

const caps = slots.map(({ center, vertices }) => {
  const a: Vec3[] = [],
    b: Vec3[] = [];
  for (let i = 0; i < vertices.length; i++) {
    const from = vertices[i],
      to = vertices[(i + 1) % vertices.length];
    const position = (fraction: number): Vec3 => [
      center[0] * (1 - fraction) + (from[0] + to[0]) * 0.5 * fraction,
      center[1] * (1 - fraction) + (from[1] + to[1]) * 0.5 * fraction,
      center[2] * (1 - fraction) + (from[2] + to[2]) * 0.5 * fraction,
    ];
    a.push(position(0.56));
    b.push(position(1.058));
  }
  return { a, b };
});

/** Compare the cap interior with the expected gap at its edge. */
export function capScore(pose: CameraPose, field: Field, state: Uint8Array) {
  const { x, y, scale, perspective: p, right: r, up: u, toward: z } = pose;
  const { votes, edge } = field;
  let score = 0,
    total = 0;
  const location = (v: Vec3) => {
    const k = scale / (1 - p * dot(v, z));
    const a = (x + k * dot(v, r)) | 0,
      b = (y - k * dot(v, u)) | 0;
    return a < 0 || a >= n || b < 0 || b >= n ? -1 : b * n + a;
  };
  for (let f = 0; f < 12; f++) {
    const incidence = dot(slots[f].normal, z) - p * 1.44;
    if (incidence < 0.07) continue;
    const weight = Math.min(1, 0.19 + 1.2 * incidence);
    let sum = 0;
    const ids = groups[f];
    for (let j = 0; j < 11; j++) {
      const id = ids[j],
        offset = plane * state[id],
        k = location(slots[id].center);
      if (k < 0) continue;
      const { a, b } = caps[id];
      let outer = 0,
        inner = 0,
        ink = 0;
      for (let h = 0; h < a.length; h++) {
        const i = location(a[h]),
          l = location(b[h]);
        if (i >= 0) {
          ink += votes[offset + i];
          inner += edge[i];
        }
        if (l >= 0) outer += edge[l];
      }
      const hit =
        votes[offset + k] * 0.42 +
        (ink * 0.58) / a.length +
        (0.33 * (outer - 0.59 * inner)) / a.length -
        0.16 * edge[k];
      sum += hit * (j ? 1 : 1.46);
    }
    score += sum * weight;
    total += weight;
  }
  return (score * 3) / Math.max(total, 1);
}

// Neighbouring face normals have dot product 1 / sqrt(5). Their common
// edge lies at the intersection of two support planes of height h.
const h = dot(slots[0].center, slots[0].normal);
const corners = slots.slice(0, 12).map((s) => s.normal);
const shift = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t];
const scale = (a: Vec3, t: number): Vec3 => [a[0] * t, a[1] * t, a[2] * t];
function nearest(f: number, p: Vec3) {
  let best = 0,
    cost = Infinity;
  for (let k = 0; k < slots.length; k++) {
    if (puzzle.solved[k] !== f) continue;
    const c = slots[k].center;
    const e = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2;
    if (e < cost) {
      cost = e;
      best = k;
    }
  }
  return best;
}
const sides = corners.map((a, f) =>
  corners.flatMap((b, i) => {
    const d = dot(a, b);
    if (Math.abs(d - 1 / Math.sqrt(5)) > 0.01) return [];
    const c = scale(shift(a, b, 1), h / (1 + d));
    const inner = normalize(shift(scale(a, d), b, -1));
    const along = normalize(cross(a, b));
    return [
      {
        other: i,
        points: [-0.51, -0.34, -0.17, 0, 0.17, 0.34, 0.51].map((l) => {
          const p = shift(c, along, l);
          const inside = shift(p, inner, 0.095);
          return {
            p,
            inside,
            outside: shift(p, inner, -0.145),
            id: nearest(f, inside),
            otherId: nearest(i, p),
          };
        }),
      },
    ];
  }),
);

export function outlineScore(pose: CameraPose, field: Field, state: Uint8Array = puzzle.solved) {
  const { x, y, scale, perspective: p, right: r, up: u, toward: z } = pose;
  const { votes, edge } = field;
  const location = (v: Vec3) => {
    const k = scale / (1 - p * dot(v, z));
    const a = Math.floor(x + k * dot(v, r)),
      b = Math.floor(y - k * dot(v, u));
    return a < 0 || a >= n || b < 0 || b >= n ? -1 : b * n + a;
  };
  let score = 0,
    mass = 0;
  for (let f = 0; f < 12; f++) {
    const incidence = dot(corners[f], z) - p * h;
    if (incidence < 0.075) continue;
    for (const { other, points } of sides[f]) {
      const near = dot(corners[other], z) - p * h;
      const weight = near < 0.02 ? 1.32 : 0.8;
      let sum = 0;
      for (const { p: v, inside: a, outside: b, id, otherId } of points) {
        const offset = plane * state[id];
        const i = location(v),
          j = location(a),
          k = location(b);
        if (i < 0 || j < 0 || k < 0) continue;
        const maxEdge = edge[i] - 0.36 * (edge[j] + edge[k]);
        const inside = votes[offset + j];
        const outside = votes[offset + k];
        const same = near > 0.02 && state[otherId] === state[id];
        sum += maxEdge * 0.68 + 0.7 * inside - (same ? -0.25 : 0.92) * outside;
      }
      score += sum * weight;
      mass += weight;
    }
  }
  return (score * 4) / Math.max(mass, 1);
}

/** A small, uniform subset of a solved face can score well even at an
 * impossible size. Refit using all face boundaries before tracking. */
export function refineSolved(original: CameraPose, img: Image) {
  const initial = toImage(original, img);
  const first = fieldAt(img, 2, 0.21),
    fine = fieldAt(img, 1, 0.24);
  const fit = (p: CameraPose, field: Field) =>
    outlineScore(p, field) + capScore(p, field, puzzle.solved) * 0.41 - 0.005 * (p.scale - initial.scale) ** 2;
  const scores = [];
  for (const s of [1, 1.08, 1.17, 1.24]) {
    const p = { ...initial, scale: initial.scale * s };
    const one = improve(p, (q) => fit(q, first), [1.8, 1.35, 1, 0.7, 0.4], false);
    const two = improve(one.pose, (q) => fit(q, fine), [1, 0.7, 0.55, 0.38, 0.22, 0.15], true);
    scores.push({ pose: fromImage(two.pose, img), score: two.score });
  }
  scores.sort((a, b) => b.score - a.score);
  return scores;
}
