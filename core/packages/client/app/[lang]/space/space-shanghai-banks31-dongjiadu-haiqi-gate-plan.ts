import { grade, solid, square } from './space-shanghai-banks31-dongjiadu-haiqi-court-plan';
import { gardenFloor } from './space-shanghai-banks31-dongjiadu-haiqi-plan';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// A separate passage is needed under the lip of the parking deck.
// The roof over the entry bays is outside the raised pedestrian ring.
export const garage = { x: 30.171, z: 3405.612, w: 12.702, d: 11.968 };
export const gates = { x: 20.971, z: 3387.543, angle: -1.987 };
export const parkingColumns: Point[] = [24.242, 30.172, 36.1].flatMap(x =>
  [3400.118, 3405.72, 3411.172].map((z): Point => [x, z]));
export const exitPillars: Point[] = [[-3.314, 3508.29], [5.181, 3508.29]];
export const seal: Point = [8.886, 3508.341];
export const booth = { x: -5.714, z: -.416, w: 2.9, d: 3.514 };
export const screen = { x: 7.915, z: .016, w: 4.89, d: .984 };
export const gateway = { span: 10.8, beam: 4.234 };
export const postsAtGate = [-3.868, 4.994];

export function gatePoint(u: number, v: number): Point {
  const { x, z, angle } = gates;
  const c = Math.cos(angle), s = Math.sin(angle);
  return [x + c * u - s * v, z + s * u + c * v];
}

export function localPlan({ x, z, w, d }: typeof booth) {
  return square([x, z], w, d).map(([u, v]) => gatePoint(u, v));
}

export function bindGate(host: ShanghaiPolygon, terrain: ShanghaiTerrain,
  walls: ShanghaiPolygon[], overhead: ShanghaiPolygon[]) {
  const { x, z, w, d } = garage;
  const shade = square([x, z], w, d);
  overhead.push(solid(host, 'park', shade, gardenFloor, gardenFloor - 1.036));
  overhead.push(solid(host, 'beam', localPlan({ x: .482, z: 0, w: gateway.span, d: .911 }),
    gateway.beam + .24, gateway.beam - .252));
  terrain.addPaving(shade, () => grade - .65);
  terrain.addPaving(localPlan({ x: .445, z: .397, w: 9, d: 21.683 }), () => .041 - .65);
  const posts: [Plan, number][] = [
    [localPlan(booth), 3.137], [localPlan(screen), 1.948],
    [square(seal, 1.161, 1.151), 2.623],
    [square([x, z + d / 2], w, .362), gardenFloor],
    [localPlan({ x: -3.557, z: .717, w: .389, d: .462 }), 1.121],
  ];
  for (const u of postsAtGate) posts.push([localPlan({ x: u, z: 0, w: .443, d: .687 }), gateway.beam]);
  for (const p of parkingColumns) posts.push([square(p, .474), 4.518]);
  for (const p of exitPillars) posts.push([square(p, .589), 1.264]);
  posts.forEach(([p, h], i) => walls.push(solid(host, 'gate/' + i, p, h)));
}
