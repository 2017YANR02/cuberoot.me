import type { Mesh, BufferGeometry, Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { both, each, east, eastBay, eastFace, loggia, north, relocate, river, south, street,
  west, westBay, westFace, workshop } from './space-bund-consulate-craft';
import { localFace, type Face, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { carving, type Carving } from './space-shanghai-consulate-stone-carving';
import { roofCarving } from './space-shanghai-consulate-stone-roof';
import { glazing, riverCarving } from './space-shanghai-consulate-stone-south';

// Stone and timber additions to the historic elevations at 20 Huangpu Road.
// The existing consulate supplies the only walls, sashes, roof and grounds.
// Work in its own metre frame so the carving shader lines up across groups.
export function consulateStone(lots: Lot, material: MaterialFactory, _font: Font) {
  const c = carving(workshop(lots, material));
  windowDressings(c);
  streetCarving(c);
  riverCarving(c);
  roofCarving(c);
  const group = c.finishSite();
  const original = group.name;
  group.name += ' stonework';
  for (const mesh of group.children as Mesh<BufferGeometry, Material>[]) {
    mesh.material.name = group.name + mesh.material.name.slice(original.length);
    mesh.name = mesh.material.name;
  }
  return group;
}

// Each ordinary bay has a recessed panel below its arched opening. Centre
// the returns on the original openings, including the single short return
// at the west end of the glazed east gallery.
function windowDressings(c: Carving) {
  const { m, box, leaf, arch } = c;
  function rank(f: Face, start: number, end: number, count: number) {
    const pitch = (end - start) / count;
    const width = Math.min(1.441, .544 * pitch);
    for (const k of each(count)) {
      const x = start + pitch * (k + .5), bay = relocate(f, x);
      arch(bay, 0, width * .5, 7.678, .458 * width, 8.118);
      const half = (width - .213) / 2;
      for (const s of both) {
        box(bay, half * s, 4.433, .036, .036, .447, .032, m.light);
        box(bay, 0, 4.433 + s * .21, .04, 2 * half - .021, .03, .036, m.light);
      }
      leaf(bay, 0, 4.377, .036, 0, .038, .116, .024, m.stone);
      if (f === street || f === eastFace) glazing(c, bay, width, 4.954, 7.678, .458 * width, 2);
    }
  }
  rank(street, -east, -12.225, 3);
  rank(street, 12.225, -west, 3);
  rank(street, -4.155, -1.734, 1);
  rank(street, 1.734, 4.155, 1);
  rank(river, west, -18.26, 1);
  rank(river, -8.2, eastBay, 6);
  rank(localFace(eastBay, 0, Math.PI / 2), south, loggia, 1);
  rank(westFace, north, westBay - 1.989, 3);
  rank(westFace, westBay + 1.989, south, 3);
  rank(eastFace, -1.984, -north, 5);
}

// Swags hang between the existing rosettes and the small corner bosses,
// only in the two projecting three-bay pediments on the street elevation.
function festoon(c: Carving, f: Face) {
  const { m, roll, oval, leaf } = c;
  for (const s of both) {
    const branch: Vec3[] = [[.107, 4.406, .213], [.136, 4.329, .243], [.203, 4.263, .25],
      [.336, 4.237, .251], [.468, 4.263, .246], [.536, 4.329, .244], [.571, 4.443, .237],
      [.57, 4.542, .229], [.609, 4.578, .221], [.631, 4.534, .198]];
    roll(f, branch.map(([x, h, d]) => [s * x, h, d]), .019, m.light, 18);
    const cord: Vec3[] = [[.502, 4.431, .221], [.533, 4.51, .232], [.595, 4.496, .243],
      [.619, 4.423, .241], [.637, 4.351, .202]];
    roll(f, cord.map(([x, h, d]) => [s * x, h, d]), .018, m.stone, 8);
    for (const k of each(5)) {
      const a = (k + .5) * Math.PI / 5;
      leaf(f, s * (.327 + .225 * Math.cos(a)), 4.43 - .178 * Math.sin(a), .248,
        s * (.699 - .593 * a), .032, .113, .028, m.stone);
    }
    leaf(f, s * .624, 4.402, .214, -s * 2.865, .035, .132, .039, m.light);
  }
  oval(f, 0, 4.437, .254, .17, .17, .017, m.stone);
  for (const k of each(8)) {
    const a = k * Math.PI / 4;
    leaf(f, -.045 * Math.sin(a), 4.437 + .045 * Math.cos(a), .282, a, .032, .08, .039, m.light);
  }
}

function cornerCrown(c: Carving, f: Face, u: number, width: number, projection: number) {
  const { m, box, slab, leaf, roll } = c;
  const a = relocate(f, u, projection);
  const cap: Point[] = [[-.53, 8.054], [.53, 8.054], [.53, 7.924], [.427, 7.905],
    [.352, 7.814], [.288, 7.817], [.16, 7.902], [0, 7.827], [-.16, 7.902],
    [-.288, 7.817], [-.352, 7.814], [-.427, 7.905], [-.53, 7.924]];
  slab(a, cap.map(([x, y]) => [width * x, y]), -.087, .161, m.stone);
  box(a, 0, 8.072, .052, width + .072, .067, .156, m.light);
  for (const s of both) {
    const line: Vec3[] = [[.486, 7.993, .056], [.411, 7.937, .079], [.328, 7.893, .087],
      [.21, 7.971, .075], [.133, 7.994, .069], [.052, 7.962, .061]];
    roll(a, line.map(([x, y, d]) => [s * x * width, y, d]), .02, m.light, 9);
    leaf(a, s * .243 * width, 7.942, .083, s * 2.762, .039, .14, .037, m.light);
  }
  leaf(a, 0, 8.006, .091, Math.PI, .047, .16, .034, m.light);
}

function streetCarving(c: Carving) {
  const { m, rod, oval } = c;
  for (const s of both) {
    const face = relocate(street, 8.19 * s, .43);
    for (const k of [-1, 0, 1]) {
      const field = relocate(face, 2.69 * k);
      festoon(c, field);
      glazing(c, field, 1.441, 4.954, 7.678, 0, 2);
    }
    for (const side of both) {
      cornerCrown(c, face, side * 3.751, .551, .279);
      for (const dir of both) {
        const x = side * 1.345 + dir * .074;
        rod(face, [x, 4.367, .149], [x, 7.691, .149], .029, m.gray, .029, true);
        rod(face, [x, 8.868, .148], [x, 12.221, .148], .028, m.gray, .028, true);
      }
    }
    oval(face, 0, 14.067, .3, .504, .647, .029, m.stone);
    cornerCrown(c, street, 20.483 * s, .649, .173);
  }
  cornerCrown(c, eastFace, -north - .292, .535, .174);
  cornerCrown(c, westFace, north + .292, .535, .174);
}
