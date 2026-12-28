import * as THREE from 'three';
import { both, pi, type Suite } from './space-shanghai-bund-peninsula-suite-kit';
import { chandelier, clubChair, fireplace, flowers, glass, sofa, tableLamp } from './space-shanghai-bund-peninsula-suite-furniture';

function framedArt(k: Suite, y: number, w: number, h: number) {
  const { m, box, border, arc, rod } = k;
  box(m.plaster, 0, y, .035, w, h, .055);
  border(m.brass, 0, y, .078, w + .042, h + .043, .049, .055);
  box(m.rug, 0, y, .07, w - .226, h - .208, .023);
  // Layered gilt semicircles and a stepped fan on silk.
  const radius = Math.min(w * .386, h * .344);
  const foot = y - h * .248;
  for (let i = 0; i < 5; i++) arc(i % 2 ? m.brass : m.flax, 0, foot, .093, radius * (1 - .102 * i), .019, 32);
  for (let i = 0; i < 15; i++) {
    const a = (i + .5) * pi / 15;
    rod(m.brass, [.079 * Math.cos(a), foot + .079 * Math.sin(a), .098],
      [radius * .94 * Math.cos(a), foot + radius * .94 * Math.sin(a), .098], .012, .009, false);
  }
  for (const s of both) for (let i = 0; i < 3; i++) {
    const length = h * (.315 + .077 * i);
    box(m.flax, s * (w * .25 - .085 * i), y + h * .371 - length / 2, .092, .044, length, .014);
  }
}

function drawingRoom(k: Suite) {
  const { m, box, inset, frame, disc, turn, pane, border } = k;
  chandelier(k, -.038, 3.791);
  // The long sofa and gold lamps share the mahogany pier. The end passages
  // connect to the dining salon and keep the centre door axis open.
  frame(-3.296, 4.126, -pi / 2, () => {
    for (const i of [-1, 0, 1]) {
      inset(i * 1.21, 1.641, .012, 1.184, 3.093, m.walnut);
      inset(i * 1.21, 4.928, .009, 1.186, 3.277, m.macassar, m.bronze);
    }
    framedArt(k, 2.1, 2.029, 1.521);
    for (const s of both) {
      box(m.brass, s * 1.79, 3.503, .069, .025, 6.951, .025);
      box(m.plaster, s * 1.685, 4.86, .045, .039, 2.796, .043);
    }
    box(m.brass, 0, 3.252, .063, 3.958, .026, .044);
    box(m.bronze, 0, 3.206, .03, 3.936, .058, .076);
  });
  sofa(k, -2.678, 4.126, -pi / 2, 2.533);
  for (const s of both) {
    const z = 4.126 + s * 1.622;
    disc(m.macassar, -2.675, .312, z, .278, .568, .266, .851, 12);
    disc(m.brass, -2.675, .612, z, .282, .046, .273, 1, 14);
    disc(m.nero, -2.675, .65, z, .331, .046, .33, 1, 18);
    tableLamp(k, -2.675, .675, z);
    clubChair(k, .297 - s * .13, 4.139 + s * 1.837, s > 0 ? pi - .478 : .43);
  }
  frame(-.703, 4.159, 0, () => {
    const w = 1.26, d = 1.793;
    pane(0, .428, 0, w, d, true);
    for (const s of both) {
      box(m.brass, s * w * .5, .426, 0, .032, .046, d + .036);
      box(m.brass, 0, .426, s * d * .5, w - .016, .046, .032);
      for (const t of both) {
        box(m.bronze, s * (w * .5 - .02), .241, t * (d * .5 - .017), .042, .405, .045);
        box(m.brass, s * (w * .5 - .02), .079, t * (d * .5 - .017), .06, .074, .063);
      }
    }
    box(m.macassar, 0, .139, 0, w - .069, .026, d - .067);
    for (let i = 0; i < 3; i++) box(i === 1 ? m.plum : m.flax, .246, .176 + i * .034, .294, .383, .031, .253);
    // Champagne cooler, two flutes, sculpted porcelain and canapes.
    turn(m.nickel, -.31, .433, -.489, [[.099, 0], [.136, .215], [.126, .216], [.094, .022]], 1, 16);
    disc(m.green, -.302, .642, -.507, .045, .239, .045, 1, 10);
    disc(m.green, -.302, .793, -.507, .018, .106, .018, 1, 10);
    disc(m.brass, -.302, .819, -.507, .021, .085, .021, 1, 9);
    for (const s of both) glass(k, .097 + s * .098, .433, -.438 + s * .051, true);
    flowers(k, -.256, .434, .369, .75);
    disc(m.china, .288, .454, .237, .163, .023, .272, 1.04, 14);
    for (let i = -1; i <= 1; i++) {
      box(m.flax, .281, .48, .231 + i * .131, .109, .029, .077);
      k.leaf([.285, .499, .238 + i * .131], .036, .023, .032, i ? m.flower : m.green);
    }
  });
  frame(3.261, 3.436, pi * .5, () => {
    for (const s of both) {
      inset(1.555 * s, 1.431, 0, .912, 2.748, m.walnut, m.brass);
      box(m.macassar, 1.55 * s, 1.458, .049, .565, 2.368, .061, 0, .52);
      for (const y of [.631, 1.342, 2.078]) {
        box(m.brass, 1.55 * s, y, .166, .577, .021, .294);
        box(m.shade, 1.55 * s, y - .029, .097, .471, .042, .035);
      }
      for (const y of [.646, 1.364]) turn(m.china, s * 1.548, y, .192,
        [[.063, 0], [.116, .127], [.081, .251], [.035, .294], [.061, .329], [.049, .329], [.031, .305]], 1, 10);
    }
    fireplace(k, 1.905, false);
    box(m.macassar, 0, 2.073, .031, 2.192, 1.594, .102, 0, .52);
    box(m.lacquer, 0, 2.132, .109, 1.967, 1.166, .088);
    border(m.bronze, 0, 2.133, .157, 1.98, 1.171, .023, .017);
    box(m.mirror, 0, 2.14, .151, 1.82, 1.016, .012);
    box(m.lacquer, 0, 2.139, .16, 1.8, 1, .017);
    box(m.lamp, .805, 1.603, .164, .024, .009, .009);
    box(m.macassar, 0, 2.895, .096, 4.129, .123, .345);
    box(m.brass, 0, 2.953, .134, 4.157, .031, .318);
    for (const i of [-1, 0, 1]) inset(i * 1.492, 4.97, 0, 1.393, 3.478, m.plaster, m.ivory);
  });
}

export function diningSeat(k: Suite, x: number, z: number, yaw: number) {
  const { m, box, frame, rod } = k;
  frame(x, z, yaw, () => {
    for (const s of both) {
      for (const t of both) rod(m.macassar, [s * .226, .021, t * .206], [s * .206, .415, t * .182], .044, .047, false);
      rod(m.walnut, [s * .212, .383, -.196], [s * .197, .989, -.277], .039, .064, false);
    }
    box(m.macassar, 0, .391, 0, .494, .067, .468);
    box(m.flax, 0, .467, .015, .495, .099, .49, .037);
    box(m.veil, 0, .776, -.239, .401, .403, .086, 0, 0, -.132);
    box(m.walnut, 0, .99, -.267, .459, .052, .084);
    box(m.brass, 0, .978, -.315, .352, .013, .018);
  });
}

function diningRoom(k: Suite) {
  const { m, box, frame, disc, turn, rod } = k;
  const cx = -6.471, cz = 3.881;
  chandelier(k, cx, cz);
  // The pier behind the brass telescope continues above the transom line.
  for (const y of [1.81, 5.3]) {
    k.inset(-4.683, y, .328, 1.682, 3.009, m.plaster, m.ivory);
    k.border(m.brass, -4.683, y, .351, 1.492, 2.808, .016, .009);
    for (const s of both) box(m.ivory, -4.683 + s * .598, y, .349, .035, 2.583, .027);
  }
  frame(cx, cz, 0, () => {
    for (const s of both) {
      const z = s * 1.087;
      disc(m.macassar, 0, .129, z, .501, .181, .44, .897, 10);
      disc(m.brass, 0, .239, z, .387, .071, .36, .95, 10);
      disc(m.walnut, 0, .491, z, .27, .482, .216, 1.27, 10);
    }
    box(m.macassar, 0, .689, 0, 1.311, .15, 3.951);
    box(m.brass, 0, .764, 0, 1.495, .025, 4.117);
    box(m.walnut, 0, .812, 0, 1.549, .08, 4.173, .036);
    k.floorBand(m.brass, 0, .855, 0, 1.405, 4.046, .015);
    function placeSetting(x: number, z: number, yaw: number) {
      frame(x, z, yaw, () => {
        disc(m.brass, 0, .861, 0, .155, .009, .155, 1, 14);
        disc(m.china, 0, .872, 0, .14, .016, .14, 1.048, 14);
        box(m.veil, 0, .898, 0, .091, .033, .171);
        box(m.brass, 0, .911, -.013, .103, .019, .042);
        for (const s of both) {
          box(m.nickel, s * .198, .863, 0, .014, .012, .199);
          box(m.nickel, s * .198, .865, .082, .028, .015, .073);
        }
        turn(m.crystal, .147, .857, .196, [[.03, 0], [.004, .009], [.004, .074],
        [.035, .101], [.031, .144], [.028, .139]], 1, 6);
      });
    }
    for (const s of both) {
      for (let i = 0; i < 4; i++) {
        const z = (i - 1.5) * .873;
        diningSeat(k, s * 1.054, z, s * pi / 2);
        placeSetting(s * .467, z, s * pi / 2);
      }
      diningSeat(k, 0, s * 2.373, s === 1 ? pi : 0);
      placeSetting(0, s * 1.792, s === 1 ? pi : 0);
      turn(m.nickel, 0, .854, s * .861, [[.093, 0], [.102, .031], [.02, .062], [.019, .255], [.059, .302]], 1, 10);
      disc(m.veil, 0, 1.274, s * .861, .027, .239, .027, 1, 8);
      k.leaf([0, 1.415, s * .861], .011, .033, .011, m.lamp);
    }
    flowers(k, 0, .853, 0, 1.125, 13);
  });
  frame(-5.948, 7.486, pi, () => {
    fireplace(k, 2.225, true);
    for (const s of both) {
      box(m.walnut, s * 1.562, 1.778, 0, .692, 3.462, .062);
      box(m.brass, s * 1.561, 1.614, .157, .088, 1.687, .092);
      box(m.shade, s * 1.561, 1.843, .231, .178, .539, .171);
    }
    for (let i = -1; i <= 1; i++) k.inset(i * 1.671, 5.111, 0, 1.511, 2.818, m.plaster, m.ivory);
  });
  // A brass telescope is visible beside the dining-room window in the
  // hotel's 2025 suite photographs. Preserve the line of sight to Pudong.
  frame(-4.492, 1.253, -.166, () => {
    for (let i = 0; i < 3; i++) {
      const a = i * 2 * pi / 3;
      rod(m.walnut, [.35 * Math.cos(a), .018, .35 * Math.sin(a)], [0, 1.22, 0], .042, .051, false);
    }
    disc(m.brass, 0, 1.242, 0, .103, .149, .103, .78, 12);
    rod(m.bronze, [0, 1.213, 0], [0, 1.461, 0], .055);
    rod(m.brass, [0, 1.381, .32], [0, 1.554, -.472], .137, .13, true);
    rod(m.lacquer, [0, 1.36, .431], [0, 1.381, .303], .066, .06, true);
    rod(m.nickel, [0, 1.552, -.454], [0, 1.563, -.511], .16, .14, true);
  });
  frame(-3.472, 4.12, pi * .5, () => {
    for (let i = -1; i <= 1; i++) k.inset(i * 1.112, 3.4, .006, 1.038, 6.266, m.walnut, m.brass);
    framedArt(k, 2.671, 2.149, 2.289);
  });
  frame(-10.527, 5.828, -pi * .5, () => {
    box(m.macassar, 0, .479, .258, 2.447, .89, .586, 0, .5);
    box(m.marble, 0, .941, .245, 2.475, .055, .659);
    for (const i of [-1, 0, 1]) k.inset(.781 * i, .481, .561, .747, .721, m.walnut, m.brass);
    for (const s of both) {
      disc(m.china, .781 * s, 1.006, .284, .208, .063, .213, 1.08, 13);
      const dome = new THREE.SphereGeometry(.177, 10, 5, 0, 2 * pi, 0, pi * .5);
      k.add(m.nickel, dome, .781 * s, 1.04, .284);
      disc(m.brass, .781 * s, 1.225, .284, .026, .049, .026, .9, 8);
    }
    flowers(k, 0, .971, .269, .908, 7);
  });
}

export function salon(k: Suite) {
  drawingRoom(k);
  diningRoom(k);
}
