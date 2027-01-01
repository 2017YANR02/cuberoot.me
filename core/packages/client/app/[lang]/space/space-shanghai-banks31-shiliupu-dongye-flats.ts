import type { Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import type { Tower } from './space-shanghai-banks31-shiliupu-dongye-kit';

// Some households enclosed their bay, others kept the original deep
// balcony. The same rounded floor edge continues behind both types.
function curved(k: Tower, f: Face, w: number, depth: number, seed: number) {
  const { count, base, top, pitch, dark, pier, flat, glass, frame } = k;
  const edge = [-.5, -.452, -.288, 0, .288, .452, .5];
  const offset = [.016, .601, .889, 1, .889, .601, .016];
  const point = (i: number, y: number, d = 0) => f(edge[i] * w, y, depth * offset[i] + d);
  const strip = (m: Members, i: number, a: number, b: number, d: number) =>
    m.quad(point(i + 1, a, d), point(i + 1, b, d), point(i, b, d), point(i, a, d), 0, 0, i === 2 || i === 3 ? 3 : 1, 1);
  const band = (a: number, b: number) => {
    for (let i = 0; i < edge.length - 1; i++) {
      strip(pier, i, a, b, .058);
      const inner = (ix: number, y: number) => f(edge[ix] * w, y, .011);
      pier.quad(inner(i, a), inner(i + 1, a), point(i + 1, a, .058), point(i, a, .058));
      pier.quad(point(i, b, .058), point(i + 1, b, .058), inner(i + 1, b), inner(i, b));
    }
  };
  for (let n = 0; n < count; n++) {
    const y = base + n * pitch;
    const choice = Math.sin(n * 13.976 + seed);
    const closed = choice > (k.side === 'east' ? -.736 : .495);
    const lo = y + (closed ? .952 : .762), hi = y + pitch - .224;
    band(y - .237, lo);
    if (!closed) {
      sheet(flat, f, y + .206, hi, -.5 * w, .5 * w, .028, 0, 0, 5, 1);
      sheet(dark, f, hi - .452, hi, -.5 * w, .5 * w, .047);
    }
    for (let i = 0; i < edge.length - 1; i++) {
      if (closed) {
        strip(choice > .931 ? glass : flat, i, lo, hi, .023);
        strip(frame, i, hi - .68, hi - .623, .06);
      } else {
        strip(dark, i, lo + .301, lo + .357, .062);
        const x = edge[i + 1] * w;
        sheet(frame, f, lo, lo + .336, x - .031, x + .031, depth * offset[i + 1] + .059);
      }
      strip(frame, i, lo - .072, lo, .087);
    }
  }
  band(top - .232, top + .56);
}

// Owner-installed condensers sit on separate brackets. The smaller
// openings on the crosswalls remain clear for the kitchens.
function condenser(k: Tower, f: Face, u: number, y: number) {
  box(f, k.frame, u, y + .027, .236, 1.051, .072, .513);
  box(f, k.pier, u, y + .378, .219, .916, .647, .413);
  sheet(k.plant, f, y + .115, y + .621, u - .404, u + .167, .452);
  sheet(k.dark, f, y + .117, y + .139, u + .256, u + .367, .455);
}

function stack(k: Tower, f: Face, u: number, w: number, panes: number, mechanical = false) {
  for (let n = 0; n < k.count; n++) {
    const y = k.base + n * k.pitch, a = y + .786, b = y + 2.515;
    const l = u - w / 2, r = u + w / 2;
    sheet(k.dark, f, a - .073, b + .047, l - .047, r + .047, .041);
    sheet(Math.sin(u * .922 - n * 2.351) > .74 ? k.glass : k.flat, f, a, b, l, r, .073, 0, 0, panes, 1);
    sheet(k.frame, f, a + 1.188, a + 1.25, l, r, .105);
    if (mechanical && Math.cos(u * 3.446 + n * 1.654) < .448) condenser(k, f, u, y + .025);
  }
}

export function living(k: Tower, f: Face, w: number) {
  const triple = k.side === 'west', bays = triple ? 3 : 2;
  const span = (w - (triple ? 5.924 : 4.659)) / bays;
  for (let i = 0; i < bays; i++) {
    const u = (i + .5 - bays / 2) * span;
    const depth = triple ? 1.419 : 1.206;
    const axis = shift(f, u, 0);
    curved(k, axis, span - .317, depth, i + w);
    // The earliest balcony enclosures on the lower levels have fine
    // rectangular wire screens, most noticeable above the shops.
    const barrier = .273 * (span - .317);
    for (let j = 0; j < 3; j++) {
      const y = k.base + j * k.pitch;
      if (Math.sin(j * 13.976 + i + w) < -.31) continue;
      for (const v of [.915, 1.778, 2.661])
        box(axis, k.frame, 0, y + v, depth + .189, 2 * barrier, .041, .047);
      for (let m = 0; m <= 19; m++) {
        const x = barrier * (m / 9.5 - 1);
        sheet(k.dark, axis, y + .91, y + 2.665, x - .013, x + .013, depth + .198);
      }
      for (const s of [-1, 1]) {
        const x = s * barrier;
        for (const v of [.92, 2.641])
          box(axis, k.frame, x, y + v, depth - .056, .037, .036, .488);
      }
    }
    if (!i) continue;
    const x = u - span / 2;
    cap(f, k.pier, x, (k.top + k.base) / 2, .051, .257, k.top - k.base, .201);
    k.frame.strut(f(x, k.base, .213), f(x, k.top, .213), .124, 6);
    for (let j = 0; j < k.count; j++) {
      const y = k.base + j * k.pitch;
      if (Math.cos(j * 3.94 - x * .412 + w) > .163) {
        box(f, k.frame, x, y + .119, .572, 1.111, .094, 1.219);
        condenser(k, shift(f, x, .643), 0, y + .156);
      }
    }
  }
  for (const side of [-1, 1])
    stack(k, f, (w / 2 - (triple ? 1.62 : 1.226)) * side, triple ? 2.062 : 1.711, 2, true);
}

export function end(k: Tower, f: Face, w: number) {
  // The thin kitchen decks are staggered relative to the blank south wall.
  const x = .124 * w;
  stack(k, f, x + 3.711, .882, 1);
  stack(k, f, x - 3.221, 1.113, 2);
  for (let n = 0; n < k.count; n++) {
    const y = k.base + n * k.pitch;
    sheet(k.glass, f, y, y + k.pitch - .243, x - .947, x + .947, .038, 0, 0, 2, 1);
    box(f, k.pier, x, y, .351, 2.236, .198, .79);
    if (Math.sin(x + n * 1.731) < .291) {
      sheet(k.dark, f, y + 1.029, y + 1.104, x - 1.108, x + 1.108, .701);
      for (const s of [-1, 1]) box(f, k.dark, x + s * 1.05, y + 1.067, .355, .053, .068, .703);
      for (const s of [-1, 0, 1]) {
        const u = x + s * 1.05;
        sheet(k.frame, f, y + .071, y + 1.085, u - .033, u + .033, .707);
      }
    } else condenser(k, f, x, y + .095);
  }
}

export function stairs(k: Tower, f: Face, w: number) {
  const mid = (k.base + k.top) / 2, h = k.top - k.base;
  box(f, k.pier, 0, mid, .407, 4.539, h, .853);
  for (const s of [-1, 1]) {
    stack(k, f, .269 * s * w, 1.824, 3, true);
    stack(k, f, .433 * s * w, 1.368, 2);
    box(f, k.frame, s * 2.169, mid, .879, .111, h, .127);
  }
  for (let i = 0; i < k.count; i++) {
    const y = k.base + i * k.pitch;
    for (const s of [-1, 1])
      sheet(k.glass, f, y + .795, y + 2.297, s * .605 - .469, s * .605 + .469, .884);
  }
}
