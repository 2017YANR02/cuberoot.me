import { add, solve, fields } from './pose-step';
import { camera, type Viewpoint } from './camera-fit';
import { EMPTY, type PuzzleGeometry, type Vec3 } from './geometry';
import { SEAM, type Observation } from './pixels';
import { facing, project } from './projection';

// Interleaved sticker vertices, shared across frames. They cover both sides
// of the visible seams. A sticker centre alone often has no image gradient.
export function flowPoints(puzzle: PuzzleGeometry) {
  const points: { point: Vec3; normal: Vec3 }[] = [];
  const stride = puzzle.slots.length > 165 ? 2 : 1;
  for (let i = 0; i < puzzle.slots.length; i++) {
    if (puzzle.solved[i] === EMPTY) continue;
    const { vertices, normal } = puzzle.slots[i];
    const step = Math.max(stride, Math.round(vertices.length / 5));
    for (let j = i % stride; j < vertices.length; j += step) points.push({ point: vertices[j], normal });
  }
  return points;
}

function read(image: Uint8Array, w: number, x: number, y: number) {
  const i = x | 0, j = y | 0, k = j * w + i;
  const u = x - i, v = y - j;
  return (1 - v) * ((1 - u) * image[k] + u * image[k + 1])
    + v * ((1 - u) * image[k + w] + u * image[k + w + 1]);
}

/** Inverse compositional Lucas-Kanade on textured patches. Ignore an edge
 * with no second eigenvector: on a long line its tangential motion is
 * unknowable. Return an observed displacement and the photometric weight. */
function patch(
  a: Observation, b: Observation, sx: number, sy: number, dx: number, dy: number,
  stride: number, buffer: Float64Array, limit: number,
) {
  const x = Math.round(sx), y = Math.round(sy);
  const { width: w, height: h, light: source, ink } = a;
  const margin = 2 * stride + 2;
  if (x < margin || y < margin || x + margin >= w || y + margin >= h) return;
  let xx = 0, yy = 0, xy = 0, colors = 0, c = 0;
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
    const k = (y + j * stride) * w + x + i * stride;
    if ((ink[k] & 15) < SEAM) colors++;
    const gx = (source[k + 1] - source[k - 1]) * .5;
    const gy = (source[k + w] - source[k - w]) * .5;
    xx += gx * gx; yy += gy * gy; xy += gx * gy;
    buffer[c++] = source[k]; buffer[c++] = gx; buffer[c++] = gy;
  }
  const determinant = xx * yy - xy * xy;
  if (colors < 3 || determinant < 380 * (xx + yy) + 1) return;
  let residual = 0;
  for (let iter = 0; iter < 7; iter++) {
    let hx = 0, hy = 0;
    residual = 0; c = 0;
    const u = x + dx, v = y + dy;
    if (u < margin || v < margin || u + margin >= w || v + margin >= h) return;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const value = buffer[c++] - read(b.light, w, u + i * stride, v + j * stride);
      hx += value * buffer[c++]; hy += value * buffer[c++];
      residual += Math.abs(value);
    }
    const a1 = (yy * hx - xy * hy) / determinant;
    const b1 = (xx * hy - xy * hx) / determinant;
    dx += a1; dy += b1;
    if (dx * dx + dy * dy > limit * limit) return;
    if (a1 * a1 + b1 * b1 < .005) break;
  }
  if (residual > 25 * 28) return;
  return { dx, dy, weight: Math.min(1, colors / 12) / (1 + (residual / 310) ** 2) };
}

/** Estimate the common camera displacement with robust reprojection. Outlying
 * patches on the turning layer and moving fingers are downweighted jointly.
 * The result is only a seed for the independent silhouette fit. */
export function trackFlow(
  points: ReturnType<typeof flowPoints>, a: Observation, b: Observation, previous: Viewpoint, prior: Viewpoint,
) {
  const base = camera(previous), prediction = camera(prior);
  const shifted = fields.map((_, i) => camera(add(previous, fields.map((__, j) => i === j ? .05 : 0))));
  const step = Math.max(1, Math.round(previous.scale / 24));
  const buffer = new Float64Array(75);
  const rows: { x: number[]; y: number[]; dx: number; dy: number; weight: number }[] = [];
  const limit = Math.max(5, base.scale * .26);
  for (const { point, normal } of points) {
    if (facing(base, point, normal) < .07) continue;
    const [x, y] = project(base, point);
    const [px, py] = project(prediction, point);
    const observed = patch(a, b, x, y, px - x, py - y, step, buffer, limit);
    if (!observed) continue;
    const ax = [], ay = [];
    for (const view of shifted) {
      const [u, v] = project(view, point);
      ax.push((u - x) * 20);
      ay.push((v - y) * 20);
    }
    rows.push({ x: ax, y: ay, ...observed });
  }
  if (rows.length < 6) return;
  const delta = new Float64Array(6), matrix = new Float64Array(42);
  const center = fields.map((field, i) => (prior[field] - previous[field]) * (i < 3 ? 1 : base.scale));
  for (let pass = 0; pass < 3; pass++) {
    matrix.fill(0);
    let total = 0;
    for (const { x, y, dx, dy, weight } of rows) {
      let u = dx, v = dy;
      for (let i = 0; i < 6; i++) {
        u -= delta[i] * x[i];
        v -= delta[i] * y[i];
      }
      const w = weight / (1 + (u * u + v * v) / (pass ? 2 : 12));
      total += w;
      for (let i = 0; i < 6; i++) {
        const k = i * 7, h = w * x[i], l = w * y[i];
        for (let j = 0; j < 6; j++) matrix[k + j] += h * x[j] + l * y[j];
        matrix[k + 6] += h * dx + l * dy;
      }
    }
    if (total < 3.5) return;
    for (let i = 0; i < 6; i++) {
      const penalty = Math.max(9, total) * (i === 2 ? .19 : .024);
      matrix[8 * i] += penalty;
      matrix[7 * i + 6] += penalty * center[i];
    }
    solve(matrix, delta);
  }
  return add(previous, delta);
}
