import * as THREE from 'three';
import { length, offsetPoint, onFace, ribbon, type Plan, type Point } from './space-shanghai-block';
import { bundFlag } from './space-bund-flag';
import { pair, pi, scrollBand, steps, type MerchantsModel } from './space-bund-merchants-model';
import { roundel } from './space-bund-merchants-portal';

function entablature(model: MerchantsModel) {
  const { g, m, width, plan, street, off, edge, arc, relief, mould, carving, box } = model;
  const north = edge(plan[18], plan[0]);
  const sideWidth = length(plan[18], plan[0]);
  const illuminated = model.finish('lit tympanum carving', 0xd1cdbc, .041, .83, .91);
  // Continuous, mitred lip over the street corner. A pair of square
  // ends here would give coplanar faces in an aerial view.
  const turn = [plan[17], plan[18], plan[0]];
  for (const [y, z, h, d, mat] of [[13.673, .041, .454, .51, m.grey], [13.578, .036, .108, .597, m.trim],
    [13.825, .026, .135, .698, m.light], [13.921, .04, .071, .778, m.trim]] as const) {
    const path = (v: number): Plan => [
      [turn[0][0] - d * .543, v], offsetPoint(turn, 1, v),
      [turn[2][0] + v, turn[2][1] - d * .514],
    ];
    model.slab([...path(z + d / 2), ...path(z - d / 2).reverse()], y - h / 2, y + h / 2, mat);
  }
  for (const face of [street, north]) {
    const w = face === street ? width : sideWidth;
    const f = face === street ? face : off(face, w / 2);
    const start = -w / 2 - .212, end = w / 2 + .212;
    scrollBand(model, f, start, end, 13.114, .224, .482, Math.round(w / .582), m.light);
    const n = Math.floor(w / .309);
    for (const i of steps(n))
      box(f, start + (i + .5) * (end - start) / n, 13.696, .312, .158, .128, .147, m.light);
  }
  // The lower cornice returns around the angled southern bay.
  for (const [a, b] of [[11, 12], [12, 15], [15, 16], [16, 17]]) {
    const f = edge(plan[a], plan[b]), span = length(plan[a], plan[b]);
    scrollBand(model, f, .002, span, 13.11, .224, .441, Math.round(span / .613), m.light);
    const n = Math.round(span / .341);
    for (const i of steps(n)) box(f, span * (i + .5) / n, 13.347, .264, .155, .111, .126, m.trim);
  }
  roundel(model, street, 0, 13.124, .314, .429);
  for (const s of pair) {
    const f = off(street, 8.054 * s);
    const base = 13.881;
    // Independent gables, with their mouldings returned over the slope.
    relief(f, [[-3.028, base], [0, 15.758], [3.028, base]], -1.027, 1.324, m.trim);
    for (const [w, apex, bottom, thickness, z] of [
      [3.124, 15.896, 13.94, .116, .513], [3.01, 15.702, 13.866, .074, .461],
      [2.832, 15.518, 13.839, .075, .394],
    ]) {
      relief(f, [[-w, bottom], [0, apex], [w, bottom], [w - .171, bottom - thickness + .104],
        [0, apex - thickness], [-w + .171, bottom - thickness + .104]], -.961, z + .961, m.light);
    }
    box(f, 0, base + .029, .268, 6.112, .114, .43, m.light);
    for (const d of pair) {
      for (const i of steps(11)) {
        const u = .126 + i * .244;
        box(f, u * d, 15.537 - .612 * u, .355, .142, .148, .146, m.light);
      }
    }
    // The centre is a blank oval cartouche, framed by a wreath and two
    // mirrored relief scrolls. No extra coat of arms is added to it.
    const cy = 14.609;
    const oval = new THREE.SphereGeometry(.321, 16, 9).scale(.84, 1.057, .376);
    onFace(g, f, oval.translate(0, cy, .285), illuminated);
    mould(f, 0, cy, .386, .246, .318, .053, .099, illuminated, 24, pi * 2);
    mould(f, 0, cy, .338, .342, .411, .027, .053, m.light, 24, pi * 2);
    // A bead chain frames the smooth oval. Each little boss sits in the
    // annular stone below it and catches the oblique light on the gable.
    for (const i of steps(40)) {
      const a = i * pi / 20;
      g.add(new THREE.OctahedronGeometry(.021), m.light, f(.268 * Math.cos(a), cy + .339 * Math.sin(a), .394));
    }
    for (const i of [-1, 0, 1]) {
      const x = i * .069, tip = i ? 15.269 : 15.368;
      relief(f, [[x * .48, 15.018], [x * 1.41 - .032, tip - .093], [x * 1.76 - .036, tip - .031],
        [x * 1.81, tip], [x * 1.76 + .036, tip - .031], [x * 1.41 + .032, tip - .093]], .293, .058, m.light);
    }
    for (const d of pair) {
      const path = (points: Plan, r = .041) => {
        const curve = new THREE.SplineCurve(points.map(([u, y]) => new THREE.Vector2(d * u, 14 + y)));
        carving(f, curve.getPoints(points.length * 2).map(p => [p.x, p.y]), .298, r, .057, illuminated);
      };
      path([[.016, 1.026], [.022, 1.148], [.178, 1.219], [.232, 1.179], [.216, 1.053],
        [.358, .977], [.421, 1.031]], .03);
      path([[.074, .194], [.176, .147], [.242, .078], [.512, .054], [.813, .125]], .037);
      path([[.478, .577], [.633, .758], [.904, .877], [1.119, .746]], .029);
      path([[.886, .56], [1.058, .49], [1.122, .365], [1.056, .267]], .024);
      path([[.241, .24], [.37, .328], [.59, .618], [.787, .732], [1.05, .64], [1.192, .393],
        [1.153, .188], [1.005, .111], [.822, .169], [.791, .337], [.901, .446], [1.013, .405], [1.034, .309]]);
      path([[.335, .482], [.473, .811], [.602, .923], [.746, .903], [.918, .789]], .032);
      path([[.506, .388], [.694, .197], [.608, .084], [.432, .16], [.492, .224]], .056);
      path([[1.093, .698], [1.451, .466], [1.533, .262], [1.382, .153], [1.314, .276], [1.373, .362]], .037);
      path([[1.419, .453], [1.753, .363], [1.927, .137], [2.142, .107]], .048);
      // The larger volutes each enclose a small six-petalled flower.
      for (const i of steps(6)) {
        const a = i * pi / 3;
        const petal = (r: number, angle = 0): Point =>
          [d * (.939 + r * Math.cos(a + angle)), 14.411 + .913 * r * Math.sin(a + angle)];
        carving(f, [petal(.021), petal(.129, -.274), petal(.186), petal(.125, .247), petal(.026)],
          .312, .017, .049, m.light);
      }
      g.add(new THREE.IcosahedronGeometry(.04), illuminated, f(d * .939, 14.411, .353));
      for (const i of steps(6)) {
        const a = -.993 + .405 * i;
        const p = (r: number, da: number): Point =>
          [d * r * Math.cos(a + da), cy + 1.15 * r * Math.sin(a + da)];
        carving(f, [p(.335, 0), p(.417, -.079), p(.48, .115)], .31, .036, .063, m.light);
      }
      carving(f, arc(d * 1.736, 14.162, .081, .076, 10, 0, pi * 2), .298, .025, .049, m.light);
    }
  }
}

export function merchantsRoof(model: MerchantsModel) {
  const { g, m, finish, street: f, plan, box, edge, slab, beam, relief, mould } = model;
  entablature(model);

  // The street photograph shows slate hips either side of a recessed
  // fourth-floor room. The two rear projections below the deck keep
  // separate flat roofs. No part of the adjacent building is included.
  const rim = [9, 10, 11, 12, 15, 16, 17, 18, 0].map(i => plan[i]);
  const ridge: Plan = [[-14.81, -12.524], [-14.975, -10.357], [-14.123, -9.658], [-13.977, -5.174],
    [-13.216, -4.218], [-10.338, -4.196], [-9.612, -3.176], [8.22, -3.176], [8.865, -11.388]];
  const deck = 15.326;
  const low = rim.map(([x, z], i) => f(x, i < 6 ? 13.432 : 13.842, z));
  const high = ridge.map(([x, z]) => f(x, deck, z));
  for (const i of steps(rim.length)) {
    const j = (i + 1) % rim.length;
    if (i !== 6) ribbon(g, [high[i], high[j]], [low[i], low[j]], m.tiles);
    if (i === 5 || i === 8) {
      const underneath = (k: number) => f(rim[k][0], 13.39, rim[k][1]);
      ribbon(g, [low[i], low[j]], [underneath(i), underneath(j)], m.trim);
    }
    g.beam(low[i], high[i], .097, m.tiles);
  }
  const terrace = 5.355;
  for (const s of pair) {
    const i = s < 0 ? 6 : 7;
    const front = f(s * terrace, 13.842, 0), top = f(s * terrace, deck, -3.176);
    const join = f(s * terrace, 13.837, -3.176);
    ribbon(g, s < 0 ? [high[i], top] : [top, high[i]], s < 0 ? [low[i], front] : [front, low[i]], m.tiles);
    // Close each diagonal cheek of the open terrace, rather than placing
    // the glass across the outside of an unbroken roof plane.
    const pts = (s < 0 ? [top, front, join] : [top, join, front]).flat();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 0, 0, 0], 2));
    geo.computeVertexNormals();
    g.add(geo, m.grey);
  }
  box(f, 0, 13.69, -1.677, 10.742, .387, 3.34, m.paving);
  box(f, 0, 14.631, -3.114, 10.936, 1.629, .247, m.trim);
  for (const i of [-1, 0, 1]) {
    const x = i * 3.454;
    box(f, x, 14.567, -2.967, 3.124, 1.21, .113, i ? m.shade : m.glass);
    for (const k of [-2, -1, 0, 1, 2]) box(f, x + k * .762, 14.574, -2.893, .041, 1.238, .068, m.bronze);
    for (const y of [13.994, 14.509, 15.15]) box(f, x, y, -2.889, 3.134, .043, .078, m.bronze);
  }
  slab(ridge, deck - .065, deck + .11, m.paving);
  const cap = ridge.map(([x, z]) => f(x, deck + .142, z));
  for (const i of steps(cap.length)) g.beam(cap[i], cap[(i + 1) % cap.length], .139, m.trim);
  box(f, 0, deck + .016, -3.044, 10.952, .152, .681, m.light);
  for (const i of steps(13)) box(f, (i - 6) * .873, 14.08, -.128, .028, .384, .028, m.iron);
  box(f, 0, 14.278, -.131, 10.533, .028, .029, m.bronze);

  // A row of small gables breaks the roof towards Fuzhou Road.
  const north = edge(plan[18], plan[0]);
  for (const x of [2.814, 6.762, 10.712]) {
    const at = model.off(north, x, -.712);
    relief(at, [[-1.031, 13.874], [1.031, 13.874], [1.031, 14.954],
      [0, 15.729], [-1.031, 14.954]], -2.099, 2.097, m.trim);
    for (const q of pair) {
      const u = .368 * q;
      const arch: Plan = [[u + .285, 14.107], ...model.arc(u, 14.604, .285, .294, 10), [u - .285, 14.107]];
      relief(at, arch, .009, .032, m.shade);
      mould(at, u, 14.604, .101, .282, .298, .083, .105, m.light, 10);
      box(at, u, 14.592, .06, .587, .042, .054, m.bronze);
      box(at, u, 14.42, .053, .036, .555, .059, m.bronze);
    }
    for (const [w, y, z, mat] of [[1.069, 15.761, .114, m.grey], [1.154, 15.869, .182, m.tiles]] as const) {
      relief(at, [[-w, y - .812], [0, y], [w, y - .812], [w - .054, y - .893], [0, y - .119], [-w + .054, y - .893]],
        -2.499, z + 2.499, mat);
    }
    box(at, 0, 14.101, .027, 1.81, .107, .176, m.stone);
  }

  for (const start of [1, 5]) {
    const path = plan.slice(start, start + 4);
    slab(path, 13.418, 13.602, m.paving);
    const points = path.map(([x, z]) => f(x, 13.669, z));
    for (const i of steps(3)) g.beam(points[i], points[i + 1], .129, m.grey);
  }
  // Low housings and vents kept back from the parapet, following the
  // servicing visible above the ridge in the oblique river photograph.
  for (const [x, z, count] of [[-8.41, -9.815, 3], [2.225, -9.333, 2]]) {
    box(f, x, 15.518, z, count * 1.317 + .192, .171, 1.518, m.grey);
    for (const i of steps(count)) {
      const cx = x + (i - (count - 1) / 2) * 1.318;
      box(f, cx, 15.901, z, 1.223, .623, 1.243, m.trim);
      box(f, cx, 16.217, z, 1.25, .042, 1.261, m.light);
      g.add(new THREE.CylinderGeometry(.411, .425, .04, 14), m.iron, f(cx, 16.254, z));
      for (const u of [-.298, -.197, -.096, 0, .096, .197, .298])
        box(f, cx, 16.282, z + u, 2 * Math.sqrt(.171 - u * u), .024, .026, m.grey);
      for (const k of steps(4)) box(f, cx, 15.764 + k * .093, z - .623, 1.069, .038, .047, m.reveal);
    }
  }
  // Secondary slim aerial, visible to the left of the flag in both
  // the frontal 2026 photograph and the view from the south.
  model.turn(f, -4.913, 15.422, -5.31, [[.038, 0], [.034, 1.913], [.014, 4.01]], m.trim, 6);
  const mastZ = -4.025;
  box(f, 0, 15.522, mastZ, .704, .186, .69, m.grey);
  bundFlag(g, finish, f(0, 15.597, mastZ), 4.268, 2.264, .033);
  for (const s of pair) {
    for (const q of pair) {
      box(f, .408 * s, 15.755, mastZ + .406 * q, .03, .648, .03, m.bronze);
    }
    beam(f, [.408 * s, 16.085, mastZ - .419], [.408 * s, 16.085, mastZ + .419], .031, m.bronze);
    beam(f, [-.408, 16.085, mastZ + .406 * s], [.408, 16.085, mastZ + .406 * s], .03, m.bronze);
  }
}
