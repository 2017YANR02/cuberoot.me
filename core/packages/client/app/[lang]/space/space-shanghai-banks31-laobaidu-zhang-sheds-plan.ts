import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];
type Foot = { key: string; way: number; ring: Point[] };
const anchor: Point = [1381.2, 3968.3], heading = Math.atan2(1.1, 17.8);
const workshop: Foot = { key: 'laobaiduZhangWorkshop', way: 1429938676, ring: [
  [-13.532, 3.141], [-38.096, 10.971], [-30.539, 34.349], [-15.707, 36.037],
  [-17.44, 51.774], [-7.959, 52.791], [-2.436, 4.359],
] };
const corner: Foot = { key: 'laobaiduZhangCorner', way: 1429938677, ring: [
  [-51.082, 35.919], [-48.654, 52.501], [-44.109, 54.725], [-37.059, 53.688],
  [-37.636, 49.215], [-44.286, 50.227], [-46.515, 35.236],
] };
const red: Foot = { key: 'laobaiduZhangRed', way: 1429938726, ring: [
  [-11.356, -21.641], [-9.796, -14.223], [5.327, -17.562], [3.766, -24.98],
] };
const key = 'laobaiduZhangSheds';
// The small street-side wing and the two roofs behind it are visible on
// the aerial view. 3D-GloBFP 2435:615410, 615414, 615415, clipped clear
// of the eaves of the adjoining mapped sheds.
const outbuildings: { plan: Point[]; eaves: number; peak: number }[] = [
  { plan: [[-36.645, 46.973], [-36.11, 53.642], [-25.911, 54.451], [-26.179, 46.231]],
    eaves: 5.948, peak: 7.047 },
  { plan: [[-29.246, 35.773], [-26.118, 45.294], [-21.889, 44.936], [-24.386, 36.227]],
    eaves: 7.148, peak: 8.171 },
  { plan: [[-37.477, 34.799], [-34.89, 45.917], [-30.142, 45.327], [-32.843, 34.197]],
    eaves: 7.121, peak: 8.353 },
];
const cars = [
  { u: 6.293, v: -7.414, w: 1.788, d: 4.418, h: 1.471, face: -1 },
  { u: 9.373, v: -7.448, w: 1.89, d: 4.55, h: 1.627, face: 1 },
];
const trees: Point[] = [[-9.812, -27.293], [-5.352, -28.327], [.147, -29.517], [5.984, -27.371],
  [6.512, -18.037], [1.336, -9.084]];
const requires = [workshop.way, corner.way];
export const sheds = { anchor, heading, workshop, corner, red, key, requires, outbuildings, cars, trees };

export function zhangShedsGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (!keys.has(key) && !keys.has(red.key)) return;
  const c = Math.cos(heading), s = Math.sin(heading);
  function shape(id: string, plan: Point[], height: number) {
    const points = plan.map(([x, z]): Point => [anchor[0] + x * c - z * s, anchor[1] + x * s + z * c]);
    ground.push({ id, kind: 'building', height, points: [...points, points[0]] });
  }
  if (keys.has(key) && requires.every(w => ground.some(p => p.id === 'way/' + w))) {
    outbuildings.forEach(({ plan, peak }, i) => shape(key + i, plan, peak));
  }
  if (keys.has(red.key) && ground.some(p => p.id === 'way/' + red.way)) {
    for (const [i, { u, v, w, d, h }] of cars.entries()) {
      const a = w / 2, b = d / 2;
      shape(red.key + 'Car' + i, [[u - a, v - b], [u - a, v + b], [u + a, v + b], [u + a, v - b]], h);
    }
  }
}
