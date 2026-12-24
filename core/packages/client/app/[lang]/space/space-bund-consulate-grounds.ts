import * as THREE from 'three';
import { between, length, localFace, onFace, ribbon, wall, type Face, type Plan, type Point } from './space-shanghai-block';
import { plantMaterial, tree } from './space-shanghai-planting';
import { both, each, heading, river, westFace, type Mat, type Workshop } from './space-bund-consulate-craft';
import type { Vec3 } from './space-state';

// Keep the shore path on the river side of the fence free of columns and
// branches. Surveyed street and bank coordinates are in the city frame.
const c = Math.cos(heading), s = Math.sin(heading);
const map = (x: number, z: number): Point => [c * (x + 1207) + s * (z - 850), c * (z - 850) - s * (x + 1207)];
const garden: Plan = [
  map(-1236.31, 834.436), map(-1236.43, 864.959), map(-1191.21, 880.431), map(-1177.784, 879.891),
  map(-1177.521, 836.643), map(-1204.653, 835.692), map(-1209.562, 835.413),
];
const levels = [.017, 1.148, 1.148, 1.148, .018, .018, .018];

export function consulateGarden(studio: Workshop) {
  const { g, m, finish, paint, box, lathe, ball, rod } = studio;
  const paving = finish('stone paths', 0xa7a39a, .032, .897, .039);
  const gravel = finish('gravel beds', 0x82765d, .015, .937, .038);
  const pine = paint('hedge', 'box hedges', 0x445c34, .012, .951, .038);
  const lawn = paint('hedge', 'grass terraces', 0x60784c, .021, .902, .054);
  const bars = paint('iron', 'malachite ironwork', 0x354737, .378, .5, .031);
  const bark = finish('tree bark', 0x504335, .019, .9, .041);
  const leaf = plantMaterial(finish('mature tree crowns', 0x647039, .013, .87, .001));
  const frond = finish('palm fronds', 0x536729, .017, .881, .031);
  frond.side = THREE.DoubleSide;
  const lamp = finish('opal lamps', 0xffdfa1, .141, .322, 1.794);
  const white = finish('white camellias', 0xf3d5b4, .019, .741, .107);

  g.extrude({ points: garden }, -.326, .383, paving);
  const turf = (points: Plan, y: number, mat: Mat = lawn) =>
    g.extrude({ points }, .019, y - .019, mat);

  // Four distinct garden levels rise from the sill to meet the public
  // embankment. The broad gap between the beds reads as a garden path.
  turf([map(-1236.1, 838.09), map(-1230.34, 838.11), map(-1230.66, 857.699),
    map(-1231.6, 863.877), map(-1236.32, 862.4)], .283);
  turf([map(-1236.1, 864.889), map(-1235.78, 860.299), map(-1215.377, 863.931),
    map(-1210.106, 865.769), map(-1212.198, 872.051)], .408);
  turf([map(-1210.01, 872.906), map(-1208.498, 865.877), map(-1187.303, 869.246),
    map(-1186.232, 879.392), map(-1191.413, 880.403)], .461);
  turf([map(-1186.268, 866.041), map(-1181.961, 857.982), map(-1181.615, 840.772),
    map(-1177.739, 840.942), map(-1177.904, 877.907), map(-1184.002, 877.846)], .34);
  turf([map(-1236.317, 864.992), map(-1235.967, 861.953), map(-1190.378, 877.573),
    map(-1177.917, 876.931), map(-1177.912, 879.74), map(-1191.21, 880.382)], .801, gravel);
  turf([map(-1236.307, 864.921), map(-1235.946, 862.819), map(-1190.689, 878.561),
    map(-1177.923, 878.152), map(-1177.938, 879.787), map(-1191.21, 880.39)], 1.155);
  for (const [u, z, w, d] of [[-14.9, -12.351, 11.991, 1.64], [15.672, -13.22, 8.18, 2.08]]) {
    const f = localFace(u, z, 0);
    box(f, 0, .228, 0, w, .311, d, m.gray);
    box(f, 0, .449, 0, w - .21, .247, d - .322, pine);
  }

  function segment(start: Point, end: Point, from: number, to: number, bank: boolean, gate = false) {
    const w = length(start, end), count = Math.max(1, Math.round(w / (bank ? 5.36 : 4.842)));
    const angle = Math.atan2(end[1] - start[1], end[0] - start[0]);
    const p = localFace(...start, angle);
    const step = w / count;
    const height = (u: number) => from + (to - from) * u / w;
    const plinth = bank ? .312 : .549;
    const material = bank ? bars : m.dark;
    for (let i = 0; i < count; i++) {
      const u = i * step, y = height(u);
      const top = y + (bank ? 1.946 : 2.984);
      const width = bank ? .24 : .399;
      box(p, u, (top - .171) / 2, 0, width, top + .171, width, m.stone);
      box(p, u, top - .144, 0, width + .049, .112, width + .049, m.gray);
      box(p, u, top - .04, 0, width + .138, .098, width + .138, m.light);
      if (!bank) {
        box(p, u, top + .049, 0, .34, .118, .332, m.stone);
        box(p, u, y + .267, 0, .438, .693, .448, m.gray);
      } else {
        lathe(p, u, 0, top, top + .121, .087, bars);
        ball(p, u, top + .205, 0, .111, .113, .111, lamp);
      }
    }
    if (gate) return;
    for (const i of each(count)) {
      const x = i * step;
      const f: Face = (u, h, z = 0) => p(x + u, height(x + u) + h, z);
      const h = Math.max(height(x), height(x + step));
      box(f, step / 2, plinth / 2 - h / 2 - .046, 0, step, plinth + h + .079, .258, m.base);
      box(f, step / 2, plinth + .043, 0, step, .116, .332, m.light);
      const pickets = Math.ceil(step / (bank ? .173 : .154));
      const railHeight = (t: number) => bank ? 1.624 : 2.183 + .387 * (t * 2 - 1) ** 2;
      for (const dy of [plinth + .184, plinth + .372]) box(f, step / 2, dy, 0, step, .04, .064, material);
      for (const dy of [-.161, 0]) {
        const samples = bank ? 1 : 8;
        for (const k of each(samples)) {
          const t0 = k / samples, t1 = (k + 1) / samples;
          rod(f, [t0 * step, railHeight(t0) + dy, .01], [t1 * step, railHeight(t1) + dy, .01], .051, material);
        }
      }
      for (let k = 1; k < pickets; k++) {
        const t = k / pickets, u = step * t, top = railHeight(t);
        box(f, u, (top + plinth) / 2 + .095, 0, .027, top - plinth + .081, .035, material);
        if (!bank && k % 2 === 0) {
          g.add(new THREE.OctahedronGeometry(1).scale(.053, .121, .049), material, f(u, top + .198, 0));
        }
      }
      if (!bank) {
        for (const k of each(8)) {
          const t = (k + .5) / 8;
          const curl = new THREE.TorusGeometry(.154, .016, 3, 8).scale(1.12, .634, 1);
          onFace(g, f, curl.translate(t * step, railHeight(t) - .067, .018), material);
        }
      } else {
        for (const sign of [-1, 1]) {
          const u = step * (.5 + .186 * sign);
          box(f, u, .464, -.222, 1.259, .265, .352, m.gray);
          box(f, u, .648, -.231, 1.148, .164, .248, pine);
          for (const k of each(7)) {
            const x = u + (k - 3) * .147;
            const dy = Math.sin(x * 24.118);
            g.add(new THREE.IcosahedronGeometry(.064 + .009 * dy), k % 3 ? white : m.accent, f(x, .753 + .047 * dy, -.232));
          }
        }
      }
    }
  }
  garden.forEach((p, i) => {
    const n = (i + 1) % garden.length;
    segment(p, garden[n], levels[i], levels[n], i === 1 || i === 2, i === 5);
  });

  // Plane trees, cedar and palms follow the public silhouette. Offset
  // the central tree east of the gable so it never clips the balcony.
  for (const [x, z, y, h, radius] of [
    [-1207.89, 868.416, .451, 10.661, 4.56], [-1204.33, 868.543, .456, 9.872, 3.78],
    [-1210.971, 867.551, .423, 7.95, 3.28], [-1199.377, 870.106, .451, 5.976, 2.426],
    [-1206.784, 870.849, .401, 6.817, 2.611], [-1211.556, 868.691, .391, 5.736, 2.237],
    [-1232.7, 841.082, .284, 8.117, 2.667], [-1232.496, 856.769, .284, 9.717, 2.757],
    [-1230.99, 862.341, .403, 4.922, 2.101], [-1180.547, 847.94, .321, 7.481, 2.881],
    [-1179.54, 871.38, .322, 6.431, 2.052], [-1181.09, 840.59, .329, 6.93, 2.78],
    [-1230.36, 838.796, .053, 8.619, 3.093], [-1215.368, 836.831, .054, 6.662, 1.93],
    [-1197.391, 837.663, .054, 7.298, 2.218],
  ]) {
    const [u, v] = map(x, z);
    tree(g, [u, y, v], h, radius, bark, leaf);
  }
  for (const [x, z, h, r] of [
    [-1219.51, 863.64, 4.731, 1.721], [-1227.79, 860.13, 5.076, 1.692],
    [-1197.315, 871.72, 6.327, 1.998], [-1214.87, 868.33, 4.042, 1.408],
    [-1184.39, 871.447, 4.246, 1.372], [-1223.791, 864.116, 3.855, 1.254],
  ]) {
    const [px, pz] = map(x, z);
    const loc = localFace(px, pz, 0);
    lathe(loc, 0, 0, .111, h + .11, .158, bark, .105, 9);
    for (const k of each(11)) {
      const radius = .115 + k * .004;
      g.add(new THREE.CylinderGeometry(radius, radius + .013, .061, 8, 1, true), bark, loc(0, h - .092 - k * .141, 0));
    }
    // A pleated fan is made of individual tapering fingers, each with
    // a different droop. Their common rachis bends above the crown.
    for (const k of each(15)) {
      const angle = k * 2.401 + x;
      const d = r * (.601 + k * .021 + .067 * Math.sin(k * 3.323));
      const reach = localFace(px, pz, angle);
      const elevation = 1.376 - .112 * k;
      const rise = Math.cos(elevation);
      const tilt = Math.sin(elevation);
      const stem = d * .319;
      rod(reach, [0, h - .089, 0], [rise * stem, h + tilt * stem, 0], .041, frond);
      for (const finger of each(7)) {
        const side = (finger - 3) / 3;
        const extent = d * (.639 - .116 * Math.abs(side) + .05 * Math.sin(k + finger * 3.92));
        const edge = (sign: number): Vec3[] => each(5).map(j => {
          const t = j / 4;
          const curve = Math.sin(t * Math.PI);
          const spine = t * extent;
          const z = spine * side * .518 + sign * (.081 * curve + .006);
          return reach(rise * (stem + spine) + (.108 + .063 * side) * curve,
            h + tilt * (stem + spine) - (.225 + .027 * k) * t * t + sign * curve * .02, z);
        });
        ribbon(g, edge(-1), edge(1), frond);
      }
    }
  }
  // Use the existing packed atlas for small sprays too. The angular stems
  // and drooping, irregular tiers distinguish the deodar from the planes.
  function spray(a: Vec3, b: Vec3, width: number, turn: number) {
    const start = new THREE.Vector3(...a), axis = new THREE.Vector3(...b).sub(start);
    const across = new THREE.Vector3(Math.cos(turn), .28 * Math.cos(turn * 3.15), Math.sin(turn));
    across.cross(axis).normalize().multiplyScalar(width);
    const direction = new THREE.Vector3().crossVectors(axis, across).normalize();
    if (direction.y < 0) direction.negate();
    const positions: number[] = [], normals: number[] = [];
    for (const [side, tip] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) {
      const point = start.clone().addScaledVector(axis, tip).addScaledVector(across, side);
      positions.push(...point.toArray());
      normals.push(...direction.toArray());
    }
    const card = new THREE.BufferGeometry();
    card.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    card.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    card.setAttribute('uv', new THREE.Float32BufferAttribute([.002, .995, .445, .995, .002, .005, .445, .005], 2));
    card.setIndex([0, 1, 2, 2, 1, 3]);
    g.add(card, leaf);
  }
  const [cx, cz] = map(-1232.207, 849.336);
  const cedar = localFace(cx, cz, 0);
  lathe(cedar, 0, 0, .28, 14.421, .223, bark, .019, 11);
  for (const i of each(73)) {
    const t = i / 73;
    const h = 2.691 + 11.414 * t + .146 * Math.sin(i * 11.75);
    const r = (.37 + 2.689 * (1 - t)) * (.963 + .145 * Math.sin(i * 3.785));
    const angle = i * 2.399;
    const arm = localFace(cx, cz, angle);
    rod(arm, [0, h, 0], [r * .944, h - .117, 0], .017 + .053 * (1 - t), bark);
    for (const k of each(13)) {
      const reach = r * (.095 + k * .066);
      const s = k % 2 ? 1 : -1;
      const drop = -.537 * (k / 13) ** 2 + .128 * Math.cos(k) + .23 * t;
      const span = .34 + .51 * (1 - t) + .131 * Math.sin(i * .974 + k);
      const a = arm(reach, h - .074 * reach / r, 0);
      const b = arm(reach + span * .618, h + drop, span * s * .611);
      spray(a, b, .327 * span, angle + .078 * i + k);
      spray(a, b, .271 * span, angle + .078 * i + k + 1.32);
    }
  }
  // Climbing vines on the curved west sill and planting at the foot of
  // the rail. They leave the full public walkway clear.
  for (const face of [river, westFace]) {
    const corner = face === river ? -20.84 : 9.35;
    const sign = face === river ? 1 : -1;
    for (const i of each(69)) {
      const x = corner + sign * (i / 68) * (face === river ? 2.36 : 4.562);
      const y = 8.396 + .04 * Math.sin(i * 21.37);
      const extent = .269 + .63 * (.5 + .5 * Math.cos(i * .24)) + .18 * Math.sin(i * 3.721);
      const a = face(x, y, .127);
      for (const k of both) {
        const b = face(x + k * .184, y - extent, .356 + .064 * Math.cos(i));
        spray(a, b, .174, i * .62 + k);
      }
    }
  }
  for (const [x, z, h, size, n] of [
    [-1189.846, 872.91, .424, 2.381, 32], [-1191.127, 876.713, .449, 2.496, 29],
    [-1226.118, 861.234, .247, 4.103, 47], [-1218.668, 865.18, .372, 3.824, 43],
    [-1202.119, 868.662, .426, 4.266, 57], [-1193.166, 873.889, .533, 5.083, 65],
    [-1181.631, 873.889, .296, 4.933, 56], [-1233.143, 858.724, .316, 3.861, 39],
  ]) {
    const axis = localFace(...map(x, z), .216);
    for (const i of each(n)) {
      const u = size * (i / n - .5), v = .332 * Math.cos(i * 27.57);
      const rise = .34 + .691 * Math.abs(Math.sin(i * 8.812));
      const a = axis(u, h, v), b = axis(u + Math.sin(i) * .478, h + rise, .516 * Math.cos(i));
      spray(a, b, .326, i * .726);
      spray(a, b, .267, i * .726 + .984);
    }
  }

  riversidePavilion(studio, bars);
}

function riversidePavilion(studio: Workshop, iron: Mat) {
  const { g, m, box, rod, lathe, ball } = studio;
  const [x, z] = map(-1186.366, 873.013);
  const f = localFace(x, z, 0);
  // The historical-building plaque describes six sides. The metal dome
  // above has twelve facets, so a seam lands over every other mullion.
  const outline = (r: number, n = 6): Plan => each(n).map(i => {
    const angle = i * Math.PI * 2 / n;
    return [x + r * Math.cos(angle), z + r * Math.sin(angle)];
  });
  g.extrude({ points: outline(2.611) }, .016, .657, m.gray);
  g.extrude({ points: outline(2.546) }, .628, .304, m.light);
  const perimeter = outline(2.323);
  for (const i of each(perimeter.length)) {
    const left = perimeter[i], right = perimeter[(i + 1) % perimeter.length], w = length(left, right);
    const [u, v] = between(left, right, .5);
    const panel = localFace(u, v, Math.atan2(right[1] - left[1], right[0] - left[0]));
    box(panel, 0, 2.136, .072, w - .098, 2.677, .104, m.glass[i % 3 === 1 ? 2 : i % 2]);
    box(panel, 0, 2.873, -.014, w, .068, .116, iron);
    for (const k of both) {
      box(panel, k * w / 6, 2.146, -.014, .052, 2.633, .116, iron);
      box(panel, k * (w / 2 - .079), 2.141, -.013, .065, 2.677, .128, m.stone);
    }
    box(panel, 0, 1.237, -.021, w, .051, .119, iron);
    box(panel, 0, 3.407, -.02, w + .035, .087, .194, iron);
    box(panel, 0, 3.568, -.039, w + .063, .211, .372, m.stone);
    lathe(panel, -w / 2, 0, .948, 3.49, .078, m.gray, .065, 9);
    lathe(panel, -w / 2, 0, 3.319, 3.511, .071, m.light, .135, 9);
  }
  g.extrude({ points: outline(2.701, 12) }, 3.606, .111, m.seam);
  const profile = [[3.641, 2.755], [3.861, 2.448], [4.398, 2.212], [4.829, 1.823],
    [5.219, 1.346], [5.533, .749], [5.631, .15]];
  for (let i = 1; i < profile.length; i++) {
    const [a, r] = profile[i - 1], [b, t] = profile[i];
    const lo = outline(r, 12), hi = outline(t, 12);
    wall(g, lo, a, b, m.copper, hi);
    for (let k = 0; k < lo.length; k += 2) {
      rod(f, [lo[k][0] - x, a, lo[k][1] - z], [hi[k][0] - x, b, hi[k][1] - z], .049, m.seam);
    }
  }
  lathe(f, 0, 0, 5.58, 5.91, .176, m.lead, .079);
  ball(f, 0, 5.94, 0, .116, .138, .116, m.seam);
}
