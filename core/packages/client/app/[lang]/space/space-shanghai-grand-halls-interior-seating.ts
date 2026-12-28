import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import { room, type HallKit } from './space-shanghai-grand-halls-interior-kit';

type Section = [height: number, width: number, depth: number, radius: number, setback: number];

// Stitched cushions are stacked cross sections. The back rakes towards the
// picture wall and the seat bellies out, while the arm facings stay upright.
function cushion(k: HallKit, x: number, rings: Section[], detail: boolean) {
  const vertices: number[] = [], indices: number[] = [];
  const steps = detail ? 3 : 2, count = 4 * (steps + 1);
  for (const [row, [y, w, d, r, z]] of rings.entries()) {
    for (let edge = 0; edge < 4; ++edge) {
      const a = edge * pi / 2;
      const centerX = x + (w * .5 - r) * (edge === 0 || edge === 3 ? 1 : -1);
      const centerZ = z + (d * .5 - r) * (edge < 2 ? 1 : -1);
      for (let i = 0; i <= steps; ++i) {
        const t = a + i * pi / (2 * steps);
        const j = vertices.length / 3, next = row * count + (j + 1) % count;
        vertices.push(centerX + r * Math.cos(t), y, centerZ + r * Math.sin(t));
        if (row) indices.push(j - count, j, next, next, next - count, j - count);
      }
    }
  }
  for (const upper of [false, true]) {
    const row = upper ? rings.length - 1 : 0;
    const [y,,,, z] = rings[row];
    const at = vertices.length / 3;
    vertices.push(x, y + (upper ? .009 : 0), z);
    for (let j = 0; j < count; ++j) {
      const a = row * count + j, b = row * count + (j + 1) % count;
      if (upper) indices.push(at, b, a);
      else indices.push(at, a, b);
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(vertices.length / 3 * 2), 2));
  shape.setIndex(indices);
  shape.computeVertexNormals();
  k.add(k.m.tweed, shape);
}

function chair(k: HallKit, principal = false) {
  const { m, bar, tube } = k;
  bar(m.timber, 0, .027, -.004, .921, .054, .784);
  bar(m.piping, 0, .083, -.012, 1.049, .081, .939);
  bar(m.tweed, 0, .126, -.012, 1.051, .047, .937);
  cushion(k, 0, [
    [.143, .715, .66, .039, .096],
    [.181, .753, .718, .051, .101],
    [.398, .764, .727, .073, .101],
    [.446, .714, .668, .076, .106],
  ], principal);
  cushion(k, 0, [
    [.145, 1.013, .217, .044, -.35],
    [.459, 1.037, .287, .069, -.323],
    [.61, 1.042, .294, .083, -.331],
    [.932, 1.006, .241, .081, -.382],
    [.995, .938, .17, .074, -.38],
  ], principal);
  for (const s of both) {
    const arm = .446 * s;
    cushion(k, arm, [
      [.138, .152, .728, .029, .091],
      [.564, .163, .718, .031, .092],
      [.601, .144, .68, .027, .089],
    ], principal);
    bar(m.timber, arm, .618, .09, .161, .041, .74);
    bar(m.walnut, arm, .639, .09, .153, .015, .732);
    bar(m.timber, s * .366, .368, .107, .022, .485, .705);
    if (principal) bar(m.gold, arm, .606, .464, .139, .009, .009);
  }
  if (principal) {
    tube(m.piping, [[-.29, .432, .447], [0, .432, .447], [.29, .432, .447]], .0032, 4);
    tube(m.piping, [[-.431, .936, -.262], [-.391, .951, -.271],
      [0, .953, -.272], [.391, .951, -.271], [.431, .936, -.262]], .0037, 12);
  }
}

function teaCup(k: HallKit, x: number, top: number, z: number, side: number, principal: boolean) {
  const { m, turn, disc, tube, place } = k;
  place(x, top, z, side * .14, () => {
    const n = principal ? 14 : 9;
    turn(m.tea, 0, 0, 0, [[.026, 0], [.039, .012], [.044, .089], [.046, .093],
      [.041, .095], [.034, .102], [.007, .108]], 1, n);
    disc(m.tea, 0, .111, 0, .01, .01, .01, .82, 7);
    tube(m.tea, [[side * .042, .079, 0], [side * .065, .072, 0],
      [side * .059, .036, 0], [side * .036, .026, 0]], .0048, principal ? 7 : 4);
    if (principal) {
      disc(m.gold, 0, .0041, 0, .069, .006, .069, 1, 15);
      disc(m.tea, 0, .008, 0, .066, .0041, .066, 1, 15);
      k.ring(m.gold, 0, .094, 0, .044, .0013, .044, false, 16);
    }
  });
}

// Three alternating folded orange bracts and the fine tip form a single
// heliconia stem. Broad recurved leaves hide the foot of the arrangement.
function arrangement(k: HallKit) {
  const { m, rod, ball, strip, place, turn, disc } = k;
  disc(m.timber, 0, .016, 0, .137, .032, .116, 1, 16);
  turn(m.edge, 0, .028, 0, [[.115, 0], [.148, .029], [.159, .104], [.169, .118], [.143, .127]], .78, 18);
  for (let j = 0; j < 17; ++j) {
    const r = .248 + .051 * Math.cos(1.389 * j), h = .23 + .073 * Math.cos(j * 7.79);
    place(0, 0, 0, 2.4 * j, () => {
      const colour = j % 3 ? m.leaf : m.shoot;
      for (const s of both) {
        strip(colour, 5, (f, side) => {
          const spread = (side === (s < 0) ? 1 : 0) * Math.sin(Math.PI * (.964 * f + .024));
          return [.061 + (r - .061) * f, .144 + (h - .144) * f + .09 * Math.sin(pi * f) - .029 * spread,
            .069 * s * spread];
        });
      }
    });
  }
  for (let j = 0; j < 7; ++j) {
    const height = .767 - .056 * j, span = .037 + .032 * j;
    place(0, 0, 0, 2.399 * j, () => {
      rod(m.leaf, [0, .089, 0], [span, height, 0], .0061);
      for (let i = 0; i < 4; ++i) {
        const y = height - i * .057, x = y / height * span;
        const sign = i % 2 ? -1 : 1;
        ball(i < 3 ? m.flame : m.apricot, x + sign * .021, y - .018, .004,
          .022, .066, .012, 6, .14, -sign * .66);
        ball(m.flame, x + sign * .041, y + .009, -.008, .013, .047, .011, 5, -.31, -sign * .77);
      }
    });
  }
  for (let j = 0; j < 8; ++j) {
    place(0, 0, 0, .785 * j, () => {
      const y = .287 + .038 * Math.cos(j * 13.478);
      rod(m.leaf, [.112, .108, 0], [.19, y, 0], .0056);
      for (let i = 0; i < 4; ++i) {
        const a = pi * .5 * i;
        ball(j % 3 ? m.tea : m.apricot, .195 + .017 * Math.sin(a), y, .02 * Math.cos(a),
          .02, .029, .017, 5, .39 * Math.cos(a), -.62 * Math.sin(a));
      }
    });
  }
}

function table(k: HallKit, principal = false, second = false) {
  const { m, bar, disc, tube } = k;
  const w = principal ? .952 : .629, top = principal ? .592 : .568;
  bar(m.walnut, 0, top - .023, 0, w, .046, .739);
  bar(m.timber, 0, top - .055, 0, w - .027, .026, .697);
  bar(m.walnut, 0, top - .157, -.006, w - .075, .182, .642);
  bar(m.timber, 0, .086, 0, w - .065, .044, .669);
  for (const s of both) {
    for (const z of [-.302, .302]) bar(m.walnut, s * (w / 2 - .049), .252, z, .056, .504, .067);
    bar(m.walnut, s * (w / 2 - .054), .241, 0, .041, .279, .573);
  }
  if (principal) {
    bar(m.walnut, 0, .235, .294, .841, .289, .043);
    bar(m.timber, 0, .286, .319, .729, .304, .015);
    bar(m.walnut, 0, .285, .331, .683, .251, .018);
    for (const s of both) {
      bar(m.edge, 0, .285 + s * .132, .345, .683, .009, .016);
      bar(m.edge, s * .347, .286, .34, .008, .269, .012);
      disc(m.socket, s * .397, top + .012, -.162, .057, .024, .057, 1, 14);
      tube(m.socket, [[s * .397, top + .019, -.162], [s * .433, top + .118, -.161],
        [s * .531, top + .299, -.176], [s * .59, top + .331, -.177]], .0057, 10);
      bar(m.socket, s * .606, top + .335, -.177, .061, .021, .022, 0, s * .21);
      bar(m.tea, s * .244, top + .032, .247, .149, .068, .0053, -.308);
      bar(m.tea, s * .244, top + .032, .227, .148, .067, .005, .305);
      teaCup(k, s * .381, top, .106, s, true);
    }
    k.place(0, top, -.049, 0, () => arrangement(k));
  } else {
    for (const s of both) {
      bar(m.timber, 0, top - .154 + s * .073, .319, w - .127, .012, .012);
      if (!second) teaCup(k, .159 * s, top, .019, s, false);
    }
    if (!second) bar(m.gold, 0, top - .15, .321, .086, .018, .018);
  }
}

function loudspeakers(k: HallKit) {
  const { m, bar, disc, rod, place } = k;
  for (const s of both) place(s * 11.04, 0, -9.02, s * .325, () => {
    disc(m.socket, 0, .023, 0, .251, .046, .251, .9, 16);
    rod(m.socket, [0, .033, 0], [0, 1.235, 0], .041);
    disc(m.edge, 0, 1.093, 0, .044, .11, .044, 1, 8);
    bar(m.socket, 0, 1.514, 0, .471, .667, .343);
    bar(m.timber, 0, 1.505, .177, .401, .598, .014);
    for (let i = 0; i < 16; ++i) bar(m.socket, 0, 1.239 + i * .035, .186, .401, .026, .013);
  });
}

export function meeting(k: HallKit) {
  // Forty side seats in facing pairs, plus two principals. The room can
  // be set for up to 100. This smaller meeting leaves the rear aisles open.
  for (const s of both) {
    k.place(1.077 * s, 0, room.head, .107 * s, () => chair(k, true));
    for (const distance of [room.aisle, room.second]) {
      const second = distance === room.second;
      const pitch = 2.84;
      k.place(s * distance, 0, second ? -.036 : .018, s * pi / 2, () => {
        for (let j = -2; j <= 2; ++j) {
          for (const direction of both)
            k.place(j * pitch + direction * .542, 0, 0, 0, () => chair(k));
        }
        for (let j = -2.5; j <= 2.5; ++j)
          k.place(j * pitch, 0, .021, 0, () => table(k, false, second));
      });
    }
  }
  k.place(0, 0, room.head + .058, 0, () => table(k, true));
  loudspeakers(k);
}
