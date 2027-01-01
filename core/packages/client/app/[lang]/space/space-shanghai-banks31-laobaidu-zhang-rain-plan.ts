import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];
type Rect = [l: number, b: number, r: number, t: number];
const anchor: Point = [989.7, 3970.8];
const heading = Math.atan2(-9.3, 33.8);
const key = 'laobaiduZhangRain', way = 1429938686;

// Front and rear rows stay open under the roof. The columns and
// the stair landings have their own smaller contact patches.
const w = 33.596, d = 35.055, hall = 4.537, front = 25.117, returnEnd = 4.728;
const porch = [5.461, 13.658, 21.898, 30.046, d - .381];
const arcade = Array.from({ length: 10 }, (_, i) => .264 + i * (d - .528) / 9);
const stair: Rect = [3.756, d - .016, 24.517, 36.779];
const lodge: Rect = [26.538, 42.186, 36.924, 51.745];
const fence = [[49.481, -2.861, 49.481, 34.084], [49.481, 45.639, 49.481, 53.133],
  [36.924, 51.565, 49.484, 51.565], [-2.21, -2.861, 49.484, -2.861]] as const;
const parterres: Rect[] = [[44.095, .583, 47.337, 13.397], [44.095, 20.704, 47.337, 33.024],
  [4.268, 40.815, 19.974, 42.298], [38.274, 47.318, 47.337, 50.361]];
const car = { x: 8.326, z: 39.211, w: 1.817, d: 4.653, h: 1.483 };

export const zhangRain = { anchor, heading, key, way, w, d, hall, front, returnEnd, porch, arcade,
  stair, lodge, fence, parterres, car };

export function zhangRainGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (!keys.has(key)) return;
  const i = ground.findIndex(p => p.id === 'way/' + way && p.kind === 'building');
  if (i < 0) return;
  const c = Math.cos(heading), s = Math.sin(heading);
  const point = (x: number, z: number): Point => [anchor[0] + x * c - z * s, anchor[1] + z * c + x * s];
  function shape(id: string, plan: Point[], height: number): ShanghaiPolygon {
    const pts = plan.map(([x, z]) => point(x, z));
    return { id, kind: 'building', height, points: [...pts, pts[0]] };
  }
  function rect(id: string, [a, b, x, z]: Rect, h: number) {
    ground.push(shape(key + id, [[a, b], [x, b], [x, z], [a, z]], h));
  }
  ground.splice(i, 1, shape('way/' + way, [
    [hall, 0], [w, 0], [w, returnEnd], [front, returnEnd], [front, d], [hall, d],
  ], 13.414));
  porch.forEach((v, i) => rect('Post' + i, [w - .839, v - .368, w - .074, v + .368], 6.579));
  arcade.forEach((v, i) => rect('Pier' + i, [.032, v - .179, .398, v + .179], 13.414));
  rect('Stair', stair, 4.624);
  rect('Car', [car.x - car.d / 2, car.z - car.w / 2, car.x + car.d / 2, car.z + car.w / 2], car.h);
  rect('Lodge', lodge, 4.786);
  fence.forEach(([a, b, x, z], i) => rect('Rail' + i, [a - .168, b - .168, x + .168, z + .168], 1.742));
  parterres.forEach((r, i) => rect('Shrubs' + i, r, .803));
}
