import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';
import { joinery, mapleTree } from './space-shanghai-grand-tower-club-detail';
import { porcelain } from './space-shanghai-grand-tower-club-tables';

function plateRack(k: Studio) {
  const { m, place, disc } = k, { face, board } = joinery(k);
  const low = .112, high = .879;
  const t = (h: number) => (h - low) / (high - low);
  const a = (h: number) => 1.305 + .455 * t(h), b = (h: number) => .554 + .326 * t(h);
  const half = .641, bottom = .292, top = .563;
  board(m.shale, 0, .051, 0, 2.535, .102, 1.052);
  board(m.gold, 0, .106, 0, 2.621, .019, 1.116);
  // Four battered sides. The plate niche is open, including the lamp
  // recess and the reveal at the rear of the shelf.
  for (let j = 0; j < 4; j++) place(0, 0, 0, j * pi / 2, () => {
    const point = (u: number, y: number): Vec3 =>
      [(u * 2 - 1) * (j % 2 ? b(y) : a(y)), y, j % 2 ? a(y) : b(y)];
    if (j !== 2) {
      face(m.walnut, j ? 8 : 12, 5, (u, v) => point(u, high - v * (high - low)));
      return;
    }
    for (const [lo, hi] of [[low, bottom], [top, high]]) {
      face(m.walnut, 12, 2, (u, v) => point(u, hi - (hi - lo) * v));
    }
    for (const sign of both) {
      face(m.walnut, 4, 2, (u, v) => {
        const y = top - v * (top - bottom);
        return [sign * (half + (sign < 0 ? 1-u : u) * (a(y) - half)), y, b(y)];
      });
      board(m.gold, sign * half, (top + bottom) / 2, .716, .014, .318, .027, .402);
      face(m.wenge, 3, 2, (u, v) => {
        const y = top - (top - bottom) * v;
        return [sign * half, y, .252 + (sign < 0 ? 1-u : u) * (b(y) - .252)];
      });
    }
    board(m.shell, 0, bottom, .453, 1.286, .026, .398);
    board(m.wenge, 0, .428, .245, 1.282, .274, .022);
    board(m.walnut, 0, top, .505, 1.281, .023, .503);
    board(m.glow, 0, top - .018, .713, 1.234, .016, .027);
    for (let n = 0; n < 4; ++n) {
      const x = (n - 1.5) * .294;
      for (let i = 0; i < 5 + n % 3; ++i) disc(m.satin, x, .313 + i * .018, .461, .113, .017, .113, 1.17, 14);
    }
  });
  board(m.wenge, 0, .889, 0, 3.672, .057, 1.859);
  board(m.gold, 0, .918, 0, 3.691, .014, 1.868);
  board(m.jade, 0, .945, 0, 3.746, .048, 1.932);
}

function dish(k: Studio, x: number, y: number, z: number, w: number, d: number) {
  const { m } = k, { board } = joinery(k);
  board(m.satin, x, y + .013, z, w - .014, .026, d - .017);
  for (const s of both) {
    board(m.satin, x, y + .029, z + s * (d - .013) / 2, w, .048, .017, .27 * s);
    board(m.satin, x + s * (w - .017) / 2, y + .028, z, .017, .048, d - .024, 0, -.27 * s);
  }
}

function basket(k: Studio, x: number, z: number) {
  const { m, turn, ball, place } = k;
  turn(m.grey, x, 0, z, [[.145, 0], [.177, .041], [.204, .148], [.189, .148], [.16, .057], [.135, .016]], .774, 16);
  for (let i = 0; i < 4; i++) {
    const r = .177 + .0085 * i;
    turn(m.linen, x, .037 + .032 * i, z, [[r, 0], [r + .004, .012]], .774, 16);
  }
  joinery(k).top(m.grey, x, .096, z, .123, 16);
  for (let i = 0; i < 6; i++) place(x, 0, z, pi * i / 3, () => {
    const h = .143 + .012 * Math.sin(i * 5);
    ball(m.terrazzo, 0, h, .095, .052, .077, .058, 7, .598);
    for (const s of both) ball(m.silk, 0, h + .057, .124 + .013 * s, .036, .009, .011, 5, .28, -.16);
  });
  ball(m.linen, x, .186, z, .071, .083, .061, 7, .68);
}

function fruit(k: Studio, x: number, z: number, n: number) {
  const { m, turn, add, ball } = k;
  const shade = [m.garnet, m.olive, m.petal, m.ochre][n % 4];
  turn(m.satin, x, 0, z, [[.081, 0], [.149, .048], [.169, .097], [.158, .103],
    [.148, .091], [.102, .044]], 1, 14);
  joinery(k).top(m.satin, x, .045, z, .105, 14);
  joinery(k).top(shade, x, .078, z, .129, 14);
  for (let j = 0; j < 10; j++) {
    const r = .125 * Math.sqrt(j / 10), a = 2.4 * j;
    const u = x + r * Math.cos(a), v = z + r * Math.sin(a);
    const y = .101 + .044 * (1 - j / 10);
    if (n === 1) add(shade, new THREE.OctahedronGeometry(1).scale(.046, .024, .068)
      .rotateX(a).rotateY(a * 1.7), u, y, v);
    else ball(shade, u, y, v, .05, .045, .05, 7);
    if (j % 4 === 0) add(m.leaf, new THREE.OctahedronGeometry(1).scale(.012, .008, .031)
      .rotateX(.34).rotateY(a), u, y + .043, v);
  }
}

function coldBar(k: Studio) {
  const { m, ball, rod, place, disc } = k, { board } = joinery(k);
  const level = .969;
  place(0, level, 0, 0, () => {
    // Stainless rails, glass risers and two levels of pastry boards.
    for (const s of both) {
      const x = .709 * s;
      for (const sign of both) board(m.glass, x + sign * .249, .114, 0, .018, .228, .483);
      board(m.glass, x, .235, 0, .639, .018, .516);
      for (const end of both) board(m.silver, x + end * .249, .113, -.239, .013, .228, .011);
      board(m.gold, x, .231, -.256, .626, .008, .014);
      for (let j = 0; j < 6; j++) {
        const u = x + (.169 * (j % 3 - 1)), z = j < 3 ? -.103 : .103;
        disc(m.walnut, u, .277, z, .052, .066, .052, 1.06, 8);
        ball(s > 0 ? m.linen : m.ochre, u, .316, z, .054, .028, .052, 6);
        ball(s > 0 ? m.garnet : m.satin, u, .346, z, .021, .013, .023, 5);
      }
      dish(k, x, 0, 0, .406, .381);
      for (let j = 0; j < 4; ++j) board(m.linen, x, .047 + .01 * j, (j - 1.5) * .056, .279, .029, .089, -.164);
    }
    for (let j = 0; j < 4; ++j) fruit(k, -.094 + j * .403, -.604, j);
    for (let j = 0; j < 3; ++j) basket(k, -1.508 + j * .47, -.592);
    // Pastry cards sit in folded brass holders along the near edge.
    for (let j = 0; j < 7; ++j) {
      const x = [-1.518, -1.047, -.573, -.096, .304, .714, 1.106][j];
      board(m.bronze, x, .008, -.849, .159, .014, .059);
      board(m.silk, x, .048, -.844, .15, .081, .009, .316);
      for (const s of both) board(m.grey, x, .05 + s * .009, -.851 + s * .003, .088 + .024 * s, .004, .002, .316);
    }
    for (const s of both) {
      const x = 1.502 * s;
      dish(k, x, 0, .025, .538, .82);
      for (let j = 0; j < 6; j++) {
        const z = -.258 + j * .111;
        for (const sign of both) {
          const u = x + sign * .107;
          board(s > 0 ? m.garnet : m.petal, u, .053, z, .162, .04, .085, -.158);
          board(s > 0 ? m.olive : m.linen, u, .04, z + .044, .163, .022, .013, -.158);
          if (s > 0) {
            board(m.silk, u, .064, z + .043, .161, .016, .009, -.158);
            for (const dx of [-.041, .036]) {
              k.add(m.wenge, new THREE.OctahedronGeometry(1).scale(.004, .003, .008), u + dx, .074, z + .004);
            }
          }
        }
      }
      if (s > 0) {
        rod(m.silver, [x + .128, .063, -.354], [x + .216, .006, -.78], .012, .008, false);
        ball(m.silver, x + .116, .066, -.333, .032, .01, .045, 7);
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * .754;
      dish(k, x, 0, .661, .663, .359);
      for (let j = 0; j < 7; ++j) {
        const a = x + (j - 3) * .077;
        board([m.satin, m.petal, m.ochre, m.garnet][i], a, .05, .66, .089, .033, .186, 0, .304);
        board(i % 2 === 0 ? m.olive : m.linen, a + .027, .074, .637, .028, .022, .173, 0, .302);
      }
    }
    for (const a of [.161, .269]) {
      rod(m.silver, [1.412, .069, .561 + a], [1.781, .005, .53 + a], .018, .009, false);
      ball(m.silver, 1.408, .071, .561 + a, .04, .008, .024, 6);
    }
    board(m.wenge, 0, .019, 0, .485, .037, .462);
    board(m.jade, 0, .082, 0, .439, .089, .434);
    mapleTree(k, 0, .1265, 0);
  });
}

function coffeeMachine(k: Studio, x: number, z: number) {
  const { m, place, disc, turn } = k, { board } = joinery(k);
  place(x, .926, z, 0, () => {
    board(m.piano, 0, .212, .041, .649, .413, .305);
    board(m.silver, 0, .036, -.081, .657, .068, .55);
    board(m.silver, 0, .398, -.202, .649, .203, .278);
    board(m.piano, 0, .425, -.345, .58, .079, .017);
    for (let i = 0; i < 6; i++) {
      board(m.wenge, 0, .071, -.157 - i * .034, .58, .005, .011);
      board(i % 3 ? m.silver : m.glow, -.212 + i * .084, .424, -.356, .042, .023, .012);
    }
    for (const s of both) {
      const a = s * .148;
      disc(m.bronze, a, .278, -.217, .067, .044, .064, 1.12, 10);
      disc(m.silver, a, .242, -.217, .018, .054);
      porcelain(k, a, .075, -.217, true);
      disc(m.silver, a, .459, 0, .084, .093, .084, 1, 12);
      turn(m.wenge, a, .502, 0, [[.066, 0], [.112, .147], [.112, .207], [.1, .218]], 1, 12);
      disc(m.silver, a, .724, 0, .117, .025, .117, .91, 12);
    }
  });
}

function warmers(k: Studio, back: number) {
  const { m, disc, turn, ball } = k, { board } = joinery(k);
  const z = back - .592;
  board(m.wenge, 3.096, .442, z + .093, 5.416, .884, .738);
  board(m.shell, 3.096, .894, z + .042, 5.512, .064, .89);
  board(m.gold, 3.096, .848, z - .313, 5.454, .016, .02);
  for (let j = 0; j < 10; j++) {
    const x = .667 + .54 * j;
    board(m.walnut, x, .46, z - .287, .528, .755, .052);
    board(m.bronze, x, .741, z - .326, .129, .022, .032);
  }
  board(m.walnut, 3.096, 2.284, back - .32, 5.418, .71, .439);
  board(m.glow, 3.096, 1.924, back - .448, 5.253, .017, .037);
  board(m.wenge, 3.096, 1.932, back - .539, 5.47, .079, .149);
  for (let i = 0; i < 9; ++i) board(m.gold, .69 + i * .605, 2.283, back - .546, .014, .601, .008);
  coffeeMachine(k, 4.87, z);
  for (let n = 0; n < 4; ++n) {
    const x = .973 + .757 * n;
    disc(m.bronze, x, 1.763, z, .014, .351);
    turn(m.walnut, x, 1.476, z, [[.186, 0], [.181, .028], [.112, .142], [.058, .164], [.023, .17]], 1, 12);
    disc(m.gold, x, 1.488, z, .186, .024, .186, .964, 12);
    disc(m.glow, x, 1.478, z, .151, .016, .151, 1, 12);
    dish(k, x, .926, z - .018, .59, .46);
    for (const side of both) {
      k.rod(m.bronze, [x + side * .279, .957, z - .116], [x + side * .279, .957, z + .078], .015, .016, false);
      k.rod(m.silver, [x - .168, .973, z - .245 + side * .005], [x - .229, .935, z - .367 + side * .015],
        .013, .009, false);
    }
    for (let j = 0; j < (n === 1 ? 12 : 8); ++j) {
      const u = x + (j % 4 - 1.5) * .127;
      const v = z - .015 + (n === 1 ? .123 * (Math.floor(j / 4) - 1) : j < 4 ? -.114 : .095);
      if (n === 1) {
        ball(m.garnet, u, 1.001, v, .054, .049, .053, 7);
        ball(m.leaf, u, 1.048, v, .012, .008, .016, 4);
      } else if (n === 3) {
        board(m.petal, u, .989, v, .102, .074, .157);
        board(m.linen, u, 1.031, v, .104, .012, .159);
      } else {
        ball(n ? m.ochre : m.linen, u, 1.004, v, .05, .05, .096, 7, .038, -.084);
        for (let line = -1; line <= 1; ++line) board(m.grey, u, 1.052, v + .027 * line, .04, .004, .009, 0, -.069);
      }
    }
    board(m.bronze, x, .955, z - .313, .162, .065, .011, .278);
    board(m.silk, x, .963, z - .321, .15, .057, .007, .278);
  }
  for (let j = 0; j < 2; ++j) for (let i = 0; i < 5; ++i) {
    disc(m.satin, 3.957 + j * .229, .937 + .018 * i, z - .17, .086, .019, .086, 1.207, 12);
  }
}

export function breakfast(k: Studio, back: number) {
  k.place(9.12, 0, 4.9, 0, () => {
    plateRack(k);
    coldBar(k);
  });
  warmers(k, back);
}
