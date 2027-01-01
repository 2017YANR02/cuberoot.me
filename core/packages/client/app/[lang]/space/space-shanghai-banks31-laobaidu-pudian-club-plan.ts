import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];
type Rect = [left: number, rear: number, right: number, front: number];
const key = 'laobaiduPudianClub', requires = [1429938707, 1429938708];
const anchor: Point = [1133.237, 3945.452], heading = -.233;
const west: Point[] = [[.274, .113], [.137, 7.51], [10.126, 7.51],
  [10.126, 2.442], [4.953, 2.442], [4.953, .113]];
const main: Rect = [10.126, 2.789, 29.088, 8.553];
const hall: Rect = [26.843, 12.131, 31.286, 19.49];
const station: Rect = [.514, 10.198, 3.819, 17.26];
const tent: Rect = [22.871, 16.952, 25.791, 19.627];
const cars = [7.081, 10.016, 12.964, 15.912, 21.033].map((u, i) => ({
  u, v: 14.736 + .227 * Math.sin(i * 2.327), d: i === 1 ? 4.807 : 4.443, w: 1.858,
  h: i === 2 ? 1.642 : i === 4 ? 1.553 : 1.437, face: i === 2 ? -1 : 1,
}));
const bikes = [[5.03, 9.28, .44], [7.44, 9.792, .268], [11.652, 23.239, -.133],
  [13.787, 23.637, .184], [26.658, 23.229, .821]].map(([x, z, a]) => ({ x, z, a }));
const trees: Point[] = [[4.021, -2.567], [11.211, -.343], [18.423, -.751],
  [25.917, -.832], [29.815, 10.281], [29.214, 21.942]];
const posts: Point[] = [[-.172, 17.91], [-1.786, 22.527], [22.253, 11.68]];
export const activity = { key, requires, anchor, heading, west, main, hall, station, tent, cars, bikes, trees, posts };

export function pudianClubGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (!keys.has(key) || !requires.every(w => ground.some(p => p.id === 'way/' + w))) return;
  const c = Math.cos(heading), s = Math.sin(heading);
  function shape(suffix: string, plan: Point[], height: number) {
    const points = plan.map(([x, z]): Point => [anchor[0] + x * c - z * s, anchor[1] + x * s + z * c]);
    ground.push({ kind: 'building', id: key + suffix, points: [...points, points[0]], height });
  }
  function rect(id: string, [l, a, r, b]: Rect, h: number) {
    shape(id, [[l, a], [l, b], [r, b], [r, a]], h);
  }
  function dot(id: string, [x, z]: Point, w: number, h: number) {
    rect(id, [x - w, z - w, x + w, z + w], h);
  }
  shape('West', west, 9.816);
  rect('Main', main, 7.875);
  rect('Room', hall, 4.261);
  rect('Utility', station, 3.006);
  const [l, a, r, b] = tent;
  [[l, a], [r, a], [l, b], [r, b]].forEach(([x, z], i) => dot('Tent' + i, [x, z], .052, 2.029));
  trees.forEach((p, i) => dot('Tree' + i, p, .161, 3.4));
  posts.forEach((p, i) => dot('Post' + i, p, .121, i < 2 ? 7.461 : 3.669));
  cars.forEach(({ u, v, w, d, h }, i) => rect('Bay' + i, [u - w / 2, v - d / 2, u + w / 2, v + d / 2], h));
  bikes.forEach(({ x, z, a }, i) => {
    const ca = Math.cos(a), sa = Math.sin(a);
    const p = (u: number, d: number): Point => [x + ca * u - sa * d, z + sa * u + ca * d];
    shape('Cycle' + i, [p(-.852, -.272), p(-.852, .272), p(.852, .272), p(.852, -.272)], 1.119);
  });
}
