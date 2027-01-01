import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];
type Wing = { key: string; way: number; pitch: number; first: Point; last: Point };
const anchor: Point = [1097, 4532], heading = Math.atan2(14.7, 38.3);
const one: Wing = { key: 'laobaiduMaoxing1', way: 369549375, pitch: 2.831,
  first: [-16.011, -30.273], last: [24.734, -31.558] };
const two: Wing = { key: 'laobaiduMaoxing2', way: 369549376, pitch: 2.761,
  first: [-21.147, 14.115], last: [19.878, 14.115] };
const key = 'laobaiduMaoxingCourt', requires = [one.way, two.way];
const store: Point[] = [[17.137, -42.133], [17.137, -36.374], [24.262, -36.374], [24.262, -42.133]];
const wall: Point[] = [[-45.227, -42.729], [15.682, -42.729]];
const east: Point[] = [[32.124, -42.729], [32.748, -25.157], [35.674, .073], [34.879, 41.653]];
const west: Point[] = [[-45.227, -42.729], [-24.437, 12.754]];
const parking = [
  { u: -7.159, v: -3.295, w: 1.788, d: 4.394, h: 1.537, face: 1 },
  { u: 1.392, v: -3.441, w: 1.837, d: 4.675, h: 1.458, face: 1 },
  { u: 4.256, v: -3.286, w: 1.896, d: 4.698, h: 1.558, face: 1 },
  { u: 12.787, v: -3.393, w: 1.902, d: 4.667, h: 1.712, face: -1 },
  { u: 20.876, v: 10.245, w: 1.852, d: 4.637, h: 1.452, face: -1 },
];
const bikes = [{ x: 11.649, z: -39.627, a: .115 }, { x: 13.079, z: -39.587, a: .127 },
  { x: 14.352, z: -39.714, a: -.137 }];
const trees: Point[] = [[-36.173, -35.974], [-32.301, -27.391], [-29.704, -20.219],
  [-27.219, -10.266], [-22.401, -1.243], [-17.871, -38.831], [-7.983, -39.251],
  [19.915, -4.114], [32.878, -17.259], [32.247, -.897], [30.986, 13.776], [29.319, 30.776]];
export const maoxing = { anchor, heading, one, two, key, requires, parking, store, east, west, wall, trees, bikes };

export function maoxingGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (![one.key, two.key, key].some(k => keys.has(k))) return;
  const c = Math.cos(heading), s = Math.sin(heading);
  function shape(id: string, plan: Point[], height: number) {
    const points = plan.map(([x, z]): Point => [anchor[0] + x * c - z * s, anchor[1] + x * s + z * c]);
    ground.push({ id, kind: 'building', height, points: [...points, points[0]] });
  }
  for (const part of [one, two]) {
    if (!keys.has(part.key) || !ground.some(p => p.id === 'way/' + part.way)) continue;
    const [x, z] = part.first, [a, b] = part.last, d = Math.hypot(a - x, b - z);
    const dx = (x - a) / d, dz = (z - b) / d;
    const point = (u: number, v: number): Point => [(x + a) / 2 + u * dx - v * dz, (z + b) / 2 + u * dz + v * dx];
    for (const j of [-1, 1]) {
      shape(part.key + 'Wing' + j, [point(3.143 * j, 0), point(4.135 * j, 0),
        point(4.135 * j, 3.327), point(3.143 * j, 3.327)], 6.939);
    }
  }
  if (!keys.has(key) || !requires.every(w => ground.some(p => p.id === 'way/' + w))) return;
  shape(key + 'Store', store, 3.883);
  [wall, east, west].forEach((points, i) => {
    for (let j = 1; j < points.length; j++) {
      const [x, z] = points[j - 1], [u, v] = points[j];
      const r = .179 / Math.hypot(u - x, v - z), a = (u - x) * r, b = (v - z) * r;
      shape(key + 'Wall' + i + '_' + j, [[x + b, z - a], [x - b, z + a], [u - b, v + a], [u + b, v - a]], 2.393);
    }
  });
  parking.forEach(({ u, v, w, d, h }, i) => {
    const a = w / 2, b = d / 2;
    shape(key + 'Car' + i, [[u - a, v - b], [u - a, v + b], [u + a, v + b], [u + a, v - b]], h);
  });
}
