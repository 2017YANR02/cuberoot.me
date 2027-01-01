import { clears } from './space-shanghai-banks31-planting';
import type { Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import type { Plan, Point } from './space-shanghai-block';

// Beds beside narrow residential paths use the same centreline margins
// as the walking surface. Do not scatter shrubs over a landing or drive.
export function borders(k: Landscape, beds: Plan[], reserve: Plan[], scatter = 1) {
  for (const outline of beds) {
    const p = outline.map(k.project);
    k.fill(k.lawn, p, -.055);
    const xs = p.map(q => q[0]), zs = p.map(q => q[1]);
    const xmax = Math.max(...xs), zmax = Math.max(...zs);
    for (let x = Math.min(...xs) + .717; x < xmax; x += 1.463 * scatter) {
      for (let z = Math.min(...zs) + .563; z < zmax; z += 1.453 * scatter) {
        const q: Point = [x + Math.sin(2.81 * z) * .296, z + Math.cos(x * 1.806) * .312];
        const r = .894 + .324 * Math.cos(x * z * .426);
        if (!k.clear(q, r * 1.195) || clears(q, p, 0) || reserve.some(a => !clears(q, a, r * 1.216))) continue;
        const high = .513 + .126 * Math.sin(x * z * .351);
        k.crown(k.hedge, q[0], high * .45, q[1], r, high);
      }
    }
  }
}
