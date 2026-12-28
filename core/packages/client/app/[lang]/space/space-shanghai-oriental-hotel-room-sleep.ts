import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import { guestService } from './space-bund-regent-interiors-service';
import { face, loft, radial, soft, surface, trim } from './space-shanghai-oriental-hotel-room-craft';
import type { Vec3 } from './space-state';

function bedding(k: Studio) {
  const { m, place, box } = k;
  const { cushion } = furniture(k);
  // Split upholstered plinth and lifting platform, parked with a small rise
  // at the head. The white cotton cover turns continuously over three edges.
  box(m.walnut, 0, .124, 1.185, 1.757, .208, 1.916, .058);
  box(m.grey, 0, .242, 1.185, 1.953, .187, 2.007, .051);
  box(m.silk, 0, .43, 1.192, 1.921, .258, 1.953, .081);
  for (const s of both) {
    box(m.grey, s * .488, .913, .167, .979, .739, .187, .084, -.056);
    box(m.piano, s * .81, .029, 1.959, .074, .058, .092, .015);
    box(m.silk, s * .476, .594, .582, .946, .135, .78, .066, .115);
    place(.477 * s, .928, .438, .042 * s, () => {
      cushion(m.duvet, 0, 0, 0, .913, .536, .191, -.275, s * .027, 20, m.silk);
      cushion(m.silk, -.027 * s, -.073, .157, .881, .491, .185, -.284, s * .036, 18, m.duvet);
    });
  }
  function sheet(x: number, z: number, extra = 0): Vec3 {
    const u = Math.max(0, Math.abs(x) - .907), v = Math.max(0, z - 2.153);
    const radius = Math.hypot(u, v), a = u / (radius || 1), b = v / (radius || 1);
    const edge = Math.sin(18 * x + z * 4) * .01 + Math.sin(29 * z + x * 5) * .007;
    const curve = (.117 + .06 * a * b + edge) * Math.tanh(8.45 * radius);
    const pleat = .006 * Math.sin(9 * x - 5 * z) + .005 * Math.cos(13 * z + x * 3) +
      .003 * Math.sin(22 * x + z * 11) + .009 * Math.cos(x * 6 + z * 3);
    // At the mitred corners the drop follows the longer edge, preserving
    // clearance above the rug without a pinched diagonal point.
    const drop = .941 * (Math.sqrt(.012 + (u ** 6 + v ** 6) ** (1 / 3)) - .10954);
    return [x + Math.sign(x) * (curve * a - u), .661 + pleat + extra - drop +
      .065 * Math.max(0, 1.06 - z) + .027 * Math.exp(-((z - .87) ** 2) * 26), z - v + curve * b];
  }
  surface(k, m.duvet, 44, 32, (u, v) => sheet(2.875 * (u - .5), .417 + 2.306 * v), true);
  surface(k, m.silk, 44, 8, (u, v) => sheet(2.831 * (u - .5),
    .564 + v * .315 + .019 * Math.cos(u * 7), .018 + .014 * Math.sin(pi * v)), true);
  surface(k, m.duvet, 44, 2, (u, v) => sheet(2.84 * (u - .5),
    .879 + .019 * Math.cos(u * 7) + .009 * Math.sin(pi * v), .019 - .016 * v), true);
}

function bedside(k: Studio) {
  const { m, box, place, turn, disc } = k;
  const { nightstand } = guestService(k);
  for (const s of both) {
    const x = 1.316 * s;
    face(k, m.walnut, x, .673, .041, .598, 1.318, .112, .049);
    face(k, m.grey, x, .673, .068, .586, 1.301, .101, .02);
    for (let j = -10; j <= 10; j++) {
      const d = Math.max(0, Math.abs(j) - 7) * .015;
      trim(k, m.walnut, x + j * .027, .713, .083, .006, 1.185 - d, .014);
    }
    face(k, m.bronze, x - .162 * s, .92, .095, .091, .377, .017, .02);
    for (let i = 0; i < 4; i++) {
      const y = .789 + .058 * i;
      trim(k, m.piano, x - .162 * s, y, .109, .062, .047, .011);
      trim(k, m.gold, x - .162 * s, y, .116, .024, .003, .002);
    }
    place(x, 0, .292, 0, () => {
      // Marble writing shelf over a suspended crescent drawer.
      loft(k, m.walnut, 0, 0, 0, [[.016, .01, .365], [.274, .202, .365], [.295, .226, .384],
        [.295, .226, .523], [.294, .224, .539], [.269, .204, .545]], .52, 32);
      trim(k, m.bronze, 0, .446, .223, .094, .012, .016);
      k.disc(m.bronze, 0, .551, 0, .303, .021, .236, 1, 32);
      k.disc(m.shell, 0, .573, 0, .309, .027, .249, 1, 36);
      if (s > 0) {
        place(0, -.0135, -.348, -.114, () => nightstand(0));
        face(k, m.bronze, .049, 1.236, -.185, .118, .24, .05, .051);
        turn(m.glow, .049, 1.046, -.086, [[.006, 0], [.067, .011], [.094, .049], [.098, .079],
          [.098, .255], [.09, .28], [.067, .303], [.005, .317]], 1, 20);
        disc(m.bronze, .049, 1.058, -.086, .068, .029);
      } else {
        box(m.tea, -.091, .641, -.025, .161, .109, .136, .014);
        trim(k, m.bronze, -.091, .697, -.025, .083, .003, .019);
        surface(k, m.silk, 6, 4, (u, v) => [-.12 + .064 * u, .697 + .041 * v,
          -.022 + .009 * Math.sin(10 * u) + .034 * v * v]);
        box(m.piano, .133, .61, .001, .083, .047, .174, .018);
        for (let i = -2; i <= 2; i++) trim(k, i === 2 ? m.petal : m.silver,
          .133, .635, .024 * i, .037, .003, .012);
      }
    });
  }
  face(k, m.walnut, 0, .709, .04, 1.996, 1.245, .076, .049);
  face(k, m.grey, 0, .71, .069, 1.978, 1.231, .074, .025);
  trim(k, m.glow, 0, 1.31, .026, 3.063, .018, .02);
}

function rug(k: Studio) {
  const { m, disc } = k;
  disc(m.pearl, 0, .005, 2.984, 1.674, .012, 1.674, 1, 64);
  // Irregular blue and brown channels follow the veined, circular rug
  // seen beneath the chaise. All inlay lies within the rug's footprint.
  for (let j = 0; j < 7; j++) {
    const phase = j * 2 * pi / 7 + .11;
    const curve = (u: number, t: number, h: number): Vec3 => {
      const a = phase + .198 * Math.sin(4.77 * u + 2.9 * j) + .088 * Math.sin(9.2 * u + j) +
        (.034 + .17 * Math.sin(u * pi)) * t;
      const r = .192 + u * 1.469;
      return [r * Math.cos(a), h + j * .00008, 2.984 + r * Math.sin(a)];
    };
    if (j % 3 !== 0) k.tone(.78 + j * .027, () => surface(k, m.river, 26, 4, (u, v) =>
      curve(u, v * (.038 + Math.sin(u * pi)), .012), true));
    surface(k, m.walnut, 32, 1, (u, v) => curve(u, .122 * v, .013), true);
    k.tone(.64, () => surface(k, m.aqua, 32, 1, (u, v) =>
      curve(u, Math.sin(u * pi) + .118 * v, .0139), true));
  }
}

function chaise(k: Studio) {
  const { m, rod, disc, place } = k;
  const { cushion } = furniture(k);
  for (const s of both) for (const t of both) {
    rod(m.piano, [s * .714, .011, t * .224], [s * .702, .247, t * .216], .032);
    disc(m.bronze, s * .714, .023, t * .224, .019, .021);
  }
  loft(k, m.olive, 0, 0, 0, [[.01, .01, .148], [.773, .256, .148], [.878, .319, .156],
    [.932, .362, .207], [.94, .369, .239], [.932, .36, .271], [.874, .329, .292],
    [.928, .357, .304], [.953, .371, .346], [.949, .368, .399], [.908, .341, .442],
    [.796, .292, .456], [.423, .186, .464], [.008, .005, .465]], .711, 48);
  disc(m.olive, 0, .461, 0, .016, .01);
  // The upholstered bolster bends around the ends of the daybed. A dark
  // steel cradle ties the back to the two recessed rear feet.
  surface(k, m.olive, 41, 16, (u, v) => {
    const a = (u - .5) * 2.52, b = v * 2 * pi;
    const scale = Math.sqrt(Math.max(.002, 1 - Math.abs(2 * u - 1) ** 10));
    return [(.925 + .084 * scale * Math.cos(b)) * Math.sin(a),
      .588 + .169 * scale * soft(Math.sin(b), .8), .114 - .411 * Math.cos(a) - .119 * Math.cos(b) * scale * Math.cos(a)];
  }, true, true);
  for (const s of both) {
    k.ball(m.olive, .88 * s, .588, -.012, .012, .018, .015, 8);
    k.tube(m.piano, [[s * .68, .176, -.173], [s * .682, .182, -.341],
      [s * .692, .263, -.375], [s * .701, .595, -.32], [s * .703, .611, -.211]], .014, 10);
  }
  place(.439, .651, .006, -.3, () => {
    cushion(m.river, .082, .015, 0, .425, .417, .152, -.245, -.154, 14, m.aqua);
    cushion(m.pearl, -.131, .002, .092, .347, .348, .142, -.241, .236, 12);
  });
}

function flowers(k: Studio) {
  const { m, disc, rod, ball } = k;
  disc(m.piano, 0, .023, 0, .197, .024);
  disc(m.walnut, 0, .277, 0, .224, .49, .224, 1, 38);
  disc(m.piano, 0, .284, 0, .227, .476, .227, 1, 40);
  disc(m.bronze, 0, .53, 0, .233, .024, .233, 1, 40);
  disc(m.shell, 0, .547, 0, .224, .019, .224, 1, 40);
  trim(k, m.bronze, 0, .273, .228, .005, .469, .005);
  k.ring(m.silver, 0, .29, .232, .018, .004, .03, true, 12);
  loft(k, m.washed, 0, .557, 0, [[.01, .01, 0], [.055, .05, .002], [.071, .068, .073],
    [.033, .033, .126], [.033, .034, .147], [.028, .027, .147], [.025, .025, .126]], .615, 24);
  for (let i = 0; i < 6; i++) {
    const t = i * 2.4, x = .064 * Math.cos(t) * (i ? 1 : .18), z = .065 * Math.sin(t);
    const h = .793 + .031 * Math.cos(i * 2.4);
    rod(m.leaf, [0, .618, 0], [x, h, z], .004);
    ball(m.leaf, x * .73, h - .043, z * .81, .022, .033, .011, 7, t * .56, -.536);
    ball(m.petal, x, h, z, .032, .029, .031, 8);
    for (let j = 0; j < 5; j++) {
      const a = t + j * 2 * pi / 5;
      k.tone(.85 + j * .05, () => ball(m.petal, x + .023 * Math.cos(a), h + .011,
        z + .024 * Math.sin(a), .022, .017, .019, 6, a, -.38));
    }
  }
}

export function sleeping(k: Studio) {
  radial(k, -1, () => k.place(.078, 0, 3.731, -pi / 2, () => {
    rug(k);
    bedside(k);
    bedding(k);
    k.place(0, 0, 2.81, 0, () => chaise(k));
    k.place(-.061, 0, 3.64, -.39, () => flowers(k));
  }));
}
