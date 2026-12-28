import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Members } from './space-shanghai-tower-members';
import { localFace, onFace, type Face } from './space-shanghai-block';
import { officeFloor as y, pi, signs, type Kit } from './space-shanghai-bund-centre-kit';
import type { Vec3 } from './space-state';

// The 42F drawing has a transverse seven-car hall with four cars on
// the north side and three opposite. Fit-out follows the owner's photos.
function highRiseCore(k: Kit) {
  const { m, box, sign } = k;
  for (const s of signs) {
    box(m.linen, 3.17, y + 1.35, s * 7.95, 15.532, 2.701, 12.392);
    box(m.white, -7.797, y + 1.348, s * 13.921, 6.354, 2.712, .44);
    box(m.linen, -10.74, y + 1.35, s * 12.31, .456, 2.703, 2.853);
    box(m.linen, -10.873, y + 1.344, s * 3.073, .205, 2.715, 2.614);
    box(m.gold, 10.974, y + 1.35, s * 2.328, .108, 2.706, 1.097);
    box(m.wood, 10.986, y + 1.348, s * 10.43, .106, 2.71, 7.348);
    const count = s < 0 ? 4 : 3;
    for (let i = 0; i < count; i++) {
      const x = -.089 + i * 3.025;
      box(m.bronze, x, y + 1.14, s * 1.692, 1.909, 2.298, .18);
      for (const t of signs) box(m.steel, x + .382 * t, y + 1.068, s * 1.576, .754, 2.14, .059);
      box(m.ink, x, y + 2.416, s * 1.73, .551, .121, .095);
      box(m.lamp, x, y + 2.416, s * 1.676, .171, .041, .026);
      box(m.bronze, x + 1.178, y + 1.07, s * 1.708, .102, .403, .103);
    }
    box(m.lamp, 3.143, y + 2.684, s * 1.353, 15.5, .046, .077);
  }
  sign(m.ink, localFace(11.045, 2.381, -pi / 2), '42', [0, y + 1.644, 0], .62, .391);
  box(m.white, -4.458, y + 1.346, -6.37, .372, 2.71, 9.26);
  // Two wider service lifts in the return, separate from the seven cars
  // opening onto the main corridor.
  for (const z of [-6.264, 5.976]) {
    const s = Math.sign(z), x = -7.558;
    box(m.wood, -7.493, y + 1.35, z, 6.94, 2.702, .188);
    box(m.sash, x, y + 1.173, z - s * .145, 2.217, 2.346, .141);
    for (const dir of signs) {
      box(m.steel, x + dir * .463, y + 1.115, z - s * .232, .908, 2.235, .064);
      box(m.gold, x + dir * 1.054, y + 1.168, z - s * .219, .061, 2.351, .041);
    }
    box(m.ink, x + 1.276, y + 1.218, z - s * .11, .174, .439, .08);
    box(m.lamp, x + 1.276, y + 1.233, z - s * .153, .089, .087, .021);
    box(m.lamp, x, y + 2.587, z - s * .119, 2.608, .044, .092);
  }
}

// Profiles are in the chair's local frame. A single bent back joins the
// seat and the arms, and the feet radiate from the seat post.
function chair(k: Kit, f: Face, seat: Members, club = false) {
  const { m, rect } = k;
  const r = club ? .4 : .278, t = y + .413;
  const base: Vec3 = f(0, y + .099, 0);
  m.sash.strut(base, f(0, t, 0), .061, 6);
  for (let i = 0; i < 4; i++) {
    const a = i * pi / 2 + .51;
    m.ink.strut(base, f(r * Math.cos(a), y + .025, r * Math.sin(a)), .048);
  }
  if (club) {
    onFace(k.g, f, new RoundedBoxGeometry(.782, .19, .731, 1, .069).translate(0, t, 0), seat.material);
  } else rect(seat, f, 0, t, 0, 2 * r, .094, r * 1.83);
  const top = club ? .432 : .592;
  for (const s of signs) {
    const x = s * (r - .024);
    if (club) {
      onFace(k.g, f, new RoundedBoxGeometry(.113, .32, .717, 1, .041).translate(x, t + .122, -.037), seat.material);
    } else {
      m.sash.strut(f(x, t, -.074), f(x, t + .219, -.114), .036);
      rect(m.ink, f, x, t + .226, -.023, .046, .042, .281);
    }
  }
  // A continuous shell wraps around the back. End grain is visible on
  // the top rather than an open sheet when looking down from the aisle.
  const edge = (i: number, high: boolean, depth: number) => {
    const a = i * (club ? .446 : .224);
    return f((club ? .474 : .612) * Math.sin(a), t + (high ? top : .019),
      -r * .925 + (1 - Math.cos(a)) * r - (high ? .098 : 0) + depth);
  };
  const d = club ? .104 : .038;
  for (let i = -2; i < 2; i++) {
    seat.quad(edge(i, false, d), edge(i + 1, false, d), edge(i + 1, true, d), edge(i, true, d));
    seat.quad(edge(i, true, 0), edge(i + 1, true, 0), edge(i + 1, false, 0), edge(i, false, 0));
    seat.quad(edge(i, true, d), edge(i + 1, true, d), edge(i + 1, true, 0), edge(i, true, 0));
  }
  for (const s of signs) {
    const a = s < 0 ? 0 : d, b = d - a;
    seat.quad(edge(2 * s, false, a), edge(2 * s, false, b), edge(2 * s, true, b), edge(2 * s, true, a));
  }
}

function workbench(k: Kit, x: number, z: number, n: number) {
  const { box, drum, m, sheet } = k;
  const pitch = 1.638, depth = n * pitch, length = depth / 2;
  box(m.white, x, y + .727, z, 1.641, .069, depth);
  box(m.linen, x, y + .982, z, .043, .453, depth - .133);
  for (const s of signs) {
    box(m.white, x, y + .346, z + s * (length - .143), 1.519, .699, .093);
    for (let i = 0; i < n; i++) {
      const u = x + .405 * s, a = z + (i + .5) * pitch - length;
      const monitor = x + s * .175;
      box(m.white, u, y + .322, a - .582, .656, .642, .401);
      for (const h of [.21, .411]) box(m.sash, u + s * .329, y + h, a - .582, .014, .013, .38);
      box(m.carpet, u + s * .069, y + .767, a, .545, .012, .652);
      box(m.ink, monitor, y + 1.136, a + .034, .041, .362, .592);
      box(m.steel, monitor, y + .868, a + .034, .054, .21, .084);
      if ((i + s + n) % 3) {
        const f = localFace(monitor, a + .034, -s * pi / 2);
        sheet(m.sash, f, -.271, .271, y + .982, y + 1.293, .022);
        sheet(m.azure, f, -.271, .271, y + 1.263, y + 1.293, .024);
        sheet(m.linen, f, -.239, -.051, y + 1.011, y + 1.235, .025);
        for (let j = 0; j < 4; j++) {
          const low = y + 1.02 + j * .057;
          sheet(j === 2 ? m.gold : m.white, f, -.016, .204 - j * .037, low, low + .011, .026);
        }
      }
      if ((i + s + 1) % 3 === 0) {
        const cx = u + s * .102, cz = a - .48;
        drum(m.white, cx, y + .826, cz, .053, .131, .039, 8);
        drum(m.wood, cx, y + .892, cz, .044, .006, .044, 8);
        m.white.chain([[cx, y + .804, cz - .04], [cx, y + .795, cz - .078],
          [cx, y + .859, cz - .085], [cx, y + .874, cz - .043]], .012);
      } else {
        box(i % 2 ? m.leather : m.azure, u, y + .776, a - .483, .293, .032, .211, .141);
        box(m.white, u, y + .795, a - .483, .278, .018, .201, .141);
      }
      box(m.sash, u + s * .175, y + .79, a, .162, .034, .413);
      box(m.black, u + s * .162, y + .801, a + .265, .113, .051, .059);
      const turn = s * (pi / 2 + .054 * Math.sin(i * 3 + z));
      chair(k, localFace(x + 1.117 * s, a + .039, turn), m.ink);
    }
  }
}

function partition(k: Kit, f: Face, start: number, end: number, count: number) {
  const { sheet, m } = k;
  sheet(m.glass, f, start, end, y, y + 2.7, 0);
  for (let i = 0; i <= count; i++) {
    const u = start + (end - start) * i / count;
    m.black.strut(f(u, y, 0), f(u, y + 2.7, 0), .061);
  }
  for (const h of [.043, 2.654]) m.wood.strut(f(start, y + h, 0), f(end, y + h, 0), .09);
}

function boardroom(k: Kit) {
  const { m, box, plant } = k;
  const x = 18.749, z = 15.888;
  partition(k, localFace(0, 8.864, 0), 14.322, 26.614, 6);
  partition(k, localFace(12.855, 0, pi / 2), 8.902, 21.43, 6);
  box(m.wood, x, y + .722, z, 1.651, .082, 5.976);
  for (const s of signs) {
    box(m.black, x, y + .356, z + s * 2.111, 1.251, .711, .311);
    for (let i = 0; i < 4; i++) {
      const a = z - 1.916 + 1.284 * i;
      chair(k, localFace(x + s * 1.339, a, s * pi / 2), m.black);
      box(m.linen, x + .447 * s, y + .772, a, .313, .018, .25);
      box(m.ink, x + .441 * s, y + .792, a + .093, .224, .018, .015);
    }
  }
  box(m.wood, x, y + 1.346, 21.594, 7.959, 2.714, .303);
  box(m.ink, x, y + 1.532, 21.402, 2.675, 1.421, .092);
  box(m.azure, x, y + 1.544, 21.349, 2.552, 1.316, .029);
  for (let i = -3; i <= 3; i++) {
    const h = .19 + .44 * Math.abs(Math.sin(.64 * i + 1.745));
    box(m.white, x + i * .254, y + 1.082 + h * .5, 21.328, .145, h, .02);
  }
  plant(21.636, y, 20.826, 1.394);
  for (const s of signs) {
    m.ink.strut([x, y + 2.066, z + s * 1.91], [x, y + 2.699, z + s * 1.91], .015);
    box(m.bronze, x + s * .169, y + 2.079, z, .076, .14, 4.231);
    box(m.lamp, x + s * .169, y + 2.012, z, .068, .031, 4.19);
  }
  box(m.bronze, x, y + 2.088, z, .34, .042, 3.855);
}

function lounge(k: Kit) {
  const { g, m, box, drum, plant } = k;
  // Paired cream settees share a wood back. The river-facing end has
  // caramel seats, stone disk tables and two smaller blue seating bays.
  box(m.marble, 18.237, y + .003, 0, 13.98, .019, 16.46);
  box(m.linen, 17.083, y + .021, 0, 6.808, .022, 8.622);
  box(m.wood, 16.146, y + .269, 0, 1.899, .481, 3.325);
  g.add(new RoundedBoxGeometry(.351, .728, 3.261, 1, .112), m.white.material, [16.146, y + .687, 0]);
  for (const s of signs) {
    for (let i = -1; i <= 1; i++) {
      g.add(new RoundedBoxGeometry(.793, .181, 1.063, 1, .063), m.white.material,
        [16.146 + .566 * s, y + .56, 1.077 * i]);
    }
    for (const j of signs) {
      g.add(new RoundedBoxGeometry(.254, .453, .584, 2, .108).rotateZ(.263 * s).rotateX(.193 * j),
        (s === j ? m.leather : m.linen).material, [16.146 + .315 * s, y + .841, .897 * j]);
    }
    const d = s * 2.429;
    chair(k, localFace(18.418, d, s * 2.427), m.leather, true);
    chair(k, localFace(20.163, d * .981, s * 2.579), m.linen, true);
    g.add(new RoundedBoxGeometry(.694, .432, 1.219, 1, .063), m.leather.material, [16.136, y + .244, s * 3.172]);
    for (const t of [-1, 0, 1]) box(m.bronze, 16.136, y + .461, s * 3.172 + .301 * t, .66, .015, .012);
    drum(m.black, 22.953, y + .237, 3.947 * s, .223, .439, .225);
    drum(m.white, 22.953, y + .489, 3.947 * s, .548, .071, .539, 16);
    chair(k, localFace(22.848, s * 4.934, s * 3.013), m.leather, true);
    chair(k, localFace(22.828, s * 2.892, .14 * s), m.white, true);
    plant(24.04, y, s * 6.41, 1.429);
  }
  drum(m.wood, 18.763, y + .242, 0, .31, .426, .346, 16);
  drum(m.white, 18.763, y + .471, 0, .728, .085, .732, 22);
  drum(m.gold, 18.763, y + .68, 0, .138, .343, .106);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4, r = .224 - .012 * i, h = .917 + .026 * i;
    const p: Vec3 = [18.763 + Math.cos(a) * r, y + h, r * Math.sin(a)];
    m.leaf.strut([18.763, y + .783, 0], p, .013);
    g.add(new THREE.IcosahedronGeometry(.088), [m.amber, m.gold, m.white][i % 3].material, p);
  }
  const bx = 17.578;
  box(m.wood, bx, y + .533, -6.203, 5.118, 1.029, .772);
  box(m.black, bx, y + 1.083, -6.215, 5.396, .091, 1.09);
  box(m.wood, bx, y + 1.31, -8.044, 6.722, 2.706, .322);
  for (const h of [.99, 1.68, 2.221]) {
    box(m.gold, bx, y + h, -7.739, 5.982, .076, .384);
    box(m.lamp, bx, y + h - .039, -7.6, 5.903, .018, .041);
  }
  for (let i = 0; i < 11; i++) {
    const x = bx + (i - 5) * .421;
    drum(i % 3 ? m.jade : m.amber, x, y + 1.864, -7.711, .058, .293, .066, 6);
    drum(m.gold, x, y + 2.043, -7.711, .036, .084, .042, 6);
  }
  for (let i = -2; i <= 2; i++) {
    const x = bx + i * .914;
    drum(m.black, x, y + .081, -5.173, .212, .071, .247, 8);
    m.steel.strut([x, y + .108, -5.173], [x, y + .796, -5.173], .087);
    drum(m.leather, x, y + .804, -5.173, .249, .111, .227, 10);
    for (const s of signs) m.lamp.strut([x - .421, y + 2.234 + s * .158, -6.217],
      [x + .421, y + 2.234 - s * .158, -6.217], .043);
    m.gold.strut([x, y + 2.234, -6.217], [x, y + 2.7, -6.217], .019);
  }
}

function fixtures(k: Kit) {
  const { box, m } = k;
  // The false ceiling sits 2.70 m above the finished floor. Restrict
  // joints and lights to the building's net span at the diagonal corners.
  const ceiling = y + 2.685;
  for (let i = -14; i <= 14; i++) {
    const d = i * 1.61;
    const r = Math.abs(i) === 14 ? 22.391 : 24.06;
    m.linen.strut([-r, ceiling, d], [r, ceiling, d], .016);
    m.linen.strut([d, ceiling - .008, -r], [d, ceiling - .008, r], .015);
  }
  for (let i = -7; i <= 7; i++) {
    for (let j = -5; j <= 5; j++) {
      const x = 3.22 * i, z = 4.63 * j;
      if (Math.abs(x) < 11.04 && Math.abs(z) < 14.147 || x > 12.02 && z > -8.81 || Math.abs(i) + Math.abs(j) > 11) continue;
      m.lamp.quad([x - .601, ceiling - .022, z - .214], [x + .601, ceiling - .022, z - .214],
        [x + .601, ceiling - .022, z + .214], [x - .601, ceiling - .022, z + .214]);
    }
  }
  for (const x of [12.115, 21.584]) box(m.lamp, x, y + 2.669, 0, .084, .041, 16.19);
  for (const z of [-9.193, 9.193, 14.14, 18.99]) box(m.lamp, 18.626, y + 2.667, z, 10.63, .054, .147);
}

export function office(k: Kit) {
  const { m, box, plant } = k;
  highRiseCore(k);
  fixtures(k);
  boardroom(k);
  lounge(k);
  // River view team area with glass meeting screens and a quiet corner.
  workbench(k, 18.496, -15.948, 4);
  partition(k, localFace(0, -8.675, 0), 14.79, 24.34, 5);
  partition(k, localFace(14.319, 0, pi / 2), -23.967, -17.668, 3);
  box(m.wood, 11.462, y + .731, -21.687, 2.881, .093, .923);
  for (const s of signs) box(m.wood, 11.462 + s * 1.248, y + .356, -21.687, .106, .712, .811);
  chair(k, localFace(11.512, -22.673, 0), m.ink);
  plant(22.331, y, -21.174, 1.517);
  for (const s of signs) {
    workbench(k, -18.779, s * 14.21, 3);
    partition(k, localFace(-13.23, 0, pi / 2), s > 0 ? 10.965 : -20.279, s > 0 ? 20.279 : -10.965, 4);
    box(m.wood, 0, y + .744, s * 19.651, 9.515, .1, 1.233);
    for (const u of [-3.314, 0, 3.314]) {
      box(m.white, u, y + .351, s * 19.651, .122, .706, 1.17);
      chair(k, localFace(u, s * 20.757, s > 0 ? pi : 0), m.black);
    }
    plant(-22.12, y, s * 21.421, 1.483);
    plant(7.08, y, s * 18.823, 1.413);
    box(m.linen, -20.161, y + .29, s * 1.33, 3.109, .569, .77);
    box(m.leather, -20.161, y + .846, s * 1.635, 3.109, .677, .265);
  }
  box(m.wood, -20.161, y + .197, 0, 2.519, .385, .774);
}
