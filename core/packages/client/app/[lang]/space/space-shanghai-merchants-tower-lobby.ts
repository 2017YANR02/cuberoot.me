import { localFace } from './space-shanghai-block';
import { base } from './space-shanghai-merchants-tower-facade';
import { both, gallery, hall, pi, south, west, xEdge, zEdge, type Merchants } from './space-shanghai-merchants-tower-kit';
import type { Vec3 } from './space-state';

const deck = -11.786, ceiling = base - .435;
const escalatorAxis = -11.703;

function finishes({ m, box, cylinder, plant }: Merchants) {
  box(m.stone, 0, .35, 0, xEdge * 2, .7, zEdge * 2);
  box(m.cream, 0, (hall + .7) / 2, 0, xEdge * 2, hall - .7, zEdge * 2);
  box(m.white, 0, (base + ceiling) / 2, 0, xEdge * 2 - .074, base - ceiling, zEdge * 2 - .074);
  for (const s of both) {
    for (const z of [2.842, 7.637, 12.433, 17.229]) {
      box(m.black, -15.521, hall + .004, z * s, 6.157, .008, .087);
    }
    for (const x of [-18.597, -12.444]) box(m.black, x, hall + .005, 8.574 * s, .077, .01, 10.971);
    cylinder(m.white, -20.648, (hall + ceiling) / 2, s * 7.942, .654, ceiling - hall, 24);
    for (const y of [.957, 3.475, 5.971])
      cylinder(m.steel, -20.648, y, s * 7.942, .662, y < 1 ? .119 : .03, 24);
    // Leave the outer side of the north column free for the approach
    // across the foot of the escalators.
    plant(-19.982, hall, s * 7.24, 1.151);
    if (s > 0) plant(-19.982, hall, 8.713, 1.151);
  }

  // Dark recessed light tracks in the double-height entrance, in front
  // of the upper white fascia and the gallery's clear guard.
  for (let j = -5; j <= 5; j++) {
    const z = j * 3.036;
    box(m.ink, -15.827, ceiling - .006, z, 10.23, .035, .138);
    for (const x of [-19.63, -16.046, -12.461]) {
      for (const s of both) cylinder(m.light, x + s * .099, ceiling - .035, z, .055, .033, 8);
    }
  }
  for (const z of [-16.4, 16.4]) {
    for (let i = 0; i < 6; i++) box(m.ink, -15.2, ceiling - .012, z + i * .046, 3.626, .024, .022);
  }
}

function mezzanine(k: Merchants) {
  const { box, m, pane, cylinder, plant } = k;
  const top = gallery + 1.143;
  box(m.white, (xEdge + deck) / 2, gallery - .192, 0, xEdge - deck - .06, .384, 38.113);
  box(m.steel, deck + .021, gallery - .339, 0, .099, .049, 37.96);
  for (const [a, b] of [[-18.972, escalatorAxis - 1.668], [escalatorAxis + 1.656, 18.976]]) {
    const z = (a + b) / 2;
    box(m.white, deck - .022, gallery - .119, z, .13, .604, b - a);
    pane(m.glass, west, a, b, gallery + .121, top, -deck - .075);
    box(m.steel, deck + .075, top, z, .08, .061, b - a);
    for (let i = a + .101; i < b; i += .278)
      box(m.stone, deck - .098, gallery - .103, i, .038, .469, .06);
    for (let i = a; i < b; i += 1.474)
      box(m.steel, deck + .072, gallery + .617, i, .049, 1.041, .049);
  }
  // A shaded shopfront closes the back of the landing. The reading niche
  // is accessible directly from the top of the escalators.
  for (const [a, b] of [[-18.993, -14.51], [-7.362, 18.993]]) {
    pane(m.shop, west, a, b, gallery, ceiling, 7.996);
    box(m.black, -6.82, (gallery + ceiling) / 2, (a + b) / 2, .18, ceiling - gallery, b - a);
    box(m.light, -7.49, ceiling - .148, (a + b) / 2, .056, .041, b - a);
    box(m.grey, -7.691, gallery + .174, (a + b) / 2, .444, .348, b - a);
    for (let z = a; z <= b; z += 1.43) box(m.ink, -8, (gallery + ceiling) / 2, z, .107, ceiling - gallery, .051);
  }
  for (let i = -5; i <= 5; i++) box(m.light, -9.813, ceiling - .021, i * 3.458, .151, .049, 1.242);
  for (const z of [-14.58, -7.312]) box(m.oak, -5.39, (gallery + ceiling) / 2, z, 5.571, ceiling - gallery, .159);
  box(m.oak, -2.557, (gallery + ceiling) / 2, -10.947, .185, ceiling - gallery, 7.416);
  box(m.leather, -3.506, gallery + .298, -10.922, 1.174, .56, 6.201);
  box(m.leather, -2.971, gallery + .747, -10.922, .277, .945, 6.204);
  for (const z of [-12.688, -9.265]) {
    cylinder(m.ink, -4.934, gallery + .364, z, .101, .727, 8);
    cylinder(m.oak, -4.934, gallery + .738, z, .711, .071, 20);
    cylinder(m.light, -4.934, ceiling - .052, z, .439, .118, 16);
  }
  plant(-7.471, gallery, -13.904);
  plant(-7.471, gallery, -7.958);
}

function escalators({ m, box }: Merchants) {
  const near = -19.323, count = 22, rise = (gallery - hall) / count;
  const run = (deck + .03 - near) / count;
  const z = escalatorAxis;
  for (let i = 0; i < count; i++) {
    const x = near + run * i, y = hall + (i + 1) * rise;
    box(m.grey, x + run / 2, y - rise * .501, z, run, rise * 1.002, 3.062);
    box(m.gold, x + .032, y + .004, z, .057, .009, 3.044);
  }
  for (const d of [-1.537, 0, 1.537]) {
    const p = (t: number, h: number): Vec3 =>
      [near + t * (deck - near), hall + t * (gallery - hall) + h, z + d];
    m.glass.quad(p(0, .073), p(1, .073), p(1, .946), p(0, .946));
    m.steel.strut(p(0, .098), p(1, .098), .165);
    m.ink.strut(p(0, .979), p(1, .979), .084, 6);
    for (const t of [0, 1]) {
      m.steel.strut(p(t, .05), p(t, .989), .074);
      m.ink.strut(p(t, .975), [p(t, 0)[0] + (t ? .547 : -.547), p(t, .975)[1], z + d], .084, 6);
    }
    if (d) {
      const [x] = p(0, 0);
      const side = d > 0 ? 1 : -1;
      const low = [x, hall, z + d] as Vec3, foot = [deck, hall, z + d] as Vec3;
      const end = p(1, .05);
      m.silver.triangle(low, side > 0 ? foot : end, side > 0 ? end : foot);
    }
  }
  // Service door under the landing. Close the rear plant zone along the
  // west escape corridor without a wall across the escalator head.
  const low = gallery - .384;
  box(m.cream, -9.883, (hall + low) / 2, -13.587, .258, low - hall, 11.216);
  box(m.ink, -10.024, hall + 1.224, -14.36, .093, 2.448, 2.176);
  for (const s of both) {
    box(m.oak, -10.089, hall + 1.187, -14.36 + .503 * s, .067, 2.353, .969);
    box(m.steel, -10.149, hall + 1.195, -14.36 + .135 * s, .054, .573, .052);
  }
  for (const z of [-8.949, -13.187, -17.425]) box(m.light, -10.756, low - .026, z, .177, .055, 2.617);
  box(m.oak, -11.966, ceiling - 1.825, -7.479, .417, 3.65, 2.247);
  box(m.gold, -12.177, ceiling - .919, -7.96, .022, 1.844, .026);
  box(m.oak, -16.13, hall + .194, -17.851, 5.723, .388, .799);
  for (const i of [-1, 0, 1]) {
    const x = -16.13 + 1.873 * i;
    box(m.chair, x, hall + .432, -17.851, 1.847, .134, .762);
    box(m.chair, x, hall + .706, -18.168, 1.847, .654, .157);
  }
}

function lifts({ m, box, plant }: Merchants) {
  const h = gallery - hall - .387, mid = hall + h / 2;
  for (const s of both) {
    box(m.black, -.873, mid, s * 5.107, 19.713, h, 6.077);
    box(m.steel, -.873, hall + .073, s * 2.048, 19.714, .144, .089);
    for (let i = 0; i < 4; i++) {
      const x = -8.735 + 4.702 * i;
      box(m.ink, x, hall + 1.362, s * 2.035, 2.068, 2.72, .132);
      for (const j of both) {
        box(m.steel, x + j * .449, hall + 1.254, s * 1.969, .873, 2.475, .042);
        box(m.gold, x + j * .984, hall + 1.318, s * 1.923, .065, 2.629, .079);
      }
      box(m.light, x, hall + 2.611, s * 1.953, .376, .068, .034);
      box(m.steel, x + 1.378, hall + 1.193, s * 2.044, .168, .379, .061);
      for (const d of [-.067, .067]) box(m.blue, x + 1.378, hall + 1.193 + d, s * 2.011, .067, .053, .018);
      box(m.light, x, gallery - .39, s * 1.492, 2.1, .053, .097);
    }
  }
  box(m.black, 9, mid, 0, .183, h, 4.33);
  box(m.ink, -1.069, gallery - .397, 0, 19.53, .036, .257);
  for (let i = 0; i < 9; i++) box(m.light, -9.509 + i * 2.156, gallery - .423, 0, .327, .048, .178);
  for (const z of [-1.782, -.631, .631, 1.782]) {
    box(m.steel, -11.514, hall + .495, z, 1.3, .974, .161);
    box(m.ink, -11.514, hall + .989, z, 1.327, .067, .179);
    box(m.blue, -12.176, hall + .855, z, .027, .153, .103);
    box(m.glass, -11.394, hall + .576, z + Math.sign(z) * .101, .694, .726, .015);
  }
  plant(7.964, hall, -1.36);
  plant(7.964, hall, 1.36);
}

function desk({ m, box, plant, pane, label }: Merchants) {
  const z = -4.78;
  box(m.light, -11.914, hall + .061, z, .971, .114, 3.38);
  box(m.black, -11.914, hall + .527, z, 1.117, .862, 3.629);
  box(m.cream, -11.912, hall + .959, z, 1.143, .051, 3.681);
  box(m.ink, -11.906, hall + 1.031, z, .195, .132, .237);
  box(m.ink, -11.906, hall + 1.227, z, .075, .36, .605);
  plant(-11.814, hall + .987, -6.112, .337);
  // Direction panel, lift symbol and frame in front of the stone return.
  const centre = 4.719;
  box(m.ink, -10.776, hall + 1.499, centre, .117, 1.281, 2.12);
  box(m.blue, -10.844, hall + 1.499, centre, .024, 1.197, 2.037);
  const p = (u: number, h: number) => west(centre + u, hall + 1.499 + h, 10.882);
  m.light.chain([p(-.48, .21), p(-.712, 0), p(-.48, -.21)], .052);
  m.light.strut(p(-.713, 0), p(-.093, 0), .052);
  m.light.chain([p(.113, .173), p(.113, -.356), p(.679, -.356), p(.679, .173)], .041, 4, true);
  m.light.strut(p(.396, -.356), p(.396, .17), .021);
  for (const s of both) {
    const u = .396 - s * .15;
    m.light.chain([p(u - .083, .329 - s * .053), p(u, .329 + s * .053), p(u + .083, .329 - s * .053)], .039);
  }
  label(m.steel, west, '1', [0, hall + 1.92, -8.906], .381, .536);
  // The lobby photograph has reflected daylight and sparse mineral
  // seams in the dark counter and in the large panels behind it.
  for (const s of both) pane(m.shop, west, s * 2.117, s * 8.107, hall, 4.128, 10.754);
  const vein = (u: number, high: number, depth: number, seed: number, width: number) => {
    const line = Array.from({ length: 7 }, (_, i) =>
      west(u + (i * .106 + .071 * Math.sin(seed + i * 2.255)) * high,
        hall + .131 + (i / 6 + .034 * Math.cos(seed - i * .783)) * high, depth));
    m.steel.chain(line, width);
    const [x, y, d] = line[3];
    m.steel.chain([line[3], [x, y + .115 * high, d - .123 * high], [x, y + .313 * high, d - .156 * high]], width * .683);
  };
  for (const [i, u] of [-1.68, -1.194, -.696, .068, .319, .942].entries()) vein(z + u, .772, 12.477, i * 1.44, .009);
  for (const [i, u] of [-7.82, -6.631, -5.127, 2.348, 5.991].entries()) vein(u, 2.948, 10.739, i * 4.113, .007);
  pane(m.glass, west, -6.218, -3.313, hall + .994, hall + 1.143, 12.383);
}

function pendant({ m, cylinder, oval }: Merchants) {
  const x = -16.117, z = 10.91;
  for (let i = 0; i < 3; i++) {
    const r = 1.421 - .421 * i, y = 6.617 - i * .812;
    const p = (a: number, h: number): Vec3 => [x + r * Math.cos(a), h, z + r * Math.sin(a)];
    for (let j = 0; j < 28; j++)
      m.gold.strut(p(pi * j / 14, y), p(pi * (j + 1) / 14, y), .033);
    const n = 14 - i * 4;
    for (let j = 0; j < n; j++) {
      const a = j * pi * 2 / n + i * .39;
      const [u, , d] = p(a, y);
      const low = y - .121 - .17 * Math.abs(Math.sin(j * 2.49));
      cylinder(m.gold, u, (ceiling + low) / 2, d, .012, ceiling - low, 5);
      oval(m.light, u, low, d, .112);
    }
  }
}

function kiosk(k: Merchants) {
  const { m, box, label } = k;
  const back = 16.384;
  box(m.oak, -16.514, (hall + ceiling) / 2, back, 10.723, ceiling - hall, .316);
  box(m.oak, -22.227, (hall + ceiling) / 2, back, .758, ceiling - hall, .316);
  box(m.oak, -11.032, (hall + 4.145) / 2, 12.176, .262, 4.145 - hall, 8.45);
  box(m.ink, -11.044, hall + .061, 12.176, .287, .122, 8.443);
  for (let i = 0; i < 44; i++) box(m.gold, -21.562 + .235 * i, (hall + ceiling) / 2, back - .21, .081, ceiling - hall, .129);
  box(m.ink, -16.639, hall + 1.638, 16.04, 8.58, 3.27, .38);
  for (let i = 0; i < 4; i++) {
    const x = -19.591 + i * 1.973;
    box(m.white, x, hall + 1.328, 15.8, 1.858, 2.617, .2);
    box(m.opaque, x, hall + 1.374, 15.654, 1.78, 2.389, .167);
    for (let j = 0; j < 4; j++) {
      const y = hall + .416 + j * .493;
      box(m.light, x, y, 15.539, 1.731, .061, .297);
      for (let n = 0; n < 5; n++)
        box([m.red, m.gold, m.shoot, m.white, m.blue][(n + j + i) % 5],
          x - .637 + .314 * n, y + .176, 15.474, .201, .286, .119);
    }
  }
  box(m.ink, -13.151, hall + .545, 11.39, 2.307, 1.089, 1.104);
  box(m.steel, -13.151, hall + 1.091, 11.39, 2.364, .081, 1.133);
  box(m.oak, -12.594, hall + 1.497, 11.409, .638, .733, .752);
  box(m.blue, -12.594, hall + 1.562, 11.019, .502, .291, .028);
  box(m.blue, -13.338, hall + 2.934, 12.658, 2.934, .536, .19);
  for (const s of both) box(m.ink, -13.338 + s * 1.209, 5.728, 12.658, .031, 3.358, .033);
  label(m.light, localFace(-13.338, 12.55, pi), 'LAWSON', [0, hall + 2.946, 0], 2.407, .345, .048);
  pendant(k);
}

function branch({ m, box, cylinder, plant, label }: Merchants) {
  box(m.white, 0, 2.526, 8.356, 21.614, 3.27, .327);
  for (const s of both) box(m.stone, 10.511 * s, 2.529, 13.852, .482, 3.284, 10.96);
  for (const [i, x] of [-7, -2.33, 2.33, 7].entries()) {
    box(m.light, x, 4.132, 13.432, .212, .05, 8.446);
    box(m.ink, x, hall + 1.96, 11.305, 4.474, .671, .159);
    box(m.red, x, hall + 1.96, 11.402, 4.361, .561, .068);
    label(m.light, south, String(i + 1), [x, hall + 1.96, 11.441], .242, .347, .018);
    box(m.oak, x, hall + .495, 11.211, 4.595, .99, .672);
    box(m.cream, x, hall + 1.02, 11.211, 4.622, .085, .743);
    for (const s of both) {
      box(m.steel, x + s * 1.81, hall + 1.541, 11.231, .051, 1.081, .054);
      box(m.glass, x + s * 1.199, hall + 1.382, 11.239, 1.191, .63, .017);
    }
    box(m.ink, x, hall + 1.331, 11.163, .681, .382, .082);
    box(m.ink, x, hall + 1.152, 11.171, .084, .227, .067);
    cylinder(m.steel, x, hall + .198, 12.699, .074, .396, 8);
    cylinder(m.chair, x, hall + .43, 12.699, .313, .116, 14);
  }
  for (const s of both) {
    box(m.chair, s * 5.046, hall + .331, 15.171, 3.871, .476, .703);
    box(m.chair, s * 5.046, hall + .665, 15.481, 3.871, .779, .113);
    for (const p of both) box(m.steel, s * 5.046 + p * 1.588, hall + .092, 15.171, .123, .184, .699);
    plant(s * 8.339, hall, 15.667, 1.417);
  }
  // The street-level bank signage continues round the corner. A shallow
  // self-service frontage behind the east bays screens the utility volume.
  const depth = 16.442;
  box(m.stone, 16.571, (hall + ceiling) / 2, depth, 11.872, ceiling - hall, .265);
  box(m.red, 16.571, hall + 2.654, depth + .161, 11.853, .243, .089);
  for (let i = -1; i <= 1; i++) {
    const x = 16.675 + i * 3.279;
    box(m.steel, x, hall + 1.106, depth + .353, 1.876, 2.212, .489);
    for (const s of both) box(m.stone, x + .922 * s, hall + 1.119, depth + .718, .101, 2.238, .844);
    box(m.red, x, hall + 2.093, depth + .624, 1.769, .221, .084);
    box(m.ink, x, hall + 1.267, depth + .662, .936, .742, .181);
    box(m.blue, x, hall + 1.317, depth + .759, .747, .468, .026);
    box(m.black, x, hall + .691, depth + .825, 1.114, .479, .481);
    box(m.ink, x, hall + .68, depth + 1.078, .578, .062, .049);
    box(m.steel, x, hall + .936, depth + .934, .462, .047, .281);
    box(m.light, x, hall + 1.93, depth + .722, 1.659, .061, .271);
  }
}

export function lobby(k: Merchants) {
  finishes(k);
  mezzanine(k);
  escalators(k);
  lifts(k);
  desk(k);
  kiosk(k);
  branch(k);
}
