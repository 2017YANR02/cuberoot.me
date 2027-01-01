import { carRow } from './space-shanghai-banks31-laobaidu-cars';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import { at, both, edge, frame, yanlordKit, type YanlordKit } from './space-shanghai-banks31-laobaidu-yanlord-kit';
import { yanlord } from './space-shanghai-banks31-laobaidu-yanlord-plan';
import { block, length, scaled, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

const { anchor, square, requires, cars, beds, eastBed } = yanlord;

function marks(k: YanlordKit) {
  const { box, stone, red, ivory, enamel } = k;
  const plaza: Plan = [
    [-44.324, 60.623], [-43.639, 29.077], [-33.223, 6.337], [60.593, 6.337],
    [63.441, 34.001], [61.632, 68.419], [58.783, 74.926], [66.847, 74.926],
    [63.252, 86.626], [49.196, 86.626], [30.116, 113.974], [-51.972, 113.974],
    [-51.972, 92.725], [-65.419, 88.733], [-56.016, 64.415],
  ];
  k.slab(stone, plaza, -.378, .016);
  for (const [x, z, count] of [[-41.893, 92.639, 4], [-27.144, 93.064, 3], [1.124, 69.432, 4], [34.113, 69.166, 5]]) {
    for (let j = 0; j <= count; j++) {
      const u = x + 2.91 * j;
      box(ivory, frame, u, .016, z, .087, .025, 5.489);
      if (j === count) continue;
      box(ivory, frame, u + 1.456, .016, z + 2.722, 2.813, .021, .088);
      box(enamel, frame, u + 1.454, .016, z + (z > 80 ? 1.998 : -1.998), 1.766, .126, .182);
    }
  }
  for (let j = 0; j < 7; j++) {
    const u = -54.498 + 16.813 * j;
    box(red, frame, u, .014, 78.278, .232, .016, 19.647);
  }
  for (const d of [67.424, 74.193, 85.688]) box(red, frame, -1.848, .016, d, 100.842, .017, .293);
  for (let j = 0; j < 16; j++) box(red, frame, 56.422, .016, 14.381 + 3.176 * j, 7.841, .017, .174);
}

function bedsAndTrees(k: YanlordKit) {
  const { slab, box, stone, paint, hedge, light, charcoal } = k;
  const [a, b, c, d] = eastBed;
  const east: Plan = [[a, b], [c, b], [c, d], [a, d]];
  for (const plan of [...beds, east]) {
    const centre = plan.reduce(([x, z], [u, v]) => [x + u / plan.length, z + v / plan.length], [0, 0]);
    slab(stone, plan, -.368, .519);
    slab(paint, plan, .517, .658);
    slab(hedge, scaled(plan, .952, centre), .657, .824);
    slab(hedge, scaled(plan, .858, centre), .821, 1.045);
    for (let j = 0; j < plan.length; j += 2) {
      const p = plan[j], q = plan[(j + 1) % plan.length];
      const f = edge(p, q);
      if (length(p, q) < 4.61) continue;
      for (const s of both) {
        box(charcoal, f, s * .706, .533, 0, .093, .232, .411);
        box(k.ivory, f, 0, .733, .098 * s, 2.181, .079, .154);
      }
    }
  }
  const tree = courtyardTrees(k.site, 'Pocket garden trees', 0x4a6134, .021, .682);
  const points = [[-46.354, 71.183], [-38.668, 75.402], [-31.113, 73.183], [-22.065, 72.772],
    [-4.247, 80.377], [7.808, 82.831], [-41.42, 39.1], [-43.647, 50.247],
    [-72.464, 116.297], [-63.61, 103.86], [-58.223, 114.483], [-65.657, 121.287],
    [24.967, 91.269], [32.016, 90.631]];
  points.forEach(([u, v], i) => tree([...frame(u, .831, v), 2.056 + .483 * Math.cos(i), 6.58 + 1.653 * Math.sin(i * 2.72),
    3.094, 2.847, 3.142 * i, i % 3 ? 1 : 2, 52811 + i]));
  for (const [u, v] of [[-27.09, 76.501], [8.216, 85.577], [32.174, 92.634], [-56.435, 116.644]]) {
    const f = at(u, v);
    charcoal.strut(f(0, .512, 0), f(0, 3.657, 0), .124, 7);
    box(light, f, 0, 3.654, 0, .323, .463, .322);
    box(charcoal, f, 0, 4.107, 0, .462, .078, .46);
  }
}

export const yanlordSquare: ShanghaiSite = {
  key: square, ways: [], requires,
  build(lots, material) {
    const k = yanlordKit(block('Yanlord Plaza Garden', anchor, lots, material));
    marks(k);
    bedsAndTrees(k);
    carRow(k, cars);
    return k.done();
  },
};
