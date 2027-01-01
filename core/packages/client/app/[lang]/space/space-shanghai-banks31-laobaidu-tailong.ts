import { gardenKit, type GardenKit } from './space-shanghai-banks31-laobaidu-tailong-kit';
import { tailongGarden } from './space-shanghai-banks31-laobaidu-tailong-plan';
import { plaza } from './space-shanghai-banks31-laobaidu-tailong-plaza';
import { southRoof } from './space-shanghai-banks31-laobaidu-tailong-roof';
import { between, block, front, length, planPoint, sides, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

// The saw-tooth wall hides a lower court. It is not another office.
// https://static.zhoudaosh.com/files/himages/2022/20220422/dc147f485f53215371f504a9984ba518.jpg
const { key, way, host, steps, anchor } = tailongGarden;
const [a, b] = steps.slice(1, 3), run = length(a, b);
const c = (b[0] - a[0]) / run, s = (b[1] - a[1]) / run;
const depth = ([x, z]: Point) => (x - a[0]) * s - (z - a[1]) * c;

// Successive offsets of the edge parallel to the public cycleway.
// The inward side retains every surveyed return, all the way to the coping.
function terrace(offset: number) {
  if (offset === 0) return steps;
  const cut = (j: number, k: number) => between(steps[j], steps[k], offset / depth(steps[k]));
  return [steps[0], cut(1, 0), cut(2, 3), ...steps.slice(3)];
}

function retainingWalls(k: GardenKit) {
  const { frame, box, bed, granite, slab, cream, reveal, leaves, grass, red, light, shrub, tree } = k;
  // The existing path and bank door use the same street datum. Step the
  // bank down towards the cycleway and leave the internal passage level.
  for (const [i, [edge, y, top]] of [
    [0, -.373, 1.052], [1.183, 1.052, 2.134], [2.527, 2.134, 3.715],
  ].entries()) {
    const course = terrace(edge), cap = top - (i === 2 ? .126 : .014);
    bed(granite, course, y, cap);
    bed(i === 2 ? grass : leaves, course, cap, top);
    sides(course, (p, q, j, span) => {
      const f = front(planPoint(frame, ...p), planPoint(frame, ...q));
      const bottom = Math.max(.048, y);
      const n = Math.max(2, Math.round(span / 1.089));
      for (let u = 1; u < n; u++) {
        const x = span * (u / n - .5);
        sheet(reveal, f, bottom, cap, x - .009, x + .009, .012);
      }
      for (const v of [.568, 1.053, 1.546, 2.134, 2.616, 3.106]) {
        if (v >= bottom && v + .013 < cap) sheet(reveal, f, v, v + .013, -span / 2, span / 2, .014);
      }
      if (i === 2) {
        box(cream, f, 0, cap - .03, -.076, span + .046, .197, .282);
        if (j > 0) {
          box(reveal, f, 0, cap - .181, -.019, span, .101, .099);
          if (span < 17) box(light, f, 0, cap - .157, .034, span - .436, .021, .022);
        }
      } else if (Math.abs(depth(p) - edge) < .01 && Math.abs(depth(q) - edge) < .01) {
        box(slab, f, 0, cap - .129, -.076, span + .046, .197, .282);
      }
      if (i === 0) {
        box(reveal, f, 0, .04, .012, span, .112, .049);
        for (let j = 0; j < Math.floor(span / 4.567); j++) {
          const x = span * ((j + .5) / Math.floor(span / 4.567) - .5);
          box(reveal, f, x, .292, .032, .466, .109, .067);
          box(light, f, x, .313, .065, .386, .042, .034);
        }
      }
    });
  }

  const river = front(planPoint(frame, ...b), planPoint(frame, ...a));
  box(slab, river, 0, -.368, 1.719, run + 4.4, .402, 3.536);
  for (let i = 0; i <= 54; i++) {
    box(reveal, river, (i / 54 - .5) * (run + 4.4), .034, 1.719, .014, .006, 3.49);
  }
  for (const gap of [.677, 2.46, 3.425]) box(cream, river, 0, .033, gap, run + 4.4, .016, .118);
  // Narrow grass seam and pale kerbs beside the existing East Bank path.
  const half = run / 2 + 2.2, verge = (u: number) => 5.247 + .029 * u;
  const a0 = planPoint(river, -half, verge(-half)), b0 = planPoint(river, half, verge(half));
  const points = [a0, b0, planPoint(river, half, 3.488), planPoint(river, -half, 3.488)];
  k.site.g.extrude({ points }, -.36, .426, grass.material);
  box(cream, river, 0, .062, 3.576, 2 * half, .049, .151);
  box(cream, front(a0, b0), 0, .062, 0, length(a0, b0), .049, .151);
  for (let i = -9; i <= 9; i++) {
    const u = i * 3.323, d = (3.576 + verge(u)) / 2;
    box(slab, river, u, .065, d, .268, .039, verge(u) - 3.644);
    box(reveal, river, u, .091, d, .153, .046, .419);
    box(light, river, u, .133, d, .089, .023, .379);
  }
  for (const [i, [v, height]] of [[.592, 1.052], [1.807, 2.134], [3.08, 3.715]].entries()) {
    for (let j = 0; j < 76; j++) {
      const x = (j / 75 - .5) * (run - .175);
      const h = .214 + .059 * Math.cos(j * 5.639 + i);
      shrub(i === 1 ? grass : leaves, river, x, height + .117, -v, .637, h, .452);
      if (i === 2 && j % 14 < 7) shrub(j % 9 ? red : leaves, river, x, height + .238 + .07 * Math.sin(j),
        -v - .486 - .116 * Math.cos(j * .64), .574, .154 + .057 * Math.cos(j), .427);
    }
  }
  // The trees occupy the deep triangular beds, set back from the lip.
  // Their trunks are within the original wall footprint.
  const crowns = [[4.3, 10.1], [7.9, 6.8], [20.4, 7.11], [32.2, 8.57], [46.1, 9.21], [56.9, 7.598], [58.32, 11.404]];
  for (const [i, [u, d]] of crowns.entries()) {
    const x = u - run / 2;
    for (let j = 0; j < 24; j++) {
      const p = j * 2.4 + 1.274 * i, r = .322 * Math.sqrt(j);
      const offset = Math.cos(p) * r, z = Math.sin(p) * r;
      const blossom = Math.cos(p - i) < -.25 && j < 19;
      shrub(blossom ? red : j % 4 ? leaves : grass, river, x + 1.213 * offset, 3.83 + .042 * Math.cos(j), -d + z,
        .634, .286 + .154 * Math.cos(j * 3.965 + i), .536);
    }
    const scale = [.61, 1.198, .83, 1.023, .67, 1.211, .8][i];
    tree([...river(x, 3.692, -d), 2.45 * scale, 3.719 * scale,
      2.136 * scale, 1.776 * scale, i * 1.613, i % 3 ? 2 : 8, 43877 + i]);
  }
}

export const laobaiduTailongGarden: ShanghaiSite = {
  key, ways: [way], requires: [host],
  build(lots, material, font) {
    const site = block('Tailong sunken courtyard', anchor, lots, material);
    const k = gardenKit(site), plan = site.outline(way);
    const bank = lots.get(host)!.points;
    if (plan.length !== steps.length || plan.some((p, i) => length(p, planPoint(k.frame, ...steps[i])) > .08)
      || length(anchor, bank[0]) > .062 || length(bank[1], [845.8, 3702.8]) > .064)
      throw Error('Recheck the Tailong Bank podium and court');
    retainingWalls(k);
    plaza(k);
    southRoof(k, font);
    return k.done();
  },
};
