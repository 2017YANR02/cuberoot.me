import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';
import type { MgmFrame } from './space-shanghai-west-mgm-frame';
import { board, callas, cloth, pillow, socket, tau, vase, wall } from './space-shanghai-west-mgm-detail';
import { chaise, cloudTable, clubSeat, rug } from './space-shanghai-west-mgm-salon';

function nightstand(k: Studio, s: number) {
  const { m } = k;
  k.place(s * 1.397, 0, 0, 0, () => {
    for (const x of both) for (const z of [.208, .514]) {
      k.rod(m.bronze, [.234 * x, .001, z], [.234 * x, .296, z], .037, .032, false);
    }
    k.box(m.walnut, 0, .397, .364, .576, .278, .446, .024);
    board(k, m.maple, 0, .399, .593, .54, .223, .018);
    board(k, m.gold, 0, .426, .607, .156, .02, .022);
    board(k, m.shell, 0, .555, .361, .594, .042, .463);
    socket(k, .023 * s, .779, .142);
    // A swivel task light and a bedside console including a dark display.
    k.disc(m.gold, .19 * s, .602, .291, .071, .049);
    k.rod(m.bronze, [.19 * s, .619, .291], [.19 * s, 1.12, .291], .025);
    k.rod(m.gold, [.19 * s, 1.109, .291], [.056 * s, 1.207, .321], .036);
    k.disc(m.glow, .055 * s, 1.162, .321, .133, .18, .131, .71);
    k.disc(m.gold, .055 * s, 1.248, .321, .099, .011);
    k.disc(m.gold, .055 * s, 1.075, .321, .137, .009);
    for (let j = 0; j < 12; ++j) {
      const a = tau * j / 12;
      k.rod(m.silk, [.055 * s + .132 * Math.sin(a), 1.079, .321 + .133 * Math.cos(a)],
        [.055 * s + .095 * Math.sin(a), 1.249, .321 + .095 * Math.cos(a)], .005, .004, false);
    }
    k.box(m.piano, -.117 * s, .607, .438, .201, .052, .144, .013, -.121);
    board(k, m.aqua, -.117 * s, .637, .428, .137, .006, .069, -.121);
    for (let i = -1; i <= 1; i++) board(k, m.gold, -.117 * s + .04 * i, .643, .488, .031, .006, .019, -.121);
    if (s < 0) {
      k.tube(m.piano, [[.041, .652, .426], [.044, .675, .478], [.185, .675, .478], [.197, .65, .443]], .021, 8);
    }
  });
}

function bedding(k: Studio) {
  const { m } = k;
  k.box(m.walnut, 0, .174, 1.286, 1.911, .295, 2.058, .041);
  k.box(m.grey, 0, .323, 1.298, 2.107, .287, 2.177, .078);
  k.box(m.duvet, 0, .508, 1.291, 2.036, .223, 2.10, .084);
  // The same folded sheet runs over both sides and around the two foot
  // corners. Its outer return narrows as it reaches the plinth.
  const cover = (u: number, v: number): Vec3 => {
    const s = u * 2 - 1;
    const a = Math.min(1, Math.abs(s) / .789);
    const edge = Math.max(0, (Math.abs(s) - .789) / .211);
    const b = Math.min(1, v / .83);
    const foot = Math.max(0, (v - .83) / .17);
    const corner = edge * foot;
    const curl = .071 * Math.sin(edge * 2.1) + .034 * edge;
    const fall = .409 * (edge + foot - .925 * corner);
    const pleat = .015 * Math.sin(15.2 * u + 9.48 * v) + .012 * Math.sin(37.4 * u - v * 11.7)
      + .006 * Math.cos(21 * v + Math.sin(23 * u) * 1.7);
    const x = Math.sign(s) * (a * .998 + curl + edge * .018 * Math.cos(29 * v + s * 3) + .028 * corner);
    const y = .681 + pleat + .026 * Math.cos(s * 1.58) - fall - .02 * b + .013 * corner;
    const z = .844 + 1.471 * b + .111 * Math.sin(foot * 1.56) + .021 * Math.sin(23.4 * u) * foot + .052 * corner;
    return [x, y, z];
  };
  cloth(k, m.duvet, 42, 26, cover);
  k.strip(m.silk, 42, (u, high) => {
    const [x, y, z] = cover(u, 1);
    return [x, y + (high ? .018 : -.008), z + .002];
  });
  cloth(k, m.silk, 40, 6, (u, v) => {
    const [x, y, z] = cover(u, v * .129);
    return [x, y + .014 + .035 * Math.sin(pi * v), z - .014];
  });
  // Thread and cloth share the folds of the throw. The narrow gold strips
  // replace the corresponding textile rows so they do not flicker together.
  const hem = [.53, .541, .546, .562, .567, .688, .693, .707, .712, .722];
  for (let j = 1; j < hem.length; j++) {
    const span = hem[j] - hem[j - 1];
    cloth(k, j % 2 === 0 ? m.gold : m.ochre, 42, Math.ceil(span * 26), (u, v) => {
      const [x, y, z] = cover(u, hem[j - 1] + v * span);
      return [x + (u - .5) * .017, y + .02, z];
    });
  }
  for (const s of both) {
    pillow(k, m.duvet, s * .462, .886, .421, .913, .576, .289, -.31, .066 * s);
    pillow(k, m.silk, s * .473, .776, .67, .9, .412, .272, -.498, -.039 * s);
    pillow(k, m.ochre, s * .44, .817, .847, .52, .44, .184, -.36, -.108 * s);
    k.place(s * .44, .852, .945, 0, () => {
      board(k, m.gold, 0, -.012, 0, .038, .158, .005, -.36, .062 * s);
      board(k, m.gold, .033 * s, -.012, .001, .009, .158, .005, -.36, .062 * s);
    });
    nightstand(k, s);
  }
  // Tapered bronze trestle and an upholstered ottoman below the quilt.
  for (const s of both) for (const t of both) {
    k.rod(m.bronze, [s * .598, .014, 2.804 + t * .169], [s * .578, .349, 2.804 - t * .127], .033, .039, false);
  }
  k.box(m.grey, 0, .379, 2.804, 1.39, .153, .438, .062);
  board(k, m.gold, 0, .314, 3.017, 1.278, .013, .014);
}

function porcelainArt(k: Studio) {
  const { m } = k;
  // A relief assembled from overlapping glazed discs and sinuous brass
  // lines. Their motif follows the river; it does not reproduce a painting.
  board(k, m.gold, 0, 1.984, .071, 2.793, 1.061, .061);
  board(k, m.silk, 0, 1.984, .106, 2.745, 1.021, .021);
  for (let j = 0; j < 5; ++j) {
    k.strip(j % 3 === 0 ? m.aqua : j % 3 === 1 ? m.ochre : m.gold, 48, (t, hi) => {
      const y = 1.772 + j * .108 + .077 * Math.cos(8.1 * t + .27 * j) + .029 * Math.cos(12.2 * t);
      return [-1.331 + 2.662 * t, y + (hi ? .013 + .039 * Math.sin(t * pi) : 0), .124 + j * .002];
    });
  }
  for (const [i, [x, y, r]] of [[-.986, 2.195, .186], [-.72, 2.04, .108], [.289, 1.802, .216],
    [.586, 1.774, .107], [.862, 2.122, .161], [1.05, 2.264, .072]].entries()) {
    k.ball(i % 3 === 0 ? m.aqua : i % 3 === 1 ? m.ochre : m.satin, x, y, .146, r, r, .029, 10);
    k.ring(m.gold, x, y, .152, r, .005, r, true, 18);
    k.ring(m.satin, x, y, .173, .58 * r, .003, .58 * r, true, 15);
  }
}

function sleeping(k: Studio, width: number) {
  const { m } = k;
  k.place(width - .072, 0, 4.229, pi / 2, () => {
    board(k, m.walnut, 0, 1.422, .034, 3.958, 2.813, .069);
    wall(k, m.maple, 0, 1.42, .071, 3.897, 2.75, 0, .251);
    for (let i = -12; i <= 12; ++i) board(k, m.walnut, .15 * i, .716, .082, .012, 1.405, .012);
    for (const s of both) {
      board(k, m.gold, s * 1.838, 1.413, .093, .027, 2.747, .029);
      board(k, m.glow, s * 1.861, 1.38, .091, .014, 2.644, .021);
      k.box(m.grey, s * .532, .846, .156, 1.054, .971, .142, .049);
      board(k, m.bronze, s * 1.089, .878, .169, .039, 1.063, .128);
    }
    board(k, m.gold, 0, 1.347, .167, 2.196, .028, .132);
    board(k, m.glow, 0, 1.374, .098, 2.159, .019, .03);
    porcelainArt(k);
    bedding(k);
  });
  rug(k, 3.698, 4.213, 3.372, 3.477, m.pearl);
}

// Camphor-chest doors, brass corner protectors and a 55-inch screen.
function mediaWall(k: Studio) {
  const { m } = k;
  k.place(.074, 0, 3.414, -pi / 2, () => {
    for (const s of both) {
      for (const v of [.12, .452]) board(k, m.walnut, s * .866, .137, v, .088, .273, .07);
      board(k, m.gold, s * 1.006, .406, .493, .043, .416, .028);
      board(k, m.maple, s * .504, .404, .49, .929, .378, .011);
      board(k, m.gold, s * .071, .418, .513, .111, .108, .024);
      k.ring(m.bronze, s * .067, .387, .532, .037, .006, .037, true, 12);
    }
    k.box(m.walnut, 0, .41, .271, 2.062, .464, .435, .024);
    board(k, m.shell, 0, .654, .262, 2.104, .036, .471);
    k.box(m.piano, 0, 1.389, .172, 1.241, .716, .067, .018);
    board(k, m.ink, 0, 1.391, .209, 1.206, .679, .008);
    for (const s of both) {
      board(k, m.bronze, 0, 1.39 + s * .348, .209, 1.218, .008, .007);
      board(k, m.bronze, .608 * s, 1.389, .209, .008, .701, .007);
    }
    board(k, m.gold, 0, 1.04, .214, .051, .007, .004);
    k.box(m.piano, 0, .723, .343, .701, .097, .102, .022);
    for (const s of both) for (let j = 0; j < 8; j++) {
      board(k, m.bronze, s * (.139 + .022 * j), .723, .394, .006, .064, .004);
    }
    callas(k, -.737, .674, .268, .563, 3);
    for (let i = 0; i < 2; i++) board(k, i ? m.aqua : m.ochre, .749, .695 + i * .042, .263, .274, .042, .208);
    for (const x of [-1.125, 1.125]) board(k, m.gold, x, 1.412, .007, .011, 2.748, .009);
  });
}

function pumpkin(k: Studio, h: number) {
  const { m } = k;
  k.disc(m.bronze, 0, h - .017, 0, .083, .036);
  k.rod(m.bronze, [0, h, 0], [0, 2.159, 0], .011);
  k.disc(m.gold, 0, 2.149, 0, .048, .092);
  k.ball(m.glow, 0, 1.969, 0, .252, .171, .252, 14);
  for (let i = 0; i < 14; ++i) {
    const patch = (u: number, v: number): Vec3 => {
      const t = ((i + u * .924) / 14) * tau;
      const radius = .046 + Math.pow(Math.sin(pi * v), .663) * (.217 + .021 * Math.sin(u * pi));
      return [radius * Math.sin(t), 2.132 - .334 * v, radius * Math.cos(t)];
    };
    cloth(k, i % 2 === 1 ? m.ochre : m.maple, 4, 8, patch);
    k.strip(m.gold, 8, (v, high) => patch(high ? .02 : 0, v));
  }
  k.disc(m.glow, 0, 1.797, 0, .101, .009);
  k.ring(m.bronze, 0, 1.798, 0, .088, .007);
}

function writing(k: Studio) {
  const { m } = k;
  const x = 1.179, z = 5.396;
  k.place(x, 0, z, 0, () => {
    k.disc(m.walnut, 0, .038, 0, .251, .063);
    for (let i = 0; i < 8; ++i) {
      k.place(0, 0, 0, i * pi / 4, () => {
        k.tube(m.bronze, [[0, .057, .199], [0, .247, .091], [0, .502, .082], [0, .689, .194]], .015, 7);
      });
    }
    k.disc(m.gold, 0, .691, 0, .489, .032, .489, 1, 28);
    k.disc(m.maple, 0, .727, 0, .506, .047, .506, 1, 32);
    board(k, m.ochre, 0, .754, .083, .504, .006, .324);
    board(k, m.silk, -.081, .766, .069, .212, .017, .272);
    k.rod(m.gold, [.081, .765, -.076], [.153, .766, .097], .01);
    vase(k, m.aqua, -.211, .751, -.24, .172, 0);
    pumpkin(k, 2.92);
  });
  clubSeat(k, x + .03, z + .662, pi - .12, m.aqua, true);
  k.place(.072, 0, 5.491, -pi / 2, () => {
    board(k, m.walnut, 0, 1.4, .145, 1.428, 2.801, .286);
    board(k, m.aqua, 0, 1.667, .292, 1.327, 1.717, .013);
    for (let j = 0; j < 4; j++) {
      const y = .816 + .493 * j;
      board(k, m.maple, 0, y, .326, 1.38, .045, .296);
      board(k, m.glow, 0, y - .032, .337, 1.305, .016, .021);
      for (let i = 0; i < 3; i++) {
        const u = (i - 1) * .368;
        if (i === 2 && j === 1) {
          for (let a = 0; a < 5; ++a) board(k, [m.ochre, m.satin, m.walnut][a % 3],
            u - .108 + .049 * a, y + .151, .367, .045, .261, .12);
        } else vase(k, i === 1 ? m.satin : (i + j) % 3 ? m.silk : m.ochre, u, y + .023, .385,
          j === 3 ? .205 : .231 + .083 * Math.sin(3 * j + i + .21), (i + j) % 3, 10);
      }
    }
  });
}

export function guestFurniture(k: Studio, f: MgmFrame) {
  sleeping(k, f.width);
  mediaWall(k);
  writing(k);
  chaise(k, 4.229, 1.021, -.039, 2.163, k.m.grey);
  cloudTable(k, 3.7, 1.967, 1.027, true);
  cloudTable(k, 4.57, 1.897, .569);
  clubSeat(k, 1.203, 1.416, -.97, k.m.aqua);
  k.add(k.m.grey, new THREE.CircleGeometry(.328, 22).rotateX(-pi / 2), 1.594, .371, 2.073);
  k.disc(k.m.walnut, 1.594, .133, 2.073, .239, .261, .213, .83);
  k.disc(k.m.grey, 1.594, .302, 2.073, .309, .136, .309, 1.062, 22);
}
