import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const poolLaneKey = 'dongjiaduPoolLane', oilKey = 'dongjiaduOilWorks';
export const plazaKey = 'dongjiaduOilPlaza', westWay = 859488814;
export const poolLots = [859488810, 859488811, 859488815, 859488808, 859488809];
export const oilLots = [858839005, 858839006, 858839012, 859488817, 859488818];

// The service wall needs extra room for the projecting surrounds along
// way 404033608. The invisible edge must move with the two brick corners.
export function westOutline(points: Plan) {
  const p = points.slice();
  for (const [i, j, d] of [[7, 6, .53], [8, 9, 1.16]]) {
    const [x, z] = p[i], [a, b] = p[j], t = d / Math.hypot(a - x, b - z);
    p[i] = [x + (a - x) * t, z + (b - z) * t];
  }
  return p;
}

export function entrancePoint(u: number, v: number): Point {
  const c = Math.cos(-.338), s = Math.sin(-.338);
  return [167.822 + c * u - s * v, 3595.804 + s * u + c * v];
}
export function entranceTile(x: number, z: number, w: number, d = w): Plan {
  return [entrancePoint(x - w / 2, z - d / 2), entrancePoint(x + w / 2, z - d / 2),
    entrancePoint(x + w / 2, z + d / 2), entrancePoint(x - w / 2, z + d / 2)];
}
export const treePits = [-2.536, 10.923].map(x => {
  const z = x > 0 ? -13.115 : -13.767;
  return { x, z, plan: entranceTile(x, z, 2.286, 6.446) };
});
export const gatePaving = entranceTile(-1.046, -1.687, 23.664, 13.528);
export const millBeds = [-19.24, -11.53, -3.94, 3.321, 10.891, 18.302], millOffset = 3.975;

function millPlans(points: Plan): Plan[] {
  const [x, z] = points[9], [a, b] = points[10], span = Math.hypot(a - x, b - z);
  const c = (x - a) / span, s = (z - b) / span;
  const point = (u: number, v: number): Point => [(x + a) / 2 + c * u - s * v, (z + b) / 2 + s * u + c * v];
  return millBeds.map(u => [
    point(u - 1.77, millOffset - .699), point(u + 1.77, millOffset - .699),
    point(u + 1.77, millOffset + .699), point(u - 1.77, millOffset + .699),
  ]);
}

export function bindWestCourt(terrain: ShanghaiTerrain, host: ShanghaiPolygon, plaza: boolean) {
  if (host.points.length < 12) return;
  const west: ShanghaiPolygon = {
    ...host, points: westOutline(host.points), height: 20.52, id: host.id + '/setback',
  };
  const plans = plaza ? [...treePits.map(({ plan }) => plan), ...millPlans(host.points)] : [];
  const beds: ShanghaiPolygon[] = plans.map((plan, i) => ({
    points: plan, kind: 'building', id: host.id + '/pit/' + i, height: .53,
  }));
  if (terrain.openArcade(host, () => true, [west, ...beds], []) && plaza)
    terrain.addPaving(gatePaving, () => -.612);
}

// South elevation of the north wing. Run the two flights east to west.
// The wider level treads are the intermediate landing and top balcony.
export const northWay = 859488813, northSill = 4.704;
export const stairInner = .253, stairOuter = 3.778, stairStart = 6.476;
const landing = 5.604;
function stairSurvey() {
  let u = stairStart;
  return Array.from({ length: 28 }, (_, i) => {
    const right = u;
    u -= i === 13 ? 1.653 : i === 27 ? landing : .347;
    return { left: u, right, height: northSill * (i + 1) / 28 };
  });
}
export const northSteps = stairSurvey();
export const topLanding = northSteps[northSteps.length - 1].left;
// Leave the door ahead and on the right when the upper flight levels out.
export const upperDoor = topLanding + 1.744;

export function bindNorthStair(terrain: ShanghaiTerrain, host: ShanghaiPolygon) {
  const [[x, z], , , [a, b]] = host.points;
  const span = Math.hypot(a - x, b - z);
  if (Math.abs(span - 38.18) > .1) return;
  const c = (a - x) / span, s = (b - z) / span;
  const point = (u: number, v: number): Point => [(x + a) / 2 + c * u - s * v, (z + b) / 2 + s * u + c * v];
  const plan = (l: number, r: number, n: number, f: number) =>
    [point(l, n), point(r, n), point(r, f), point(l, f)];
  const end = topLanding;
  const railing: ShanghaiPolygon[] = [
    plan(end - .127, end + .127, stairInner, stairOuter),
    plan(end, stairStart, stairOuter - .11, stairOuter + .113),
  ].map((points, j) => ({ id: host.id + '/stair/' + j, kind: 'building', points, minHeight: -1, height: 5.215 }));
  if (!terrain.openArcade(host, () => false, railing, [{ ...host, height: 18.408 }])) return;
  // Above the ordinary street collision height the narrower walking
  // band keeps feet inside the parapets and away from the windows.
  for (const { left, right, height } of northSteps)
    terrain.addPaving(plan(Math.max(end + .421, left), right, stairInner + .259, stairOuter - .425), () => height - .65);
}

// Narrow 5 m pedestrian ways 257425034, 257425037 and 257425038 cut
// into several original shells. Move only the offending edge and carry
// the same wall around the corners for the camera and the walking grid.
type Setback = { edge: number[]; height: number };
const offsets = new Map<number, Setback>([
  [859488810, { edge: [3.436, 0, 0, 0], height: 5.079 }],
  [859488811, { edge: [2.908, 0, 0, 0], height: 9.442 }],
  [859488815, { edge: [0, 0, 1.242, 0], height: 9.188 }],
  [859488808, { edge: [0, 0, 1.062, 0], height: 9.804 }],
  [858839005, { edge: [0, 0, 0, 1.217, 0, 0], height: 16.429 }],
  [858839006, { edge: [1.552, 1.126, 0, 0], height: 26.413 }],
  [858839012, { edge: [3.043, 0, 0, 0], height: 12.502 }],
  [859488817, { edge: [0, 0, 0, 2.341], height: 12.016 }],
]);

export function oilOutline(way: number, raw: Plan): Plan {
  const spec = offsets.get(way);
  if (!spec) return raw;
  const p = raw.slice(0, spec.edge.length);
  if (p.length !== spec.edge.length || raw.length > p.length + 1)
    throw Error('Check Cool Docks annex survey ' + way);
  const normals = p.map(([x, z], i): Point => {
    const [a, b] = p[(i + 1) % p.length];
    const d = Math.hypot(x - a, z - b);
    return [(z - b) / d, (a - x) / d];
  });
  return p.map(([x, z], i) => {
    const j = (i + p.length - 1) % p.length;
    const [a, b] = normals[j], [c, d] = normals[i], determinant = a * d - b * c;
    if (Math.abs(determinant) < .01) throw Error('Degenerate Cool Docks edge ' + way);
    const left = spec.edge[j], right = spec.edge[i];
    return [x + (left * d - right * b) / determinant, z + (a * right - left * c) / determinant];
  });
}

export function bindOilLanes(terrain: ShanghaiTerrain, host: ShanghaiPolygon, way: number, plaza: boolean) {
  if (way === 859488809 && plaza) {
    const [[x, z], , , [a, b]] = host.points;
    const span = Math.hypot(a - x, b - z), c = (a - x) / span, s = (b - z) / span;
    const point = (u: number, v: number): Point => [(x + a) / 2 + c * u - s * v, (z + b) / 2 + s * u + c * v];
    const planters: ShanghaiPolygon[] = [-3.148, 3.148].map(u => ({
      points: [point(u - 1.656, 2.03), point(u + 1.656, 2.03), point(u + 1.656, 2.624), point(u - 1.656, 2.624)],
      id: host.id + '/planter/' + u, kind: 'building', height: .533,
    }));
    terrain.openArcade(host, () => false, planters, [{ ...host, height: 8.753 }]);
    return;
  }
  const spec = offsets.get(way);
  if (!spec) return;
  const wall: ShanghaiPolygon = {
    id: host.id + '/lane', kind: 'building', points: oilOutline(way, host.points),
    minHeight: -1.05, height: spec.height - .65,
  };
  terrain.openArcade(host, () => true, [wall], []);
}
