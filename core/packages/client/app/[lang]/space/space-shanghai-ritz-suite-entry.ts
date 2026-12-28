import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { amenities } from './space-bund-regent-interiors-amenities';
import { guestService } from './space-bund-regent-interiors-service';
import { trim, textile, depth } from './space-shanghai-ritz-suite-kit';

function drinks(k: Studio) {
  const { m, box, rod, disc, turn, tube } = k;
  const { water } = guestService(k);
  trim(k, m.wenge, 0, 1.313, .043, 1.493, 2.619, .081);
  box(m.maple, 0, .456, .253, 1.411, .916, .511, .069);
  box(m.shell, 0, .914, .271, 1.483, .059, .563, .029);
  for (const s of both) {
    trim(k, m.wenge, s * .351, .459, .508, .681, .817, .024);
    trim(k, m.gold, s * .058, .654, .531, .017, .238, .028);
    trim(k, m.walnut, s * .714, 1.621, .218, .052, 1.401, .401);
    trim(k, m.gold, s * .697, 1.623, .438, .029, 1.383, .033);
    trim(k, m.glow, s * .672, 1.555, .366, .012, 1.174, .024);
  }
  trim(k, m.washed, 0, 1.545, .089, 1.343, 1.192, .014);
  trim(k, m.maple, 0, 2.163, .237, 1.421, .052, .478);
  trim(k, m.glow, 0, 2.13, .353, 1.332, .013, .038);
  trim(k, m.walnut, 0, 2.369, .22, 1.433, .361, .439);
  for (const s of both)
    trim(k, m.maple, .349 * s, 2.367, .451, .686, .331, .024);
  // Capsule machine standing on a ribbed lacquered drawer, with orange
  // porcelain demitasses, a steel kettle and a pair of water bottles.
  box(m.cabernet, -.347, 1.006, .287, .521, .125, .342, .046);
  for (let i = -11; i < 12; i++)
    trim(k, m.bronze, -.349 + .019 * i, 1.006, .46, .006, .099, .009);
  trim(k, m.silver, -.349, 1.011, .473, .044, .017, .023);
  box(m.piano, -.474, 1.223, .239, .162, .314, .266, .068);
  rod(m.silver, [-.474, 1.333, .342], [-.474, 1.333, .389], .107);
  disc(m.bronze, -.474, 1.263, .375, .021, .028);
  trim(k, m.silver, -.474, 1.089, .358, .154, .026, .18);
  for (let i = -4; i < 5; ++i)
    trim(k, m.piano, -.474 + i * .014, 1.104, .411, .007, .004, .059);
  for (let i = 0; i < 2; ++i) {
    const x = -.274 + .116 * i;
    disc(m.ochre, x, 1.075, .344, .056, .012);
    disc(m.ochre, x, 1.117, .344, .033, .074, .033, .717);
    k.ring(m.ochre, x + .033, 1.11, .344, .015, .004, .019, true, 10);
  }
  turn(m.silver, .056, .944, .253, [[.079, 0], [.091, .017], [.086, .147],
    [.061, .19], [.013, .195]], 1, 16);
  disc(m.piano, .056, 1.137, .253, .059, .019);
  tube(m.piano, [[.113, 1.127, .251], [.17, 1.106, .251], [.172, 1.01, .251], [.136, .98, .251]], .013, 10);
  for (const x of [.326, .436]) water(x, .944, .351, .206);
  for (const x of [.379, .494, .589]) {
    turn(m.tea, x, .944, .187, [[.033, 0], [.037, .018], [.033, .116],
      [.016, .142], [.013, .183]], 1, 10);
    disc(m.gold, x, 1.131, .187, .018, .016);
    disc(m.washed, x, 1.016, .187, .036, .053);
  }
}

function wardrobe(k: Studio) {
  const { m, box, rod, tube } = k;
  trim(k, m.maple, 0, 1.237, 0, 3.351, 2.482, .038);
  for (const x of [-1.681, -.193, .511, 1.681]) trim(k, m.wenge, x, 1.241, .237, .051, 2.481, .472);
  for (const y of [.096, 2.351]) trim(k, m.walnut, 0, y, .233, 3.328, .091, .466);
  trim(k, m.glow, 0, 2.294, .396, 3.313, .013, .021);
  rod(m.gold, [.542, 2.105, .229], [1.663, 2.105, .229], .033);
  for (const x of [.832, 1.351]) {
    k.place(x, 0, .232, .237, () => {
      tube(m.gold, [[0, 1.97, 0], [0, 2.128, 0], [.019, 2.123, .019], [.017, 2.087, .022]], .009, 9);
      for (const s of both) rod(m.walnut, [0, 2.01, 0], [s * .214, 1.926, 0], .029);
      // Shawl collars, gathered waist, tie and rippling robe hems.
      textile(k, m.duvet, 24, 10, (u, v) => {
        const a = 2 * pi * u;
        const r = .196 - .054 * Math.exp(-((v - .365) ** 2) * 118)
          + .019 * Math.cos(7 * a + x) * v + .023 * v;
        return [r * Math.sin(a), 1.941 - 1.227 * v + .018 * Math.cos(5 * a) * v,
          .485 * r * Math.cos(a)];
      });
      for (const s of both) {
        box(m.silk, s * .178, 1.668, 0, .106, .551, .166, .051, -.042, s * .134);
        box(m.duvet, s * .048, 1.751, .089, .053, .442, .039, .015, 0, -.328 * s);
        trim(k, m.linen, s * .217, 1.416, .01, .113, .024, .155);
        box(m.silk, .032 * s, 1.333, .115, .044, .286, .021, .009, 0, s * .172);
      }
      box(m.linen, 0, 1.489, .081, .341, .048, .055, .021);
      k.ball(m.silk, 0, 1.48, .119, .041, .032, .023, 8);
    });
  }
  for (const y of [.48, .927, 1.324, 1.812, 2.152]) trim(k, m.walnut, .166, y, .229, .658, .034, .455);
  for (let i = 0; i < 3; ++i) {
    box(m.duvet, .158, .994 + i * .093, .254, .444, .093, .337, .04);
    trim(k, m.linen, .158, 1.01 + i * .093, .424, .378, .009, .008);
  }
  amenities(k).towelRoll(.142, 1.442, .231, .101, .328);
  for (const s of both) {
    box(m.silk, .152 + .09 * s, .177, .232, .121, .067, .301, .031);
    box(m.duvet, .152 + .09 * s, .223, .162, .122, .072, .159, .036);
  }
  // Ribbed suitcase, corner bindings, castors and telescopic grip.
  for (const s of both) {
    rod(m.piano, [-.881 + .212 * s, .189, .227], [-.881 + .212 * s, .189, .299], .094);
    trim(k, m.silver, -.881 + .131 * s, 1.082, .191, .022, .493, .025);
  }
  box(m.wenge, -.881, .568, .269, .58, .719, .334, .068);
  for (let i = -6; i <= 6; i++)
    trim(k, m.walnut, -.881 + .036 * i, .553, .438, .012, .612, .009);
  for (const s of both) trim(k, m.ochre, -.881 + .171 * s, .565, .446, .042, .684, .019);
  box(m.walnut, -.881, 1.331, .191, .294, .035, .045, .016);
  trim(k, m.gold, -.881, .764, .447, .076, .04, .015);
}

function valet(k: Studio) {
  const { m, box, rod, tube } = k;
  // A bentwood jacket stand beside the drinks recess.
  box(m.walnut, 0, .041, 0, .587, .079, .338, .03);
  for (const side of both) {
    rod(m.maple, [side * .207, .063, 0], [side * .207, .987, 0], .037);
    rod(m.gold, [side * .208, .824, 0], [side * .208, .824, .11], .023);
    tube(m.walnut, [[0, 1.166, 0], [side * .11, 1.104, 0], [side * .246, 1.041, 0],
      [side * .26, .998, 0], [side * .207, .986, 0]], .023, 9);
  }
  rod(m.maple, [-.207, .931, 0], [.207, .931, 0], .024);
  rod(m.gold, [-.221, .824, .107], [.221, .824, .107], .023);
  for (let i = -3; i <= 3; ++i)
    trim(k, m.maple, i * .054, .084, 0, .031, .011, .296);
  trim(k, m.walnut, 0, 1.159, 0, .109, .063, .067);
}

export function entry(k: Studio) {
  const { m, box, rod } = k;
  k.place(.12, 0, 5.284, -pi / 2, () => drinks(k));
  k.place(1.323, 0, 6.026, pi, () => valet(k));
  k.place(6.626, 0, depth - .119, pi, () => wardrobe(k));
  k.place(2.711, 0, depth - .102, pi, () => {
    trim(k, m.wenge, 0, 1.2, .02, 1.419, 2.411, .098);
    trim(k, m.walnut, 0, 1.158, .082, 1.183, 2.317, .041);
    trim(k, m.maple, 0, 1.191, .109, .964, 2.061, .019);
    for (const s of both) trim(k, m.gold, .461 * s, 1.178, .122, .014, 2.023, .006);
    trim(k, m.bronze, .501, 1.111, .129, .102, .379, .061);
    trim(k, m.piano, .501, 1.192, .164, .076, .121, .012);
    rod(m.gold, [.51, 1.038, .157], [.51, 1.038, .232], .041);
    rod(m.gold, [.504, 1.038, .228], [.357, 1.038, .228], .031);
    rod(m.bronze, [0, 1.578, .116], [0, 1.578, .142], .031);
    box(m.walnut, -.977, 1.162, .039, .211, .174, .059, .019);
    for (const s of both)
      trim(k, m.gold, -.977 + s * .047, 1.162, .069, .083, .11, .01);
  });
}
