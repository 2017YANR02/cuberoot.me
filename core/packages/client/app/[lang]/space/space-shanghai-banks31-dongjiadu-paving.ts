import { margin, type WharfLane } from './space-shanghai-banks31-dongjiadu-fuxing-lanes';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import type { Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { length, type Plan, type Point } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Match the light inner slabs and the two granite kerbs exactly to
// the walkable footprint, including bends where the path narrows.
export function walk(k: Landscape, lane: WharfLane) {
  const rim = (side: number, inset = 0) => margin(lane, side, inset).map(k.project);
  const band = (paint: Members, y: number, a: Plan, b: Plan) => {
    const at = ([x, z]: Point): Vec3 => [x, y, z];
    let v = 0;
    for (let j = 1; j < a.length; j++) {
      const next = v + length(a[j - 1], a[j]);
      paint.quad(at(a[j - 1]), at(b[j - 1]), at(b[j]), at(a[j]), 0, v, length(a[j], b[j]), next);
      v = next;
    }
  };
  const inset = lane.taper ? .108 : .296;
  band(k.paving, lane.y, rim(-1, inset), rim(1, inset));
  for (const s of both) {
    const inner = rim(s, inset), outer = rim(s);
    band(k.granite, lane.y, s === 1 ? inner : outer, s === 1 ? outer : inner);
  }
}
