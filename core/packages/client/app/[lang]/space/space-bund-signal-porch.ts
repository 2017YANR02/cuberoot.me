import * as THREE from 'three';
import { onFace, type Face, type Plan } from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import { arch, balconyY, floor, landingY, neckZ, pair, porchR, porchZ, range, rearZ, side, south, upper,
  wallX, type Kit } from './space-bund-signal-kit';
import { archivolt, cornices, mould, plinth, sash, sconce, stringCourse, stripedWall } from './space-bund-signal-masonry';

// The sign belongs to the small visitor counter inside the open door. The
// only inscriptions outside are the two heritage plates and the history panel.
function plaques(k: Kit) {
  const { m, box, print } = k;
  const f = south;
  for (const s of pair) {
    const x = 1.533 * s;
    box(f, x, 2.531, .047, .742, .528, .067, m.shade);
    box(f, x, 2.531, .084, .726, .512, .024, m.pale);
    for (const a of pair) for (const b of pair) k.bead(f(x + a * .33, 2.531 + b * .207, .099), .011, .011, m.zinc, 6);
    if (s < 0) {
      print(f, labels.bundHistoricBuilding.slice(3), x, 2.693, .101, .442, .044, m.zinc);
      print(f, 'HERITAGE ARCHITECTURE', x, 2.641, .102, .44, .021, m.zinc);
      print(f, labels.bundSignalAddress, x, 2.563, .103, .323, .031, m.iron);
      print(f, labels.bundSignalTower, x, 2.442, .103, .229, .029, m.zinc);
      print(f, 'The Gutzlaff Signal Tower', x, 2.394, .103, .415, .023, m.zinc);
    } else {
      print(f, labels.bundCityHeritage, x, 2.657, .101, .532, .041, m.zinc);
      print(f, labels.bundSignalTower, x, 2.564, .102, .326, .053, m.dark);
      print(f, 'The Gutzlaff Signal Tower', x, 2.492, .103, .483, .033, m.zinc);
      print(f, '2014', x, 2.37, .103, .116, .024, m.zinc);
    }
    box(f, x + .286, 2.341, .1, .052, .052, .007, m.zinc);
  }
  box(f, -1.561, 1.919, .054, .965, .637, .068, m.dark);
  print(f, labels.bundSignalTower, -1.561, 2.137, .092, .274, .042, m.edge);
  print(f, 'The Gutzlaff Signal Tower', -1.561, 2.072, .093, .483, .033, m.pale);
  const dates = [['1884', '建台', 'First station'], ['1907', '重建', 'Tower rebuilt'],
    ['1993', '新址', 'Relocated'], ['2014', labels.bundCityHeritage, 'Protected landmark']];
  for (const [i, [year, caption, en]] of dates.entries()) {
    const y = 2.007 - i * .095;
    print(f, year, -1.918, y, .091, .117, .034, m.pale);
    print(f, caption, -1.813 + caption.length * .025, y, .092, caption.length * .05, .037, m.pale);
    print(f, en, -1.813 + en.length * .009, y - .038, .092, en.length * .018, .026, m.pale);
  }
  const street = side(-1, (rearZ - .305 + neckZ) / 2);
  for (const s of pair) box(street, s * .222, 3.935, .26, .071, .138, .26, m.zinc);
  box(street, 0, 3.935, .376, 1.596, .353, .046, m.edge);
  box(street, 0, 3.935, .401, 1.568, .328, .024, m.sign);
  print(street, labels.bundSignalAddress, 0, 3.936, .417, 1.365, .166, m.edge);
}

function risers(k: Kit) {
  for (let i = 0; i < 3; i++) {
    const w = 2.506 - i * .287, z = .964 - i * .306;
    const bevel = Math.min(.482, z * .611);
    const pts = (edge: number): Plan => [
      [-w + edge, porchZ - .109], [w - edge, porchZ - .109], [w - edge, porchZ + z - bevel - .474 * edge],
      [w - bevel * 1.19 - .476 * edge, porchZ + z - edge], [-w + bevel * 1.19 + .476 * edge, porchZ + z - edge],
      [-w + edge, porchZ + z - bevel - .474 * edge],
    ];
    const y = (i + 1) * landingY / 3;
    k.g.extrude({ points: pts(0) }, y - .197, .197, k.m.base);
    const band = (d: number) => [...pts(d).slice(1), pts(d)[0]] as Plan;
    k.g.extrude({ points: band(.069).concat(band(.12).reverse()) }, y - .012, .016, k.m.pale);
  }
}

// Scalloped cast-iron fan supported by two tie rods. Each sector has a
// shallow fall to its own outer drip edge and a recessed coloured pane.
function fanCanopy(k: Kit) {
  const { m, tube, rod, box, g } = k;
  const n = 13;
  const spot = (a: number, r: number, lift = 0) =>
    south(-2.243 * r * Math.cos(a), 4.258 - .21 * r * Math.sin(a) + lift, .112 + .829 * r * Math.sin(a));
  for (let i = 0; i < n; i++) {
    const a = Math.PI * i / n, b = Math.PI * (i + 1) / n;
    const pts = [spot(a, .109), spot(a, 1), spot(.674 * a + .326 * b, 1.04),
      spot(.326 * a + .674 * b, 1.04), spot(b, 1), spot(b, .109)];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 1, .33, 1, .67, 1, 1, 1, 1, 0], 2));
    geo.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]);
    geo.computeVertexNormals();
    const mat = i % 3 === 1 ? m.ruby : i % 3 === 0 ? m.walnut : m.amber;
    // The panes are viewed from both the street and the balcony.
    const reverse = geo.clone();
    reverse.setIndex([0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 5, 4]);
    reverse.computeVertexNormals();
    reverse.translate(0, -.016, 0);
    g.add(geo, mat);
    g.add(reverse, mat);
    g.beam(spot(a, .056), spot(a, 1.014), .044, m.iron);
    tube(pts.slice(1, -1), .028, m.iron, 5);
  }
  g.beam(spot(Math.PI, .056), spot(Math.PI, 1.014), .047, m.iron);
  box(south, 0, 4.278, .097, 4.564, .071, .149, m.iron);
  k.bead(south(0, 4.204, .174), .219, .104, m.zinc);
  k.bead(south(0, 4.097, .174), .056, .029, m.lamp, 6);
  for (const s of pair) {
    const x = 1.623 * s;
    box(south, x, 3.883, .096, .067, .815, .108, m.iron);
    rod(south, [x, 4.166, .127], [x, 4.063, .703], .053, m.iron);
    tube([[.121, 3.58], [.189, 3.799], [.374, 4.005], [.582, 4.043], [.665, 3.952],
      [.604, 3.884], [.501, 3.93]].map(([d, y]) => south(x, y, d)), .018, m.iron, 14);
    rod(south, [s * .716, 4.672, .156], [s * .866, 4.072, .892], .024, m.zinc);
  }
}

function vestibule(k: Kit) {
  const { box, m, rod, print, bead } = k;
  const f = south, top = 3.046, r = 1.086;
  // Retain a full depth entrance, without adding a fictitious accessible
  // ground floor behind it. The 2026 counter sits beyond the pair of doors.
  box(f, 0, 1.94, -3.133, 4.8, 3.37, .141, m.walnut);
  box(f, 0, landingY - .099, -1.731, 4.353, .198, 3.236, m.oak);
  box(f, 0, landingY + .003, -.113, 2.094, .023, .094, m.gold);
  box(f, 0, 3.767, -1.672, 4.871, .316, 3.147, m.oak);
  box(f, 0, 3.544, -1.739, 4.294, .174, 2.871, m.walnut);
  box(f, 0, 3.442, -1.953, 3.772, .047, 1.862, m.amber);
  for (const s of pair) {
    box(f, s * 2.13, 2.07, -1.67, .291, 3.858, 3.207, m.walnut);
    box(f, s * 1.084, 1.732, -.134, .113, 2.743, .431, m.iron);
    box(f, s * 1.066, 1.779, -.742, .074, 2.628, 1.013, m.walnut);
    for (const z of [-.255, -1.234]) {
      box(f, s * 1.017, 1.77, z, .054, 2.553, .074, m.gold);
      rod(f, [s * .96, 1.277, z + .029], [s * .96, 1.918, z + .029], .032, m.gold, true);
    }
    for (const y of [.65, 2.84]) box(f, s * 1.011, y, -.734, .081, .132, 1.092, m.oak);
    box(f, s * .917, 2.135, -3.031, .111, 2.865, .164, m.oak);
  }
  const head = arch(r, top);
  k.cast(f, head, .022, .069, m.glass);
  k.cast(f, arch(r + .025, top).concat(arch(r - .073, top - .01).reverse()), .007, .15, m.iron);
  k.cast(f, arch(.663, top).concat(arch(.618, top - .011).reverse()), .039, .096, m.zinc);
  box(f, 0, top, .049, 2.254, .118, .22, m.iron);
  for (let i = 1; i < 14; i++) {
    const a = Math.PI * i / 14, c = Math.cos(a), s = Math.sin(a);
    rod(f, [.64 * c, top + .64 * s, .123], [1.044 * c, top + 1.044 * s, .123], .023, m.iron);
  }
  box(f, .119, .979, -2.022, 1.587, .993, .548, m.walnut);
  box(f, .091, 1.479, -1.992, 1.732, .066, .696, m.oak);
  box(f, .141, 1.165, -1.739, 1.304, .352, .045, m.gold);
  box(f, .141, 1.165, -1.704, 1.243, .318, .047, m.walnut);
  print(f, labels.bundTouristInformation, .141, 1.195, -1.675, 1.137, .118, m.lamp);
  print(f, 'Shanghai Tourist Information', .141, 1.087, -1.676, 1.072, .052, m.amber);
  box(f, -.524, 2.057, -3.009, .593, 1.594, .112, m.amber);
  box(f, .344, 2.021, -3.006, .901, 1.543, .122, m.dark);
  box(f, .344, 2.765, -2.89, .948, .064, .199, m.gold);
  box(f, .344, 2.979, -2.913, 1.094, .34, .133, m.oak);
  box(f, .344, 2.978, -2.835, .932, .167, .071, m.walnut);
  print(f, '安全出口', .344, 3.008, -2.797, .228, .05, m.lamp);
  print(f, 'EXIT', .344, 2.951, -2.797, .149, .043, m.lamp);
  for (const s of pair) {
    box(f, .344 + s * .473, 1.848, -2.877, .086, 1.857, .139, m.oak);
    box(f, .344 + s * .392, 2.113, -2.802, .052, 1.223, .093, m.walnut);
    box(f, .344 + s * .367, 2.114, -2.782, .014, 1.138, .085, m.gold);
    box(f, .344 + s * .346, 2.366, -2.769, .008, .61, .042, m.amber);
    box(f, .344 + s * .183, 2.12, -2.915, .348, 1.157, .014, m.walnut);
    box(f, .344 + s * .174, 2.163, -2.892, .284, .953, .043, m.dark);
    // Panel moulding on the front of the information desk.
    box(f, .119 + s * .735, .981, -1.727, .064, .971, .058, m.oak);
    box(f, .119 + s * .699, .982, -1.714, .013, .897, .062, m.gold);
    box(f, s * 1.014, 1.612, -.691, .036, 1.558, .671, m.oak);
    box(f, s * .991, 1.607, -.678, .028, 1.397, .531, m.walnut);
  }
  for (const h of [.609, .872, 1.407]) box(f, .119, h, -1.727, 1.373, .046, .064, m.oak);
  box(f, .119, 1.421, -1.686, 1.483, .015, .088, m.amber);
  box(f, .119, 1.474, -1.644, 1.729, .026, .031, m.gold);
  for (const [i, x] of [-.218, .01, .544, .744].entries()) {
    const h = [.371, .184, .222, .29][i];
    box(f, x, 1.516 + h * .5, -1.878, .16, h, .117, i === 3 ? m.jade : m.ruby);
    box(f, x, 1.516 + h * .574, -1.816, .143, .026, .013, m.gold);
    box(f, x, 1.516 + h, -1.878, .139, .012, .106, m.pale);
    box(f, x - .052, 1.514 + h * .5, -1.811, .009, h - .025, .015, m.zinc);
  }
  const [vx, , vz] = f(-.57, 0, -2.127);
  k.pole(vx, vz, 1.51, 1.722, .076, m.gold, .123, 8);
  k.pole(vx, vz, 1.709, 1.849, .127, m.walnut, .064, 8);
  for (let i = 0; i < 7; i++) {
    const x = -.569 + .147 * Math.sin(i * 2.4), y = 2.209 + .109 * Math.cos(i * 2.39), z = -2.22 + .036 * i;
    k.g.beam(f(-.57, 1.793, -2.127), f(x, y, z), .012, m.jade);
    for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * .4 + .44 * i;
      const petal = new THREE.IcosahedronGeometry(.036).scale(1.354, .842, .499).rotateZ(a);
      k.g.add(petal, i % 3 ? m.amber : m.ruby, f(x + .037 * Math.cos(a), y + .04 * Math.sin(a), z));
    }
    bead(f(x, y, z + .022), .021, .021, m.lamp, 5);
  }
}

function cafeWindow(k: Kit) {
  const { m, g, box, rod, cast, print } = k;
  const f = upper;
  // South two-leaf window with the reverse of the gold/red leaded glass
  // screen visible through it. The upper lunette is open to the sky.
  stripedWall(k, f, -wallX + .314, wallX - .314, 4.529, 8.694, [[-.797, .797, 4.69, 7.133]]);
  for (const s of pair) {
    const l = s < 0 ? -wallX + .305 : .873, r = s < 0 ? -.873 : wallX - .305;
    mould(k, f, l, r, [[-.038, 8.516], [.077, 8.562], [.14, 8.685],
      [.15, 8.8], [.228, 8.853], [.232, 8.983], [-.17, 9.024]], m.trim);
    sconce(k, f, s * 1.084, 7.013, .047);
  }
  box(f, 0, 7.804, .077, 1.743, 1.354, .192, m.trim);
  box(f, 0, 8.286, .144, 1.811, .117, .147, m.edge);
  box(f, 0, 8.565, .133, 1.95, .141, .134, m.edge);
  archivolt(k, f, .784, 8.591, .694, .04);
  sash(k, f, .819, 4.757, 7.127, m.clear);
  box(f, 0, 5.919, -1.356, 2.269, 2.659, .138, m.walnut);
  box(f, 0, 5.973, -1.223, 1.623, 2.458, .112, m.amber);
  for (const s of pair) {
    box(f, .817 * s, 5.911, -.742, .109, 2.459, 1.042, m.walnut);
    box(f, .668 * s, 5.907, -1.125, .044, 2.461, .088, m.ruby);
    rod(f, [.621 * s, 4.83, -1.121], [.621 * s, 6.998, -1.121], .029, m.zinc);
  }
  for (const [y, r, t] of [[5.004, .541, .034], [5.064, .383, .016], [6.384, .556, .019],
    [6.449, .447, .027], [6.452, .317, .016], [6.456, .231, .021]]) {
    cast(f, arch(r, y).concat(arch(r - t, y - .018).reverse()), -1.177, .068, m.ruby);
  }
  for (const s of pair) {
    const u = .633 * s;
    rod(f, [u, 5.11, -1.086], [u, 6.114, -1.086], .018, m.ruby);
    rod(f, [u, 6.102, -1.086], [.415 * s, 6.242, -1.086], .02, m.ruby);
    for (let i = 0; i < 4; i++) {
      const a = i * .387 + .147;
      rod(f, [.371 * s * Math.sin(a), 6.438 + .371 * Math.cos(a), -1.092],
        [.686 * s * Math.sin(a), 6.438 + .583 * Math.cos(a), -1.092], .013, m.zinc);
    }
  }
  box(f, 0, 6.33, -1.068, 1.372, .325, .029, m.zinc);
  box(f, 0, 6.329, -1.038, 1.326, .286, .04, m.lamp);
  const back: Face = (u, y, d = 0) => f(-u, y, d);
  print(back, 'SHANGHAI', 0, 6.327, -1.009, 1.158, .169, m.ruby, true);
  const lip: Plan = [[-wallX, rearZ - .32], [wallX, rearZ - .32]];
  for (const s of [1, -1]) for (const i of range(9)) {
    const a = (s === 1 ? i : 8 - i) * Math.PI / 16;
    lip.push([s * (wallX - porchR + porchR * Math.cos(a)), porchZ - porchR + porchR * Math.sin(a)]);
  }
  g.extrude({ points: lip }, balconyY - .282, .282, m.trim);
  box(south, 0, balconyY + .089, -.034, wallX * 2 - .26, .184, .181, m.walnut);
  for (let i = -3; i <= 3; i++) {
    const u = i * .979;
    box(south, u, balconyY + .146, -.049, .258, .288, .251, m.red);
    onFace(g, south, new THREE.CylinderGeometry(.089, .109, .041, 12)
      .rotateX(Math.PI / 2).translate(u, balconyY + .137, .081), m.clay);
    box(south, u, balconyY + .409, -.029, .041, .344, .057, m.iron);
  }
  for (const y of [balconyY + .346, balconyY + .57]) {
    box(south, 0, y, -.027, 5.917, .031, .036, m.iron);
    for (const s of pair) box(floor, 2.943 * s, y, (porchZ + rearZ) * .5, .032, .031, porchZ - rearZ, m.iron);
  }
}

export function signalEntrance(k: Kit) {
  const w = wallX - porchR;
  stripedWall(k, south, -w, w, -.101, 4.697, [[-1.089, 1.089, landingY, 3.096]]);
  plinth(k, south, -w, -1.091);
  plinth(k, south, 1.091, w);
  stringCourse(k, south, -w, w);
  for (const s of pair) {
    const curved: Face = (u, y, d = 0) =>
      [s * w + (porchR + d) * Math.sin(u / porchR), y, porchZ - porchR + (porchR + d) * Math.cos(u / porchR)];
    const run = porchR * Math.PI / 2, l = s < 0 ? -run : 0, r = l + run;
    stripedWall(k, curved, l, r, -.088, 4.687, [], true);
    cornices(k, curved, l, r, true);
  }
  risers(k);
  vestibule(k);
  fanCanopy(k);
  cafeWindow(k);
  plaques(k);
}
