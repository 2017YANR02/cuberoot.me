import type { Vec3 } from './space-state';
import track from './space-x5-walkthrough.json' with { type: 'json' };

// Each key holds seconds, local XYZ, continuous yaw from -Z towards +X,
// downward pitch in degrees, and distance to the subject in metres.
const { keys, origin, fovY } = track;
const last = keys.length - 1;
export const X5_WALKTHROUGH_DURATION = keys[last][0];

// Same clamped cubic as design/space/scripts/x5_walkthrough.py. Solve once
// for continuous acceleration through unevenly timed keys, at rest at each end.
function tangents(column: number) {
  const upper = new Float64Array(keys.length);
  const slope = new Float64Array(keys.length);
  for (let i = 1; i < last; i++) {
    const before = keys[i - 1], here = keys[i], after = keys[i + 1];
    const a = here[0] - before[0], b = after[0] - here[0];
    const left = (here[column] - before[column]) / a;
    const right = (after[column] - here[column]) / b;
    const pivot = 2 * (a + b) - b * upper[i - 1];
    upper[i] = a / pivot;
    slope[i] = (3 * (b * left + a * right) - b * slope[i - 1]) / pivot;
  }
  for (let i = last - 1; i > 0; i--) slope[i] -= upper[i] * slope[i + 1];
  return slope;
}

const slopes = [1, 2, 3, 4, 5, 6].map(tangents);

/** Returns a world-space view and vertical field of view, ready for a Y-up camera. */
export function sampleX5Walkthrough(seconds: number): { position: Vec3; target: Vec3; fov: number } {
  if (!Number.isFinite(seconds)) throw new RangeError('Walk time must be finite');
  const t = Math.min(X5_WALKTHROUGH_DURATION, Math.max(0, seconds));
  let lo = 0, hi = last;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (keys[mid][0] <= t) lo = mid;
    else hi = mid;
  }
  const a = keys[lo], b = keys[hi];
  const span = b[0] - a[0], u = (t - a[0]) / span;
  const blend = u * u * (3 - 2 * u);
  const m0 = span * u * (1 - u) ** 2, m1 = span * u * u * (u - 1);
  const [x, y, z, yaw, down, distance] = slopes.map((slope, i) =>
    a[i + 1] + (b[i + 1] - a[i + 1]) * blend + m0 * slope[lo] + m1 * slope[hi]);
  const position: Vec3 = [x + origin[0], y + origin[1], z + origin[2]];
  const heading = yaw * Math.PI / 180, pitch = down * Math.PI / 180;
  const reach = distance * Math.cos(pitch);
  const target: Vec3 = [
    position[0] + reach * Math.sin(heading),
    position[1] - distance * Math.sin(pitch),
    position[2] - reach * Math.cos(heading),
  ];
  return { position, target, fov: fovY };
}
