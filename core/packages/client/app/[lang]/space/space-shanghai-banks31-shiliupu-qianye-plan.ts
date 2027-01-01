import type { Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

// The southern frontage is the short side of way 389702055. Coordinates
// run east along it and south onto the arrival path. The courts are north.
export const qianyeKey = 'shiliupuQianye';
export const qianyeWay = 389702055;
export const qianyeAxis: [number, number, number] = [-1019.85, 2562.8, Math.atan2(-1, 19.1)];
const [x, z, angle] = qianyeAxis;
const c = Math.cos(angle), s = Math.sin(angle);
export const qianyePoint = ([u, d]: Point): Point => [x + u * c - d * s, z + u * s + d * c];

export type Room = [west: number, east: number, north: number, south: number, height: number];
export const qianyeWidth = 9.496, inner = 5.788, archRadius = 1.204;
export const frontHall = -5.441, teaHall = -10.989, backYard = -17.229, rearHall = -22.287;
export const jambs: Room[] = [
  [-qianyeWidth, -archRadius, -.613, 0, 5.174], [archRadius, qianyeWidth, -.613, 0, 5.174],
];
export const wings: Room[] = [
  [-qianyeWidth, -inner, rearHall, -.613, 4.184], [inner, qianyeWidth, rearHall, -.613, 4.184],
  [-qianyeWidth, -8.989, -30.724, rearHall, 4.519], [8.989, qianyeWidth, -30.724, rearHall, 4.519],
  [-qianyeWidth, qianyeWidth, -31.139, -30.724, 4.519],
];
export const foreword: Room = [-1.813, 1.813, -3.599, -3.188, 2.842];
// The south screen is freestanding. Visitors can pass on either side
// before the two open sets of doors of the former tea hall.
export const screens: Room[] = [];
for (const d of [teaHall, backYard, rearHall]) {
  const end = d === rearHall ? 8.989 : inner;
  screens.push([-end, -1.461, d - .167, d + .167, 3.936], [1.461, end, d - .167, d + .167, 3.936]);
}
export const columns: Room[] = [-1, 1].flatMap((s): Room[] => {
  const u = s * 2.974;
  return [[u - .214, u + .214, -25.607, -25.179, 4.943]];
});

function solid([lo, hi, a, b, top]: Room, index: number): ShanghaiPolygon {
  const ring: Point[] = [[lo, a], [hi, a], [hi, b], [lo, b], [lo, a]];
  return { id: 'qianye-' + index, kind: 'building', minHeight: -1.074, height: top - .65,
    points: ring.map(qianyePoint) };
}
export const qianyeFeet = [...jambs, ...wings, foreword, ...screens, ...columns].map(solid);

// Keep the original solid shell for earlier city exports. Rebinding an
// already open museum does nothing, even if the city refreshes twice.
export function bindQianyeGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (!keys.has(qianyeKey)) return;
  const i = ground.findIndex(p => p.id === 'way/' + qianyeWay && p.kind === 'building');
  if (i >= 0) ground.splice(i, 1, ...qianyeFeet);
}
