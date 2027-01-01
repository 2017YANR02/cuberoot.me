import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];
const anchor: Point = [1341, 3494];
const heading = Math.atan2(-11.2, 37.9);
const key = 'laobaiduPumingSchool';

// The service alley along the west is oblique to the teaching block.
// Leave its approach and both ends of the courtyard accessible.
const south = 20.627;
const east = 53.138;
const north = -18.336;
const yard: [number, number, number, number][] = [
  [-52.163, north, -45.917, south], [-52.163, north, east, north],
  [east, north, east, -4.737], [east, .184, east, 38.223],
  [east, 38.223, 18.942, 38.223], [18.942, 38.223, 18.942, south],
  [3.571, south, -45.917, south],
];
const gate = { left: 12.361, right: 18.267, depth: .614, post: .657 };
const plaque = { left: 3.544, right: gate.left, height: 2.317 };
const trees: Point[] = [
  [-41.514, 17.825], [-34.107, 17.981], [-25.566, 17.876], [-19.672, 18.228],
  [-7.892, 17.842], [-.612, 17.757], [49.404, 6.78], [48.883, 14.31],
  [49.873, 21.306], [48.446, 27.285], [49.138, 34.267], [42.621, 36.145],
];
const pots: Point[] = [[-22.617, 10.726], [-19.15, 10.726], [-5.221, 10.726], [-1.73, 10.726]];
export const school = { key, anchor, heading, way: 1429734854, yard, south, gate, plaque, trees, pots };

export function pumingSchoolGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (!keys.has(key)) return;
  const c = Math.cos(heading), s = Math.sin(heading);
  const point = (u: number, v: number): Point =>
    [anchor[0] + u * c - v * s, anchor[1] + v * c + u * s];
  function rail(name: string, a: number, b: number, x: number, z: number, depth: number, height: number) {
    const k = depth / (2 * Math.hypot(x - a, z - b));
    const u = (b - z) * k, v = (x - a) * k;
    const start = point(a + u, b + v);
    ground.push({ id: key + name, kind: 'building', height, points: [
      start, point(a - u, b - v), point(x - u, z - v), point(x + u, z + v), start,
    ] });
  }
  yard.forEach(([a, b, x, z], i) => rail('Fence' + i, a, b, x, z, .232, 1.841));
  rail('Board', plaque.left, south, gate.left + gate.post / 2, south, gate.depth, plaque.height);
  rail('Post', gate.right - gate.post / 2, south, 19.047, south, gate.depth, 3.86);
  trees.forEach(([x, z], i) => rail('Tree' + i, x - .166, z, x + .166, z, .332, 3.27));
  pots.forEach(([x, z], i) => rail('Planter' + i, x - 1.409, z, x + 1.409, z, .611, .811));
}
