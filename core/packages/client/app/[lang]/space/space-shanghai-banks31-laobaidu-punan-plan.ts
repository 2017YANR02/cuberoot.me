import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];
const key = 'laobaiduPunanFuel', way = 1429938671;
const anchor: Point = [1381.2, 3968.3], heading = Math.atan2(1.1, 17.8);
const roof: Point[] = [
  [44.21, -48.219], [22.369, -35.247], [22.334, -21.218], [43.944, -7.124],
  [46.789, -8.101], [48.045, -10.483], [48.194, -45.359], [46.854, -47.581],
];
const pumps: Point[] = [[31.247, -33.674], [31.247, -22.786], [42.173, -36.117], [42.173, -19.867]];
const islands = pumps.map(([x, z]) => {
  const curb: Point[] = [[-.83, -2.736], [-.46, -3.102], [.46, -3.102], [.83, -2.736],
    [.83, 2.736], [.46, 3.102], [-.46, 3.102], [-.83, 2.736]];
  return curb.map(([u, v]): Point => [x + u, z + v]);
});
// The green-roofed L south of the pumps stops short of the hotel.
const store: Point[] = [[14.242, -18.448], [14.242, -1.986], [30.688, -1.986],
  [30.688, -2.531], [23.867, -6.438], [21.077, -10.583], [21.077, -18.448]];
const garage: Point[] = [[8.381, -56.73], [9.704, -51.487], [31.83, -57.068], [30.506, -62.31]];
const wall: Point[] = [[9.344, -47.69], [13.704, -19.102], [14.114, -19.165], [9.755, -47.753]];
const cars = [
  { u: 18.383, v: -45.585, w: 1.841, d: 4.51, h: 1.452, face: 1 },
  { u: 39.482, v: -35.906, w: 1.916, d: 4.765, h: 1.616, face: 1 },
];
const trees: Point[] = [[51.83, -49.377], [51.987, -43.17], [51.638, -37.095], [51.919, -30.689],
  [51.63, -24.347], [51.285, -17.689], [51.62, -11.61]];
export const punan = { key, way, anchor, heading, roof, pumps, islands, store, garage, wall, cars, trees };

export function punanGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (!keys.has(key)) return;
  const i = ground.findIndex(p => p.id === 'way/' + way && p.kind === 'building');
  if (i < 0) return;
  const c = Math.cos(heading), s = Math.sin(heading);
  function shape(part: string, plan: Point[], height: number): ShanghaiPolygon {
    const points = plan.map(([x, z]): Point => [anchor[0] + x * c - z * s, anchor[1] + x * s + z * c]);
    return { id: key + part, height, kind: 'building', points: [...points, points[0]] };
  }
  // OSM maps the canopy at roof height. Keep the service road at grade
  // through both apertures, with the equipment aligned to the visible curbs.
  ground.splice(i, 1, ...islands.map((plan, j) => shape('Pump' + j, plan, 6.304)),
    shape('Store', store, 4.827), shape('Garage', garage, 4.223), shape('Wall', wall, 2.162));
  for (const [j, { u, v, w, d, h }] of cars.entries()) {
    const a = w / 2, b = d / 2;
    ground.push(shape('Car' + j, [[u - a, v - b], [u - a, v + b], [u + a, v + b], [u + a, v - b]], h));
  }
}
