import { clamp, fto, readFto, type FtoFrame } from './fto-observation';
import { nearestFtoPose } from './fto-pose-frame';
import { cross, dot, facing, normalize, project } from './projection';
import type { CubePoseEstimate } from './locator-pose-estimator';
import type { FtoTrack } from './fto-trajectory';

function distance(a: CubePoseEstimate, b: CubePoseEstimate) {
  return 3 - dot(a.right, b.right) - dot(a.up, b.up) - dot(a.toward, b.toward);
}

function quantile(values: number[], fraction: number) {
  return values.sort((a, b) => a - b)[Math.floor(fraction * values.length)];
}

/** Light grey and shadowed white overlap. Measure a neutral reference
 * on the interior of well-registered triangles, retaining dark faces. */
function neutralReference(frames: FtoFrame[], rows: FtoTrack[], poses: CubePoseEstimate[], threshold: number) {
  const neutral: number[] = [];
  for (const [i, pose] of poses.entries()) {
    if (rows[i].fit <= threshold) continue;
    const { width, height, data } = frames[i];
    for (const { center, normal } of fto.slots) {
      if (facing(pose, center, normal) < .22) continue;
      const [x, y] = project(pose, center);
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      const k = 4 * ((y | 0) * width + (x | 0));
      const r = data[k], g = data[k + 1], b = data[k + 2], peak = Math.max(r, g, b);
      if (peak - Math.min(r, g, b) < .19 * peak && r < g * 1.15) neutral.push(peak);
    }
  }
  return neutral.length > 30 ? Math.max(118, .73 * quantile(neutral, .95)) : 118;
}

export function balanceFto(frames: FtoFrame[], rows: FtoTrack[]) {
  const white = neutralReference(frames, rows, rows.map(row => row.pose), .28);
  // The default already covers dim, black-faced puzzles. Re-read bright
  // grey plastic only with a clear separation from that threshold.
  if (white < 135) return rows;
  return rows.map((row, i) => ({ ...row, ...readFto(frames[i], row.pose, white) }));
}

/** A moving cap can be a stronger geometric target than the rest of the
 * puzzle. When a consistent physical grip is visible, track that body by
 * robust local regression and reject spurious quarter-turn changes. */
export function stableFto(frames: FtoFrame[], rows: FtoTrack[]): FtoTrack[] | undefined {
  const n = rows.length;
  const high = quantile(rows.map(p => p.fit), .7);
  if (high < .32) return;
  const targets = rows.filter(r => r.fit >= high);
  let best = Infinity, anchor = targets[0].pose;
  for (let i = 0; i < targets.length; i += Math.ceil(targets.length / 8)) {
    const x = targets[i].pose;
    const score = targets.reduce((sum, { pose }) => sum + Math.min(.25, distance(nearestFtoPose(pose, x), x)), 0);
    if (score < best) { best = score; anchor = x; }
  }
  const input = rows.map(r => nearestFtoPose(r.pose, anchor));
  if (quantile(input.map(p => distance(p, anchor)), .65) > .11 ||
      quantile(input.map(p => Math.hypot(p.x-anchor.x, p.y-anchor.y) / anchor.scale), .7) > .6) return;
  const radius = Math.max(2, Math.round((n-1) * .16 / (rows[n-1].time - rows[0].time)));
  function mean(i: number, reference: CubePoseEstimate, angular: number) {
    const r = [0, 0, 0], u = [0, 0, 0];
    let x = 0, y = 0, scale = 0, perspective = 0, sum = 0;
    for (let j = Math.max(0, i-radius); j <= Math.min(n-1, i+radius); j++) {
      const p = input[j];
      const angle = Math.max(0, distance(p, reference));
      const w = (.08 + clamp(rows[j].fit / high) ** 5) *
        Math.exp(-1.75 * ((j-i)/radius) ** 2) / (1 + (angle / angular) ** 2);
      x += p.x * w; y += p.y * w; scale += p.scale * w; perspective += p.perspective * w;
      for (let k = 0; k < 3; k++) { r[k] += p.right[k] * w; u[k] += p.up[k] * w; }
      sum += w;
    }
    const right = normalize([r[0], r[1], r[2]]);
    const toward = normalize(cross(right, [u[0], u[1], u[2]]));
    return { right, up: cross(toward, right), toward, x: x / sum, y: y / sum,
      scale: scale / sum, perspective: perspective / sum, confidence: input[i].confidence };
  }
  const cameras = rows.map((_, i) => {
    const gross = mean(i, anchor, .13);
    return mean(i, gross, .018);
  });
  const white = neutralReference(frames, rows, cameras, .75 * high);
  return rows.map((row, i) => ({ ...row, ...readFto(frames[i], cameras[i], white), pose: cameras[i] }));
}
