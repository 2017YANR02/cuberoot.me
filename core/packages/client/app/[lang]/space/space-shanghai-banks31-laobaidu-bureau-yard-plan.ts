import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];
const anchor: Point = [847.5, 4304.4];
const heading = Math.atan2(20.6, 36.6) + Math.atan2(-.698, 22.443);
const halls = { key: 'tangqiaoBureauTerrace', way: 1005505118 };
const annex = { key: 'tangqiaoBureauAnnex', way: 1005505119 };
const west = -.8;
const planter = [31.034, -15.817, 49.239, -7.273] as const;
const spacing = 2.542;
const mid = (planter[0] + planter[2]) / 2;
// In the shaded row behind the two street wings. Vary the direction
// of the parked cars and leave both ends of the central aisle open.
const cars = [
  { u: mid - spacing * 2.5 + .078, v: -4.217, w: 1.849, d: 4.656, h: 1.529, face: 1 },
  { u: mid - spacing * .5 - .068, v: -4.118, w: 1.911, d: 4.781, h: 1.679, face: 1 },
  { u: mid + spacing * .5 + .031, v: -4.282, w: 1.818, d: 4.579, h: 1.443, face: -1 },
  { u: mid + spacing * 2.5 - .061, v: -4.151, w: 1.882, d: 4.667, h: 1.456, face: 1 },
  { u: 61.286, v: -7.726, w: 1.851, d: 4.379, h: 1.576, face: -1 },
];
const orchard: Point[] = [[39.154, -29.296], [37.153, -21.962], [72.613, -26.221],
  [79.236, -28.976], [76.226, -22.618], [73.956, -15.057], [81.358, -12.531],
  [77.441, -8.116], [68.366, -7.943]];
const trees: Point[] = [[-5.64, -2.363], [-5.771, -11.197], [-5.124, -25.832],
  [-4.769, -31.294], [-2.36, -38.465], [26.268, -27.181], [24.483, -34.621],
  [27.837, -43.993], [34.113, -37.258], [40.176, -42.602], [31.294, -26.622],
];

export const bureauYard = { anchor, heading, halls, annex, planter, trees, west, spacing, cars, orchard };

export function bureauYardGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (!keys.has(halls.key) && !keys.has(annex.key)) return;
  const c = Math.cos(heading), s = Math.sin(heading);
  function rect(part: string, l: number, b: number, r: number, t: number, height: number, key = halls.key) {
    const at = (x: number, z: number): Point =>
      [anchor[0] + x * c - z * s, anchor[1] + z * c + x * s];
    ground.push({ id: key + part, kind: 'building', height,
      points: [at(l, b), at(r, b), at(r, t), at(l, t), at(l, b)] });
  }
  if (keys.has(annex.key)) orchard.forEach(([x, z], i) =>
    rect('Grove' + i, x - .209, z - .209, x + .209, z + .209, 4.456, annex.key));
  if (!keys.has(halls.key)) return;
  cars.forEach(({ u, v, w, d, h }, i) =>
    rect('Car' + i, u - w / 2, v - d / 2, u + w / 2, v + d / 2, h));
  trees.forEach(([x, z], i) => rect('Grove' + i, x - .179, z - .179, x + .179, z + .179, 4.12));
  rect('Planting', ...planter, .733);
  rect('WestHedge', west, -34.693, .141, .056, 1.255);
}
