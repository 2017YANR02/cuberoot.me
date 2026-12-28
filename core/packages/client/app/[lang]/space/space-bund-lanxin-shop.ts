import * as THREE from 'three';
import { lettering, localFace, onFace, wordmark, type Face } from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import {
  east, frontZ, pair, sequence, shaftZ, south, stair, tower, type Lyceum, type Opening,
} from './space-bund-lanxin-kit';

const plinth = .155;
const door = { x: stair, w: 1.945, lo: .025, hi: 3.44 };
const grilles = pair.map(s => ({ x: stair + s * 2.344, w: .749, lo: .988, hi: 2.929 }));
const shopDoor = { x: 26.12, w: 1.82, lo: .01, hi: 3.279 };

function plaque(k: Lyceum) {
  const { g, m, box, print, pane } = k;
  const x = 6.813, y = 2.617, z = plinth + .047;
  box(east, x, y, z - .026, .501, .714, .054, m.brass);
  const line = (x0: number, y0: number, width: number, h: number) =>
    pane(east, x + x0, y + y0, z + (width < h ? .005 : .006), width, h, m.dark);
  const ink = (text: string, dy: number, w: number, h: number) =>
    print(east, text, x, y + dy, z + .006, w, h, m.dark);
  ink(labels.bundHistoricBuilding.slice(3), .321, .191, .023);
  ink('HERITAGE ARCHITECTURE', .295, .294, .015);
  line(0, .274, .403, .0021);
  // Engraved elevation on the brass plate. The asymmetric stair tower,
  // early terrace and half bay are legible even on the small drawing.
  const outline = (x0: number, y0: number, w: number, h: number, stroke: number) => {
    for (const s of pair) {
      line(x0, y0 + s * h / 2, w, stroke);
      line(x0 + s * w / 2, y0, stroke, h);
    }
  };
  outline(0, .129, .212, .161, .00155);
  line(-.056, .129, .00155, .161);
  for (const s of pair) line(-.081 + s * .022, .228, .00155, .033);
  for (const dx of [-.097, -.089, -.073, -.065]) line(dx, .228, .0015, .028);
  line(-.081, .228, .01, .019);
  for (const dy of [.212, .244]) line(-.081, dy, .057, .002);
  for (const s of pair) g.beam(east(x - .081, y + .26, z + .005),
    east(x - .081 + .025 * s, y + .246, z + .005), .0021, m.dark);
  for (const dy of [.153, .16, .163, .203]) line(.025, dy, .166, .0014);
  line(0, .076, .21, .0016);
  for (const j of sequence(23)) line(-.051 + j * .0069, .1565, .0014, .0042);
  for (const j of sequence(3)) outline(-.021 + j * .035, .062, .028, .018, .0014);
  outline(.076, .062, .012, .021, .0014);
  outline(-.081, .061, .014, .021, .0014);
  for (const dy of [.086, .108, .13, .145, .173, .193]) {
    line(-.081, dy, .007, .009);
    line(-.046, dy, .009, .009);
    for (const j of sequence(4)) for (const i of [-1, 0, 1]) {
      line(-.021 + j * .035 + i * .01, dy, i === 0 ? .008 : .005, .009);
    }
  }
  ink(labels.bundLyceum, .015, .168, .032);
  ink('Lyceum Building', -.022, .273, .022);
  ink(labels.bundLyceumDate, -.068, .131, .02);
  ink(labels.bundLyceumDesign, -.095, .14, .019);
  ink('Built in 1927', -.136, .131, .017);
  ink('Designed by Atkinson & Dallas', -.166, .317, .018);
  ink(labels.bundYuanmingyuan + '185号', -.234, .192, .022);
  line(0, -.279, .408, .0021);
  for (const a of pair) for (const b of pair) {
    g.add(new THREE.SphereGeometry(.008, 7, 4), m.dark, east(x + .225 * a, y + .332 * b, z + .002));
  }
}

function gate(k: Lyceum) {
  const { g, m, font, facade, box, pane, frame, reveal, cylinder, prism, mould } = k;
  const openings = [door, ...grilles];
  const face = localFace(tower, plinth, -Math.PI / 2);
  const sconce = (side: number) => stair + side * 1.703;
  const lamps = { axes: pair.map(sconce), y: 2.661, hooded: true };
  facade(east, south, tower, -.14, 4.886, plinth, m.granite, openings, lamps);
  pane(face, (plinth - frontZ) / 2, 2.373, 0, plinth - frontZ, 5.026, m.granite);
  pane(localFace(south, 0, Math.PI / 2), (shaftZ + plinth) / 2, 2.373, 0, plinth - shaftZ, 5.026, m.granite);
  g.add(new THREE.PlaneGeometry(tower - south, plinth - shaftZ).rotateX(-Math.PI / 2),
    m.granite, east(stair, 4.886, (shaftZ + plinth) / 2));
  // Horizontal rustication runs into the window reveals, never over them.
  for (const y of [.387, .956, 1.477, 1.997, 2.516, 3.035, 3.557, 4.077, 4.596]) {
    let left = south;
    const joint = (end: number) => {
      pane(east, (left + end) / 2, y, plinth + .005, end - left, .023, m.shade);
      pane(east, (left + end) / 2, y - .019, plinth + .006, end - left, .011, m.stone);
    };
    for (const o of [grilles[0], door, grilles[1]]) {
      if (y <= o.lo || y >= o.hi) continue;
      joint(o.x - o.w / 2);
      left = o.x + o.w / 2;
    }
    joint(tower);
  }
  for (const o of grilles) {
    const y = (o.hi + o.lo) / 2, h = o.hi - o.lo;
    reveal(east, o, plinth, -.158, m.cove);
    pane(east, o.x, y, -.158, o.w, h, m.glass[0]);
    frame(east, o, -.102, .045, .071, m.iron);
    for (const j of sequence(7)) {
      const x = o.x + .128 * (j - 3);
      cylinder(east, x, y, .316, .018, h + .378, m.iron, .018, 6);
      for (const s of pair) {
        const c = y + s * (h / 2 + .092);
        onFace(g, east, new THREE.TorusGeometry(.058, .013, 4, 10).translate(x, c, .326), m.iron);
      }
    }
    for (const s of pair) {
      for (const a of [-.11, .018]) box(east, o.x, y + s * (h / 2 + a), .303, o.w + .21, .037, .064, m.iron);
      for (const t of pair) {
        box(east, o.x + t * (o.w / 2 + .058), y + s * (h / 2 - .048), .236, .035, .114, .181, m.iron);
      }
    }
    wordmark(g, east, font, 'LYCEUM', [o.x, 3.831, plinth + .007], 1.536, .179,
      m.iron, { depth: .032, weight: 0, spacing: .227 });
  }
  reveal(east, door, plinth, -.903, m.cove);
  box(east, stair, .034, -.307, 2.045, .097, 1.32, m.stone);
  box(east, stair, .007, .456, 2.16, .07, .278, m.granite);
  pane(east, stair, 1.718, -.903, door.w, 3.47, m.shade);
  for (const s of pair) {
    const x = stair + s * .452;
    const leaf = { x, lo: .096, hi: 2.726, w: .889 };
    pane(east, x, 1.411, -.863, .889, 2.63, m.glass[0]);
    frame(east, leaf, -.809, .099, .078, m.iron);
    box(east, x, .276, -.776, .732, .316, .073, m.iron);
    cylinder(east, stair + s * .163, 1.087, -.648, .024, .759, m.brass);
    for (const a of pair) box(east, stair + s * .163, 1.089 + .332 * a, -.71, .033, .039, .172, m.brass);
  }
  const fan = { x: stair, w: door.w, lo: 2.753, hi: 3.425 };
  pane(east, stair, 3.089, -.062, door.w, .672, m.glass[0]);
  frame(east, fan, .024, .056, .126, m.iron);
  for (const i of sequence(7)) {
    const x = stair + (i - 3) * .248;
    const diamond = (a: number, b: number) => [
      new THREE.Vector2(x - a, 3.089), new THREE.Vector2(x, 3.089 + b),
      new THREE.Vector2(x + a, 3.089), new THREE.Vector2(x, 3.089 - b),
    ];
    const outer = new THREE.Shape(diamond(.124, .298));
    outer.holes.push(new THREE.Path(diamond(.101, .249)));
    onFace(g, east, new THREE.ExtrudeGeometry(outer, { depth: .027, bevelEnabled: false }).translate(0, 0, .073), m.zinc);
    for (const s of pair) {
      const curl = new THREE.TorusGeometry(.068, .012, 5, 12).scale(1, 1.118, 1);
      onFace(g, east, curl.translate(x, 3.089 + s * .089, .093), m.iron);
    }
    g.add(new THREE.SphereGeometry(.031, 8, 4), m.brass, east(x, 3.09, .097));
  }
  for (const s of pair) {
    for (const [a, b, d, mat] of [[1.21, 1.426, .131, m.stone], [1.116, 1.21, .205, m.trim],
      [1.03, 1.116, .261, m.stone], [.963, 1.03, .305, m.trim]] as const) {
      box(east, stair + s * (a + b) / 2, 1.716, plinth + d / 2 - .02, b - a, 3.5, d, mat);
    }
    for (const [lo, hi, w, d] of [[3.249, 3.352, .331, .161], [3.352, 3.46, .363, .21],
      [3.46, 4.497, .316, .184], [4.497, 4.65, .413, .26]]) {
      box(east, stair + s * 1.297, (lo + hi) / 2, plinth + d / 2, w, hi - lo, d, m.trim);
    }
    // Pair of hooded bronze wall lights, placed between grilles and portal.
    const x = sconce(s);
    box(east, x, 2.768, .206, .167, .232, .131, m.zinc);
    box(east, x, 2.81, .331, .071, .077, .259, m.iron);
    cylinder(east, x, 2.753, .453, .114, .128, m.iron, .085);
    cylinder(east, x, lamps.y, .453, .087, .089, m.lamp, .092);
  }
  box(east, stair, 3.988, .261, 2.356, 1.165, .237, m.stone);
  for (const [lo, hi, d] of [[3.418, 3.516, .163], [3.516, 3.598, .121], [4.098, 4.17, .108],
    [4.17, 4.273, .163], [4.273, 4.517, .181]]) {
    box(east, stair, (lo + hi) / 2, .351 + d / 2, 2.384, hi - lo, d, m.trim);
  }
  box(east, stair, 3.839, .392, 1.963, .419, .065, m.granite);
  lettering(g, east, font, labels.bundLyceum, [stair, 3.842, .431], 1.644, .262, m.dark, .034);
  mould([[stair + 1.437, plinth - .032, 1, 0], [stair + 1.437, plinth, 1, 1],
    [stair - 1.437, plinth, -1, 1], [stair - 1.437, plinth - .032, -1, 0]],
    [[4.452, .025], [4.47, .342], [4.544, .41], [4.628, .487],
    [4.682, .593], [4.774, .593], [4.792, -.012]], m.trim);
  for (const s of pair) {
    prism(east, [[stair + s * 1.554, 4.608], [stair + s * 1.94, 4.731],
      [stair + s * 1.94, 4.822], [stair + s * 1.554, 4.822]], .092, .241, m.trim);
    box(east, stair + s * 2.753, 4.751, .195, 1.646, .143, .227, m.trim);
    box(east, stair + s * 2.916, 5.121, .154, 1.334, .579, .118, m.stone);
    cylinder(east, stair + s * 1.743, 4.977, .246, .08, .309, m.iron, .187);
    cylinder(east, stair + s * 1.743, 5.134, .246, .146, .024, m.lamp);
  }
  for (const i of sequence(17)) box(east, stair + (i - 8) * .157, 4.523, .556, .095, .134, .15, m.stone);
  cylinder(east, tower + .059, 2.52, .165, .049, 5.083, m.iron);
  for (const y of [.39, 2.87, 4.317]) cylinder(east, tower + .059, y, .165, .063, .086, m.zinc);
  plaque(k);
}

// UNiTN.'s 2024 permanent fit-out uses the same tall rounded strokes on
// a tilted tiled sill and on the green-bordered rear wall of the shop.
function shopMark(k: Lyceum, f: Face, x: number, y: number, z: number, h: number) {
  const { g, m, pane } = k;
  const stroke = new THREE.Shape();
  stroke.moveTo(-.25, .5);
  stroke.lineTo(-.25, -.251);
  stroke.bezierCurveTo(-.25, -.599, .25, -.599, .25, -.251);
  stroke.lineTo(.25, .5);
  stroke.lineTo(.127, .5);
  stroke.lineTo(.127, -.251);
  stroke.bezierCurveTo(.127, -.425, -.127, -.425, -.127, -.251);
  stroke.lineTo(-.127, .5);
  for (const dx of [-1.976, -1.077, 1.546]) {
    const letter = new THREE.ShapeGeometry(stroke, 6).scale(h, h, 1);
    if (dx > -1.4) letter.rotateZ(Math.PI);
    onFace(g, f, letter.translate(x + dx * h, y, z), m.dark);
  }
  for (const [dx, dy, w, height] of [[-.326, -.109, .124, .782], [-.326, .433, .124, .134],
    [.513, -.068, .124, .864], [.513, .437, .592, .126], [2.156, -.429, .137, .142]]) {
    pane(f, x + dx * h, y + dy * h, z, w * h, height * h, m.dark);
  }
}

function shopInterior(k: Lyceum, windows: Opening[]) {
  const { m, box, pane, cylinder, frame } = k;
  const x = 18.778, w = 19.521;
  // Keep the tiled identity wall opposite the entry. The new rear floor
  // and stair in lanxinExplore continue behind the three display bays.
  const start = 23.578, end = x + (w - .084) / 2;
  box(east, x, .074, -3.451, w, .119, 6.359, m.mint);
  box(east, (start + end) / 2, 1.843, -6.415, end - start, 3.5, .22, m.ochre);
  for (const s of pair) box(east, x + s * w / 2, 1.868, -3.453, .15, 3.602, 6.36, m.ochre);
  for (let j = 150; j < 200; j++) pane(east, 9.08 + j * .097, 1.817, -6.301, .006, 3.429, m.cove);
  for (const j of sequence(7)) pane(east, (start + end) / 2, .46 + j * .456, -6.299, end - start, .007, m.cove);
  frame(east, { x: shopDoor.x, w: 3.52, lo: 1.123, hi: 2.594 }, -6.267, .198, .075, m.green);
  shopMark(k, east, shopDoor.x, 1.857, -6.267, .465);
  box(east, x, 3.571, -3.389, w, .217, 6.274, m.wood);
  for (const i of sequence(10)) {
    const x = 9.934 + i * 1.958;
    for (const j of sequence(3)) box(east, x, 3.465, -1.343 - j * 2.047, 1.845, .067, 1.89, m.lamp);
  }
  for (const z of [-2.366, -4.413]) box(east, x, 3.44, z, w - .103, .101, .175, m.wood);
  for (const x of [9.297, 14.708, 19.759, 24.631, 28.267]) {
    box(east, x, 3.368, -3.361, .31, .302, 6.28, m.wood);
    box(east, x, 1.819, -4.066, .465, 3.398, .441, m.stone);
    box(east, x, 3.158, -3.262, .074, .082, 5.489, m.lamp);
  }
  for (const o of windows) {
    box(east, o.x + .18, 2.304, -4.071, .574, 2.37, .592, m.trim);
    box(east, o.x, .914, -4.071, 4.449, .427, .919, m.ochre);
    for (const s of pair) {
      box(east, o.x + s * 1.96, .433, -4.071, .476, .589, .879, m.ochre);
      box(east, o.x + s * 1.973, .131, -3.146, .24, .018, 5.546, m.ochre);
    }
    for (const i of sequence(40)) pane(east, o.x + (i - 19.5) * .109, .914, -3.607, .007, .428, m.cove);
    for (const y of [.817, 1.017]) pane(east, o.x, y, -3.604, 4.449, .007, m.cove);
    // The display rails are open U-shaped drops between three uprights.
    // Keep the windows clear as in the shop's opening photographs.
    const rail = (a: number, b: number, y: number) =>
      k.g.beam(east(o.x + a, y, -1.881), east(o.x + b, y, -1.881), .032, m.steel, .032, true);
    for (const dx of [-1.332, 0, 1.332]) {
      cylinder(east, o.x + dx, 1.103, -1.881, .02, 1.964, m.steel);
      cylinder(east, o.x + dx, 2.024, -1.881, .034, .068, m.steel);
      rail(dx - .142, dx + .142, 2.023);
    }
    box(east, o.x, 1.829, -1.848, .195, .061, .044, m.trim);
    rail(-1.942, -1.471, 2.023);
    rail(1.471, 1.942, 2.023);
    for (const s of pair) {
      for (const dx of [.139, 1.193]) {
        cylinder(east, o.x + dx * s, 1.465, -1.881, .016, 1.116, m.steel);
      }
      rail(s * .14, s * 1.192, .907);
    }
  }
  // Low rail in front of the flush-tiled wall at the back of the entrance.
  for (const s of pair) {
    const x = shopDoor.x + s * .776;
    cylinder(east, x, .614, -4.233, .024, .979, m.steel);
    cylinder(east, x, 1.064, -4.233, .041, .076, m.steel);
  }
  k.g.beam(east(shopDoor.x - .754, 1.064, -4.233), east(shopDoor.x + .754, 1.064, -4.233),
    .043, m.steel, .043, true);
}

type DisplayAxes = readonly [number, number, number];

function shopfront(k: Lyceum, positions: DisplayAxes) {
  const { width, m, box, cylinder, pane, frame, facade, reveal, mould } = k;
  const windows = positions.map(x => ({ x, w: 4.061, lo: .489, hi: 3.261 }));
  const holes = [...windows, shopDoor];
  const lamps = { axes: [9.685, 14.727, 19.733, 24.736, 27.452], y: 2.742 };
  facade(east, tower, width, -.161, 4.87, frontZ, m.granite, holes, lamps);
  mould([[width, frontZ - .07, 1, 0], [width, frontZ, 1, 1], [tower, frontZ, 0, 1]],
    [[4.42, -.017], [4.493, .123], [4.531, .176], [4.706, .176], [4.791, .093], [4.893, .113], [4.906, -.019]], m.stone);
  for (const o of holes) {
    reveal(east, o, frontZ, -.351, m.cove);
    frame(east, o, -.288, .051, .102, m.iron);
    // Fan-cut joints in the granite lintel, visible in close elevation.
    const n = o === shopDoor ? 3 : 5;
    for (let i = 0; i <= n; i++) {
      const dx = o.w * (i / n - .5);
      k.g.beam(east(o.x + dx, 3.522, frontZ + .009),
        east(o.x + dx * 1.084, 4.485, frontZ + .009), .013, m.stone, .014);
    }
  }
  for (const o of windows) {
    pane(east, o.x, (o.lo + o.hi) / 2, -.291, o.w - .089, o.hi - o.lo - .091, m.clear);
    box(east, o.x, .31, -.479, o.w + .009, .451, .37, m.granite);
    for (const s of pair) {
      pane(east, o.x + s * 1.075, .245, frontZ + .005, .012, .488, m.render);
    }
    const slope: Face = (x, y, z = 0) => [x, .638 + y * .686 + z * .728, -.516 - y * .728 + z * .686];
    pane(slope, o.x, 0, 0, o.w, .373, m.ochre);
    for (const j of sequence(69)) pane(slope, o.x + .058 * (j - 34), 0, .002, .004, .372, m.cove);
    pane(slope, o.x, .011, .003, o.w, .004, m.cove);
    shopMark(k, slope, o.x, .016, .009, .196);
  }
  box(east, 18.611, 3.472, -.079, 18.503, .118, .19, m.cove);
  box(east, 18.611, 3.547, -.023, 18.57, .072, .242, m.stone);
  for (const [a, b] of [[tower, 9.348], [27.905, width]]) {
    for (const y of [.49, 1.467, 2.446, 3.421, 4.406]) {
      pane(east, (a + b) / 2, y, frontZ + .006, b - a, .013, m.render);
    }
  }
  for (const x of lamps.axes) {
    const w = .607;
    box(east, x, 1.655, -.069, w, 3.377, .171, m.granite, [x, lamps.y]);
    for (const y of [.49, 1.467, 2.446]) pane(east, x, y, .022, w, .011, m.render);
    for (const [lo, hi, width, d] of [[3.192, 3.266, .636, .196], [3.266, 3.386, .712, .247],
      [3.386, 3.44, .752, .264], [3.44, 3.507, .812, .309]]) {
      box(east, x, (lo + hi) / 2, -.103 + d / 2, width, hi - lo, d, m.stone, [x, lamps.y]);
    }
    box(east, x, 2.73, .072, .107, .263, .123, m.zinc);
    cylinder(east, x, lamps.y, .181, .097, .362, m.zinc, .097, 14);
    for (const s of pair) cylinder(east, x, lamps.y + s * .183, .181, .083, .015, m.lamp);
  }
  const x = shopDoor.x, w = shopDoor.w;
  box(east, x, .056, -.383, w - .062, .137, .416, m.stone);
  box(east, x, .019, -.106, w + .036, .062, .209, m.granite);
  box(east, x, 3.065, -.444, w - .078, .345, .201, m.wood);
  box(east, x, 2.891, -.459, .394, .087, .233, m.steel);
  for (const s of pair) {
    const span = .833, angle = -s * 1.458;
    const leaf = localFace(x + s * (w / 2 - .092) - (s > 0 ? span * Math.cos(angle) : 0),
      -.272 + (s > 0 ? span * Math.sin(-angle) : 0), angle);
    frame(leaf, { x: span / 2, w: span, lo: .142, hi: 3.212 }, 0, .043, .079, m.iron);
    pane(leaf, span / 2, 1.677, 0, span - .076, 2.993, m.clear);
    const u = s > 0 ? .118 : span - .118;
    for (const t of pair) {
      cylinder(leaf, u, 1.037, t * .094, .017, 1.218, m.steel);
      cylinder(leaf, u, 1.037, t * .094, .019, .532, m.brass);
      box(leaf, u, 1.037 + t * .608, 0, .029, .029, .206, m.steel);
    }
  }
  shopInterior(k, windows);
}

export function lyceumShop(k: Lyceum, positions: DisplayAxes) {
  gate(k);
  shopfront(k, positions);
}
