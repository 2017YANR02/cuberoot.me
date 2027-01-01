import type { Plan, Point } from './space-shanghai-block';

// Reserve the crown, not just the trunk. Concave wings and the inner
// corners of a lane are common along the south Bund.
export function clears([x, z]: Point, plan: Plan, min: number) {
  let inside = false;
  let [a, b] = plan[plan.length - 1];
  for (const [u, v] of plan) {
    if ((b > z) !== (v > z) && x < a + (u - a) * (z - b) / (v - b)) inside = !inside;
    const dx = u - a, dz = v - b;
    const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)));
    if (Math.hypot(x - a - t * dx, z - b - t * dz) < min) return false;
    a = u;
    b = v;
  }
  return !inside;
}
