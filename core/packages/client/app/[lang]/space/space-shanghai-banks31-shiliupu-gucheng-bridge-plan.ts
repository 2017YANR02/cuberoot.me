import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { gardenSpan, paveGardenSpan } from './space-shanghai-huabin-botany-bridges-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const eastGateKey = 'shiliupuGuchengEast';
export const northGateWay = 838894632;

// Both dry footways meet the former bridge at -.64 m, 14 cm below
// the mapped water surface. Keep its centre line and the two ramp lips.
export const northGate = gardenSpan(-.24, 1.992, [[-908.9, 2504.2], [-896.4, 2492.3]],
  [-914.6, 2508.7], [-886.8, 2485.5], { entry: -.612, exit: -.607, pathHalf: 1.539 });
const [westEdge, westLip] = northGate.section;
for (const edge of ['left', 'right', 'centre'] as const) {
  const [x, z] = westLip[edge], [u, v] = westEdge[edge];
  westLip[edge] = [x + (u - x) * .386, z + (v - z) * .386];
}

// The west abutment sits across the 228110533 footpath. Lift both
// branches at the junction without changing any other OSM road grades.
export const sideApproach = gardenSpan(-.254, 1.219,
  [[-910.674, 2504.126], [-909.6, 2505], [-907.332, 2505.306]],
  [-920.9, 2495.8], [-891.8, 2507.4], { entry: -.619, exit: -.621, pathHalf: 1.109 });

export function guchengLevels(roads: ShanghaiRoad[], heights: number[][], keys: ReadonlySet<string>) {
  if (!keys.has(eastGateKey)) return heights;
  const i = roads.findIndex(road => road.id === northGateWay && road.bridge);
  if (i < 0) return heights;
  const out = heights.slice();
  out[i] = roads[i].points.map(() => northGate.grade);
  return out;
}

export function paveGuchengGate(terrain: ShanghaiTerrain, keys: ReadonlySet<string>) {
  if (!keys.has(eastGateKey)) return;
  paveGardenSpan(terrain, sideApproach);
  paveGardenSpan(terrain, northGate);
}

// Stop the posts at the water. The paths on either bank continue
// perpendicular to the span, particularly the junction on the west.
const [a, b] = northGate.points;
export const gateLength = Math.hypot(b[0] - a[0], b[1] - a[1]);
export const gateAngle = Math.atan2(b[1] - a[1], b[0] - a[0]);
const c = Math.cos(gateAngle), s = Math.sin(gateAngle);
export function gatePoint(u: number, d: number): Point {
  return [b[0] + u * c - d * s, b[1] + u * s + d * c];
}
export const gateRails = { start: -gateLength + 2.089, end: -.371, side: 1.828 };
export const inscriptionAt: Point = [4.61, -4.285];

function block(id: string, ring: Plan): ShanghaiPolygon {
  return { id: eastGateKey + '/' + id, kind: 'building', height: 1.4,
    points: [...ring, ring[0]].map(p => gatePoint(...p)) };
}

export function bindGuchengGate(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (!keys.has(eastGateKey)) return;
  const { start: x, end: y, side } = gateRails;
  for (const d of [-side, side]) ground.push(block('rail-' + d,
    [[x, d - .088], [y, d - .088], [y, d + .088], [x, d + .088]]));
  const [u, d] = inscriptionAt;
  ground.push(block('inscription', [[u - .799, d - 1.349], [u - .371, d - 1.788], [u + .778, d - 1.537],
    [u + .936, d + 1.193], [u + .299, d + 1.736], [u - .617, d + 1.402]]));
}
