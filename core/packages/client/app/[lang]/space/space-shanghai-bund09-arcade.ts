import { both, pi, samples } from './space-bund-regent-interiors-kit';
import type { Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Exhibition } from './space-shanghai-bund09-kit';
import { inlays } from './space-shanghai-bund09-tiles';

type Opening = { x: number; radius: number; spring: number };
const passages: Opening[] = [-9.207, -7.464, -3.92, 0, 3.92, 7.464, 9.207].map(x =>
  Math.abs(x) > 6 ? { x, radius: .581, spring: 3.012 }
    : { x, radius: x ? 1.054 : .976, spring: x ? 2.574 : 2.387 });

// Face of the restored inner arcade. Row ends are clipped just under the
// header ring. Metal reveals wrap all the way through the openings.
export function entranceArcade(k: Exhibition) {
  const { m, place, panel, trim, arch, relief } = k;
  place(0, 0, -2.532, pi, () => {
    const span = 10.246, height = 4.166, depth = .389;
    const facing = inlays(k);
    let start = -span;
    const pier = (end: number) => {
      const middle = (end + start) / 2;
      panel(m.granite, middle, height / 2, -depth / 2, end - start, height, depth);
      trim(m.wenge, middle, .105, .013, end - start, .21, .046);
      trim(m.bronze, middle, .214, .024, end - start, .01, .031);
    };
    for (const { x, radius: r, spring } of passages) {
      pier(x - r);
      start = x + r;
      const profile = samples<Point>(28, t => [x - r * Math.cos(t * pi), spring + r * Math.sin(t * pi)]);
      relief(m.granite, [...profile, [x + r, height], [x - r, height]], depth, -depth);
      const backing = (angle: number, radius: number, z: number): Vec3 =>
        [x + radius * Math.cos(angle), spring + radius * Math.sin(angle), z];
      k.strip(m.granite, 42, (t, high) => backing(t * pi, r + (high ? .007 : .239), .009));
      for (let i = 0; i < 41; i++) {
        const a = pi * (i + .053) / 41, b = pi * (i + .947) / 41;
        const colour = i % 7 === 1 ? m.clinker : i % 5 === 3 ? m.terracotta : m.brick;
        facing.quad(colour, backing(a, r + .014, .013), backing(a, r + .233, .013),
          backing(b, r + .233, .013), backing(b, r + .014, .013));
      }
      arch(m.wenge, x, spring, -depth - .026, r - .037, .055, depth + .058);
      for (const side of both) {
        trim(m.wenge, x + side * (r - .009), spring / 2, -depth / 2 + .003, .056, spring, depth + .058);
      }
      if (Math.abs(x) > 6) {
        // In the end bays the brick niches carry exhibition panels. The
        // adjoining display windows are visible over the stone sills.
        panel(x > 0 ? m.salmon : m.plaster, x, 1.822, -.303, r * 2 + .011, 3.659, .091);
      }
    }
    pier(span);
    const course = .092, pitch = .291;
    for (let row = 0; row < 43; row++) {
      const y = .218 + row * course, top = Math.min(height - .002, y + course - .0065);
      if (top - y < .01) break;
      const band = (from: number, to: number) => {
        for (let i = Math.floor(from / pitch - .5); i <= Math.ceil(to / pitch); i++) {
          const u = (i + (row % 2) * .5) * pitch;
          const left = Math.max(from, u + .0034), right = Math.min(to, u + pitch - .0034);
          if (right - left < .008) continue;
          const mix = Math.abs((row * 37 + i * 79 + i * row * 5) % 29);
          const mat = mix < 4 ? m.terracotta : mix < 10 ? m.clinker : m.brick;
          facing.face(mat, left, right, y, top, .004);
        }
      };
      let left = -span;
      for (const { x, radius, spring } of passages) {
        const h = Math.max(0, y - spring);
        const r = radius + (h ? .029 : .009);
        if (h >= r) continue;
        const width = Math.sqrt(r * r - h * h);
        band(left, x - width);
        left = x + width;
      }
      band(left, span);
    }
    facing.flush();
  });

  // The central passage is deeper than the two open arches serving the
  // display windows. The clear semicircle on the outside is left visible.
  arch(m.shale, 0, 2.415, -2.177, .97, .119, 1.037);
  for (const s of both) {
    panel(m.shale, s * 1.408, 1.993, -1.676, .871, 4.012, 1.027);
    trim(m.granite, s * 1.853, .282, -1.655, .091, .566, 1.064);
    trim(m.bronze, s * 1.864, .582, -1.655, .103, .038, 1.065);
    // The gallery returns have a stone sill. Each window showcase is
    // reached separately through its own full-height brick portal.
    place(s * 5.829, 0, -1.262, pi / 2, () => {
      const r = .704, h = 2.546;
      panel(m.granite, 0, .356, 0, 1.889, .722, .481);
      trim(m.granite, 0, .735, 0, 1.893, .049, .527);
      trim(m.shale, 0, .766, 0, 1.897, .019, .493);
      trim(m.granite, 0, .809, 0, 1.905, .078, .558);
      for (const t of both) panel(m.granite, t * .832, 1.697, 0, .256, 1.712, .487);
      const profile = samples<Point>(24, t => [-r * Math.cos(pi * t), h + r * Math.sin(pi * t)]);
      relief(m.granite, [...profile, [.96, h], [.96, 4.345], [-.96, 4.345], [-.96, h]], .487, -.2435);
      arch(m.granite, 0, h, -.264, r - .039, .123, .528);
      for (const t of both) trim(m.granite, t * (r + .022), (h + .848) / 2, 0, .123, h - .848, .528);
    });
  }
}

// An independent south gallery can subsequently replace just these doors.
// Keep the arch surrounds and the jambs as part of the main exhibition.
function southDoors(k: Exhibition, r: number, spring: number) {
  const { m, trim } = k;
  const arc = samples<Point>(24, t => [-r * Math.cos(pi * t), spring + r * Math.sin(pi * t)]);
  k.relief(m.wenge, arc, .052, -.16);
  for (const s of both) {
    trim(m.walnut, s * r / 2, spring / 2, -.124, r - .003, spring, .068);
    for (const [y, h] of [[.402, .557], [1.478, 1.319]]) {
      trim(m.wenge, s * r / 2, y, -.085, r - .136, h, .031);
      trim(m.walnut, s * r / 2, y, -.069, r - .181, h - .047, .019);
    }
    trim(m.bronze, s * .049, 1.137, -.072, .061, .422, .056);
    trim(m.gold, s * .048, 1.169, -.031, .017, .254, .026);
  }
}

export function southDivider(k: Exhibition, doorsClosed = true) {
  const { m, panel, place, trim, arch } = k;
  place(-10.186, 0, 0, -pi / 2, () => {
    let start = .318;
    const section = (end: number) => {
      const mid = (start + end) / 2;
      panel(m.salmon, mid, 2.09, -.117, end - start, 4.197, .234);
      trim(m.wenge, mid, .071, .006, end - start, .148, .033);
    };
    for (const [u, r] of [[5.863, .747], [10.522, .624]]) {
      const spring = 2.341;
      section(u - r);
      start = u + r;
      place(u, 0, 0, 0, () => {
        const arc = samples<Point>(28, t => [-r * Math.cos(t * pi), spring + r * Math.sin(t * pi)]);
        k.relief(m.salmon, [...arc, [r, 4.188], [-r, 4.188]], .234, -.234);
        arch(m.wenge, 0, spring, -.252, r - .036, .067, .283);
        for (const side of both)
          trim(m.wenge, side * (r - .003), spring / 2, -.11, .067, spring, .283);
        if (doorsClosed) southDoors(k, r, spring);
      });
    }
    section(12.292);
  });
}
