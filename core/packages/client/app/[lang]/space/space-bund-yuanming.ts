import { ConeGeometry, SphereGeometry, type Mesh } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { localFace, onFace, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import {
  arc, chamfer, corner, cornice, depth, eave, first, flat, half, moved, pair, seq,
  yuanmingKit, type Kit, type Light, type Mat,
} from './space-bund-yuanming-kit';
import { apartmentDoor, cornerPorch } from './space-bund-yuanming-porches';
import { pennant, shop, topiary } from './space-bund-yuanming-shops';
import { tiledRoofs } from './space-bund-yuanming-roof';

// 115 Yuanmingyuan Road. The scaled east elevation and site plan in
// davidchipperfield.com/projects/rockbund-project show two cut corners,
// not the single chamfer and shared south wall in OSM way/446934760.
// Local +X is north along the frontage, +Z faces the pedestrian street.
const street = localFace(0, 0, 0);
const lobby = 2.22;
const wing = (flat + lobby) * .5;
const attic = 18.07;
const sideLength = depth - corner;
const landing = (s: number) => localFace(s * (flat + corner / 2), -corner / 2, -s * Math.PI / 4);

function courses({ g, m }: Kit) {
  const belt = (y: number, h: number, out: number, mat: Mat) => {
    const mitre = out * (Math.SQRT2 - 1);
    const cut = y > 16 ? .555 : 0;
    const turn = lobby - mitre / 2;
    const path: Plan = [[half + out, -depth - out], [half + out, -corner + mitre], [flat + mitre + cut, out - cut],
      [turn, out - cut], [turn, out - .129], [-turn, out - .129], [-turn, out - cut],
      [-flat - mitre - cut, out - cut], [-half - out, -corner + mitre], [-half - out, -depth - out]];
    // The outer belt remains continuous. Only the north shop stair
    // passes through the four solid courses of the first-floor slab.
    const holes: Plan[] = y < 5
      ? [[[2.674, -9.37], [2.674, -4.35], [5.74, -4.35], [5.74, -9.37]]] : [];
    g.extrude({ points: path, holes }, y, h, mat);
  };
  belt(4.49, .134, .054, m.brick);
  belt(4.621, .089, .115, m.terra);
  belt(4.707, .118, .186, m.granite);
  belt(4.821, .042, .168, m.stone);
  belt(13.017, .146, .066, m.red);
  belt(13.16, .136, .103, m.brick);
  belt(13.291, .058, .142, m.terra);
  belt(13.346, .129, .195, m.red);
  belt(13.473, .046, .221, m.joint);
  belt(13.516, .099, .276, m.stone);
  belt(16.532, .104, .068, m.terra);
  belt(16.634, .173, .123, m.brick);
  belt(16.806, .095, .209, m.joint);
  belt(16.897, .078, .241, m.zinc);
}

// The terracotta aprons are built up in three planes. The little triangular
// foot of the raised panel sits on the rolled head below, not on the sash.
function apron({ m, section, band, box }: Kit, f: Face, x: number) {
  band(f, x, 9.49, 1.488, 1.376, .033, m.brick);
  for (const s of pair) {
    box(f, x + s * .617, 9.489, .041, .174, 1.303, .101, m.brick);
    band(f, x + s * .615, 10.07, .277, .139, .129, m.red);
    band(f, x + s * .292, 9.6, .066, .711, .123, m.terra);
    band(f, x + s * .233, 9.64, .057, .506, .086, m.red);
  }
  band(f, x, 9.921, .599, .075, .133, m.red);
  band(f, x, 9.385, .459, .078, .151, m.red);
  band(f, x, 9.284, .284, .155, .109, m.brick);
  section(f, [[x - .219, 8.849], [x, 9.185], [x + .219, 8.849]], .018, .109, m.terra);
  section(f, [[x - .148, 8.862], [x, 9.097], [x + .148, 8.862]], .117, .059, m.red);
}

function centreBay(k: Kit) {
  const { m, band, wall, section, sash, box, sill, head, uplight } = k;
  const f = moved(street, 0, -.128);
  const lower: Light = [0, 2.706, 5.864, 8.061, .187];
  const lunette: Light = [0, 2.684, 10.105, 10.957, 1.24];
  const upper: Light = [0, 2.614, 14.191, 15.344];
  wall(f, -lobby, lobby, 4.775, cornice, m.brick, [lower, lunette]);
  wall(f, -lobby, lobby, cornice, eave, m.lime, [upper]);
  apartmentDoor(k, street);
  sash(f, lower, 4, 1);
  // One open wood leaf under the fixed fanlights, as in the street view.
  const hinge = f(-1.287, 0, -.119);
  const leaf = localFace(hinge[0], hinge[2], 1.208);
  for (const x of [0, .584]) box(leaf, x, 6.647, 0, .063, 1.386, .066, m.timber);
  for (const y of [5.979, 6.632, 7.318]) box(leaf, .292, y, .011, .536, .061, .075, m.oak);
  box(leaf, .553, 6.568, .056, .033, .105, .042, m.gold);
  sash(f, lunette, 6, 3);
  box(f, 0, 11.401, -.206, 2.394, .075, .114, m.timber);
  box(f, 0, 10.599, -.198, 2.58, .049, .063, m.timber);
  for (const s of pair) {
    box(f, s * .992, 11.191, -.191, .054, .46, .09, m.timber);
    box(f, s * 1.164, 11.025, -.201, .272, .074, .087, m.timber);
  }
  sash(f, upper, 6, 2, true);
  sill(f, lower, true);
  sill(f, lunette);
  sill(f, upper);
  head(f, lower, .536, 23, .209);
  // Concentric courses with a tall brick archivolt around the fanlight.
  const curve = (delta: number) => arc(0, lunette[3], lunette[1] / 2 + delta, 1.24 + delta, 24);
  for (const d of [.069, .154, .551]) section(f, [...curve(d), ...curve(d + .052).reverse()], -.01,
    d < .2 ? .131 : .116, d === .154 ? m.red : m.terra);
  const a = curve(.208), b = curve(.544);
  for (const i of seq(24)) {
    const p: Point = [a[i][0] * .961 + a[i + 1][0] * .039, a[i][1] * .961 + a[i + 1][1] * .039];
    const q: Point = [b[i][0] * .961 + b[i + 1][0] * .039, b[i][1] * .961 + b[i + 1][1] * .039];
    section(f, [p, q, b[i + 1], a[i + 1]], -.017, i % 2 ? .074 : .085, m.red);
  }
  band(f, 0, 9.081, 2.92, .104, .142, m.stone);
  for (const s of pair) {
    band(f, s * 1.723, 10.869, .497, .085, .106, m.terra);
    band(f, s * 1.55, 10.426, .229, .819, .047, m.brick);
    band(f, s * 1.166, 9.555, .262, .859, .071, m.red);
    band(f, s * 1.184, 9.904, .327, .151, .162, m.granite);
    section(f, [[s * 1.322, 14.101], [s * 1.295, 13.692], [s * 1.198, 13.799],
      [s * 1.075, 13.761], [s * .976, 13.415], [0, 13.415], [0, 14.101]], -.012, .089, m.brick);
  }
  for (const s of pair) {
    box(f, s * .656, 9.541, .048, .277, .28, .113, m.stone);
    for (const i of pair) for (const j of pair) {
      box(f, s * .656 + i * .23, 9.541 + .222 * j, .038, .16, .158, .093, m.stone);
    }
  }
  band(f, 0, 9.525, .324, .89, .093, m.brick);
  band(f, 0, 9.193, .558, .198, .153, m.red);
  band(f, 0, 9.999, .563, .106, .171, m.granite);
  band(f, 0, 13.724, .391, .721, .104, m.brick);
  band(f, 0, 15.51, 2.924, .319, .064, m.stone);
  band(f, 0, 15.781, 4.461, .13, .115, m.red);
  for (const x of [-1.248, 0, 1.248]) uplight(f, x, 16.973, .075);
}

// The spotlights sit at the foot of each strip of render between windows.
// Keep those piers as unit-UV panels for the common grazing light shader.
function plaster(k: Kit, f: Face, a: number, b: number, rows: Light[][]) {
  const panel = (x: number, y: number, w: number, h: number) =>
    k.box(f, x + w / 2, y + h / 2, -.195, w, h, .39, k.m.lime);
  let left = a;
  for (const [i, [x, w]] of rows[0].entries()) {
    panel(left, first, x - w / 2 - left, 12.517 - first);
    let y = first;
    for (const row of rows) {
      const [, , sill, spring] = row[i];
      panel(x - w / 2, y, w, sill - y);
      y = spring;
    }
    panel(x - w / 2, y, w, 12.517 - y);
    left = x + w / 2;
  }
  panel(left, first, b - left, 12.517 - first);
}

function streetWing(k: Kit, s: number) {
  const { m, wall, band, label, section, sash, sill, head, uplight, box } = k;
  const f = moved(street, s * wing), span = (flat - lobby) / 2;
  const windows: Light[] = pair.map(i => [i * 1.468, 1.463, 1.596, 3.915]);
  const second: Light[] = pair.map(i => [i * 1.468, 1.445, 5.913, 8.237]);
  const third: Light[] = pair.map(i => [i * 1.468, 1.445, 10.307, 12.481]);
  const fourth: Light[] = pair.map(i => [i * 1.197, 1.599, 14.376, 15.667]);
  wall(f, -span, span, -.176, first, m.brick, windows);
  plaster(k, f, -span, span, [second, third]);
  wall(f, -span, span, 12.517, cornice, m.brick);
  wall(f, -span, span, cornice, attic, m.lime, fourth);
  band(f, 0, 1.524, 4.731, .129, .164, m.granite);
  band(f, 0, 1.399, 4.592, .134, .083, m.terra);
  band(f, 0, 1.242, 4.507, .181, .036, m.brick);
  for (const [i, window] of windows.entries()) {
    shop(k, f, window, s > 0, s < 0, s > 0);
    sash(f, second[i], 2, s > 0 ? 2 : i, false, s > 0);
    sash(f, third[i], 2, s > 0 ? 1 : 3 - i);
    sash(f, fourth[i], 4, s > 0 ? i : 1 + i, true);
    sill(f, second[i], true);
    sill(f, third[i]);
    head(f, second[i], .498, 15, .278);
    apron(k, f, window[0]);
    const dir = i ? 1 : -1;
    band(f, dir * 2.873, 15.777, 1.282, .283, .026, m.brick);
    if (s > 0) {
      box(f, window[0], .22, .033, .768, .247, .097, m.stone);
      for (let j = 0; j < 4; j++) box(f, window[0], .151 + .04 * j, .083, .573, .017, .036, m.iron);
    }
  }
  band(f, 0, 14.312, 4.259, .135, .104, m.granite);
  band(f, 0, 15.796, 4.4, .251, .029, m.stone);
  for (const x of [-2.899, 0, 2.899]) uplight(f, x, 4.851, .104);
  if (s > 0) pennant(k, wing);
  // The left tablet bears AD. The date itself appears on the north gable.
  section(f, [[-3.262, attic - .046], [0, 20.844], [3.262, attic - .046]], -.334, .344, m.lime);
  band(f, 0, attic - .084, 6.503, .156, .046, m.brick);
  for (const t of pair) {
    const x = t * 3.271;
    section(f, [[x, attic - .063], [0, 20.808], [0, 20.927], [x, attic + .068]], -.361, .417, m.granite);
    band(f, t * 3.387, attic + .008, .38, .112, .074, m.granite);
  }
  band(f, 0, 18.136, .945, .898, .09, m.stone);
  band(f, 0, 17.71, 1.126, .104, .169, m.granite);
  band(f, 0, 18.547, 1.145, .1, .157, m.capital);
  band(f, 0, 18.639, 1.363, .093, .214, m.granite);
  label(f, s < 0 ? 'AD' : '1904', 0, 18.095, .087, s < 0 ? .565 : .771, .341, m.iron, .026, -.064);
}

function cornerBay(k: Kit, s: number) {
  const { g, m, wall, box, band, head, sash, sill, post } = k;
  const f = landing(s);
  const lower: Light = [0, 1.027, 5.041, 8.16];
  const upper: Light = [0, 1.693, 10.173, 12.493];
  const top: Light = [0, 1.114, 14.424, 15.516];
  cornerPorch(k, f, s > 0);
  if (s > 0) topiary(k, f);
  wall(f, -chamfer, chamfer, 3.89, 16.951, m.brick, [lower, upper, top]);
  sash(f, lower, 2, s > 0 ? 2 : 0, false, s > 0);
  sash(f, upper, 2, 3);
  sash(f, top, 2, s > 0 ? 2 : 1, true);
  sill(f, upper);
  sill(f, top);
  head(f, lower, .564, 15, .371);
  band(f, 0, 12.701, 1.901, .406, .06, m.stone);
  band(f, 0, 15.711, 1.43, .396, .049, m.stone);
  for (const t of pair) {
    band(f, t * 1.797, 9.009, .471, 8.322, .044, m.lime);
    band(f, t * 1.152, 7.472, .64, 4.932, .068, m.brick);
    band(f, t * 1.149, 9.872, .764, .176, .142, m.terra);
    band(f, t * 1.151, 10.021, .81, .11, .183, m.granite);
    k.drain(f, t * 1.954, 13.291);
  }
  band(f, 0, 9.828, 2.634, .086, .074, m.joint);
  for (const i of [-1, 0, 1]) {
    const w = i ? .622 : 1.608, x = 1.115 * i, y = i ? 18.23 : 18.827;
    box(f, x, (16.885 + y) / 2, -.116, w, y - 16.885, .458, m.brick);
    band(f, x, y, w + .09, .137, .168, m.granite);
    post(f, x, y + .123, -.075, .097, .132, m.stone);
    g.add(new SphereGeometry(.167, 9, 6), m.granite, f(x, y + .314, -.075));
  }
}

function alley(k: Kit, s: number) {
  const { g, m, wall, band, sill, sash, head, drain, uplight, section } = k;
  // The paired windows and the wide central light in the projecting bay
  // follow the 2026 BEAST shop photographs. South returns are inferred.
  const f = localFace(s * half, -corner, -s * Math.PI / 2);
  const zones = [
    { a: 0, b: 2.93, x: [1.375] },
    { a: 2.93, b: 9.535, x: [4.148, 6.222, 8.296] },
    { a: 9.535, b: sideLength, x: [11.152, 14.418] },
  ];
  for (const [index, zone] of zones.entries()) {
    const middle = index === 1;
    const face = moved(f, 0, middle ? .12 : 0);
    const u = s * (zone.a + zone.b) / 2, w = zone.b - zone.a;
    const windows: Light[] = zone.x.map((x, i) =>
      [s * x, middle && i !== 1 ? .94 : 1.45, 1.596, 3.925, middle ? .113 : 0]);
    const second: Light[] = windows.map(([x, width]) => [x, width, 5.919, 8.209, middle ? .149 : 0]);
    const third: Light[] = windows.map(([x, width]) => [x, width, 10.314, middle ? 12.387 : 12.486, middle ? .13 : 0]);
    wall(face, u - w / 2, u + w / 2, -.163, first, m.brick, windows);
    if (middle) wall(face, u - w / 2, u + w / 2, first, 12.517, m.brick, [...second, ...third]);
    else plaster(k, face, u - w / 2, u + w / 2, [second, third].map(row => row.slice().sort((a, b) => a[0] - b[0])));
    wall(face, u - w / 2, u + w / 2, 12.517, cornice, m.brick);
    for (const [i, hole] of windows.entries()) {
      const x = hole[0];
      if (index < 2) shop(k, face, hole, s > 0, false, s > 0 && !middle);
      // Two jade window surrounds occupy the last ground-floor pair.
      else if (s < 0) sash(face, hole, 2, i + 1);
      sash(face, second[i], 2, s > 0 ? 2 : (index + i) % 4, false, s > 0 && index < 2);
      sash(face, third[i], 2, (index + i + 1) % 4);
      if (middle) {
        for (const h of [hole, second[i], third[i]]) {
          const rise = h === hole ? .567 : .438;
          head(face, h, rise, 13, .256, false);
        }
      } else {
        sill(face, hole);
        sill(face, second[i], true);
        sill(face, third[i]);
        head(face, second[i], .526, 13, .203);
        apron(k, face, x);
      }
    }
    if (middle) {
      for (const y of [1.539, 5.84, 10.238]) band(face, u, y, w + .07, .126, .13, m.granite);
      for (const y of [4.592, 8.945]) {
        band(face, u, y, w + .022, .104, .114, m.joint);
        band(face, u, y + 1.011, w + .052, .077, .152, m.terra);
        for (const dx of [-3.139, -2.075, 0, 2.075, 3.139]) {
          band(face, u + dx, y + .565, .252, 1.041, .121, m.brick);
          band(face, u + dx, y + .109, .311, .139, .139, m.red);
          band(face, u + dx, y + .987, .321, .108, .168, m.terra);
        }
        // Diaper brickwork under the two projecting sills. The relief is
        // shallow and staggered, independent of the structural piers.
        for (const j of seq(5)) for (const i of seq(19)) {
          const dx = (i - 9 + .5 * (j % 2)) * .313;
          if (Math.abs(dx) < .138 || Math.abs(Math.abs(dx) - 2.075) < .165) continue;
          const diamond = new ConeGeometry(1, .055, 4, 1, true).rotateX(Math.PI / 2).scale(.154, .127, 1);
          onFace(g, face, diamond.translate(u + dx, y + .186 + .166 * j, .025), m.red);
        }
      }
    }
    if (!middle) for (const t of pair) uplight(face, u + t * (w / 2 - .326), 4.854, .113);
  }
  const row: Light[] = [1.459, 4.009, 6.498, 8.883, 11.442, 14.499].map((p, i) =>
    i === 0 || i === 2 ? [p * s, 1.709, 14.265, 14.921, .786] : [p * s, 1.21, 14.278, 15.682]);
  wall(f, Math.min(0, s * sideLength), Math.max(0, s * sideLength), cornice, eave, m.lime, row);
  for (const [i, light] of row.entries()) {
    const [x, w, , y, rise] = light;
    sash(f, light, rise ? 4 : 2, (i + 1) % 4, true);
    sill(f, light);
    if (rise) {
      const rim = arc(x, y, w / 2 + .25, rise + .25);
      section(f, [...rim, ...arc(x, y, w / 2, rise).reverse()], -.02, .102, m.brick);
    }
    if (i % 2 === 0) uplight(f, x, 13.609, .161);
  }
  for (const x of [2.812, 9.699, sideLength - .184]) drain(f, s * x, 16.707);
}

function back(k: Kit) {
  const { m, box, band, sash, wall, sill, head, drain } = k;
  const rear = localFace(0, -depth, Math.PI);
  const span = half - .39; // side-wall end returns close the last 39 cm
  const openings: Light[] = [];
  const casements: Light[] = [];
  const upper: Light[] = [];
  for (const [i, x] of [-10.479, -7.464, -4.708, -2.535, 0, 2.535, 4.708, 7.464, 10.479].entries()) {
    const wingBay = Math.abs(x) > 6, w = wingBay ? 1.419 : 1.195;
    const a: Light = [x, x ? w : 1.777, x ? 1.547 : .19, 3.812, x ? .171 : .212];
    const b: Light = [x, w, 5.911, 8.182, wingBay ? 0 : .103];
    const c: Light = [x, w, 10.285, 12.462];
    const d: Light = [x, .897, 14.357, 15.665];
    openings.push(a);
    casements.push(b, c);
    upper.push(d);
    if (x) {
      sill(rear, a);
      sash(rear, a, 2, i % 2);
    } else {
      box(rear, 0, 2.071, -.245, 1.983, 4.062, .155, m.iron);
      for (const s of pair) {
        box(rear, s * .415, 1.564, -.117, .786, 2.567, .089, m.timber);
        box(rear, s * .415, 2.044, -.066, .631, 1.354, .061, m.glass[1]);
        box(rear, s * .123, 1.247, -.012, .046, .291, .087, m.gold);
        box(rear, s * .416, 3.372, -.111, .743, .744, .054, m.glass[2]);
      }
      box(rear, 0, .098, .066, 2.073, .23, .684, m.granite);
    }
    sash(rear, b, 2, (i + 1) % 4);
    sash(rear, c, 2, (i * 3) % 4);
    sash(rear, d, 2, (i * 3 + 2) % 4, true);
    sill(rear, b);
    sill(rear, c);
    sill(rear, d);
    band(rear, x, 15.783, 1.224, .222, .073, m.stone);
    head(rear, b, .543, 11, .242);
    if (wingBay) {
      apron(k, rear, x);
      head(rear, c, .459, 11, .23, false);
    }
  }
  wall(rear, -span, span, -.17, first, m.brick, openings);
  for (const [lo, hi] of [[-span, -6.03], [-6.03, 6.03], [6.03, span]]) {
    const holes = casements.filter(([x]) => x > lo && x < hi);
    wall(rear, lo, hi, first, 12.517, lo * hi < 0 ? m.brick : m.lime, holes);
  }
  wall(rear, -span, span, 12.517, cornice, m.brick);
  wall(rear, -span, span, cornice, eave, m.lime, upper);
  for (const s of pair) {
    drain(rear, s * 6.086, 16.839);
    band(rear, s * 11.96, 8.958, .317, 8.174, .024, m.brick);
  }
}

export function yuanmingApartments(lots: Lot, material: MaterialFactory, font: Font) {
  const k = yuanmingKit(lots, material, font);
  courses(k);
  centreBay(k);
  for (const s of pair) {
    streetWing(k, s);
    cornerBay(k, s);
    alley(k, s);
  }
  back(k);
  tiledRoofs(k);
  const group = k.group();
  // Bake the bearing into mesh-local geometry, retaining a plain group
  // translation for the shared Blender authoring and GLB export path.
  const bearing = Math.PI / 2 + Math.atan2(3.7, 28.9);
  for (const child of group.children) (child as Mesh).geometry.rotateY(bearing);
  return group;
}
