import { localFace, type Plan, type Point } from './space-shanghai-block';
import { arc, choir, floor, francisKit, indexes, pi, ring, signs, south, type Workshop } from './space-shanghai-bund-francis-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// St Francis Xavier, inside the southern entrance. The four small columns
// and the lozenge pattern on the doors follow fig. 3.15 of Shanghai's
// modern church architecture survey (上海市近代教会建筑历史初探, p.43).
// The register confirms a square door with the arched light ABOVE it.
// https://www.meet-in-shanghai.net/cn/shanghai-cultural-relics-protection-unit/dongjiadu-catholic-church-616977/
// Return profiles, hardware and the continuation of the carving onto the
// inner faces are estimates fitted to entrance() and gallery().
const inside = localFace(0, south, pi);

function fanlight({ m, band, box }: Workshop) {
  // Preserve the existing single pane, its 16 arch chords and clear view
  // through the centre. Only the perimeter gets a bevel on the choir side.
  const edge = (d: number): Plan => [
    [-1.41 - d, 5.84], ...arc(0, 7.018, 1.41 + d, .391 + d), [1.41 + d, 5.84],
  ];
  const rim = edge(-.062), pane = edge(-.018);
  for (let i = 0; i + 1 < rim.length; ++i) {
    m.glass.quad(inside(...rim[i], .343), inside(...rim[i + 1], .343),
      inside(...pane[i + 1], .371), inside(...pane[i], .371));
  }
  band(m.dark, inside, edge(-.038), edge(.014), .348, .067);
  band(m.wood, inside, edge(-.051), edge(-.022), .398, .039);
  band(m.grey, inside, edge(-.009), edge(.169), .657, .061);
  band(m.trim, inside, edge(.016), edge(.079), .704, .065);
  band(m.trim, inside, edge(.142), edge(.201), .664, .083);
  for (const s of signs) {
    box(m.trim, s * 1.501, 7.006, .73, .263, .087, .126, inside);
    box(m.grey, s * 1.501, 6.935, .704, .229, .064, .125, inside);
  }
  box(m.grey, 0, 5.764, .58, 3.319, .138, .525, inside);
  box(m.trim, 0, 5.836, .619, 3.416, .049, .527, inside);
  box(m.wood, 0, 5.882, .392, 2.732, .069, .105, inside);
  for (const y of [6.247, 6.951]) {
    box(m.dark, 0, y, .357, 2.758, .046, .068, inside);
    box(m.wood, 0, y + .014, .388, 2.726, .019, .027, inside);
  }
  for (let j = -5; j <= 5; ++j) {
    const x = .248 * j;
    const head = 7.018 + .391 * Math.sqrt(1 - (x / 1.41) ** 2);
    box(m.wood, x, (head + 5.86) / 2, .353, .033, head - 5.86, .049, inside);
    for (const y of [6.247, 6.951]) {
      box(m.bronze, x, y, .404, .043, .057, .028, inside);
    }
  }
}

function leaf(k: Workshop, side: number) {
  const { box, m, band } = k;
  // The two open leaves run along Z. The exposed panel is .1055 m proud
  // of the leaf axis. Keep the raised moulding behind the current handles.
  const f = localFace(side * 1.257, south - 1.027, side * pi / 2);
  const w = (1.244 - .125) / 2, h = (4.221 - .137) / 5;
  for (const hand of signs) for (const row of indexes(5)) {
    const x = hand * w / 2, y = floor + 4.221 / 2 + (row - 2) * h;
    // Do not emboss the two panels crossed by the existing hinge straps.
    if (hand === side && (row === 0 || row === 4)) continue;
    const lozenge = (d: number): Plan => [
      [x, y - .282 + d], [x + .154 - d, y - .065], [x + .154 - d, y + .065],
      [x, y + .282 - d], [x - .154 + d, y + .065], [x - .154 + d, y - .065],
    ];
    // Two pitched facets share an arris. Their tails are embedded in the
    // walnut panel so each relief remains attached after export.
    const outside = lozenge(0), centre = lozenge(.019), inner = lozenge(.042);
    for (const i of indexes(6)) {
      const j = (i + 1) % 6;
      const a = f(...centre[i], .132), b = f(...centre[j], .132);
      m.wood.quad(f(...outside[i], .103), f(...outside[j], .103), b, a);
      m.dark.quad(a, b, f(...inner[j], .104), f(...inner[i], .104));
    }
    band(m.wood, f, ring(x, y, .077, 12), ring(x, y, .053, 12), .102, .022, true);
    for (const s of signs) {
      // A pair of tapered cuts joins the round centre to the two points.
      const cut: Point = [x, y + s * .179];
      const p = f(x, y + s * .118, .126);
      const a = f(x + s * .039, y + s * .061, .104);
      const b = f(x - s * .039, y + s * .061, .104);
      m.wood.triangle(a, f(...cut, .104), p);
      m.wood.triangle(p, f(...cut, .104), b);
      m.dark.triangle(a, p, b);
    }
  }
  for (const y of [floor + .47, floor + 3.741]) {
    for (const dx of [.341, .443, .549]) {
      k.panel(m.bronze, f, ring(side * dx, y, .017, 8), .116, .015);
    }
    const u = side * .598;
    box(m.bronze, u, y, .086, .043, .294, .093, f);
    for (const s of signs) box(m.bronze, u, y + s * .114, .107, .059, .043, .066, f);
  }
  const lock = -side * .532;
  for (const s of signs) {
    const y = floor + 1.134 + s * .096;
    box(m.bronze, lock, y, .155, .064, .036, .084, f);
    for (const dx of signs) k.panel(m.bronze, f, ring(lock + dx * .031, y + s * .027, .01, 6), .124, .011);
  }
}

function threshold({ m, box }: Workshop) {
  // The masonry returns terminate on the two sides of the clear opening.
  for (const side of signs) {
    const x = side * 1.458;
    box(m.grey, x, 2.502, .721, .254, 4.271, .121, inside);
    box(m.trim, x + side * .073, 2.55, .78, .067, 4.16, .081, inside);
    box(m.trim, x, .553, .762, .299, .374, .186, inside);
    box(m.grey, x, .764, .751, .327, .078, .208, inside);
    box(m.trim, x, 4.524, .764, .317, .132, .204, inside);
    box(m.dark, side * 1.34, 2.496, .637, .062, 4.218, .167, inside);
  }
  box(m.dark, 0, 4.632, .643, 2.743, .093, .173, inside);
  box(m.grey, 0, 4.729, .691, 3.196, .167, .208, inside);
  box(m.trim, 0, 4.852, .717, 3.299, .087, .23, inside);
  box(m.trim, 0, 4.917, .757, 3.367, .061, .246, inside);
}

function supports({ shaft, m, box }: Workshop) {
  // Match the ten-sided shafts carrying the gallery. The broadest new
  // ring is narrower than the existing .438 m radius bases.
  for (const side of signs) for (const z of [17.974, 21.272]) {
    const x = side * 2.45;
    shaft(m.grey, x, z, [[.42, .535], [.431, .563], [.402, .603], [.37, .623], [.36, .649]], 10);
    shaft(m.trim, x, z, [[.332, .757], [.366, .773], [.354, .815], [.329, .842]], 10);
    shaft(m.grey, x, z, [[.242, 4.294], [.262, 4.316], [.269, 4.347], [.234, 4.372]], 10);
    shaft(m.trim, x, z, [[.234, 4.389], [.295, 4.425], [.322, 4.482], [.305, 4.508]], 10);
    shaft(m.grey, x, z, [[.317, 4.612], [.359, 4.632], [.382, 4.666], [.4, 4.756]], 10);
    box(m.trim, x, 4.759, z, .855, .071, .859);
    box(m.grey, x, choir - .436, z, .953, .063, .948);
    // Folded ribs follow the taper of the upper neck.
    for (const i of indexes(10)) {
      const a = (i + .5) * pi / 5;
      const at = (r: number, y: number, t = 0): Vec3 =>
        [x + r * Math.cos(a + t), y, z + r * Math.sin(a + t)];
      const top = at(.418, 4.738), low = at(.318, 4.577), ridge = at(.392, 4.658);
      const l = at(.354, 4.674, -.171), r = at(.354, 4.674, .171);
      m.trim.triangle(low, l, ridge);
      m.trim.triangle(l, top, ridge);
      m.trim.triangle(top, r, ridge);
      m.trim.triangle(r, low, ridge);
    }
  }
}

function fontEdges({ m, shaft }: Workshop) {
  // Refine the existing west font in seating(), seen from the open door.
  // https://4travel.jp/os_shisetsu_tips/12099915
  // Match all twelve flats. Only the contact line at the inside of the
  // bowl is glazed, leaving the original water surface unobstructed.
  const x = -1.867, z = 18.787;
  const turn = (batch: typeof m.bronze, profile: Plan) =>
    shaft(batch, x, z, profile.map(([r, h]): Point => [r, floor + h]), 12);
  turn(m.glass, [[.358, .959], [.346, .953], [.336, .951]]);
  turn(m.bronze, [[.447, .913], [.463, .924], [.474, .936], [.474, .943], [.465, .946]]);
  turn(m.bronze, [[.465, .978], [.477, .984], [.476, .994], [.458, 1.001]]);
  turn(m.grey, [[.18, .702], [.226, .698], [.264, .727], [.272, .756], [.254, .764]]);
  turn(m.bronze, [[.144, .616], [.167, .632], [.166, .65], [.142, .661]]);
  turn(m.grey, [[.196, .179], [.234, .178], [.224, .214], [.199, .238]]);
  turn(m.grey, [[.348, .071], [.374, .081], [.371, .105], [.319, .117]]);
  for (const i of indexes(12)) {
    const t = (i + .5) * pi / 6;
    const at = (r: number, h: number, angle = 0): Vec3 =>
      [x + r * Math.cos(t + angle), floor + h, z + r * Math.sin(t + angle)];
    // Faceted flutes run into the lower and upper mouldings.
    const a = at(.198, .224), b = at(.149, .628), c = at(.192, .399);
    const left = at(.175, .39, -.157), right = at(.175, .39, .157);
    m.grey.triangle(a, left, c);
    m.grey.triangle(left, b, c);
    m.grey.triangle(b, right, c);
    m.grey.triangle(right, a, c);
  }
}

export const dongjiaduNarthex: ShanghaiSite = {
  key: 'dongjiaduNarthex', ways: [], requires: [206159773],
  build(lots, material, font) {
    const kit = francisKit(lots, material, font);
    threshold(kit);
    for (const side of signs) leaf(kit, side);
    fanlight(kit);
    supports(kit);
    fontEdges(kit);
    const group = kit.complete();
    group.name = 'Dongjiadu St Francis Xavier entrance and choir light';
    for (const part of group.children) part.name += ' narthex';
    return group;
  },
};
