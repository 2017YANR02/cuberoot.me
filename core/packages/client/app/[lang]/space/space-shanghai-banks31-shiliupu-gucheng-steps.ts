import { between, length, type Face, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { Members } from './space-shanghai-tower-members';
import type { Pavilion } from './space-shanghai-banks31-shiliupu-gucheng-kit';
import {
  arrival, eastFlats, eastLip, eastSteps, entryWalk, forecourt, galleryLevel,
  westStep, type Flight,
} from './space-shanghai-banks31-shiliupu-gucheng-levels';
import { foundationBottom } from './space-shanghai-banks31-shiliupu-kit';

function axis(f: Face, a: Point, b: Point) {
  return shift(f, ...between(a, b, .5), Math.atan2(b[1] - a[1], b[0] - a[0]));
}

// Vertical edges, even at a landing. A rotated box would leave either
// a triangular hole in the soffit or a proud lip at the top step.
function ramp(f: Face, m: Members, w: number, d: number, from: number, to: number,
  bottom: number, end = bottom) {
  const a = f(-w / 2, bottom, d / 2), b = f(w / 2, end, d / 2);
  const c = f(w / 2, end, -d / 2), e = f(-w / 2, bottom, -d / 2);
  const p = f(-w / 2, from, d / 2), q = f(w / 2, to, d / 2);
  const r = f(w / 2, to, -d / 2), s = f(-w / 2, from, -d / 2);
  m.quad(p, q, r, s, 0, 0, d, w);
  m.quad(a, e, c, b);
  m.quad(b, q, p, a, 0, bottom, w, from);
  m.quad(e, s, r, c, 0, end, w, to);
  m.quad(a, p, s, e);
  m.quad(c, r, q, b);
}

function flight(k: Pavilion, { a, b, width, from, to, count }: Flight, west: boolean) {
  const g = axis(k.f, a, b), w = length(a, b), rise = (to - from) / count, step = w / count;
  const top = west ? k.limestone : k.timber;
  ramp(g, west ? k.brick : k.iron, w, width - .016, from - .046, to - .046,
    from - (west ? .131 : .438), west ? from - .131 : to - .438);
  for (let i = 0; i < count; i++) {
    const u = step * (i + .5) - w / 2, h = from + rise * (i + .98);
    const depth = rise + .11;
    box(g, top, u, h - depth / 2, 0, step, depth, width);
    box(g, west ? k.roof : k.red, u - step / 2, h - .022, 0, .046, .042, width - .018);
    if (i === 0 || i === count - 1) {
      for (const side of [-1, 1]) box(g, k.pier, u - step * .178, h, side * (width / 2 - .274), .056, .009, .244);
    }
  }
}

export function stoneFlight(k: Pavilion) {
  flight(k, westStep, true);
  const { a, b, width, from, to } = westStep;
  for (const s of [-1, 1]) {
    const d = a[1] + s * (width / 2 - .112);
    k.rail([a[0], d], [b[0], d], from, to);
  }
}

export function pondFlight(k: Pavilion) {
  const { f, rail, red } = k;
  for (const q of eastSteps) flight(k, q, false);
  for (const q of eastFlats) k.platform(q, .31);
  // Alternate the open side of the return flights. Leave the turning
  // rectangles completely free, including under the fourth short flight.
  for (let i = 0; i < eastSteps.length; i++) {
    const { a, b, from, to, width } = eastSteps[i];
    for (const side of [-1, 1]) {
      const u = a[0] + side * (width / 2 - .094);
      if ((i === 0 && side === -1) || (i === 1 && side === 1)) {
        red.strut(f(u, from + .93, a[1]), f(u, to + .93, b[1]), .07, 6);
        for (const t of [.064, .51, .941]) {
          const y = from + .93 + t * (to - from), d = a[1] + t * (b[1] - a[1]);
          k.iron.strut(f(u, y, d), f(u + side * .237, y, d), .044);
        }
      } else rail([u, a[1]], [u, b[1]], from, to, .981);
    }
  }
  const first = eastFlats[0][4], second = eastFlats[1][4];
  rail([20.242, 7.696], [20.242, 5.724], first);
  rail([24.353, 5.724], [24.353, 7.697], first);
  rail([18.338, 11.828], [18.338, 13.591], second);
  rail([18.338, 13.591], [21.951, 13.591], second);
  rail([18.338, 5.631], [18.338, 7.735], galleryLevel);
  rail([18.338, 5.631], [19.622, 5.631], galleryLevel);
  rail([19.621, 7.612], [21.996, 7.612], galleryLevel);
  k.platform(arrival, .304);
  const { a, b, from, to, width } = entryWalk;
  for (const walk of [eastLip, entryWalk]) {
    const g = axis(f, walk.a, walk.b);
    ramp(g, walk === eastLip ? k.limestone : k.timber, length(walk.a, walk.b), width, walk.from, walk.to,
      walk === eastLip ? foundationBottom : walk.from - .304, walk === eastLip ? foundationBottom : walk.to - .304);
  }
  const w = length(a, b);
  for (const s of [-1, 1]) {
    const dx = (b[1] - a[1]) / w * s * (width / 2 - .11), dz = (a[0] - b[0]) / w * s * (width / 2 - .11);
    const end = between(a, b, s === 1 ? .801 : .912);
    rail([a[0] + dx, a[1] + dz], [end[0] + dx, end[1] + dz], from, to, .973);
  }
  rail([24.581, 14.462], [28.257, 14.462], forecourt);
}
