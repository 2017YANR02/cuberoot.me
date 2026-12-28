import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import {
  block, localFace, onFace, panel, removeCollinearCaps, ribbon, type Face, type Lot, type Plan,
} from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import { bundFlag } from './space-bund-flag';
import { customsAttic } from './space-bund-clock-detail-attic';
import { customsDial } from './space-bund-clock-detail-dial';
import { customsPortico } from './space-bund-clock-detail-portico';

type Mat = THREE.Material;
type Profile = [halfWidth: number, y: number, material: Mat, chamfer?: number];
const rectangle = (x: number, y: number, width: number, height: number): Plan => [
  [x - width / 2, y], [x + width / 2, y], [x + width / 2, y + height], [x - width / 2, y + height],
];

// Increment to root/147/5. The axis is the centre of way/178407326 in
// customsHouse's river-front frame. Its local datum is 44 cm above the pavement.
// References: The Paper 16732846 (dial), Shanghai LOOK 31849203 (lantern),
// Jiefang Daily 124816 (horns) and the Bund night view 32632115 (west face).
export function customsDetail(lots: Lot, material: MaterialFactory, font: Font) {
  const { g, finish, group } = block('Bund 13 clock', [-1294.15, 1643.15], lots, material);
  g.group.position.y = 0;
  const angle = Math.atan2(36.2, 4.2) - Math.PI;
  const faces = [0, 1, 2, 3].map(i => localFace(0, 0, angle + i * Math.PI / 2));
  const stone = heritageFinish(finish('dressed granite', 0xbeb39e, .026, .83, .052), 'ashlar');
  const lintel = heritageFinish(finish('fawn voussoirs', 0xb2a58f, .03, .86, .051), 'granite');
  const buff = heritageFinish(finish('buff granite', 0xc6bba6, .027, .84, .051), 'granite');
  const trim = heritageFinish(finish('cornice beds', 0xc7bba7, .031, .77, .082), 'trim');
  const wash = heritageFinish(finish('illuminated cornices', 0xd9bc8c, .037, .77, 1.12), 'trim');
  const rebate = heritageFinish(finish('shaded rebates', 0x766753, .063, .79, .031), 'granite');
  const copper = heritageFinish(finish('bronze lantern', 0xc29c55, .27, .56, .78), 'bronze');
  const ogee = heritageFinish(finish('patinated hips', 0x7a5c42, .38, .51, .086), 'bronze');
  const sash = heritageFinish(finish('bronze lattice', 0x61503a, .56, .47, .079), 'bronze');
  const sheet = heritageFinish(finish('sheet metal', 0x59524a, .57, .48, .038), 'bronze');
  const iron = finish('blackened iron', 0x222120, .28, .46, .012);
  const recess = finish('hatch shadows', 0x13181c, .038, .87, .011);
  const glass = finish('lantern lights', 0x6f6956, .19, .29, .46);
  const grille = finish('tower windows', 0x7c8582, .083, .35, .216);
  const tin = finish('horn bells', 0x777774, .39, .52, .196);
  const lens = finish('projector glass', 0xffdda0, .065, .29, 1.17);
  const clock = {
    milk: finish('milk glass', 0xf1efdf, .019, .43, .98),
    opal: finish('opal glass', 0xe2e8e8, .019, .41, .89),
    edge: finish('enamel bead', 0xc9c6b2, .12, .36, .65),
    lead: finish('lead cames', 0x343634, .29, .45, .016),
    iron,
    pin: finish('spindle nuts', 0x906e43, .57, .37, .055),
  };
  const box = (f: Face, x: number, y: number, d: number, w: number, h: number, t: number, m: Mat) =>
    panel(g, f, [w, h, t], [x, y, d], m);
  const cut = (f: Face, outline: Plan, back: number, front: number, m: Mat, holes: Plan[] = []) => {
    const vertices = (p: Plan) => p.map(v => new THREE.Vector2(...v));
    const shape = new THREE.Shape(vertices(outline));
    for (const aperture of holes) shape.holes.push(new THREE.Path(vertices(aperture)));
    const part = new THREE.ExtrudeGeometry(shape, { depth: front - back, bevelEnabled: false });
    removeCollinearCaps(part);
    onFace(g, f, part.translate(0, 0, back), m);
  };
  // Mitred profiles continue around all four corners. Each level has its
  // own splay, including the broad octagonal returns around the sound ports.
  const ring = (r: number, y: number, c = .045) => {
    const path = faces.flatMap(f => [f(r - c, y, r), f(c - r, y, r)]);
    return [...path, path[0]];
  };
  const courses = (start: [number, number, number?], ...profile: Profile[]) => {
    let from = ring(...start);
    for (const [r, y, m, c] of profile) {
      const to = ring(r, y, c);
      ribbon(g, from, to, m);
      from = to;
    }
  };
  const corner = (f: Face, half: number, bevel: number): Face => {
    const h = half - bevel / 2;
    return (u, y, d = 0) => f(-h + (u - d) * Math.SQRT1_2, y, h + (u + d) * Math.SQRT1_2);
  };

  customsAttic(g, faces[0], faces[2], {
    stone, buff, trim, lintel, rebate, wash, sheet, sash, grille, iron, lens,
  });

  // A two-light bronze sash with independent glazing bars behind the sill.
  function lattice(f: Face, x: number, bottom: number, width: number, height: number,
    d: number, cols: number, rows: number, pane: Mat) {
    box(f, x, bottom + height / 2, d, width + .022, height + .022, .038, pane);
    const w = width / cols, h = height / rows;
    for (let i = 0; i <= cols; i++) {
      const u = x - width / 2 + i * w;
      box(f, u, bottom + height / 2, d + .059, .045, height, .056, sash);
      if (i === cols) continue;
      for (let j = 0; j < rows; j++) {
        const y = bottom + j * h;
        const a = f(u, y, d + .036), b = f(u + w, y + h, d + .036);
        g.beam(a, b, .027, sash);
        g.beam(f(u + w, y, d + .032), f(u, y + h, d + .032), .027, sash);
      }
    }
    for (let j = 0; j <= rows; j++) {
      box(f, x, bottom + j * h, d + .068, width, j === 0 || j === rows ? .083 : .043, .062, iron);
    }
  }
  function lowerDrum(f: Face, side: number) {
    // The river face already has three deep rebuilt grilles and light rigs.
    // The other faces still have two blank louvres in the original boxes.
    const axes = [-2.18, 0, 2.18];
    const east = side === 0;
    if (east) {
      for (const x of axes) box(f, x, 46.176, 4.868, 1.226, 4.946, .021, grille);
    } else {
      cut(f, rectangle(0, 43.22, 11.23, 5.94), 5.52, 5.895, stone,
        axes.map(x => rectangle(x, 43.72, 1.22, 4.93)));
      for (const x of axes) {
        lattice(f, x, 43.72, 1.22, 4.93, 5.742, 2, 8, grille);
        box(f, x, 43.695, 5.789, 1.32, .107, .324, trim);
      }
      if (side === 1 || side === 2) box(corner(f, 5.895, .28), 0, 46.14, -.049, .402, 5.82, .116, buff);
      if (side !== 2) box(f, side === 1 ? 5.553 : -5.553, 46.14, 5.396, .142, 5.82, .31, stone);
    }
    const d = east ? 5.087 : 5.848;
    for (const x of axes) {
      box(f, x, 45.572, d, 1.206, .483, .064, sash);
      for (const s of [-1, 1]) {
        box(f, x + s * .293, 45.572, d + .043, .506, .358, .041, iron);
        box(f, x + s * .293, 45.572, d + .072, .383, .261, .032, sheet);
      }
      for (const y of [44.958, 46.232, 47.46]) box(f, x, y, d + .02, 1.2, .072, .133, sash);
    }
  }

  // The southwest maintenance ladder and its curved safety cage run up
  // the return next to the three tall windows in the 2026 night view.
  function serviceLadder(f: Face) {
    const x = -4.368;
    for (const sign of [-1, 1]) {
      box(f, x + sign * .257, 46.728, 6.221, .044, 6.973, .064, sheet);
      for (const y of [43.643, 45.157, 46.832, 48.422]) {
        box(f, x + sign * .257, y, 6.056, .048, .071, .357, iron);
      }
    }
    for (let k = 0; k < 24; k++) box(f, x, 43.438 + k * .276, 6.238, .494, .033, .037, sheet);
    const point = (k: number, y: number) => f(x + .366 * Math.cos(k * Math.PI / 10), y,
      6.233 + .599 * Math.sin(k * Math.PI / 10));
    for (let k = 0; k <= 10; k += 2) g.beam(point(k, 45.172), point(k, 50.187), .024, sheet);
    for (let j = 0; j <= 5; j++) {
      const y = 45.187 + j * .994;
      box(f, x, y, 6.24, .742, .047, .035, sheet);
      for (let k = 0; k < 10; k++) g.beam(point(k, y), point(k + 1, y), .039, sheet);
    }
  }
  serviceLadder(faces[1]);

  // Retain the five operating east fixtures. Fit their missing mounting
  // shoes and model the corresponding unlit housings on the other ledges.
  function clockLights(f: Face, east: boolean) {
    for (const x of [-5.1, -2.6, 0, 2.6, 5.1]) {
      box(f, x, 49.836, 5.848, .315, .146, .361, sheet);
      if (east) continue;
      box(f, x, 49.914, 5.852, .228, .074, .266, iron);
      for (const s of [-1, 1]) box(f, x + s * .143, 50.022, 5.851, .038, .231, .064, sheet);
      const slope = new THREE.BoxGeometry(.269, .151, .319).rotateX(-.421);
      onFace(g, f, slope.translate(x, 50.117, 5.837), iron);
      const lensPlate = new THREE.BoxGeometry(.221, .023, .257).rotateX(-.421);
      onFace(g, f, lensPlate.translate(x, 50.193, 5.804), lens);
    }
  }

  function clockWall(f: Face) {
    const arc = (a: number, r: number): [number, number] => [Math.sin(a) * r, 55.7 + Math.cos(a) * r];
    const n = 36, da = 2 * Math.PI / n;
    const reveal = Array.from({ length: 3 * n }, (_, i) => arc(i * da / 3, 3.267));
    cut(f, rectangle(0, 51.366, 8.99, 8.551), 4.477, 4.554, stone, [reveal]);
    // Each voussoir projects slightly to pick out its radial joints.
    for (let i = 0; i < n; i++) {
      const start = i * da + .002, end = (i + 1) * da - .002;
      const line = (r: number) => Array.from({ length: 4 }, (_, k) => arc(start + k * (end - start) / 3, r));
      cut(f, [...line(2.837), ...line(3.255).reverse()], 4.482,
        4.569 + (i * 7 % 5) * .002, i % 7 === 3 || i % 5 === 1 ? lintel : buff);
    }
    for (const s of [-1, 1]) {
      box(f, s * 4.085, 55.599, 4.562, .802, 8.548, .133, stone);
      box(f, s * 3.68, 55.601, 4.572, .031, 8.537, .084, rebate);
      box(f, s * 4.451, 55.588, 4.638, .078, 8.53, .043, lintel);
    }
    const arris = corner(f, 4.644, .166);
    box(arris, 0, 55.591, -.04, .232, 8.551, .093, buff);
    customsDial(g, f, clock);
  }

  // Each air horn has a rolled lip, a flared throat and a central driver.
  function horn(f: Face, x: number, y: number, d: number, r: number, depth: number) {
    const bowl = [[1, -.23], [1, -.05], [.934, 0], [.85, -.05], [.54, -.29], [.209, -.81], [.151, -.99]];
    const contour = bowl.map(([rad, z]) => new THREE.Vector2(rad * r, z * depth));
    onFace(g, f, new THREE.LatheGeometry(contour, 14).rotateX(Math.PI / 2).translate(x, y, d), tin);
    onFace(g, f, new THREE.CylinderGeometry(.13 * r, .23 * r, depth * .72, 10)
      .rotateX(Math.PI / 2).translate(x, y, d - depth * .61), iron);
  }
  function belfry(f: Face) {
    const aperture: Plan = [[-1.499, 62.99], [1.499, 62.99], [1.499, 64.699], [.961, 64.98],
      [-.961, 64.98], [-1.499, 64.699]];
    cut(f, rectangle(0, 62.682, 7.18, 3.01), 3.796, 4.11, stone, [aperture]);
    cut(f, aperture, 3.751, 3.821, recess);
    box(f, 0, 62.959, 4.02, 3.21, .13, .414, buff);
    for (const sign of [-1, 1]) {
      g.beam(f(sign * 1.528, 64.712, 4.112), f(sign * .971, 65.008, 4.112), .059, trim);
    }
    box(f, 0, 65.011, 4.102, 1.95, .065, .069, trim);
    for (const y of [63.487, 64.239]) {
      box(f, 0, y, 3.854, 2.993, .118, .042, sheet);
      for (let j = -2; j <= 2; j++) horn(f, j * .574, y, 4.074, .273, .219);
    }
    // Three dark acoustic grilles appear in the 2025 and 2026 views.
    // Open slats let the metal bell mouths show through at close range.
    for (const x of [-1.47, -.49, .49, 1.47]) box(f, x, 63.815, 4.111, .051, 1.578, .058, iron);
    for (const y of [63.061, 64.596, 64.708]) box(f, 0, y, 4.129, 3.028, .068, .051, iron);
    for (let j = 0; j < 29; j++) {
      const y = 63.123 + j * .064;
      const width = 2.967 - Math.max(0, y - 64.681) * 3.863;
      const slat = new THREE.BoxGeometry(width, .031, .047).rotateX(.374);
      onFace(g, f, slat.translate(0, y, 4.099), recess);
    }
    const bevel = corner(f, 4.11, .52);
    cut(bevel, rectangle(0, 62.682, .736, 3.01), -.094, 0, buff, [rectangle(0, 62.945, .541, 1.918)]);
    box(bevel, 0, 63.9, -.091, .542, 1.958, .028, recess);
    for (const y of [63.496, 64.179]) horn(bevel, 0, y, .034, .222, .106);
    for (const y of [63.107, 63.838, 64.66]) box(bevel, 0, y, .024, .533, .048, .05, sash);
  }

  function lantern(f: Face) {
    const windows = [[-1.28, .37], [0, 1.374], [1.28, .37]];
    cut(f, rectangle(0, 66.785, 5.26, 3.41), 2.92, 3.196, copper,
      windows.map(([x, w]) => rectangle(x, 67.119, w, 2.477)));
    for (const [x, w] of windows) {
      lattice(f, x, 67.119, w, 2.477, 3.066, x === 0 ? 2 : 1, 3, glass);
      box(f, x, 67.114, 3.193, w + .116, .079, .156, ogee);
      box(f, x, 69.61, 3.188, w + .104, .073, .127, ogee);
    }
    const bevel = corner(f, 3.196, .566);
    box(bevel, 0, 68.49, -.032, .799, 3.414, .062, ogee);
    for (const sign of [-1, 1]) {
      box(f, sign * 2.586, 68.49, 3.188, .077, 3.418, .074, ogee);
      box(f, sign * .899, 68.413, 3.213, .244, 2.712, .065, copper);
    }
    for (const y of [67.145, 67.767, 68.393, 69.012, 69.622]) {
      for (const sign of [-1, 1]) box(f, sign * 2.059, y, 3.199, 1.092, .024, .026, ogee);
    }
    box(f, 0, 66.849, 3.576, .48, .124, .265, sheet);
    box(f, 0, 66.981, 3.575, .632, .17, .349, iron);
    box(f, 0, 67.076, 3.573, .563, .025, .284, lens);
  }

  faces.forEach((f, side) => {
    lowerDrum(f, side);
    clockLights(f, side === 0);
    clockWall(f);
    belfry(f);
    lantern(f);
  });
  courses([5.391, 48.801], [5.906, 48.804, rebate], [5.929, 48.917, wash], [5.85, 48.942, buff],
    [5.852, 49.067, rebate], [6.011, 49.214, lintel], [6.011, 49.624, stone], [6.081, 49.664, trim],
    [6.082, 49.782, wash], [5.448, 49.801, buff], [5.354, 49.934, trim], [5.322, 50.056, buff],
    [4.904, 50.588, trim], [4.883, 50.642, rebate], [4.897, 50.741, trim], [4.771, 50.777, rebate],
    [4.766, 51.157, lintel], [4.853, 51.18, trim], [4.853, 51.292, wash], [4.535, 51.379, rebate, .127]);
  courses([4.437, 59.848], [4.678, 59.869, rebate], [4.686, 59.979, wash],
    [4.787, 60.002, trim], [4.792, 60.249, stone], [4.613, 60.256, rebate], [4.625, 61.133, lintel],
    [4.711, 61.178, rebate], [4.748, 61.301, buff], [4.971, 61.49, trim], [4.99, 62.124, stone],
    [5.041, 62.146, wash], [5.043, 62.244, wash], [4.828, 62.294, buff, .217],
    [4.176, 62.616, ogee, .518], [4.145, 62.7, sheet, .532], [3.929, 62.709, rebate, .366]);
  courses([3.966, 65.632, .437], [4.183, 65.679, trim, .52], [4.351, 65.841, trim, .23],
    [4.338, 66.129, stone, .223], [4.373, 66.216, buff, .22], [4.366, 66.41, wash, .232],
    [4.241, 66.44, sheet, .245], [3.868, 66.717, ogee, .458], [3.855, 66.788, wash, .446],
    [3.34, 66.794, buff, .571], [3.258, 66.982, ogee, .555], [3.129, 67.005, copper, .559]);
  courses([3.085, 70.082, .544], [3.274, 70.112, ogee, .561], [3.273, 70.249, wash, .494],
    [3.441, 70.34, sheet, .267], [3.438, 70.873, copper, .259], [3.36, 70.914, sash, .259],
    [2.624, 71.124, ogee, .323], [2.551, 71.256, sheet, .316], [2.29, 72.24, copper, .295],
    [2.342, 72.277, wash, .287], [2.345, 72.379, sheet, .292], [.076, 72.387, ogee, .019]);

  // Retain the two bronze guys on the north and south edges. The mast
  // sleeve follows the old axis and carries the exposed upper section.
  for (const s of [-1, 1]) {
    g.beam(faces[0](0, 72.438, s * 2), faces[0](0, 76.71, s * .135), .026, sheet, .026, true);
  }
  for (const f of faces) {
    box(f, 0, 72.422, 2.034, .234, .112, .26, sheet);
    box(f, 0, 76.678, .198, .069, .182, .083, sheet);
    box(f, .341, 72.45, 1.991, .188, .136, .231, iron);
    onFace(g, f, new THREE.BoxGeometry(.289, .178, .29).rotateX(-.391)
      .translate(.341, 72.593, 1.991), sheet);
    onFace(g, f, new THREE.BoxGeometry(.244, .023, .219).rotateX(-.391)
      .translate(.341, 72.682, 1.953), lens);
    for (let k = -3; k <= 3; k++) {
      g.beam(f(k * .573, 71.24, 2.56), f(k * .543, 72.237, 2.296), .022, ogee);
    }
  }
  for (const [y, r, h] of [[76.674, .179, .192], [76.586, .211, .041], [76.782, .211, .064],
    [76.899, .149, .095], [77.188, .154, .042]]) {
    g.add(new THREE.CylinderGeometry(r, r, h, 16), tin, [0, y, 0]);
  }
  box(faces[0], .257, 74.886, .064, .026, 3.49, .032, sheet);
  for (let j = 0; j < 11; j++) {
    box(faces[0], .166, 73.193 + j * .34, .064, .298, .025, .03, tin);
  }
  const litFlag: typeof finish = (name, color, metal, rough, light = 0) =>
    finish(name, color, metal, rough, light * 2.3 + .19);
  bundFlag(g, litFlag, [0, 72.3, 0], 10.6, 2.88, .103);
  // The centre of the portico and the OSM tower centre are offset. Tie
  // the gate hardware to the stone front, independently of the clock axis.
  const street = localFace(-1288.8 - g.group.position.x, 1643.9 - g.group.position.z, angle);
  customsPortico(g, finish, font, street, { buff, trim, lintel, stone, sash, iron, tin, sheet, lens, copper });
  return group();
}
