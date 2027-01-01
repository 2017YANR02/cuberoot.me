import { front, length, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { footing, ground, signs, yard } from './space-shanghai-banks31-jiangnan-kit';
import { bedding } from './space-shanghai-garden';
import { broadleaf, foliage } from './space-shanghai-banks31-jiangnan-foliage';

// David Chipperfield Architects' elevations give 48 bays on the river
// face and 46 on the plaza. Align the grid to the *surveyed* footprint.
// The single set of height marks is shared by all four elevations.
// https://www.gooood.cn/dingbo-expo-riverside-by-david-chipperfield-architects.htm
type Side = 'river' | 'plaza' | 'inland' | 'south';
type Opening = [floor: number, first: number, count: number];
const atria: Record<Side, Opening[]> = {
  river: [[2, 30, 10]],
  plaza: [[0, 26, 20]],
  inland: [[0, 0, 10]],
  south: [[1, 30, 12], [4, 11, 16], [9, 7, 8]],
};
const levels = [0, 5.78, 11.29, 16.81, 23.13, 27.64, 32.15, 36.68, 41.21, 46.59, 51.1,
  55.62, 60.14, 64.65, 69.15, 79.85].map(h => h + ground);
const tiers = [
  [0, 48, 0, 46, 0, 4],
  [14, 47, 1, 40, 4, 9],
  [25, 46, 2, 34, 9, 15],
] as const;

export const dingbo: ShanghaiSite = {
  key: 'bansongDingbo', ways: [1467986572],
  build(lots, material) {
    const { axes, outline, paint, box, g } = yard('Dingbo Expo Riverside', [-593, 5733], lots, material);
    const [riverCorner, ne, sw, south] = outline(1467986572);
    const { build } = axes(sw, ne);
    const dx = Math.min(length(sw, ne), length(south, riverCorner)) / 48;
    const dz = Math.min(length(sw, south), length(ne, riverCorner)) / 46;
    const clay = paint('Glazed terracotta', 0x864b3e, .217, .38, .152, 'cladding');
    const ribs = paint('Umber reveals', 0x54332f, .197, .487, .098);
    const glaze = paint('Bronze highlights', 0xa56649, .291, .313, .157);
    const frame = paint('Bronze mullions', 0x383332, .473, .363, .088);
    const sky = paint('Double glazing', 0x647e8f, .379, .196, .046, 'glass');
    const reflection = paint('Warm glass', 0x86706a, .331, .211, .079, 'glass');
    const lobby = paint('Atrium glazing', 0x284454, .297, .192, .032, 'glass');
    const lamps = paint('Recessed lighting', 0xffdb9e, .061, .35, 1.461);
    const stone = paint('Plaza stone', 0xc7c3ba, .074, .767, .111, 'square');
    const granite = paint('Roof pavers', 0x939594, .134, .733, .098, 'terrace');
    const dark = paint('Evergreen', 0x395b3d, .013, .857, .15);
    const leaf = paint('Green terrace', foliage.sun, .011, .936, foliage.light);
    const wood = paint('Forecourt bark', 0x4e4239, .012, .904, .019);
    bedding(dark.material);

    // Each deep, paired ceramic fin has a recessed centre, differently
    // coloured returns, and two narrow edges lit in a grazing view.
    const fin = (f: Face, x: number, low: number, high: number, broad: boolean) => {
      const w = broad ? .239 : .126, d = broad ? .707 : .459;
      const chord = (m: Members, a: number, b: number, u: number, v: number) =>
        m.quad(f(x + b, low, v), f(x + b, high, v), f(x + a, high, u), f(x + a, low, u),
          0, 0, Math.hypot(b - a, v - u), high - low);
      chord(ribs, -w, -w, .03, d);
      chord(clay, -w, w, d - .064, d - .064);
      chord(ribs, w, w, d, .03);
      for (const s of signs) chord(glaze, w * s - .036, w * s + .036, d, d);
      frame.quad(f(x - w, high, .019), f(x - w, high, d), f(x + w, high, d), f(x + w, high, .019));
    };

    const entry = (f: Face, x: number, w: number) => {
      box(frame, x, 4.166, 1.514, w + .681, .256, 3.062, f);
      box(glaze, x, 4.292, 3.061, w + .687, .202, .218, f);
      box(lamps, x, 4.003, 2.77, w - .344, .092, .097, f);
      for (const s of signs) {
        box(clay, x + s * (w / 2 + .158), 2.143, .697, .317, 4.102, 1.424, f);
        box(glaze, x + s * (w / 2 + .15), 2.161, 1.403, .374, 4.029, .088, f);
      }
      box(granite, x, .176, 1.281, w + 1.671, .154, 2.578, f);
      const bay = w / 6;
      for (let i = 0; i <= 6; i++) {
        const u = x - w / 2 + i * bay;
        box(frame, u, 2.008, .212, .105, 3.765, .291, f);
        if (i === 6) continue;
        box(glaze, u + bay / 2, 1.385, .317, bay - .067, .106, .105, f);
        box(frame, u + bay / 2, 3.284, .318, bay - .067, .119, .108, f);
        box(glaze, u + (i % 2 ? .18 : .82) * bay, 1.529, .473, .067, .967, .097, f);
      }
    };

    function facade(f: Face, width: number, bays: number, lo: number, hi: number, side: Side) {
      const pitch = width / bays, left = -width / 2, right = width / 2;
      const low = lo ? levels[lo] : -.092, high = levels[hi];
      const at = (n: number) => left + pitch * n;
      const openings = atria[side].filter(([floor]) => floor >= lo && floor < hi);
      const doors = lo === 0 ? side === 'plaza' ? [30, 36] : side === 'inland' ? [2, 8] :
        side === 'river' ? [19, 25] : [9, 15] : null;
      sheet(ribs, f, low, high, left, right, 0, 0, 0, width, high - low);
      // Windows reflect lighter stone and dark glazing in long patches.
      // The double-height atria replace two normal spandrel rows.
      for (let level = lo; level < hi; level++) {
        const sill = levels[level], top = levels[level + 1];
        const head = sill + (level === 0 ? 4.26 : level < 4 ? 3.856 : 2.912);
        const edit = openings.find(([floor]) => floor === level || floor + 1 === level);
        const runs = edit ? [[0, edit[1]], [edit[1] + edit[2], bays]] : [[0, bays]];
        for (const [first, last] of runs) {
          if (first === last) continue;
          const start = at(first), end = at(last), u = (start + end) / 2, w = end - start;
          // Whole sections for the return bands, one pane per bay for
          // variable reflections. Avoid hidden inner shells on the roof.
          sheet(clay, f, head, top, start, end, .093, first, 0, last, top - head);
          sheet(frame, f, head - .484, head - .416, start, end, .128);
          if (level !== hi - 1)
            box(glaze, u, top - .068, .362, w, .126, .885, f);
          else if (hi === 15)
            for (let j = 1; j < 8; j++)
              sheet(ribs, f, head + j * .889, head + j * .889 + .043, start, end, .127);
          for (let j = first; j < last; j++) {
            const pane = !level ? lobby : (j * 13 + level * 3 + first + Math.floor(j / 7)) % 19 < 4 ?
              reflection : sky;
            sheet(pane, f, sill, head, at(j), at(j + 1), .067, j, level, j + 1, level + 1);
          }
        }
      }
      for (const [first, i, n] of openings) {
        const top = levels[first + 1] + (first < 3 ? 3.856 : 2.912), end = levels[first + 2];
        sheet(lobby, f, levels[first], top, at(i), at(i + n), .065, i, first, i + n, first + 2);
        sheet(clay, f, top, end, at(i), at(i + n), .092, i, 0, i + n, end - top);
        box(frame, at(i + n / 2), top - .073, .164, n * pitch, .166, .26, f);
        for (let j = i + 1; j < i + n; j += 2)
          sheet(frame, f, levels[first], top, at(j) - .047, at(j) + .047, .143);
      }
      // Keep the public doors unobstructed. Only the alternating blades
      // disappear across the two-storey glass bays.
      for (let j = 0; j <= bays; j++) {
        const x = at(j);
        const start = doors && j > doors[0] && j < doors[1] ? 4.343 : low;
        const cut = openings.find(([, a, n]) => j > a && j < a + n && (j - a) % 2);
        if (!cut) fin(f, x, start, high + .103, !(j % 2));
        else {
          if (start < levels[cut[0]] - .323) fin(f, x, start, levels[cut[0]], false);
          const end = levels[cut[0] + 1] + (cut[0] < 3 ? 3.856 : 2.912);
          fin(f, x, end, high + .103, false);
        }
      }
      if (doors) entry(f, at((doors[0] + doors[1]) / 2), (doors[1] - doors[0]) * pitch - .56);
    }

    function island(x: number, z: number, a: number, b: number, y: number, j: number, tree: boolean) {
      const ring = (i: number, h: number, size: number): Vec3 => {
        const v = i * Math.PI / 6, r = 1 + .091 * Math.sin(3 * v + j);
        return [x + a * size * r * Math.sin(v), y + h, z + b * size * r * Math.cos(v)];
      };
      for (let i = 0; i < 12; i++) {
        const top = ring(i, .362, .897), next = ring(i + 1, .362, .897);
        dark.quad(ring(i, .014, 1), ring(i + 1, .014, 1), next, top);
        dark.triangle([x, y + .675, z], top, next);
      }
      if (!tree) return;
      const large = y < 1, h = (large ? 5.706 : 3.012) + .274 * (j % 4);
      const r = Math.min(a, b) * (large ? .814 : .965);
      broadleaf(g, wood, leaf.material, [x, y + .598, z], h, r);
    }

    function terrace(x0: number, x1: number, z0: number, z1: number, y: number, level: number) {
      const w = x1 - x0, d = z1 - z0, x = (x0 + x1) / 2, z = (z0 + z1) / 2;
      box(granite, x, y - .188, z, w + .317, .411, d + .317);
      for (const s of signs) {
        const xe = x + s * w / 2, ze = z + s * d / 2;
        box(glaze, x, y + .106, ze, w + .118, .279, .317);
        box(glaze, xe, y + .106, z, .317, .279, d - .317);
        if (level === 15) continue;
        box(frame, x, y + 1.065, ze, w, .093, .104);
        box(frame, xe, y + 1.065, z, .104, .093, d);
        for (let i = 0; i < w - 1; i += 3.583)
          box(frame, x0 + .547 + i, y + .579, ze, .06, .873, .073);
        for (let i = 0; i < d - 1; i += 3.582)
          box(frame, xe, y + .579, z0 + i + .563, .065, .871, .078);
      }
      if (level === 15) {
        box(granite, x, y + .732, z, w - 6.71, 1.531, d - 6.87);
        box(frame, x, y + 1.577, z, w - 9.228, .197, d - 9.684);
        for (let i = -1; i <= 1; i++) for (let k = -3; k <= 3; k++) {
          box(granite, x + i * 8.631, y + 2.026, z + k * 6.694, 6.66, .886, 4.17);
          box(ribs, x + i * 8.631, y + 2.517, z + k * 6.694, 5.88, .117, 3.414);
        }
        return;
      }
      const n = level === 4 ? 10 : 8;
      for (let i = 0; i < n; i++) {
        const v = z0 + 5.76 + (d - 11.28) * i / (n - 1);
        const u = x0 + (level === 4 ? 10.884 : 8.012) + 2.373 * Math.sin(i * 1.513);
        island(u, v, 4.74, 2.42, y, i + level, i % 3 !== 1);
        if (i % 2 && level === 4) island(u + 6.17, v - 2.23, 2.54, 3.53, y, i + 3, false);
      }
      for (let i = 0; i < 6; i++) {
        const u = x0 + w * .334 + w * .108 * i;
        island(u, z1 - 5.398 + 1.027 * Math.cos(i * .953), 3.056, 2.478, y, i, i % 2 === 0);
      }
    }

    for (const [i, j, a, b, lo, hi] of tiers) {
      const u = i * dx + .762, v = j * dx - .762, r = a * dz + .762, s = b * dz - .762;
      const nw: Point = [u, r], ne: Point = [v, r], se: Point = [v, s], sw: Point = [u, s];
      facade(front(se, sw), v - u, j - i, lo, hi, 'river');
      facade(front(ne, se), s - r, b - a, lo, hi, 'plaza');
      facade(front(nw, ne), v - u, j - i, lo, hi, 'inland');
      facade(front(sw, nw), s - r, b - a, lo, hi, 'south');
      terrace(u, v, r, s, levels[hi], hi);
    }

    // Keep the public court open towards the museum. Green terraces and
    // curved stone-edged beds face the river, as in the published plan.
    const plaza: Plan = [[-24.31, -11.64], [83.57, -16.54], [89.128, -4.42],
      [90.31, 117.31], [83.41, 121.74], [-8.688, 120.47], [-13.448, 102.46]];
    g.extrude({ points: plaza }, footing, -.024 - footing, stone.material);
    for (let j = 0; j < 5; j++) {
      const z = 88.2 + j * 6.62;
      box(granite, 39.56, -.007, z, 98.18, .051, .261);
    }
    for (const x of [-5.92, 17.17, 24.49, 55.26, 73.97, 82.11]) {
      island(x, 103.67 + 4.082 * Math.cos(x), 4.38, 7.243, -.041, Math.floor(x), true);
      box(lamps, x, .296, 114.19, .177, .497, .17);
      box(frame, x, .104, 114.19, .236, .252, .235);
    }
    for (const x of [9.47, 29.68, 50.29, 69.14])
      box(glaze, x, .116, 89.21, .218, .257, .181);
    for (let j = 0; j < 7; j++) island(-11.61, 3.81 + j * 12.672, 2.977, 4.941, -.034, j + 3, true);
    return build();
  },
};
