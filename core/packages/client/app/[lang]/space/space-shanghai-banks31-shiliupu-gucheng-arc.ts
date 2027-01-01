import type { Plan, Point } from './space-shanghai-block';
import { offsetPoint } from './space-shanghai-plan-path';
import { galleryLevel, westWalk } from './space-shanghai-banks31-shiliupu-gucheng-levels';

// From the sunken plaza to the roof of the long exhibition wing. The
// present ground-level path leaves this curve to go around the pond.
const n = 72;
const coordinate = (t: number, a: number, b: number, c: number, d: number) => {
  const v = 1 - t;
  return v * v * v * a + 3 * v * v * t * b + 3 * v * t * t * c + t * t * t * d;
};
export const arcPlan: Plan = Array.from({ length: n + 1 }, (_, i) => [
  coordinate(i / n, -87.184, -72.34, -38.233, westWalk.a[0]),
  coordinate(i / n, -62.103, -32.23, 1.884, westWalk.a[1]),
]);
export const arcWidth = westWalk.width;
export const arcDepth = .438;
const distances = [0];
for (let i = 1; i <= n; i++) {
  const [u, d] = arcPlan[i], [x, z] = arcPlan[i - 1];
  distances.push(distances[i - 1] + Math.hypot(u - x, d - z));
}

function ease(t: number): number {
  const end = .079;
  if (t > .5) return 1 - ease(1 - t);
  return t < end ? t * t / (2 * end * (1 - end)) : (t - end / 2) / (1 - end);
}
export const arcRise = distances.map(s => .012 + (galleryLevel - .012) * ease(s / distances[n]));
export const fillEnd = 16;
export const arcPiers = Array.from({ length: 6 }, (_, j) => {
  const i = fillEnd + (j + 1) * 8;
  const p: Point = offsetPoint(arcPlan, i, -1.556);
  return { i, p, top: arcRise[i] - arcDepth, r: .317 };
});
