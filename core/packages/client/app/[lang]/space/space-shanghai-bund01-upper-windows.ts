import { ribbon, type Face } from './space-shanghai-block';
import { axes, centre, rect, shadow } from './space-bund-asia-masonry';
import { mid } from './space-bund-asia-street';
import { bay, both, type Gallery } from './space-shanghai-bund01-studio';
import { plaster, steelLeaf } from './space-shanghai-bund01-windows';

export const thirdFloor = 8.771;
export const revealDepth = 3.974;
const doorWidth = 1.516;
const raisedSill = .058;
const doorHead = 2.32;
const centreLeaf = .968;

// The exterior sash bars have three exposed sides. Cap each towards the
// room behind the new glass, following the original subdivisions exactly.
function backBars(k: Gallery, f: Face, u: number, lo: number, hi: number, w: number,
  depth: number, cols: number, rows: number) {
  for (let j = 1; j < cols; j++) {
    const strip = j * 2 === cols ? .062 : .034;
    k.cut(k.m.iron, f, rect(u + w * (j / cols - .5), lo, hi, strip), [], depth - .005, true);
  }
  for (let j = 1; j < rows; j++) {
    const y = lo + (hi - lo) * j / rows, h = j === rows - 1 ? .052 : .031;
    k.cut(k.m.iron, f, rect(u, y - h / 2, y + h / 2, w), [], depth - .007, true);
  }
}

// Both side elevations retain their six openings and paired stone lintels.
// In each central bay a single pair of leaves swings clear of the threshold.
// Kept entirely inside the existing arches, balustrades and balcony slab.
function terrace(k: Gallery, f: Face) {
  const { box, m, height } = k;
  const wall = -revealDepth, glass = shadow - .19;
  const holes = axes.flatMap(axis => both.map(side => {
    const x = axis + side * centreLeaf;
    const opening = rect(x, raisedSill, doorHead, doorWidth);
    const border = [...opening, opening[0]];
    const line = (z: number) => border.map(([u, y]) => f(u,y,z));
    ribbon(k.g, line(wall), line(shadow - .209), m.white);
    const pivot = glass - .049, inset = doorWidth / 2 - .033;
    for (const sign of both) {
      box(m.iron, x + sign * inset, 1.181, pivot, .066, 2.276, .093, f);
      box(m.trim, x + sign * .805, 1.16, wall - .024, .096, 2.367, .059, f);
    }
    box(m.iron, x, doorHead - .028, pivot, doorWidth - .119, .061, .096, f);
    box(m.trim, x, doorHead + .056, wall - .026, doorWidth + .183, .119, .063, f);
    box(m.shadow, x, doorHead + .136, wall - .035, doorWidth + .242, .028, .082, f);
    if (x === centreLeaf) {
      for (const sign of both) {
        const leaf: Face = (u, y, d = 0) => f(x + sign * (.681 + d), y + .071, pivot - .338 - sign * u);
        steelLeaf(k, leaf, .68, 2.176, 0, sign);
        for (const y of [.259,1.083,2.052]) {
          box(m.brass, x + sign * .683, y, pivot, .043, .074, .043, f);
        }
      }
      // The actual slab ends at d=-3.552, 2 mm under the gallery floor.
      // A single raised saddle spans the reveal, with two inset wear strips.
      box(m.stone, x, .025, -3.752, 1.404, .077, .503, f);
      for (const z of [-3.624,-3.916]) box(m.nickel, x, .065, z, 1.381, .006, .025, f);
    } else {
      k.cut(m.clear, f, opening, [], glass);
      backBars(k, f, x, raisedSill, doorHead, doorWidth, glass, 3, 3);
      box(m.iron, x, .216, pivot, doorWidth - .121, .317, .081, f);
      box(m.iron, x, 1.312, pivot, .041, 1.903, .077, f);
      for (const sign of both) {
        box(m.nickel, x + sign * .039, 1.132, pivot - .054, .032, .189, .037, f);
        box(m.iron, x + sign * .088, 1.149, pivot - .087, .136, .031, .03, f);
      }
    }
    return opening;
  }));
  k.cut(m.white, f, rect(0,-.031,height + .043,2 * centre), holes, wall, true);
  box(m.trim, 0, .029, wall - .013, centre * 2, .057, .032, f);
  box(m.shadow, 0, height - .013, wall - .024, centre * 2, .033, .083, f);
  for (const side of both) {
    const end = side * (centre + .103), run = revealDepth - .56;
    box(m.white, end, height / 2, wall + run / 2, .156, height + .048, run, f);
    box(m.trim, end + side * .088, .027, wall + run / 2, .029, .063, run, f);
    box(m.shadow, end + side * .092, height - .027, wall + run / 2, .041, .056, run, f);
    box(m.white, side * centre, height / 2, wall + .031, .126, height + .027, .1, f);
  }
}

export function upperWindows(k: Gallery) {
  const { faces, floor, box, m } = k;
  const [base, head] = mid[0];
  const street = (f: Face, u: number, w: number) => {
    const lo = base - floor, top = head - floor, glass = -.27;
    backBars(k, f, u, lo, top, w, glass, 4, 4);
    for (const side of both) {
      const x = u + side * .061;
      box(m.iron, x, lo + .451, -.298, .047, .162, .055, f);
      box(m.brass, x + side * .033, lo + .49, -.34, .116, .021, .042, f);
    }
    return { u, w, lo, top, glass };
  };
  for (const { f, half } of [faces.east, faces.south]) {
    for (const side of both) {
      const x = side * centre, a = side * half;
      plaster(k, f, Math.min(a, x), Math.max(a, x), -.596,
        [11.523,15.163].map(t => street(f, t * side, 1.797)));
    }
    terrace(k, f);
  }
  const { corner, west, north } = faces;
  plaster(k, corner.f, -corner.half, corner.half, -.596, [street(corner.f, 0, 1.743)]);
  function service(side: Gallery['faces']['west'], i: number, stair: boolean) {
    const u = -side.half + 2.54 + i * (2 * side.half - 5.08) / 10;
    const lo = 9.642 + (stair ? .347 : 0) - floor, top = 11.838 - floor;
    const w = stair ? 1.038 : 1.659, glass = -.219;
    backBars(k, side.f, u, lo, top, w, glass, stair ? 2 : 3, 3);
    return { u, w, lo, top, glass };
  }
  plaster(k, west.f, -west.half + 6.472, west.half, -.552,
    bay(9).map(i => service(west, i + 2, i === 0)));
  plaster(k, north.f, -north.half, north.half - 28.965, -.548, [service(north, 0, true)]);
}
