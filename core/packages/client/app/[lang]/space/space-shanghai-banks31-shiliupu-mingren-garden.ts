import { IcosahedronGeometry } from 'three';
import { localFace, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { reflectivePool } from './space-shanghai-glass';
import { sheet } from './space-shanghai-residential';
import type { StreetDetail } from './space-shanghai-banks31-shiliupu-street-kit';
import { planting } from './space-shanghai-banks31-shiliupu-xinyuan-garden';
import { plaza, type Plaza } from './space-shanghai-banks31-shiliupu-xinyuan-kit';

const pin: Point = [-481.05, 3023.85];
const local = ([x, z]: Point): Point => [x - pin[0], z - pin[1]];
const site = (x: number, z: number, angle: number) => localFace(x - pin[0], z - pin[1], angle);
const circle = (f: Face, u: number, d: number, radius: number, n: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = 2 * Math.PI * i / n;
    return planPoint(f, u + radius * Math.cos(a), d + radius * Math.sin(a));
  });

// The gate is open to the carriageway. Its circular apertures go all the
// way through the lintel, so sunlight reaches the lane underneath.
function eastGate(k: Plaza) {
  const { pier, roof, frame, dark, bronze, warm } = k;
  const f = site(-466.125, 2982.462, -2.048);
  const ring = [[-10.926, -3.372], [10.926, -3.372], [10.926, 3.372], [-10.926, 3.372]];
  const holes = [[-6.042, .914], [-2.614, .468], [.309, 1.433], [3.005, .752]];
  k.g.extrude({ points: ring.map(([x, d]) => planPoint(f, x, d)),
    holes: holes.map(([x, r]) => circle(f, x, 0, r, 24)) }, 5.961, .733, pier.material);
  for (const [x, r] of holes) {
    const p = (j: number) => f(x + (r + .052) * Math.cos(j * Math.PI / 12),
      5.951, (r + .052) * Math.sin(j * Math.PI / 12));
    for (let j = 0; j < 24; j++) frame.strut(p(j), p(j + 1), .135);
  }
  k.pavingBlock(f, pier, -10.521, 6.011, 0, .791, 6.718);
  k.pavingBlock(f, pier, 7.427, 6.028, 0, 6.761, 6.713);
  k.pavingBlock(f, roof, 7.427, .352, -.085, 7.269, 7.496);
  box(f, bronze, 7.383, 2.925, 3.385, 6.78, .089, .106);
  k.sign(f, dark, '滨江名人苑', 7.421, 2.196, 3.396, 5.416, .939);
  k.sign(f, bronze, '滨江名人苑', 7.374, 2.244, 3.438, 5.416, .939);
  for (const d of [-3.114, 3.114]) {
    box(f, frame, -3.032, 5.924, d, 14.199, .089, .262);
    box(f, warm, -3.032, 5.873, d, 13.954, .047, .083);
  }
  for (const x of [-9.464, 3.183]) {
    const screen = shift(f, x, -1.663);
    k.pavingBlock(screen, dark, 0, .267, 0, 1.224, .513);
    for (const y of [.407, 1.677])
      box(screen, frame, 0, y, 0, 1.314, .078, .362);
    for (let j = 0; j <= 6; j++) {
      const u = (j - 3) * .194;
      box(screen, frame, u, 1.139, 0, .078, 1.796, .081);
      if (j !== 6) dark.strut(screen(u, .441, .092), screen(u + .193, 1.657, .092), .052);
    }
    for (const s of [-1, 1])
      box(screen, pier, .624 * s, 1.059, 0, .155, 1.825, .381);
  }
  // Narrow channels in the drive stop at the ends of the retractable gate.
  for (const d of [-1.693, -1.446, 3.024])
    box(f, frame, -3.036, .152, d, 14.289, .029, .094);
  const cabin = shift(f, 7.49, 0, Math.PI / 2);
  for (const d of [-1.36, 1.36]) {
    sheet(k.lobby, cabin, 1.059, 2.766, d - 1.207, d + 1.207, 3.468, 0, 0, 2, 1);
    box(cabin, frame, d, 1.897, 3.516, .077, 1.774, .127);
  }
  for (const x of [-8.986, 2.894]) {
    k.pavingBlock(f, dark, x, 1.131, 1.107, .421, .441);
    box(f, frame, x, 1.187, 1.107, .538, .136, .536);
    box(f, warm, x, 1.291, 1.107, .34, .133, .352);
  }
}

function westWall(k: Plaza) {
  const f = site(-534.779, 3006.496, 1.148);
  k.pavingBlock(f, k.roof, 0, .536, 0, 13.26, 1.311);
  box(f, k.dark, 0, 1.747, 0, 12.973, 2.482, .768);
  for (let i = -4; i <= 4; i++) box(f, k.frame, i * 1.446, 1.746, .387, .022, 2.443, .023);
  k.sign(f, k.warm, '滨江名人苑', 0, 1.703, .464, 10.329, 1.655);
  for (let i = 0; i < 6; i++)
    k.g.add(new IcosahedronGeometry(.258, 1), k.roof.material, f(-5.727 + 2.291 * i, .377, 2.482));
}

function basin(k: Plaza) {
  const f = site(-502.78, 2995.58, .17);
  const water = reflectivePool(k.finish('Courtyard basin', 0x436a72, .264, .211, .054));
  k.foundation(circle(f, 0, 0, 4.069, 36), .419, k.dark);
  k.g.extrude({ points: circle(f, 0, 0, 3.791, 36) }, .415, .032, water);
  const stone = k.frame;
  const edge = (j: number) => f(3.923 * Math.cos(j * Math.PI / 18), .453, 3.923 * Math.sin(j * Math.PI / 18));
  for (let j = 0; j < 36; j++) stone.strut(edge(j), edge(j + 1), .283, 4, .124);
  for (const [x, d] of [[0, 0], [1.926, 0], [-1.926, 0], [0, 1.923], [0, -1.923]]) {
    stone.strut(f(x, .408, d), f(x, .608, d), .198, 8);
    k.warm.strut(f(x, .514, d), f(x, .579, d), .264, 8);
  }
}

export const mingrenGarden: StreetDetail = {
  key: 'shiliupuMingrenGarden', ways: [], baseSite: 'shiliupuMingrenCenter',
  requires: [1333613415, 1333613416, 1333613417], maxDistance: 620,
  build(lots, material, font) {
    const k = plaza('Mingren Zhonghua Road', pin, lots, material, font);
    const { hedge, palm, planeTree } = planting(k);
    const paving = k.add(exteriorFinish(k.finish('Yard paving', 0x9a9691, .042, .81, .066), 'terrace'));
    const grounds: Plan = [[-565.536, 2949.054], [-559.136, 2943.19], [-480.121, 2929.955],
      [-474.27, 2933.548], [-414.105, 3050.866], [-389.773, 3095.199],
      [-391.871, 3100.858], [-480.732, 3113.225], [-489.532, 3111.283],
      [-522.089, 3047.093], [-549.813, 2982.762]];
    k.foundation(grounds.map(local), .142, paving);
    const parks: Plan[] = [
      [[-552.91, 2949.012], [-485.227, 2936.169], [-476.883, 2947.316],
        [-523.848, 2954.715], [-545.762, 2956.817]],
      [[-536.623, 2985.633], [-480.761, 2979.776], [-472.633, 2994.328],
        [-479.535, 3003.187], [-523.183, 3009.25]],
      [[-512.395, 3040.647], [-445.381, 3033.956], [-432.079, 3059.66],
        [-489.126, 3064.719], [-502.379, 3059.756]],
      [[-480.115, 3099.177], [-415.351, 3093.419], [-404.347, 3099.034],
        [-475.773, 3109.856]],
    ];
    for (const park of parks) {
      k.slab(park.map(local), .132, .153, k.roof);
      const centre = park.reduce(([a, b], [x, z]) => [a + x / park.length, b + z / park.length] as Point, [0, 0] as Point);
      k.slab(park.map(([x, z]) => local([x * .973 + centre[0] * .027, z * .959 + centre[1] * .041])), .217, .104, hedge);
    }
    eastGate(k);
    westWall(k);
    basin(k);
    for (const [x, z] of [[-514.07, 2993.05], [-514.02, 2999.99],
      [-491.468, 2991.79], [-491.306, 2999.225]]) palm(site(x, z, x), 1.367 + Math.sin(z), .236);
    const trees: Plan = [[-545.72, 2951.529], [-535.57, 2950.157], [-514.517, 2945.75],
      [-492.693, 2944.22], [-455.793, 2998.589], [-449.419, 3008.014], [-439.138, 3023.16],
      [-525.816, 2990.155], [-521.192, 2998.111], [-484.592, 2987.36], [-480.893, 2993.247],
      [-505.887, 3047.267], [-492.938, 3054.113], [-474.835, 3054.664], [-460.861, 3043.011],
      [-450.61, 3047.52], [-442.587, 3055.117], [-427.735, 3047.097], [-420.242, 3061.574],
      [-410.382, 3076.692], [-405.851, 3086.153], [-466.298, 3101.372], [-454.667, 3100.95],
      [-438.694, 3099.12], [-423.079, 3097.041], [-484.677, 3082.268]];
    trees.forEach(([x, z], j) => {
      const f = site(x, z, j * .92);
      const scale = 1.021 + .132 * Math.sin(j * 4.723);
      k.pavingBlock(f, k.roof, 0, .359, 0, 3.559, 3.414);
      box(f, hedge, 0, .322, 0, 3.376, .396, 3.213);
      planeTree(f, j + 11, 8.091 * scale, 2.947 * scale);
    });
    for (const [x, z] of [[-532.438, 3015.156], [-472.183, 2997.755],
      [-498.565, 3041.376], [-449.844, 3059.722], [-432.568, 3089.113]]) {
      const bench = site(x, z, -.116);
      for (const u of [-1.267, 1.267]) k.pavingBlock(bench, k.roof, u, .594, 0, .394, .678);
      for (const d of [-.222, 0, .222]) box(bench, k.bronze, 0, .613, d, 3.472, .102, .183);
    }
    return k.complete();
  },
};
