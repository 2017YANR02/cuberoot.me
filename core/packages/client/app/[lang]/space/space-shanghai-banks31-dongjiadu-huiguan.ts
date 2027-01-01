import { planter, spray } from './space-shanghai-banks31-dongjiadu-planting';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { streetBlock, type StreetBlock } from './space-shanghai-banks31-dongjiadu-zhongshan';
import { between, front, length, planPoint, scaled, sides, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Six-storey river block south of the Huiguan Wharf Street junction.
// The 2010 cadastral drawing supplies only the count and party lines.
// The first horizontal break and the stepped screen follow the 2025
// view from the Gutai driveway. The current occupier is unconfirmed.
const way = 369549487;
const first = 4.827, pitch = 3.947, roof = first + pitch * 5;

function envelope(k: StreetBlock, f: Face, index: number, w: number) {
  const { m } = k;
  const main = index === 2, long = index % 2 === 1;
  const n = long ? 30 : 15;
  sheet(m.door, f, .176, first, -w / 2, w / 2, 0, 0, 0, n, 1);
  sheet(m.glass, f, first, roof, -w / 2, w / 2, 0, 37 * index, 0, 37 * index + n, 5);
  const span = (w - .212) / n;
  for (let j = 0; j <= n; j++) {
    const u = (j - n / 2) * span;
    const fixed = !j || j === n || j % 5 === 0;
    const solid = long && j >= 20 && j % 3 === 0;
    const base = main && Math.abs(u) < 4.95 ? first : .134;
    jamb(m.iron, f, u, base, roof, fixed ? .271 : .133, fixed ? .347 : .162);
    if (fixed) {
      jamb(m.stone, f, u, base, roof, .109, .467, .271);
      panel(m.bronze, u + .061, roof - 2.063, .489, .048, 3.778, f);
    } else if (solid) {
      jamb(m.plant, f, u + .331, first, roof, .602, .201);
    }
    if (j === n || fixed) continue;
    const from = first + (j % 3 === 2 ? pitch : 0);
    const hi = roof - (j % 4 < 2 ? pitch : 0);
    panel(m.stone, u, (from + hi) / 2, .196, .105, hi - from, f);
  }
  for (let j = 0; j < 5; j++) {
    const y = first + pitch * j;
    const thick = (j === 0 || j === 4);
    box(m.iron, 0, y, .112, w, thick ? .568 : .193, .279, f);
    panel(m.stone, 0, y - .153, .274, w, .084, f);
    panel(m.roof, 0, y + .966, .118, w, .078, f);
  }
  box(m.iron, 0, roof - .143, .124, w + .16, .338, .331, f);
}

function entrance(k: StreetBlock, f: Face) {
  const { m } = k;
  const n = 6;
  sheet(m.door, f, .167, first - .582, -4.92, 4.92, .379, 0, 0, n, 1);
  box(m.iron, 0, 4.186, 1.821, 10.681, .381, 3.749, f);
  box(m.stone, 0, 4.391, 1.852, 10.757, .097, 3.832, f);
  for (let i = -3; i <= 3; i++) {
    const u = i * 1.637;
    jamb(m.iron, f, u, .148, 4.039, i % 2 ? .108 : .213, .564, .301);
    if (Math.abs(i) !== 3) {
      m.bronze.strut(f(u, 6.145, .212), f(u, 4.433, 3.044), .053);
      box(m.lamp, u, 3.963, 2.172, .06, .071, 2.439, f);
    }
  }
  box(m.iron, 0, 3.217, .496, 9.935, .16, .15, f);
  for (const side of both) {
    box(m.stone, side * 5.078, 2.098, .576, .523, 4.212, 1.302, f);
    box(m.lamp, side * 5.078, 2.219, 1.246, .096, 1.177, .091, f);
    for (const u of [-3.274, 0, 3.274])
      m.bronze.strut(f(u + .188 * side, 1.098, .636), f(u + .188 * side, 2.116, .636), .056);
  }
  box(m.roof, 0, -.107, 1.598, 11.337, .582, 3.327, f);
  box(m.stone, 0, -.141, 3.449, 11.788, .49, .462, f);
  box(m.bronze, 0, .085, 3.688, 11.341, .044, .032, f);
}

function forecourt(k: StreetBlock, f: Face) {
  const { m } = k;
  k.footing([planPoint(f, -13.453, -.27), planPoint(f, 13.453, -.27), planPoint(f, 13.453, 11.596),
    planPoint(f, -13.453, 12.583)], .016, m.roof);
  box(m.roof, 0, -.192, 3.865, 26.91, .462, 8.207, f);
  top(m.stone, -13.413, 13.413, 7.171, 7.432, .068, f);
  const leaves = new Members(k.g, planter(k.finish, 'River entrance plants'));
  for (const side of both) {
    const e = turn(f, side * 9.351, 4.583, 0);
    box(m.stone, 0, .236, 0, 5.85, .578, 2.565, e);
    box(m.roof, 0, .536, 0, 5.952, .118, 2.638, e);
    top(m.iron, -2.731, 2.731, -1.044, 1.044, .616, e);
    box(m.bronze, 0, .589, 1.053, 4.252, .155, .698, e);
    box(m.lamp, 0, .461, 1.288, 3.833, .036, .046, e);
    for (let j = -3; j <= 3; j++)
      spray(leaves, e, j * .787, .602, -.112 + .211 * Math.sin(j * 3.064 + side), .609,
        .706 + .231 * Math.sin(j * 2.415 + side), 11);
  }
  leaves.flush();
}

export const huiguanSite: ShanghaiSite = {
  key: 'dongjiaduHuiguan', ways: [way],
  build(lots, material, font) {
    const k = streetBlock('Huiguan Wharf Street south frontage', [263, 4445.5], lots, material, font, 0x4e5256);
    const { m } = k;
    const p = k.outline(way);
    // The end of service road 580765488 clips the old west wall by .17 m.
    // Pull that end only behind the turning bay, including the fin returns.
    const inset = 1.319 / length(p[1], p[2]);
    p[0] = between(p[0], p[3], inset);
    p[1] = between(p[1], p[2], inset);
    const f = front(p[2], p[3]), d = length(p[1], p[2]);
    k.footing(p, .213);
    sides(p, (a, b, i, w) => envelope(k, front(a, b), i, w));
    forecourt(k, f);
    entrance(k, f);
    k.slab(scaled(p, 1.018), roof - .144, .294, m.iron);
    k.slab(scaled(p, .962), roof + .124, .127, m.roof);
    const e = turn(f, -.412, -d * .576, 0);
    box(m.plant, 0, roof + 1.555, 0, 18.21, 2.912, d * .615, e);
    box(m.iron, 0, roof + 3.018, 0, 18.449, .186, d * .62, e);
    for (const u of [-5.691, 0, 5.691]) {
      box(m.roof, u, roof + 3.156, 0, 4.778, .238, 22.915, e);
      for (const z of [-7.86, -2.62, 2.62, 7.86])
        top(m.iron, u - 1.998, u + 1.998, z - 2.158, z + 2.158, roof + 3.299, e);
    }
    return k.complete();
  },
};
