import { both, pi, samples, type Studio } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import { cloth, freesias, trim } from './space-shanghai-mandarin-suite-detail';
import { carpetTop } from './space-shanghai-mandarin-river-room-frame';
import type { Vec3 } from './space-state';

function bridgeLamp(k: Studio) {
  const { m, rod, ball, disc } = k;
  // Bent counterweight, suspended shade and two overlapping links share
  // a pivot behind the sofa, away from the standing space by the glass.
  disc(m.wenge, 1.68, .014, .461, .17, .027);
  rod(m.silver, [1.68, .02, .461], [1.532, 1.903, .461], .023);
  rod(m.silver, [1.392, 1.935, .412], [1.532, 1.903, .461], .03);
  ball(m.wenge, 1.419, 1.929, .42, .036, .03, .03, 8);
  for (const v of both)
    rod(m.silver, [1.532, 1.903, .461 + .012 * v], [2.198, 1.85, .784 + .012 * v], .012);
  for (const p of [[1.532, 1.903, .461], [2.198, 1.85, .784]]) ball(m.gold, p[0], p[1], p[2], .026);
  rod(m.piano, [2.198, 1.85, .784], [2.198, 1.464, .784], .009);
  disc(m.gold, 2.198, 1.507, .784, .017, .066);
  k.strip(m.glow, 72, (t, upper) => {
    const a = 2 * pi * t, r = (upper ? .141 : .161) + .004 * Math.cos(36 * a);
    return [2.198 + r * Math.sin(a), upper ? 1.492 : 1.245, .784 + r * Math.cos(a)];
  });
  disc(m.glow, 2.198, 1.249, .784, .156, .008, .156, 1, 28);
  disc(m.linen, 2.198, 1.49, .784, .141, .008, .141, 1, 28);
}

function screenPrint(k: Studio) {
  const { m } = k;
  // A small original ink and turquoise print on the walnut return.
  trim(k, m.walnut, .098, 1.363, 1.019, .058, 2.693, 1.355);
  k.place(.134, 1.576, 1.014, -pi / 2, () => {
    trim(k, m.wenge, 0, 0, 0, .592, .833, .039);
    trim(k, m.linen, 0, 0, .025, .558, .798, .017);
    trim(k, m.silk, 0, 0, .035, .443, .678, .007);
    for (let j = 0; j < 6; j++) {
      const scale = .149 - j * .009;
      k.tone(.62 + .06 * j, () => cloth(k, j % 3 ? m.aqua : m.walnut, 17, 1, (u, v) => {
        const x = (u - .5) * 2 * scale + j * .01;
        const ridge = .038 * Math.sin(u * 7 + .7 * j) + .006 * Math.cos(35 * u) + .051 * (j - 1);
        return [x, ridge - (.007 + .067 * Math.sin(pi * u)) * v, .041 + .001 * j];
      }));
    }
    for (const s of both) k.rod(m.wenge, [-.021, -.244, .05], [.104 * s, .188, .05], .005);
    k.ball(m.ochre, -.099, .23, .045, .043, .043, .004, 12);
  });
}

export function readingCorner(k: Studio) {
  const { m, place, box, disc } = k;
  const { cushion } = furniture(k);
  screenPrint(k);
  place(0, carpetTop, 0, 0, () => {
    bridgeLamp(k);
    place(1.039, 0, 1.008, -.034, () => {
      box(m.wenge, 0, .057, 0, 1.389, .114, .671, .032);
      box(m.olive, 0, .209, .012, 1.602, .234, .789, .052);
      box(m.olive, 0, .367, .077, 1.596, .196, .677, .074);
      box(m.olive, 0, .634, -.314, 1.591, .663, .182, .063, -.117);
      for (const s of both) {
        box(m.olive, .751 * s, .628, -.171, .111, .637, .421, .045);
        cushion(m.olive, .344 * s, .707, -.169, .683, .514, .167, -.262, .017 * s, 12);
        cushion(s < 0 ? m.grey : m.linen, .303 * s, .687, .005, .42, .44, .136, -.243, .086 * s, 12);
      }
    });
    // Two round shelves, dark rim and a fan of magazines below the flowers.
    place(2.228, 0, .978, 0, () => {
      for (let j = 0; j < 3; j++) {
        const a = j * 2 * pi / 3 + .88;
        place(.272 * Math.sin(a), 0, .272 * Math.cos(a), -a, () => {
          box(m.walnut, 0, .245, 0, .098, .491, .032, .009);
          trim(k, m.gold, 0, .013, .016, .097, .025, .006);
        });
      }
      disc(m.walnut, 0, .129, 0, .276, .025, .276, 1, 26);
      disc(m.wenge, 0, .495, 0, .312, .038, .312, 1, 32);
      disc(m.shale, 0, .516, 0, .301, .009, .301, 1, 32);
      for (const j of [0, 1]) place(-.029, .142 + j * .018, 0, .22 + j * .163, () => {
        trim(k, m.silk, 0, .008, 0, .328, .016, .222);
        trim(k, j ? m.ochre : m.aqua, 0, .017, 0, .334, .002, .225);
      });
      freesias(k, .022, .522, -.047, .32, 6);
      disc(m.silver, -.042, .527, .145, .128, .012, .067);
      for (const a of [-1, 0, 1]) {
        const x = -.038 + .068 * a;
        k.ball(a ? m.olive : m.ochre, x, .572, .145, .037, .04, .037, 8);
        k.rod(m.walnut, [x, .61, .145], [x + .003, .619, .149], .004);
      }
    });
  });
}

function chair(k: Studio, x: number, z: number, angle: number, slats: boolean) {
  const { m, rod, box } = k;
  k.place(x, carpetTop, z, angle, () => {
    for (const s of both) {
      rod(m.walnut, [s * .228, 0, .217], [s * .196, .43, .182], .034, .034, false);
      rod(m.walnut, [s * .231, 0, -.204], [s * .215, .896, -.267], .027, .027, false);
    }
    box(m.wenge, 0, .39, 0, .474, .051, .438);
    box(m.walnut, 0, .442, .005, .48, .107, .455, .038);
    if (slats) {
      const rail = samples<Vec3>(7, t => [(t - .5) * .458, .889 + .019 * Math.sin(t * pi), -.257 - .04 * Math.sin(t * pi)]);
      k.tube(m.walnut, rail, .019, 8);
      for (let i = -2; i <= 2; i++) {
        const a = i * .071;
        rod(m.walnut, [a, .411, -.215], [a, .898, -.298 + .02 * (i / 2) ** 2], .016, .018, false);
      }
    } else {
      box(m.walnut, 0, .712, -.236, .489, .421, .089, .042, -.121);
      box(m.grey, 0, .715, -.214, .442, .382, .081, .037, -.121);
    }
  });
}

export function desk(k: Studio) {
  const { m, box, rod, place } = k;
  // Recessed screen and the long console form a single visual line behind
  // the desk. Its warm recessed lamp runs below the bottom of the panel.
  box(m.wenge, .088, 1.349, 3.61, .041, 2.65, 3.795);
  for (const z of [2.333, 3.596, 4.859])
    box(m.linen, .124, 1.563, z, .042, 2.204, 1.254);
  trim(k, m.piano, .163, 1.377, 2.876, .047, .945, 1.617);
  trim(k, m.silver, .188, .95, 2.876, .006, .006, .08);
  trim(k, m.wenge, .164, .844, 2.876, .046, .066, 1.471);
  trim(k, m.glow, .155, .763, 2.873, .021, .014, 1.479);
  box(m.walnut, .273, .586, 2.894, .374, .056, 2.337, .018);
  for (const z of [1.88, 3.576, 4.0]) trim(k, m.wenge, .218, .284, z, .254, .565, .076);
  trim(k, m.wenge, .297, .208, 2.735, .259, .089, 1.718);
  trim(k, m.piano, .276, .629, 3.136, .067, .028, .175);
  for (let i = 0; i < 5; i++) trim(k, m.silver, .276, .645, 3.091 + .021 * i, .041, .004, .012);

  chair(k, 1.068, 3.81, -.056, true);
  chair(k, 1.073, 5.108, pi + .06, false);
  const deskY = .776;
  for (const x of [.263, 1.647]) for (const z of [4.185, 4.75])
    trim(k, m.wenge, x, .377, z, .066, .733, .066);
  box(m.walnut, .964, deskY - .027, 4.464, 1.607, .054, .791, .018);
  trim(k, m.grey, .961, deskY + .003, 4.496, 1.018, .006, .681);
  box(m.wenge, .883, deskY + .06, 4.251, .453, .112, .251, .009);
  trim(k, m.walnut, .883, deskY + .085, 4.377, .425, .039, .007);
  trim(k, m.gold, .883, deskY + .05, 4.384, .069, .01, .013);
  for (const s of both) {
    trim(k, m.linen, 1.164 + .082 * s, .791, 4.611, .16, .015, .245);
    trim(k, s < 0 ? m.silk : m.aqua, 1.164 + .082 * s, .8, 4.611, .16, .003, .245);
    for (let j = 0; j < 5; j++)
      trim(k, m.grey, 1.161 + .082 * s, .803, 4.674 - j * .016, .106 - j * .011, .002, .005);
  }
  k.turn(m.cabernet, 1.535, deskY, 4.198, [[.046, 0], [.061, .009], [.082, .069], [.075, .07], [.043, .012]], 1, 14);
  place(.438, .179, 4.49, -pi / 2, () => {
    k.tone(.92, () => {
      trim(k, m.piano, 0, .622, 0, .19, .045, .146);
      box(m.piano, -.069, .666, 0, .049, .038, .171, .016);
      for (let j = 0; j < 4; j++) trim(k, m.grey, .018, .648, .042 - j * .024, .079, .007, .013);
    });
  });
  trim(k, m.silver, .175, 1.372, 4.455, .043, .216, .101);
  rod(m.silver, [.186, 1.389, 4.455], [.556, 1.389, 4.455], .023);
  rod(m.silver, [.556, 1.389, 4.455], [.556, 1.508, 4.455], .017);
  k.disc(m.glow, .555, 1.568, 4.455, .164, .229, .164, .984, 26);
  for (const y of [1.452, 1.683]) k.disc(m.linen, .555, y, 4.455, .166, .008, .166, 1, 26);
}
