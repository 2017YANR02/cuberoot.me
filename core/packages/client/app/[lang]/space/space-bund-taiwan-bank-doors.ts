import * as THREE from 'three';
import { lettering, offsetPoint, onFace, ribbon, wordmark, type Face, type Point } from './space-shanghai-block';
import { bays, landing, porch, relief, riverGateDepth, riverGateWidth, riverLeaf, series, sideDepth, signs, type Bank, type Mat } from './space-bund-taiwan-bank-kit';
import { lions } from './space-bund-taiwan-bank-lions';

// A small cast plate needs only the visible cap. Keep the font's counters
// even on the street number, where the strokes are a few centimetres wide.
function print(b: Bank, f: Face, text: string, x: number, y: number, z: number, w: number, h: number, mat: Mat) {
  const geo = new THREE.ShapeGeometry(b.font.generateShapes(text, 1), 3);
  geo.computeBoundingBox();
  const center = geo.boundingBox!.getCenter(new THREE.Vector3()), size = geo.boundingBox!.getSize(new THREE.Vector3());
  geo.translate(-center.x, -center.y, 0).scale(w / size.x, h / size.y, 1);
  onFace(b.g, f, geo.translate(x, y, z), mat);
}

// The illuminated inlay on the eastern deck is the outline of the same
// folded mark as the red enamel roundel. Its small speed lines end on a circle.
export function bankMark(b: Bank, f: Face, r: number, inlay = false) {
  const { g, m, roundel, sheet } = b;
  const outer: Point[] = [[-.779, -.402], [-.264, .866], [0, .204], [.268, .866],
    [.794, -.422], [.594, -.707], [-.57, -.707]];
  const inner: Point[] = [[-.608, -.402], [-.342, .266], [-.08, inlay ? -.288 : -.386], [.183, .265], [.446, -.402]];
  const shape = (points: Point[]) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x * r, y * r)));
  if (inlay) {
    onFace(g, f, new THREE.RingGeometry(r - .054, r, 68), m.pearl);
    for (const path of [outer, inner]) {
      // Offset each edge along its normal. Scaling the M about the centre
      // would reverse or collapse the strokes inside the acute notches.
      const cycle = [path[path.length - 1], ...path, path[0]];
      const line = shape(path.map((_, i) => offsetPoint(cycle, i + 1, .036 / r)));
      line.holes.push(shape(path.map((_, i) => offsetPoint(cycle, i + 1, -.036 / r))));
      onFace(g, f, new THREE.ShapeGeometry(line), m.pearl);
    }
  } else {
    roundel(f, 0, 0, -r * .064, r, r * .126, m.red, r > 1 ? 48 : 16);
    const outline = shape(outer);
    outline.holes.push(shape(inner));
    onFace(g, f, new THREE.ShapeGeometry(outline).translate(0, 0, .003), m.pearl);
  }
  for (const i of series(7)) {
    const y = .263 - i * .097;
    const lo = .526 + i * .038, hi = Math.sqrt(.979 - y * y);
    sheet(f, r * (lo + hi) / 2, r * y, .005, r * (hi - lo), inlay ? .054 : r * .037, m.pearl);
  }
}

export function riverSign(b: Bank) {
  const { east, box, g, font, m } = b;
  box(east, 0, 18.796, .272, 12.732, .226, .338, m.steel);
  for (const x of [-5.006, -4.12, -1.923, -.985, .344, 1.206, 2.514, 3.38, 4.659, 5.449]) {
    g.beam(east(x, 18.879, .376), east(x, 20.587, .376), .068, m.steel);
    g.beam(east(x, 18.711, -.251), east(x, 20.251, .377), .054, m.bronze);
  }
  for (const x of [-1.923, .344, 2.514, 4.659]) {
    g.beam(east(x, 18.883, .342), east(x + .828, 19.842, .372), .047, m.steel);
    g.beam(east(x + .831, 18.887, .35), east(x, 19.853, .351), .047, m.steel);
  }
  bankMark(b, (x, y, d = 0) => east(x - 4.517, 20.023 + y, .554 + d), 1.269);
  wordmark(g, east, font, '招商银行', [1.756, 20.29, .396], 8.076, 1.46, m.ink,
    { weight: .017, slant: .045, spacing: .215, depth: .196 });
  wordmark(g, east, font, 'CHINA MERCHANTS BANK', [1.752, 19.093, .399], 7.966, .371, m.ink,
    { weight: 0, depth: .139, spacing: .03 });
}

function coffer(b: Bank, f: Face, y: number, z: number, w: number, d: number) {
  const { box, m, cylinder } = b;
  box(f, 0, y + .059, z, w + .062, .161, d + .01, m.marble);
  for (const row of signs) {
    for (const j of [-1, 0, 1]) {
      const x = w * j / 3, center = z + row * d / 4;
      box(f, x, y - .027, center, w / 3 - .072, .038, d / 2 - .05, m.recess);
      box(f, x, y - .048, center, w / 3 - .115, .028, d / 2 - .104, m.marble);
      cylinder(f, x, y - .07, center, .138, .037, m.cut);
      cylinder(f, x, y - .092, center, .063, .035, m.recess, 10);
    }
  }
}

// Each cast leaf has three pierced circles. The crossed stays, narrow
// transom, pull and hinge bolts sit at separate depths over the glazing.
function gates(b: Bank, frame: Face, z: number, w: number, open: boolean) {
  const { g, m, box, sheet, roundel } = b;
  box(frame, 0, 5.381, z - .079, w + .074, .286, .19, m.bronze);
  for (const sign of signs) {
    const f = open ? riverLeaf(frame, sign) : frame;
    const u = sign * w / 4;
    const h = 5.278 - landing;
    const y = landing + h / 2;
    const width = w / 2;
    if (!open) {
      sheet(f, u, y - .557, z - .151, width + .021, h - 1.107, m.blue);
      sheet(f, u, y + 1.15, z - .143, width + .022, 1.234, m.transom);
    }
    for (const dir of signs)
      box(f, u + dir * (width * .5 - .063), y, z - .039, .134, h, .133, m.bronze);
    for (const [v, height] of [[.236, .474], [1.298, .072], [2.162, .074], [2.393, .083], [3.419, .206]])
      box(f, u, landing + v, z - .062, width - .117, height, .155, m.bronze);
    for (const [v, r] of [[.864, .398], [1.732, .401], [2.855, .44]]) {
      const cy = landing + v;
      const ring = new THREE.Shape();
      ring.absarc(0, 0, r, 0, Math.PI * 2, false);
      const inside = new THREE.Path();
      inside.absarc(0, 0, r - .066, 0, Math.PI * 2, true);
      ring.holes.push(inside);
      onFace(g, f, new THREE.ExtrudeGeometry(ring, { depth: .072, curveSegments: 10, bevelEnabled: false })
        .translate(u, cy, z - .064), m.bronze);
      for (const side of signs)
        g.beam(f(u - .464, cy - side * r, z - .024), f(u + .464, cy + side * r, z - .024), .077, m.bronze, .096);
      roundel(f, u, cy, z + .021, .063, .059, m.patina, 12);
      roundel(f, u, cy, z + .053, .034, .036, m.bronze, 8);
    }
    for (const v of [.282, .461, 1.298, 2.162, 2.392, 3.364])
      for (const t of signs) roundel(f, u + t * (width / 2 - .062), landing + v, z + .037, .022, .022, m.zinc, 7);
    box(f, sign * .082, 3.521, z + .059, .04, .494, .069, m.patina);
    for (const v of [3.303, 3.745]) box(f, sign * .083, v, z + .019, .061, .057, .11, m.bronze);
  }
}

function door(b: Bank, f: Face, main: boolean) {
  const { m, box, section, g, font } = b;
  const w = main ? riverGateWidth : 2.273;
  const z = main ? riverGateDepth : -1.833;
  const span = main ? 3.508 : 3.308;
  const height = 5.483;
  gates(b, f, z, w, main);
  // Marble-lined splays remain visible from the pavement up to the grille.
  for (const s of signs) {
    const x = s * (span + w) / 4;
    box(f, x, (height + 1.293) / 2, (z + .204) / 2, (span - w) / 2, height - 1.271, .208 - z, m.marble);
    box(f, x + s * .129, 3.422, .237, .052, 4.146, .073, m.cut);
    box(f, x - s * .131, 3.438, .218, .025, 4.082, .04, m.recess);
    if (!main) box(f, x, 1.145, -.829, (span - w) * .5 + .021, 1.626, 2.064, m.marble);
  }
  coffer(b, f, height, (z + .104) / 2, w, .3 - z);
  box(f, 0, 5.696, -.137, span + .072, .474, .713, m.marble);
  box(f, 0, 5.906, .233, span + .136, .073, .073, m.recess);
  box(f, 0, 6.123, .066, span + .056, .406, .298, m.marble);
  box(f, 0, 6.338, .141, span + .147, .065, .233, m.recess);
  box(f, 0, 6.418, .115, span + .184, .112, .393, m.marble);
  box(f, 0, 6.501, .161, span + .242, .065, .416, m.cut);
  const edge = span / 2 + .185;
  section(f, [[-edge, 6.512], [0, 6.657], [edge, 6.512], [edge, 6.591], [0, 6.772], [-edge, 6.591]],
    -.091, .548, m.marble);
  section(f, [[-edge, 6.511], [0, 6.691], [edge, 6.511]], -.015, .392, m.cut);
  lettering(g, f, font, '招商银行', [0, 6.126, .219], 1.829, .344, m.steel, .102);
  if (main) {
    box(f, 0, 5.689, .239, .419, .292, .045, m.gilding);
    print(b, f, '16', 0, 5.737, .269, .228, .145, m.steel);
    print(b, f, '中山东一路', 0, 5.617, .269, .324, .05, m.steel);
    box(f, 1.529, 3.492, .287, .461, .153, .042, m.steel);
    print(b, f, '上海外滩支行', 1.529, 3.493, .317, .398, .059, m.pearl);
    box(f, 1.533, 3.259, .293, .389, .238, .04, m.marble);
    print(b, f, '存款保险', 1.533, 3.26, .32, .315, .059, m.steel);
  }
}

function stairs(b: Bank, f: Face, main: boolean) {
  const { box, m } = b;
  // SFAP's front and side close-ups show five plus three risers at the
  // Bund, and two plus eight under the deeper Jiujiang Road soffit.
  const first = main ? 5 : 2;
  const count = main ? 8 : 10;
  const split = main ? -2.007 : -.793;
  const end = main ? -3.264 : -2.743;
  const start = main ? .088 : .137;
  const station = (i: number) => i <= first ? start + i * (split - start) / first
    : split + (i - first) * (end - split) / (count - first);
  const rise = landing / count;
  for (const i of series(count)) {
    const y = (i + 1) * rise;
    const left = station(i), right = station(i + 1);
    const w = main ? i < first ? 3.146 : 2.677 : i < first ? 3.494 : 2.474;
    box(f, 0, (y - .135) / 2, (left + right) / 2, w, y + .135, left - right, m.marble);
    box(f, 0, y - .028, left - .025, w - .012, .058, .124, m.cut);
    for (const z of [.047, .064]) box(f, 0, y + .003, left - z, w - .099, .008, .009, m.recess);
  }
  if (main) {
    const low = first * rise;
    for (const s of signs) {
      box(f, s * 1.46, (landing + low) / 2 - .009, -2.657, .245, landing - low + .017, 1.298, m.marble);
      box(f, s * 1.476, low + .021, split + .119, .168, .052, .174, m.zinc);
      box(f, s * 1.476, low + .083, split + .094, .132, .087, .084, m.steel);
      box(f, s * 1.476, low + .132, split + .094, .106, .023, .063, m.light);
    }
  }
}

function bronzePlaque(b: Bank) {
  const { g, m, east } = b;
  // Bend the copper notice around the second column from the right.
  const plaque: Face = (x, y, z = 0) => east(2.54 + (.735 + z) * Math.sin(x / .735), y,
    -1.041 + (.735 + z) * Math.cos(x / .735));
  const strip = (a: number, c: number, y: number, h: number, z: number, mat: Mat) => {
    const row = (v: number) => series(13).map(i => plaque(a + (c - a) * i / 12, v, z));
    ribbon(g, row(y + h / 2), row(y - h / 2), mat);
  };
  strip(-.468, .468, 3.862, 1.773, -.018, m.bronze);
  strip(-.459, .459, 3.862, 1.756, .001, m.copper);
  for (const s of signs) {
    const end = (z: number) => series(13).map(i => plaque(s * .078 * (i - 6), 3.862 + s * .8865, z));
    const seam = (z: number) => signs.map(t => plaque(.468 * s, 3.862 + s * t * .8865, z));
    ribbon(g, end(-.021), end(.002), m.bronze);
    ribbon(g, seam(.002), seam(-.021), m.bronze);
    for (const y of [3.051, 4.675]) b.box(plaque, .372 * s, y, -.063, .095, .094, .102, m.bronze);
  }
  strip(-.245, .245, 2.855, .196, -.047, m.marble);
  strip(-.172, .033, 2.854, .015, -.036, m.patina);
  strip(.053, .159, 2.856, .064, -.036, m.patina);
  bankMark(b, (u, v, z = 0) => plaque(-.27 + u, 4.553 + v, z + .018), .091);
  print(b, plaque, '招商银行', .098, 4.56, .015, .411, .101, m.steel);
  print(b, plaque, '上海外滩支行', .075, 4.382, .014, .489, .061, m.steel);
  // Only the legible heading is transcribed. Suggest the small engraving
  // with broken hairlines without inventing a schedule or telephone number.
  for (const i of series(15)) {
    const w = i % 4 === 0 ? .108 : .233 + .058 * Math.sin(i);
    const y = 4.211 - i * .076;
    strip(-w, -.012, y, .006, .009, m.bronze);
    strip(.012, w, y, .006, .009, m.bronze);
  }
}

export function entrances(b: Bank) {
  const { east, south, m, box } = b;
  stairs(b, east, true);
  door(b, relief(east, 0, porch), true);
  stairs(b, relief(south, bays[6]), false);
  door(b, relief(south, bays[6], sideDepth), false);
  bronzePlaque(b);
  lions(b);
  for (const x of bays.slice(0, -1)) {
    for (const t of signs) {
      const lens: Face = (u, y, z = 0) => south(x + t * 1.739 + u, landing + .155 + y * .358 + z * .934,
        -.479 + z * .358 - y * .934);
      box(lens, 0, 0, 0, .258, .637, .11, m.zinc);
      box(lens, 0, 0, .061, .197, .542, .022, m.light);
    }
  }
}
