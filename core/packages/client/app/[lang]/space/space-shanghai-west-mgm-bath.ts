import * as THREE from 'three';
import { both, oval, pi, type Studio } from './space-bund-regent-interiors-kit';
import { amenities } from './space-bund-regent-interiors-amenities';
import type { MgmFrame } from './space-shanghai-west-mgm-frame';
import { board, callas, cloth, socket, tau, wall } from './space-shanghai-west-mgm-detail';

function threeHole(k: Studio, x: number, y: number, z: number, reach: number) {
  const { m } = k;
  k.disc(m.silver, x, y + .012, z, .033, .027);
  k.tube(m.silver, [[x, y + .017, z], [x, y + .147, z], [x, y + .196, z + .052],
    [x, y + .194, z + reach - .026], [x, y + .169, z + reach]], .014, 13);
  for (const s of both) {
    const a = x + s * .121;
    k.disc(m.silver, a, y + .012, z, .032, .024);
    k.disc(m.silver, a, y + .052, z, .021, .073);
    board(k, m.silver, a, y + .09, z, .083, .017, .016);
    board(k, m.silver, a, y + .091, z, .017, .018, .079);
    k.disc(s < 0 ? m.ochre : m.aqua, a, y + .101, z, .008, .004, .008, 1, 8);
  }
}

// Double under-mounted porcelain basins and exposed three-hole mixers.
// Both halves of the reflecting surface lie on a single plane.
function basins(k: Studio) {
  const { m } = k;
  const { pump } = amenities(k);
  for (const s of both) {
    const x = .539 * s;
    board(k, m.walnut, s * 1.083, .437, .329, .051, .787, .619);
    // Leave the stone cut-outs open all the way down to the basin bowls.
    board(k, m.maple, x, .507, .305, 1.034, .229, .548);
    for (const q of both) board(k, m.maple, x + q * .438, .691, .299, .127, .143, .514);
    board(k, m.walnut, x, .579, .604, 1.021, .347, .028);
    board(k, m.gold, x, .689, .634, .195, .011, .031);
    board(k, m.bronze, x, .16, .305, 1.065, .038, .563);
    for (let j = 0; j < 3; j++) {
      k.box(m.duvet, x, .215 + .062 * j, .358, .499 - j * .016, .064, .348, .026);
      board(k, m.silk, x, .214 + .062 * j, .532, .434, .012, .003);
    }
  }
  const holes = both.map(s => oval(.279, .169, 28, s * .539, .389));
  k.slab(m.shell, [[-1.134, 0], [1.134, 0], [1.134, .682], [-1.134, .682]], .757, .091, holes);
  board(k, m.gold, 0, .776, .684, 2.263, .014, .009);
  board(k, m.bronze, 0, 1.696, .041, 2.198, 1.469, .083);
  k.add(m.vanity, new THREE.PlaneGeometry(2.134, 1.403), 0, 1.695, .085);
  for (let j = 0; j < 45; ++j) {
    const u = (j - 22) * .054;
    board(k, m.walnut, u, 1.735, .025, .036, 1.792, .046);
    board(k, m.maple, u + .005, 1.739, .051, .008, 1.793, .007);
  }
  for (const s of both) {
    const x = .539 * s;
    k.turn(m.satin, x, 0, .389, [[.282, .776], [.279, .764], [.267, .734], [.23, .687],
      [.133, .669], [.029, .667]], .606, 28);
    k.disc(m.silver, x, .671, .389, .032, .013);
    threeHole(k, x, .85, .155, .182);
    board(k, m.glow, s * 1.093, 1.688, .091, .021, 1.424, .014);
    const u = s * .958;
    k.rod(m.bronze, [u, 2.64, .411], [u, 2.083, .411], .009);
    k.disc(m.gold, u, 2.067, .411, .054, .063);
    k.disc(m.glow, u, 1.9, .411, .026, .283);
    k.turn(m.glass, u, 1.692, .411, [[.077, 0], [.082, .008], [.082, .359], [.073, .379], [.052, .381]], 1, 18);
    k.ring(m.gold, u, 1.693, .411, .079, .004, .079, false, 16);
  }
  board(k, m.ochre, .013, .858, .33, .332, .022, .213);
  for (const s of both) board(k, m.ochre, .013, .876, .33 + .102 * s, .334, .022, .015);
  pump(-.077, .869, .351, .179, m.walnut);
  pump(.016, .869, .351, .161, m.aqua);
  pump(.098, .869, .349, .131, m.bronze);
  callas(k, -.986, .849, .219, .483, 3);
  for (const i of [0, 1]) k.box(m.duvet, .959, .883 + i * .06, .45, .154, .071, .251, .029);
}

function tub(k: Studio) {
  const { m } = k;
  // The blue wave tile is relief and grout. No photograph or external map
  // is needed when the city is reloaded in the browser.
  board(k, m.aqua, 0, 1.536, .028, 2.229, 1.887, .051);
  for (let j = 0; j < 22; ++j) {
    k.strip([m.satin, m.grey, m.aqua, m.gold][j % 4], 28, (t, high) => {
      const wave = .065 * Math.sin(t * 8.99 + j * .147) + .042 * Math.cos(t * 14.419 - j * .11);
      return [2.206 * t - 1.103, .72 + j * .076 + wave + (high ? .016 + .021 * Math.sin(pi * t) : 0), .058 + j * .0003];
    });
  }
  for (let i = 0; i < 16; ++i) board(k, m.gold, .143 * (i - 7.5), 1.534, .066, .0031, 1.865, .005);
  for (const s of both) board(k, m.bronze, 1.124 * s, 1.531, .047, .024, 1.891, .084);
  board(k, m.glow, 0, 2.497, .074, 2.25, .026, .04);
  board(k, m.maple, 0, 2.523, .099, 2.303, .066, .162);
  board(k, m.walnut, 0, .064, .547, 1.936, .128, .961);
  board(k, m.shell, 0, .331, .081, 2.035, .47, .071);
  board(k, m.shell, 0, .321, 1.029, 2.048, .484, .058);
  board(k, m.glow, 0, .078, 1.016, 2.019, .022, .033);
  for (const s of both) board(k, m.shell, s * 1.001, .294, .518, .046, .535, 1.018);
  k.slab(m.shell, [[-1.041, .022], [1.041, .022], [1.041, 1.075], [-1.041, 1.075]],
    .535, .067, [oval(.828, .38, 40, 0, .572)]);
  k.turn(m.satin, 0, 0, .572, [[.833, .597], [.831, .614], [.79, .621], [.765, .604],
    [.751, .532], [.699, .329], [.621, .23], [.508, .17], [.039, .158]], .459, 40);
  k.disc(m.silver, 0, .16, .572, .046, .014);
  k.add(m.tea, new THREE.CircleGeometry(.745, 40).rotateX(-pi / 2).scale(1, 1, .458), 0, .509, .572);
  k.add(m.glass, new THREE.CircleGeometry(.744, 40).rotateX(-pi / 2).scale(1, 1, .458), 0, .514, .572);
  threeHole(k, .349, .604, .122, .303);
  const edge = [[.808, .518], [.852, .622], [.923, .629], [1.071, .624], [1.095, .593], [1.093, .292]];
  cloth(k, m.duvet, 16, 10, (u, v) => {
    const t = v * 5, i = Math.min(4, Math.floor(t)), s = t - i;
    const [z, y] = edge[i], [z1, y1] = edge[i + 1];
    const ripple = .007 * Math.sin(tau * 3 * u);
    return [-.655 + .392 * u, y + s * (y1 - y) + .36 * ripple, z + s * (z1 - z) + ripple];
  });
  k.box(m.satin, -.816, .631, .204, .224, .059, .137, .021);
  k.ball(m.gold, -.816, .676, .204, .062, .025, .035, 9);
}

function dryer(k: Studio) {
  const { m } = k;
  // Hanging dryer with an open barrel, two-tone rim and coiled cord.
  board(k, m.bronze, 0, 1.274, .018, .171, .181, .036);
  board(k, m.silver, 0, 1.277, .067, .106, .053, .116);
  k.rod(m.piano, [0, 1.173, .132], [.012, 1.424, .15], .046);
  k.rod(m.silver, [.001, 1.194, .133], [.012, 1.418, .149], .049);
  k.ring(m.bronze, .014, 1.47, .108, .058, .024, .058, true, 18);
  k.ring(m.silver, .014, 1.47, .145, .056, .029, .056, true, 18);
  k.ring(m.ochre, .014, 1.47, .173, .056, .014, .056, true, 18);
  for (const h of [1.329, 1.363]) k.ball(m.piano, .011, h, .168, .009, .009, .006, 8);
  socket(k, -.081, 1.037, .013, 1);
  k.tube(m.piano, [[0, 1.188, .132], [-.015, .851, .074], [-.067, .768, .069],
    [-.113, .909, .056], [-.081, 1.038, .025]], .006, 15);
}

function shower(k: Studio, end: number) {
  const { m } = k;
  const center = 4.906, start = 10.418;
  board(k, m.shell, center, .024, (start + end) / 2, 1.513, .048, end - start);
  board(k, m.piano, 5.479, .05, 11.233, .085, .004, 1.328);
  for (let i = -1; i <= 1; i++) board(k, m.silver, 5.479 + .025 * i, .053, 11.233, .013, .004, 1.295);
  k.pane(5.387, 1.275, start, .594, 2.457);
  for (const x of [5.091, 5.674]) board(k, m.silver, x, 1.262, start, .021, 2.481, .025);
  for (const y of [.056, 2.514]) board(k, m.bronze, 5.386, y, start, .602, .022, .028);
  k.rod(m.silver, [5.172, .922, start - .058], [5.172, 1.383, start - .058], .026);
  for (const y of [.949, 1.356]) k.rod(m.silver, [5.172, y, start], [5.172, y, start - .065], .018);
  k.disc(m.silver, center, 2.466, 11.094, .014, .363);
  k.disc(m.silver, center, 2.28, 11.094, .181, .033, .181, 1, 26);
  k.disc(m.bronze, center, 2.261, 11.094, .168, .01, .168, 1, 26);
  for (let j = 0; j < 28; ++j) {
    const r = .029 * Math.sqrt(j), a = j * 2.4;
    k.disc(m.silver, center + r * Math.sin(a), 2.253, 11.094 + r * Math.cos(a), .005, .007, .005, 1, 6);
  }
  k.rod(m.silver, [5.548, .768, 11.32], [5.548, 2.093, 11.32], .023);
  for (const h of [.816, 2.039]) k.rod(m.silver, [5.547, h, 11.32], [5.69, h, 11.32], .029);
  k.box(m.silver, 5.552, .903, 11.319, .151, .131, .238, .029);
  k.tube(m.silver, [[5.507, .873, 11.334], [5.4, .421, 11.158], [5.328, .327, 11.236],
    [5.39, .664, 11.526], [5.439, 1.446, 11.342]], .01, 18);
  k.rod(m.silver, [5.439, 1.439, 11.342], [5.399, 1.708, 11.342], .029);
  k.ball(m.silver, 5.391, 1.726, 11.342, .029, .083, .063, 9, 0, .173);
  k.rod(m.bronze, [5.541, 1.473, 11.32], [5.437, 1.473, 11.343], .043);
  board(k, m.shell, 4.894, .286, end - .18, 1.415, .471, .36);
  board(k, m.gold, 4.894, .521, end - .187, 1.427, .02, .381);
  board(k, m.walnut, 4.894, .553, end - .184, 1.446, .052, .389);
  const { pump } = amenities(k);
  for (const i of [0, 1, 2]) pump(5.129 + .125 * i, .579, end - .136, .182, i === 1 ? m.aqua : m.bronze);
}

function washlet(k: Studio, end: number) {
  const { m } = k;
  k.place(3.331, 0, end - .019, pi, () => {
    board(k, m.shell, 0, .603, .074, 1.383, 1.207, .149);
    board(k, m.maple, 0, 1.223, .101, 1.396, .049, .216);
    board(k, m.silver, 0, .969, .151, .233, .157, .018);
    for (const s of both) k.ball(m.bronze, .051 * s, .972, .164, s > 0 ? .038 : .026, .028, .009, 8);
    // Wall-hung bowl, cantilever bracket, soft-close seat and raised lid.
    k.box(m.satin, 0, .286, .253, .359, .297, .277, .066);
    k.turn(m.satin, 0, 0, .429, [[.122, .134], [.167, .204], [.196, .385],
      [.181, .425], [.147, .423], [.119, .376], [.058, .24], [.016, .226]], 1.331, 22);
    k.disc(m.satin, 0, .226, .429, .027, .008);
    k.ring(m.silk, 0, .435, .454, .169, .023, .235, false, 24);
    k.box(m.silk, 0, .458, .276, .376, .057, .154, .018);
    k.ball(m.satin, 0, .669, .259, .191, .243, .021, 14, -.173);
    k.rod(m.gold, [-.628, .715, .532], [-.525, .715, .532], .028);
    k.add(m.duvet, new THREE.CylinderGeometry(.062, .062, .124, 12).rotateZ(pi / 2), -.546, .714, .532);
  });
}

export function bathroom(k: Studio, f: MgmFrame) {
  const { m } = k;
  const end = f.depth - .073;
  const left = 2.663, right = f.width - .103;
  const middle = (left + right) / 2;
  // Sliding dry-area door has a 1.31 m open path from the luggage aisle.
  for (const [a, b] of [[6.34, 7.741], [9.052, end]]) {
    board(k, m.shell, left, 1.318, (a + b) / 2, .103, 2.636, b - a);
    board(k, m.gold, left, 1.317, a === 6.34 ? b : a, .129, 2.638, .023);
  }
  board(k, m.maple, left, 2.478, 8.397, .126, .328, 1.312);
  board(k, m.walnut, left - .085, 1.188, 7.062, .058, 2.377, 1.303);
  board(k, m.gold, left - .119, 1.111, 7.632, .013, .277, .046);
  board(k, m.gold, left, .008, 8.396, .125, .016, 1.319);
  board(k, m.walnut, middle, 1.325, 6.354, right - left + .105, 2.65, .133);
  wall(k, m.shell, middle, 1.324, 6.425, right - left + .093, 2.643);
  wall(k, m.shell, right, 1.321, (end + 6.409) / 2, end - 6.409, 2.642, pi / 2);
  wall(k, m.shell, middle, 1.321, end, right - left, 2.642, pi);
  board(k, m.shell, 4.078, 1.293, (end + 10.394) / 2, .123, 2.587, end - 10.394);
  board(k, m.maple, 3.854, 1.228, 10.405, .373, 2.451, .062);
  for (let i = 0; i < 8; ++i) board(k, m.gold, 3.689 + .047 * i, 1.214, 10.368, .013, 2.427, .018);
  socket(k, 3.848, 1.202, 10.446, 2);
  board(k, m.grey, 3.793, .007, 8.983, 1.059, .014, 1.413);
  board(k, m.duvet, 3.793, .016, 8.983, 1.042, .006, 1.39);
  k.place(4.489, 0, 6.416, 0, () => tub(k));
  k.place(right - .008, 0, 9.061, pi / 2, () => basins(k));
  k.place(right - .008, 0, 7.691, pi / 2, () => dryer(k));
  shower(k, end);
  washlet(k, end);
  // Twin towels hang opposite the washstand, on the pocket-door return.
  for (const z of [9.221, 10.207]) k.rod(m.silver, [2.695, 1.53, z], [2.841, 1.53, z], .023);
  k.rod(m.silver, [2.832, 1.53, 9.184], [2.832, 1.53, 10.247], .024);
  for (const z of [9.481, 9.915]) {
    k.place(2.836, 0, z, -pi / 2, () => {
      cloth(k, m.duvet, 14, 9, (u, v) => [.373 * (u - .5),
        1.551 - .671 * v - .009 * v * Math.sin(26 * u), .021 * Math.sin(Math.min(1, v * 9) * pi / 2) + .009 * Math.cos(19 * u)]);
      board(k, m.silk, 0, .924, .032, .373, .011, .003);
    });
  }
}
