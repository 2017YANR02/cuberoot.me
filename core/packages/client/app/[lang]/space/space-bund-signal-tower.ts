import * as THREE from 'three';
import { localFace, type Plan } from './space-shanghai-block';
import { deckY, drum, drumZ, pair, range, tau, type Kit, type Mat } from './space-bund-signal-kit';

// Use the widely published 36.8 m gallery plus 12 m mast. The parapet,
// three porthole rings and two yards are fitted to the current photographs.
// Older sources also describe the original base and pole separately.
const crownY = 36.8;
const radius = (y: number) => 1.311 - (y - deckY) * .0063;

function lathe(k: Kit, profile: Plan, mat: Mat, n = 52) {
  const points = profile.map(([r, y]) => new THREE.Vector2(r, y));
  k.g.add(new THREE.LatheGeometry(points, n), mat, [0, 0, drumZ]);
}

function hoop(k: Kit, y: number, r: number, gauge: number, mat: Mat, n = 56) {
  k.g.add(new THREE.TorusGeometry(r, gauge, 5, n).rotateX(Math.PI / 2), mat, [0, y, drumZ]);
}

function railings(k: Kit) {
  const { m, g, box, bead } = k;
  // Break the lower handrail at the landing of the spiral staircase.
  const start = Math.PI + .324, arc = tau - .309, r = 3.233;
  const p = (t: number, y: number) => drum(start + t * arc, r)(0, y);
  for (const h of [.053, .831, 1.249])
    k.tube(range(73).map(i => p(i / 72, deckY + h)), h > 1 ? .032 : .019, m.iron, 84, 5);
  for (let i = 0; i <= 54; i++) {
    const a = start + arc * i / 54, f = drum(a, r);
    box(f, 0, deckY + .628, .002, .025, 1.257, .03, m.iron);
    if (i < 54) {
      // Woven metal panels below the taller, open part of the balustrade.
      for (let j = 0; j < 3; j++) for (const s of pair)
        g.beam(p(i / 54, deckY + .074 + .247 * j + (s < 0 ? .239 : 0)),
          p((i + 1) / 54, deckY + .074 + .247 * j + (s > 0 ? .239 : 0)), .011, m.iron);
    }
    if (i % 9 === 3) {
      box(f, 0, deckY + .967, .068, .061, .122, .239, m.zinc);
      bead(f(0, deckY + .974, .152), .088, .105, m.white);
      const light = drum(a, 2.739);
      box(light, 0, deckY + .134, 0, .546, .251, .342, m.iron);
      box(light, 0, deckY + .268, -.041, .493, .021, .248, m.white);
    }
  }
  for (const h of [.052, .938]) hoop(k, crownY + h, 1.469, .028, m.iron, 44);
  for (const i of range(32)) {
    const f = drum(tau * i / 32, 1.468);
    box(f, 0, crownY + .463, 0, .033, .968, .037, m.iron);
    if (i % 4 === 0) {
      box(f, 0, crownY + .194, -.094, .229, .31, .189, m.zinc);
      box(f, 0, crownY + .334, -.103, .171, .041, .124, m.white);
    }
    if (i % 8 === 0) {
      const bracket = drum(tau * (i + 1) / 32, 1.482);
      box(bracket, 0, crownY + .517, .167, .069, .075, .453, m.zinc);
      g.beam(bracket(0, crownY + .413, .293), bracket(0, crownY + .659, .502), .183, m.pale, .183, true);
      bead(bracket(0, crownY + .674, .51), .079, .063, m.glass);
    }
  }
}

function lowerGallery(k: Kit) {
  const { m, g, box } = k;
  // Stepped neck and flared corbels under the observation platform.
  lathe(k, [[2.799, 10.752], [2.884, 10.774], [2.947, 10.815], [2.952, 10.941],
    [3.027, 10.982], [3.048, 11.071], [3.005, 11.142], [2.866, 11.164],
    [2.811, 11.289], [2.737, 11.416]], m.trim, 64);
  lathe(k, [[2.734, 11.397], [2.571, 11.885], [2.546, 11.95], [2.61, 11.994],
    [2.599, 12.041], [2.505, 12.081], [2.493, 12.307], [2.567, 12.575], [2.729, 12.855],
    [3.403, 12.891]], m.glow, 64);
  for (let i = 0; i < 12; i++) {
    const f = drum((i + .5) * tau / 12, 2.427);
    const profile: Plan = [[-.059, 12.166], [.167, 12.177], [.207, 12.325], [.31, 12.493],
      [.522, 12.703], [.959, 12.842], [.961, 12.928], [-.034, 12.931]];
    const vertices = new THREE.Shape(profile.map(([d, y]) => new THREE.Vector2(d, y)));
    const strut = new THREE.ExtrudeGeometry(vertices, { depth: .195, bevelEnabled: false });
    const p = strut.getAttribute('position');
    for (let j = 0; j < p.count; j++) p.setXYZ(j, ...f(.098 - p.getZ(j), p.getY(j), p.getX(j)));
    strut.computeVertexNormals();
    g.add(strut, m.trim);
    box(f, 0, 12.017, .149, .326, .052, .093, m.lamp);
  }
  lathe(k, [[3.374, 12.886], [3.401, 12.932], [3.389, 13.055],
    [3.326, deckY], [1.261, deckY]], m.edge, 64);
  hoop(k, 12.94, 3.396, .017, m.shade);
  for (let i = 0; i < 3; i++) {
    const f = drum(tau * i / 3, 1.308);
    box(f, 0, deckY + .627, -.021, .473, 1.285, .09, m.walnut);
    box(f, 0, deckY + .823, .036, .319, .686, .056, m.glass);
    for (const h of [.56, .824, 1.08]) box(f, 0, deckY + h, .07, .351, .031, .031, m.iron);
  }
}

function shaft(k: Kit) {
  const { m, box, g } = k;
  lathe(k, [[radius(deckY), deckY - .057], [radius(35.103), 35.103]], m.shaft, 56);
  for (const y of [20.916, 27.762, 33.569]) {
    const r = radius(y);
    lathe(k, [[r - .026, y - .273], [r + .049, y - .272], [r + .063, y - .238],
      [r + .062, y + .209], [r + .045, y + .242], [r - .021, y + .245]], m.clay, 56);
    for (const s of pair) {
      const f = drum(s * Math.PI / 2, r);
      box(f, 0, y, -.04, .947, 1.238, .324, m.red);
      box(f, 0, y, .143, .464, .51, .047, m.dark);
      for (const u of pair) {
        box(f, .311 * u, y, .151, .172, .697, .118, m.red);
        box(f, 0, y + .329 * u, .157, .89, .157, .131, m.red);
      }
      box(f, 0, y, .174, .323, .386, .028, m.dusk);
      for (const u of [-.103, 0, .103]) box(f, u, y, .185, .033, .464, .041, m.iron);
    }
  }
  for (const i of range(18)) {
    const f = drum(tau * i / 18, 1.193);
    const pendant = new THREE.LatheGeometry([
      new THREE.Vector2(.027, 34.462), new THREE.Vector2(.101, 34.499),
      new THREE.Vector2(.131, 34.568), new THREE.Vector2(.106, 34.902),
      new THREE.Vector2(.077, 35.024),
    ], 8);
    g.add(pendant, m.red, f(0, 0));
  }
  lathe(k, [[1.124, 34.96], [1.222, 34.99], [1.239, 35.099], [1.302, 35.139],
    [1.3, 35.281], [1.346, 35.289], [1.39, 35.353], [1.386, 35.486],
    [1.361, 35.573], [1.425, 35.64], [1.476, 35.818], [1.49, 35.92],
    [1.482, 36.079], [1.538, 36.151], [1.535, 36.38], [1.454, 36.462],
    [1.449, 36.657], [1.547, 36.705], [1.549, crownY], [.104, crownY]], m.red);
  for (const [y, r] of [[35.122, 1.275], [35.566, 1.385], [36.156, 1.53], [36.671, 1.524]]) {
    hoop(k, y - .041, r, .029, m.clay);
    hoop(k, y, r, .017, m.amber);
  }
  hoop(k, 36.729, 1.549, .025, m.white);
}

function rigging(k: Kit) {
  const { m, box, rod, pole, g, print } = k;
  const level = 44.489;
  pole(0, drumZ, crownY - .011, level + .203, .182, m.iron, .125, 16);
  pole(0, drumZ, level + .178, 48.775, .077, m.iron, .033, 12);
  for (const y of [36.925, 37.317, 41.077, level - .114, level + .156, 47.195, 47.836]) {
    const r = y < 37.5 ? .249 : y < 45 ? .178 : .094;
    pole(0, drumZ, y - .06, y + .048, r, m.zinc);
  }
  const pegs = drum(Math.PI / 2, 0);
  for (let i = 0; i < 19; i++) {
    const y = 37.155 + i * .382;
    rod(pegs, [-.266, y, 0], [.266, y, 0], .03, m.zinc);
  }
  for (const i of [0, 1]) {
    const f = localFace(0, drumZ, (1 - i) * Math.PI / 2);
    const span = i ? 1.749 : 3.761, h = level + i * .137;
    box(f, 0, h, 0, span * 2, .161, .134, m.iron);
    box(f, 0, h + .103, 0, span * 2 + .103, .055, .172, m.zinc);
    for (const sign of pair) {
      const out = sign * span;
      rod(f, [sign * .068, 47.269, 0], [.897 * out, h + .116, 0], .026, m.iron);
      rod(f, [0, h - .617, 0], [sign * .713, h, 0], .063, m.iron);
      box(f, out * .91, h, 0, .091, .287, .214, m.zinc);
      rod(f, [.21 * out, h - .056, 0], [.244 * out, crownY + .176, sign * .077], .018, m.iron);
    }
  }
  // The hanging ladder is offset from the central shaft. One shorter,
  // braced boom sits below the pair of crossed yards.
  const face = localFace(0, drumZ, Math.PI / 2);
  for (const x of [-1.516, -1.119]) rod(face, [x, 37.063, 0], [x, level - .064, 0], .027, m.iron);
  for (let i = 0; i < 24; i++) {
    const y = 37.215 + i * .299;
    box(face, -1.317, y, 0, .418, .024, .025, m.zinc);
  }
  const boom = localFace(0, drumZ, .849);
  for (const y of [40.922, 41.251]) box(boom, .982, y, 0, 2.876, .058, .06, m.iron);
  for (const x of [-.456, .973, 2.412]) box(boom, x, 41.08, 0, .046, .447, .048, m.zinc);
  rod(boom, [0, 39.966, 0], [2.091, 40.922, 0], .037, m.iron);
  rod(boom, [1.24, 40.921, 0], [.518, 37.127, 0], .019, m.iron);

  // Compass remains cardinal when the shell is rotated to the OSM bearing.
  const headings = ['东', '南', '西', '北'];
  for (let i = 0; i < 4; i++) {
    const a = k.bearing + i * Math.PI / 2;
    const f = localFace(0, drumZ, a);
    box(f, .362, 48.11, 0, .849, .045, .039, m.iron);
    box(f, .632, 48.058, 0, .039, .159, .037, m.iron);
    for (const s of pair) {
      const sign = localFace(0, drumZ, a + (s < 0 ? Math.PI : 0));
      print(sign, headings[i], .633 * s, 47.833, .023, .373, .354, m.iron);
    }
  }
  g.beam([-.236, 48.439, drumZ - .125], [.268, 48.441, drumZ + .146], .044, m.zinc);
  k.bead([0, 48.771, drumZ], .043, .046, m.zinc);
}

export function meteorologicalTower(k: Kit) {
  lowerGallery(k);
  shaft(k);
  railings(k);
  rigging(k);
}
