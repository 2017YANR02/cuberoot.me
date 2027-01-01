import { arc } from './space-shanghai-banks31-dongjiadu-hall';
import { both, jamb, wharf, type Wharf } from './space-shanghai-banks31-dongjiadu-wharf';
import { bayLodges, booth, oval, ovalLegs } from './space-shanghai-banks31-dongjiadu-bay-plan';
import { front, length, localFace, sides, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, ellipse, loft, panel, post, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// Public south garden, Wangjiamatou Road. The three small buildings are
// clear in Li Yan's overview. The gate of Shandetang is described and
// photographed separately before its reconstruction.
// https://5b0988e595225.cdn.sohucs.com/images/20200103/bab4782a63ff4f45a7965b5df0881f41.jpeg
// https://5b0988e595225.cdn.sohucs.com/images/20200103/dc810ccf507f4b4b844dc9a5ab9cdfb0.jpeg
type Paint = Wharf['m'];
const centre: [number, number] = [94, 3853];

function pediment(m: Paint, f: Face, y: number, half: number, rise: number, out: number) {
  const a = f(-half, y, out), b = f(half, y, out), high = f(0, y + rise, out);
  m.ochre.triangle(a, b, high);
  m.pale.chain([a, high, b], .129);
  m.pale.strut(a, b, .112);
}

export function manorWindow(m: Paint, f: Face, u: number, y: number, w: number, h: number, carved = false) {
  const a = w / 2;
  sheet(m.glass, f, y, y + h, u - a, u + a, .071, 0, 0, 2, 1);
  for (const s of both) {
    jamb(m.ochre, f, u + (a + .061) * s, y - .034, y + h + .069, .156, .136);
    panel(m.wood, u + (a - .028) * s, y + h / 2, .119, .076, h, f);
  }
  panel(m.wood, u, y + h / 2, .125, .078, h, f);
  panel(m.wood, u, y + .715 * h, .136, w, .071, f);
  box(m.pale, u, y - .079, .096, w + .484, .167, .329, f);
  box(m.pale, u, y + h + .066, .081, w + .481, .154, .264, f);
  if (carved) {
    for (const s of both) box(m.ochre, u + (a + .062) * s, y - .249, .093, .147, .243, .231, f);
    pediment(m, turn(f, u, 0, 0), y + h + .146, a + .276, .369, .191);
  }
}

function ornament(m: Paint, f: Face, u: number, y: number, out: number) {
  arc(m.pale, f, u, y, out, .121, .152, .048, 10, Math.PI * 2);
  for (const s of both) {
    arc(m.pale, f, u + s * .278, y - .051, out, .105, .07, .035, 8, 2 * Math.PI);
    m.pale.strut(f(u + s * .105, y + .067, out), f(u + s * .487, y + .17, out), .059, 3);
  }
}

function stoneGate(m: Paint, f: Face) {
  box(m.ochre, 0, .117, .411, 3.31, .268, 1.071, f);
  box(m.pale, 0, .279, .274, 3.026, .132, .662, f);
  for (const s of both) {
    box(m.wood, s * .557, 1.926, .079, 1.107, 3.196, .189, f);
    for (const y of [.965, 2.021, 3.019]) {
      box(m.wood, s * .553, y, .183, .916, .819, .092, f);
      panel(m.bronze, s * .553, y + .362, .239, .829, .036, f);
    }
    arc(m.bronze, f, s * .186, 1.967, .242, .084, .107, .027, 12, 2 * Math.PI);
    const x = s * 1.36;
    jamb(m.ochre, f, x, .176, 3.935, .512, .312);
    for (const h of [.671, 3.669]) box(m.pale, x, h, .17, .625, .636, .439, f);
    for (const h of [1.019, 3.353]) box(m.pale, x, h, .217, .714, .145, .369, f);
    ornament(m, f, x, 3.643, .421);
    box(m.iron, s * 2.041, 2.373, .226, .253, .571, .33, f);
    box(m.light, s * 2.041, 2.394, .305, .193, .427, .222, f);
  }
  box(m.ochre, 0, 4.042, .276, 3.52, .798, .432, f);
  box(m.pale, 0, 3.524, .209, 3.279, .229, .473, f);
  box(m.pale, 0, 4.362, .289, 3.683, .171, .547, f);
  panel(m.light, 0, 3.489, .458, 2.023, .056, f);
  panel(m.pale, 0, 3.979, .515, 1.839, .408, f);
  ornament(m, f, 0, 4.812, .411);
  for (const s of both) ornament(m, f, s * .834, 4.654, .413);
  const arch = (i: number) => f(1.572 * Math.cos(i * Math.PI / 16), 4.369 + .891 * Math.sin(i * Math.PI / 16), .341);
  for (let j = 0; j < 16; j++) m.ochre.triangle(f(0, 4.369, .341), arch(j), arch(j + 1));
  arc(m.pale, f, 0, 4.369, .395, 1.569, .912, .145, 16);
  arc(m.pale, f, 0, 4.369, .374, 1.374, .728, .053, 16);
}

function shandetang(k: Wharf) {
  const { m } = k, b = bayLodges[2], raw = k.outline(b.way);
  const p = [raw[0], raw[3], raw[2], raw[1]], roof = b.height - 2.623;
  k.g.extrude({ points: p }, -.391, roof + .343, m.blue.material);
  k.g.extrude({ points: p }, roof - .048, .181, m.ochre.material);
  sides(p, (a, c, i, w) => {
    const f = front(a, c), entrance = i === 2;
    if (entrance) stoneGate(m, f);
    const count = entrance ? 3 : 4;
    for (let j = 0; j < count; j++) {
      const u = (j + .5 - count / 2) * w / count;
      if (entrance && j === 1) continue;
      manorWindow(m, f, u, .962, 1.394, 2.073, true);
      manorWindow(m, f, u, 5.136, 1.221, 1.972, !entrance);
    }
    for (const y of [.218, 4.189, roof - .156]) box(m.ochre, 0, y, .057, w + .111, .258, .204, f);
    if (i % 2) return;
    for (let j = -17; j <= 17; j++) {
      const x = j * (w - .489) / 34;
      post(m.pale, x, roof + .56, .011, .09, .989, 5, .064, f);
    }
    box(m.pale, 0, roof + 1.071, 0, w + .189, .197, .425, f);
    for (const s of both) {
      const x = s * w * .468;
      box(m.ochre, x, 4.52, .144, .768, 9.241, .397, f);
      for (let n = 0; n < 11; n++) {
        const y = .667 + n * .786;
        const dx = n % 2 ? .096 : -.096;
        panel(m.pale, x + dx * s, y, .358, .538, .709, f);
      }
    }
  });
  const f = front(p[2], p[3]), w = length(p[2], p[3]), d = length(p[0], p[3]);
  const x = w / 2 - 1.071;
  const a = f(-x, roof + .177), b0 = f(x, roof + .177), ridge = f(0, b.height - .23, -d / 2);
  const c = f(x, roof + .177, -d), e = f(-x, roof + .177, -d);
  for (const [u, v] of [[a, b0], [b0, c], [c, e], [e, a]]) m.slate.triangle(u, v, ridge);
  // Raised gable on the exposed side of the two-storey main room.
  const gable = front(p[1], p[2]);
  box(m.blue, 0, roof + .623, -.218, d * .604, 1.286, .611, gable);
  pediment(m, gable, roof + 1.238, d * .306, 1.138, .147);
  box(m.ochre, 0, roof + 1.891, .176, 1.714, 1.401, .208, gable);
  for (const u of [-2.107, 0, 2.107]) ornament(m, gable, u, roof + 1.573, .304);
}

function dormer(m: Paint, f: Face, u: number, y: number) {
  const e = turn(f, u, -.31, 0);
  box(m.ochre, 0, y + .58, -.341, 1.414, 1.227, 1.145, e);
  sheet(m.glass, e, y + .096, y + 1.077, -.478, .478, .251, 0, 0, 2, 1);
  panel(m.iron, 0, y + .59, .264, .052, .967, e);
  pediment(m, e, y + 1.177, .813, .546, .302);
  for (const s of both) {
    const l = e(s * .837, y + 1.167, .331), r = e(0, y + 1.746, .331);
    const a = e(s * .837, y + 1.167, -1.623), b = e(0, y + 1.746, -1.623);
    if (s < 0) m.slate.quad(l, r, b, a);
    else m.slate.quad(r, l, a, b);
  }
}

function lodge(k: Wharf, index: 0 | 1) {
  const { m } = k, b = bayLodges[index], raw = k.outline(b.way);
  const p: Plan = [raw[0], raw[3], raw[2], raw[1]];
  const roof = b.height - 3.027;
  const wall = index ? m.red : m.ochre;
  k.g.extrude({ points: p }, .376, roof - .376, wall.material);
  k.g.extrude({ points: p }, -.388, .764, m.blue.material);
  sides(p, (a, c, i, w) => {
    const f = front(a, c), n = i % 2 ? 5 : 3;
    const main = i === (index ? 1 : 3);
    for (let j = 0; j < n; j++) {
      const u = w * ((j + .5) / n - .5);
      if (main && j === 2) {
        const e = turn(f, u, 0, 0);
        stoneGate(m, e);
        manorWindow(m, f, u, 5.875, 1.785, 2.418);
        box(m.pale, u, 5.543, .586, 3.266, .279, 1.314, f);
        for (let n = -4; n <= 4; n++) post(m.pale, u + n * .339, 6.085, 1.162, .08, .905, 5, .057, f);
        box(m.ochre, u, 6.559, 1.158, 3.23, .177, .217, f);
      } else {
        manorWindow(m, f, u, 1.012, 1.397, 2.396, !!index);
        manorWindow(m, f, u, 5.636, 1.322, 2.554);
      }
      if (n === 5 && j % 2 === 0) dormer(m, f, u, roof + .156);
    }
    box(m.pale, 0, roof - .166, .077, w + .31, .237, .533, f);
    box(m.iron, 0, roof + .056, .154, w + .372, .129, .333, f);
    panel(m.light, 0, roof - .298, .351, w - .311, .049, f);
    if (index || i % 2 === 0) box(m.ochre, 0, 4.624, .066, w + .146, .17, .319, f);
  });
  const e = front(p[2], p[3]), w = length(p[2], p[3]), d = length(p[0], p[3]);
  const f = turn(e, 0, -d / 2, 0);
  if (index) {
    const ring = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]] as Plan;
    loft(m.slate, f, 0, 0, ring, [[roof, 1.031], [b.height - .43, .82], [b.height, .581]]);
    for (const sign of both) dormer(m, turn(f, 0, sign * d / 2, sign < 0 ? Math.PI : 0), 0, roof + .24);
  } else {
    const peak = e(0, b.height, .149), back = e(0, b.height, -d - .177);
    for (const s of both) {
      const a = e(s * (w / 2 + .247), roof, .149), c = e(s * (w / 2 + .247), roof, -d - .177);
      if (s > 0) m.slate.quad(peak, a, c, back);
      else m.slate.quad(a, peak, back, c);
      m.pale.strut(a, peak, .189);
      m.pale.strut(c, back, .189);
      const end = turn(f, 0, s * d / 2, s < 0 ? Math.PI : 0);
      m.ochre.triangle(end(-w / 2, roof), end(w / 2, roof), end(0, b.height));
      manorWindow(m, end, 0, roof + .447, 1.067, 1.177);
    }
  }
}

// The oval porte-cochere is detached from the tall east block. Its
// southern half is open below the soffit. Preserve a passage along +U.
function canopy(k: Wharf) {
  const { m } = k;
  const f = localFace(oval.centre[0] - centre[0], oval.centre[1] - centre[1], oval.angle);
  const ring = ellipse(oval.w, oval.d, 32);
  loft(m.ochre, f, 0, 0, ring, [[-.351, 1], [.076, 1]]);
  loft(m.wood, f, 0, 0, ring, [[5.76, .984], [5.924, .984]]);
  loft(m.bronze, f, 0, 0, ring, [[5.911, 1], [6.451, 1]]);
  loft(m.slate, f, 0, 0, ring, [[6.435, .982], [oval.h, .982]]);
  for (const { u, v } of ovalLegs) {
    box(m.bronze, u, 2.943, v, .389, 5.808, .437, f);
    box(m.light, u, 4.993, v, .427, .109, .468, f);
  }
  for (let j = 0; j < 32; j++) {
    const [x, z] = ring[j], [a, b] = ring[(j + 1) % 32];
    m.iron.strut(f(x, 5.94, z), f(x, 6.436, z), .073);
    if (j % 2 === 0) m.light.strut(f(x * .831, 5.724, z * .831), f(a * .831, 5.724, b * .831), .072);
  }
  const plan: Plan = booth.map(([x, z]) => [x - centre[0], z - centre[1]]);
  k.g.extrude({ points: plan }, .063, 5.721, m.bronze.material);
  sides(plan, (a, b, _i, w) => {
    const face = front(a, b), n = Math.round(w / 1.38);
    sheet(m.shop, face, .171, 5.673, -w / 2, w / 2, .061, 0, 0, n, 2);
    for (let j = 0; j < n; j++)
      jamb(m.bronze, face, w * (j / n - .5), .121, 5.735, .117, .139);
    panel(m.bronze, 0, 3.648, .144, w, .153, face);
  });
}

export const bayLodgeSite: ShanghaiSite = {
  key: 'dongjiaduBayLodges', ways: bayLodges.map(b => b.way),
  build(lots, material, font) {
    const k = wharf('Huangpu Bay garden lodges', centre, lots, material, font);
    lodge(k, 0);
    lodge(k, 1);
    shandetang(k);
    canopy(k);
    return k.complete();
  },
};
