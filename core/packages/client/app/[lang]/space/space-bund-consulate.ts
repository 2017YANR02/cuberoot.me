import * as THREE from 'three';
import { consulateGarden } from './space-bund-consulate-grounds';
import { consulateRoof } from './space-bund-consulate-roof';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { localFace, onFace, wall, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { arc, both, each, east, eastBay, eastFace, gallery, loggia, north, portico, relocate,
  river, south, street, west, westBay, westDepth, westFace, workshop, type Mat } from './space-bund-consulate-craft';

// 20 Huangpu Road. The surveyed north wall establishes the common axis.
// The broken southern outline retains the projecting east gallery and the
// two curved bays overlooking Suzhou Creek. No room geometry is generated.
export function consulate(lots: Lot, material: MaterialFactory, _font: Font) {
  const studio = workshop(lots, material);
  const { g, m, finishSite, box, rod, lathe, ball, slab, cornice, ring } = studio;
  const courses = [0, 4.27, 8.34, 12.967];
  const plan: Plan = [[west + .34, north + .34], [east - .34, north + .34], [east - .34, loggia - .34],
    [eastBay + .34, loggia - .34], [eastBay + .34, south - .34], [west + .34, south - .34]];
  g.extrude({ points: plan }, -.26, 13.09, m.recess);

  // Recessed timber sash, straight or elliptical head, radial voussoirs.
  // The spandrel has the same sampled curve as the frame and glass. The
  // aperture is not painted onto a rectangular wall.
  function opening(f: Face, x: number, width: number, bottom: number, top: number, rise: number,
    divisions: number, pane: Mat, reveal = .201, trim = true) {
    const r = width * .5, spring = top - rise;
    const sill = bottom - .091;
    const cut = relocate(f, x);
    const arch = rise > .001;
    if (arch) {
      const outline: Point[] = [[-r, bottom], ...arc(0, spring, r, rise), [r, bottom]];
      slab(cut, outline, -reveal - .061, .045, pane);
      ring(cut, 0, spring, -reveal, r - .067, rise - .067, .071, .084, m.frame);
      if (trim) {
        ring(cut, 0, spring, -.053, r, rise, .116, .15, m.stone);
        ring(cut, 0, spring, -.015, r + .116, rise + .116, .052, .141, m.light);
        slab(cut, [[-.101, top - .038], [.101, top - .038], [.16, top + .311], [-.16, top + .311]],
          -.031, .221, m.stone);
      }
    } else {
      box(cut, 0, (bottom + top) / 2, -reveal - .043, width, top - bottom, .049, pane);
      box(cut, 0, top - .045, -reveal + .022, width, .087, .121, m.frame);
      if (trim) {
        box(cut, 0, top + .105, .025, width + .21, .209, .157, m.stone);
        box(cut, 0, top + .187, .085, width + .27, .043, .083, m.light);
      }
    }
    const count = Math.max(2, divisions);
    const transom = arch ? spring : top - (top - bottom) * .262;
    for (let i = 0; i <= count; i++) {
      const u = Math.max(-r + .034, Math.min(r - .034, -r + i * width / count));
      const h = i === 0 || i === count ? spring : spring + rise * Math.sqrt(1 - (u / r) ** 2);
      box(cut, u, (bottom + h) * .5, .031 - reveal, .068, h - bottom, .116, m.frame);
    }
    box(cut, 0, bottom + .053, .041 - reveal, width - .13, .087, .131, m.frame);
    box(cut, 0, transom, .046 - reveal, width - .115, .086, .116, m.frame);
    if (trim) {
      for (const side of both) {
        box(cut, side * (r + .057), (bottom + spring) * .5, .02, .114, spring - bottom, .153, m.stone);
        box(cut, side * (r + .138), (bottom + spring) * .5, .082, .049, spring - bottom, .08, m.light);
      }
      box(cut, 0, sill, .037, width + .471, .146, .428, m.gray);
      box(cut, 0, bottom - .021, .037, width + .496, .063, .46, m.light);
    }
  }

  function panelRelief(f: Face, u: number, y: number, w: number, h: number, out: number) {
    box(f, u, y, out, w, h, .084, m.gray);
    box(f, u, y, out + .036, w - .105, h - .113, .055, m.stone);
    box(f, u, y, out + .067, w - .234, h - .227, .044, m.facade);
    if (w < .45 || h < .49) return;
    for (const s of both) {
      rod(f, [u + s * (w * .5 - .091), y + h * .22, out + .117],
        [u + s * (w * .5 - .104), y - h * .262, out + .117], .049, m.light, .049, true);
      ball(f, u + s * (w * .5 - .139), y + h * .304, out + .105, .079, .083, .048, m.light);
    }
  }
  // Populate a masonry bay while keeping the upper spandrel recessed
  // behind the continuous pilaster. u is the centre in façade coordinates.
  function windowBay(f: Face, u: number, pitch: number, level: number, width: number,
    bottom: number, top: number, rise: number, panes: number, pick: number, child = false) {
    const a = courses[level], b = courses[level + 1];
    const center = level === 0 ? .057 : -.004;
    const face = relocate(f, u, center);
    const material = level === 0 ? m.base : m.facade;
    const pier = (pitch - width) * .5;
    for (const s of both) {
      box(face, s * (width + pier) / 2, (a + b) / 2, -.219, pier, b - a, .438, material);
    }
    box(face, 0, (bottom + a) * .5, -.225, width, bottom - a, .434, material);
    if (rise > 0) {
      slab(face, [...arc(0, top - rise, width * .5, rise), [width / 2, b], [-width / 2, b]],
        -.424, .42, material);
    } else {
      box(face, 0, (b + top) * .5, -.212, width, b - top, .424, material);
    }
    opening(face, 0, width, bottom, top, rise, panes, m.glass[pick % m.glass.length], .201, !child);
  }

  function bay(f: Face, centre: number, pitch: number, pick: number, full = false) {
    const width = Math.min(pitch * .544, 1.441);
    const roadside = full || f === street;
    windowBay(f, centre, pitch, 0, width - .039, roadside ? 1.383 : 1.06, roadside ? 3.892 : 3.629, 0, 2, pick % 2);
    windowBay(f, centre, pitch, 1, width, 4.954, 7.678, full ? 0 : width * .458, 2, pick);
    windowBay(f, centre, pitch, 2, width + .036, 9.28, 11.903, 0, 2, pick + 2);
    if (roadside) {
      box(f, centre, .72, .019, pitch, 1.061, .295, m.base);
      box(f, centre, 1.21, .127, pitch, .163, .304, m.stone);
      box(f, centre, 1.293, .131, pitch, .069, .357, m.light);
      box(f, centre, .622, .178, .584, .409, .114, m.joint);
      box(f, centre, .623, .238, .517, .329, .056, m.recess);
      for (const v of each(4)) box(f, centre + (v - 1.5) * .119, .627, .274, .036, .358, .045, m.lead);
    }
    if (full) panelRelief(f, centre, 4.425, width + .143, .778, .12);
    else box(f, centre, 4.313, .003, width - .104, .736, .063, m.stone);
    box(f, centre, 8.857, .011, width - .114, .379, .07, m.gray);
    box(f, centre, 8.873, .042, width - .209, .271, .059, m.facade);
    // The stone tongues above each arched head carry into the upper storey.
    box(f, centre, 8.028, .022, .197, .392, .166, m.stone);
    if (full) {
      const plaque = relocate(f, centre, .233);
      for (const s of both) {
        for (const k of each(6)) {
          const angle = (k + .5) * Math.PI / 6;
          const u = s * (.316 + .248 * Math.cos(angle)), y = 4.458 - .183 * Math.sin(angle);
          const leaflet = new THREE.OctahedronGeometry(1).scale(.086, .117, .041).rotateZ(-angle * s);
          onFace(g, plaque, leaflet.translate(u, y, .019), m.light);
        }
        for (const k of each(5)) {
          box(f, centre + s * (width * .5 + .161), 5.29 + k * .516, .112, .148, .151, .163, m.gray);
        }
      }
      const rose = new THREE.TorusGeometry(.137, .032, 4, 12);
      g.add(rose, m.light, plaque(0, 4.437, .051));
      ball(plaque, 0, 4.441, .041, .073, .075, .051, m.stone);
    }
  }

  function podium(f: Face, u: number, width: number, fullHeight = true) {
    box(f, u, .178, -.112, width + .214, .694, .581, m.gray);
    box(f, u, .583, .083, width + .192, .127, .285, m.stone);
    box(f, u, .675, .023, width + .167, .071, .302, m.joint);
    box(f, u, 4.11, .023, width + .168, .155, .209, m.gray);
    box(f, u, 8.202, .011, width + .245, .12, .376, m.stone);
    box(f, u, 8.336, .028, width + .316, .136, .448, m.light);
    box(f, u, 8.44, .047, width + .288, .079, .338, m.gray);
    if (fullHeight) cornice(f, u, courses[3], -.043, width + .079, .939, true);
  }

  function pilaster(f: Face, u: number, width: number, from: number, to: number, d = .12) {
    box(f, u, (from + to) * .5, d * .5 - .034, width, to - from, d + .089, m.stone);
    for (const [h, dy, over, material] of [
      [.18, from + .09, .057, m.gray], [.114, from + .237, .095, m.light],
      [.093, from + .336, .068, m.stone], [.206, to - .116, .121, m.light],
      [.086, to - .271, .082, m.gray], [.065, to - .363, .067, m.stone],
    ] as const) box(f, u, dy, d - .057, width + over * 2, h, d + .163, material);
    if (width > .504) {
      box(f, u, (from + to) / 2, d + .017, width - .214, to - from - 1.037, .055, m.gray);
      box(f, u, (from + to) / 2, d + .046, width - .283, to - from - 1.121, .037, m.facade);
    }
  }
  function rank(f: Face, start: number, end: number, n: number, offset = 0, full = false) {
    const w = (end - start) / n;
    for (const k of each(n)) {
      const pick = [0, 2, 0, 1, 1, 3, 1][(k + offset) % 7];
      bay(f, start + w * (k + .5), w, pick, full);
      if (k > 0 && full) pilaster(f, start + k * w, .331, .72, 8.118, .141);
    }
    podium(f, (start + end) * .5, end - start);
  }
  // The shallow clipped bay facing Waibaidu Bridge has its own pale hood.
  // Keep both chamfered returns clear of the main window axes.
  const shoulders = 1.989, projection = 1.246;
  rank(westFace, north, westBay - shoulders, 3, 3);
  rank(westFace, westBay + shoulders, south, 3);
  const westPlan: Plan = [
    [-shoulders, 0], [-projection, westDepth], [projection, westDepth], [shoulders, 0],
  ];
  const westSlab: Plan = westPlan.map(([x, d]) => [west - d, westBay + x]);
  for (const [y, thickness, material] of [
    [.071, .673, m.gray], [4.034, .24, m.stone], [8.12, .294, m.stone], [12.924, .215, m.light],
  ] as const) g.extrude({ points: westSlab }, y, thickness, material);
  for (const k of each(3)) {
    const [u, z] = westPlan[k], [end, d] = westPlan[k + 1];
    const w = Math.hypot(u - end, d - z);
    const face = localFace(west - (d + z) * .5, westBay + (u + end) * .5,
      Math.PI / 2 + Math.atan2(d - z, end - u));
    const width = w - .463;
    windowBay(face, 0, w, 0, width, .913, 3.541, .275, 2, 1);
    windowBay(face, 0, w, 1, width, 4.732, 7.717, width * .41, k === 1 ? 3 : 2, 0);
    windowBay(face, 0, w, 2, width, 9.092, 11.927, 0, k === 1 ? 3 : 2, 2);
    podium(face, 0, w);
    rail(face, -w * .5, w * .5, .166, 8.347, k === 1 ? 8 : 4);
    for (const sign of both) pilaster(face, sign * (w * .5 - .077), .174, .698, 8.151, .079);
  }
  // The projecting glazed east balcony conceals the main wall behind it.
  rank(eastFace, -1.984, -north, 5);
  box(eastFace, -12.392, 6.46, -.205, .839, 13.11, .414, m.stone);
  podium(eastFace, -12.389, .842);
  for (const side of [westFace, eastFace]) {
    const sign = side === westFace ? 1 : -1;
    for (const u of [sign * (north + .292), sign * ((sign === 1 ? south : loggia) - .297)]) {
      pilaster(side, u, .535, .687, 8.201);
      pilaster(side, u, .54, 8.414, 12.71);
    }
  }

  // The northern street elevation has two three-bay pediments on either
  // side of the covered entrance and a much shallower roof projection.
  function templeFront(x: number) {
    const w = 8.07, front = relocate(street, x, .43);
    rank(front, -w / 2, w / 2, 3, 2, true);
    for (const s of both) {
      box(front, s * (w / 2 - .084), 6.51, -.378, .171, 13.01, .736, m.facade);
      pilaster(front, s * (w / 2 - .284), .551, .632, 8.194, .216);
      pilaster(front, s * (w / 2 - .291), .554, 8.418, 12.677, .218);
      pilaster(front, s * w / 6, .329, 8.446, 12.653, .14);
    }
    const height = 2.423;
    const triangle = (half: number, rise: number, z: number, material: Mat) =>
      slab(front, [[-half, 13.068], [half, 13.068], [0, 13.068 + rise]], z, -z + .25, material);
    triangle(4.198, height, -1.56, m.stone);
    slab(front, [[-3.51, 13.26], [3.51, 13.26], [0, 15.233]], .213, .052, m.gray);
    slab(front, [[-3.276, 13.307], [3.276, 13.307], [0, 15.136]], .238, .047, m.facade);
    for (const s of both) {
      for (const [dy, size, mat] of [[.197, .184, m.light], [.063, .135, m.gray], [-.068, .099, m.stone]] as const) {
        rod(front, [s * 4.297, 13.094 + dy, .291], [0, 13.094 + dy + height, .291], size, mat, .369);
      }
      slab(front, [[0, 15.723], [s * 4.302, 13.289], [s * 4.302, 13.13], [0, 15.493]], -1.037, 1.416, m.light);
    }
    const eye = new THREE.TorusGeometry(.554, .087, 8, 24).scale(.771, 1, 1);
    const center = new THREE.CylinderGeometry(.478, .478, .118, 24).rotateX(Math.PI / 2).scale(.771, 1, 1);
    g.add(eye, m.light, front(0, 14.067, .348));
    g.add(center, m.recess, front(0, 14.067, .306));
    for (let k = -2; k <= 2; k++) box(front, .1 * k, 14.067, .387, .025, .905 - .041 * k * k, .041, m.frame);
  }
  for (const s of both) templeFront(s * 8.19);
  rank(street, -east, -12.225, 3, 1);
  rank(street, 12.225, -west, 3, 2);
  for (const s of both) {
    rank(street, s < 0 ? -4.155 : 1.734, s < 0 ? -1.734 : 4.155, 1, s + 1);
    pilaster(street, s * 1.855, .405, .437, 8.181, .139);
    pilaster(street, s * 20.483, .649, .666, 12.681);
  }
  const entry = relocate(street, 0, .052);
  windowBay(entry, 0, 3.468, 0, 2.828, .364, 4.191, .829, 4, 1);
  windowBay(entry, 0, 3.468, 1, 2.59, 4.99, 7.782, 1.249, 4, 0);
  windowBay(entry, 0, 3.468, 2, 2.37, 8.671, 11.904, 0, 3, 1);
  cornice(entry, 0, courses[3], -.019, 3.49, .938, true);
  box(entry, 0, 4.348, .96, 5.494, .239, 2.32, m.dark);
  for (const i of each(17)) box(entry, (i - 8) * .331, 4.503, .968, .048, .081, 2.279, m.lead);
  for (const s of both) {
    const u = s * 1.68;
    lathe(entry, u, .497, .422, 4.094, .228, m.stone, .196);
    box(entry, u, .163, .497, .706, .529, .709, m.gray);
    box(entry, u, 4.147, .497, .652, .221, .653, m.light);
    rod(entry, [s * 2.491, 4.538, 1.969], [s * 1.866, 5.864, .139], .057, m.dark, .057, true);
    box(entry, s * 1.866, 5.842, .122, .196, .271, .248, m.lead);
    box(entry, s * 1.68, .372, .488, .769, .138, .767, m.stone);
    lathe(entry, u, .497, .418, .593, .296, m.gray, .238);
    lathe(entry, u, .497, 3.963, 4.066, .262, m.stone, .284);
    box(entry, s * 2.552, 4.205, .964, .117, .142, 2.127, m.lead);
    box(entry, s * .341, 1.641, -.029, .037, .457, .052, m.accent);
    for (const y of [1.452, 1.84]) box(entry, s * .341, y, -.092, .056, .048, .198, m.accent);
  }
  // Projecting stone brackets carry the balcony above the iron canopy.
  for (const k of each(3)) {
    box(entry, 0, .089 + .107 * k, 1.105 - .176 * k, 3.124 - .151 * k, .132, 2.331 - .352 * k, m.gray);
    box(entry, 0, .164 + .107 * k, 2.231 - .352 * k, 3.151 - .151 * k, .033, .183, m.stone);
  }
  box(entry, 0, 4.167, 2.093, 5.426, .173, .126, m.lead);
  box(entry, 0, 4.081, 2.051, 5.323, .041, .097, m.seam);
  for (const i of each(13)) {
    const x = (i - 6) * .397;
    const ring = new THREE.TorusGeometry(.122, .017, 4, 10).scale(1.382, .713, 1);
    g.add(ring, m.dark, entry(x, 4.13, 2.179));
    box(entry, x, 4.226, 1.789, .074, .105, .147, m.bulbs);
  }
  for (const s of both) {
    const x = s * 1.117;
    lathe(entry, x, 1.321, 4.074, 4.278, .046, m.dark);
    lathe(entry, x, 1.321, 4.006, 4.105, .158, m.seam, .068);
    ball(entry, x, 3.917, 1.321, .118, .143, .118, m.bulbs);
    lathe(entry, x, 1.321, 3.776, 3.811, .035, m.seam, .074);
  }
  box(entry, 0, 8.231, .403, 4.151, .267, 1.272, m.stone);
  box(entry, 0, 8.382, .409, 4.241, .086, 1.406, m.gray);
  box(entry, 0, 8.431, .412, 4.368, .087, 1.449, m.light);
  rail(entry, -1.868, 1.868, 1.04, 8.413, 14);
  for (const s of both) {
    const x = 1.858 * s;
    box(entry, x, 8.888, 1.064, .286, .971, .308, m.stone);
    box(entry, x, 8.653, .506, .162, .35, 1.094, m.gray);
    box(entry, x, 9.233, .521, .226, .168, 1.067, m.light);
    for (const k of each(4)) box(entry, x, 9.006, .218 + k * .191, .119, .527, .107, m.stone);
    rod(entry, [x, 8.116, .897], [x, 7.564, .184], .182, m.gray, .191);
  }
  // Six recessed window axes between the two river projections.
  rank(river, -8.2, eastBay, 6, 4);
  rank(river, west, -18.26, 1);
  const returnFace = localFace(eastBay, 0, Math.PI / 2);
  rank(returnFace, south, loggia, 1, 1);
  for (const [f, u] of [[river, west + .28], [river, eastBay - .23], [river, -7.99], [returnFace, loggia - .25]] as const) {
    pilaster(f, u, .507, .622, 8.163);
    pilaster(f, u, .494, 8.441, 12.658);
  }
  // South side gallery and balcony.
  function rail(f: Face, start: number, end: number, z: number, y: number, count: number) {
    const pitch = (end - start) / count;
    for (const i of each(count)) {
      const x = start + i * pitch;
      for (const [dy, width, depth, material] of [
        [.813, .117, .199, m.light], [.729, .053, .143, m.gray], [.136, .156, .158, m.stone],
      ] as const) rod(f, [x, y + dy, z], [x + pitch, y + dy, z], width, material, depth);
      const u = x + pitch / 2;
      box(f, u, y + .469, z, .119, .538, .137, m.stone);
      box(f, u, y + .258, z, .167, .117, .171, m.light);
      box(f, u, y + .667, z, .165, .094, .171, m.stone);
    }
  }
  function pier(f: Face, u: number, z: number, bottom: number, top: number, radius: number) {
    const R = radius;
    box(f, u, bottom + .241, z, 2.581 * R, .531, 2.56 * R, m.stone);
    lathe(f, u, z, bottom + .49, top - .361, R, m.light, R * .917, 20);
    lathe(f, u, z, bottom + .44, bottom + .578, R * 1.207, m.gray, R * 1.08);
    lathe(f, u, z, top - .441, top - .307, R * 1.078, m.gray);
    lathe(f, u, z, top - .307, top - .157, R * .957, m.stone, R * 1.32);
    box(f, u, top - .084, z, 2.862 * R, .178, 2.832 * R, m.light);
    for (const k of each(11)) {
      const theta = Math.PI * (k - 5) / 10;
      const pos = (r: number, y: number): [number, number, number] =>
        [u + R * r * Math.sin(theta), bottom + y, z + R * r * Math.cos(theta)];
      rod(f, pos(1, .569), pos(.988, 1.537), .019, m.gray);
    }
    for (const side of both) {
      const point = f(u + side * R * 1.03, top - .251, z + 1.097 * R);
      const capital = new THREE.TorusGeometry(R * .307, R * .093, 5, 11);
      g.add(capital, m.stone, point);
    }
  }
  const span = (east - eastBay) / 3;
  podium(gallery, eastBay + span * 1.5, span * 3);
  for (const i of each(3)) {
    const x = eastBay + (i + .5) * span;
    windowBay(gallery, x, span, 0, 3.147, .711, 3.397, .556, 3, i % 2);
    windowBay(gallery, x, span, 1, 3.225, 4.942, 7.719, 1.241, 3, i === 1 ? 2 : 0);
    windowBay(gallery, x, span, 2, 3.881, 9.228, 11.892, 0, 3, 2, true);
    box(gallery, x, 8.881, -.081, 4.018, .812, .221, m.gray);
    rail(gallery, x - 1.935, x + 1.935, .166, 8.393, 11);
  }
  for (const k of each(4)) {
    const x = eastBay + k * span;
    const center = x + (k === 0 ? .162 : k === 3 ? -.162 : 0);
    panelRelief(gallery, center, 7.488, .59, .608, .06);
    box(gallery, center, 8.703, .064, .639, .727, .532, m.stone);
    pier(gallery, center, .087, 8.383, 12.167, .224);
    box(gallery, center, 12.204, .013, .616, .124, .541, m.gray);
  }
  box(gallery, (eastBay + east) / 2, 12.354, .076, east - eastBay, .344, .604, m.stone);

  // Preserve the flat central arch between two glazed bow windows. Each
  // tangent returns independently so the upper balustrade follows the curve.
  const port = relocate(river, portico);
  const bayPitch = 10.06 / 3;
  const balustrade: Plan = [];
  for (const i of both) {
    const cx = i * bayPitch;
    for (const k of each(6)) {
      const a = k / 5 - .5, u = cx + a * bayPitch;
      balustrade.push([u, 1.152 - a * a * 2.12]);
    }
  }
  balustrade.sort(([a], [b]) => a - b);
  const middle = relocate(port, 0, .615);
  windowBay(middle, 0, bayPitch, 0, 2.514, .699, 3.549, .22, 3, 1);
  windowBay(middle, 0, bayPitch, 1, 2.463, 4.594, 7.66, 1.139, 3, 2);
  podium(middle, 0, bayPitch, false);
  rail(middle, -bayPitch / 2, bayPitch / 2, .122, 8.413, 12);
  for (const s of both) {
    const points = balustrade.filter(([x]) => s * x > 0);
    for (let j = 0; j < points.length - 1; j++) {
      const [u0, z0] = points[j], [u1, z1] = points[j + 1];
      const angle = Math.atan2(z1 - z0, u1 - u0);
      const tangent = localFace(portico + (u0 + u1) / 2, south + (z0 + z1) / 2, angle);
      const d = Math.hypot(u1 - u0, z1 - z0);
      const jamb = j === 0 || j === 4;
      if (jamb) box(tangent, 0, 4.099, -.455, d + .017, 8.482, 1.043, m.facade);
      else for (const [base, h, material] of [
        [.625, 2.948, m.glass[0]], [4.286, 3.489, m.glass[2]],
      ] as const) {
        box(tangent, 0, base + h / 2, -.084, d + .028, h, .148, material);
        box(tangent, 0, base + h - .759, .031, d + .012, .084, .077, m.frame);
        for (const sign of both) {
          box(tangent, sign * (d / 2 - .023), base + h / 2, .012, .054, h, .123, m.frame);
        }
      }
      for (const [h, w, z, material] of [
        [.202, .825, .077, m.gray], [.583, .164, .181, m.light], [3.923, .721, .092, m.facade],
        [4.284, .129, .147, m.gray], [4.363, .081, .196, m.light], [8.003, .477, .083, m.facade],
        [8.207, .13, .187, m.stone], [8.341, .151, .231, m.light],
      ] as const) box(tangent, 0, h, (z - 1.317) / 2, d + (h > 8 ? .086 : .046), w, z + 1.317, material);
      rail(tangent, -d / 2, d / 2, .179, 8.409, 3);
    }
    const edge = relocate(port, s * (bayPitch * 1.5));
    box(edge, -s * .127, 4.129, .099, .323, 8.483, 1.09, m.facade);
    box(edge, -s * .077, 8.851, .41, .244, .877, .761, m.light);
    panelRelief(port, s * 1.681, 7.393, .533, .626, .709);
  }
  const galleryBack = relocate(port, 0, -.062);
  const pitch = bayPitch * .6;
  for (const i of [-2, -1, 0, 1, 2]) {
    windowBay(galleryBack, i * pitch, pitch, 2, i === 0 ? 1.269 : 1.18,
      i === 0 ? 8.456 : 9.145, 11.887, 0, 2, i === 0 ? 1 : 0, true);
  }
  box(port, 0, 8.323, .233, 10.06, .16, .9, m.stone);
  cornice(port, 0, courses[3], -.025, 10.138, .939, true);
  for (const s of both) {
    box(port, s * 1.729, 8.869, .869, .661, .948, .706, m.stone);
    pier(port, s * 1.729, .892, 8.951, 12.16, .249);
  }
  box(port, 0, 12.396, .51, 4.492, .528, 1.861, m.stone);
  cornice(port, 0, 12.914, 1.346, 4.441, .967, true);
  box(port, 0, 12.871, .431, 4.722, .496, 1.917, m.light);

  for (const [f, x, y, d] of [
    [river, -8.071, 12.669, .263], [river, 7.402, 12.643, .191], [westFace, -10.24, 12.65, .239],
    [westFace, 8.159, 12.658, .22], [eastFace, -11.952, 12.633, .234], [eastFace, 10.014, 12.662, .203],
    [street, -12.466, 12.746, .38], [street, 12.477, 12.746, .38],
  ] as const) {
    lathe(f, x, d, .567, y, .063, m.lead);
    for (const h of [1.32, 3.99, 6.06, 8.013, 10.213, 12.46]) {
      lathe(f, x, d, h, h + .082, .076, m.gray);
      box(f, x, h, d * .5, .118, .054, d, m.gray);
    }
    lathe(f, x, d, y - .054, y + .206, .088, m.lead, .152);
  }
  // Ten metres of paired glazed galleries return along the east side under
  // the lower copper hood. Keep their two end walls distinct from the main hip.
  function eastGallery() {
    const a = 1.967, b = 11.967, depth = 2.152;
    const line = [
      localFace(east + depth / 2, b, 0),
      localFace(east + depth, (a + b) / 2, -Math.PI / 2),
      localFace(east + depth / 2, a, Math.PI),
    ];
    box(eastFace, -(a + b) / 2, 6.233, depth / 2, b - a - .572, 12.783, depth - .473, m.recess);
    for (const i of each(3)) {
      const face = line[i], n = i === 1 ? 3 : 1;
      const w = i === 1 ? b - a : depth, step = w / n;
      for (const j of each(n)) {
        const u = step * (j + .5) - w * .5;
        windowBay(face, u, step, 0, step - .515, .536, 3.761, .816, n === 1 ? 2 : 3, 1);
        for (const level of [1, 2]) {
          const bottom = level === 1 ? 5.202 : 9.367, top = level === 1 ? 7.744 : 11.962;
          windowBay(face, u, step, level, step - .452, bottom, top, 0, n === 1 ? 2 : 3, level + i, true);
          rail(face, u - step / 2 + .188, u + step / 2 - .188, .137, bottom - .87, n === 1 ? 6 : 10);
          box(face, u, bottom - .073, .111, step, .115, .297, m.light);
        }
      }
      for (const k of each(n + 1)) {
        const x = step * k - w / 2;
        pilaster(face, x, .339, 4.113, 8.029);
        pilaster(face, x, .321, 8.412, 12.554);
      }
      podium(face, 0, w);
    }
    function cap(s: number): Plan {
      return [[east - .226, a + s], [east + depth - s, a + s],
        [east + depth - s, b - s], [east - .226, b - s]];
    }
    const shape = [[13.131, -.249], [13.526, -.051], [13.943, .283], [14.239, .828], [14.43, 1.446]];
    for (let i = 1; i < shape.length; i++) {
      const [bottom, inset] = shape[i - 1], [top, out] = shape[i];
      const lower = cap(inset), upper = cap(out);
      wall(g, lower, bottom, top, m.copper, upper);
      for (const k of [1, 2]) g.beam([lower[k][0], bottom, lower[k][1]], [upper[k][0], top, upper[k][1]], .073, m.seam);
    }
    g.extrude({ points: cap(1.446) }, 14.39, .082, m.seam);
  }
  eastGallery();
  // Cream external condensers and slender runoff pipes break up the
  // otherwise continuous elevations, as in the recent façade photographs.
  function condenser(f: Face, u: number, y: number, z: number, scale = 1) {
    const face = relocate(f, u, z);
    const body = (x: number, h: number, out: number, w: number, d: number, t: number, material: Mat) =>
      box(face, x * scale, y + h * scale, out * scale, w * scale, d * scale, t * scale, material);
    body(0, 0, .18, .753, .512, .343, m.gray);
    body(0, .017, .203, .738, .484, .322, m.stone);
    body(.237, -.02, .372, .036, .439, .014, m.gray);
    body(.281, .123, .374, .081, .036, .021, m.frame);
    const fan = new THREE.CylinderGeometry(.197 * scale, .197 * scale, .016 * scale, 15);
    onFace(g, face, fan.rotateX(Math.PI / 2).translate(-.069 * scale, y, .369 * scale), m.lead);
    const hoop = new THREE.TorusGeometry(.202 * scale, .011 * scale, 4, 16);
    onFace(g, face, hoop.translate(-.069 * scale, y, .386 * scale), m.gray);
    for (const i of each(7)) {
      const a = (i - 3) * .047;
      body(-.069, a, .389, 2 * Math.sqrt(.0388 - a * a), .011, .012, m.gray);
    }
    for (const sign of both) {
      body(.249 * sign, -.284, .187, .037, .054, .389, m.lead);
      body(.249 * sign, -.173, .011, .042, .251, .052, m.lead);
    }
    body(.356, -.251, .023, .032, .526, .044, m.lead);
    body(.28, -.517, .047, .174, .031, .043, m.lead);
  }
  condenser(river, -16.241, 11.441, -.013, .877);
  condenser(river, -12.24, 11.492, -.033, .875);
  condenser(westFace, -3.027, 9.287, .036, .897);
  condenser(westFace, 2.862, 13.551, -.064);
  condenser(gallery, 11.957, 13.514, -.066, .962);
  condenser(street, -13.863, 13.541, -.044);
  condenser(street, -18.201, 13.575, -.076);
  condenser(street, -15.006, 7.136, .086, .831);
  for (const u of [-13.597, -16.537, -19.402]) condenser(street, u, 1.709, .18, .883);

  // Recessed warm uplights under the gallery are part of the trim batch.
  for (const f of [river, gallery]) {
    const axes = f === gallery ? [7.894, 12.08, 16.488, 20.651] : [-20.52, -8.138, -5.52, -2.927, -.21, 2.59, 5.193];
    for (const x of axes) {
      box(f, x, 8.488, .212, .206, .121, .168, m.lead);
      box(f, x, 8.554, .212, .171, .024, .123, m.bulbs);
    }
  }
  consulateRoof(studio);
  consulateGarden(studio);
  return finishSite();
}
