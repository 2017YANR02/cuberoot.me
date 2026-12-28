import { board } from './space-shanghai-bund06-tables';
import { centreZ, gableX, pi, sides, type Terrace } from './space-shanghai-bund06-kit';

function cellar(k: Terrace) {
  const { m, solid, place, rod } = k;
  for (const s of sides) {
    const z = centreZ + 1.996 * s;
    solid(m.wenge, 8.241, 1.466, z, .193, 2.93, 1.796);
    solid(m.walnut, 8.307, .477, z, .434, .954, 1.774);
    for (const a of sides) {
      const faceZ = z + .438 * a;
      solid(m.wenge, 8.536, .48, faceZ, .034, .85, .858);
      solid(m.walnut, 8.556, .48, faceZ, .014, .77, .788);
      solid(m.gold, 8.567, .646, z + .098 * a, .018, .159, .023);
      solid(m.walnut, 8.395, 1.918, z + .851 * a, .259, 1.947, .071);
    }
    // Raised bottles fill alternate diamond cells. Recesses under the
    // shelf lips hide linear lights from the diners' direct sight line.
    for (const y of [1.01, 1.601, 2.191, 2.782]) {
      solid(m.walnut, 8.391, y, z, .332, .071, 1.735);
      solid(m.gold, 8.564, y, z, .015, .039, 1.681);
      if (y > 1.1) solid(m.glow, 8.539, y - .044, z, .016, .014, 1.581);
    }
    for (let row = 0; row < 3; ++row) {
      const y = 1.047 + .59 * row;
      for (let col = -1; col <= 1; ++col) {
        const u = z + col * .532;
        for (const sign of sides) rod(m.bronze, [8.39, y, u + sign * .263],
          [8.39, y + .514, u - sign * .263], .021, .026, false);
        place(8.479, y, u, 0, () => {
          const h = .298 + .026 * Math.cos(17.373 * (row + col + s));
          k.turn((row + col) % 2 ? m.tea : m.wenge, 0, 0, 0, [
            [.043, 0], [.043, .59 * h], [.039, .63 * h], [.016, .72 * h], [.014, .98 * h],
          ], 1, 9);
          k.disc(row === 1 ? m.petal : m.satin, 0, .115, 0, .045, .096, .045, 1, 9);
          k.disc(m.gold, 0, h - .022, 0, .017, .054, .017, 1, 9);
          solid(m.bronze, .044, .12, 0, .003, .018, .028);
        });
      }
    }
    solid(m.walnut, 8.254, 1.28, centreZ + s * 1.004, .202, 2.544, .107);
  }
  solid(m.wenge, 8.25, 2.544, centreZ, .193, .115, 2.052);
  solid(m.gold, 8.353, 2.524, centreZ, .017, .021, 2.017);
}

const high = 4.267;
function pendant(k: Terrace, x: number, z: number, group: number) {
  const { m, rod, disc, turn, ball } = k;
  const n = group ? 5 : 9;
  const r = group ? .242 : .52;
  const top = high - .038;
  disc(m.smoke, x, top, z, r + .123, .084, r + .123, 1, 22);
  disc(m.bronze, x, top - .052, z, r + .082, .03, r + .082, 1, 22);
  for (let j = 0; j < n; ++j) {
    const a = 2 * pi * j / n + group * .79;
    const u = x + r * Math.cos(a), v = z + r * Math.sin(a);
    const h = (group ? 2.439 : 2.928) + .184 * Math.sin(j * 3.733 + group) + .026 * j;
    rod(m.smoke, [u, top - .061, v], [u, h + .116, v], .008);
    disc(m.gold, u, h + .113, v, .034, .102, .034, .95, 10);
    turn(m.glass, u, h, v,
      [[.065, -.13], [.11, -.057], [.117, -.001], [.094, .062], [.03, .102]], 1, 12);
    ball(m.glow, u, h, v, .055, .075, .055, 9);
    disc(m.gold, u, h - .124, v, .067, .008, .067, 1, 12);
  }
}

export function attic(k: Terrace) {
  const { m, solid, end, rod, box, place, strip } = k;
  const x0 = 8.036, x1 = gableX - .11, x = (x0 + x1) / 2, span = x1 - x0;
  const z = centreZ, edge = 4.471, knee = 2.185, ridge = 2.307;
  // This room stops at the first pair of interior doors. Hold all linings
  // below the original two planes of the roof, including at the knee walls.
  box(m.oak, x, -.049, z, span + .019, .098, 2 * edge + .041);
  end(m.plaster, x0 + .041, .082, [
    [z - edge, 0], [z - edge, knee], [z - ridge, high], [z + ridge, high],
    [z + edge, knee], [z + edge, 0], [z + .945, 0], [z + .945, 2.482],
    [z - .945, 2.482], [z - .945, 0],
  ]);
  box(m.plaster, x, high + .057, z, span + .017, .114, 2 * ridge + .083);
  for (const side of sides) {
    const u = z + side * edge;
    box(m.plaster, x, knee / 2, u, span, knee, .151);
    solid(m.walnut, x, .512, u - side * .084, span, 1.025, .054);
    solid(m.bronze, x, 1.029, u - side * .11, span, .046, .066);
    solid(m.wenge, x, .058, u - side * .121, span, .113, .043);
    // Shallow soffit above the wine cabinets and the two dining bays.
    const depth = edge - ridge, rise = high - knee;
    solid(m.plaster, x, (high + knee) / 2, z + side * (edge + ridge) / 2,
      span, .091, Math.hypot(depth, rise) + .075, side * Math.atan2(rise, depth));
    solid(m.wenge, x, knee, u - side * .112, span, .109, .128);
    solid(m.glow, x, knee + .027, u - side * .181, span - .121, .021, .013);
    for (const row of [0, 1]) {
      const centre = row ? 13.736 : 10.387;
      const diningZ = z + side * 2.38;
      board(k, centre, diningZ, 0, 1, 'leather', row * 5 + side * 3);
      pendant(k, centre, z + side * 1.852, 2 * row + (side < 0 ? 1 : 2));
      // Pleated fabric panels absorb the service noise along the lower
      // return wall. Leave both the pitch and the main circulation exposed.
      const length = 2.376;
      const position = (t: number, highEdge: boolean): [number, number, number] => {
        const f = side > 0 ? 1 - t : t;
        return [centre + length * (f - .5), highEdge ? 1.985 : 1.151,
          u - side * (.16 + .024 * Math.cos(f * pi * 34))];
      };
      strip(m.ochre, 68, position);
      for (const s of sides) {
        solid(m.walnut, centre + s * (length / 2 + .015), 1.568, u - side * .147, .042, .878, .089);
        solid(m.walnut, centre, 1.568 + s * .425, u - side * .146, length + .036, .04, .091);
      }
      for (let j = -4; j <= 4; ++j) {
        const dx = j * .216;
        rod(m.gold, [centre + dx, 1.237, u - side * .191],
          [centre + dx, 1.836 + .095 * Math.sin(j * 1.441), u - side * .191], .008);
      }
    }
  }
  for (const x of [8.443, 12.064, 15.536]) {
    solid(m.smoke, x, 3.449, z, .109, .152, 6.278);
    solid(m.gold, x, 3.397, z, .119, .013, 6.274);
    for (const side of sides) {
      rod(m.wenge, [x, knee - .068, z + side * (edge - .072)],
        [x, high - .061, z + side * (ridge - .05)], .144, .135, false);
      solid(m.wenge, x, knee / 2, z + side * (edge - .112), .154, knee, .167);
      rod(m.smoke, [x, 3.523, z + side * 2.015], [x, high, z + side * 1.106], .058, .06, false);
      rod(m.bronze, [x, 3.513, z + side * 2.983], [x, high, z + side * 2.295], .023);
    }
  }
  cellar(k);
  pendant(k, 13.135, z, 0);
  for (const side of sides) {
    place(15.254, 0, z + side * 3.72, 0, () => {
      k.pot(0, 0, .277, .562, 2.72 * side);
    });
  }
}
