import { DoubleSide } from 'three';
import { avenueTree } from './space-shanghai-avenue';
import { front, length, localFace, offsetPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { plantMaterial } from './space-shanghai-planting';
import type { Plaza } from './space-shanghai-banks31-shiliupu-xinyuan-kit';

export function planting(k: Plaza) {
  const hedge = k.hedge();
  hedge.material.side = DoubleSide;
  // The packed city shader boosts the cutout's green channel by 5.32.
  // Match the Jiahua courtyard's base tint and retain the tapered forks
  // at a distance via the city batcher's "Forecourt bark" material role.
  const leaves = plantMaterial(k.finish('Courtyard trees', 0x6a6184, .011, .936, .013));
  const bark = k.add(k.finish('Forecourt bark', 0x4e4239, .012, .904, .019));
  function planeTree(f: Face, seed: number, height: number, radius: number) {
    const phase = seed * 2.39996;
    const clear = (.31 + .036 * Math.sin(phase)) * height;
    const species = Math.cos(phase * 1.817) < -.468 ? 8 : 2;
    avenueTree(k.g, [...f(0, .361), clear, height - clear, radius, radius * .846, phase, species],
      bark.material, leaves);
  }

  function palm(f: Face, seed: number, soil = .659) {
    const top = 2.315 + seed * .177;
    bark.strut(f(0, soil), f(0, top), .418, 8);
    for (let j = 0; j < 9; j++) {
      const y = top - j * .132;
      bark.strut(f(0, y), f(0, y - .082), .463 - j * .009, 7);
    }
    for (let i = 0; i < 16; i++) {
      const g = shift(f, 0, 0, i * 2.398 + seed);
      const reach = i < 8 ? 1.883 : 1.29;
      const blade = (j: number, side: number) => {
        const q = j / 9;
        const half = Math.sin(q * Math.PI) * (j % 2 ? .27 : .162) + .027;
        return g(q * reach + Math.abs(side) * .126, top + q * 2.16 - q * q * (i < 8 ? 2.419 : 1.551)
          - Math.abs(side) * half * .764, side * half);
      };
      for (let j = 0; j < 9; j++) {
        for (const s of [-1, 1]) hedge.quad(blade(j, 0), blade(j + 1, 0), blade(j + 1, s), blade(j, s));
      }
    }
  }
  return { planeTree, palm, hedge };
}

export function forecourt(k: Plaza, [x, z]: Point) {
  const local = ([a, b]: Point): Point => [a - x, b - z];
  const { hedge, palm, planeTree } = planting(k);
  const { roof, dark, pier, frame } = k;
  // Fold a paved margin around the four streets. Leave the public steps
  // at the Fuxing intersection clear and open the east vehicle entrance.
  function margin(points: Plan, width: number) {
    const edge = points.map(local);
    const offset = (d: number) => edge.map((_, i) => offsetPoint(edge, i, d));
    const main = [...edge, ...offset(width).reverse()];
    k.foundation(main, .257, pier);
    k.slab([...offset(.22), ...offset(.577).reverse()], .19, .098, dark);
    k.slab([...offset(width - .522), ...offset(width - .331).reverse()], .194, .077, roof);
    for (let i = 1; i < edge.length; i++) {
      const a = edge[i - 1], b = edge[i], span = length(a, b);
      const f = front(a, b), n = Math.max(1, Math.round(span / 2.56));
      for (let j = 0; j < n; j++) {
        const u = span * ((j + .5) / n - .5);
        box(f, roof, u, .258, -(width / 2 - .022), .047, .014, width - 1.327);
      }
    }
  }
  margin([[-38.532, 3276.683], [-22.492, 3290.682], [-8.42, 3308.85], [-.28, 3323.821],
    [3.282, 3332.124]], 14.52);
  margin([[6.824, 3339.214], [11.938, 3358.228], [-2.269, 3367.347], [-43.31, 3385.729], [-94.359, 3403.448],
    [-101.193, 3404.031], [-116.561, 3379.974], [-131.385, 3351.371]], 8.786);
  margin([[-139.637, 3334.694], [-152.428, 3306.517], [-121.319, 3290.23], [-98.563, 3278.38],
    [-84.637, 3271.926]], 9.143);
  const line: Plan = [[-26.86, 3288.722], [-8.836, 3312.73], [.514, 3330.89], [6.08, 3348.19],
    [-18.372, 3372.468], [-51.784, 3385.967], [-88.704, 3398.579], [-123.946, 3356.713]];
  line.forEach(([u, v]) => {
    const f = localFace(u - x, v - z, -.411);
    k.pavingBlock(f, dark, 0, .82, 0, .477, .486);
    frame.strut(f(0, .711), f(0, 4.215), .148, 7);
    box(f, k.bronze, 0, 4.307, 0, .568, .235, .588);
    box(f, k.warm, 0, 4.694, 0, .417, .587, .422);
    box(f, dark, 0, 5.025, 0, .664, .133, .654);
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      box(f, frame, sx * .219, 4.681, sz * .224, .039, .604, .04);
  });
  const paved: Plan = [[-128.23, 3333.61], [-102.61, 3343.88], [-89.13, 3324.3],
    [-65.65, 3324.02], [-56.56, 3339.93], [-31.414, 3329.42], [-19.261, 3339.784],
    [-49.29, 3355.364], [-57.725, 3358.309], [-83.89, 3354.818], [-106.99, 3352.18],
    [-118.548, 3348.364], [-129.009, 3340.187]];
  k.foundation(paved.map(local), .225, roof);
  const walk: Plan = [[-125.297, 3339.74], [-112.76, 3346.535], [-105.426, 3349.037],
    [-91.693, 3349.631], [-75.868, 3350.164], [-64.162, 3351.294],
    [-52.107, 3350.2], [-41.464, 3346.011], [-26.169, 3337.933]];
  for (let j = 1; j < walk.length; j++) {
    const a = local(walk[j - 1]), b = local(walk[j]);
    const f = front(a, b);
    for (const d of [-.205, .206]) box(f, dark, 0, .221, d, length(a, b) + .13, .038, .193);
    box(f, pier, 0, .219, 0, length(a, b) + .11, .037, .213);
  }

  // Planters sit outside the clear landing at each revolving door.
  for (const [u, d, r] of [[-53.28, 3348.18, -.318], [-104.214, 3346.814, .233]]) {
    const f = localFace(u - x, d - z, r);
    k.pavingBlock(f, dark, 0, .8325, 0, 4.638, 2.824);
    box(f, frame, 0, .831, 0, 4.683, .065, 2.869);
    box(f, hedge, 0, .918, 0, 4.412, .226, 2.649);
    palm(f, .485 + Math.abs(r));
    for (const s of [-1, 1]) box(f, hedge, s * 1.41, 1.063, -.312, .884, .467, .947);
  }
  const pads: Plan = [[-37.62, 3284.96], [-27.348, 3293.688], [-20.25, 3302.311],
    [-14.17, 3312.388], [-10.677, 3321.576], [-6.364, 3329.467], [2.771, 3344.137],
    [2.131, 3359.356], [-11.23, 3367.788], [-26.465, 3374.868], [-38.476, 3379.492],
    [-57.615, 3386.888], [-69.671, 3391.367], [-82.97, 3395.984],
    [-96.28, 3399.382], [-117.319, 3370.431], [-126.738, 3355.107],
    [-135.976, 3328.356], [-140.213, 3318.268], [-135.147, 3301.328],
    [-117.652, 3291.513], [-99.861, 3282.786], [-90.852, 3278.216]];
  pads.forEach(([u, d], j) => {
    const a = 1.097 + Math.sin(j * 3.961) * .117;
    const r = j < 7 ? 1.164 : j < 15 ? -.393 : j < 19 ? 1.069 : -.474;
    const f = localFace(u - x, d - z, r);
    k.pavingBlock(f, pier, 0, .3865, 0, 7.398 * a, 3.403);
    box(f, hedge, 0, .419, 0, 7.152 * a, .408, 3.141);
    if (j % 2 === 0) box(f, hedge, 1.576, .624, -.627, 3.367, .681, 1.482);
    planeTree(f, j, 8.641 * a, 2.928 * a);
  });
}
