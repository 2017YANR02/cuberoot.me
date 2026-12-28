import * as THREE from 'three';
import { localFace, onFace, ribbon, wall, type Face, type Plan, type Point } from './space-shanghai-block';
import { east, pair, sequence, shaftZ, south, stair, tower, upperZ, type Corner, type Lyceum, type Mat } from './space-bund-lanxin-kit';

// The tower has a glazed lantern, not a clock dial. The lower aedicule
// and the lantern share the steel radial fanlight but differ in depth.
function archedLight(k: Lyceum, f: Face, x: number, bottom: number, spring: number,
  radius: number, z: number, surround: Mat, large: boolean) {
  const { g, m, box, prism } = k;
  const depth = large ? .372 : .265, glass = z - depth, h = spring - bottom;
  const arc = (r: number, a: number): Point => [x + r * Math.cos(a), spring + r * Math.sin(a)];
  const circle = (r: number): Plan => sequence(21).map(i => arc(r, i * Math.PI / 20));
  const opening: Plan = [[x - radius, bottom], [x + radius, bottom], ...circle(radius)];
  const edge = (at: number) => [...opening, opening[0]].map(([u, y]) => f(u, y, at));
  ribbon(g, edge(glass), edge(z), m.cove);
  const face = (outline: Plan, d: number, mat: Mat) => {
    const profile = new THREE.Shape(outline.map(([a, b]) => new THREE.Vector2(a, b)));
    onFace(g, f, new THREE.ShapeGeometry(profile).translate(0, 0, d), mat);
  };
  face(opening, glass, large ? m.light : m.glass[0]);
  const end = spring + radius + .061;
  face([...circle(radius), [x - radius, end], [x + radius, end]], z, surround);

  const curve = (inner: number, outer: number, at: number, d: number, mat: Mat) =>
    prism(f, [...circle(outer), ...circle(inner).reverse()], at, d, mat);
  curve(radius - .06, radius + .005, glass - .004, .098, m.iron);
  curve(radius, radius + .138, z - .034, .11, m.trim);
  curve(radius + .138, radius + .196, z - .025, .139, m.stone);
  curve(radius + .196, radius + .236, z - .018, .159, m.trim);
  curve(radius * .38, radius * .38 + .029, glass + .024, .048, m.iron);
  const slim = large ? .045 : .031;
  for (let i = 1; i < 8; i++) {
    const a = i * Math.PI / 8;
    g.beam(f(...arc(radius * .38, a), glass + .065), f(...arc(radius - .022, a), glass + .065), slim, m.iron);
  }
  for (const s of pair) {
    box(f, x + s * (radius - .031), bottom + h / 2, glass + .043, .068, h + .006, .088, m.iron);
    box(f, x + s * (radius + .095), bottom + h / 2, z + .033, .204, h + .012, .103, m.stone);
    box(f, x + s * (radius + .192), bottom + h / 2, z + .085, .067, h, .094, m.trim);
  }
  for (const t of [-.53, 0, .53]) box(f, x + t * radius, bottom + h / 2, glass + .045, slim, h, .067, m.iron);
  for (const t of [0, .1, .49, .94, 1]) {
    box(f, x, bottom + t * h, glass + .062, 2 * radius - .009, t === 1 ? .119 : slim, .072, m.iron);
  }
  if (large) {
    const y = spring + radius;
    prism(f, [[x - .119, y - .06], [x + .119, y - .06], [x + .211, y + .31],
      [x - .211, y + .31]], z + .008, .222, m.trim);
    box(f, x, bottom - .082, z + .092, radius * 2 + .705, .148, .387, m.trim);
  }
}

function pediment(k: Lyceum) {
  const { g, box, m, prism, cylinder } = k;
  const z = shaftZ;
  // Stone corbels, a solid balustrade and two turned columns support the
  // triangular hood over the sixth-floor arched sash.
  for (const s of pair) {
    const x = stair + s * .909;
    for (const [lo, hi, out, w] of [[17.21, 17.36, .147, .221], [17.36, 17.525, .226, .274],
      [17.525, 17.684, .354, .282], [17.684, 17.81, .421, .383]]) {
      box(east, x, (lo + hi) / 2, z + out / 2 - .017, w, hi - lo, out, m.cove);
    }
    g.beam(east(x, 17.372, z + .098), east(x, 17.73, z + .606), .18, m.stone, .239);
    box(east, x, 18.708, z + .506, .387, .17, .41, m.trim);
    cylinder(east, x, 18.867, z + .505, .191, .16, m.column, .153, 18);
    cylinder(east, x, 19.944, z + .505, .148, 2.043, m.column, .118, 18);
    for (const [y, r, h] of [[18.932, .178, .056], [20.891, .147, .072], [20.992, .177, .11]]) {
      cylinder(east, x, y, z + .505, r, h, m.trim, r + .011, 16);
    }
    box(east, x, 21.073, z + .505, .372, .096, .411, m.trim);
    box(east, x, 19.953, z + .063, .318, 2.273, .173, m.trim);
  }
  for (const [lo, hi, w, d, mat] of [
    [17.788, 17.95, 2.232, .665, m.cove], [17.95, 18.07, 2.351, .762, m.trim],
    [18.07, 18.55, 2.251, .702, m.stone], [18.55, 18.675, 2.416, .783, m.trim],
    [21.1, 21.278, 2.283, .719, m.stone], [21.278, 21.354, 2.376, .766, m.trim],
    [21.354, 21.51, 2.421, .792, m.cove], [21.51, 21.65, 2.55, .816, m.trim],
  ] as const) box(east, stair, (lo + hi) / 2, z + d / 2 - .021, w, hi - lo, d, mat);
  box(east, stair, 18.317, z + .689, 1.408, .334, .056, m.trim);
  box(east, stair, 18.317, z + .712, 1.243, .245, .041, m.stone);
  const peak = (w: number, h: number, low: number): Plan => [[stair - w, low], [stair + w, low], [stair, low + h]];
  prism(east, peak(1.213, .615, 21.64), z - .029, .791, m.stone);
  prism(east, peak(.893, .45, 21.708), z + .749, .034, m.cove);
  for (const [w, h, y, t, base, d] of [[1.282, .636, 21.576, .115, -.01, .808],
    [.938, .461, 21.616, .054, .726, .066]]) {
    const bottom = peak(w, h, y), top = peak(w, h, y + t);
    prism(east, [bottom[0], bottom[2], bottom[1], top[1], top[2], top[0]], z + base, d, m.trim);
  }
  for (const i of sequence(15)) box(east, stair + (i - 7) * .152, 21.432, z + .761, .089, .125, .071, m.trim);
}

function stairWindows(k: Lyceum) {
  const { m, facade, box, pane, reveal, frame, cylinder } = k;
  const side = localFace(tower, shaftZ, -Math.PI / 2);
  const upper = [
    { x: 2.54, w: 1.62, lo: 18.69, hi: 21.05 },
    { x: 2.54, w: 1.62, lo: 22.95, hi: 24.63 },
  ];
  facade(side, 0, shaftZ - upperZ, 18.64, 25.54, 0, m.brick, upper);
  pane(side, (shaftZ + .12) / 2, 11.763, 0, shaftZ + .12, 13.754, m.brick);
  const arched = { x: stair, w: 1.212, lo: 18.664, hi: 20.51 + .606 + .061 };
  const slits = [[5.16, 6.862], [8.766, 10.41], [12.33, 13.93], [15.905, 16.974], [22.95, 24.43]]
    .map(([lo, hi]) => ({ x: stair, lo, hi, w: 1.014 }));
  facade(east, south, tower, 4.886, 25.54, shaftZ, m.brick, [...slits, arched]);
  archedLight(k, east, stair, arched.lo, 20.51, arched.w / 2, shaftZ, m.brick, false);
  pediment(k);
  for (const o of [...slits, ...upper]) {
    const onFront = o.x === stair, f = onFront ? east : side, z = onFront ? shaftZ : 0;
    const h = o.hi - o.lo, y = (o.hi + o.lo) / 2;
    reveal(f, o, z, z - .2, m.soldier);
    pane(f, o.x, y, z - .2, o.w, h, o.lo > 17 ? m.glass[0] : m.glass[1]);
    frame(f, o, z - .138, .049, .099, m.iron);
    for (const i of sequence(onFront ? 4 : 3)) {
      const x = o.x + ((i + 1) / (onFront ? 5 : 4) - .5) * o.w;
      box(f, x, y, z - .051, .031, h, .034, m.iron);
    }
    for (const s of pair) box(f, o.x, y + s * (h / 2 - .145), z - .032, o.w, .029, .039, m.iron);
    box(f, o.x, o.lo - .052, z + .01, o.w + .14, .094, .197, m.granite);
    pane(f, o.x, o.hi + .11, z + .012, o.w + .023, .22, m.soldier);
  }
  for (const s of pair) {
    const x = upper[0].x + s * .114;
    cylinder(side, x, 19.699, -.018, .016, .588, m.brass);
    for (const t of pair) box(side, x, 19.699 + t * .277, -.103, .032, .032, .185, m.iron);
  }
  // Long and short quoins turn the north-east corner of the stair shaft.
  const step = (25.593 - 5.43) / 64;
  for (const i of sequence(64)) {
    const y = 5.43 + step * (i + .5), width = i % 2 ? .768 : .456;
    for (const s of pair) {
      const x = (s > 0 ? tower + .079 : south - .006) - s * width / 2;
      box(east, x, y, shaftZ + .031, width, step - .026, .143, m.trim);
    }
    box(side, width / 2 + .032, y, .035, width + .084, step - .024, .108, m.stone);
  }
}

function lantern(k: Lyceum) {
  const { g, m, box, mould, facade, cylinder, frame } = k;
  const half = (tower - south) / 2 - .124, centreZ = shaftZ - (tower - south) / 2;
  const corners: Corner[] = [
    [stair - half, centreZ - half, -1, -1], [stair + half, centreZ - half, 1, -1],
    [stair + half, centreZ + half, 1, 1], [stair - half, centreZ + half, -1, 1],
    [stair - half, centreZ - half, -1, -1],
  ];
  // The tower's lower cornice cantilevers slightly past the neighbouring
  // Mission Building only above the common wall.
  mould(corners, [[25.455, .112], [25.538, .245], [25.671, .245], [25.739, .297],
    [26.388, .297], [26.455, .382], [26.507, .382]], m.stone);
  mould(corners, [[26.5, .38], [26.603, .446], [26.758, .446], [26.888, .647],
    [26.98, .647], [27.158, .834]], m.cove);
  mould(corners, [[27.152, .83], [27.289, .869], [27.375, .874], [27.425, .09], [27.552, 0]], m.trim);
  const spring = 32.09, radius = 1.214, base = 29.017;
  for (const i of sequence(4)) {
    const a = i * Math.PI / 2;
    const f = localFace(stair - Math.sin(a) * half, centreZ + Math.cos(a) * half, a);
    facade(f, -half, half, 27.54, 34.245, 0, m.stone,
      [{ x: 0, lo: base, hi: spring + radius + .061, w: radius * 2 }]);
    archedLight(k, f, 0, base, spring, radius, 0, m.stone, true);
    frame(f, { x: 0, lo: 27.832, hi: 28.669, w: 2.397 }, .03, .085, .132, m.trim);
    for (const j of sequence(7)) box(f, (j - 3) * .284, 28.253, .044, .063, .762, .125, m.granite);
    for (const s of pair) {
      const x = s * 2.619;
      box(f, x, 31.29, .065, .731, 5.01, .203, m.trim);
      for (const side of pair) box(f, x + side * .335, 31.287, .166, .079, 4.85, .081, m.stone);
      for (const [y, h, w, d] of [[28.867, .224, .85, .25], [29.02, .13, .78, .241],
        [33.614, .122, .789, .217], [33.754, .17, .876, .266], [33.92, .154, 1, .292]]) {
        box(f, x, y, .092, w, h, d, m.trim);
      }
      box(f, s * (half - .183), 31.288, .035, .183, 5.136, .106, m.granite);
    }
  }
  mould(corners, [[27.709, -.025], [27.763, .081], [27.824, .081], [27.845, -.023]], m.trim);
  mould(corners, [[28.696, -.018], [28.754, .133], [28.862, .133], [28.919, .229], [28.971, .229],
    [29.045, -.01]], m.trim);
  mould(corners, [[33.946, -.021], [34.008, .127], [34.079, .127], [34.158, .226], [34.497, .226],
    [34.562, .292], [34.655, .292]], m.stone);
  mould(corners, [[34.641, .282], [34.747, .389], [34.858, .389], [34.953, .488]], m.cove);
  mould(corners, [[34.949, .482], [35.036, .532], [35.227, .532], [35.281, .581],
    [35.34, .581], [35.34, .187]], m.trim);
  // The north downpipe returns around the deep cornice to the terrace.
  const side = localFace(tower, shaftZ, -Math.PI / 2);
  const pipe = .493, topOffset = .081;
  const route = [[18.635, .157], [25.415, .157], [25.788, .45], [26.495, .455],
    [27.136, .845], [27.482, .845], [27.775, topOffset], [34.264, topOffset]];
  for (let j = 1; j < route.length; j++) {
    const [y0, z0] = route[j - 1], [y1, z1] = route[j];
    g.beam(side(pipe, y0, z0), side(pipe, y1, z1), .091, m.zinc, .091, true);
    if (j < route.length - 1) g.add(new THREE.SphereGeometry(.052, 8, 5), m.zinc, side(pipe, y1, z1));
  }
  for (const y of [19.239, 21.688, 24.873, 28.609, 30.951, 33.437]) {
    const z = y > 27 ? topOffset : .157;
    cylinder(side, pipe, y, z, .057, .077, m.iron);
    box(side, pipe, y, z - .108, .074, .094, .226, m.zinc);
  }
  cylinder(east, stair - half - .051, 31.29, centreZ + half + .086, .049, 7.55, m.zinc);

  const plan = (r: number): Plan => corners.slice(0, 4).map(([, , dx, dz]) => [stair + r * dx, centreZ + r * dz]);
  g.extrude({ points: plan(half + .359) }, 35.327, .115, m.zinc);
  const eaves = plan(half + .283), cap = plan(.054);
  wall(g, eaves, 35.438, 37.405, m.slate, cap);
  for (const [x, z] of eaves) {
    g.beam([x, 35.464, z], [stair, 37.455, centreZ], .136, m.ridge, .136, true);
  }
  cylinder(east, stair, 37.44, centreZ, .152, .229, m.zinc, .089);
  cylinder(east, stair, 38.401, centreZ, .034, 1.925, m.iron, .017);
  for (const y of [37.63, 37.882]) {
    g.add(new THREE.SphereGeometry(.101, 12, 6), m.brass, east(stair, y, centreZ));
  }
}

export function lyceumTower(k: Lyceum) {
  stairWindows(k);
  lantern(k);
}
