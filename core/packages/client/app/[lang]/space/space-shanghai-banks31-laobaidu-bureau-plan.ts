import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];
type Parcel = [left: number, back: number, right: number, front: number];
const anchor: Point = [869.4, 4331.1];
const heading = Math.atan2(20.6, 36.6);
const key = 'tangqiaoLujiazuiBureau';
const main = [-13.932, -6.537, 20.995, 6.537] as const;
const west = -25.902;
const drum = { u: -24.628, v: 5.953, r: 1.274 };
const low = [west, -2.428, -13.921, 5.859] as const;
const garden: Parcel = [-25.924, 6.507, -14.217, 8.554];
const hedge: Parcel = [-14.22, 6.516, 20.977, 7.727];
const gate: Parcel = [-36.922, -1.813, -35.871, -.834];
const westBed: Parcel = [-27.283, 2.547, -25.831, 6.443];
const planes: Point[] = [[-11.739, 9.992], [-1.241, 10.295], [8.648, 10.598], [18.648, 10.897]];
const gateEnds: [number, number][] = [[gate[2], -34.229], [-27.514, -26.276]];
const bicycles = [-10.011, -8.037, -6.108, -3.831, .762, 2.696, 4.673, 6.836,
  10.338, 12.294, 14.428, 16.546].map((x, i) => ({
  x, z: 10.351 + x * .031 + Math.sin(i * 7.7) * .064, a: .129 * Math.cos(.97 * i) + (i % 5 === 2 ? Math.PI : 0),
}));
const east = { key: 'tangqiaoBureauEast', way: 369549449, u: 33.55, v: -2.991,
  w: 13.038, d: 19.126, a: Math.atan2(.123, 13.036) };

export const bureau = {
  anchor, heading, key, way: 369549436, main, west, low, drum, garden, hedge, gate, planes, east,
  bicycles, gateEnds, westBed,
};

// The OSM rectangle omits the western end of the rounded three-level
// wing. Keep the open entry between this extension and the gate post.
// East building: all walls and its entry remain on their original lot.
export function bureauGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (!keys.has(key)) return;
  const c = Math.cos(heading), s = Math.sin(heading);
  function add(part: string, plan: Point[], height: number) {
    const points = plan.map(([x, z]): Point => [anchor[0] + x * c - z * s, anchor[1] + z * c + x * s]);
    ground.push({ id: key + part, kind: 'building', points: [...points, points[0]], height });
  }
  function rect(part: string, [a, b, x, z]: Parcel, h: number) {
    add(part, [[a, b], [x, b], [x, z], [a, z]], h);
  }
  add('Wing', [[west, low[1]], [-24.183, low[1]], [-24.183, -4.429],
    [-20.911, -5.097], [-20.911, 6.603], [west, 6.603]], 12.64);
  rect('Garden', garden, .716);
  rect('Hedge', hedge, 2.16);
  rect('Gate', gate, 1.915);
  rect('Badge', [-26.29, -1.59, west, -.871], 3.41);
  rect('Box', westBed, .734);
  gateEnds.forEach(([a, x], i) => rect('Rail' + i, [a, -1.594, x, -1.037], 1.449));
  bicycles.forEach(({ x, z }, i) => rect('Bike' + i, [x - .837, z - .293, x + .837, z + .293], 1.169));
  planes.forEach(([x, z], i) => rect('Plane' + i, [x - .218, z - .218, x + .218, z + .218], 4.66));
}
