import inscriptions from './space-shanghai-inscriptions.json';
import * as THREE from 'three';
import { onFace, wordmark, type Face, type Point } from './space-shanghai-block';
import { pair, pi, scrollBand, steps, type MerchantsModel } from './space-bund-merchants-model';

// The cast monogram is a pair of rising peaks inside the roundel. The
// smaller casting also sits between the two anchors above the door leaves.
export function roundel(model: MerchantsModel, f: Face, x: number, y: number, z: number, r: number) {
  const { m, arc, mould, relief } = model;
  const ink = r > .25 ? m.gilt : m.brass;
  if (r < .25) relief(f, arc(x, y, r * .986, r * .986, 25, 0, pi * 1.92), z - .03, .043, m.bronze);
  else mould(f, x, y, z + .005, r * .81, r * .81, r * .235, .107, m.door, 32, 2 * pi - .145);
  mould(f, x, y, z + r * .151, r * .846, r * .846, r * .156, r * .417, ink, 32, 2 * pi - .145);
  const peaks = [[-.798, -.23], [-.291, .643], [0, .142], [.291, .643], [.798, -.23],
    [.543, -.376], [.336, -.022], [0, -.54], [-.336, -.022], [-.543, -.376]];
  const peak = (k: number) => peaks.map(([u, h]): Point => [x + u * k * r, y + h * k * r]);
  if (r > .25) relief(f, peak(1.059), z - r * .255, r * .295, m.door);
  relief(f, peak(1), z - r * .122, r * .269, ink);
}

export function merchantsPortal(model: MerchantsModel) {
  const { g, m, font, street: f, off, box, arc, relief, beam, mould, carving, turn } = model;
  const back = -1.044;
  const door = off(f, 0, back);
  const spring = 2.559;
  // Deep rectangular stone surround followed by a recessed semicircular
  // fanlight. The space between is the actual vaulted porch.
  box(f, 0, -.274, -.267, 3.478, .693, 2.278, m.grey);
  box(f, 0, .075, -.525, 2.137, .028, 1.275, m.reveal);
  box(f, 0, .077, -.888, 1.889, .037, .475, m.grey);
  box(f, 0, 4.159, -.139, 3.536, .978, 1.821, m.stone);
  box(f, 0, 3.667, -.202, 2.464, .053, 1.926, m.reveal);
  for (const s of pair) {
    box(f, 1.498 * s, 1.842, -.146, .598, 3.72, 1.816, m.ashlar);
    box(f, 1.414 * s, .026, .209, .806, 1.27, 1.334, m.grey);
    box(f, 1.405 * s, .638, .23, .83, .066, 1.339, m.light);
    for (const [x, z, w, d] of [[1.511, .776, .21, .094], [1.59, .813, .046, .065],
      [1.51, .834, .039, .048], [1.45, .852, .052, .055]]) {
      box(f, x * s, 2.47, z, w, 3.691, d, m.trim);
    }
    // The columns at this entrance have narrow reeded shafts and broad
    // square bases, distinct from the round Tuscan shafts on the gallery.
    const x = 1.272 * s;
    box(f, x, 2.099, .716, .244, 2.67, .203, m.stone);
    for (const u of [-.091, -.046, 0, .046, .091]) {
      box(f, x + u, 2.11, .827, .029, 2.541, .041, m.light);
    }
    for (const [y, w, h, d] of [[.721, .351, .093, .255], [.79, .297, .069, .22], [.846, .328, .049, .257],
      [3.398, .27, .061, .204], [3.536, .327, .227, .219], [3.666, .383, .053, .28]]) {
      box(f, x, y, .731, w, h, d, m.trim);
    }
    for (const q of pair) {
      mould(f, x + .099 * q, 3.574, .88, .03, .03, .022, .051, m.light, 10, 2 * pi);
      carving(f, [[x + .101 * q, 3.444], [x + .054 * q, 3.509], [x + .097 * q, 3.568]],
        .849, .025, .033, m.light);
      carving(f, [[x + .021 * q, 3.433], [x + .015 * q, 3.511], [x + .044 * q, 3.576],
        [x + .027 * q, 3.611], [x, 3.584]], .843, .016, .031, m.light);
      carving(f, [[x + .114 * q, 3.433], [x + .151 * q, 3.481], [x + .136 * q, 3.514],
        [x + .097 * q, 3.49]], .844, .019, .036, m.light);
    }
  }
  const lintel = [
    [3.697, 2.906, .062, .843], [3.755, 2.732, .047, .82], [3.897, 2.704, .234, .788],
    [4.043, 2.937, .062, .869], [4.11, 3.055, .052, .841], [4.179, 3.2, .056, .819],
    [4.625, 3.681, .096, .892], [4.704, 3.751, .072, .954], [4.775, 3.922, .068, 1.016],
  ];
  lintel.forEach(([y, w, h, z], i) => box(f, 0, y, z - .064, w, h, .128, i === 2 ? m.reveal : i % 2 ? m.trim : m.light));
  scrollBand(model, f, -1.314, 1.314, 3.898, .79, .208, 9, m.trim);
  box(f, 0, 4.391, .779, 3.084, .387, .083, m.grey);
  // Read right to left, as on the original lintel.
  wordmark(g, f, font, inscriptions.bundMerchantsLintel, [0, 4.4, .82], 2.98, .286, m.gilt, { depth: .024, weight: 0, spacing: .47 });
  for (const s of pair) {
    box(f, s * 1.661, 4.373, .773, .217, .411, .084, m.stone);
    for (const v of [1.506, 1.683]) box(f, s * v, 4.573, .861, .08, .093, .115, m.trim);
  }

  const arch = [[1.015, .026] as Point, ...arc(0, spring, 1.015, 1.015, 24), [-1.015, .026] as Point];
  relief(door, [[-1.246, -.024], [1.246, -.024], [1.246, 3.717], [-1.246, 3.717]],
    -.071, .492, m.reveal, [arch]);
  for (const s of pair) {
    box(door, 1.091 * s, 1.251, .571, .197, 2.606, .324, m.ashlar);
    box(door, 1.085 * s, .335, .583, .23, .604, .36, m.grey);
    box(door, 1.085 * s, .671, .587, .245, .083, .379, m.trim);
  }
  for (const i of steps(11)) {
    const a = (i + .014) * pi / 11, b = (i + .986) * pi / 11;
    const ring = arc(0, spring, 1, 1, 2, a, b).concat(arc(0, spring, 1.174, 1.129, 2, b, a));
    relief(door, ring, .374, .367, i === 5 ? m.stone : m.grey);
  }

  // Keep the solid transom back. The exhibition supplies the clear fanlight.
  box(door, 0, 2.363, -.065, 1.967, .367, .084, m.display);
  mould(door, 0, spring, .057, .922, .922, .093, .107, m.bronze, 26);
  mould(door, 0, spring, .037, .666, .666, .042, .069, m.door, 22);
  mould(door, 0, spring, .036, .299, .299, .036, .062, m.bronze, 16);
  for (const i of steps(7).slice(1)) {
    const a = pi * i / 7;
    const point = (r: number): [number, number, number] => [Math.cos(a) * r, spring + Math.sin(a) * r, .006];
    beam(door, point(.309), point(.937), .033, m.bronze);
  }
  box(door, 0, 2.363, .009, 1.967, .368, .089, m.door);
  box(door, 0, 2.544, .059, 2.027, .062, .067, m.bronze);
  box(door, 0, 2.162, .051, 2.033, .086, .085, m.bronze);
  // Simplify these 45 mm numerals before the asset exporter welds the
  // nearly straight parts of the small curves into the same triangle.
  wordmark(g, door, font, '1901', [0, 2.163, .093], .181, .045, m.brass,
    { depth: .006, curveSegments: 1, weight: 0 });
  roundel(model, door, 0, 2.361, .069, .12);
  for (const s of pair) {
    const x = s * .831;
    box(door, x, 1.118, .032, .287, 2.101, .119, m.bronze);
    box(door, x, 1.138, .098, .198, 1.915, .035, m.door);
    box(door, x, 1.169, .114, .154, 1.781, .022, m.bronze);
    box(door, x, 1.167, .127, .132, 1.738, .011, m.door);
    box(door, x, 2.362, .069, .199, .295, .042, m.bronze);
    // Two small embossed cartouches on the transom flank the roundel.
    const centre = s * .368;
    box(door, centre, 2.365, .058, .491, .197, .025, m.bronze);
    box(door, centre, 2.364, .072, .45, .163, .02, m.door);
    for (const q of pair) {
      const tendril = (v: number): Point[] => [[.013, -.027], [.039, .018], [.084, .027],
        [.129, .012], [.158, -.015], [.149, -.034], [.117, -.033], [.108, -.012], [.124, .003]]
        .map(([u, h]) => [centre + q * u, 2.364 + v * h]);
      carving(door, tendril(q), .08, .006, .012, m.brass);
      carving(door, [[centre + q * .073, 2.358], [centre + q * .131, 2.395], [centre + q * .189, 2.379],
        [centre + q * .176, 2.354]], .081, .007, .013, m.brass);
    }
    mould(door, centre, 2.367, .095, .022, .025, .011, .014, m.brass, 10, 2 * pi);
    mould(door, x, 2.47, .108, .015, .015, .009, .019, m.brass, 10, 2 * pi);
    box(door, x, 2.357, .098, .015, .19, .022, m.brass);
    box(door, x, 2.421, .097, .094, .012, .021, m.brass);
    mould(door, x, 2.319, .108, .064, .062, .014, .018, m.brass, 10, -pi);
    for (const q of pair) {
      const u = x + .067 * q;
      relief(door, [[u, 2.337], [u + .021, 2.311], [u - .02, 2.309]], .092, .018, m.brass);
    }
    // Pivot both original leaves into the lobby, preserving the cast work.
    // The old continuous sheet below the transom blocked the walking route.
    const angle = s * 1.557, c = Math.cos(angle), t = Math.sin(angle);
    const leaf: Face = (x, y, out = 0) => {
      const u = x - s * .339;
      return door(s * .687 + c * u - t * out, y, -.119 + t * u + c * out);
    };
    for (const y of [.306, 1.101, 1.967]) {
      box(door, s * .704, y, -.071, .07, .106, .147, m.brass);
      turn(door, s * .687, y, -.119, [[.022, -.069], [.022, .069]], m.brass, 8);
    }
    for (const q of pair) {
      box(leaf, q * .291, 1.134, .031, .107, 1.96, .119, m.door);
      box(leaf, q * .248, 1.136, .09, .024, 1.939, .033, m.bronze);
    }
    for (const [y, h] of [[.264, .218], [2.026, .19]])
      box(leaf, 0, y, .023, .591, h, .123, m.door);
    box(leaf, 0, .218, .09, .451, .122, .033, m.bronze);
    box(leaf, 0, .217, .107, .344, .067, .019, m.door);
    // Bronze rosette, tendrils and grille on each leaf.
    for (const [rx, ry] of [[.21, .176], [.16, .139], [.048, .047]])
      mould(leaf, 0, 1.752, .125, rx, ry, .016, .041, m.brass, 20, 2 * pi);
    for (const i of steps(8)) {
      const a = i * pi / 4;
      const petal = (r: number, v: number): Point =>
        [.171 * r * Math.cos(a + v), 1.752 + .146 * r * Math.sin(a + v)];
      carving(leaf, [petal(.28, 0), petal(.71, -.205), petal(.956, 0), petal(.71, .205), petal(.28, 0)],
        .109, .011, .023, m.brass);
    }
    for (const q of pair) {
      const path: Point[] = [[.032, 1.327], [.062, 1.412], [.13, 1.493], [.211, 1.49],
        [.226, 1.453], [.209, 1.41], [.171, 1.417], [.17, 1.447]];
      carving(leaf, path.map(([u, v]) => [q * u, v]), .094, .012, .025, m.brass);
      carving(leaf, path.map(([u, v]) => [q * u, 1.935 - v]), .094, .012, .025, m.brass);
      for (const v of [.164, .204]) box(leaf, q * v, .941, .088, .012, 1.109, .022, m.brass);
      box(leaf, q * .09, 1.023, .085, .021, 1.27, .021, m.door);
    }
    box(leaf, 0, 1.027, .096, .018, 1.354, .021, m.brass);
    for (const y of [.548, 1.339, 1.404])
      turn(leaf, 0, y, .098, [[.011, -.072], [.022, -.016], [.02, .015], [.011, .044]], m.brass, 7);
    const u = -.3 * s;
    turn(leaf, u, 1.082, .193, [[.012, -.298], [.023, -.275], [.018, -.229], [.018, .221], [.025, .269], [.012, .295]], m.brass, 9);
    for (const y of [.835, 1.325]) box(leaf, u, y, .142, .035, .042, .131, m.brass);
  }
  turn(f, 0, 3.458, .021, [[.142, .038], [.142, .057], [.116, .069],
    [.032, .113], [.029, .151], [.089, .163], [.089, .191]], m.iron);
  turn(f, 0, 3.458, .021, [[.117, .034], [.139, .042], [.14, .057]], m.brass);
  g.add(new THREE.SphereGeometry(.124, 12, 7).scale(1, .618, 1), m.lamps, f(0, 3.496, .021));
  // The 2014 street photograph locates this historic brass number plate
  // about two thirds of a stone course below the fanlight transom.
  const plate = off(f, -5.858, .145), label = 2.342;
  box(plate, 0, label, -.018, .296, .229, .061, m.brass);
  box(plate, 0, label, .013, .281, .214, .012, m.gilt);
  wordmark(g, plate, font, '9', [0, label + .041, .018], .087, .106, m.iron, { depth: .005, weight: 0, curveSegments: 2 });
  const address = new THREE.ShapeGeometry(font.generateShapes('中山东一路', .039), 1);
  onFace(g, plate, address.center().translate(0, label - .057, .021), m.iron);
}
