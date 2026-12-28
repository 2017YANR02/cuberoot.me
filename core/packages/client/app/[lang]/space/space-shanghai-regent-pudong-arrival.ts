import * as THREE from 'three';
import { ribbon, type Plan, type Point } from './space-shanghai-block';
import { gallery, grade, hands, pi, range, regentLetters, rx, type Studio, type Frame } from './space-shanghai-regent-pudong-kit';
import type { Vec3 } from './space-state';

export function arrival(k: Studio, p: Frame, tower: Frame) {
  podium(k, p);
  forecourt(k, p);
  lobby(k, p);
  staircase(k, p.at(-10.688, 0, 6.787));

  // The short glazed link spans the gap between the surveyed footprints.
  const bridge: Plan = [[rx, -10], [rx, 14]].map(([x, z]) => {
    const [u, , v] = tower.point(x, 0, z);
    return [u, v];
  });
  for (const z of [28, 4]) {
    const [u, , v] = p.point(-19.02, 0, z);
    bridge.push([u, v]);
  }
  k.g.extrude({ points: bridge }, grade - .16, .16, k.m.marble);
  k.g.extrude({ points: bridge }, 10.48, .314, k.m.silver);
  for (const [a, b] of [[0, 3], [1, 2]]) {
    for (const y of [grade + .102, gallery, 10.38]) {
      k.g.beam([bridge[a][0], y, bridge[a][1]], [bridge[b][0], y, bridge[b][1]], .208, k.m.iron);
    }
    ribbon(k.g, [a, b].map(i => [bridge[i][0], grade, bridge[i][1]]),
      [a, b].map(i => [bridge[i][0], 10.48, bridge[i][1]]), k.m.clear);
  }
}

// OSM's slightly skewed east return is the projecting glazed volume in
// the arrival photograph. The two garage doors meet the service drives.
const eave = 12.09, undercroft = 5.208, stairRadius = 4.218;
const stairEnd = -.958;
const hole = (i: number) => stairEnd - i * pi / 32;
const polar = (a: number, r: number): Point => [Math.cos(a) * r, Math.sin(a) * r];
const shell: Plan = [[-19.02, 0], [19.02, 0], [19.02, -2.939], [35.447, -2.939],
  [35.447, 11.86], [19.02, 11.86], [19.02, 49.721], [-19.02, 49.721]];

function podium(k: Studio, p: Frame) {
  const { m } = k;
  const opening: Plan = range(64).map(i => {
    const [x, z] = polar(hole(i), stairRadius);
    return [x - 10.688, z + 6.787];
  });
  p.slab(m.marble, shell, .003, grade - .003);
  p.slab(m.white, shell, undercroft, gallery - undercroft - .08, [opening]);
  p.slab(m.marble, shell, gallery - .087, .087, [opening]);
  p.slab(m.iron, shell, eave - .489, .489);
  p.slab(m.silver, shell, eave - .021, .149);
  const wing = p.at(27.23, 0, -2.939, pi);
  const canopy = p.at(0, 0, 0, pi);
  for (const [side, width] of [
    [wing, 16.434], [p.at(35.447, 0, 4.461, -pi / 2), 14.813],
    [p.at(27.236, 0, 11.86), 16.457], [p.at(19.02, 0, -1.469, pi / 2), 2.941],
  ] as const) {
    glazedBays(k, side, -width / 2, width / 2, grade, eave - .491, true);
    for (const h of [3.138, 8.459]) side.box(m.silver, 0, h, .019, width, .066, .093);
  }
  // Layer a backlit lattice behind the corner dining windows.
  for (const h of [grade, gallery]) {
    p.box(m.wood, 25.954, h + 2.704, 9.841, 14.224, 5.409, .206);
    p.box(m.wood, 19.066, h + 2.712, 4.68, .105, 5.425, 9.635);
    for (const i of range(12)) {
      p.box(m.teak, 20.087 + 1.183 * i, h + 2.563, 9.664, .102, 4.828, .203);
      p.box(m.glow, 20.164 + 1.183 * i, h + 2.474, 9.672, .05, 4.51, .096);
    }
    for (const x of [22.004, 26.016, 30.027, 33.241]) for (const z of [.299, 5.667]) {
      p.disc(m.wood, x, h + .387, z, .17, .762, .336, 6);
      p.disc(m.marble, x, h + .783, z, .762, .073, .741, 10);
      for (const s of hands) {
        p.box(m.red, x, h + .324, z + 1.026 * s, .581, .461, .529);
        p.box(m.red, x, h + .662, z + 1.246 * s, .581, .581, .111);
      }
      p.disc(m.iron, x, h + 4.27, z, .017, 1.852, .017, 6);
      p.disc(m.glow, x, h + 3.094, z, .237, .512, .423, 8);
    }
  }
  for (const s of hands) {
    const side = p.at(19.02 * s, 0, 0, -s * pi / 2);
    const a = s > 0 ? -49.72 : 0, b = s > 0 ? -11.86 : 49.72;
    const gate = -s * 44.376;
    glazedBays(k, side, a, b, gallery, eave - .482);
    for (const [l, r] of [[a, gate - 2.449], [gate + 2.449, b]]) {
      if (r - l < 4) side.box(m.jade, (l + r) / 2, 2.884, -.09, r - l, 5.343, .192);
      else glazedBays(k, side, l, r, grade, gallery);
    }
    side.pane(m.vents, gate - 2.448, gate + 2.448, grade, 4.314, -.354);
    for (const hand of hands) side.box(m.jade, gate + hand * 2.367, 2.331, -.099, .229, 4.24, .586);
    side.box(m.jade, gate, 4.851, -.102, 4.916, 1.407, .592);
    side.box(m.glow, gate, 4.046, -.115, 4.576, .069, .056);
    side.box(m.silver, (a + b) / 2, 5.476, .078, b - a, .316, .264);
  }
  const rear = p.at(0, 0, 49.721);
  glazedBays(k, rear, -19.02, 19.02, grade, eave - .488);
  rear.box(m.jade, 0, 2.894, .079, 15.011, 5.369, .266);
  rear.box(m.iron, 0, 1.965, .269, 4.978, 3.511, .165);
  rear.pane(m.shop, -2.302, 2.302, grade, 3.485, .364, 4);
  // The front upper ribbon looks into the actual stair gallery.
  glazedBays(k, canopy, -19.02, 19.02, gallery, 10.336, true);
  canopy.pane(m.corner, -19.02, 19.02, 10.333, eave - .484, .003, 16);
  canopy.box(m.iron, 0, 11.528, .173, 38.236, .239, .67);
  canopy.box(m.jade, 0, 11.953, .304, 38.432, .562, 1.018);
  for (const i of range(17)) canopy.box(m.mirror, -19.02 + i * 2.3775, 10.922, .061, .063, 1.23, .14);
  for (const s of hands) {
    const a = s < 0 ? -19.02 : 8.039, b = s < 0 ? -8.039 : 19.02;
    glazedBays(k, canopy, a, b, grade, gallery, true);
    canopy.box(m.jade, s * 6.996, 3.131, .206, 3.168, 5.842, .609);
    canopy.box(m.iron, s * 6.942, 3.539, .597, .831, 1.374, .177);
    canopy.box(m.glow, s * 6.942, 3.539, .706, .694, 1.209, .129);
    for (const i of range(4)) canopy.box(m.gold, s * 6.942, 3.132 + .283 * i, .775, .721, .036, .029);
    canopy.box(m.grey, s * 6.942, .46, .851, 1.727, .488, .759);
    for (const u of hands) canopy.box(m.iron, s * 6.942 + u * .691, 1.537, 1.106, .049, 1.716, .052);
    canopy.box(m.iron, s * 6.942, 2.397, 1.107, 1.438, .047, .054);
    canopy.oval(m.iron, s * 6.942, 1.574, .934, .394, .821, .151);
    bamboo(k, canopy.at(s * 8.276, grade, 1.25));
  }
  canopy.box(m.jade, 0, 5.188, .204, 11.051, 1.721, .615);
  canopy.box(m.iron, 0, 3.816, .057, 11.011, 1.102, .432);
  // The roof is visible from the hotel. Recess the plant behind continuous
  // coping, with a short maintenance spine and screened condenser banks.
  for (const s of hands) {
    p.box(m.jade, 18.864 * s, 12.45, 24.89, .317, .752, 49.76);
    p.box(m.jade, 0, 12.423, 24.861 + s * 24.716, 37.661, .728, .287);
    p.box(m.vents, 7.344 * s, 13.359, 37.201, 9.733, 2.489, 14.349);
    p.box(m.silver, 7.344 * s, 14.664, 37.201, 9.836, .144, 14.416);
    for (const z of [32.916, 37.271, 41.619]) for (const x of [5.413, 9.314]) {
      p.disc(m.iron, x * s, 14.925, z, 1.279, .384, 1.439);
      p.disc(m.mirror, x * s, 15.126, z, .327, .173, .387, 8);
    }
    for (const z of [7.495, 15.637, 23.779]) {
      p.box(m.grey, 7.499 * s, 12.603, z, 11.607, .746, 5.98);
      p.box(m.corner, 7.499 * s, 12.987, z, 11.252, .076, 5.605);
      for (const i of range(6)) p.box(m.silver, 7.499 * s + (i - 2.5) * 2.041, 13.045, z, .125, .139, 5.899);
    }
  }
}

function glazedBays({ m }: Studio, f: Frame, a: number, b: number, lo: number, hi: number, clear = false) {
  const n = Math.max(2, Math.round((b - a) / 2.37));
  f.pane(clear ? m.clear : m.shop, a, b, lo, hi, 0, n, Math.ceil((hi - lo) / 5.85));
  for (const i of range(n + 1)) {
    const x = a + (b - a) * i / n;
    f.box(m.iron, x, (hi + lo) / 2, -.023, .065, hi - lo, .135);
  }
  for (const h of [lo + .057, hi - .057]) f.box(m.mirror, (a + b) / 2, h, .019, b - a, .094, .162);
}

function bamboo({ m }: Studio, f: Frame) {
  f.disc(m.mirror, 0, .428, 0, .356, .856, .274, 12);
  f.disc(m.gold, 0, .864, 0, .361, .033, .361, 12);
  for (const i of range(7)) {
    const x = Math.cos(2.413 * i) * .338, z = Math.sin(2.413 * i) * .338, y = 1.827 + .213 * (i % 3);
    f.bar(m.teak, [x * .487, .816, z * .487], [x, y, z], .025);
    for (const j of range(11)) {
      const a = i * 2.8 + j * 2.49;
      const leaf = f.at(x, y - .514 + j * .049, z, a);
      const l = .187 + .101 * Math.cos(j * .633 + i);
      leaf.add(m.green, new THREE.SphereGeometry(1, 4, 2)
        .scale(l, .026, .053).rotateZ(.41 + .32 * Math.sin(j)), l * .883, .06, 0);
    }
  }
}

function forecourt(k: Studio, p: Frame) {
  const { m } = k;
  // The eastern end of footway 1300190768 is slightly farther from
  // the facade. Follow its inner edge and keep the avenue road clear.
  p.slab(m.pavers, [[-23.46, -19.03], [35.44, -19.86], [35.44, -2.94], [19.02, -2.94],
    [19.02, -.001], [-19.02, -.001], [-19.02, 3.987], [-23.02, 3.93]], -.064, .2675);
  // Round revolving drum with open sectors, flanked by straight-through
  // doors. The hinged leaves are folded back clear of the approach.
  for (const s of hands) {
    p.box(m.iron, s * 5.271, 1.824, 0, .245, 3.23, .355);
    p.box(m.mirror, s * 2.177, 1.786, 0, .149, 3.18, .32);
    p.box(m.mirror, s * 4.297, 1.786, 0, .142, 3.18, .32);
    const side = p.at(s * 4.046, 0, .106, s * pi / 2);
    side.pane(m.clear, s < 0 ? -1.693 : 0, s < 0 ? 0 : 1.693, grade, 3.171);
    p.box(m.gold, s * 4.046, 1.714, .918, .061, 2.994, .048);
    p.box(m.gold, s * 4.046, 3.188, .947, .062, .063, 1.72);
    p.box(m.gold, s * 4.046, .246, .947, .062, .063, 1.72);
    p.box(m.gold, s * 3.958, 1.583, 1.396, .048, .936, .049);
    p.pane(m.clear, Math.min(s * 4.33, s * 5.321), Math.max(s * 4.33, s * 5.321), grade, 3.341);
    const drum = p.at(0, 0, 0, s > 0 ? 0 : pi);
    drum.add(m.clear, new THREE.CylinderGeometry(2.098, 2.098, 2.922, 14, 1, true, .689, pi - 1.378), 0, 1.696, 0);
    for (const angle of [-.881, .881]) drum.box(m.gold, 2.098 * Math.cos(angle), 1.704, 2.098 * Math.sin(angle), .068, 2.964, .068);
  }
  p.disc(m.iron, 0, 3.224, 0, 2.174, .18, 2.174, 32);
  p.disc(m.gold, 0, 3.117, 0, 2.178, .046, 2.178, 32);
  p.disc(m.mirror, 0, 1.669, 0, .128, 2.944);
  for (let i = 0; i < 3; i++) {
    const leaf = p.at(0, 0, 0, .073 + i * 2 * pi / 3);
    leaf.pane(m.clear, .114, 2.03, .257, 3.054);
    leaf.box(m.mirror, 2.015, 1.648, 0, .063, 2.826, .083);
    for (const h of [.284, 1.209, 3.04]) leaf.box(m.gold, 1.056, h, 0, 1.947, .052, .068);
  }
  // The canopy's transverse steel lattice sits above the linear lighting.
  p.box(m.iron, 0, 4.929, -5.969, 22.738, .339, 12.659);
  for (const s of hands) {
    p.disc(m.iron, 5.397 * s, 2.558, -10.684, .339, 4.363, .36);
    p.disc(m.gold, 5.397 * s, .596, -10.684, .408, .119, .416);
    p.box(m.mirror, 5.397 * s, 4.509, -5.714, .444, .586, 11.717);
    p.box(m.mirror, 11.195 * s, 4.721, -5.975, .326, .821, 12.576);
    p.box(m.silver, 11.347 * s, 5.096, -6.005, .152, .076, 12.55);
    for (const i of range(32)) p.box(m.iron, 11.391 * s, 4.741, -.068 - .381 * i, .074, .54, .102);
  }
  for (const i of range(65)) p.box(m.mirror, -10.56 + .33 * i, 4.577, -5.926, .124, .197, 11.421);
  for (const z of [-2.266, -5.548, -8.83, -11.36]) {
    p.box(m.iron, 0, 4.395, z, 22.014, .177, .315);
    for (const x of [-8.309, -2.729, 2.729, 8.309]) p.box(m.glow, x, 4.288, z, 4.36, .036, .103);
  }
  p.box(m.iron, 0, 4.771, -12.061, 22.306, .683, .511);
  for (const i of range(59)) p.box(m.mirror, (i - 29) * .373, 4.783, -12.343, .097, .473, .086);
  // Water island and dark stone monument are independent of the car loop.
  const island = p.at(0, 0, -10.713);
  const oval = (a: number, b: number): Plan => range(36).map(i => [a * Math.cos(i * pi / 18), b * Math.sin(i * pi / 18)]);
  island.slab(m.grey, oval(7.178, 1.497), .203, .182);
  island.slab(m.iron, oval(6.12, .927), .374, .283, [oval(5.969, .789)]);
  island.slab(m.pool, oval(5.97, .794), .382, .232);
  for (const i of range(3)) island.box(m.grey, 0, .687 + i * .183, 0, 6.209 - i * .697, .186, 1.109 - i * .151);
  const marker = p.at(0, 0, -15.99, pi);
  marker.box(m.grey, 0, .537, 0, 30.675, .668, .685);
  marker.box(m.teak, 0, 1.266, 0, 30.557, .856, .44);
  marker.box(m.iron, 0, 2.124, .068, 14.277, 2.582, .411);
  marker.box(m.glow, 0, .968, .287, 14.146, .034, .038);
  for (const i of [-3, -2, -1, 1, 2, 3]) marker.box(m.mirror, 2.01 * i, 2.174, .276, .012, 2.434, .012);
  for (const s of hands) marker.box(m.glow, s * 7.124, 2.176, .284, .028, 2.439, .025);
  regentLetters(marker.at(0, 2.431, .276), m.letters, 4.025, .704, .062);
  marker.sign('上海浦东丽晶酒店', 0, 1.716, .275, 3.428, .237, .03);
  const podium = p.at(-5.019, 0, -1.176, pi);
  podium.box(m.grey, 0, .811, 0, 1.244, 1.202, .672);
  podium.box(m.marble, 0, .851, .327, 1.046, 1.1, .073);
  regentLetters(podium.at(0, 1.011, .367), m.gold, .819, .153, .012);
}

// Bronze helical soffit, pale stone stringers, frameless curved guards.
// Every tread is horizontal. The final wedge joins the same polygon that
// was cut out of the gallery slab so the visitor can turn onto the landing.
function staircase({ g, m }: Studio, f: Frame) {
  const count = 31, first = 3.924, inner = 1.513, outer = 3.781;
  const rise = (gallery - grade) / count;
  const angle = (t: number) => first + (stairEnd - first) * t / count;
  const helical = (r: number, dy: number): Vec3[] => range(count + 1).map(i => {
    const [x, z] = polar(angle(i), r);
    return f.point(x, Math.max(.015, grade + rise * i + dy), z);
  });
  for (const i of range(count)) {
    const a = angle(i), b = angle(i + 1);
    const shape: Plan = [polar(a, inner), polar(a, outer), polar(b, outer), polar(b, inner)];
    f.slab(m.marble, shape, grade + i * rise, rise);
    const u = polar(a, inner + .049), v = polar(a, outer - .049);
    f.bar(m.gold, [u[0], grade + (i + 1) * rise - .017, u[1]],
      [v[0], grade + (i + 1) * rise - .017, v[1]], .023, .017);
  }
  ribbon(g, helical(outer, -.354), helical(inner, -.354), m.mirror);
  for (const s of hands) {
    const r = s < 0 ? inner : outer, edge = r + s * .133;
    const face = (a: number, b: number, mat: THREE.Material) => ribbon(g, helical(edge, s > 0 ? a : b),
      helical(edge, s > 0 ? b : a), mat);
    face(.192, -.168, m.marble);
    face(-.168, -.354, m.mirror);
    face(.183, 1.108, m.clear);
    ribbon(g, helical(Math.min(edge, r) - .013, .191), helical(Math.max(edge, r) + .012, .191), m.marble);
    f.pipe(m.iron, range(count + 1).map(i => {
      const [x, z] = polar(angle(i), edge);
      return [x, grade + rise * i + 1.107, z];
    }), .044, 64);
    const [x, z] = polar(first, edge);
    f.bar(m.iron, [x, grade, z], [x, grade + 1.118, z], .054);
    const [x1, z1] = polar(angle(count), edge);
    f.bar(m.iron, [x1, gallery, z1], [x1, gallery + 1.109, z1], .051);
  }
  const landing = [...range(7).map(i => polar(hole(i), stairRadius)), ...range(7).map(i => polar(hole(6 - i), inner))];
  f.slab(m.marble, landing, undercroft - .026, gallery - undercroft + .026);
  const guard = [
    ...range(59).map(i => polar(hole(i + 6), stairRadius + .042)),
    polar(hole(0), outer + .131),
  ];
  const returnRail = [polar(hole(6), stairRadius + .042), ...range(7).map(i => polar(hole(6 - i), inner - .131))];
  for (const line of [guard, returnRail]) {
    ribbon(g, line.map(([x, z]) => f.point(x, gallery + .027, z)), line.map(([x, z]) => f.point(x, gallery + 1.13, z)), m.clear);
    for (const i of range(line.length - 1)) {
      const [ax, az] = line[i], [bx, bz] = line[i + 1];
      f.bar(m.iron, [ax, gallery + 1.126, az], [bx, gallery + 1.126, bz], .065);
      f.bar(m.gold, [ax, gallery + .033, az], [bx, gallery + .033, bz], .057);
    }
  }
  // Circular reveal at the upper ceiling, above the centre of the stair.
  f.disc(m.white, 0, 11.47, 0, 4.219, .292, 4.155, 48);
  f.add(m.glow, new THREE.TorusGeometry(3.959, .049, 5, 48).rotateX(-pi / 2), 0, 11.309, 0);
}

function lobby(k: Studio, p: Frame) {
  const { m } = k;
  const f = p.at(0, grade, 0);
  // Pale stone thresholds with dark banding carry the eye through two
  // portals to the red-topped check-in desks. The west aisle stays open.
  for (const z of [2.817, 3.444, 10.892, 11.438, 15.313]) {
    f.box(m.iron, 2.881, .004, z, z < 4 ? 15.08 : 23.037, .011, .109);
  }
  for (const x of [-4.46, 4.267, 15.213]) f.box(m.iron, x, .003, 7.167, .118, .012, 7.233);
  for (const z of [3.482, 10.915]) {
    f.box(m.iron, .067, 4.591, z, 11.169, .785, .69);
    f.box(m.marble, .067, 4.553, z, 10.781, .711, .752);
    f.box(m.iron, 4.719, 2.337, z, 1.112, 4.665, .692);
    f.box(m.marble, 4.64, 2.197, z, 1.109, 4.394, .783);
    f.box(m.glow, 3.993, 3.997, z + .303, .04, .39, .063);
  }
  const screen = f.at(3.904, 0, 7.212, pi / 2);
  screen.box(m.wood, 0, 2.283, -.486, 6.809, 4.566, .899);
  screen.box(m.iron, 0, 2.167, -.019, 6.669, 4.328, .101);
  screen.box(m.malachite, 0, 2.131, .041, 6.298, 3.971, .052);
  // Offset strokes form a continuous inlaid panel above the stone base.
  for (const i of range(7)) {
    const x = (i - 3) * .801, y = 1.91 + .738 * Math.sin(i * .827);
    screen.box(i % 2 ? m.teal : m.gold, x, y, .081, .114, 1.438, .045, 0, 0, -.62);
    screen.box(i % 2 ? m.silk : m.red, x - .178, y, .078, .062, 1.236, .034, 0, 0, -.62);
  }
  // Recessed woven ceiling panels are offset by half a tile each row.
  for (const [x, z, cols, rows] of [[-.254, 7.225, 8, 9], [10.951, 8.038, 10, 11], [6.09, 13.596, 12, 4]]) {
    const w = cols * .712, d = rows * .677;
    f.box(m.white, x, 4.891, z, w + .437, .219, d + .375);
    for (const s of hands) f.box(m.glow, x + s * (w / 2 + .044), 4.777, z, .058, .037, d + .034);
    for (const j of range(rows)) for (const i of range(cols)) {
      const u = x + (i - (cols - 1) / 2) * .712;
      const v = z + (j - (rows - 1) / 2) * .677;
      const drop = (i + j) % 2 ? .038 : .076;
      f.box(m.white, u, 4.776 - drop / 2, v, .706, drop + .02, .672);
      if (i % 3 === 1 && j % 3 === 1) {
        f.box(m.iron, u, 4.68, v, .158, .046, .158);
        f.box(m.glow, u, 4.652, v, .091, .031, .091);
      }
    }
  }
  f.box(m.white, -11.467, 2.478, 11.858, 15.051, 4.966, .342);
  f.box(m.marble, -10.607, 2.406, 11.647, 7.292, 4.811, .169);
  f.box(m.wood, -4.491, 2.366, 11.674, 1.171, 4.732, .319);
  // Glazed partition behind the stair with a bright reveal into the
  // link. The back of the outside cladding is open towards the atrium.
  const side = f.at(-16.3, 0, 11.758, -pi / 2);
  glazedBays(k, side, 0, 11.7, .031, 4.971, true);
  side.box(m.silver, 5.861, 2.338, -.063, 11.706, .073, .171);
  side.box(m.white, 5.875, 2.497, -2.502, 11.756, 4.981, .061);
  for (const i of range(5)) {
    side.box(m.glow, 1.17 + i * 2.34, 4.806, -1.251, 2.03, .061, .108);
    side.box(m.silver, i * 2.34, 2.502, -2.445, .103, 4.959, .1);
  }
  f.box(m.green, -5.286, .592, 10.351, 2.289, 1.176, .867, .095);
  f.box(m.gold, -5.286, 1.182, 10.351, 2.31, .067, .902);
  f.box(m.iron, -5.286, 1.373, 10.467, .462, .337, .057, 0, -.157);
  const deskFace = f.at(-5.286, .776, 9.901, pi);
  regentLetters(deskFace, m.gold, .913, .177, .019);
  deskFace.sign('CONCIERGE', 0, -.267, 0, .818, .069, .013, m.gold);
  reception(k, f);
  seating(k, f);
  // The second-floor gallery is accessible from the helical stair.
  const upper = p.at(0, gallery, 0);
  upper.box(m.marble, -.759, 2.991, 13.714, 36.661, 5.979, .341);
  upper.box(m.wood, -3.199, 2.448, 13.45, 5.952, 4.891, .228);
  for (const x of [-4.74, -1.677]) {
    upper.box(m.mirror, x, 1.806, 13.291, 2.337, 3.615, .126);
    upper.box(m.gold, x, 1.769, 13.209, .062, 3.543, .074);
    upper.box(m.glow, x, 3.672, 13.26, 2.37, .055, .185);
  }
  for (const x of [2.903, 8.834, 14.765]) {
    upper.box(m.wood, x, 2.813, 7.037, .819, 5.631, .861);
    upper.box(m.glow, x, 2.248, 6.593, .086, 1.76, .041);
    upper.box(m.red, x, .391, 4.975, 3.125, .541, .932, .116);
    upper.box(m.red, x, .79, 5.31, 3.123, .676, .25, .112, .08);
    for (const s of hands) upper.box(m.iron, x + s * 1.288, .094, 4.973, .154, .187, .836);
    upper.box(m.wood, x, 5.821, 5.357, 5.923, .356, 8.666);
    upper.box(m.glow, x, 5.623, 5.316, .108, .055, 7.721);
  }
  upper.box(m.wood, -14.657, 3.026, 12.929, 6.536, 6.013, .745);
  for (const x of [-16.716, -14.633, -12.55]) {
    upper.box(m.gold, x, 2.412, 12.481, 1.471, 3.935, .151);
    upper.box(m.malachite, x, 2.412, 12.397, 1.344, 3.803, .043);
    upper.box(m.glow, x, 4.461, 12.377, 1.531, .045, .148);
  }
}

function reception({ m }: Studio, f: Frame) {
  f.box(m.wood, 0, 2.483, 18.713, 37.953, 4.965, .441);
  f.box(m.marble, 8.263, 2.443, 16.964, 16.807, 4.883, .418);
  f.box(m.wood, 7.712, 2.334, 16.623, 13.869, 4.671, .269);
  f.box(m.iron, 7.712, 2.539, 16.419, 8.741, 3.569, .157);
  f.box(m.gold, 7.712, 2.543, 16.316, 8.224, 3.311, .113);
  f.box(m.malachite, 7.712, 2.543, 16.247, 8.087, 3.18, .045);
  const desk = f.at(7.701, 0, 14.288, pi);
  desk.box(m.wood, 0, .522, 0, 13.155, 1.041, .941);
  desk.box(m.marble, 0, .516, .499, 13.366, .951, .127);
  desk.box(m.gold, 0, .067, .537, 13.439, .127, .109);
  for (const x of [-4.934, -1.623, 1.688, 4.999]) {
    desk.box(m.red, x, 1.121, .216, 3.172, .246, .748);
    desk.box(m.mirror, x, 1.263, .177, 3.182, .044, .883);
    desk.box(m.iron, x, 1.181, -.365, .556, .328, .052, 0, -.19);
    desk.box(m.gold, x + .742, 1.306, .338, .377, .044, .222);
  }
  for (const x of [1.608, 13.762]) {
    f.box(m.mirror, x, 2.334, 16.353, 1.092, 4.664, .227);
    f.box(m.gold, x, 4.594, 15.872, 1.157, .206, .829);
    for (const j of range(3)) {
      f.bar(m.gold, [x + .255 * (j - 1), 4.65, 15.732], [x + .255 * (j - 1), 1.904, 15.732], .019);
      for (const i of range(7)) {
        const u = x + .257 * (j - 1), h = 2.028 + .344 * i + (j % 2) * .193;
        f.add(m.gold, new THREE.TorusGeometry(.161, .017, 3, 9), u, h, 15.702);
        f.oval(m.glow, u, h, 15.708, .118, .125, .083, 5);
      }
    }
  }
  // Recessed lift lobby to the west of reception.
  for (const x of [-.474, -4.071]) f.box(m.marble, x, 2.451, 15.028, .389, 4.902, 6.884);
  f.box(m.iron, -2.23, 1.974, 18.394, 2.884, 3.941, .245);
  for (const x of [-2.769, -1.691]) f.box(m.gold, x, 1.48, 18.224, 1.055, 2.964, .092);
  f.box(m.glow, -2.23, 3.346, 18.223, 1.943, .088, .055);
  for (const z of [12.121, 14.872, 17.639]) {
    f.box(m.wood, -2.217, 4.702, z, 3.357, .422, .184);
    f.disc(m.glow, -2.217, 4.455, z, .065, .077, .081, 8);
  }
}

function seating(k: Studio, f: Frame) {
  const { m } = k;
  f.box(m.wood, 10.971, 2.462, 4.572, 12.366, 4.925, .197);
  for (const i of range(17)) {
    const x = 5.12 + i * .735;
    f.box(m.teak, x, 2.22, 4.695, .652, 4.379, .051);
    f.box(m.iron, x + .356, 2.224, 4.725, .064, 4.411, .133);
    f.box(m.glow, x, 4.511, 4.772, .692, .048, .094);
  }
  f.box(m.marble, 17.096, 2.436, 10.431, .264, 4.875, 12.422);
  for (const x of [7.889, 13.826]) {
    const area = f.at(x, 0, 7.987);
    area.box(m.rug, 0, .014, 0, 5.555, .028, 5.366);
    for (const i of range(6)) for (const j of range(6)) {
      const tile = new THREE.PlaneGeometry(.613, .613).rotateX(-pi / 2).rotateY(pi / 4);
      area.add(m.wood, tile, (i - 2.5) * .803, .031, (j - 2.5) * .77);
      const inset = new THREE.PlaneGeometry(.555, .555).rotateX(-pi / 2).rotateY(pi / 4);
      area.add(m.rug, inset, (i - 2.5) * .803, .033, (j - 2.5) * .77);
    }
    for (const s of hands) {
      area.box(m.red, s * 2.677, .031, 0, .062, .009, 5.223);
      area.box(m.red, 0, .032, s * 2.543, 5.291, .011, .065);
      area.box(m.teal, s * 2.532, .031, 0, .078, .01, 4.939);
      area.box(m.teal, 0, .031, s * 2.393, 4.993, .01, .083);
    }
    area.box(m.wood, 0, .131, -1.646, 2.989, .212, .803);
    area.box(m.red, 0, .324, -1.646, 3.254, .323, .942, .104);
    area.box(m.red, 0, .712, -2.022, 3.229, .589, .204, .083, -.123);
    for (const s of hands) {
      area.box(m.red, s * 1.537, .588, -1.598, .164, .417, .813, .07);
      area.box(m.teal, s * 1.146, .668, -1.816, .435, .43, .127, .062, -.212, .068 * s);
      area.box(m.silk, s * .681, .691, -1.794, .421, .423, .138, .059, -.296, -.113 * s);
      chair(k, area.at(s * .878, .027, 1.372, pi + s * -.213));
      chair(k, area.at(s * 1.984, .027, .088, s * pi / 2));
      const table = area.at(.449 * s, .024, -.161, s * .378);
      const shape: Plan = range(25).map(i => {
        const a = i * pi / 12.5;
        const r = .469 + .07 * Math.cos(a * 5);
        return [r * Math.cos(a), 1.137 * r * Math.sin(a)];
      });
      table.slab(m.gold, shape, .018, .389 + .077 * s);
      table.slab(m.teal, shape.map(([u, v]) => [.956 * u, .956 * v]), .407 + .077 * s, .018);
      if (s > 0) {
        table.disc(m.silver, 0, .597, 0, .061, .195, .132, 10);
        for (const i of range(6)) table.oval(m.silk, .091 * Math.sin(i), .72 + .015 * i, .094 * Math.cos(i),
          .071, .064, .071, 6);
      }
    }
  }
  f.box(m.wood, 10.918, .462, 5.387, 1.722, .929, .714);
  f.box(m.marble, 10.918, .97, 5.387, 1.788, .107, .769);
  f.add(m.iron, new THREE.TorusKnotGeometry(.362, .098, 33, 5, 2, 3).scale(.922, 1.201, .646), 10.919, 1.672, 5.349);
}

function chair({ m }: Studio, f: Frame) {
  f.box(m.wood, 0, .269, 0, .809, .271, .701);
  f.box(m.green, 0, .456, .056, .838, .173, .744, .082);
  f.box(m.green, 0, .796, -.313, .861, .977, .176, .082, -.211);
  f.box(m.red, 0, .749, -.105, .496, .426, .149, .066, -.227);
  for (const s of hands) {
    f.box(m.wood, s * .391, .649, .023, .084, .441, .754, 0, .21);
    f.box(m.teak, s * .39, .868, .047, .089, .063, .756, 0, .21);
    for (const z of [-.277, .277]) f.box(m.iron, .32 * s, .093, z, .048, .182, .049);
  }
}
