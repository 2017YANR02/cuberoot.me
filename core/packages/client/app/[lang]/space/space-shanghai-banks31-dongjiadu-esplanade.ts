import { blooms } from './space-shanghai-banks31-dongjiadu-planting';
import { coping, riversideLane } from './space-shanghai-banks31-dongjiadu-quay';
import { wharfBank, wharfKey, wharfPlan } from './space-shanghai-banks31-dongjiadu-quay-plan';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { between, length, localFace, planPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { ellipse } from './space-shanghai-raffles-one-kit';
import type { Members } from './space-shanghai-tower-members';

// Alternate the low, rounded beds on the water side with larger seating
// islands landward of the main walk. Keep the axial views through the
// warehouses and both transverse ramps free. See the Huangpu district aerial
// https://imagecloud.thepaper.cn/thepaper/image/268/51/728.jpg
type Bed = [a: Point, b: Point, depth: number];
const flowers: Bed[] = [
  [[292.2, 3496], [300.6, 3514.2], 4.72],
  [[327.9, 3566.4], [338.3, 3590.8], 4.79],
  [[342.1, 3596.5], [344.8, 3601.6], 2.42],
  [[363.8, 3645], [374.4, 3669.8], 4.83],
  [[376.1, 3673.5], [378.7, 3679.7], 2.94],
  [[395.7, 3726], [403.8, 3750.1], 5.246],
  [[405.6, 3756.1], [408.6, 3763.9], 3.12],
  [[425.8, 3816], [437.8, 3860.4], 5.648],
  [[440.9, 3866.7], [442.7, 3872], 2.841],
  [[450.1, 3914.1], [450.6, 3926], 4.684],
];
const seating: Bed[] = [
  [[303.2, 3544.7], [313.3, 3567.6], 7.6],
  [[332.6, 3606.7], [344.7, 3629.6], 6.13],
  [[346.2, 3637], [352.4, 3654.2], 5.87],
  [[370.1, 3691.4], [380.3, 3721.7], 7.53],
  [[393.4, 3759.3], [401.6, 3777.2], 4.21],
  [[407.3, 3801], [413.2, 3833.6], 7.86],
  [[422.9, 3866.9], [429.2, 3884.1], 6.362],
  [[432.6, 3897.4], [432.1, 3919.2], 8.14],
];

function island(k: Landscape, red: Members, [start, end, depth]: Bed, seat: boolean, seed: number) {
  const [x, z] = k.project(between(start, end, .5)), w = length(start, end);
  const f = localFace(x, z, Math.atan2(end[1] - start[1], end[0] - start[0]));
  const rim = (d: number) => ellipse(w + d, depth + d, 16).map(([u, v]) => planPoint(f, u, v));
  const y = seat ? .432 : .214;
  k.pad(k.granite, rim(.366), y - .124);
  k.pad(seat ? k.bark : k.paving, rim(.286), y);
  k.fill(k.lawn, rim(-.608), y + .017);
  const n = Math.ceil(w / 2.487);
  for (let i = 0; i < n; i++) {
    const u = ((i + .5) / n - .5) * w * .87;
    const v = .16 * depth * Math.cos(i * 3.047 + seed);
    const [a, b] = planPoint(f, u, v);
    const r = Math.min(depth * .246, .981 + .29 * Math.sin(i * 3.157));
    const height = seat ? .741 : .462;
    k.crown(k.hedge, a, y + .27, b, r, height);
    if (seat && i % 4 === 2) k.tree([a, b], 6.63 + Math.cos(seed + i), y);
    else if (i % 3 !== 2) {
      const [c, d] = planPoint(f, u + .491, -v);
      k.crown(k.canopy, c, y + .18, d, r * .735, .358);
      if (!seat && i % 3 === 1) blooms(red, c, d, y, r, seed + i);
    }
  }
}

function lamps(k: Landscape, lane: Plan) {
  const { box, steel, light } = k;
  const poles = k.parallel(lane, 4.091);
  for (const j of [0, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21]) {
    const [x, z] = poles[j];
    if (!k.clear([x, z], .623)) continue;
    box(steel, x, 2.535, z, .14, 5.397, .14);
    for (const y of [3.329, 4.394, 5.193]) {
      box(steel, x, y, z, .282, .182, .287);
      box(light, x, y - .108, z, .276, .068, .279);
    }
  }
}

function trim(road: Plan, clearance: number) {
  const p = road.slice(), n = p.length - 1;
  for (const [i, j] of [[0, 1], [n, n - 1]])
    p[i] = between(p[i], p[j], clearance / length(p[i], p[j]));
  return p;
}

export const warehouseQuay: ShanghaiSite = {
  key: wharfKey, ways: [], requires: [859488816, 859488824, 859488826],
  build(lots, material, _font, roads) {
    const plan = wharfPlan(roads);
    if (!plan) throw new Error('Missing Fuxing warehouse access survey');
    const k = landscape('Fuxing warehouse esplanade', [377, 3745], 0, lots, material, roads);
    const water = wharfBank.map(k.project), street = plan.road.map(k.project);
    const lane = plan.lane.map(k.project), inner = trim(plan.inner.map(k.project), 5.273);
    const red = k.paint('Seasonal flowers', 0xcb3535, .023, .871, .114);
    // Tie the street, arcades and timber seats down to the ground. Stay
    // below the original road and the separate foot of the ramp to the ferry.
    k.pad(k.paving, [k.project([438.39, 4015.8]), k.project([444.3, 3972.4]),
      ...water, ...k.parallel(street, 3.358).reverse()], -.059);
    k.strip(k.granite, street, .521, .036, -3.627);
    k.strip(k.granite, inner, 5.693, .033);
    k.strip(k.paving, inner, 5.115, .052);
    k.strip(k.granite, inner, .338, .063, -1.707);
    k.strip(k.paving, water, 1.5, .061, 1.396);
    const wall = k.parallel(water, .097);
    wall[0] = between(wall[0], wall[1], .017);
    coping(k, wall);
    riversideLane(k, lane);
    flowers.forEach((bed, i) => island(k, red, bed, false, i));
    seating.forEach((bed, i) => island(k, red, bed, true, i + .741));
    lamps(k, lane);
    return k.build();
  },
};
