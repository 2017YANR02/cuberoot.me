import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Point } from './space-shanghai-block';
import type { ClubPlan } from './space-shanghai-grand-tower-club-plan';
import { buds, joinery, plant } from './space-shanghai-grand-tower-club-detail';
import { porcelain } from './space-shanghai-grand-tower-club-tables';

// A silk landscape in shallow relief. Layer the ridgelines and leave
// the river at the colour of the ground. No photographic texture.
function landscape(k: Studio, x: number, y: number, z: number, width: number, h: number, sunset = false) {
  const { m, place, add, strip, rod } = k, { board } = joinery(k);
  place(x, y, z, 0, () => {
    board(m.wenge, 0, 0, 0, width + .178, h + .174, .061);
    board(m.gold, 0, 0, .031, width + .105, h + .109, .019);
    board(m.silk, 0, 0, .043, width + .078, h + .084, .012);
    board(m.washed, 0, 0, .052, width, h, .009);
    add(sunset ? m.petal : m.ochre, new THREE.CircleGeometry(h * .119, 24), width * (sunset ? -.18 : .188), h * .245, .059);
    for (let i = 0; i < 4; ++i) {
      const color = (sunset ? [m.grey, m.ochre, m.cabernet, m.walnut] : [m.linen, m.grey, m.jade, m.leaf])[i];
      const peak = (u: number) => {
        const t = u * 11.2 + 3.734 * i + (sunset ? 4.39 : 0);
        const range = .13 * Math.sin(t) + .056 * Math.sin(t * 2.861) + .036 * Math.cos(7.2 * t);
        return h * Math.max(-.115 - .095 * i, .162 - .128 * i + (.54 + .34 * Math.sin(5.38 * u)) * range);
      };
      strip(color, 56, (u, high) => [width * (u - .5), high ? peak(u) : h * (-.12 - .095 * i), .062 + i * .003]);
    }
    for (let i = 0; i < 8; i++) {
      const u = (i/8 - .38) * width;
      board(i % 3 ? m.gold : m.grey, u, h * (-.444 + .071 * Math.sin(5.31 * i)), .076, .076 + .012 * i, .004, .003);
    }
    for (let i = 0; i < 4; ++i) {
      const u = width * (sunset ? 1 : -1) * (.36 - .062 * i), v = h * (.321 + .048 * Math.cos(1.21 * i));
      for (const s of both) rod(m.wenge, [u, v, .074], [u + s * .045, v + .017, .076], .006, .004, false);
    }
  });
}

// A separate flowering plum panel above the console at the narrow end
// of the tower. The brush strokes taper around the spline, in the frame.
function plumScreen(k: Studio) {
  const { m, add } = k, { board } = joinery(k);
  board(m.walnut, 0, 0, 0, 2.383, 1.192, .076);
  board(m.gold, 0, 0, .04, 2.329, 1.142, .017);
  board(m.wenge, 0, 0, .052, 2.291, 1.108, .018);
  board(m.silk, 0, 0, .064, 2.181, .983, .013);
  add(m.linen, new THREE.CircleGeometry(.298, 32), .419, .133, .072);
  const stem = (points: Point[], width: number, z: number) => {
    const path = new THREE.SplineCurve(points.map(([x,y]) => new THREE.Vector2(x, y)));
    k.strip(m.walnut, 18, (t, high) => {
      const p = path.getPoint(t), v = path.getTangent(t), w = (high ? 1 : -1) * (.002 + (1-t) * width);
      return [p.x - w * v.y, p.y + w * v.x, z];
    });
    return path;
  };
  stem([[-1.08,-.273],[-.813,-.196],[-.576,-.216],[-.308,-.091],[.055,-.109],[.417,.053],[.71,.237],[.905,.359]], .028, .074);
  for (const [i, branch] of ([
    [[-.849,-.196],[-.737,.061],[-.482,.193],[-.406,.368]],
    [[-.601,-.217],[-.369,-.269],[-.175,-.387]],
    [[-.323,-.102],[-.183,.164],[.018,.261],[.082,.392]],
    [[.016,-.107],[.273,-.164],[.472,-.136],[.737,-.287]],
    [[.341,.023],[.408,.151],[.312,.359]],
    [[.687,.223],[.877,.154],[1.006,.253]],
  ] as Point[][]).entries()) {
    const curve = stem(branch, .009, .076);
    for (let j = 0; j < 5; ++j) {
      const p = curve.getPoint(.213 + j * .193), r = .026 + .011 * Math.cos(i + j * .85);
      for (let n = 0; n < 5; ++n) {
        const a = n * 2 * pi / 5 + .39 * j;
        const petal = new THREE.CircleGeometry(r * .784, 7).scale(.768, 1, 1).rotateZ(a);
        add((i + j) % 3 ? m.garnet : m.ochre, petal, p.x - r * Math.sin(a), p.y + r * Math.cos(a), .078 + n * .00051);
      }
      add(m.gold, new THREE.CircleGeometry(r * .392, 7), p.x, p.y, .082);
    }
  }
}

// Rounded barrel back, open across the front. The upholstered shell
// swells towards its crest, with narrow piping on the inner seam.
function loungeChair(k: Studio, x: number, z: number, angle: number, color: THREE.Material) {
  const { m, place, strip, disc, turn, add } = k;
  place(x, 0, z, angle, () => {
    disc(m.wenge, 0, .056, 0, .307, .112, .302, .99, 16);
    turn(color, 0, 0, 0, [[.331, .104], [.352, .112], [.369, .318], [.365, .339]], .975, 18);
    disc(color, 0, .34, 0, .358, .043, .356, 1, 16);
    turn(m.linen, 0, .35, .057, [[.301, 0], [.317, .027], [.311, .089], [.267, .116], [.102, .125]], 1.01, 16);
    add(m.linen, new THREE.CircleGeometry(.102, 16).rotateX(-pi/2).scale(1, 1, 1.01), 0, .475, .057);
    const sections = [[.349, .17], [.39, .3], [.413, .78], [.417, .93],
      [.394, 1], [.343, .982], [.301, .902], [.278, .384], [.299, .277]];
    const at = (u: number, n: number): [number, number, number] => {
      const [r, h] = sections[n], t = (u - .5) * 4.324;
      const top = .832 - .274 * (1 - Math.cos(t * .77));
      return [r * Math.sin(t), .12 + h * top, -r * Math.cos(t) + .022 - h * .048];
    };
    for (let i = 1; i < sections.length; ++i) {
      strip(i === 5 ? m.grey : color, 18, (u, side) => at(1 - u, side ? i : i - 1));
    }
    for (const s of both) {
      const p = s < 0 ? 0 : 1;
      const geo = new THREE.BufferGeometry();
      const points = sections.flatMap((_, n) => at(p, n));
      geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(sections.length * 2), 2));
      const ix = [0,1,8,1,7,8,1,2,7,2,6,7,2,3,6,3,4,6,4,5,6];
      geo.setIndex(s < 0 ? ix.reverse() : ix);
      const sides = geo.toNonIndexed();
      sides.computeVertexNormals();
      add(color, sides);
    }
    k.box(m.silk, 0, .592, -.179, .438, .253, .137, .053, -.168, -.065);
    for (const s of both) k.box(m.grey, s * .14, .587 - s * .0085, -.108,
      .013, .238, .004, 0, -.168, -.065);
  });
}

function settee(k: Studio) {
  const { m, box, place } = k, { board } = joinery(k);
  place(.722, 0, 3.469, -pi / 2, () => {
    board(m.wenge, 0, .063, 0, 2.112, .126, .781);
    box(m.linen, 0, .218, 0, 2.287, .243, .837, .065);
    box(m.linen, 0, .552, -.316, 2.284, .788, .198, .064, -.106);
    for (const s of both) {
      box(m.linen, 1.06 * s, .478, .065, .191, .441, .769, .069, .058);
      box(m.silk, .477 * s, .397, .087, .949, .168, .689, .069);
      box(m.silk, .47 * s, .707, -.158, .927, .513, .222, .093, -.164);
      box(s > 0 ? m.ochre : m.aqua, .715 * s, .674, .041, .379, .373, .163, .069, -.321, -.188 * s);
      box(m.linen, .721 * s, .7, .121, .018, .297, .012, 0, -.32, -.188 * s);
    }
  });
}

function tea(k: Studio, x: number, z: number, pot: boolean) {
  const { m, place, disc, turn, tube, add } = k, { board } = joinery(k);
  place(x, 0, z, .31, () => {
    const r = pot ? .468 : .398;
    disc(m.wenge, 0, .026, 0, r * .666, .052, r * .666, .93, 18);
    turn(m.walnut, 0, 0, 0, [[r * .56, .044], [.107, .091], [.086, .171],
      [.076, .412], [.171, .482], [.247, .497]], 1, 16);
    disc(m.gold, 0, .106, 0, .108, .025, .108, .95, 16);
    disc(m.walnut, 0, .511, 0, r, .057, r, 1.022, 22);
    disc(m.gold, 0, .543, 0, r * 1.015, .012, r * 1.015, 1, 22);
    disc(m.shell, 0, .552, 0, r * .952, .018, r * .952, 1, 22);
    porcelain(k, .186, .561, -.082);
    if (pot) {
      porcelain(k, -.124, .561, .181);
      place(-.103, .561, -.121, .577, () => {
        turn(m.satin, 0, 0, 0, [[.059, 0], [.081, .039], [.084, .084], [.057, .122],
          [.056, .13], [.037, .145], [.011, .147]], 1, 14);
        disc(m.gold, 0, .13, 0, .057, .009, .057, .95, 14);
        disc(m.gold, 0, .15, 0, .018, .016, .018, .87, 10);
        tube(m.satin, [[.07, .053, 0], [.12, .072, 0], [.145, .125, 0]], .014, 6);
        tube(m.satin, [[-.062, .034, 0], [-.113, .034, 0], [-.12, .096, 0], [-.069, .107, 0]], .011, 7);
      });
      buds(k, -.292, .561, .026);
    } else buds(k, -.164, .561, -.117, 5);
    place(.132, .561, .176, -.31, () => {
      board(m.silk, 0, .009, 0, .166, .018, .22);
      board(m.aqua, 0, .021, 0, .173, .006, .23);
      board(m.gold, 0, .025, -.03, .126, .004, .011);
      const ring = new THREE.RingGeometry(.021, .024, 18).rotateX(-pi / 2);
      add(m.gold, ring, 0, .025, .023);
    });
  });
}

function lamp(k: Studio, x: number, y: number, z: number, low = false) {
  const { m, disc, turn } = k;
  const pole = low ? .413 : 1.288, r = low ? .149 : .215;
  disc(m.walnut, x, y + .026, z, .145, .052, .145, .85, 16);
  disc(m.gold, x, y + .062, z, .106, .024, .106, .67, 12);
  disc(m.gold, x, y + pole / 2, z, .018, pole, .018, 1, 10);
  turn(m.glow, x, y + pole, z, [[r, -.075], [r * .72, .215], [r * .707, .211], [r * .979, -.076]], 1, 20);
  disc(m.gold, x, y + pole - .075, z, r, .012, r, 1, 20);
  disc(m.silk, x, y + pole + .215, z, r * .716, .008, r * .716, 1, 20);
}

function consoleTable(k: Studio, width: number) {
  const { m, turn, rod, ball } = k, { board } = joinery(k);
  for (const s of both) {
    board(m.walnut, width * .425 * s, .381, .304, .111, .762, .386);
    board(m.gold, width * .426 * s, .047, .304, .121, .094, .394);
  }
  board(m.walnut, 0, .702, .304, width * .888, .158, .381);
  board(m.shell, 0, .783, .304, width, .052, .482);
  board(m.gold, 0, .741, .48, width * .975, .034, .057);
  lamp(k, width * .358, .809, .327, true);
  turn(m.jade, -.574, .809, .328, [[.076, 0], [.107, .034], [.118, .127], [.071, .197], [.065, .243],
    [.081, .251], [.068, .262], [.055, .24]], 1, 14);
  for (let i = 0; i < 5; i++) {
    const x = -.576 + .071 * (i - 2), z = .327 + .106 * Math.cos(2.4 * i), h = 1.315 + .086 * Math.cos(i * 4);
    rod(m.leaf, [-.574, 1.017, .328], [x, h, z], .007, .006, false);
    ball(m.leaf, (x - .574) * .5, 1.12, z, .042, .114, .021, 5, -.31, .4 * (2 - i));
    ball(m.petal, x, h, z, .021, .026, .022, 5);
    for (let j = 0; j < 5; ++j) {
      const a = j * 1.257;
      ball(m.silk, x + .033 * Math.sin(a), h + .034 * Math.cos(a), z - .007, .027, .042, .016, 5, -.318, -a);
    }
  }
}

function mediaWall(k: Studio) {
  const { m, place } = k, { board, face } = joinery(k);
  // Free-standing wall with a through passage at both ends.
  place(3.95, 0, 4.716, -pi / 2, () => {
    board(m.wenge, 0, 1.441, 0, 3.288, 2.882, .191);
    for (let i = 0; i < 4; i++) for (const s of both) {
      const x = (i - 1.5) * .817;
      face(m.oak, 4, 11, (u, v) => [x + (u - .5) * s * .805, 2.769 - 2.665 * v, .098 * s]);
      board(m.gold, x - .408, 1.427, s * .099, .008, 2.654, .007);
    }
    board(m.bronze, 0, 1.712, .129, 1.458, .838, .064);
    board(m.piano, 0, 1.712, .162, 1.434, .812, .021);
    k.pane(0, 1.712, .175, 1.422, .799);
    board(m.silver, 0, 1.311, .176, .103, .009, .005);
    board(m.piano, 0, 1.206, .151, .982, .047, .063);
    for (const s of both) {
      board(m.walnut, 1.532 * s, 1.388, 0, .164, 2.762, .314);
      board(m.glow, 1.455 * s, 1.467, .119, .018, 2.35, .02);
    }
    place(0, 0, -.145, pi, () => landscape(k, 0, 1.608, 0, 1.982, .906, true));
  });
}

export function salon(k: Studio, plan: ClubPlan) {
  const { m } = k;
  mediaWall(k);
  settee(k);
  tea(k, 1.934, 3.438, true);
  loungeChair(k, 2.884, 2.466, .836, m.aqua);
  loungeChair(k, 2.808, 4.461, 2.346, m.ochre);
  plant(k, .61, .834, 1.31);
  lamp(k, .64, 0, 1.809);
  k.place(.103, 0, 3.54, -pi / 2, () => landscape(k, 0, 1.736, .019, 1.77, .854));
  k.span(plan.floor[1], plan.floor[2], () => {
    k.place(0, 1.83, .145, 0, () => plumScreen(k));
    consoleTable(k, 2.637);
  });
  tea(k, 15.264, 5.112, false);
  loungeChair(k, 14.503, 4.316, -.663, m.ochre);
  loungeChair(k, 15.096, 6.194, -2.94, m.aqua);
  lamp(k, 13.844, 0, 4.736);
  plant(k, 15.787, 8.54, 1.124);
}
