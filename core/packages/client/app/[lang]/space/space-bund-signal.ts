import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { localFace, type Face, type Lot, type Plan } from './space-shanghai-block';
import { arcFace, arch, drum, drumR, drumZ, floor, move, neckX, neckZ, pair, porchR,
  porchZ, range, rearZ, roofY, side, signalKit, wallX, type Kit } from './space-bund-signal-kit';
import { archivolt, balcony, buttress, corner, cornices, mould, plinth, sash, sconce, stripedWall,
  windowBay } from './space-bund-signal-masonry';
import { signalEntrance } from './space-bund-signal-porch';
import { signalTerrace } from './space-bund-signal-terrace';
import { meteorologicalTower } from './space-bund-signal-tower';

const arcEnd = Math.PI - Math.asin(neckX / drumR);
const joint = drumZ - Math.cos(arcEnd) * drumR;
const bayAngle = 1.444;
const sill = 4.684, spring = 9.01;

function drumDoor(k: Kit, f: Face) {
  const { m, box, tube, cast, rod } = k;
  box(f, 0, 2.217, -.19, 1.455, 4.462, .083, m.dark);
  box(f, 0, .041, -.013, 1.555, .123, .622, m.base);
  for (const s of pair) {
    box(f, s * .347, 2.267, -.115, .681, 4.362, .087, m.walnut);
    box(f, s * .731, 2.231, -.076, .104, 4.44, .186, m.iron);
    box(f, s * .632, 2.253, -.071, .047, 4.321, .053, m.walnut);
    const light: Plan = [[.082, 4.322], [.253, 4.311], [.411, 4.21], [.486, 4.066],
      [.479, 3.859], [.347, 3.617], [.301, 3.685], [.239, 3.943], [.119, 4.041]];
    cast(f, light.map(([x, y]) => [s * x, y]), -.083, .018, m.amber);
    cast(f, [[s * .095, 3.908], [s * .205, 3.807], [s * .283, 3.485],
      [s * .131, 3.147], [s * .066, 3.527]], -.082, .019, m.amber);
    cast(f, [[s * .535, 3.877], [s * .594, 3.361], [s * .378, 3.066],
      [s * .211, 2.924], [s * .355, 3.32]], -.081, .019, m.amber);
    for (const y of [.408, 2.124]) {
      tube([[.472, .745], [.561, .62], [.437, .565], [.361, .763], [.49, 1.01], [.389, 1.17],
        [.195, .893], [.134, .482], [.33, .168], [.223, .023]].map(([x, h]) =>
        f(s * x, y + h * (y > 2 ? .557 : 1.15), -.023)), .017, m.walnut, 22);
    }
    box(f, s * .094, 1.385, -.047, .09, .327, .079, m.gold);
    rod(f, [s * .094, 1.269, .043], [s * .094, 1.511, .043], .037, m.gold, true);
  }
}

function lowerTower(k: Kit) {
  const { m, box, cast, rod } = k;
  const f = arcFace(0, drumR);
  const span = arcEnd * drumR, offset = bayAngle * drumR;
  const centres = [-offset, 0, offset];
  stripedWall(k, f, -span, span, -.06, 10.839,
    centres.map(x => [x - .765, x + .765, 0, spring + .674]), true);
  const rearSpan = (Math.PI - arcEnd) * drumR;
  stripedWall(k, arcFace(Math.PI, drumR), -rearSpan, rearSpan, 8.933, 10.839, [], true);
  for (const [l, r] of [[-span, -offset - .734], [-offset + .734, -.734],
    [.734, offset - .734], [offset + .734, span]]) {
    cornices(k, f, l, r, true);
    mould(k, f, l, r, [[0, 8.741], [.066, 8.757], [.089, 8.803], [.083, 8.914],
      [.121, 8.942], [.122, 9.001], [.166, 9.038], [.165, 9.103], [-.033, 9.122]], m.trim, true);
  }
  for (const a of [-bayAngle, 0, bayAngle]) {
    const front = drum(a);
    drumDoor(k, front);
    sash(k, front, .743, sill, 8.683, m.glass, -.253);
    for (let i = 0; i < 4; i++) {
      const u = -.588 + i * .392;
      for (const s of pair) rod(front, [u - s * .177, sill + .098, -.186],
        [u + s * .177, 8.551, -.186], .013, m.zinc);
    }
    box(front, 0, 8.857, -.056, 1.563, .327, .416, m.trim);
    cast(front, arch(.729, spring - .018, .66), -.245, .127, m.glass);
    for (let i = 1; i < 8; i++) {
      const q = i * Math.PI / 8;
      rod(front, [0, spring, -.081], [.717 * Math.cos(q), spring + .633 * Math.sin(q), -.081], .034, m.iron);
    }
    archivolt(k, front, .707, spring, .636, -.026);
    for (const s of pair) {
      const col = drum(a + s * .367, drumR - .097);
      buttress(k, col, 0, 1.068, 9.002);
      sconce(k, col, 0, 6.449, .231);
    }
    balcony(k, front, .748, sill);
  }
}

// A real perforated red screen rounds the recess on Zhongshan Road. The
// dark space behind the alternating open squares is set back from the mesh.
function screen(k: Kit) {
  const { g, m, box, cast } = k;
  const f = side(-1, (joint + neckZ) / 2, neckX);
  const h = (neckZ - joint) * .5, bottom = 4.519;
  stripedWall(k, f, -h, h, -.077, 8.742, [[-.774, .774, 0, 3.125], [-.793, .793, 4.611, 8.483]]);
  plinth(k, f, -h, -.782);
  plinth(k, f, .782, h);
  box(f, 0, 1.561, -.187, 1.621, 3.258, .136, m.dark);
  box(f, 0, 1.617, -.084, 1.505, 3.092, .092, m.walnut);
  sash(k, f, .776, 4.61, 8.474, m.glass);
  for (const s of pair) {
    box(f, s * .396, 1.799, -.021, .64, 2.366, .034, m.glass);
    sconce(k, f, s * 1.003, 2.59, .098);
  }
  cast(f, arch(.814, 8.444, .696), -.079, .13, m.glass);
  archivolt(k, f, .785, 8.448, .688, .003);
  const distance = (x: number) => .192 + .569 * (1 - (x / h) ** 2) + .383 * (x / h);
  const screenFace: Face = (u, y, d = 0) => f(u, y, d + distance(u));
  const ledge: Plan = range(19).map(i => {
    const v = screenFace(h * (i / 9 - 1), 0, .14);
    return [v[0], v[2]];
  });
  g.extrude({ points: [...ledge, [-1.961, neckZ], [-1.961, joint]] }, bottom - .276, .294, m.trim);
  const n = 16, width = 2 * h / n;
  for (let i = 0; i < 16; i++) {
    const l = -h + i * width, r = l + width;
    for (let j = 0; j < 8; j++) {
      const y = bottom + j * .42;
      box(screenFace, (l + r) / 2, y + .061, .002, width - .009, .125, .136, m.red);
      box(screenFace, (l + r) / 2 + (j % 2 ? -.058 : .058), y + .212, .003, width * .52, .168, .135, m.clay);
      box(screenFace, (l + r) / 2, y + .358, 0, width - .008, .133, .143, m.red);
    }
  }
  for (const y of [bottom, bottom + 1.284, bottom + 3.363]) {
    const pts = range(n + 1).map(i => screenFace(-h + i * width, y, .072));
    k.tube(pts, .059, m.walnut, 18, 6);
  }
}

function annex(k: Kit) {
  const { m, box, rod, g } = k;
  const gap = .305;
  for (const s of pair) {
    const f = side(s);
    const mid = (rearZ + neckZ - gap) * .5;
    const w = (rearZ - neckZ - gap) * .5;
    const wall = move(f, -s * mid);
    const bays = [-w * .499, w * .499];
    const windows: [number, number, number, number][] = [];
    for (const u of bays) windows.push([u - .924, u + .924, 1.41, 3.873], [u - .924, u + .924, 4.709, 7.589]);
    stripedWall(k, wall, -w, w, -.086, roofY, windows);
    cornices(k, wall, -w, w);
    buttress(k, wall, 0, 1.232, 8.704);
    const eaves = (l: number, r: number) =>
      mould(k, wall, l, r, [[-.014, 8.536], [.098, 8.551], [.097, 8.666],
        [.157, 8.731], [.155, 8.796], [.212, 8.824], [.212, 8.98], [-.14, 9.018]], m.trim);
    eaves(-w, bays[0] - 1.088);
    eaves(bays[0] + 1.088, bays[1] - 1.088);
    eaves(bays[1] + 1.088, w);
    for (const u of bays) {
      windowBay(k, move(wall, u), .923, s * u < 0);
      for (const sign of pair) sconce(k, wall, u + sign * 1.14, 7.112, .047);
    }
    buttress(k, f, -s * (neckZ + .13), 1.11, 8.888);
    buttress(k, corner(s, rearZ, wallX), 0, 1.104, 8.874);
    box(f, -s * neckZ, 4.406, -.276, .192, 9.093, .783, m.trim);
    // The projecting base continues under the south balcony.
    const j = (porchZ - porchR + rearZ - gap) * .5;
    const v = (porchZ - porchR - rearZ + gap) * .5;
    const extension = move(f, -s * j);
    stripedWall(k, extension, -v, v, -.074, 4.686, []);
    cornices(k, extension, -v, v);
    for (const z of [neckZ + .54, rearZ - .735]) {
      const u = -s * z;
      rod(f, [u, .097, .148], [u, 8.606, .148], .114, m.iron, true);
      const [x, , p] = f(u, 0, .148);
      k.pole(x, p, 8.377, 8.629, .095, m.iron, .169, 8);
      for (const y of [.33, 2.73, 5.268, 7.454]) box(f, u, y, .128, .194, .064, .201, m.zinc);
    }
  }
  const x = side(1, (joint + neckZ) * .5, neckX), h = (neckZ - joint) * .5;
  stripedWall(k, x, -h, h, -.09, roofY, [[-.477, .477, 3.349, 5.679]]);
  sash(k, x, .476, 3.349, 5.679, m.glass);
  for (const sign of pair) cornices(k, x, sign < 0 ? -h : .484, sign < 0 ? -.484 : h);
  plinth(k, x, -.484, .484);
  mould(k, x, -h, h, [[-.028, 8.494], [.054, 8.5], [.083, 8.54], [.085, 8.613],
    [.116, 8.635], [.126, 8.738], [.176, 8.765], [.171, 8.84], [.217, 8.873],
    [.217, 8.977], [.194, 9.011], [-.307, 9.015]], m.trim);
  screen(k);

  // Close the shadowed rooms behind the windows. The front vestibule and
  // the south-facing upper window have their own deeper, lit reveals.
  box(floor, 0, 4.418, 1.253, 4.649, 8.923, 11.054, m.dark);
  k.pole(0, drumZ, -.092, 10.974, 2.371, m.dark, 2.371, 36);
  const footprint: Plan = [[-neckX, joint], [neckX, joint], [neckX, neckZ], [wallX, neckZ],
    [wallX, rearZ - gap], [wallX - gap, rearZ], [gap - wallX, rearZ], [-wallX, rearZ - gap],
    [-wallX, neckZ], [-neckX, neckZ]];
  g.extrude({ points: footprint }, roofY - .262, .255, m.trim);
  const returnWall = localFace(0, neckZ, Math.PI);
  for (const s of pair) box(returnWall, s * 2.932, 4.33, -.006, .672, 8.873, .12, m.trim);
}

export function signalTower(lots: Lot, material: MaterialFactory, font: Font) {
  const k = signalKit(lots, material, font);
  lowerTower(k);
  annex(k);
  signalEntrance(k);
  signalTerrace(k);
  meteorologicalTower(k);
  return k.complete();
}
