import {
  archWidth, gate, gateAngle, gateEnd, gateStart, jiuliHost, jiuliKey, jiuliPool,
} from './space-shanghai-banks31-dongjiadu-jiuli-plan';
import { blooms } from './space-shanghai-banks31-dongjiadu-planting';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { localFace, planPoint, scaled, type Face, type Plan, type Point } from './space-shanghai-block';
import { reflectivePool } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, ellipse, loft, post } from './space-shanghai-raffles-one-kit';

// Paired wrought-iron spans on the garden axis. The pier centres also
// locate the paved walks under the two arches. Leave the centre planting
// low enough to see through both passages.
function gardenGate(k: Landscape) {
  const { steel, granite, paving, light } = k;
  const roses = k.paint('Roses', 0xd73756, .019, .786, .123);
  const [x, z] = k.project(gate);
  const f = localFace(x, z, gateAngle);
  const bloom = (u: number, v: number, size: number) => {
    const [a, b] = planPoint(f, u, v);
    k.crown(k.hedge, a, .242, b, size, .528);
    blooms(roses, a, b, -.019, size, u + v);
  };
  for (const d of [-4.116, -2.921, -1.711, 2.27, 4.132, 6.295, 8.187, 11.87])
    bloom(.407 * Math.sin(d * 2.136), d, 1.033);
  for (const side of both) {
    const u = side * archWidth / 2;
    k.pad(granite, [planPoint(f, u - 2.23, gateStart), planPoint(f, u + 2.23, gateStart),
      planPoint(f, u + 2.23, gateEnd), planPoint(f, u - 2.23, gateEnd)], .051);
    k.strip(paving, [planPoint(f, u, gateStart), planPoint(f, u, gateEnd)], 4.117, .063);
    const curve = (i: number, step: number, depth: number) => {
      const a = Math.PI * i / 14;
      return f(u + (3.086 + step) * Math.cos(a), 3.919 + (1.58 + step) * Math.sin(a), depth);
    };
    for (const d of [-.322, .322]) {
      for (const s of [0, .328]) steel.chain(Array.from({ length: 15 }, (_, i) => curve(i, s, d)), .071);
      for (let j = 0; j <= 12; j += 2)
        steel.strut(curve(j, 0, d), curve(j + 1, .328, d), .053, 3);
    }
    for (let j = 1; j <= 13; j += 2) steel.strut(curve(j, .329, -.322), curve(j, .329, .322), .076);
    for (const s of both) {
      const end = u + s * 2.989;
      for (const h of [4.182, 4.746]) {
        const line = Array.from({ length: 14 }, (_, j) => {
          const t = j / 13, r = .437 * (1 - t) + .064;
          return f(end - s * .618 + s * r * Math.cos(t * 7.344), h + r * Math.sin(t * 7.344));
        });
        steel.chain(line, .048, 3);
      }
    }
    k.shrubs(planPoint(f, side * 1.161, 2.264), planPoint(f, side * 1.161, 14.356), .571);
    k.shrubs(planPoint(f, side * 8.731, -2.991), planPoint(f, side * 8.731, 12.261), 1.158);
    for (const offset of [1.317, 6.09]) {
      const x = side * offset;
      for (let i = 0; i < 10; i++) {
        const [a, b] = planPoint(f, x, -4.57 + i * .851);
        k.crown(k.hedge, a, .199, b, .536, .421);
      }
      box(granite, x + side * (offset < 2 ? .186 : -.186), .015, 3.249, .105, .253, 17.47, f);
    }
    for (const d of [-3.928, -2.584, -1.272, 1.525, 2.674, 4.567]) bloom(6.924 * side, d, .696);
    for (const d of [1.621, 6.254, 12.911]) {
      const q = side * 6.484;
      box(granite, q, .379, d, .174, .968, .164, f);
      box(light, q, .792, d, .181, .128, .168, f);
      box(steel, q, .897, d, .211, .094, .221, f);
    }
    k.tree(planPoint(f, side * 10.347, 4.743), 7.527);
    k.tree(planPoint(f, side * 11.355, 11.476), 6.523);
    // Pier scrolls are swept at both springs, below the entrance crest.
    steel.chain(Array.from({ length: 24 }, (_, i) => {
      const t = i / 23, a = -1.444 + 8.71 * t, r = .862 - .709 * t;
      return f(side * (1.071 + Math.cos(a) * r), 5.636 + r * Math.sin(a), -.264);
    }), .057, 3);
  }
  for (const u of [-archWidth, 0, archWidth]) {
    const top = u === 0 ? 5.776 : 4.544;
    box(granite, u, .135, 0, 1.359, .598, 1.387, f);
    box(paving, u, .496, 0, 1.45, .17, 1.458, f);
    for (const s of both) {
      for (const t of both)
        steel.strut(f(u + s * .452, .55, t * .457), f(u + s * .452, top, t * .457), .143, 6);
      for (let i = 0; i < 3; i++) {
        const y = .557 + i * 1.101;
        const points = [f(u, y, s * .458), f(u + .434, y + .565, s * .458),
          f(u, y + 1.132, s * .458), f(u - .434, y + .565, s * .458)];
        steel.chain(points, .046, 3, true);
      }
    }
    for (const y of [.668, 3.939, top]) box(steel, u, y, 0, 1.25, .187, 1.262, f);
    post(steel, u, top + .27, 0, .417, .36, 7, .284, f);
    post(light, u, top + .598, 0, .258, .334, 7, .29, f);
    post(steel, u, top + .887, 0, .408, .273, 7, .047, f);
  }
  const shield = [[-.624, 5.599], [-.513, 4.722], [0, 4.284], [.527, 4.722], [.618, 5.599]];
  for (const z of [-.529, .529]) {
    steel.chain(shield.map(([u, y]) => f(u, y, z)), .108, 4, true);
    for (let i = -1; i <= 1; i++)
      steel.strut(f(i * .312, 4.457 + .19 * Math.abs(i), z), f(.348 * i, 5.666, z), .084);
  }
}

function lounger(k: Landscape, f: Face, x: number, slope: number) {
  const { bark, paving } = k;
  const back: Face = (u, y, d = 0) => f(x + u, .718 + y * Math.cos(slope) - d * Math.sin(slope),
    -.307 + y * Math.sin(slope) + d * Math.cos(slope));
  for (const side of both) {
    for (const leg of [-.728, .812])
      box(bark, x + side * .342, .509, leg, .082, .339, .096, f);
    box(bark, x + side * .348, .644, 0, .086, .126, 1.996, f);
    bark.strut(f(x + side * .344, .644, -.854), back(side * .344, -.033, -.511), .058);
    box(bark, side * .344, -.043, -.376, .078, .09, .788, back);
  }
  for (let j = 0; j < 6; j++)
    box(bark, x, .684, -.197 + j * .216, .816, .071, .188, f);
  box(paving, x, .768, .33, .773, .096, 1.28, f);
  box(paving, 0, .057, -.389, .778, .116, .79, back);
  box(paving, 0, .147, -.621, .649, .109, .223, back);
}

function pergola(k: Landscape) {
  const { granite, paving, steel, bark } = k;
  const [x, z] = k.project([-59.84, 3559.33]);
  const f = localFace(x, z, -.111), ring = ellipse(12.376, 12.376, 20);
  loft(granite, f, 0, 0, ring, [[-.123, 1], [.035, 1]]);
  loft(paving, f, 0, 0, ring, [[.023, .924], [.077, .923]]);
  for (let j = 0; j < 8; j++) {
    const a = (j + .5) * Math.PI / 4;
    const u = Math.cos(a) * 4.836, v = Math.sin(a) * 4.836;
    post(paving, u, 2.103, v, .251, 4.044, 8, .179, f);
    for (const h of [.352, 4.073]) post(granite, u, h, v, .373, .541, 8, .358, f);
    for (const h of [.672, 3.77]) post(paving, u, h, v, .331, .162, 8, .322, f);
    steel.strut(f(u, 4.234, v), f(0, 4.812, 0), .068);
  }
  loft(bark, f, 0, 0, ring, [[4.111, .944], [4.28, .946], [4.927, .283]]);
  post(k.light, 0, 3.931, 0, .377, .302, 10, .52, f);
  loft(paving, f, 0, 0, ring, [[4.184, .942], [4.342, .967]]);
}

function pool(k: Landscape) {
  const centre = k.project([21.74, 3579.834]);
  const ring = jiuliPool.map(k.project);
  const water = k.paint('Courtyard pool', 0x2b8492, .396, .177, .001);
  reflectivePool(water.material);
  k.pad(k.granite, scaled(ring, 1.191, centre), .074);
  k.pad(k.paving, scaled(ring, 1.136, centre), .116);
  k.fill(k.granite, scaled(ring, 1.031, centre), .139);
  k.fill(water, ring, .169);
  const [x, z] = centre;
  const f = localFace(x, z, .178);
  loft(k.paving, f, 0, 0, ellipse(4.55, 4.313, 12), [[.131, .987], [.413, 1]]);
  loft(k.lawn, f, 0, 0, ellipse(4.057, 3.889, 12), [[.386, .987], [.458, 1]]);
  k.tree(centre, 5.433, .416);
  k.crown(k.hedge, x + .581, .76, z - .58, 1.219, .638);
  k.crown(k.hedge, x - .728, .774, z + .462, 1.33, .639);
  const [a, b] = k.project([17.826, 3566.38]);
  const cap = localFace(a, b, -.363);
  loft(k.granite, cap, 0, 0, ellipse(10.427, 6.713, 28), [[-.377, .992], [.316, 1]]);
  loft(k.paving, cap, 0, 0, ellipse(10.483, 6.773, 28), [[.301, .996], [.357, 1]]);
  for (const j of [-1, 0, 1]) lounger(k, cap, j * 1.897, .55 + .17 * j);
  for (const side of both) {
    post(k.bark, side * .948, .491, .181, .136, .279, 7, .115, cap);
    post(k.paving, side * .948, .666, .181, .312, .076, 10, .312, cap);
    post(k.granite, side * 3.657, .618, .13, .383, .539, 8, .519, cap);
    const [x, z] = planPoint(cap, side * 3.657, .13);
    k.crown(k.hedge, x, 1.113, z, .782, .861);
  }
  k.shrubs(k.project([47.268, 3600.017]), k.project([78.531, 3595.713]), 1.165);
  k.shrubs(k.project([78.539, 3602.843]), k.project([102.393, 3599.609]), 1.354);
  k.shrubs(k.project([4.129, 3569.423]), k.project([3.83, 3580.638]), 1.292);
  k.shrubs(k.project([-1.662, 3583.433]), k.project([-6.179, 3590.573]), 1.044);
}

// Keep the original public streets. Most of the estate's walks run
// underneath the north-facing door canopies, clear of the towers.
const boundary: Plan = [
  [-205.7, 3560.3], [-138.6, 3552.3], [-63.35, 3540.65], [76.2, 3525.34],
  [92.3, 3521.05], [105.41, 3552.34], [119.69, 3589.37], [123.7, 3601.48],
  [52.74, 3609.41], [58.43, 3658.33], [-10.6, 3668.86], [-38.2, 3671.64],
  [-85.2, 3680.34], [-123, 3684.04], [-141.41, 3680.48], [-202.7, 3671.78],
];
const walks: Plan[] = [
  [[-204.25, 3626.2], [-147.3, 3620.23], [-102.4, 3614.5], [-55.8, 3608.4], [-18.8, 3600.38],
    [2.1, 3598.44], [8.52, 3603.9], [24.63, 3601.53], [49.46, 3596.32], [81.83, 3591.02]],
  [[-104.58, 3680.7], [-103.7, 3657.5], [-102.4, 3614.5]],
  [[-61.22, 3541.45], [-59.84, 3559.33], [-55.8, 3608.4]],
  [[22.95, 3551.24], [28.27, 3554.48], [38.33, 3552.26], [54.01, 3535.47], [76.62, 3531.17], [87.21, 3560.81],
    [107.14, 3557.71]],
  [[-146.9, 3621.3], [-150.5, 3592.53], [-145.4, 3567.83], [-65.9, 3556.33]],
  [[-102.16, 3628.88], [-54.84, 3622.02], [-2.57, 3614.4], [8.52, 3603.9]],
];
const rows: [Point, Point, number, number][] = [
  [[-199, 3565], [-151.41, 3559.24], 6, 7.18],
  [[-139.2, 3559.23], [-75.21, 3548.65], 7, 7.16],
  [[-50.3, 3546.04], [12.83, 3538.04], 7, 8.137],
  [[31.35, 3535.7], [81.16, 3529.57], 5, 6.75],
  [[96.42, 3550.5], [108.3, 3589.32], 5, 8.11],
  [[-201.7, 3572.33], [-198.1, 3617.15], 5, 7.623],
  [[-197.82, 3634.55], [-196.92, 3665.08], 3, 7.89],
  [[-188.5, 3663.46], [-118.3, 3674.55], 8, 7.381],
  [[-90.48, 3674.08], [-25.34, 3663.44], 8, 8.483],
  [[-16.24, 3663.9], [47.3, 3653.88], 7, 6.98],
  [[-140.69, 3601.4], [-71.38, 3598.18], 7, 6.216],
  [[-82.62, 3618.41], [-17.21, 3607.68], 7, 6.161],
  [[-46.39, 3564.32], [-41.75, 3598.35], 4, 6.623],
  [[36.832, 3641.35], [54.45, 3621.88], 3, 6.356],
];

export const jiuliGarden: ShanghaiSite = {
  key: jiuliKey, ways: [], requires: [505655106, 505655111, jiuliHost],
  build(lots, material, _font, roads) {
    const k = landscape('Bund of Bund garden', [-47, 3593], 0, lots, material, roads);
    k.pad(k.lawn, boundary.map(k.project), -.078);
    for (const [i, path] of walks.entries()) {
      const p = path.map(k.project), h = -.049 + .006 * i;
      k.strip(k.granite, p, 4.124, h);
      k.strip(k.paving, p, 3.642, h + .005);
    }
    gardenGate(k);
    pergola(k);
    pool(k);
    for (const [a, b, n, h] of rows) k.alley(k.project(a), k.project(b), n, h, 1.112);
    for (const [u, v] of [[[-139, 3613.32], [-90.31, 3607.18]], [[-86, 3606.44], [-63.2, 3603.19]],
      [[-48.54, 3601.67], [-19.1, 3594.06]], [[-119, 3630.9], [-156.45, 3630.94]]] as [Point, Point][])
      k.shrubs(k.project(u), k.project(v), 1.19);
    const square = k.project([-179.814, 3591.2]);
    const court = localFace(...square, -.101);
    box(k.track, 0, -.006, 0, 16.323, .077, 32.289, court);
    for (const i of [-1, 1]) {
      box(k.paving, 5.486 * i, .044, 0, .091, .015, 23.83, court);
      box(k.paving, 0, .044, 11.88 * i, 10.91, .015, .076, court);
      box(k.steel, 6.1 * i, .576, 0, .089, 1.197, .094, court);
    }
    box(k.paving, 0, 1.108, 0, 12.311, .041, .067, court);
    box(k.steel, 0, .611, 0, 12.15, .943, .028, court);
    return k.build();
  },
};
