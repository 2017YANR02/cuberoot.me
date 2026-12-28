import { localFace, roundedPlan, type Plan } from './space-shanghai-block';
import { arc, arcBays, bayU, both, office, pi, reveal, west, xEdge, zEdge,
  type Merchants } from './space-shanghai-merchants-tower-kit';
import type { Vec3 } from './space-state';

const ceiling = office + 2.856;
const mid = (ceiling + office) / 2;
const core = -9.639;

function officePlate({ m, box, slab, label, plant }: Merchants) {
  // Clip the entire west suite to the fluted outer wall. The glass in
  // this band of the tower is transparent instead of a lit office proxy.
  const outline: Plan = [[core, -19.229], [-22.842, -19.229], [-22.842, -reveal - .026]];
  for (let i = 0; i <= arcBays; i++) {
    const u = bayU(i);
    outline.push([.016 - arc(u), u]);
    if (i) {
      const a = bayU(i - 1);
      m.white.quad([-arc(a) + .052, office, a], [-arc(a) + .052, office + .471, a],
        [-arc(u) + .052, office + .471, u], [-arc(u) + .052, office, u]);
      m.steel.strut([-arc(a) + .082, office + .471, a], [-arc(u) + .082, office + .471, u], .085);
    }
  }
  outline.push([-22.842, reveal + .026], [-22.842, 19.229], [core, 19.229]);
  slab(m.floor, outline, office, .229);
  slab(m.white, outline, ceiling + .192, .192);
  box(m.oak, core, mid, 0, .143, 2.863, 38.451);
  box(m.ink, core - .073, office + .057, 0, .071, .114, 38.371);
  for (const s of both) {
    box(m.white, -18.413, mid, 6.471 * s, 8.929, 2.857, .224);
    box(m.white, -10.26, mid, 19.117 * s, 1.412, 2.854, .208);
    box(m.white, -22.721, office + .23, 12.795 * s, .181, .462, 12.907);
    box(m.white, -16.235, office + .232, s * 19.083, 13.234, .464, .203);
    for (const h of [.482, 1.133, 2.819]) {
      box(m.steel, -(xEdge - .151), office + h, s * 12.776, .116, .069, 12.824);
      box(m.steel, -16.231, office + h, s * (zEdge - .147), 13.175, .069, .118);
    }
    for (const d of [9.798, 16.985]) {
      box(m.white, -22.462, mid, s * d, .616, 2.854, .882);
      box(m.ink, -22.449, office + .057, s * d, .639, .119, .894);
    }
    box(m.ink, -9.774, office + 1.249, s * 1.776, .133, 2.49, 2.047);
    for (const j of both) box(m.steel, -9.852, office + 1.174, s * 1.776 + j * .444, .044, 2.338, .863);
    box(m.light, -9.852, office + 2.417, s * 1.776, .036, .054, .245);
    plant(-10.352, office, 3.515 * s, 1.079);
  }
  label(m.light, west, '33', [0, office + 1.693, 9.747], .684, .487);
  // Continuous circulation lane in front of the lifts.
  box(m.ink, -9.873, office + 1.194, 0, .118, .346, .147);
  box(m.gold, -9.94, office + 1.21, 0, .017, .061, .09);
}

function ceilingGrid({ m, box }: Merchants) {
  for (const s of both) {
    for (let j = 0; j <= 10; j++) box(m.steel, -16.222, ceiling - .012, s * (6.925 + 1.162 * j), 13.2, .021, .021);
    for (let i = 0; i <= 10; i++) box(m.steel, -22.353 + 1.235 * i, ceiling - .013, s * 12.85, .021, .022, 12.84);
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 4; j++) {
        const x = -21.735 + 2.47 * i, z = s * (8.672 + 2.325 * j);
        if (x < -16.91 && z < -9) continue;
        if ((i + 2 * j) % 5 === 1) {
          for (let k = -4; k <= 4; k++) box(m.ink, x, ceiling - .03, z + k * .062, .579, .012, .03);
        } else box(m.light, x, ceiling - .029, z, .608, .029, .581);
      }
    }
  }
  for (const d of [0, 2.456, -2.456, 4.912, -4.912])
    box(m.light, -12.257, ceiling - .019, d, 2.218, .036, .067);
}

function chair({ m, box }: Merchants, x: number, z: number, s: number, board: boolean) {
  const p = (dx: number, y: number, dz: number): Vec3 => [x + s * dx, office + y, z + dz];
  const rise = board ? .126 : 0;
  box(m.chair, x, office + .469 + rise, z, .486, .092, .498);
  const back = (t: number, y: number) => p(.218 + .054 * y - .026 * t * t, rise + .52 + .416 * y, t * .221);
  for (let i = -1; i < 1; i++) {
    const a = back(i, 0), b = back(i, 1), c = back(i + 1, 1), d = back(i + 1, 0);
    m.chair.quad(a, b, c, d);
    m.ink.strut(b, c, .037);
    m.ink.strut(a, d, .03);
  }
  for (const t of both) {
    m.ink.strut(back(t, 0), back(t, 1), .033);
    m.ink.strut(p(.114, .48 + rise, t * .235), p(.162, .68 + rise, t * .259), .032);
    m.ink.strut(p(.182, .68 + rise, t * .259), p(-.138, .68 + rise, t * .259), .036);
  }
  const frame = board ? m.steel : m.ink;
  frame.strut(p(0, .066, 0), p(0, .458 + rise, 0), .071);
  if (board) {
    const ring = Array.from({ length: 14 }, (_, i) =>
      p(.218 * Math.cos(i * pi / 7), .206, .218 * Math.sin(i * pi / 7)));
    frame.chain(ring, .021, 4, true);
    frame.strut(p(0, .206, -.218), p(0, .206, .218), .026);
  } else {
    // Cut-out headrests rise from the two outer corners of the mesh back.
    m.ink.chain([back(-.708, 1), p(.277, 1.03, -.169), p(.251, 1.139, -.103),
      p(.251, 1.139, .103), p(.277, 1.03, .169), back(.708, 1)], .039);
  }
  for (let i = 0; i < 5; i++) {
    const a = i * pi * .4, dx = .262 * Math.cos(a), dz = .262 * Math.sin(a);
    frame.strut(p(0, .141, 0), p(dx, .058, dz), .04);
    box(m.ink, x + s * dx, office + .044, z + dz, .069, .082, .046);
  }
}

function workstation(k: Merchants, x: number, z: number) {
  const { m, box, plant } = k;
  box(m.white, x, office + .74, z, 1.532, .062, 4.594);
  box(m.chair, x, office + .973, z, .047, .412, 4.49);
  for (const d of [-2.178, 0, 2.178]) box(m.steel, x, office + .359, z + d, 1.425, .72, .072);
  for (const s of both) {
    const u = x + .481 * s;
    box(m.white, u, office + .342, z - 1.926, .536, .676, .39);
    for (const y of [.208, .415, .621]) box(m.ink, u + s * .272, office + y, z - 1.926, .019, .019, .223);
    for (const i of [-1, 0, 1]) {
      const d = z + i * 1.471;
      chair(k, x + s * (1.148 + i * .068), d + s * i * .124, s, false);
      box(m.ink, x + s * .308, office + .916, d, .061, .292, .071);
      box(m.ink, x + s * .306, office + 1.157, d, .067, .413, .678);
      box(s * i === 1 ? m.blue : m.opaque, x + s * .343, office + 1.158, d, .011, .37, .63);
      box(m.chair, x + s * .611, office + .783, d, .137, .024, .434);
      box(m.ink, x + s * .591, office + .79, d - s * .313, .096, .039, .065);
      if (i === s) plant(x + s * .173, office + .771, d + .517, .271);
    }
  }
}

function boardroom(k: Merchants) {
  const { m, box, pane, cylinder, label, slab, plant } = k;
  const x = -19.65, z = -14.236, wall = -16.844;
  box(m.chair, x, mid, -9.551, 6.049, 2.843, .149);
  box(m.ink, x, office + 1.543, -9.677, 2.273, 1.337, .139);
  box(m.blue, x, office + 1.543, -9.752, 2.167, 1.21, .024);
  label(m.light, localFace(x, -9.77, pi), 'ATLAS', [0, office + 1.602, 0], 1.13, .257, .016);
  for (const [a, b] of [[-19.12, -13.395], [-11.718, -9.437]]) {
    pane(m.glass, west, a, b, office, ceiling, -wall);
    for (const u of [a, b, (a + b) / 2]) box(m.ink, wall, mid, u, .053, 2.847, .057);
    for (const h of [.038, 1.204, 2.807]) box(m.steel, wall, office + h, (a + b) / 2, .018, .062, b - a);
  }
  const points = roundedPlan(localFace(x, z, 0), .741, 2.563, 3.68, 24);
  slab(m.white, points, office + .934, .074);
  for (const s of both) {
    cylinder(m.steel, x, office + .435, z + s * 1.564, .182, .87, 12);
    for (const t of [-1.68, -.55, .55, 1.68]) {
      chair(k, x + s * 1.073, z + t, s, true);
      box(m.white, x + s * .477, office + .942, z + t, .227, .016, .317);
      box(m.ink, x + s * .457, office + .959, z + t + .12, .16, .018, .016);
    }
  }
  box(m.steel, x, office + .947, z, .159, .026, 2.236);
  plant(x, office + .934, z + 1.838, .247);
  plant(x, office + .934, z - 1.838, .247);
  for (const d of [-1.162, 1.162]) {
    const ring = (n: number, y: number): Vec3 => [
      x + .543 * Math.sin(n * pi / 12), y, z + d + .543 * Math.cos(n * pi / 12),
    ];
    for (let i = 0; i < 24; i++) {
      m.light.strut(ring(i, office + 2.203), ring(i + 1, office + 2.203), .045);
      if (i % 8 === 0) m.ink.strut(ring(i, office + 2.203), ring(i, ceiling), .011);
    }
  }
}

function baySeats({ m, box, plant, cylinder }: Merchants) {
  for (const s of both) {
    const z = s * 4.19;
    box(m.oak, -13.995, office + .379, z, .782, .749, 2.144);
    box(m.leather, -13.627, office + .363, z, .981, .621, 2.106);
    box(m.leather, -13.998, office + .738, z, .232, .629, 2.11);
    cylinder(m.ink, -12.513, office + .285, z, .076, .571);
    cylinder(m.cream, -12.513, office + .587, z, .49, .067, 18);
    plant(-13.525, office, s * 5.731, .893);
    box(m.white, -19.601, office + .394, s * 7.077, 4.234, .788, .708);
    box(m.oak, -19.601, office + .806, s * 7.077, 4.313, .046, .742);
    box(m.steel, -19.606, office + 1.651, s * 6.616, 3.197, 1.121, .049);
    box(m.white, -19.606, office + 1.651, s * 6.647, 3.127, 1.048, .021);
  }
}

export function officeSuite(k: Merchants) {
  officePlate(k);
  ceilingGrid(k);
  workstation(k, -13.217, -14.642);
  workstation(k, -13.531, 13.916);
  workstation(k, -19.307, 13.916);
  boardroom(k);
  baySeats(k);
}
