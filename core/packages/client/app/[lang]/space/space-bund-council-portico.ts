import * as THREE from 'three';
import { onFace, ribbon, wordmark, type Point } from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import type { Vec3 } from './space-state';
import { range, sides, type Council } from './space-bund-council-kit';

export function portico(k: Council) {
  const {
    g, font, east, apron,
    slab, plane, rod, turned, section, print, planting,
    stone, lintel, reveals, shaft, plinth, ink, pewter, bronze, brass, clear,
    opal, joinery, light,
  } = k;

  // The English text crosses the central three brick piers. The entrance
  // plaque itself reads from right to left, as in the 2025 entrance view.
  wordmark(g, east, font, labels.bundUnionBuildingEn, [0, 9.822, apron - .008],
    7.76, .304, pewter, { weight: 0, depth: .048, spacing: .29 });
  const rise = .166;
  for (const j of range(4)) {
    const y = (j + .5) * rise;
    const front = .828 - .285 * j;
    slab(0, y - .011, (front - .881) / 2, 3.298, rise + .027, front + .881, plinth);
    slab(0, (j + 1) * rise - .019, front, 3.303, .045, .076, stone);
    slab(0, j * rise + .093, front - .005, 3.263, .021, .039, reveals);
  }
  for (const s of sides) {
    slab(s * 2.379, .328, .161, 1.486, .754, 1.341, plinth);
    slab(s * 2.375, .73, .158, 1.445, .131, 1.283, stone);
    slab(s * 2.293, 2.694, -.302, 1.675, 3.852, .457, stone);
    slab(s * 1.581, .612, -.861, .205, .114, .983, stone);
    slab(s * 1.459, 4.167, -.463, .115, 1.349, .189, stone);
    for (const u of [1.998, 2.746]) {
      const x = u * s;
      slab(x, .843, .384, .704, .139, .789, stone);
      turned(x, .897, .417, [
        [.349, 0], [.35, .047], [.307, .073], [.329, .089], [.348, .127], [.334, .174],
        [.287, .211], [.274, .269], [.251, 3.422], [.277, 3.462], [.281, 3.502],
        [.266, 3.531], [.265, 3.613], [.293, 3.632], [.314, 3.674], [.344, 3.721],
        [.373, 3.755], [.376, 3.788],
      ], shaft, 24);
      slab(x, 4.728, .412, .736, .118, .761, lintel);
      slab(x, 4.811, .4, .712, .078, .754, stone);
    }
  }
  slab(0, 4.864, .12, 6.112, .094, 1.391, lintel);
  slab(0, 5.114, .129, 5.961, .444, 1.326, stone);
  slab(0, 5.36, .113, 6.095, .076, 1.401, lintel);
  slab(0, 5.442, .097, 6.207, .1, 1.435, reveals);
  slab(0, 5.573, .118, 6.341, .173, 1.521, stone);
  slab(0, 5.688, .11, 6.461, .071, 1.563, lintel);
  wordmark(g, east, font, labels.bundUnionBuildingCarving, [0, 5.113, .784],
    2.779, .314, bronze, { depth: .062, weight: 0, spacing: .965 });
  for (const s of sides) {
    for (const x of [1.977, 2.654]) {
      const disc = new THREE.CylinderGeometry(.136, .14, .042, 24).rotateX(Math.PI / 2)
        .translate(s * x, 5.128, .798);
      onFace(g, east, disc, stone);
    }
    slab(s * 2.459, 6.112, .545, .847, .805, .446, stone);
    slab(s * 2.452, 6.527, .552, .959, .117, .567, lintel);
    slab(s * 2.442, 6.111, .772, .646, .443, .048, plinth);
    slab(s * 2.442, 6.115, .799, .589, .379, .032, stone);
    for (const i of range(5)) {
      turned(s * (.397 + .363 * i), 5.792, .56, [[.124, 0], [.118, .05], [.097, .086],
        [.071, .142], [.068, .226], [.107, .34], [.113, .381], [.106, .426],
        [.067, .478], [.072, .515], [.131, .545], [.131, .597]], stone, 10);
    }
  }
  slab(0, 6.096, .539, .42, .759, .396, stone);
  slab(0, 6.11, .756, .252, .467, .072, plinth);
  slab(0, 5.776, .565, 4.192, .127, .367, stone);
  slab(0, 6.399, .559, 4.188, .126, .386, lintel);
  planting(0, 6.457, .372, 4.01, 169);

  // Elliptical fanlight. Each concentric band also has a separate
  // intrados, with no wall behind the rectangular opening below it.
  const radius = 1.418, crown = .898, spring = 3.293;
  const trace = (r: number, z: number) => range(29).map(i => {
    const a = Math.PI * (1 - i / 28);
    return east((radius + r) * Math.cos(a), spring + (crown + r) * Math.sin(a), z);
  });
  const arc = trace(0, -.428);
  const bridge = arc.map(([x, , z]): Vec3 => [x, 4.866, z]);
  ribbon(g, bridge, arc, stone);
  for (const [lo, hi, z, m] of [
    [-.072, .002, -.551, ink], [0, .089, -.363, lintel], [.089, .145, -.412, plinth],
    [.145, .207, -.35, stone], [.207, .229, -.325, lintel],
  ] as const) {
    ribbon(g, trace(hi, z), trace(lo, z), m);
    ribbon(g, trace(lo, z), trace(lo, lo < 0 ? -.691 : -.61), m);
    ribbon(g, trace(hi, -.473), trace(hi, z), m);
  }
  const glassArc: Point[] = range(29).map(i => {
    const a = Math.PI * (1 - i / 28);
    return [radius * Math.cos(a), spring + crown * Math.sin(a)];
  });
  section(east, glassArc, -.663, .052, opal);
  for (const x of [-.807, -.269, .269, .807]) {
    const h = crown * Math.sqrt(1 - (x / radius) ** 2);
    slab(x, spring + h / 2, -.558, .028, h - .026, .089, ink);
  }
  slab(0, spring - .034, -.563, 2.844, .125, .165, ink);
  print(east, '169', [0, spring - .028, -.471], .253, .091, brass);
  for (const s of sides) {
    slab(s * 1.507, 2.701, -.423, .194, 4.11, .193, stone);
    slab(s * 1.432, 1.962, -.557, .087, 2.666, .669, ink);
    slab(s * 1.14, 1.955, -.653, .553, 2.592, .069, opal);
    plane(east, s * 1.126 - .257, s * 1.126 + .257, .741, 3.207, -.609, clear);
    for (const x of [.831, .911, 1.311]) slab(s * x, 1.949, -.565, .05, 2.611, .116, ink);
    for (const y of [.722, .898, 1.466, 2.062, 2.638, 2.741, 3.126]) {
      slab(s * 1.134, y, -.569, .536, .037, .113, ink);
    }
    // The inner leaves are held open. A glimpse of the timber stair
    // and landing follows the night photo, with no invented upper rooms.
    slab(s * .765, 1.781, -.99, .09, 2.246, .862, ink);
    slab(s * .69, 1.74, -.919, .049, .749, .044, brass);
    for (const y of [1.419, 2.041]) slab(s * .708, y, -.907, .083, .035, .065, brass);
    slab(s * 1.53, 2.61, -2.647, .131, 3.958, 3.99, stone);
    slab(s * 1.422, 1.062, -2.625, .133, .801, 4.059, joinery);
    slab(s * 1.411, 1.501, -2.674, .17, .076, 3.957, bronze);
  }
  slab(0, 2.909, -.596, 1.69, .074, .115, ink);
  slab(0, 3.074, -.65, 1.668, .338, .048, opal);
  slab(0, .579, -2.687, 3.059, .174, 4.109, plinth);
  slab(0, 4.303, -2.621, 3.064, .243, 4.084, stone);
  slab(0, 2.559, -4.57, 3.047, 3.986, .28, joinery);
  slab(0, .671, -1.833, 1.788, .018, 2.016, reveals);
  for (const q of sides) slab(q * .865, .683, -1.839, .024, .01, 1.989, brass);
  slab(-.741, 2.194, -4.125, .654, 2.948, .214, stone);
  slab(-.741, 2.346, -3.989, .431, .718, .102, bronze);
  g.add(new THREE.SphereGeometry(.184, 14, 8), light, east(-.741, 2.474, -3.857));
  for (const x of [-.979, -.27, .389, 1.043]) {
    slab(x, 2.301, -4.411, .588, 2.775, .077, bronze);
    slab(x, 2.308, -4.358, .493, 2.647, .076, joinery);
  }
  for (const j of range(7)) {
    const y = .659 + j * .174;
    const z = -2.496 - .277 * j;
    slab(.59, y + .063, z, 1.354, .206, .289, stone);
    slab(.59, y + .165, z, 1.393, .036, .313, lintel);
    for (const s of sides) rod([.59 + s * .663, y, z], [.59 + s * .663, y + 1.032, z], .033, ink);
  }
  for (const s of sides) rod([.59 + s * .663, 1.688, -2.496], [.59 + s * .663, 2.732, -4.158], .078, joinery);
  for (const z of [-.032, -1.906, -3.497]) {
    const y = z < -1 ? 4.178 : 4.803;
    slab(0, y, z, 1.783, .048, .282, brass);
    slab(0, y - .032, z, 1.655, .028, .201, light);
  }
}
