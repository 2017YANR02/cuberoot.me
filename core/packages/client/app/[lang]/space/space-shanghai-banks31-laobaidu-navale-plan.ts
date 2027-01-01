import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];
const key = 'laobaiduNavale', way = 1429938715;
const anchor: Point = [1192.5, 3999.6], heading = Math.atan2(3.7, 41.2);
const c = Math.cos(heading), s = Math.sin(heading);

// Horizontal coordinates are measured east and north of the southwest
// corner, parallel to the long facade on Zhangjiabang Road.
export const navale = { key, way, anchor, heading,
  southKey: 'laobaiduNavaleSouth', northKey: 'laobaiduNavaleNorth' };
export const rowPoint = (x: number, t: number): Point => [anchor[0] + c * x + s * t, anchor[1] + s * x - c * t];

export const westX = (t: number) => .517 - .29783 * t;
const folds = [3.864, 9.317, 14.784, 19.399, 23.381, 27.369, 31.358, 35.337, 39.379, 43.351];
export function westWall(end: number): Point[] {
  const corners: Point[] = [];
  let last = 0;
  for (const t of folds) {
    if (t > end) break;
    if (last) {
      const dt = t - last;
      corners.push([westX(last) + .394 * dt, last + .398 * dt]);
    }
    corners.push([westX(t), t]);
    last = t;
  }
  return corners;
}

export const entranceWall: Point[] = [
  [1.146, .396], [40.346, .396], [40.91, .954], [40.584, 4.331], [39.212, 7.932],
  [36.716, 10.943], [32.31, 12.476], [25.16, 12.342], [21.731, 12.771], [13.17, 12.837],
  [11.484, 13.971], [10.237, 17.285], [8.511, 19.477], [8.189, 22.212], [7.543, 23.749],
  [7.562, 26.376], [6.653, 28.615], [5.037, 31.937], [3.529, 34.321],
  [6.548, 37.569], [9.17, 39.926], [10.927, 42.189], [13.182, 45.364], [13.441, 49.207],
  [14.446, 53.521], [13.785, 55.629], [12.725, 56.803], [10.284, 56.293],
  [-10.573, 46.486], [-11.516, 45.349], ...westWall(44).reverse(), [.126, 1.481],
];
export const pillars: Point[] = [[11.584, 38.849], [13.61, 40.211], [15.592, 41.716], [17.169, 44.274]];
export const pillarTurn = (i: number) => -(i >= 2 ? .877 : .532);

export function navaleGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (!keys.has(key)) return;
  const id = 'way/' + way, i = ground.findIndex(p => p.id === id);
  if (i < 0) return;
  const points = entranceWall.map(p => rowPoint(...p));
  const high = keys.has(navale.southKey) && keys.has(navale.northKey);
  ground[i] = { ...ground[i], height: high ? 52.375 : 25.111, points: [...points, points[0]] };
  pillars.forEach(([x, t], j) => {
    const a = pillarTurn(j), u = Math.cos(a) * .248, v = Math.sin(a) * .248;
    const corner = (i: number, n: number) => rowPoint(x + i * u - n * v, t - i * v - n * u);
    ground.push({ kind: 'building', id: key + 'Pillar' + j, height: 3.636,
      points: [corner(-1, 1), corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)] });
  });
}
