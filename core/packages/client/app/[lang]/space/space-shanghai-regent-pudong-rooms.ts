import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Plan } from './space-shanghai-block';
import { bedroom, hands, moduleZ, pi, pool, range, rect, rx, rz, type Frame, type Studio } from './space-shanghai-regent-pudong-kit';

export function suites(k: Studio, tower: Frame) {
  pearlRoom(k, tower.at(-rx, bedroom, -4 * moduleZ));
  swimmingHall(k, tower.at(-rx, pool, -rz));
}

// Four full panes and a little over eight metres of depth give the
// 46–51 m² Premium Pearl Tower and Huangpu River View king-room type.
// The entry, bath, bed and the strip in front of the glass are connected.
function pearlRoom(k: Studio, f: Frame) {
  const { m } = k, depth = 4 * moduleZ;
  f.box(m.wood, 5.139, -.128, depth / 2, 10.204, .256, depth + .17);
  f.box(m.rug, 2.643, .013, depth / 2, 5.197, .026, depth - .16);
  // Woven chevron panels on the exposed carpet around the bed.
  for (const row of range(11)) for (const col of range(9)) {
    if (row < 6 && col > 3 && col < 7) continue;
    const x = .446 + col * .549, z = .379 + row * .531;
    const facing = (row + col) % 2 ? -.641 : .641;
    for (const i of range(7)) {
      const geo = new THREE.PlaneGeometry(.343 + .022 * (i % 3), .013).rotateX(-pi / 2).rotateY(facing);
      const x0 = x + Math.sin(facing) * (i - 3) * .052;
      const z0 = z + Math.cos(facing) * (i - 3) * .052;
      f.add(m.wood, geo, x0, .029, z0);
    }
  }
  f.box(m.wood, 5.151, 3.345, depth / 2, 10.22, .38, depth + .133);
  for (const z of [0, depth]) {
    f.box(m.white, 5.148, 1.57, z, 10.211, 3.182, .14);
    for (const h of [.108, 2.872]) f.box(m.wood, 2.686, h, z, 5.287, .182, .193);
    f.box(m.wood, 4.816, 3.034, z, 9.536, .217, .587);
    f.box(m.glow, 2.62, 3.121, z + (z ? -.323 : .323), 4.96, .038, .07);
    f.box(m.white, 2.716, 2.94, z, 4.994, .038, .736);
  }
  f.box(m.white, 2.718, 3.113, depth / 2, 5.33, .107, depth - .19);
  for (const x of [.293, 5.119]) {
    f.box(m.white, x, 2.994, depth / 2, .402, .155, depth - .6);
    f.box(m.glow, x + (x < 1 ? .221 : -.221), 3.021, depth / 2, .034, .045, depth - .61);
    for (const z of [1.211, 3.048, 4.889]) f.disc(m.glow, x, 2.912, z, .042, .016);
  }

  // Retracted slatted screens at the sides. The middle of the actual
  // tower window remains clear, including the view past the writing desk.
  f.box(m.marble, .127, .072, depth / 2, .239, .116, depth - .062);
  f.box(m.silver, .091, .815, depth / 2, .056, .037, depth);
  for (const s of hands) {
    const z = depth / 2 + s * (depth / 2 - .494);
    f.box(m.wood, .177, 1.553, z + s * .386, .216, 2.951, .127);
    for (const i of range(20)) f.box(m.wood, .17, .224 + .136 * i, z, .074, .052, .829);
    for (const dz of [-.407, .407]) f.box(m.wood, .174, 1.507, z + dz, .086, 2.842, .039);
    for (const i of range(6)) {
      const y = .35 + i * .445;
      f.box(m.silk, .142, y, z, .012, .438, .793);
    }
  }
  // A broad, ribbed red wall behind the headboard and two suspended
  // green lamps. The grain in the ebony returns is shared with the spa.
  f.box(m.red, 3.036, .786, .147, 4.326, 1.519, .153);
  for (const i of range(53)) f.box(m.red, .939 + i * .0806, .791, .225, .055, 1.486, .037);
  f.box(m.gold, 3.036, 1.553, .207, 4.331, .025, .057);
  bed(k, f.at(3.107, .026, .215));
  for (const x of [1.526, 4.686]) bedside(k, f.at(x, .026, .546));

  // Window seat and a small drinks table, set clear of the door axis.
  const seat = f.at(.665, .026, 2.954, -pi / 2);
  seat.box(m.teal, 0, .381, 0, 2.261, .21, .78, .091);
  seat.box(m.teal, 0, .677, -.329, 2.214, .621, .188, .086, -.125);
  for (const s of hands) {
    seat.box(m.teal, s * 1.076, .584, .041, .13, .44, .762, .059, -.224);
    for (const t of hands) seat.box(m.iron, s * .947, .164, t * .256, .056, .321, .06, 0, 0, -.084 * s);
  }
  seat.box(m.teal, -.696, .645, -.132, .432, .385, .172, .076, -.116, .127);
  const table = f.at(1.23, .026, 3.476);
  table.disc(m.iron, 0, .022, 0, .218, .044);
  table.disc(m.gold, 0, .291, 0, .024, .541);
  table.disc(m.iron, 0, .569, 0, .326, .053, .309, 24);
  bouquet(k, table.at(0, .596, 0), .68);
  workDesk(k, f.at(1.718, .026, depth - .565, pi));
  bath(k, f.at(5.262, 0, .075));

  // An open leaf leads to a short piece of the hotel corridor. There is no
  // continuous opaque door across this route into the room.
  f.box(m.wood, 8.347, 1.572, 2.131, .12, 3.162, 4.197);
  f.box(m.wood, 8.347, 1.575, 5.793, .12, 3.154, .505);
  f.box(m.wood, 8.347, 2.771, 4.883, .121, .79, 1.323);
  f.box(m.gold, 8.415, 2.351, 4.883, .065, .052, 1.388);
  for (const z of [4.234, 5.532]) f.box(m.gold, 8.345, 1.163, z, .185, 2.33, .046);
  const leaf = f.at(8.315, 0, 4.235, -.05);
  leaf.box(m.wood, -.616, 1.172, 0, 1.24, 2.326, .068);
  leaf.box(m.gold, -1.088, 1.011, .069, .189, .037, .102);
  f.box(m.wood, 10.135, 1.578, depth / 2, .156, 3.161, depth);
  f.box(m.rug, 9.212, .018, depth / 2, 1.684, .036, depth - .112);
  for (const z of [1.09, 3.059, 5.053]) {
    f.box(m.gold, 10.018, 1.743, z, .141, .658, .231);
    f.box(m.glow, 9.902, 1.743, z, .14, .55, .187);
    f.disc(m.glow, 9.275, 3.14, z, .052, .033);
  }
  f.at(8.415, 1.62, 3.861, -pi / 2).sign('37', 0, 0, 0, .215, .122, .014, m.gold);
  f.box(m.wood, 6.141, 1.224, 5.77, 1.49, 2.449, .469);
  f.box(m.marble, 6.141, .956, 5.592, 1.423, .065, .557);
  for (const x of [5.543, 6.739]) f.box(m.wood, x, 1.467, 5.515, .099, 1.092, .303);
  f.box(m.glow, 6.141, 1.91, 5.55, 1.089, .035, .143);
  f.box(m.iron, 5.9, 1.146, 5.497, .266, .34, .299, .039);
  for (const x of [6.217, 6.43]) {
    f.disc(m.silk, x, 1.058, 5.491, .064, .115, .055);
    f.disc(m.wood, x, 1.117, 5.491, .056, .004);
  }
}

function bed({ m }: Studio, f: Frame) {
  f.box(m.wood, 0, .123, 1.118, 1.797, .246, 1.946, .062);
  f.box(m.rug, 0, .284, 1.107, 1.977, .179, 2.043, .056);
  f.box(m.silk, 0, .456, 1.096, 1.974, .227, 2.033, .093);
  // The wide sides flare at the hem, then curl in under the mattress.
  const duvet = new RoundedBoxGeometry(2.117, .534, 1.674, 2, .119);
  const a = duvet.getAttribute('position');
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), y = a.getY(i), z = a.getZ(i);
    const t = .5 - y / .534;
    const flare = .955 + t * (.091 + .018 * Math.sin(15 * z + x));
    a.setXYZ(i, x * flare, y + .009 * Math.sin(x * 9 + 2 * z), z * flare + .023 * t * Math.sin(10 * x + z));
  }
  f.add(m.silk, duvet, 0, .436, 1.411);
  f.box(m.silk, 0, .688, .882, 2.017, .069, .381, .034, .061);
  for (const s of hands) {
    f.box(m.silk, s * .489, .859, .231, .943, .722, .249, .118, -.24, s * .032);
    const pillow = new RoundedBoxGeometry(.693, .626, .223, 2, .108);
    const p = pillow.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      // Compress the piping at the centre of the edge, leaving soft ears.
      p.setXYZ(i, x * (.961 + 1.058 * y * y), y * (.965 + .927 * x * x),
        z * (1.139 - 2.118 * x * x - 2.354 * y * y));
    }
    f.add(m.silk, pillow.rotateX(-.21).rotateZ(.056 * s), s * .413, .908, .476);
    f.add(m.mirror, new THREE.TorusGeometry(.081, .004, 4, 24).scale(.846, 1, 1).rotateX(-.211),
      s * .413, .926, .606);
    f.sign('R', s * .413, .925, .614, .092, .085, .007, m.mirror);
  }
  f.box(m.teal, 0, .437, 2.745, 1.865, .147, .532, .068);
  for (const s of hands) for (const d of hands) {
    f.box(m.teal, .871 * s, .204, 2.745 + d * .203, .068, .411, .062, 0, 0, -.042 * s);
    f.box(m.gold, .878 * s, .031, 2.745 + d * .203, .069, .062, .063);
  }
}

function bedside({ m }: Studio, f: Frame) {
  for (const s of hands) for (const d of hands) f.box(m.iron, s * .253, .174, d * .185, .038, .339, .051);
  f.box(m.red, 0, .403, 0, .647, .231, .511, .039);
  f.box(m.gold, 0, .415, .27, .157, .025, .041);
  f.box(m.iron, 0, .531, 0, .689, .041, .548, .016);
  f.disc(m.gold, -.02, .578, 0, .152, .053);
  f.pipe(m.gold, [[.006, .587, 0], [.24, .661, 0], [.269, .878, 0], [.128, 1.07, 0], [0, 1.077, 0]], .012, 14);
  f.disc(m.iron, 0, 1.028, 0, .016, .106);
  f.oval(m.peridot, 0, .877, 0, .19, .139, .19, 16);
  for (const y of [.855, .88, .905]) f.disc(m.gold, 0, y, 0, .192, .006);
  for (const i of range(6)) f.at(0, 0, 0, i * pi / 6)
    .add(m.gold, new THREE.TorusGeometry(.193, .003, 3, 12).scale(1, .722, 1), 0, .877, 0);
  f.disc(m.gold, 0, .734, 0, .035, .041, .011);
}

function bouquet({ m }: Studio, f: Frame, scale: number) {
  f.disc(m.gold, 0, .097 * scale, 0, .067 * scale, .194 * scale, .096 * scale, 10);
  for (const i of range(7)) {
    const x = .094 * Math.sin(i * 2.61) * scale, z = .12 * Math.cos(i * 2.61) * scale;
    const h = (.307 + .025 * (i % 4)) * scale;
    f.bar(m.green, [0, .137 * scale, 0], [x, h, z], .006 * scale);
    f.oval(i % 2 ? m.silk : m.red, x, h, z, .059 * scale, .044 * scale, .06 * scale, 6);
  }
}

function workDesk({ m }: Studio, f: Frame) {
  f.box(m.wood, 0, .738, 0, 1.82, .096, .742, .039);
  f.box(m.iron, 0, .796, 0, 1.771, .022, .713);
  for (const s of hands) {
    f.box(m.wood, .685 * s, .347, 0, .141, .69, .54);
    f.box(m.gold, .685 * s, .036, 0, .176, .069, .562);
  }
  f.box(m.red, -.235, .43, .706, .653, .13, .552, .055);
  f.box(m.red, -.235, .738, .938, .653, .614, .114, .055, .096);
  for (const dx of hands) for (const dz of hands)
    f.box(m.iron, -.235 + .24 * dx, .192, .706 + .217 * dz, .045, .384, .047);
  for (const i of range(3)) {
    const book = f.at(.561, .83 + .047 * i, -.063, i * -.107);
    book.box(i % 2 ? m.teal : m.red, 0, 0, 0, .34, .045, .226);
    book.box(m.silk, 0, 0, .019, .324, .031, .209);
  }
  f.box(m.rug, -.118, .81, .078, .503, .007, .344);
  f.bar(m.gold, [-.007, .82, .179], [.113, .82, .095], .009);
}

function bath({ m }: Studio, f: Frame) {
  f.box(m.marble, 1.53, .017, 2.063, 3.096, .034, 4.151);
  f.box(m.marble, .051, 1.571, 2.037, .111, 3.143, 4.116);
  f.box(m.marble, 1.471, 1.573, .068, 2.907, 3.142, .148);
  f.box(m.marble, 2.99, 1.563, 2.058, .09, 3.132, 4.127);
  for (const x of [.485, 2.671]) f.box(m.wood, x, 1.557, 4.057, .823, 3.11, .14);
  f.box(m.wood, 1.597, 2.78, 4.057, 1.417, .746, .143);
  f.box(m.glow, 1.57, 3.111, 2.127, 2.07, .026, .16);
  // Hollow marble bath with a low step, recessed basin and deck-mounted tap.
  f.slab(m.marble, rect(.133, .162, 2.914, 1.229), .036, .529, [rect(.53, .287, 2.456, 1.076)]);
  f.box(m.white, 1.493, .114, .683, 1.927, .167, .789);
  f.box(m.marble, 1.49, .116, 1.339, 1.244, .177, .264);
  f.pipe(m.gold, [[2.657, .517, .617], [2.657, .83, .617], [2.373, .83, .617], [2.343, .741, .617]], .019);
  f.box(m.mirror, 1.505, 1.642, .145, 2.521, 1.688, .063);
  for (const x of [.233, 2.773]) f.box(m.glow, x, 1.667, .184, .035, 1.675, .047);
  // Double vanity opposite the walk-in rain shower.
  f.box(m.wood, .396, .487, 2.701, .528, .656, 2.113);
  f.box(m.marble, .422, .844, 2.701, .611, .11, 2.213);
  f.box(m.mirror, .131, 1.682, 2.701, .05, 1.271, 2.171);
  for (const z of [2.214, 3.214]) {
    // Keep a real hole for the waste. A zero radius would collapse
    // each terminal triangle of the lathe to the same point.
    const profile = [[.021, 0], [.151, 0], [.218, .048], [.228, .116],
      [.205, .117], [.157, .066], [.021, .031]].map(([x, y]) => new THREE.Vector2(x, y));
    f.add(m.white, new THREE.LatheGeometry(profile, 16).scale(1, 1, 1.407), .457, .898, z);
    f.disc(m.silver, .457, .932, z, .037, .021, .037, 10);
    f.pipe(m.gold, [[.233, .866, z], [.233, 1.206, z], [.39, 1.206, z], [.393, 1.138, z]], .014);
    f.disc(m.glow, .498, 3.151, z, .046, .032);
  }
  f.box(m.grey, 2.455, .058, 2.14, .968, .056, 1.751);
  f.at(1.954, 0, 1.272, pi / 2).pane(m.clear, 0, 1.687, .029, 2.415);
  f.box(m.gold, 1.955, 1.229, 2.959, .027, 2.405, .029);
  f.disc(m.silver, 2.49, 2.803, 1.987, .023, .694);
  f.disc(m.silver, 2.49, 2.455, 1.987, .187, .042);
  for (const z of [1.814, 2.007]) f.box(m.gold, 2.908, 1.135, z, .105, .096, .074);
  f.disc(m.iron, 2.49, .089, 1.948, .065, .009);
  for (const z of [1.641, 3.761]) f.box(m.glow, .167, 1.686, z, .033, 1.245, .039);
  f.box(m.grey, .428, .918, 2.719, .216, .038, .261);
  for (const z of [2.651, 2.78]) {
    f.disc(m.malachite, .432, 1.004, z, .041, .152, .047, 10);
    f.disc(m.gold, .432, 1.106, z, .022, .056, .023, 8);
  }
  f.box(m.gold, 2.773, 1.413, 3.565, .041, .04, .688);
  for (const z of [3.247, 3.881]) f.box(m.gold, 2.872, 1.413, z, .196, .04, .041);
  f.box(m.silk, 2.762, 1.082, 3.547, .089, .726, .493, .041);
  f.box(m.rug, 2.716, .789, 3.547, .007, .027, .474);
}

// L41. The 18 m long jade-lined pool runs parallel to the west glazing.
// The photographed smaller heated pool, width and depths are approximate.
function swimmingHall(k: Studio, f: Frame) {
  const { m } = k, w = rx / 2, d = 18 * moduleZ;
  const edge = .746, end = 4.163;
  // Preserve a real void all the way down to the tank floor. A separate
  // narrow gully outside the knife edge catches the overflow.
  f.slab(m.grey, rect(.014, .014, w, d), -.286, .264, [
    rect(edge - .213, end - .067, edge + 6, end + 18.064),
    rect(1.087, 23.236, 4.336, 26.47),
  ]);
  f.box(m.teak, 8.863, -.006, d / 2, 3.543, .031, d - .092);
  for (const z of [2.087, 24.773]) {
    const n = z < 10 ? 3.829 : 4.713;
    if (z < 10) f.box(m.teak, 3.532, -.008, z, 6.962, .042, n);
    else f.slab(m.teak, rect(.058, z - n / 2, 7.012, z + n / 2), -.021, .032, [rect(1.075, 23.2, 4.363, 26.492)]);
  }
  for (const i of range(65)) {
    const z = .134 + i * .421;
    f.box(m.wood, 8.861, .011, z, 3.542, .006, .008);
  }
  f.box(m.iron, 7.042, -.002, 13.343, .059, .041, 18.221);
  f.box(m.grey, 6.883, .001, 13.163, .27, .044, 18.089);
  f.box(m.mirror, edge - .108, -.269, 13.167, .226, .086, 18.19);
  f.box(m.cool, edge - .006, -.17, 13.163, .037, .302, 18.037);
  f.box(m.cool, edge + .018, -.018, 13.163, .058, .027, 18.031);
  basin(k, f.at(edge, 0, end), 6, 18, 1.38);
  basin(k, f.at(1.087, 0, 23.236), 3.249, 3.234, 1.01);
  for (const z of [5.07, 21.128]) ladder(k, f.at(6.736, 0, z));
  ladder(k, f.at(4.321, 0, 24.878));

  // Alternating stone columns and timber-clad mullions keep two lights
  // between the piers. Slim rails sit outside the wet deck.
  for (const i of range(10)) {
    const z = i * moduleZ * 2, broad = i % 2 === 1;
    f.box(broad ? m.grey : m.wood, .255, 2.17, z, broad ? .616 : .417, 4.382, broad ? .633 : .302);
    f.box(m.wood, .154, 2.182, z + .121, .354, 4.359, .136);
    for (const s of hands) if (z + s * .285 > 0 && z + s * .285 < d)
      f.box(m.gold, .332, 2.164, z + s * (broad ? .323 : .169), .41, 4.329, .019);
    if (i && i < 9) {
      f.disc(m.glow, .601, .029, z, .054, .038, .061, 8);
      f.disc(m.glow, .661, 4.071, z, .049, .055, .067, 8);
    }
  }
  for (const h of [3.249, 4.029]) {
    f.box(m.silver, .041, h, d / 2, .072, .058, d - .04);
    f.box(m.silver, w / 2, h, .054, w - .059, .056, .079);
  }
  for (const z of [0, d]) f.box(m.grey, w - .513, 2.136, z, 1.011, 4.309, .611);
  f.box(m.iron, 5.391, 4.378, d / 2, 10.736, .446, d);
  // A thin, clear outer layer adds glancing highlights to smoked metal.
  // No extra reflection camera or full-scene render is needed here.
  f.box(m.mirror, 3.47, 4.122, d / 2, 6.902, .077, d - .036);
  f.add(m.clear, new THREE.PlaneGeometry(6.891, d - .045).rotateX(pi / 2), 3.47, 4.08, d / 2);
  f.box(m.teak, 8.807, 4.094, d / 2, 3.787, .135, d - .039);
  for (const x of [1.44, 3.262, 5.085, 6.895]) f.box(m.iron, x, 4.073, d / 2, .025, .037, d - .051);
  for (const i of range(18)) {
    const z = (i + 1) * moduleZ;
    f.box(m.iron, 3.483, 4.069, z, 6.852, .032, .021);
    for (const x of [7.411, 9.862]) f.disc(m.glow, x, 4.021, z - .75, .047, .019, .052, 8);
  }

  // Slatted towel walls and a full-height opening into the spa vestibule.
  for (const [a, b] of [[.25, 11.824], [14.741, d - .19]]) {
    f.box(m.wood, w - .101, 2.011, (a + b) / 2, .18, 4.039, b - a);
    for (const z of [a + .379, b - .379]) {
      f.box(m.grey, 10.406, 2.009, z, .401, 4.018, .817);
      f.box(m.glow, 10.193, 1.664, z, .049, .648, .078);
    }
  }
  for (const z of [4.989, 21.414]) {
    f.box(m.iron, 10.548, 1.564, z, .074, 3.14, 4.841);
    for (const j of range(19)) f.box(m.teak, 10.408, .214 + j * .161, z, .236, .064, 4.738);
    for (const dz of [-2.412, -1.211, 0, 1.211, 2.412]) f.box(m.wood, 10.464, 1.586, z + dz, .103, 3.162, .104);
    for (const dz of [-1.067, 0, 1.067]) lounger(k, f.at(8.09, 0, z + dz));
  }
  for (const z of [8.414, 17.711]) {
    f.box(m.wood, 10.027, .347, z, .771, .712, 1.305);
    f.box(m.marble, 10.009, .731, z, .837, .071, 1.398);
    towelStack(k, f.at(9.924, .772, z + .263));
    bouquet(k, f.at(9.924, .771, z - .31), 1.43);
    for (const h of [1.64, 2.305, 2.97]) {
      f.box(m.teak, 10.328, h, z, .47, .051, 1.299);
      f.box(m.glow, 10.294, h - .038, z, .046, .024, 1.106);
      if (h < 2.9) towelStack(k, f.at(10.316, h + .026, z));
    }
  }
  f.box(m.grey, 10.61, 3.35, 13.28, .266, 1.361, 2.934);
  f.box(m.marble, 12.253, -.077, 13.29, 3.068, .155, 4.614);
  f.box(m.white, 12.252, 2.878, 13.29, 3.075, .35, 4.605);
  f.box(m.wood, 13.701, 1.432, 13.29, .15, 2.897, 4.614);
  for (const s of hands) {
    f.box(m.grey, 12.153, 1.428, 13.283 + 2.213 * s, 3.17, 2.878, .184);
    f.box(m.wood, 10.729, 1.382, 13.283 + 1.838 * s, .149, 2.837, .785);
    f.box(m.gold, 10.694, 1.382, 13.283 + 1.428 * s, .237, 2.808, .046);
    f.disc(m.glow, 12.396, 2.695, 13.283 + s * .994, .055, .029);
  }
  f.at(13.612, 1.677, 13.29, pi / 2).sign('FLARE', 0, 0, 0, 1.511, .342, .026, m.letters);

  // Day beds frame the swim lane and leave the spa entry unobstructed.
  for (const z of [10.026, 15.932]) lounger(k, f.at(8.107, 0, z));
  f.disc(m.wood, 9.159, .311, 16.757, .074, .613, .254, 12);
  f.disc(m.mirror, 9.159, .649, 16.757, .323, .064, .307, 16);
  bouquet(k, f.at(9.159, .681, 16.757), 1.063);
  f.box(m.wood, 4.283, .182, 1.32, 4.711, .357, 1.31, .1);
  f.box(m.silk, 4.283, .413, 1.32, 4.817, .191, 1.314, .081);
  f.box(m.wood, 4.283, .666, .726, 4.754, .653, .183, .077);
  for (const i of range(7)) f.box(i % 2 ? m.silk : m.teal, 2.356 + i * .63, .733, 1.015,
    .588, .49, .19, .085, -.195, .079 * Math.sin(i * 3.6));
  f.disc(m.wood, 7.824, .328, 1.331, .374, .656, .359);
  f.disc(m.marble, 7.824, .685, 1.331, .436, .073);
  bouquet(k, f.at(7.824, .725, 1.331), 1.101);
  f.box(m.iron, 1.117, .247, 1.116, .803, .451, .459);
  for (const s of hands) f.bar(m.silver, [1.1 + s * .305, .435, 1.081], [1.1 + s * .305, 2.09, 1.081], .038);
  f.add(m.red, new THREE.TorusGeometry(.316, .081, 8, 24), 1.099, 1.355, 1.154);
  for (const i of range(4)) f.add(m.silk, new THREE.TorusGeometry(.316, .084, 7, 4, .213).rotateZ(i * pi / 2 - .105),
    1.099, 1.355, 1.154);
  // A glowing relief at the far end evokes the changing abstract artwork
  // in the original design without adding a screen texture or a video.
  f.box(m.grey, w / 2, 2.116, d - .094, w, 4.231, .19);
  const mural = f.at(4.865, 1.762, d - .201, pi);
  mural.box(m.iron, 0, 0, 0, 7.532, 2.467, .042);
  for (const i of range(34)) {
    const h = 1.181 + .644 * Math.sin(.263 * i) + .339 * Math.sin(.615 * i);
    mural.box(i % 4 === 1 ? m.cool : i % 3 === 1 ? m.teal : m.gold,
      (i - 16.5) * .211, (h - 1.076) * .21, .037, .17, h, .031);
  }
}

function basin({ m }: Studio, f: Frame, width: number, length: number, depth: number) {
  // Light through the mullions alternates with the darker grout lines.
  // Bake the falloff into the same two UVs as the other interior finishes.
  const lining = new THREE.PlaneGeometry(width, length, Math.round(width * 2), Math.round(length * 2))
    .rotateX(-pi / 2);
  const { position, uv } = lining.attributes;
  for (let i = 0; i < position.count; ++i) {
    const x = position.getX(i) + width / 2, z = position.getZ(i) + length / 2;
    const fromWindow = .5 + .5 * Math.cos((z + .27 * x) * pi / moduleZ);
    const glow = .081 + .344 * fromWindow * fromWindow + .13 * Math.cos(x * 1.811 + .4 * z);
    uv.setXY(i, .566 + .365 * fromWindow, Math.max(.037, glow));
  }
  f.add(m.malachite, lining, width / 2, -depth, length / 2);
  f.box(m.grey, width / 2, -depth - .084, length / 2, width + .073, .163, length + .071);
  for (let z = 1; z < length; ++z) f.add(m.grey,
    new THREE.PlaneGeometry(width, .012).rotateX(-pi / 2), width / 2, -depth + .006, z);
  for (let x = 1; x < width; ++x) f.add(m.grey,
    new THREE.PlaneGeometry(.012, length).rotateX(-pi / 2), x, -depth + .005, length / 2);
  for (const s of hands) {
    f.box(m.malachite, width / 2 + s * (width / 2 + .034), -depth / 2 - .015, length / 2, .068, depth - .03, length);
    f.box(m.malachite, width / 2, -depth / 2 - .015, length / 2 + s * (length / 2 + .035), width, depth - .03, .07);
    for (let z = 1.4; z < length; z += 3) {
      f.box(m.cool, width / 2 + s * (width / 2 - .018), -.706, z, .049, .055, .449);
    }
    f.box(m.cool, width / 2, -.028, length / 2 + s * (length / 2 + .017), width + .047, .047, .036);
  }
  // A shared Shanghai reflection probe sees the real skyline. A low-relief
  // surface breaks its specular highlights, with a level line at the spill.
  const water = new THREE.PlaneGeometry(width, length, Math.ceil(width * 4), Math.ceil(length * 4)).rotateX(-pi / 2);
  const p = water.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const edge = Math.min(1, (width / 2 - Math.abs(x)) * 2, (length / 2 - Math.abs(z)) * 2);
    const waves = Math.sin(z * 6.47 + 2.9 * x + .8 * Math.cos(4.61 * x))
      + .63 * Math.cos(8.32 * x - z * 3.31 + .74 * Math.sin(4.94 * z))
      + .57 * Math.sin(10.51 * z + 2.61 * x + 2.08 * Math.sin(8.28 * x));
    p.setY(i, .0082 * waves * edge);
  }
  water.computeVertexNormals();
  f.add(m.pool, water, width / 2, -.018, length / 2);
}

function ladder({ m }: Studio, f: Frame) {
  for (const s of hands) {
    const z = .292 * s;
    f.pipe(m.silver, [[-.255, -.834, z], [-.255, .117, z], [-.209, .434, z], [.049, .654, z],
      [.304, .635, z], [.491, .364, z], [.482, 0, z]], .026, 20, 7);
    f.disc(m.silver, .482, .034, z, .061, .062, .094);
  }
  for (const h of [-.113, -.389, -.665]) f.box(m.silver, -.255, h, 0, .133, .038, .571);
}

function lounger({ m }: Studio, f: Frame) {
  // Bent ash legs and a continuous S-shaped mattress instead of a tilted box.
  const top: Plan = [[0, .277], [.182, .348], [.506, .432], [.726, .456], [.911, .432],
    [1.12, .384], [1.294, .39], [1.493, .469], [1.697, .634], [1.9, .831], [2.077, .943]];
  const cross = [...top, ...top.slice().reverse().map(([x, y]) => [x + .016, y - .099] as [number, number])];
  const shape = new THREE.Shape(cross.map(([x, y]) => new THREE.Vector2(x, y)));
  f.add(m.silk, new THREE.ExtrudeGeometry(shape, { depth: .704, bevelEnabled: false }), 0, 0, -.352);
  for (const s of hands) {
    const z = s * .334;
    f.pipe(m.teak, [[.018, .181, z], [.103, .044, z], [.537, .068, z],
      [1.113, .314, z], [1.477, .375, z], [2.099, .851, z]], .028, 13, 5);
    f.pipe(m.wood, [[.716, .346, z], [1.071, .279, z], [1.676, .039, z],
      [1.96, .063, z], [1.821, .62, z]], .029, 11, 5);
    f.pipe(m.wood, [[.632, .359, z + s * .047], [.771, .631, z + s * .047],
      [1.203, .636, z + s * .047], [1.665, .56, z + s * .047]], .023, 8, 5);
  }
  f.box(m.silk, 1.826, .841, 0, .342, .129, .535, .061, 0, .681);
}

function towelStack({ m }: Studio, f: Frame) {
  for (const [y, z] of [[.078, -.16], [.078, 0], [.078, .16], [.217, -.08], [.217, .08], [.356, 0]]) {
    f.add(m.silk, new THREE.CylinderGeometry(.079, .079, .35, 9).rotateZ(pi / 2), 0, y, z);
    f.add(m.rug, new THREE.TorusGeometry(.045, .005, 3, 7).rotateY(pi / 2), -.176, y, z);
  }
}
