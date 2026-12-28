import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import { elevation, hangingRail, sill, type Interior } from './space-shanghai-council-explore-kit';

// Probat drum, hopper and cooling tray are already fitted to the corner
// window. Complete the side seen through the new internal glass instead
// of placing a second machine behind it.
export function roastingRoom(k: Interior) {
  const { m, place, trim, board, pane, rod, disc, tube, discFace, ring, fillet, add } = k;
  const end = -5.69, split = -20.092;
  function partition(width: number, service: boolean) {
    board(m.maple, 0, .363, 0, width, .734, .116);
    trim(m.ink, 0, .062, .063, width, .126, .041);
    trim(m.walnut, 0, .741, 0, width + .006, .049, .163);
    trim(m.ink, 0, .771, -.024, width, .038, .082);
    trim(m.ink, 0, 3.069, -.024, width + .012, .058, .084);
    board(m.plaster, 0, 3.492, -.016, width, .816, .138);
    pane(0, 1.921, -.024, width - .032, 2.265);
    for (let j = 0; j <= 4; j++) {
      const u = (width - .046) * (j / 4 - .5);
      trim(m.ink, u, 1.919, -.024, .034, 2.323, .049);
    }
    if (service) {
      const edge = width * .5 - 1.061;
      for (const u of [edge, width * .5 - .043]) trim(m.ink, u, 1.529, .059, .046, 3.059, .038);
      rod(m.silver, [edge + .087, .962, .107], [edge + .087, 1.481, .107], .024);
      for (const y of [1.002, 1.44]) rod(m.silver, [edge + .087, y, .026], [edge + .087, y, .109], .021);
    }
  }
  place(split, 0, (end - .572) / 2, -pi / 2, () => partition(-end - .572, false));
  place((-24.401 + split) / 2, 0, end, pi, () => partition(4.31, true));

  // Continue the 193 mm flue from the exact upper end on the machine.
  const x = -21.971 + .329 + .697, z = -1.957, y = (3.998 - sill) * elevation;
  tube(m.silver, [[x, y - .054, z], [x, 3.17, z], [x, 3.351, z - .091],
    [x, 3.41, z - .31], [x, 3.41, z - .79], [x, 3.41, -4.424]], .0965, 17);
  for (const v of [-2.671, -3.621, -4.379]) {
    discFace(m.ink, x, 3.41, v, .107, .052, 12);
    rod(m.silver, [x, 3.501, v], [x, 3.899, v], .014);
  }
  disc(m.silver, x, 2.679, -4.51, .244, 1.548, .244, 1, 16);
  disc(m.silver, x, 1.627, -4.51, .079, .568, .079, 3.06, 16);
  for (const h of [1.92, 3.423]) disc(m.ink, x, h, -4.51, .257, .042);
  for (const s of both) {
    const u = x + s * .28;
    rod(m.ink, [u, 0, -4.51], [u, 2.197, -4.51], .042, .055, false);
    trim(m.silver, u, .019, -4.51, .162, .041, .246);
  }
  trim(m.ink, x, 2.117, -4.51, .611, .074, .059);
  disc(m.ink, x, .703, -4.51, .133, 1.329, .133, 1, 14);
  disc(m.silver, x, 1.215, -4.51, .152, .045);

  // A drive housing with a belt, bearing cap and cooling fins on the
  // formerly inaccessible rear of the retained roasting drum.
  place(-21.642, (2.021 - sill) * elevation, -2.196, pi, () => {
    discFace(m.ink, 0, 0, .063, .496, .148, 20);
    discFace(m.silver, 0, 0, .157, .293, .089, 16);
    discFace(m.walnut, 0, 0, .205, .102, .062);
    ring(m.ink, 0, 0, .232, .17, .018, .17, true, 16);
    for (let n = 0; n < 8; n++) {
      const h = n * pi / 4;
      discFace(m.gold, .224 * Math.sin(h), .224 * Math.cos(h), .204, .014, .027, 6);
    }
    discFace(m.ink, -.493, -.406, .202, .145, .469);
    for (let j = 0; j < 5; j++) discFace(m.silver, -.493, -.406, .223 + j * .042, .149, .016);
    rod(m.ink, [.006, -.148, .215], [-.39, -.493, .215], .039, .046, false);
    rod(m.ink, [-.1, .083, .215], [-.56, -.302, .215], .039, .046, false);
  });

  // Grain sacks, lidded bins and a sample bench are kept behind glass.
  for (const [u, v, h] of [[-23.78, -1.218, .819], [-23.241, -1.488, .746], [-23.731, -1.902, .688]]) {
    const shell = new THREE.SphereGeometry(1, 9, 6).scale(.274, h * .591, .232);
    const p = shell.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) / h;
      p.setXYZ(i, p.getX(i) * (1 + .151 * Math.cos(8 * t)), p.getY(i), p.getZ(i) * (1 + .11 * Math.sin(6 * t)));
    }
    shell.computeVertexNormals();
    add(m.linen, shell, u, h * .59, v);
    disc(m.walnut, u, h * 1.101, v, .104, .056, .085, .83);
    disc(m.linen, u, h * 1.16, v, .086, .106, .058, 1.49);
  }
  place(-23.974, 0, -4.041, -pi / 2, () => {
    board(m.silver, 0, .443, 0, 2.784, .872, .638);
    fillet(m.maple, 0, .898, 0, 2.846, .058, .734, .064);
    for (let j = 0; j < 4; j++) {
      const u = (j - 1.5) * .674;
      trim(m.ink, u, .439, .323, .647, .781, .013);
      trim(m.silver, u, .44, .331, .624, .753, .016);
      trim(m.ink, u, .747, .36, .265, .036, .055);
      const h = j < 2 ? .388 : .296;
      disc(m.satin, u, .923 + h / 2, 0, .19, h, .19, 1.06);
      disc(m.ink, u, .93 + h, 0, .206, .037);
      trim(m.maple, u, .935 + h * .536, .19, .091, .065, .011);
    }
    trim(m.silver, 0, 1.987, 0, 2.813, .053, .311);
    for (const sign of both) trim(m.ink, sign * 1.15, 1.919, -.086, .036, .118, .467);
    trim(m.glow, 0, 1.959, .145, 2.756, .014, .038);
  });
}

function grinder(k: Interior, x: number, y: number, z: number) {
  const { m, place, fillet, disc, turn, trim } = k;
  place(x, y, z, pi, () => {
    fillet(m.ink, 0, .023, 0, .179, .048, .311, .039, 2);
    disc(m.satin, 0, .203, -.046, .09, .336, .096, 1.04, 12);
    disc(m.silver, 0, .339, -.046, .1, .037);
    disc(m.ink, 0, .379, -.046, .09, .048);
    turn(m.glass, 0, .4, -.046, [[.052, 0], [.122, .093], [.122, .257]], 1, 12);
    turn(m.walnut, 0, .402, -.046, [[.048, 0], [.118, .093], [.119, .199]], 1, 12);
    disc(m.piano, 0, .601, -.046, .119, .006);
    disc(m.ink, 0, .664, -.046, .128, .019);
    trim(m.silver, 0, .246, .081, .062, .111, .107, .311);
    trim(m.ink, 0, .287, .122, .089, .074, .019, -.23);
    for (const sign of both) trim(m.silver, sign * .041, .137, .082, .017, .016, .09, -.042);
  });
}

function espresso(k: Interior, x: number, z: number, marked: boolean) {
  const { m, place, trim, fillet, disc, rod, discFace, tube, label } = k;
  place(x, .976, z, 0, () => {
    for (const s of both) for (const t of both) disc(m.ink, s * .447, .051, t * .212, .027, .101);
    fillet(m.silver, 0, .119, 0, 1.021, .066, .601, .057);
    fillet(m.satin, 0, .243, .148, .998, .251, .286, .054);
    trim(m.gold, 0, .277, .3, .923, .009, .012);
    fillet(m.satin, 0, .381, .005, 1.054, .131, .599, .056);
    fillet(m.ink, 0, .446, .005, 1.015, .018, .571, .047);
    for (const s of both) {
      trim(m.maple, s * .501, .294, .131, .037, .28, .321, -.102);
      for (let j = 0; j < 2; j++) discFace(m.gold, s * .441, .24 + .134 * j, .303, .012, .018, 6);
      tube(m.silver, [[s * .47, .326, -.185], [s * .563, .306, -.203],
        [s * .557, .199, -.273], [s * .519, .16, -.28]], .009, 6);
    }
    if (marked) label(m.ink, '% ARABICA', 0, .211, .296, .435, .058);
    else label(m.ink, '%', 0, .219, .297, .078, .082);
    for (const s of [-1, 0, 1]) {
      const u = s * .289;
      disc(m.silver, u, .288, -.176, .062, .078);
      disc(m.ink, u, .251, -.176, .047, .014);
      rod(m.silver, [u, .265, -.209], [u + .042, .244, -.291], .017);
      rod(m.walnut, [u + .033, .248, -.284], [u + .067, .226, -.373], .025);
      disc(m.silver, u, .463, -.107, .028, .037);
      rod(m.maple, [u, .481, -.107], [u, .489, -.232], .025);
      discFace(m.ink, u, .392, -.297, .04, .014);
      discFace(m.satin, u, .392, -.307, .033, .012);
    }
    for (let i = 0; i < 5; i++) {
      const u = (i - 2) * .164;
      disc(m.satin, u, .49, .123, .058, .071, .058, .64, 9);
      disc(m.maple, u, .526, .123, .031, .004, .031, 1, 9);
    }
    for (const z of [-.262, .255]) {
      for (const sign of both) trim(m.silver, .443 * sign, .482, z, .013, .056, .013);
      trim(m.silver, 0, .511, z, .895, .014, .014);
    }
  });
}

// The continuous rounded bar is faced with ivory glazed ceramic modules.
// All of the narrow grout lines and skirtings follow the front face only.
export function coffeeBar(k: Interior) {
  const { m, trim, place, fillet, disc, label, pane, board } = k;
  place(-15.966, 0, -6.321, 0, () => {
    fillet(m.ink, 0, .086, 0, 6.144, .183, .791, .273, 5);
    fillet(m.satin, 0, .526, 0, 6.279, .779, .941, .341, 6);
    fillet(m.silver, 0, .907, 0, 6.289, .023, .962, .349, 6);
    fillet(m.shell, 0, .944, 0, 6.357, .064, 1.027, .402, 6);
    for (let j = -15; j <= 15; j++) trim(m.smoke, j * .181, .522, .471, .005, .767, .004);
    for (const s of both) trim(m.smoke, 0, .522 + .129 * s, .471, 5.602, .005, .005);
    for (const s of both) {
      for (const t of both) for (let j = 1; j <= 5; j++) {
        const a = j * pi / 12;
        const u = s * (2.7985 + .341 * Math.cos(a)), v = t * (.1295 + .341 * Math.sin(a));
        trim(m.smoke, u, .519, v, .005, .765, .005);
      }
    }
    trim(m.wick, 0, .137, .422, 5.704, .016, .04);
    trim(m.silver, 0, .117, .382, 5.716, .041, .035);
    hangingRail(k, 0, 3.89, .029, 6.216, 2.619);
    espresso(k, -.937, .051, true);
    espresso(k, .904, .051, false);
    for (const x of [-1.668, -.192, .164]) grinder(k, x, .976, -.019);

    // A folded till, two cup stacks and a porcelain cone station.
    fillet(m.ink, -2.531, .995, -.029, .295, .038, .233, .035);
    trim(m.silver, -2.531, 1.084, -.061, .158, .172, .03, .32);
    trim(m.ink, -2.531, 1.208, -.028, .326, .231, .029, .284);
    trim(m.smoke, -2.531, 1.208, -.046, .301, .203, .01, .284);
    label(m.satin, '%', -2.531, 1.203, -.011, .059, .066, .284);
    for (const sign of both) {
      const x = -2.041 + sign * .081;
      disc(m.satin, x, 1.089, .173, .042, .229, .042, 1.16);
      for (let i = 0; i < 7; i++) disc(m.plaster, x, 1.113 + i * .015, .173, .051, .005, .051, 1, 8);
      label(m.ink, '%', x, 1.044, .222, .034, .036);
    }
    for (const u of [1.645, 1.895]) {
      k.turn(m.glass, u, .976, .107, [[.062, 0], [.069, .013], [.038, .114], [.044, .129]], 1, 10);
      disc(m.tea, u, 1.008, .107, .061, .054, .061, .78);
      disc(m.satin, u, 1.109, .107, .07, .019);
      disc(m.satin, u, 1.166, .107, .029, .108, .029, 2.57, 12);
    }

    // Single clear case with a recessed brass tray and small baked goods.
    const x = 2.549;
    fillet(m.maple, x, 1.012, .024, .899, .074, .543, .04);
    pane(x, 1.237, .288, .889, .393);
    pane(x, 1.428, .024, .892, .531, true);
    for (const s of both) {
      place(x + s * .441, 0, .024, pi / 2, () => pane(0, 1.237, 0, .518, .393));
      trim(m.gold, x + s * .438, 1.236, -.225, .022, .406, .029);
      trim(m.gold, x, 1.429, .023 + s * .267, .896, .019, .018);
    }
    for (const t of [-1, 0, 1]) for (const s of both) {
      const u = x + .264 * t, v = .018 + s * .117;
      disc(m.satin, u, 1.061, v, .104, .027, .095, 1.05, 10);
      disc(s < 0 ? m.walnut : m.ochre, u, 1.117, v, .077, .094, .065, 1.013, 9);
      disc(s < 0 ? m.maple : m.satin, u, 1.169, v, .083, .021, .069, .949, 9);
    }

    // Staff aisle and rear prep bench. Keep a clear walk around both ends.
    board(m.maple, -.631, .461, -2.036, 4.871, .913, .652);
    fillet(m.silver, -.631, .935, -2.036, 4.941, .046, .723, .093);
    for (let i = 0; i < 7; i++) {
      const u = -.633 + (i - 3) * .69;
      trim(m.walnut, u, .466, -2.374, .677, .854, .028);
      trim(m.ink, u, .807, -2.396, .211, .024, .035);
    }
    for (let i = 0; i < 5; i++) {
      const u = .246 + .301 * i;
      disc(m.satin, u, 1.127, -2.019, .104, .344);
      disc(m.maple, u, 1.304, -2.019, .109, .036);
    }
    fillet(m.ink, -1.954, .964, -2.04, .735, .023, .472, .086);
    fillet(m.silver, -1.954, .975, -2.04, .693, .017, .429, .079);
    k.tube(m.silver, [[-2.421, .938, -2.04], [-2.421, 1.206, -2.04], [-2.349, 1.29, -2.04],
      [-2.187, 1.29, -2.04], [-2.147, 1.228, -2.04]], .016, 10);
  });
}
