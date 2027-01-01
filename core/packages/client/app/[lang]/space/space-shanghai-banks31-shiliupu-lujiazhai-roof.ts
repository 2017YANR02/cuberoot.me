import { between, front, length, type Face, type Plan } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Lane } from './space-shanghai-banks31-shiliupu-lane-kit';
import { pitch } from './space-shanghai-banks31-shiliupu-lane-pitch';
import type { Home } from './space-shanghai-banks31-shiliupu-lujiazhai-plan';

function dormer(k: Lane, face: Face, w: number, eave: number, rise: number, run: number, i: number) {
  const f = shift(face, 0, -.237 * run), span = .627 * run;
  const sill = eave + .278 * rise, head = eave + .718 * rise, crown = eave + .976 * rise;
  const height = head - sill, r = w / 2;
  box(f, k.lime, 0, (head + eave) / 2, -span / 2, w, head - eave, span);
  k.lime.triangle(f(-r, head), f(r, head), f(0, crown));
  k.lime.triangle(f(r, head, -span), f(-r, head, -span), f(0, crown, -span));
  for (const s of [-1, 1]) {
    const u = s * (r + .055);
    const high = head + .062, ridge = crown + .046;
    const a = f(u, high, .114), b = f(u, high, -span);
    const c = f(0, ridge, -span), d = f(0, ridge, .114);
    if (s < 0) k.slate.quad(a, d, c, b);
    else k.slate.quad(d, a, b, c);
    k.shutter.strut(a, d, .094);
    k.stain.strut(a, b, .094);
  }
  k.stain.strut(f(0, crown + .068, .126), f(0, crown + .068, -span - .217), .113);
  sheet(k.iron, f, sill, head, -.74 * r, .74 * r, .023);
  sheet(i % 9 === 4 ? k.shutter : k.glass, f, sill + .043, head - .048, -.669 * r, .669 * r, .042);
  sheet(k.stain, f, sill + height * .627, sill + height * .732, -.71 * r, .71 * r, .064);
  sheet(k.stain, f, sill, head, -.046, .046, .068);
  cap(f, k.lime, 0, sill - .031, .058, .891 * w, .091, .124);
}

export function roofline(k: Lane, p: Plan, home: Home) {
  const [sw, nw, ne, se] = p, f = front(se, sw);
  const { rise, eave, bays } = home;
  const short = home.way === 858824310;
  const back: Plan = short
    ? [between(sw, nw, 1.218), between(se, ne, 1.174), between(ne, se, 1.159), between(nw, sw, 1.197)]
    : [nw, ne, se, sw];
  // Retain a projecting eave over the narrowest strip. Its masonry
  // stays clear of both lanes even with the four-metre game road widths.
  if (short) {
    k.slab(back, eave - .168, .178, k.brick);
    for (const s of [front(nw, ne), f]) {
      for (let i = 0; i < bays; i++) {
        const u = (i + .5 - bays / 2) * length(sw, se) / bays;
        k.stain.strut(s(u, eave - .656), s(u, eave - .171, .537), .109);
      }
    }
  }
  pitch(k, back, eave, rise, false, 0, k.brick);
  const w = length(sw, se);
  const d = (length(sw, nw) + length(se, ne)) / 2;
  for (let i = 0; i < bays; i++) {
    const t = (i + .5) / bays;
    const run = length(between(nw, ne, t), between(sw, se, t)) / 2;
    const g = shift(f, (t - .5) * w, short ? .175 * d : 0);
    dormer(k, g, 1.368 + .12 * Math.sin(i + bays), eave, rise, short ? run * 1.36 : run, i);
  }
}
