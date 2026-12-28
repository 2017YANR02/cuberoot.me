import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import { guestService } from './space-bund-regent-interiors-service';
import type { Vec3 } from './space-state';
import { fitting, fabric, lampshade, orchids, television } from './space-shanghai-kempinski-suite-detail';

function pendant(k: Studio) {
  const { m, rod, disc, ball, place } = k;
  disc(m.wenge, 0, 2.899, 0, .119, .044, .119, 1, 16);
  disc(m.silver, 0, 2.866, 0, .092, .023, .092, 1, 16);
  rod(m.silver, [0, 2.869, 0], [0, 2.589, 0], .023);
  place(0, 0, 0, -.383, () => {
    rod(m.silver, [-.58, 2.58, 0], [.58, 2.58, 0], .041);
    // A soft hanging ribbon spans two chased metal end caps. The lower
    // edge of each strand follows the catenary visible over the round table.
    for (const s of both) {
      const x = s * .568;
      ball(m.silver, x, 2.575, 0, .076, .069, .073, 10);
      for (let i = 0; i < 7; ++i) {
        const a = pi * 2 * i / 7, radius = .05;
        const p = x + radius * Math.cos(a), q = radius * Math.sin(a);
        const y = 1.99 + .083 * Math.sin(a);
        rod(i % 2 ? m.silver : m.glow, [p, y, q], [p, 2.562, q], .013, .011, false);
        ball(m.silver, p, y - .006, q, .011, .023, .009, 5);
      }
    }
    for (let j = 0; j < 11; ++j) {
      const strand = (u: number, v: number): Vec3 => {
        const t = j / 10;
        const drop = .186 + .135 * t + .037 * Math.cos(7 * u - 3 * t);
        return [1.119 * (u - .5), 2.553 - drop * Math.sin(pi * u) - v * .012,
          (t - .5) * .109 + .061 * Math.sin(2 * pi * u + .628 * j) * Math.sin(pi * u)];
      };
      const mat = j % 4 ? m.glow : m.silver;
      fabric(k, mat, 20, 1, strand);
      fabric(k, mat, 20, 1, (u, v) => {
        const [x, y, z] = strand(1 - u, v);
        return [x, y - .001, z - .002];
      });
    }
  });
}

function dining(k: Studio) {
  const { m, place, disc, rod, turn } = k;
  const { pedestal, diningChair } = furniture(k);
  pedestal(0, 0, .647, .76, m.wenge, m.walnut);
  disc(m.wenge, 0, .011, 0, .371, .021, .371, 1, 24);
  for (let i = 0; i < 4; ++i) {
    place(0, 0, 0, pi * .5 * i + .17, () => {
      diningChair(0, -.881, 0, m.cabernet);
      // Piped back seams and a contrasting woven centre section.
      for (const s of both) fitting(k, m.walnut, s * .227, .698, -1.176, .012, .252, .008, -.129);
      for (let row = -3; row <= 3; row++) {
        const y = .71 + row * .032;
        k.tone(.79, () => fitting(k, m.cabernet, 0, y, -1.18 + row * .00414, .394, .008, .011, -.129));
      }
      disc(m.linen, 0, .762, -.439, .166, .004, .161, 1, 24);
      turn(m.satin, 0, .764, -.439, [[.076, 0], [.134, .013], [.13, .02], [.09, .011], [.004, .011]], 1, 20);
      disc(m.satin, 0, .774, -.439, .018, .005);
      fitting(k, m.silk, 0, .792, -.423, .115, .018, .152);
      fitting(k, m.gold, 0, .803, -.454, .119, .006, .033);
      fitting(k, m.satin, -.162, .77, -.388, .064, .017, .022);
      for (const s of both) rod(m.walnut, [-.162 + s * .009, .782, -.553], [-.162 + s * .009, .782, -.321], .007);
    });
  }
  orchids(k, .011, .76, 0, .323, false);
  pendant(k);
}

// Rolled lacquer bridge with a recessed glass inset, open below the arch.
function lowTable(k: Studio) {
  const { m, add, pane, place } = k;
  const { fruit, teaCup } = furniture(k);
  const bridge = new THREE.Shape();
  bridge.moveTo(-.699, .008);
  bridge.lineTo(-.699, .203);
  bridge.bezierCurveTo(-.699, .341, -.633, .409, -.497, .409);
  bridge.lineTo(.497, .409);
  bridge.bezierCurveTo(.633, .409, .699, .341, .699, .203);
  bridge.lineTo(.699, .008);
  bridge.lineTo(.598, .008);
  bridge.bezierCurveTo(.584, .202, .543, .315, .408, .315);
  bridge.lineTo(-.408, .315);
  bridge.bezierCurveTo(-.543, .315, -.584, .202, -.598, .008);
  bridge.closePath();
  add(m.wenge, new THREE.ExtrudeGeometry(bridge, { depth: .709, bevelEnabled: false, curveSegments: 7 }), 0, 0, -.3545);
  for (const s of both) fitting(k, m.piano, .648 * s, .007, 0, .09, .014, .68);
  fitting(k, m.silver, 0, .411, 0, 1.002, .006, .647);
  pane(0, .415, 0, .991, .643, true);
  fruit(-.237, .416, .092);
  place(.219, .416, -.07, .147, () => {
    fitting(k, m.wenge, 0, .009, 0, .388, .019, .279);
    for (const s of both) teaCup(.093 * s, .019, 0);
  });
}

// Small silk landscape in the same timber and metal as the bed frames.
// Separate overlapping ridgelines give the silhouette a thin gilt edge.
function silkPanel(k: Studio) {
  const { m, add } = k;
  fitting(k, m.wenge, 0, 0, 0, 1.919, .846, .054);
  fitting(k, m.gold, 0, 0, .027, 1.89, .817, .006);
  fitting(k, m.silk, 0, 0, .031, 1.866, .792, .003);
  add(m.gold, new THREE.CircleGeometry(.116, 28), -.385, .091, .034);
  const colours = [m.tea, m.olive, m.grey, m.walnut];
  for (const [i, colour] of colours.entries()) {
    const ridge = (u: number) => {
      const fold = Math.sin(18 * u + 1.91 * i) + .4 * Math.cos(31 * u - .8 * i);
      return .05 - .089 * i + .087 * Math.cos(6.4 * u + .86 * i) + (.046 - .009 * i) * fold;
    };
    const z = .036 + .002 * i;
    fabric(k, colour, 48, 1, (u, v) => [1.702 * (u - .5), v ? -.334 : ridge(u), z]);
    fabric(k, m.gold, 48, 1, (u, v) => [1.702 * (u - .5), ridge(u) + (1 - v) * .007, z]);
  }
}

function conversation(k: Studio) {
  const { m, box, place, add, turn, disc } = k;
  const { sofa, armchair } = furniture(k);
  sofa(2.446, 12.192, pi, 2.308, m.boucle, [m.linen, m.cabernet, m.olive]);
  place(2.446, 1.647, 12.71, pi, () => silkPanel(k));
  disc(m.wenge, 3.376, .016, 10.968, .33, .032);
  armchair(3.376, 10.968, 1.418, m.boucle, 1.094, m.linen);
  place(2.072, 0, 11.099, pi / 2, () => lowTable(k));
  // A low backless banquette with twin bolsters leaves the view over the
  // river free from seated eye height. Welted caps hold the two cushions.
  place(.821, 0, 11.04, -pi / 2, () => {
    fitting(k, m.wenge, 0, .053, 0, 1.671, .106, .532);
    box(m.boucle, 0, .231, 0, 1.783, .296, .673, .065);
    fabric(k, m.boucle, 20, 16, (u, v) => {
      const x = (u - .5) * 1.677, a = (v - .5) * 3.78;
      const crown = .013 * Math.cos(x * 3.5) - .012 * Math.exp(-130 * (.69 - Math.abs(x)) ** 2);
      return [x, .395 + (.066 + crown) * Math.cos(a), .334 * Math.sin(a)];
    });
    for (const s of both) {
      k.rod(m.linen, [-.809, .398, s * .333], [.809, .398, s * .333], .009, .009, false);
      const x = s * .845;
      box(m.boucle, x, .375, 0, .146, .426, .697, .068);
      add(m.linen, new THREE.CylinderGeometry(.107, .107, .607, 20).rotateX(pi / 2), x * .824, .553, .009);
      for (const a of both) {
        add(m.silk, new THREE.CylinderGeometry(.096, .096, .013, 16).rotateX(pi / 2), x * .824, .553, .009 + a * .305);
        k.ball(m.grey, x * .824, .553, .009 + a * .312, .015, .015, .006, 6);
      }
    }
  });
  box(m.wenge, .768, .269, 12.397, .653, .538, .543, .017);
  disc(m.gold, .768, .548, 12.397, .13, .019);
  turn(m.petal, .768, .556, 12.397, [[.091, 0], [.136, .059], [.139, .133],
    [.118, .211], [.052, .265], [.034, .294], [.024, .321]], 1, 22);
  disc(m.silver, .768, .877, 12.397, .017, .171);
  lampshade(k, .768, .919, 12.397, .201);
}

function receptionPanel(k: Studio) {
  const { m } = k;
  fitting(k, m.wenge, 1.927, 1.376, 7.382, 2.917, 2.752, .091);
  for (let i = 0; i < 12; ++i) {
    const x = 1.922 + (i - 5.5) * .239;
    fitting(k, m.walnut, x, 1.469, 7.428, .233, 2.339, .02);
    fitting(k, m.wenge, x - .093, 1.472, 7.437, .015, 2.319, .008);
  }
  television(k, 2.097, 1.545, 7.491, 1.293);
  fitting(k, m.wenge, 2.1, .335, 7.523, 1.975, .662, .336);
  for (let i = 0; i < 4; ++i) {
    fitting(k, m.walnut, 1.37 + i * .486, .331, 7.699, .47, .539, .026);
    fitting(k, m.gold, 1.37 + i * .486, .518, 7.72, .104, .018, .014);
  }
  fitting(k, m.shell, 2.104, .684, 7.53, 2.001, .036, .411);
  // Cabinet of glassware sits at the curtain return.
  fitting(k, m.piano, .793, 1.351, 7.448, .601, 2.701, .037);
  for (const x of [.521, 1.063]) fitting(k, m.wenge, x, 1.35, 7.602, .041, 2.698, .346);
  for (const y of [.157, .669, 1.132, 1.611, 2.094, 2.564]) {
    fitting(k, m.gold, .794, y, 7.604, .506, .024, .331);
    if (y > .7) fitting(k, m.glow, .79, y - .023, 7.577, .39, .007, .016);
  }
  for (let j = 0; j < 2; j++) {
    const y = j ? 1.623 : 1.144;
    for (const s of both) furniture(k).wineGlass(.79 + s * .111, y, 7.642);
  }
  for (const s of both) furniture(k).bottle(.79 + s * .091, .681, 7.625, s < 0 ? .255 : .296, m.olive);
  k.pane(.791, 1.362, 7.782, .519, 2.408);
  fitting(k, m.gold, .999, 1.272, 7.794, .012, .186, .022);
}

function drinks(k: Studio) {
  const { m, box, rod } = k;
  const { espresso, teaPot, teaBowl } = guestService(k);
  fitting(k, m.wenge, 0, 1.337, .043, 2.046, 2.674, .079);
  fitting(k, m.walnut, 0, .43, .292, 1.951, .834, .549);
  fitting(k, m.shell, 0, .86, .313, 1.984, .046, .594);
  for (const s of both) {
    fitting(k, m.wenge, .492 * s, .458, .571, .954, .749, .044);
    fitting(k, m.walnut, .493 * s, .452, .596, .891, .651, .027);
    fitting(k, m.silver, .113 * s, .611, .624, .022, .279, .033);
    fitting(k, m.wenge, 1.005 * s, 1.314, .292, .043, 2.628, .599);
    fitting(k, m.walnut, .491 * s, 2.265, .228, .967, .723, .333);
  }
  fitting(k, m.silver, 0, 1.882, .226, 1.976, .034, .346);
  fitting(k, m.glow, 0, 1.856, .287, 1.851, .014, .027);
  fitting(k, m.shell, 0, 1.379, .089, 1.978, .99, .036);
  espresso(-.614, .883, .261);
  // Drinks tray with porcelain tea service, teabags and two bottles.
  box(m.wenge, .047, .896, .364, .579, .027, .378, .012);
  teaPot(.061, .911, .297, .15);
  for (const s of both) {
    teaBowl(.065 + s * .124, .911, .431);
    furniture(k).bottle(.666 + s * .103, .884, .298, .274, m.tea);
  }
  fitting(k, m.wenge, .652, .911, .481, .437, .056, .112);
  for (let i = 0; i < 6; ++i) {
    const x = .487 + .064 * i;
    fitting(k, i % 2 ? m.olive : m.grey, x, .958, .478, .048, .061, .025, -.316);
    rod(m.gold, [x - .019, .963, .491], [x + .019, .963, .491], .003, .002, false);
  }
}

function entry(k: Studio) {
  const { m, box, rod, place } = k;
  // The inner face of the closed entry door, complete with latch, latch
  // guard, cylinder, peephole and overhead closer. No public corridor here.
  place(7.346, 0, 10.507, pi / 2, () => {
    fitting(k, m.wenge, 0, 1.178, .037, 1.31, 2.356, .091);
    fitting(k, m.walnut, 0, 1.124, .086, 1.101, 2.248, .038);
    for (const s of both) {
      fitting(k, m.gold, s * .565, 1.145, .092, .009, 2.275, .015);
      fitting(k, m.wenge, s * .411, 1.213, .108, .014, 1.676, .013);
    }
    for (const y of [.379, 2.05]) fitting(k, m.wenge, 0, y, .109, .819, .016, .012);
    fitting(k, m.wenge, .424, 1.078, .127, .089, .256, .054);
    fitting(k, m.gold, .424, 1.097, .158, .072, .241, .016);
    rod(m.silver, [.427, 1.047, .159], [.427, 1.047, .202], .035);
    rod(m.silver, [.427, 1.047, .201], [.258, 1.047, .201], .026);
    rod(m.gold, [0, 1.588, .101], [0, 1.588, .132], .044);
    rod(m.piano, [0, 1.588, .132], [0, 1.588, .136], .024);
    fitting(k, m.silver, .447, 1.415, .129, .066, .069, .052);
    rod(m.silver, [.441, 1.418, .156], [.599, 1.418, .137], .017);
    box(m.silver, -.308, 2.192, .154, .305, .094, .081, .011);
    rod(m.gold, [-.302, 2.189, .203], [-.062, 2.262, .12], .017);
    fitting(k, m.wenge, -.812, 1.209, .032, .171, .269, .057);
    for (let j = 0; j < 3; j++)
      fitting(k, m.gold, -.812, 1.135 + .061 * j, .064, .129, .047, .014, -.132);
  });
  // Luggage stand, ribbed carry-on, leather corner guards and swing handle.
  place(7.315, 0, 11.935, pi / 2, () => {
    fitting(k, m.wenge, 0, .224, .329, 1.312, .448, .574);
    for (let i = 0; i < 8; ++i) fitting(k, m.gold, -.54 + .154 * i, .457, .325, .033, .018, .563);
    box(m.olive, .012, .573, .327, .764, .217, .493, .069);
    for (let i = 0; i < 9; ++i) box(m.olive, -.273 + .071 * i, .671, .324, .033, .038, .401, .016);
    for (const s of both) {
      fitting(k, m.walnut, s * .245, .693, .329, .046, .013, .467);
      fitting(k, m.walnut, s * .245, .584, .574, .046, .219, .018);
      fitting(k, m.gold, s * .245, .581, .591, .062, .051, .017);
    }
    k.tube(m.wenge, [[-.096, .564, .572], [-.081, .57, .637], [.081, .57, .637], [.096, .564, .572]], .012, 9);
  });
  place(5.133, 0, 12.658, pi, () => {
    fitting(k, m.wenge, 0, .491, .243, 2.169, .088, .47);
    for (const s of both) fitting(k, m.walnut, s * .937, .225, .217, .122, .45, .384);
    box(m.grey, 0, .579, .218, 2.129, .118, .427, .043);
    // Abstract Huangpu bend, picked out in gold over a pair of silk panels.
    for (const s of both) {
      fitting(k, m.wenge, s * .417, 1.643, .018, .79, 1.189, .107);
      fitting(k, m.silk, s * .417, 1.643, .078, .731, 1.121, .019);
      for (let i = 0; i < 12; ++i) fabric(k, i % 4 ? m.olive : m.gold, 1, 31, (u, v) =>
        [s * .417 + .116 * Math.sin(pi * 2 * v + s + .12 * i) + .022 * (i - 5.65) + u * .012,
          2.146 - v, .093 + .0009 * i]);
    }
  });
}

export function salon(k: Studio) {
  receptionPanel(k);
  k.place(2.09, 0, 8.949, 0, () => dining(k));
  conversation(k);
  k.place(7.339, 0, 8.543, pi / 2, () => drinks(k));
  entry(k);
}
