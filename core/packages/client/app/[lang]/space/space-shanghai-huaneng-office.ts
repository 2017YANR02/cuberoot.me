import * as THREE from 'three';
import { localFace, type Face } from './space-shanghai-block';
import { both, office as y, pi, type Kit } from './space-shanghai-huaneng-kit';
import { liftHall } from './space-shanghai-huaneng-lifts';
import { officeSection } from './space-shanghai-huaneng-shaft';
import type { Vec3 } from './space-state';

const high = 2.713;

// Separate seat, shell, armrests, steel runners or a five-leg pedestal.
// Positive depth is the occupant's line of sight.
function chair(k: Kit, x: number, z: number, yaw: number, runner = false, executive = false) {
  const { m, rect } = k, f = localFace(x, z, yaw);
  const a = executive ? .316 : .25, s = executive ? .725 : .533;
  const pad = executive || runner ? m.hide : m.graphite;
  rect(pad, f, 0, y + .446, -.012, a * 2, .103, .469);
  if (!runner) {
    m.graphite.strut(f(0, y + .059, 0), f(0, y + .404, 0), .083, 6);
    for (let i = 0; i < 5; i++) {
      const t = 2 * pi * i / 5;
      const u = Math.cos(t) * .288, d = Math.sin(t) * .288;
      m.steel.strut(f(0, y + .106, 0), f(u, y + .073, d), .048);
      k.g.add(new THREE.CylinderGeometry(.034, .034, .046, 6).rotateX(pi / 2).rotateY(-t - yaw),
        m.graphite.material, f(u, y + .033, d));
    }
  }
  for (const t of both) {
    const u = a * t;
    if (runner) {
      m.steel.chain([f(u, y + .02, -.247), f(u, y + .02, .224), f(u, y + .624, .181), f(u, y + .624, -.244)], .042);
    } else {
      m.steel.strut(f(u - t * .021, y + .414, -.033), f(u, y + .637, -.042), .041);
    }
    rect(pad, f, u, y + .646, -.046, .06, .051, .392);
  }
  // Wrap the upholstered back around the sitter and tilt the top away.
  const p = (i: number, t: number, d: number) =>
    f(a * i / 2, y + .463 + t * s, -.228 - t * .091 + i * i * .013 + d);
  for (let i = -2; i < 2; i++) {
    pad.quad(p(i, 0, 0), p(i + 1, 0, 0), p(i + 1, 1, 0), p(i, 1, 0));
    pad.quad(p(i + 1, 0, -.061), p(i, 0, -.061), p(i, 1, -.061), p(i + 1, 1, -.061));
    pad.quad(p(i, 1, 0), p(i + 1, 1, 0), p(i + 1, 1, -.061), p(i, 1, -.061));
  }
  for (const t of both) {
    const i = t * 2;
    pad.quad(p(i, 0, -.061), p(i, 0, 0), p(i, 1, 0), p(i, 1, -.061));
  }
}

function glass(k: Kit, f: Face, a: number, b: number, n: number) {
  const { m, pane, rect } = k;
  pane(m.clear, f, a, b, y, y + high, 0);
  for (let i = 0; i <= n; i++) {
    rect(m.graphite, f, a + (b - a) * i / n, y + high / 2, 0, .051, high, .077);
  }
  for (const h of [.066, high - .063]) rect(m.graphite, f, (a + b) / 2, y + h, 0, b - a, .092, .106);
  for (let i = -2; i <= 2; i++) rect(m.ivory, f, (a + b) / 2, y + 1.234 + i * .053, .016, b - a, .022, .014);
}

function workstation(k: Kit, x: number, z: number) {
  const { m, box } = k;
  const w = 1.542;
  box(m.ash, x, y + .721, z, 1.552, .068, 3 * w);
  box(m.wood, x, y + .718, z, .063, .077, 3 * w + .008);
  box(m.sand, x, y + .933, z, .037, .358, 3 * w - .095);
  for (const s of both) {
    box(m.ivory, x + .669 * s, y + .546, z, .058, .283, 4.547);
    for (const t of both) {
      box(m.graphite, x + .728 * s, y + .345, z + t * 2.177, .063, .666, .072);
      box(m.graphite, x + .548 * s, y + .031, z + t * 2.177, .441, .056, .082);
    }
    for (let i = -1; i <= 1; i++) {
      const at = z + i * w;
      box(m.steel, x + .199 * s, y + .754, at - .449, .158, .025, .263);
      box(m.graphite, x + .181 * s, y + .769, at - .452, .078, .021, .142);
      if ((i + (x > 0 ? 1 : 0) + s) % 3) {
        box(m.ivory, x + .379 * s, y + .768, at + .399, .295, .028, .227, .169 * s);
        box(m.graphite, x + .411 * s, y + .785, at + .381, .117, .009, .016, -.187 * s);
      } else {
        box(m.steel, x + .386 * s, y + .771, at, .244, .026, .364);
        box(m.graphite, x + .372 * s, y + .787, at, .148, .011, .321);
        box(m.graphite, x + .261 * s, y + .889, at, .024, .233, .367);
        box(m.teal, x + .276 * s, y + .892, at, .009, .209, .331);
        k.drum(m.marble, x + .395 * s, y + .824, at + .416, .046, .138, .039, 8);
        k.drum(m.hide, x + .395 * s, y + .898, at + .416, .041, .013, .041, 8);
      }
      chair(k, x + 1.133 * s, at + .042 * i, s * pi / 2 + i * .097);
    }
  }
}

function boardroom(k: Kit) {
  const { m, box, plant } = k;
  const cx = 9.851, z = 13.839;
  box(m.wood, cx, y + .728, z, 5.611, .09, 1.636);
  for (const s of both) {
    box(m.wood, cx + s * 1.849, y + .363, z, .234, .723, 1.133);
    box(m.black, cx + s * 1.849, y + .057, z, .361, .114, 1.182);
    box(m.steel, cx + s * .938, y + .774, z, .418, .017, .198);
    for (let i = 0; i < 4; i++) {
      const u = cx + (i - 1.5) * 1.309;
      chair(k, u, z + 1.238 * s, s < 0 ? 0 : pi, true);
      box(m.hide, u, y + .786, z + .543 * s, .37, .014, .31);
      box(m.ivory, u, y + .799, z + .558 * s, .29, .013, .211);
      box(m.steel, u - .109, y + .813, z + .575 * s, .013, .014, .154, .143);
    }
  }
  box(m.graphite, 14.39, y + 1.524, z, .144, 1.41, 2.413);
  box(m.teal, 14.299, y + 1.524, z, .065, 1.342, 2.343);
  const series: Vec3[] = [];
  box(m.steel, 14.252, y + 1.074, z, .034, .018, 1.956);
  box(m.steel, 14.246, y + 1.502, z - .949, .031, .865, .019);
  for (let i = 0; i < 7; i++) {
    const h = .198 + .383 * (i / 7) + .183 * Math.sin(i * 1.271);
    const u = z - .764 + .254 * i;
    box(m.ivory, 14.263, y + 1.102 + .5 * h, u, .027, h, .162);
    const cy = y + 1.449 + i * .074 + .102 * Math.cos(2 * i);
    series.push([14.221, cy, u]);
    box(m.brass, 14.217, cy, u, .032, .061, .061, pi * .25);
  }
  m.brass.chain(series, .024);
  // Paired gooseneck microphones sit between the notepads and cable grommets.
  for (const s of both) for (const t of both) {
    const u = cx + 1.388 * s, v = z + .287 * t;
    box(m.graphite, u, y + .799, v, .189, .053, .118);
    m.graphite.chain([[u, y + .815, v], [u, y + .983, v], [u, y + 1.045, v + t * .149]], .016, 5);
    box(m.hide, u, y + 1.044, v + t * .149, .048, .039, .083);
  }
  box(m.ash, 14.143, y + .328, z, .583, .653, 4.171);
  for (let i = -2; i <= 2; i++) box(m.wood, 13.841, y + .329, z + .809 * i, .026, .553, .784);
  plant(13.648, y, 16.667, .92);
  plant(5.978, y, 16.72);
}

// The photographed director's office has an alternating open / closed
// cabinet, a ship model, dark leather guest chairs and a maple desktop.
function director(k: Kit) {
  const { m, box, globe, plant } = k;
  const x = -9.739, z = 13.78;
  box(m.wood, x, y + .741, z, 2.436, .071, 1.165);
  box(m.hide, x, y + .779, z + .151, .852, .021, .461);
  box(m.ash, x, y + .793, z + .027, .529, .014, .314);
  box(m.graphite, x + .408, y + .795, z + .159, .038, .039, .187, .29);
  for (const s of both) {
    box(m.black, x + s * 1.009, y + .384, z, .086, .694, 1.073);
    box(m.steel, x + s * 1.009, y + .06, z, .097, .121, 1.118);
    chair(k, x + .701 * s, z - 1.023, -.157 * s, true);
  }
  chair(k, x, z + 1.109, pi - .159, false, true);
  box(m.graphite, -14.213, y + 1.301, z, .449, 2.606, 5.841);
  box(m.ash, -13.771, y + 2.553, z, .481, .082, 5.767);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
    const at = z + (i - 2) * 1.127, h = y + .386 + j * .621;
    box(m.hide, -13.779, h - .294, at, .433, .052, 1.124);
    if ((i + j) % 2 === 1) {
      box(m.wood, -13.762, h, at, .473, .577, 1.106);
      box(m.brass, -13.514, h - .197, at, .06, .023, .217);
    } else if (i === 2 && j === 2) {
      box(m.brass, -13.828, h - .245, at, .137, .054, .407);
      globe(m.wood, -13.828, h - .171, at, .134, .071, .396);
      for (let mast = -1; mast <= 1; mast++) {
        const u = at + .18 * mast;
        box(m.brass, -13.806, h, u, .017, .428, .018);
        m.ivory.triangle([-13.803, h - .067, u], [-13.801, h + .196, u], [-13.801, h - .064, u + .159]);
      }
    } else if (j === 2) {
      globe(m.teal, -13.825, h - .076, at, .137, .198, .17);
    } else if (j === 1) {
      for (let t = -2; t <= 2; t++) {
        const h0 = .313 + .078 * Math.sin(t * 3.722);
        box(t % 2 ? m.ash : m.brass, -13.83, h - .267 + h0 / 2, at + t * .067, .249, h0, .061);
      }
    }
  }
  for (let i = -2; i <= 3; i++) box(m.hide, -13.779, y + 1.341, z + (i - .5) * 1.127, .472, 2.517, .034);
  plant(-6.108, y, 16.335, 1.214);
}

function pantry(k: Kit) {
  const { m, box, drum } = k;
  const x = -10.41, z = -11.034;
  box(m.ivory, x, y + 1.347, z, 7.152, high, .129);
  box(m.marble, x, y + .906, z - .377, 7.137, .087, .699);
  for (let i = -3; i <= 3; i++) {
    const u = x + i;
    box(m.wood, u, y + .441, z - .379, .983, .856, .591);
    box(m.steel, u, y + .763, z - .691, .271, .035, .046);
    box(m.wood, u, y + 2.256, z - .238, .987, .857, .361);
    box(m.steel, u, y + 1.889, z - .433, .268, .029, .047);
  }
  box(m.graphite, x - 1.118, y + .958, z - .407, .91, .039, .432);
  m.steel.chain([[x - 1.122, y + .922, z - .145], [x - 1.122, y + 1.265, z - .145],
    [x - 1.122, y + 1.265, z - .429], [x - 1.122, y + 1.19, z - .429]], .039, 6);
  box(m.black, x + 2.496, y + 1.26, z - .341, .51, .643, .443);
  box(m.steel, x + 2.493, y + 1.413, z - .617, .467, .206, .119);
  for (let i = 0; i < 4; i++) drum(m.ivory, x + .814 + i * .196, y + 1.022, z - .347, .057, .148, .045, 9);
}

function officeLighting(k: Kit) {
  const { m, box } = k;
  for (const s of both) {
    for (let i = -2; i <= 2; i++) {
      for (const x of [7.385, 10.042, 13.748]) {
        box(m.ivory, x * s, y + high - .011, i * 4.252, .77, .103, 1.707);
        box(m.lamp, x * s, y + high - .063, i * 4.252, .604, .039, 1.491);
      }
    }
    for (let i = -3; i <= 3; i++) for (const z of [9.399, 13.147, 15.872]) {
      const x = i * 4.23;
      box(m.lamp, x, y + high - .025, z * s, 1.954, .054, .339);
    }
    box(m.ash, s * 2.782, y + .253, 14.555, .983, .348, 3.782);
    box(m.hide, s * 3.111, y + .716, 14.555, .346, .691, 3.783);
    for (let i = -1; i <= 1; i++) box(m.hide, s * 2.642, y + .467, 14.555 + 1.25 * i, .685, .188, 1.216);
    box(m.wood, s * 1.518, y + .227, 14.518, .511, .432, 1.41);
    box(m.marble, s * 1.518, y + .465, 14.518, .726, .071, 1.659);
  }
}

export function offices(k: Kit) {
  const { m, box, slab, plant } = k;
  const outline = officeSection();
  slab(m.rug, outline, y - .301, .301);
  slab(m.ivory, outline, y + high, .339);
  liftHall(k, y);
  for (const s of both) {
    box(m.wood, s * 14.497, y + high / 2, 14.373, .236, high, 7.912);
    glass(k, localFace(0, 10.436, 0), s < 0 ? -14.56 : 7.344, s < 0 ? -7.344 : 14.56, 5);
    glass(k, localFace(s * 5.187, 0, pi / 2), 10.435, 18.357, 5);
    box(m.steel, s * 7.321, y + 1.124, 10.371, .056, .578, .067);
    box(m.steel, s * 6.213, y + 2.583, 10.43, 2.191, .263, .09);
    glass(k, localFace(s * 8.23, 0, pi / 2), -6.416, 6.416, 8);
    workstation(k, s * 12.61, -3.245);
    workstation(k, s * 12.61, 3.245);
    for (const z of [-8.539, 8.541]) {
      box(m.ivory, s * 15.427, y + high / 2, z, .724, high, .672);
      plant(14.412 * s, y, z, .955);
    }
    for (let i = 0; i < 5; i++) {
      box(m.ash, s * (2.533 + .558 * i), y + 1.351, 7.905, .537, high, .106);
    }
    box(m.wood, s * 9.982, y + high - .164, 16.896, 8.488, .166, .186);
    for (let i = 0; i < 6; i++) box(m.ivory, s * 10.119, y + high - .239 - .066 * i, 16.877, 8.297, .04, .117);
  }
  boardroom(k);
  director(k);
  pantry(k);
  officeLighting(k);
  // Low storage and a plotting table on the rear-facing open floor.
  for (let i = 0; i < 6; i++) {
    box(m.wood, 6.541 + i * 1.307, y + .523, -16.768, 1.284, 1.046, .563);
    box(m.steel, 6.541 + i * 1.307, y + .86, -16.458, .208, .031, .08);
  }
  box(m.ash, 8.772, y + .918, -12.996, 5.224, .087, 1.741);
  for (const s of both) {
    box(m.graphite, 8.772 + 2.128 * s, y + .446, -12.996, .15, .89, 1.458);
    box(m.ivory, 8.772 + .877 * s, y + .977, -12.996, 1.333, .024, .925, s * .093);
  }
}
