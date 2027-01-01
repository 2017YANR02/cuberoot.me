import type { Plan, Point } from './space-shanghai-block';
import { offsetPoint } from './space-shanghai-plan-path';

// XY of the northern and southern ramps in metres along and across
// Waicuifeng Lane. The common landing runs over the east building.
export const lookoutX = 90.8;
const north: Plan = [[81.136, 7.171], [76.744, 7.173], [72.383, 9.496], [72.144, 13.711],
  [74.812, 17.266], [80.587, 20.509], [86.104, 22.934], [89.878, 25.133], [lookoutX, 26.788],
  [lookoutX, 28.341]];
const south: Plan = [[lookoutX, 38.789], [lookoutX, 40.301], [87.854, 42.032], [85.563, 45.174],
  [84.549, 49.388], [84.911, 53.719], [83.728, 57.552], [80.383, 59.278], [74.438, 58.248],
  [69.553, 55.148], [64.981, 48.569], [59.331, 45.339], [52.675, 43.782]];

export const jingmiFloor = .149, platform = 4.427;
export const landingStart = north[north.length - 1][1], landingEnd = south[0][1];
export const deckWidth = 2.757, deckDepth = .391, railAt = 1.281;

function mix(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// A centripetal cubic through the surveyed bends. Interpolate the table
// by travelled metres, so both geometry and movement use the same joints.
function ramp(p: Plan) {
  const knots = p.slice(1).map((b, i) => Math.sqrt(distance(p[i], b)));
  const slope = (i: number, axis: 0 | 1) => (p[i + 1][axis] - p[i][axis]) / knots[i];
  const tangent = (i: number, axis: 0 | 1) => {
    if (!i) return slope(0, axis);
    if (i === p.length - 1) return slope(i - 1, axis);
    return (slope(i - 1, axis) * knots[i] + slope(i, axis) * knots[i - 1]) / (knots[i - 1] + knots[i]);
  };
  const samples = [p[0]], at = [0];
  for (let i = 0; i < knots.length; i++) for (let j = 1; j <= 24; j++) {
    const t = j / 24, r = 1 - t;
    const axis = (k: 0 | 1) => r * r * (1 + 2 * t) * p[i][k] + t * t * (1 + 2 * r) * p[i + 1][k]
      + knots[i] * t * r * (r * tangent(i, k) - t * tangent(i + 1, k));
    const point: Point = [axis(0), axis(1)];
    at.push(at[at.length - 1] + distance(samples[samples.length - 1], point));
    samples.push(point);
  }
  const total = at[at.length - 1], n = Math.ceil(total / 1.184);
  let j = 1;
  return Array.from({ length: n + 1 }, (_, i) => {
    const s = i / n * total;
    while (j < at.length - 1 && at[j] < s) j++;
    return mix(samples[j - 1], samples[j], (s - at[j - 1]) / (at[j] - at[j - 1]));
  });
}

function alignment() {
  const a = ramp(north), b = ramp(south);
  const landing: Plan = Array.from({ length: 8 }, (_, i) => mix(a[a.length - 1], b[0], (i + 1) / 9));
  const p = [...a, ...landing, ...b];
  const shoulder = .083;
  const rise = (t: number): number => t > .5 ? 1 - rise(1 - t)
    : t < shoulder ? t * t / (2 * shoulder * (1 - shoulder)) : (t - shoulder / 2) / (1 - shoulder);
  const height = p.map((_, i) => {
    const t = Math.min(1, i / (a.length - 1), (p.length - 1 - i) / (b.length - 1));
    return jingmiFloor + .036 + (platform - (jingmiFloor + .036)) * rise(t);
  });
  return { p, height, first: a.length - 1, last: p.length - b.length };
}

export const deckLine = alignment();

function supports() {
  const { p, height } = deckLine, n = p.length - 1;
  const feet: { i: number; at: Point; side: number; top: number; radius: number }[] = [];
  for (let i = 1; i < n; i++) {
    const [u, d] = p[i];
    const need = d < 27 ? i % 6 === 3 && !(u > 80.4 && u < 87.7)
      : d > 42 && ((n - i) % 6 === 4 || n - i === 12);
    if (!need || height[i] < 1.042) continue;
    // Low ramps use paired side supports. Their feet and the travel
    // corridor are indexed at the same elevation below the high spans.
    if (height[i] < 2.246) {
      const top = height[i] + .033;
      for (const side of [-1, 1]) feet.push({ i, at: offsetPoint(p, i, side * 1.298), side, top, radius: .096 });
    } else feet.push({ i, at: p[i], side: 0, top: height[i] - deckDepth + .064, radius: .345 });
  }
  return feet;
}

export const deckSupports = supports();
