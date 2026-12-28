import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { robeSkirt } from './space-bund-regent-interiors-linen';
import { board, socket, tau } from './space-shanghai-west-mgm-detail';

// This case sits on the luggage bench in the dressing room. A second case
// can also be fitted on the bell cart before it reaches the passenger lifts.
export function valise(k: Studio, x: number, y: number, z: number, yaw: number, warm: boolean, stacked = false) {
  const { m } = k;
  k.place(x, y, z, yaw, () => {
    const shell = warm ? m.ochre : m.aqua;
    k.box(shell, 0, .17, 0, .655, .302, .416, .047);
    for (const s of both) {
      for (const a of both) {
        k.ball(m.bronze, .285 * s, .041, .167 * a, .041, .041, .038, 8);
        board(k, m.walnut, .187 * s, .173, .208 * a, .051, .262, .018);
        board(k, m.gold, .187 * s, .193, .218 * a, .058, .058, .012);
      }
      board(k, m.walnut, .187 * s, .322, 0, .053, .016, .397);
      board(k, m.gold, 0, .221, .21 * s, .584, .01, .013);
      board(k, m.gold, .337 * s, .215, 0, .019, .031, .171);
    }
    if (stacked) {
      board(k, m.bronze, 0, .317, .01, .172, .02, .047);
      return;
    }
    k.tube(m.bronze, [[-.083, .299, 0], [-.068, .369, 0], [.067, .369, 0], [.083, .299, 0]], .016, 8);
  });
}

function robe(k: Studio, seed: number) {
  const { m } = k;
  k.tube(m.gold, [[0, 2.001, 0], [0, 2.13, 0], [0, 2.184, .014], [0, 2.164, .053]], .009, 8);
  for (const s of both) k.rod(m.walnut, [0, 2.051, 0], [.231 * s, 1.946, 0], .032);
  k.box(m.duvet, 0, 1.745, 0, .398, .481, .146, .051);
  robeSkirt(k, seed);
  for (const s of both) {
    k.box(m.silk, s * .207, 1.716, 0, .119, .509, .159, .048, 0, s * .159);
    board(k, m.duvet, s * .067, 1.789, .077, .059, .413, .036, 0, -.297 * s);
    board(k, m.silk, s * .036, 1.334, .106, .043, .377, .019, -.055, .088 * s);
  }
  k.box(m.silk, 0, 1.533, .01, .398, .061, .197, .026);
}

function dressing(k: Studio) {
  const { m } = k;
  // Wardrobe opens to the right, with a person-width path beside the rail.
  board(k, m.walnut, .789, 1.307, 8.067, 1.422, 2.614, .079);
  board(k, m.maple, 1.404, 1.304, 8.171, .086, 2.608, .193);
  board(k, m.maple, 1.404, 1.302, 11.423, .086, 2.604, 1.273);
  board(k, m.walnut, 1.404, 2.459, 9.51, .099, .35, 2.595);
  for (const z of [8.418, 8.995, 9.572, 10.149]) board(k, m.gold, 1.413, 2.269, z, .102, .036, .037);
  k.place(.072, 0, 10.07, -pi / 2, () => {
    board(k, m.walnut, 0, .105, .287, 3.941, .191, .552);
    board(k, m.maple, 0, 2.319, .277, 3.937, .061, .531);
    board(k, m.glow, 0, 2.283, .433, 3.861, .023, .024);
    for (const u of [-1.95, -.53, .691, 1.949]) {
      board(k, m.walnut, u, 1.312, .271, .036, 2.613, .545);
    }
    k.rod(m.gold, [-1.945, 2.147, .298], [-.533, 2.147, .298], .024);
    for (const i of [0, 1]) k.place(-1.581 + i * .592, 0, .29, .371, () => robe(k, i + .343));
    for (const s of both) {
      k.box(m.duvet, -1.248 + .097 * s, .224, .313, .132, .052, .287, .024);
      k.box(m.silk, -1.248 + .097 * s, .255, .366, .136, .062, .139, .02);
    }
    for (let i = 0; i < 5; ++i) board(k, m.walnut, .081, .61 + i * .332, .296, 1.18, .037, .514);
    k.box(m.piano, .079, 1.097, .251, .53, .276, .38, .017);
    board(k, m.silver, .079, 1.093, .446, .455, .204, .014);
    board(k, m.piano, .006, 1.093, .456, .157, .096, .012);
    for (let j = 0; j < 3; ++j) for (let i = 0; i < 4; ++i) {
      board(k, m.gold, -.046 + .034 * i, 1.067 + .028 * j, .465, .016, .011, .009);
    }
    // Rolled yoga mat, towels and a low pull-out drawer.
    k.add(m.aqua, new THREE.CylinderGeometry(.091, .091, .684, 18).rotateZ(pi / 2), .081, .719, .286);
    for (const s of both) {
      k.add(m.walnut, new THREE.CylinderGeometry(.095, .095, .022, 18).rotateZ(pi / 2), .081 + .21 * s, .719, .286);
      k.box(m.maple, .081 + s * .279, .398, .297, .543, .368, .489, .024);
      board(k, m.gold, .081 + s * .279, .477, .549, .099, .023, .021);
    }
    for (const u of [-.179, .318]) for (let j = 0; j < 3; ++j) {
      k.box(m.silk, u, 1.342 + j * .082, .319, .363, .088, .366, .027);
    }
    board(k, m.walnut, 1.325, .501, .274, 1.22, .063, .549);
    for (let i = 0; i < 5; ++i) board(k, m.gold, 1.008 + .153 * i, .536, .274, .021, .013, .541);
    valise(k, 1.306, .542, .291, .058, true);
  });
}

function pantry(k: Studio) {
  const { m } = k;
  k.place(.078, 0, 7.196, -pi / 2, () => {
    board(k, m.walnut, 0, .435, .299, 1.54, .87, .585);
    for (const s of both) {
      board(k, m.maple, .377 * s, .447, .602, .723, .763, .024);
      board(k, m.gold, .067 * s, .539, .633, .016, .273, .043);
      board(k, m.walnut, s * .753, 1.754, .23, .043, 1.728, .441);
      for (let i = 0; i < 6; ++i) board(k, m.bronze, .377 * s, .139 + .017 * i, .615, .414, .007, .005);
    }
    board(k, m.shell, 0, .899, .315, 1.564, .071, .614);
    board(k, m.maple, 0, 1.719, .22, 1.469, .039, .438);
    board(k, m.glow, 0, 1.688, .309, 1.401, .024, .042);
    socket(k, -.46, 1.263, .012, 2);
    // A coffee press, cup on the drip tray and a pair of tumblers.
    board(k, m.bronze, -.397, .963, .309, .311, .054, .384);
    k.box(m.piano, -.397, 1.131, .235, .304, .352, .249, .038);
    k.box(m.silver, -.397, 1.27, .349, .226, .121, .258, .024);
    k.disc(m.piano, -.397, 1.196, .429, .027, .064);
    k.turn(m.satin, -.397, .991, .417, [[.034, 0], [.038, .01], [.041, .084], [.036, .084], [.032, .012]], 1, 14);
    board(k, m.ochre, .263, .951, .354, .587, .033, .329);
    for (const s of both) {
      const x = .257 + .126 * s;
      k.turn(m.glass, x, .969, .424, [[.033, 0], [.039, .123], [.035, .123], [.029, .011]], 1, 14);
      k.ring(m.gold, x, 1.091, .424, .038, .002, .038, false, 12);
      k.turn(m.aqua, x, .969, .263, [[.047, 0], [.048, .133], [.018, .17], [.018, .204]], 1, 12);
      k.disc(m.satin, x, 1.178, .263, .02, .023);
    }
    for (let j = 0; j < 4; j++) {
      const x = -.453 + j * .302;
      k.disc(j % 2 ? m.ochre : m.aqua, x, 1.824, .201, .086, .167);
      k.disc(m.gold, x, 1.914, .201, .09, .024);
      for (let i = 0; i < 8; i++) {
        const a = tau * i / 8;
        k.rod(m.satin, [x + .085 * Math.sin(a), 1.776, .201 + .085 * Math.cos(a)],
          [x + .085 * Math.sin(a), 1.864, .201 + .085 * Math.cos(a)], .006, .005, false);
      }
    }
  });
}

export function service(k: Studio) {
  dressing(k);
  pantry(k);
}
