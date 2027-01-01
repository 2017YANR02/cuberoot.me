import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const jiuliKey = 'dongjiaduJiuliGarden';
export const jiuliHost = 505655112;
// Keep the pool in the open pocket between 3, 9 and 10. Simple averaging
// rounds the lobes without moving a curve through the enclosing footpath.
const poolLine: Plan = [
  [5.7, 3583.7], [7.6, 3579.6], [16.4, 3576.4], [15.1, 3572],
  [11.7, 3570.5], [13.6, 3565.7], [22.3, 3564.1], [30.6, 3561.2],
  [33.1, 3566.2], [30.5, 3572.2], [33.4, 3576], [35.9, 3586.1],
  [32.1, 3590.6], [22.2, 3591.4], [15.5, 3596.7], [9.1, 3594.8],
];
export const jiuliPool: Plan = poolLine.flatMap(([x, z], i) => {
  const [a, b] = poolLine[(i + 1) % poolLine.length];
  return [.212, .788].map((t): Point => [x + t * (a - x), z + t * (b - z)]);
});
export const gate: Point = [21.2, 3536.4];
export const gateAngle = -.117, archWidth = 7.48;
const pierWidth = 1.341;
export const gateStart = -5.741, gateEnd = 16.362;
export function gatePoint(x: number, z: number): Point {
  const s = Math.sin(gateAngle), c = Math.cos(gateAngle);
  return [gate[0] + c * x - s * z, gate[1] + s * x + c * z];
}

export function bindJiuliGarden(terrain: ShanghaiTerrain, host: ShanghaiPolygon) {
  const block = (centre: number, radius: number): Plan =>
    [gatePoint(centre - radius, -.683), gatePoint(centre + radius, -.683),
      gatePoint(centre + radius, .683), gatePoint(centre - radius, .683)];
  const solid = (id: string, points: Plan, height: number, minHeight = -.941): ShanghaiPolygon =>
    ({ id: host.id + '/' + id, kind: 'building', points, height, minHeight });
  const walls = [-1, 0, 1].map(i => solid('ironwork' + i, block(i * archWidth, pierWidth / 2), 4.186));
  walls.push(solid('pool', jiuliPool, .41));
  if (!terrain.openArcade(host, () => false, walls, [{ ...host }, solid('crest', block(0, 8.162), 6.4, 3.253)]))
    return;
  for (const x of [-archWidth / 2, archWidth / 2])
    terrain.addPaving([gatePoint(x - 2.07, gateStart), gatePoint(x + 2.07, gateStart),
      gatePoint(x + 2.07, gateEnd), gatePoint(x - 2.07, gateEnd)], () => -.587);
}
