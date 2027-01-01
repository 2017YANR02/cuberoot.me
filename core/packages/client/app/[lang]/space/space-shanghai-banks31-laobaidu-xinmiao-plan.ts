import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];
const key = 'laobaiduXinmiao', way = 1429938695;
const anchor: Point = [1065.2, 3877.7], heading = Math.atan2(-9.4, 32.3);
const west = 0, turn = 17.798, east = 31.022, wing = 33.672;
const south = 18.616, step = 9.358, end = 7.281;
const footprint: Point[] = [[west, 0], [west, step], [turn, step], [turn, south],
  [east, south], [east, end], [wing, end], [wing, 0]];
const gateX = 38.108, gateZ = 12.371, half = 2.144;
const fence: Point[] = [[gateX, gateZ - half], [gateX, -5.474], [-15.017, -5.474],
  [-9.446, 24.131], [gateX, 24.131], [gateX, gateZ + half]];
export const xinmiao = { key, way, anchor, heading, footprint, west, turn, east, wing, south, step, end,
  gateX, gateZ, half, fence };

export function xinmiaoGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (!keys.has(key)) return;
  const id = 'way/' + way, i = ground.findIndex(p => p.id === id);
  if (i < 0) return;
  const c = Math.cos(heading), s = Math.sin(heading);
  function ring(plan: Point[]) {
    const points = plan.map(([x, z]): Point => [anchor[0] + x * c - z * s, anchor[1] + x * s + z * c]);
    return [...points, points[0]];
  }
  ground[i] = { ...ground[i], height: 15.341, points: ring(footprint) };
  for (let j = 0; j < fence.length; j++) {
    const [x, z] = fence[j], [u, d] = fence[(j + 1) % fence.length];
    const opening = j === fence.length - 1;
    const ratio = (opening ? .291 : .141) / Math.hypot(u - x, d - z);
    const a = (u - x) * ratio, b = (d - z) * ratio;
    ground.push({ id: key + 'Wall' + j, kind: 'building', height: opening ? 3.882 : 1.842,
      points: ring([[x + b, z - a], [x - b, z + a], [u - b, d + a], [u + b, d - a]]) });
  }
}
