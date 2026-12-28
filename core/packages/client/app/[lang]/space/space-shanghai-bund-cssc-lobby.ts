import { axis, box, drum, hall, pair, pane, pavement, pi, type Cssc, type Face } from './space-shanghai-bund-cssc-kit';
import { display, pot, rounded, teacup } from './space-shanghai-bund-cssc-joinery';
import { under } from './space-shanghai-bund-cssc-skin';

const wall = 16.46, half = 17.52;
const doorSide = 8.52, jamb = 5.56, post = 2.91;
const clearHeight = 3.44;

// Bronze outer frame, fixed lights and two independent door openings.
// These run through both glazed lines of the recessed vestibule.
function portal(k: Cssc, f: Face, outer: boolean) {
  const { m } = k;
  box(m.bronze, f, 0, 3.828, 0, doorSide * 2 + .24, .786, outer ? .445 : .282);
  box(m.graphite, f, 0, clearHeight, .117, 17.06, .048, .144);
  box(m.lamp, f, 0, 3.397, .055, 16.74, .033, .052);
  pane(m.clear, f, -post, post, hall, clearHeight, 0);
  box(m.bronze, f, 0, 1.89, .018, .083, 3.149, .113);
  for (const side of pair) {
    pane(m.clear, f, side < 0 ? -doorSide : jamb, side < 0 ? -jamb : doorSide, hall, clearHeight);
    for (const [s, w] of [[doorSide, .389], [jamb, .162], [post, .131]]) {
      box(m.bronze, f, side * s, 1.882, .021, w, 3.139, .249);
      box(m.chrome, f, side * (s - w * .283), 1.883, .148, .016, 3.071, .023);
    }
    // Stowed sliding leaf, track, etched safety stripe and pull.
    const leaf = side * (post - .784);
    box(m.bronze, f, leaf, .387, .127, 1.301, .128, .067);
    box(m.metal, f, side * (post - 1.387), 1.855, .116, .053, 3.016, .092);
    box(m.chrome, f, side * (post - .225), 1.832, .243, .038, 1.533, .044);
    for (const y of [1.091, 2.556]) box(m.chrome, f, side * (post - .225), y, .166, .043, .047, .167);
    box(m.metal, f, side * 4.228, .329, .06, 2.61, .017, .108);
    for (const y of [1.233, 1.292]) {
      pane(m.ivory, f, side === -1 ? -8.36 : 5.63, side === -1 ? -5.63 : 8.36, y, y + .018, .007);
      pane(m.ivory, f, side === -1 ? -2.83 : .042, side === -1 ? -.042 : 2.83, y, y + .018, .009);
    }
  }
}

function glazing(k: Cssc) {
  const { hq, m } = k, f = axis(hq, 0, wall);
  portal(k, f, true);
  portal(k, axis(f, 0, -2.619), false);
  box(m.marble, f, 0, .263, .199, 17.9, .114, .396);
  box(m.carpet, f, 0, .328, -1.321, 16.69, .016, 2.176);
  box(m.bronze, f, 0, 4.134, -1.322, 17.509, .168, 2.622);
  for (let j = -3; j <= 3; j++) box(m.lamp, f, j * 2.26, 4.036, -1.234, .125, .029, .125);
  pane(m.clear, f, -doorSide, doorSide, 4.212, under);
  for (let i = -3; i <= 3; i++) box(m.graphite, f, i * 2.13, 5.637, 0, .095, 2.927, .146);
  box(m.metal, f, 0, 5.23, .009, 17.14, .092, .136);

  for (const side of pair) {
    const ret = axis(f, side * doorSide, -1.309, -side * pi / 2);
    pane(m.clear, ret, -1.293, 1.294, hall, 4.114);
    box(m.bronze, ret, 0, 2.229, .003, .09, 3.818, .184);
    const l = side === -1 ? -half : doorSide, r = side === -1 ? -doorSide : half;
    pane(m.clear, f, l, r, hall, under);
    for (let i = 0; i <= 4; i++) {
      const x = l + (r - l) * i / 4;
      box(m.graphite, f, x, 3.706, -.026, .127, 6.794, .195);
      box(m.metal, f, x, 3.865, .078, .047, 6.296, .032);
    }
    box(m.metal, f, side * 13.02, 4.233, .023, 8.942, .128, .128);
    box(m.graphite, f, side * 13.02, .432, 0, 8.978, .244, .207);

    const flank = axis(hq, side * half, 0, -side * pi / 2);
    // On both elevations the street-facing run is the positive local Z
    // half. Read it in the direction of each side's outward-facing frame.
    const lSide = side > 0 ? -wall : .21, rSide = side > 0 ? -.21 : wall;
    pane(m.clear, flank, lSide, rSide, hall, under);
    pane(m.glass, flank, side > 0 ? -.21 : -wall, side > 0 ? wall : .21, pavement, under, 0, side * 18, 13, 8, 1);
    box(m.metal, flank, (lSide + rSide) * .5, 4.233, .019, wall + .2, .107, .132);
    for (let i = -7; i <= 7; i++) box(m.graphite, flank, i * wall / 8, 3.663, -.021, .117, 6.86, .184);
    box(m.graphite, flank, 0, .433, 0, wall * 2, .247, .19);
    for (const zz of [-11.9, -1.07, 6.54, 14.41]) {
      box(m.marble, hq, side * 16.612, 3.696, zz, 1.039, 6.81, 1.034);
      box(m.bronze, hq, side * 16.612, .477, zz, 1.092, .313, 1.105);
    }
  }
  const back = axis(hq, 0, -wall, pi);
  pane(m.glass, back, -half, half, pavement, under, 0, 91, 22, 18, 1);
  box(m.graphite, back, 0, 4.27, .029, half * 2, .281, .235);
  for (let i = -9; i <= 9; i++) box(i % 4 === 0 ? m.stone : m.graphite, back, half * i / 9, 3.645, .033, i % 4 === 0 ? .64 : .116, 6.91, .198);

  // Thin, full-width projecting soffit with the recessed rectangular
  // luminaires visible on the daylight reference, not a slab at street level.
  box(m.graphite, f, 0, 6.624, 2.064, 33.51, .289, 4.983);
  box(m.metal, f, 0, 6.686, 4.59, 33.57, .128, .151);
  box(m.lamp, f, 0, 6.526, 4.567, 33.19, .033, .102);
  for (let i = -5; i <= 5; i++) {
    box(m.metal, f, i * 3.04, 6.467, 2.347, .035, .031, 4.116);
    box(m.lamp, f, i * 3.04, 6.444, 3.422, .428, .041, .355);
  }
}

function hallBack(k: Cssc) {
  const { hq: f, m, script } = k;
  // Public reception only. The two side alcoves terminate at closed
  // lift doors. No corridors through the private part of the building.
  box(m.sand, f, 0, 3.656, .41, 12.3, 6.732, .47);
  box(m.graphite, f, 0, 3.571, .694, 9.427, 6.54, .142);
  for (let j = -3; j <= 3; j++) {
    box(m.marble, f, j * 1.321, 3.528, .797, 1.307, 6.446, .13);
  }
  script(m.blue, f, 'CSSC', [0, 3.731, .869], 4.28, 1.091, .085, .246);
  for (const s of pair) {
    for (let j = 0; j < 8; j++) box(m.bronze, f, s * (4.867 + j * .154), 3.36, .724, .083, 6.167, .237);
    box(m.sand, f, s * 14.124, 3.593, .468, 6.731, 6.571, .444);
    box(m.walnut, f, s * 14.118, 3.127, .702, 5.86, 5.244, .085);
    for (let i = 0; i < 9; i++) box(m.bronze, f, s * (11.526 + i * .648), 3.108, .75, .029, 5.177, .034);
    box(m.sand, f, s * 6.02, 3.221, -2.605, .245, 5.852, 5.733);
    box(m.sand, f, s * 10.877, 3.211, -2.66, .253, 5.826, 5.905);
    const lift = axis(f, s * 8.433, -5.449);
    box(m.walnut, lift, 0, 2.537, -.153, 4.858, 4.492, .284);
    box(m.bronze, lift, 0, 1.783, .021, 2.124, 2.953, .115);
    box(m.graphite, lift, 0, 1.63, .105, 1.764, 2.614, .051);
    for (const side of pair) box(m.metal, lift, side * .423, 1.635, .144, .819, 2.574, .034);
    box(m.leather, lift, 1.422, 1.724, .048, .164, .509, .137);
    box(m.lamp, lift, 1.422, 1.877, .124, .071, .068, .023);
    box(m.ivory, lift, 0, 4.292, 2.941, 4.866, .205, 6.126);
    box(m.lamp, lift, 0, 4.179, 2.616, .196, .038, 4.71);
    box(m.marble, f, s * 8.422, 5.657, .407, 4.826, 2.908, .46);
    box(m.bronze, f, s * 8.42, 4.253, .586, 4.88, .149, .303);
    pot(k, f, s * 5.392, hall, 1.838, 1.39);
    pot(k, f, s * 15.52, hall, 13.636, 1.13);
  }
  // Faceted stone reception with a recessed bronze toe and a separate
  // lower, accessible counter on the eastern end.
  rounded(m.bronze, f, -.451, .427, 3.447, 6.34, .21, 1.147, .186, .02);
  rounded(m.marble, f, -.451, .954, 3.447, 6.56, .864, 1.311, .218, .025);
  rounded(m.bronze, f, -.451, 1.38, 3.447, 6.635, .057, 1.333, .257, .009);
  rounded(m.ivory, f, -.451, 1.453, 3.447, 6.693, .102, 1.367, .261, .017);
  box(m.lamp, f, -.454, .545, 4.064, 5.821, .032, .115);
  box(m.bronze, f, 3.907, .693, 3.418, .115, .784, 1.158);
  box(m.marble, f, 3.303, 1.069, 3.42, 1.394, .087, 1.226);
  for (const x of [-1.933, .942]) {
    box(m.graphite, f, x, 1.539, 3.129, .316, .067, .182);
    box(m.chrome, f, x, 1.633, 3.126, .074, .214, .064);
    display(k, axis(f, x, 3.119, pi), 0, 1.821, 0, .623, .328);
  }
  const directory = axis(f, 11.394, 14.95, -.134);
  box(m.graphite, directory, 0, .476, 0, 1.206, .306, .694);
  box(m.bronze, directory, 0, 1.588, 0, 1.095, 2.154, .246);
  display(k, directory, 0, 1.682, .158, .967, 1.695);
  for (let i = 0; i < 5; i++) pane(m.metal, directory, -.365, .362 - i * .065, 1.522 - i * .098, 1.547 - i * .098, .219);
  script(m.blue, directory, 'CSSC', [0, 2.05, .222], .779, .203, .018, .192);
}

function settee(k: Cssc, f: Face, seats: number) {
  const { m } = k;
  const w = .79 * seats + .316;
  rounded(m.bronze, f, 0, .401, 0, w - .146, .119, .763, .097, .017);
  rounded(m.leather, f, 0, .55, 0, w, .209, .924, .128, .031);
  for (let i = 0; i < seats; i++) {
    const x = (i - (seats - 1) / 2) * .79;
    rounded(m.sand, f, x, .711, .077, .779, .19, .708, .067, .042);
    rounded(m.sand, f, x, 1.037, -.332, .779, .653, .194, .047, .032, -.155);
  }
  for (const s of pair) rounded(m.leather, f, s * (w / 2 - .079), .775, .007, .167, .413, .919, .044, .024);
}

function seating(k: Cssc, f: Face) {
  const { m } = k;
  rounded(m.carpet, f, 0, .335, 0, 5.617, .027, 5.839, .267, 0);
  settee(k, axis(f, 0, -1.956), 3);
  for (const s of pair) settee(k, axis(f, s * 1.906, .55, s * .415 * pi), 1);
  drum(m.bronze, f, 0, -.202, .353, .393, .608, .61, 16);
  drum(m.leather, f, 0, -.202, .39, .748, .31, .369, 12);
  drum(m.marble, f, 0, -.202, .738, .789, .771, .771, 18, true);
  box(m.blue, f, .176, .806, -.377, .318, .036, .219);
  box(m.ivory, f, .186, .837, -.363, .26, .026, .176);
  teacup(k, f, -.293, .789, .022);
  pot(k, f, -.383, .789, -.492, .26);
}

export function csscLobby(k: Cssc) {
  const { m, hq: f } = k;
  box(m.marble, f, 0, .263, 0, 35.11, .114, 32.925);
  box(m.ivory, f, 0, 6.891, 8.352, 35.016, .344, 16.506);
  for (const s of pair) {
    box(m.bronze, f, s * 7.971, .323, 8.48, .049, .006, 15.767);
    box(m.graphite, f, s * 8.191, .322, 8.464, .282, .004, 15.801);
    box(m.walnut, f, s * 13.036, 6.718, 8.37, 8.384, .142, 16.242);
    for (let j = 0; j < 6; j++) box(m.lamp, f, s * (9.784 + j * 1.283), 6.638, 8.481, .069, .022, 15.541);
    box(m.bronze, f, s * 8.687, 6.468, 8.381, .183, .508, 16.327);
    box(m.lamp, f, s * 8.354, 6.692, 8.382, .123, .087, 16.068);
    seating(k, axis(f, s * 12.809, 7.847, s * .505 * pi));
  }
  for (let j = -3; j <= 3; j++) {
    box(m.ivory, f, j * 2.316, 6.687, 8.376, 2.236, .191, 16.297);
    for (const z of [2.37, 7.748, 12.738]) {
      drum(m.bronze, f, j * 2.316, z, 6.536, 6.606, .149, .143, 10, true);
      drum(m.lamp, f, j * 2.316, z, 6.52, 6.552, .109, .109, 10, true);
    }
  }
  glazing(k);
  hallBack(k);
}
