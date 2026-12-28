import type { Plan } from './space-shanghai-block';
import { seq } from './space-bund-yuanming-kit';
import { ellipse, lower, pi, signs, stair, upper, type Atelier } from './space-shanghai-yuanming-explore-kit';

const rise = (upper - lower) / 26, pitch = .275;
const start = stair.back + .012, turn = start + 12 * pitch, mid = lower + 13 * rise;
const centre = (stair.right + stair.left) / 2;

// An open ironwork panel has a short brass bead, an oval and two returns.
// Shear the oval with the rail rather than rotating the vertical pickets.
function balustrade(k: Atelier, x: number, z: number, yaw: number, span: number,
  y: number, change: number, n: number) {
  const { m, place, box, rod, plaque, bead } = k;
  const stride = span / n, gradient = change / span;
  const height = (u: number) => y + u * gradient;
  place(x, 0, z, yaw, () => {
    rod(m.walnut, [0, y + .944, 0], [span, y + change + .944, 0], .072, .089, false);
    rod(m.honey, [0, y + .986, 0], [span, y + change + .986, 0], .083);
    rod(m.ink, [0, y + .888, 0], [span, y + change + .888, 0], .041, .058, false);
    rod(m.ink, [0, y + .132, 0], [span, y + change + .132, 0], .043, .044, false);
    for (let i = 0; i <= n; ++i) {
      const u = i * stride, strong = i === 0 || i === n, width = strong ? .044 : .021;
      box(m.ink, u, height(u) + .386, 0, width, 1.026, width);
      if (strong) box(m.brass, u, height(u) + .841, 0, width + .019, .053, width + .019);
    }
    for (const i of seq(n)) {
      const u = (i + .5) * stride;
      const loop = (r: number): Plan => {
        const x = stride * .409 - r, h = .293 - r;
        return [[-x, -.174], [-x * .826, -h * .885], [-x * .456, -h * .976], [0, -h],
          [x * .456, -h * .976], [x * .828, -h * .885], [x, -.174], [x, .174],
          [x * .828, h * .885], [x * .456, h * .976], [0, h], [-x * .456, h * .976],
          [-x * .826, h * .885], [-x, .174]].map(([dx, dy]) => [u + dx, height(u + dx) + .513 + dy]);
      };
      plaque(m.ink, loop(0), -.009, .018, [loop(.017)]);
      for (const s of signs) bead(m.brass, u, height(u) + .51 + .336 * s, 0, .044, .047, .023);
    }
  });
}

function flights(k: Atelier) {
  const { m, box, place, plaque, rod } = k;
  const xLo = stair.left + .04, xHi = stair.right - .04;
  const halfWidth = (centre - xLo - .047) / 2;
  for (const first of [true, false]) {
    const y = first ? lower : mid, dir = first ? 1 : -1;
    const z = first ? start : turn;
    const x = first ? xHi - halfWidth : xLo + halfWidth;
    const side: Plan = [[-z, y - .073]];
    for (let i = 0; i < 12; ++i) {
      const a = z + dir * pitch * i, h = y + rise * (i + 1), b = a + dir * pitch;
      side.push([-a, h - .048], [-b, h - .048]);
      box(m.walnut, x, h - .024, (a + b) * .5 - .011 * dir, 2 * halfWidth + .011, .051, pitch + .016);
      box(m.honey, x, h - .019, a - .018 * dir, 2 * halfWidth + .029, .039, .025);
      box(m.brass, x, h + .002, a + .018 * dir, 2 * halfWidth - .064, .004, .011);
    }
    const end = z + 12 * pitch * dir;
    side.push([-end, y + 12 * rise - .233]);
    place(x - halfWidth, 0, 0, -pi / 2, () => plaque(m.plaster, side, 0, halfWidth * 2));
    for (const s of signs) {
      const flank = !first && s < 0 ? 3.048 : x + s * (halfWidth - .055);
      if (!first && s < 0) {
        rod(m.walnut, [flank, y + rise + .972, z], [flank, y + 13 * rise + .972, end], .071);
        for (const t of [.11, .51, .908]) {
          const p = z + (end - z) * t, h = y + rise + .949 + t * 12 * rise;
          rod(m.brass, [2.641, h - .067, p], [flank, h, p], .026);
        }
      } else balustrade(k, flank, z, dir * pi / 2, 12 * pitch, y + rise, rise * 12, 9);
      const xSide = x + (halfWidth + .008) * s;
      rod(m.walnut, [xSide, y - .048, z], [xSide, y + rise * 12 - .043, end], .042, .037, false);
    }
  }
  // Scribed, triangular cupboard closes the underside of the lower run.
  place(xHi - .055, 0, 0, -pi / 2, () => {
    plaque(m.plaster, [[6.072, .436], [8.962, .436], [6.072, 2.319]], 0, .074);
    for (const [a, b] of [[6.161, 6.787], [6.842, 7.468], [7.524, 8.15]]) {
      const edge = (u: number) => 2.217 - .651 * (u - 6.072);
      const panel = (d: number): Plan => [[a + d, .578 + d], [b - d, .578 + d],
        [b - d, edge(b) - d], [a + d, edge(a) - d]];
      k.motif(m.honey, panel(0), .076, 'front', [panel(.031)]);
      k.bead(m.brass, a + .106, .784, .097, .029);
    }
    k.motif(m.burgundy, [[6.233, 1.589], [6.466, 1.286], [6.684, 1.578], [6.461, 1.855]], .084);
    for (const s of signs) k.motif(m.cloud, ellipse(6.46 + .064 * s, 1.593, .049, .133, 9, -s * .566), .089);
    k.bead(m.chalk, 6.46, 1.561, .106, .051, .077, .034);
  });
  const run = stair.front - turn;
  box(m.plaster, centre, mid - .152, turn + run / 2, xHi - xLo + .074, .239, run + .018);
  box(m.walnut, centre, mid - .031, turn + run / 2, xHi - xLo + .084, .062, run + .029);
  box(m.honey, centre, mid - .026, turn - .022, xHi - xLo + .093, .054, .029);
  box(m.walnut, centre, .5 * (upper - rise + upper), stair.back, xHi - xLo + .067, rise, .061);
  box(m.plaster, xLo - .028, 4.111, (stair.back + stair.front) / 2, .076, 7.332, 5.058);
  balustrade(k, xHi - .057, turn + .04, pi / 2, run - .081, mid, 0, 4);
  balustrade(k, xLo + .044, stair.front - .05, 0, xHi - xLo - .184, mid, 0, 7);
  // Rails around the exposed upper gallery, leaving the return landing open.
  balustrade(k, stair.right + .038, stair.back + .021, pi / 2, 4.975, upper, 0, 12);
  balustrade(k, xLo + .056, stair.front + .038, 0, xHi - xLo, upper, 0, 7);
  balustrade(k, centre + .012, stair.back - .052, 0, xHi - centre + .048, upper, 0, 4);
  for (const z of [stair.front - .037, stair.back + .041])
    box(m.brass, stair.right, 4.682, z, .083, .481, .084);
  box(m.walnut, stair.right - .017, 4.684, (stair.front + stair.back) / 2, .058, .484, 5.069);
  box(m.walnut, centre, 4.674, stair.front - .018, 3.082, .506, .052);
  box(m.walnut, centre, 4.673, stair.back + .029, 3.079, .485, .068);
  box(m.honey, stair.right - .045, 4.473, -6.859, .05, .046, 5.032);
}

function relief(k: Atelier) {
  const { m, place, box, rod, motif, bead, plaque } = k;
  // Original low-relief foliage around the two luminous stair panels.
  // These are new simplified motifs, not the artist's figurative panels.
  place(2.742, 0, -6.858, -pi / 2, () => {
    box(m.plaster, 0, 6.251, 0, 4.714, 4.917, .085);
    for (const s of signs) {
      const x = s * 1.118;
      box(m.brass, x, 6.431, .053, 1.605, 2.806, .054);
      box(m.glow, x, 6.436, .081, 1.522, 2.703, .021);
      for (let i = -1; i <= 1; ++i) box(m.honey, x, 6.438 + i * .677, .101, 1.523, .022, .029);
      box(m.honey, x, 6.435, .103, .034, 2.702, .033);
      for (const t of signs) box(m.chalk, x + t * .881, 6.409, .054, .13, 3.198, .121);
      for (const y of [4.859, 7.936]) {
        box(m.chalk, x, y, .106, 1.96, .142, .121);
        box(m.marble, x, y - .099, .103, 1.992, .044, .189);
      }
    }
    for (const y of [4.487, 8.32]) {
      const dir = y < 5 ? 1 : -1;
      for (let j = -2; j <= 2; ++j) {
        const u = .858 * j;
        const ellipseAt = (a: number, x: number, b: number, angle: number) =>
          ellipse(u + a, y + x * dir, b, .178, 9, angle * dir);
        for (const s of signs) {
          plaque(m.chalk, ellipseAt(s * .144, .073, .086, -.707 * s), .061, .051);
          motif(m.marble, ellipseAt(s * .283, -.046, .058, -1.25 * s), .102);
          rod(m.chalk, [u, y - .117 * dir, .112], [u + s * .371, y - .016 * dir, .113], .024, .026, false);
        }
        bead(m.marble, u, y + .043 * dir, .141, .081, .142, .081);
      }
    }
    for (const s of signs) {
      const x = s * 2.157;
      box(m.marble, x, 6.14, .012, .246, 4.298, .134);
      for (const j of seq(11)) {
        const y = j * .359 + 4.351;
        motif(m.chalk, [[x - .107, y], [x, y - .14], [x + .107, y], [x, y + .14]], .085);
        bead(m.plaster, x, y, .097, .05, .076, .028);
      }
    }
  });
}

// Tapered stacked newel on the photographed line between the stairs
// and the terrazzo. The upper squirrel faces the street.
function newel(k: Atelier) {
  const { m, turn, ball, place, disc, box, bead } = k;
  place(5.883, lower, -9.701, .32, () => {
    turn(m.marble, 0, 0, 0, [[.267, 0], [.288, .039], [.282, .088], [.159, .154],
      [.121, .247], [.108, .437], [.144, .553], [.218, .66], [.408, .719], [.432, .806],
      [.431, .856], [.387, .848], [.291, .786], [.113, .744]], 1, 14);
    disc(m.cloud, 0, .771, 0, .27, .015, .27, 1, 16);
    disc(m.honey, 0, .948, 0, .098, .352, .097, 1.244, 12);
    disc(m.brass, 0, 1.241, 0, .028, .344, .028, 1, 8);
    for (const s of signs) for (const t of signs)
      bead(m.chalk, s * .115, 1.143, .097 * t, .081, .168, .052, s * -.819);
    turn(m.marble, 0, 1.367, 0, [[.347, 0], [.35, .024], [.151, .544], [.117, .57]], 1, 12);
    disc(m.chalk, 0, 1.377, 0, .347, .021, .347, 1, 12);
    ball(m.brass, 0, 2.083, 0, .168, .206, .153, 10);
    for (const s of signs) {
      ball(m.brass, s * .113, 2, .068, .111, .104, .122, 8);
      ball(m.brass, s * .153, 2.177, .019, .069, .129, .095, 8, -.36, s * .565);
    }
    box(m.marble, 0, 2.49, 0, .343, .451, .258);
    box(m.marble, 0, 2.494, 0, .254, .483, .346);
    disc(m.marble, 0, 2.796, 0, .133, .213, .133, .953, 10);
    ball(m.dark, 0, 3.029, 0, .211, .217, .211, 12);
    ball(m.honey, 0, 3.362, .017, .088, .149, .099, 9, -.24);
    ball(m.honey, 0, 3.514, .069, .081, .081, .097, 8);
    ball(m.walnut, 0, 3.484, -.16, .067, .207, .113, 9, -.597);
    ball(m.honey, 0, 3.329, -.092, .056, .072, .137, 8);
    for (const s of signs) {
      bead(m.honey, s * .037, 3.588, .044, .025, .052, .035);
      bead(m.ink, s * .043, 3.54, .132, .012);
      bead(m.honey, s * .086, 3.41, .107, .036, .089, .029, -s * .663);
    }
  });
}

function extracts(k: Atelier) {
  const { m, place, box, disc, ball, rod } = k;
  place(5.71, lower, -5.281, -pi / 2, () => {
    box(m.ink, 0, .408, -.109, 1.623, .82, .573);
    box(m.walnut, 0, .452, .174, 1.493, .653, .055);
    for (let i = -2; i <= 2; ++i) box(m.honey, i * .285, .458, .206, .023, .588, .019);
    box(m.chalk, 0, .851, -.054, 1.701, .095, .675);
    box(m.glow, 0, .899, -.027, 1.621, .022, .581);
    box(m.ink, 0, 1.395, -.281, 1.635, 1.018, .059);
    box(m.glow, 0, 1.406, -.241, 1.505, .884, .042);
    box(m.ink, 0, 1.945, -.051, 1.691, .091, .61);
    for (const s of signs) box(m.ink, s * .783, 1.389, -.006, .056, 1.052, .528);
    for (const i of seq(6)) {
      const u = (i - 2.5) * .247;
      disc(m.brass, u, 1.707, .024, .077, .388, .077, 1.085, 9);
      disc(m.amber, u, 1.525, .024, .069, .194, .069, 1.144, 8);
      ball(i % 2 ? m.amber : m.rose, u, 1.422, .024, .071, .069, .072, 7);
      rod(m.brass, [u, 1.361, .024], [u, 1.309, .089], .021);
      disc(m.marble, u, 1.037, .078, .063, .231, .063, .887, 9);
      disc(m.brass, u, 1.165, .078, .026, .061, .026, 1.017, 8);
    }
  });
}

export function galleryStair(k: Atelier) {
  flights(k);
  relief(k);
  newel(k);
  extracts(k);
}
