import { outline } from './space-shanghai-banks31-dongjiadu-fuxing-lanes';
import { plate, square, streetKey } from './space-shanghai-banks31-dongjiadu-haiqi-court-plan';
import { booth, garage, localPlan, screen, seal } from './space-shanghai-banks31-dongjiadu-haiqi-gate-plan';
import { haiqiTowers } from './space-shanghai-banks31-dongjiadu-haiqi-plan';
import {
  approaches, fenceHeight, fences, frontage, lamps, trees,
} from './space-shanghai-banks31-dongjiadu-haiqi-street-plan';
import { walk } from './space-shanghai-banks31-dongjiadu-paving';
import { blooms } from './space-shanghai-banks31-dongjiadu-planting';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { clears } from './space-shanghai-banks31-planting';
import { front, length, localFace, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box } from './space-shanghai-raffles-one-kit';
import type { Members } from './space-shanghai-tower-members';

// Deep planting alongside the two entrances, with an open sightline
// from the north gate to the curved windows. Inner beds end at the deck.
// https://imgwcs2.soufunimg.com/viewimage/house/2019_07/19/c8a878a0-5d47-426c-afd8-18966d9a7e35/1400x1050.jpg?t=1
const lawns: Plan[] = [
  [
    [-92.725, 3419.053], [-68.035, 3409.363], [-49.227, 3402.093], [-45.914, 3410.481],
    [-63.915, 3416.135], [-72.846, 3421.643], [-69.491, 3438.712], [-68.427, 3445.645],
    [-76.776, 3445.874], [-83.14, 3427.87],
  ],
  [
    [-40.38, 3405.228], [-35.168, 3404.165], [-19.625, 3398.436], [-10.513, 3396.336],
    [-3.38, 3398.542], [-7.553, 3400.47], [-21.727, 3403.082], [-22.82, 3401.221],
    [-32.594, 3404.937], [-32.407, 3407.183], [-39.097, 3409.757],
  ],
  [
    [-38.149, 3396.246], [-18.335, 3388.926], [11.714, 3377.817], [13.035, 3382.522],
    [5.397, 3388.707], [0.711, 3392.16], [-13.428, 3390.113], [-31.996, 3396.558],
  ],
  [
    [14.116, 3377.36], [22.998, 3374.226], [25.944, 3379.492], [21.43, 3381.381],
    [17.625, 3376.815], [15.182, 3378.59],
  ],
  [
    [17.487, 3394.984], [21.733, 3396.516], [22.547, 3408.819], [17.193, 3409.328],
  ],
  [
    [63.723, 3478.349], [68.238, 3479.927], [83.27, 3511.725], [73.318, 3513.904],
    [32.543, 3518.15], [32.675, 3504.413], [55.042, 3505.007], [54.461, 3490.048],
  ],
  [
    [6.623, 3505.098], [22.775, 3505.978], [22.057, 3509.213], [7.281, 3510.069],
  ],
  [
    [5.824, 3515.512], [23.917, 3514.586], [28.427, 3512.368], [28.391, 3518.95],
    [6.174, 3521.427],
  ],
  [
    [-52.172, 3522.355], [-29.914, 3515.369], [-28.385, 3519.13], [-13.914, 3515.74],
    [-6.137, 3514.039], [-3.173, 3518.93], [-5.518, 3522.93], [-50.564, 3527.941],
  ],
  [
    [-21.741, 3511.4], [-5.937, 3505.105], [-4.642, 3509.023], [-14.745, 3510.048],
  ],
  [
    [-73.745, 3455.045], [-69.07, 3454.328], [-63.361, 3472.14], [-59.478, 3483.834],
    [-55.885, 3502.605], [-55.658, 3517.68], [-58.772, 3521.709], [-68.573, 3472.253],
  ],
];

// Horizontal rails behind the street planting.
// https://img1.soufunimg.com/viewimage/agents/2009_07/23/sh/project/1248316278098_000/1400x1050.jpg?t=1
function fence(k: Landscape, alloy: Members, a: Point, b: Point, end: boolean) {
  const f = front(a, b), w = length(a, b), n = Math.ceil(w / 3.606);
  box(k.granite, 0, .085, 0, w + .052, .445, .375, f);
  box(k.paving, 0, .306, 0, w + .072, .079, .482, f);
  for (const y of [.782, 1.193]) box(alloy, 0, y, 0, w + .017, .071, .065, f);
  for (let i = 0; i <= n; i++) {
    const x = w * (.5 - i / n);
    if (i === n && !end) break;
    if (!i || i === n || i % 3 === 0) {
      box(k.granite, x, .558, 0, .336, 1.489, .432, f);
      box(k.paving, x, fenceHeight - .052, 0, .406, .104, .529, f);
    } else {
      box(k.steel, x, .761, 0, .126, .928, .096, f);
    }
    if (i < n)
      for (let j = 1; j <= 3; j++)
        box(k.steel, x - w / n * j / 4, .743, 0, .046, .872, .052, f);
  }
}

// https://imgwcs2.soufunimg.com/viewimage/house/2019_07/19/97e18599-8326-487b-b16b-cbbc0f0b3851/1400x1050.jpg?t=1
function standard({ light, steel }: Landscape, [x, z]: Point) {
  const f = localFace(x, z, .416);
  box(steel, 0, .162, 0, .294, .531, .291, f);
  steel.strut(f(0, .383), f(0, 3.724), .129, 6);
  box(steel, 0, 3.713, 0, .373, .111, .357, f);
  box(light, 0, 4.049, 0, .339, .581, .341, f);
  for (const s of both)
    for (const t of both) steel.strut(f(.162 * s, 3.715, .164 * t), f(.234 * s, 4.365, .231 * t), .041, 4);
  box(steel, 0, 4.374, 0, .621, .121, .616, f);
  box(steel, 0, 4.473, 0, .406, .107, .409, f);
}

function planting(k: Landscape) {
  const paths = approaches.map(outline);
  const walls = haiqiTowers.map(b => k.plan(b.way));
  walls.push(...[plate, localPlan(booth), localPlan(screen),
    square([garage.x, garage.z], garage.w, garage.d)].map(shape => shape.map(k.project)));
  const petals = k.paint('Camellias', 0xc04a55, .009, .771, .107);
  for (const [i, lawn] of lawns.entries()) {
    k.fill(k.lawn, lawn.map(k.project), -.051);
    const xs = lawn.map(p => p[0]), zs = lawn.map(p => p[1]);
    const density = i === 5 ? 3.264 : 2.268;
    const xl = Math.max(...xs), zl = Math.max(...zs);
    for (let z = Math.min(...zs) + .351; z < zl; z += density) {
      for (let x = Math.min(...xs) + .512; x < xl; x += density) {
        const u = x + .716 * Math.sin(z * .843);
        const v = z + .346 * Math.cos(x * 3.672);
        const p: Point = [u, v];
        if (clears(p, lawn, 0)) continue;
        const r = density * (.534 + .114 * Math.cos(u * 4.12));
        const h = .472 + .193 * Math.sin(v * 3.817);
        if (paths.some(path => !clears(p, path, r * 1.16)) || length(p, seal) < 1.16) continue;
        const [a, b] = k.project(p);
        if (!k.clear([a, b], r * 1.16) || walls.some(w => !clears([a, b], w, r * 1.27 + .345))) continue;
        k.crown(k.hedge, a, h * .536 - .041, b, r, h);
        if (i === 6 || i === 2 && Math.sin(u + v) > .572) blooms(petals, a, b, h - .425, r, u - v);
      }
    }
  }
  for (const [x, z, h] of trees) k.tree(k.project([x, z]), h, -.075);
}

export const haiqiStreet: ShanghaiSite = {
  key: streetKey, ways: [], requires: haiqiTowers.map(b => b.way),
  build(lots, material, _font, roads) {
    const k = landscape('Haiqi streets', [0, 3460], 0, lots, material, roads);
    const alloy = k.paint('Polished rails', 0xacb8b5, .59, .326, .071);
    k.pad(k.granite, frontage.map(k.project), -.084);
    for (const lane of approaches) walk(k, lane);
    for (const line of fences)
      for (let j = 1; j < line.length; j++)
        fence(k, alloy, k.project(line[j - 1]), k.project(line[j]), j === line.length - 1);
    for (const p of lamps) standard(k, k.project(p));
    planting(k);
    return k.build();
  },
};
