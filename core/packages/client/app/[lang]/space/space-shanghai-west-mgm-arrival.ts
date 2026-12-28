import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { MgmFrame } from './space-shanghai-west-mgm-frame';
import { board, callas, cloth, downlight, flat, lift, monitor, tau, vase, wall, type Finish } from './space-shanghai-west-mgm-detail';
import { chaise, clubSeat, rug } from './space-shanghai-west-mgm-salon';
import { valise } from './space-shanghai-west-mgm-service';

// Original portico coordinates, transformed from the west tower survey.
// Keep the bronze columns, elliptical canopy, entry signs and six steel
// glazing bars. The existing drop-off level ranges from -0.302 to -0.278.
function portal(k: Studio, f: MgmFrame, facade: Finish, mullion: Finish) {
  const { m } = k;
  const half = f.width / 2, leaf = 1.102;
  const top = 3.9085, opening = 3.299, lower = -.027;
  const head = f.rise + lower;
  const transom = (x: number, low: number, high: number, w: number) => {
    wall(k, facade, x, (low + high) / 2, 0, w, high - low, pi, 10);
  };
  transom(0, top, head, f.width);
  board(k, mullion, 0, (top + 8.262) / 2, -.08, .104, 8.262 - top, .168);
  for (const s of both) {
    const width = half - opening;
    transom(s * (opening + width / 2), lower, top, width);
    wall(k, m.shell, s * (opening + width / 2), 3.165, .062, width, 6.332, 0, .585);
    board(k, m.bronze, s * opening, top / 2, -.119, .073, top + .038, .466);
    board(k, m.gold, s * (opening - .04), top / 2, .061, .024, top, .068);
    for (const i of [1, 2]) {
      const x = (i + .5) * leaf * s;
      k.pane(x, top / 2, -.216, leaf - .009, top);
      board(k, m.gold, x, .109, -.242, leaf - .028, .083, .054);
      for (const y of [1.051, 1.119]) board(k, m.bronze, x, y, -.233, leaf - .031, .013, .009);
    }
    // The two centre leaves are parked outside the fixed panes.
    const parked = s * 1.616;
    k.pane(parked, 1.833, -.378, 1.081, 3.609);
    for (const a of both) board(k, m.bronze, parked + a * .527, 1.827, -.382, .035, 3.614, .055);
    for (const y of [.058, 3.607]) board(k, m.gold, parked, y, -.382, 1.087, .068, .064);
    const handle = s * 1.217;
    k.rod(m.gold, [handle, .576, -.481], [handle, 2.196, -.481], .048);
    for (const y of [.654, 2.119]) k.rod(m.gold, [handle, y, -.48], [handle, y, -.376], .044);
    board(k, m.gold, parked, 1.112, -.389, 1.065, .029, .015);
    board(k, m.bronze, s * 1.042, 1.953, -.088, .037, 3.908, .188);
  }
  wall(k, m.shell, 0, (6.331 + top) / 2, .056, opening * 2, 6.331 - top);
  board(k, m.bronze, 0, 3.787, -.152, 6.621, .326, .524);
  board(k, m.gold, 0, 3.66, -.426, 6.631, .024, .032);
  board(k, m.glow, 0, 3.614, -.309, 6.394, .019, .047);
  board(k, m.piano, 0, 3.764, -.441, .496, .073, .04);
  board(k, m.bronze, 0, .006, -.208, 6.63, .028, .529);
  for (const z of [-.39, -.323, -.243]) board(k, m.gold, 0, .021, z, 6.602, .005, .018);
  board(k, m.walnut, 0, .007, .843, 2.771, .014, 1.394);
  for (let i = 0; i < 20; i++) board(k, m.bronze, 0, .016, .192 + .066 * i, 2.724, .004, .012);
}

function screens(k: Studio, x: number, z: number, yaw: number) {
  const { m } = k;
  // Irregular rectangular bays within a deep double bronze lattice. Narrow
  // transoms are visibly offset from the wider load-bearing sides.
  k.place(x, 0, z, yaw, () => {
    const w = 3.076, h = 6.282;
    for (const s of both) {
      const u = s * w * .5;
      board(k, m.bronze, u, h / 2, 0, .115, h, .243);
      for (const face of both) board(k, m.gold, u, h / 2, face * .129, .024, h, .019);
    }
    const rows = [.066, .839, 2.302, 3.423, 4.314, 5.628, 6.239];
    for (const y of rows) board(k, m.bronze, 0, y, 0, w, .083, .166);
    for (let j = 0; j + 1 < rows.length; ++j) {
      const [low, high] = rows.slice(j, j + 2);
      const v = (high + low) / 2, span = high - low;
      const split = j % 3 === 2 ? .283 : j % 3 === 1 ? -.489 : .071;
      board(k, m.bronze, split, v, 0, .08, span, .161);
      for (const s of both) {
        const u = (s * w / 2 + split) / 2, d = w / 2 - s * split;
        for (const a of both) {
          const q = u + a * (d / 2 - .149);
          board(k, m.gold, q, v, 0, .037, span - .245, .118);
          board(k, m.gold, u, v + a * (span / 2 - .126), 0, d - .261, .036, .124);
        }
        if ((s < 0) === (j % 2 === 0)) {
          for (let i = 1; i < 6; i++) {
            board(k, m.bronze, u - d / 2 + .148 + (d - .296) * i / 6, v, -.041, .018, span - .26, .046);
          }
        } else {
          board(k, j % 2 ? m.aqua : m.gold, u, v, -.04, d * .46, span * .44, .048);
          board(k, m.bronze, u + d * .144, v - span * .059, 0, d * .301, span * .396, .073);
        }
      }
    }
  });
}

function chandelier(k: Studio) {
  const { m } = k;
  // Crystal blades hang from two layers of crossing rails. Height follows a
  // shallow wave, leaving the central route more than three metres clear.
  k.place(0, 0, 4.278, .147, () => {
    for (let i = -3; i <= 3; ++i) {
      const x = i * .683;
      board(k, m.bronze, x, 5.051, 0, .064, .064, 3.213);
      for (const s of both) {
        k.rod(m.bronze, [x, 5.061, 1.493 * s], [x, 6.335, 1.493 * s], .015);
        k.disc(m.gold, x, 6.279, 1.493 * s, .065, .086);
      }
    }
    for (let j = -2; j <= 2; ++j) {
      const z = j * .718;
      board(k, m.gold, 0, 4.992, z, 4.829, .065, .074);
      board(k, m.glow, 0, 4.96, z, 4.613, .013, .044);
      for (let i = -6; i <= 6; ++i) {
        const x = i * .3415;
        const y = 4.113 + .347 * Math.sin(j * .747 + i * .689) + .262 * Math.abs(i / 6);
        const drop = (.44 + .084 * Math.cos(.61 * i + .539 * j));
        const warm = (i + j) % 3 !== 0;
        k.rod(m.bronze, [x, 4.968, z], [x, y + drop * .5, z], .009);
        k.disc(m.gold, x, y + drop * .5, z, .057, .071, .057, 1, 8);
        board(k, m.gold, x, y + .33 * drop, z, .167, .017, .043);
        k.disc(warm ? m.glow : m.crystal, x, y, z, .051, drop, .051, .989, 6);
        k.disc(m.crystal, x, y - drop * .5 - .029, z, .019, .077, .019, 2.733, 6);
        for (const s of both) {
          board(k, m.crystal, x + .069 * s, y - .048, z, .026, drop * .92, .083, 0, s * .137);
        }
      }
    }
  });
}

function concierge(k: Studio) {
  k.place(0, 0, 5.932, pi, () => {
    const { m } = k;
    board(k, m.piano, 0, .086, 0, 4.551, .172, .616);
    board(k, m.glow, 0, .138, .329, 4.537, .027, .032);
    k.box(m.bronze, 0, .598, 0, 4.654, .923, .729, .069);
    board(k, m.shell, 0, 1.093, 0, 4.704, .076, .824);
    for (let i = 0; i < 27; ++i) {
      const x = (i - 13) * .163;
      for (let j = 0; j < 4; j++) {
        const h = .302 + j * .197;
        board(k, (j + i) % 3 ? m.gold : m.bronze, x, h, .379, .084, .113, .034, 0, pi / 4);
      }
      board(k, m.gold, x + .079, .602, .369, .009, .828, .018);
    }
    for (const s of both) {
      monitor(k, s * 1.342, 1.131, -.104, pi + s * .172);
      board(k, m.piano, s * 1.06, 1.141, .169, .346, .018, .236);
      board(k, m.silk, s * 1.07, 1.156, .171, .262, .011, .193);
      k.rod(m.gold, [s * .966, 1.169, .088], [s * .941, 1.169, .204], .012);
    }
    callas(k, 0, 1.132, -.011, .639, 7);
  });
}

function bellCart(k: Studio, x: number, z: number) {
  const { m } = k;
  k.place(x, 0, z, -.323, () => {
    for (const s of both) for (const q of both) {
      const a = s * .397, b = q * .235;
      k.add(m.piano, new THREE.CylinderGeometry(.064, .064, .039, 10).rotateX(pi / 2), a, .066, b);
      k.rod(m.gold, [a, .057, b], [a, .173, b], .042);
    }
    k.box(m.bronze, 0, .172, 0, 1.058, .083, .64, .033);
    board(k, m.ruby, 0, .219, 0, 1.018, .014, .61);
    for (const s of both) {
      k.tube(m.gold, [[-.489, .196, s * .239], [-.49, 1.274, s * .239],
        [-.334, 1.603, s * .143], [0, 1.721, s * .096], [.334, 1.603, s * .143],
        [.49, 1.274, s * .239], [.489, .196, s * .239]], .024, 19);
      k.rod(m.bronze, [.489 * s, .81, -.235], [.489 * s, .81, .235], .021);
    }
    k.rod(m.gold, [0, 1.719, -.109], [0, 1.719, .109], .042);
    k.ball(m.gold, 0, 1.783, 0, .053, .079, .053, 9);
    valise(k, -.041, .226, -.042, .02, false, true);
    valise(k, .04, .556, .044, -.065, true);
  });
}

function planter(k: Studio, x: number, z: number) {
  const { m } = k;
  vase(k, m.bronze, x, 0, z, 1.047, 2, 18);
  for (let i = 0; i < 16; i++) {
    const a = i * 2.389, end = 1.497 + .902 * Math.cos(a * .7) ** 2;
    const d = .533 + .181 * Math.cos(i);
    k.place(x, 0, z, -a, () => {
      k.rod(m.leaf, [0, .935, .021], [0, end - .149, .679 * d], .017);
      const side = (u: number, v: number) => {
        const r = .006 + Math.sin(pi * v) * .115;
        return [r * (u - .5) * 2, end - .386 + .577 * v + .172 * Math.sin(pi * v) - .051 * Math.abs(2 * u - 1),
          d * (.441 + .756 * v) + .026 * Math.cos(u * tau)] as [number, number, number];
      };
      cloth(k, m.leaf, 3, 5, side);
      cloth(k, m.leaf, 3, 5, (u, v) => {
        const [a, b, c] = side(1 - u, v);
        return [a, b - .004, c];
      });
    });
  }
}

// The first-floor waiting bay has a large abstract work. Its muted
// geometric relief is an original study, without a reproduction texture.
function gallery(k: Studio) {
  k.place(-8.245, 0, 2.879, -pi / 2, () => {
    const { m } = k;
    board(k, m.bronze, 0, 2.725, .048, 3.503, 3.175, .099);
    wall(k, m.silk, 0, 2.725, .101, 3.432, 3.111);
    wall(k, m.aqua, 0, 2.725, .111, 3.211, 2.891);
    for (let j = 0; j < 13; ++j) for (let i = 0; i < 14; ++i) {
      const a = i * .603 + j * .451;
      const b = i * .942 - j * .797;
      if (Math.cos(a) + Math.sin(b) < -.527) continue;
      const shade = [m.ochre, m.grey, m.gold, m.aqua, m.ruby][(3 * j + 7 * i) % 5];
      const x = (i - 6.5) * .225, y = 2.725 + (j - 6) * .214;
      board(k, shade, x, y, .124, .14, .061 + .082 * Math.cos(a) ** 2, .023, 0, .235 + .329 * Math.sin(b));
      if (Math.sin(a) > .136) board(k, m.silk, x, y, .139, .123, .014, .01, 0, -.698);
    }
    board(k, m.gold, 1.981, 1.431, .026, .237, .142, .041);
    board(k, m.silk, 1.981, 1.431, .053, .219, .121, .013);
  });
}

function waiting(k: Studio, s: number) {
  const { m } = k;
  const u = s * 5.886;
  rug(k, u, 2.643, 3.506, 3.506, m.river);
  if (s < 0) {
    gallery(k);
    chaise(k, u, 1.694, -.063, 2.463, m.grey);
  } else {
    for (const q of both) clubSeat(k, u + .832 * q, 1.769, q * .654, q > 0 ? m.ochre : m.aqua);
  }
  k.disc(m.bronze, u, .046, 2.903, .264, .084);
  k.disc(m.gold, u, .276, 2.903, .047, .407);
  k.disc(m.shell, u, .491, 2.903, .446, .056, .446, 1, 24);
  vase(k, m.aqua, u, .522, 2.903, .252, 2);
  planter(k, s * 7.522, 4.983);
  screens(k, 3.696 * s, 2.062, pi / 2);
}

// The low arrival hall occupies the existing hollowed vestibule only.
// The tower lobby wall behind the lifts remains completely intact.
export function arrival(k: Studio, f: MgmFrame, facade: Finish, mullion: Finish) {
  const { width: w, depth: d } = f;
  const { m } = k, h = 6.327;
  board(k, m.walnut, 0, -.027, d / 2 + .002, w - .009, .049, d - .004);
  flat(k, m.oak, 0, 0, d / 2, w, d, true, .432);
  flat(k, m.plaster, 0, h, d / 2, w, d, false, .611);
  portal(k, f, facade, mullion);
  wall(k, m.shell, 0, h / 2, d - .039, w, h, pi, .536);
  // Book-matched marble behind the concierge, framed by the lift banks.
  wall(k, m.shale, 0, 3.126, d - .068, 7.023, 6.171, pi, .454);
  for (const s of both) {
    wall(k, m.shell, s * (w / 2 - .046), h / 2, d / 2, d, h, s * pi / 2, .549);
    for (let j = 0; j < 4; j++) {
      const x = s * (j + .536) * .879;
      board(k, m.gold, x, 3.152, d - .078, .009, 6.198, .014);
    }
    for (let i = 0; i < 8; ++i) {
      k.strip(i % 3 === 1 ? m.gold : m.shell, 27, (u, hi) => {
        const x = (s > 0 ? 1 - u : u) * 3.446;
        const y = .665 + .606 * i + x * (.20 + .104 * Math.cos(i)) + .12 * Math.sin(x * 2.782 + .69 * i) + .061 * Math.cos(x * 7 + i);
        return [s * x, y + (hi ? .008 + .012 * Math.cos(1.77 * x) ** 2 : 0), d - .091];
      });
    }
    board(k, m.bronze, s * 3.578, 3.146, d - .158, .137, 6.277, .26);
    board(k, m.glow, s * 3.489, 3.146, d - .153, .022, 6.182, .051);
    for (const m0 of [4.914, 7.126]) lift(k, m0 * s, d - .097, pi);
    board(k, m.walnut, s * 5.877, 2.974, d - .107, 4.412, .118, .121);
    board(k, m.glow, s * 5.887, 3.024, d - .19, 4.379, .029, .021);
    board(k, m.bronze, s * 8.238, .085, d / 2, .077, .17, d);
    board(k, m.gold, s * 3.293, .003, 3.734, .035, .005, 7.362);
    for (let j = 0; j < 3; j++) {
      const x = (j + .644) * 2.883 * s;
      board(k, m.maple, x, h - .06, d / 2, .095, .136, d - .043);
      board(k, m.gold, x, h - .124, d / 2, .025, .027, d - .034);
    }
    for (const x of [2.829, 5.803, 7.81]) for (const z of [1.158, 3.866, 6.92]) downlight(k, s * x, h, z, .097);
    waiting(k, s);
  }
  for (let j = 0; j < 4; j++) {
    board(k, m.maple, 0, h - .056, .496 + j * 2.381, w - .111, .111, .096);
  }
  chandelier(k);
  concierge(k);
  bellCart(k, -3.461, 5.541);
}
