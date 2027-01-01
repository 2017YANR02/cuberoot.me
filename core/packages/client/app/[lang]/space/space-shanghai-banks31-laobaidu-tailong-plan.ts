import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];
type Rectangle = [number, number, number, number];
// Metres in the bank's surveyed frame. X runs away from the Huangpu,
// Z follows the west elevation of the podium towards the art museum.
const anchor: Point = [882.9, 3607];
const heading = Math.atan2(37.1, 95.8);
const key = 'laobaiduTailongGarden', way = 1429697423, host = 'relation/19600212';
const steps: Point[] = [
  [-44.991, 66.86], [-45.156, 73.358], [-6.857, 118.257], [3.26, 118.628],
  [3.704, 105.374], [-4.223, 105.119], [-4.109, 101.536], [-15.935, 101.183],
  [-15.594, 90.434], [-24.727, 90.111], [-24.53, 82.313], [-31.473, 82.107], [-31.105, 67.273],
];
const beds: Rectangle[] = [
  [-30.948, 70.28, -28.4, 80.323], [-24.409, 83.426, -22.116, 89.448],
  [-15.342, 91.172, -13.073, 99.813], [4.307, 109.005, 6.684, 116.313],
  [-37.817, 64.474, -33.131, 66.312], [-29.544, 61.375, -19.441, 63.208],
];
const tables: Point[] = [[-21.338, 68.535], [-21.76, 74.336], [-15.859, 84.543], [-9.112, 92.855]];
const benches: Point[] = [[-26.892, 75.98], [-20.844, 86.437], [-11.891, 95.623]];
const c = Math.cos(heading), s = Math.sin(heading);

export const tailongGarden = { key, way, host, anchor, heading, steps, beds, tables, benches };

export function tailongGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (!keys.has(key)) return;
  const i = ground.findIndex(p => p.id === 'way/' + way);
  if (i < 0) return;
  // Keep the surveyed retaining wall, including the five changes of
  // direction beside the public passage. Only its old height was wrong.
  ground[i] = { ...ground[i], height: 3.715 };
  function rect(id: string, [a, b, u, v]: Rectangle, height: number) {
    const at = (x: number, z: number): Point => [anchor[0] + x * c - z * s, anchor[1] + z * c + x * s];
    ground.push({ id: key + id, kind: 'building', height,
      points: [at(a, b), at(u, b), at(u, v), at(a, v), at(a, b)] });
  }
  beds.forEach((bed, j) => rect('Planter' + j, bed, .622));
  tables.forEach(([u, v], j) => rect('Table' + j, [u - 1.152, v - 1.152, u + 1.152, v + 1.152], .871));
  benches.forEach(([u, v], j) => rect('Bench' + j, [u - .344, v - 1.523, u + .344, v + 1.523], .812));
}
