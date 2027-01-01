import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Axis = [x: number, z: number, angle: number];
type Span = [lo: number, hi: number, north: number, south: number, top: number];
const axisPoint = ([x, z, angle]: Axis, [u, d]: Point): Point =>
  [x + Math.cos(angle) * u - Math.sin(angle) * d, z + Math.sin(angle) * u + Math.cos(angle) * d];

export const teaKey = 'shiliupuBambooTea', teaWay = 694630312;
export const teaAxis: Axis = [-960.5, 2595.65, Math.atan2(-2.9, 8.7)];
export const teaPoint = (p: Point) => axisPoint(teaAxis, p);
export const kioskKey = 'shiliupuBambooKiosk', kioskWay = 694630314;
export const kioskAxis: Axis = [-990.15, 2615.1, Math.atan2(-1, -11.6)];
export const kioskPoint = (p: Point) => axisPoint(kioskAxis, p);

// The mapped path 162660305 follows the full front edge of the old
// kiosk footprint. Keep its full two metres clear for pedestrians.
export const kioskSpan: Span = [-5.77, 5.77, -1.681, .374, 3.014];
export const teaColumns: Plan = [
  [-1.448, -2.576], [1.448, -2.576], [3.471, -1.969], [4.138, -.846],
  [4.138, .846], [3.471, 1.969], [1.448, 2.576], [-1.448, 2.576],
  [-3.471, 1.969], [-4.138, .846], [-4.138, -.846], [-3.471, -1.969],
];
export const teaTables = [-2.695, 2.695];
// The top rails of the chair sets must also clear the terrain index's
// 0.4 m world-space cut-off for low, traversable street furniture.
export const chairBack = 1.091;
export const planterRadius = .598;

function foot(id: string, point: (p: Point) => Point, [l, r, n, s, h]: Span): ShanghaiPolygon {
  const corners: Plan = [[l, n], [r, n], [r, s], [l, s], [l, n]];
  return { id, kind: 'building', points: corners.map(point), height: h - .65, minHeight: -1.074 };
}

const r = planterRadius;
export const teaFeet = [
  ...teaColumns.map(([u, d], i) => foot('tea-post-' + i, teaPoint, [u - .105, u + .105, d - .105, d + .105, 2.883])),
  ...teaTables.map((u, i) => foot('tea-set-' + i, teaPoint, [u - .978, u + .978, -.978, .978, chairBack])),
  foot('tea-tree', teaPoint, [-r, r, -r, r, 8.632]),
];
export const kioskFoot = foot('bamboo-kiosk', kioskPoint, kioskSpan);

// Each parcel is activated independently. Older exports keep the two
// previous footprints even if only the landscaping is in the load set.
export function bindGuchengWestGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  for (const [key, way, feet] of [[teaKey, teaWay, teaFeet], [kioskKey, kioskWay, [kioskFoot]]] as const) {
    if (!keys.has(key)) continue;
    const i = ground.findIndex(p => p.kind === 'building' && p.id === 'way/' + way);
    if (i >= 0) ground.splice(i, 1, ...feet);
  }
}
