import { edge, frame, type ShedKit } from './space-shanghai-banks31-laobaidu-zhang-sheds-kit';
import { between, length, type Plan, type Point } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';

export function pitch(k: ShedKit, [a, b, c, d]: Plan, low: number, top: number,
  first: Members, second = first, ribs = true) {
  const p = between(b, c, .5), q = between(d, a, .5);
  const v = ([x, z]: Point, y: number) => frame(x, y, z);
  function slope(m: Members, start: Point, end: Point, u: Point, w: Point) {
    const width = length(start, end), n = Math.ceil(width / .596);
    const depth = length(between(start, end, .5), between(u, w, .5));
    m.quad(v(start, low), v(end, low), v(u, top), v(w, top), 0, 0, depth, width);
    if (ribs) for (let i = 1; i < n; i++) {
      m.strut(v(between(start, end, i / n), low), v(between(w, u, i / n), top), .041);
    }
  }
  slope(first, a, b, p, q);
  slope(second, c, d, q, p);
  k.paint.triangle(v(b, low), v(c, low), v(p, top), 0, 0, length(b, c), 0, length(b, c) / 2, top - low);
  k.paint.triangle(v(d, low), v(a, low), v(q, top), 0, 0, length(d, a), 0, length(d, a) / 2, top - low);
  k.aluminium.strut(v(p, top), v(q, top), .189, 6);
  for (const [l, r, high] of [[b, c, p], [d, a, q]]) {
    k.ivory.strut(v(l, low), v(high, top), .176);
    k.ivory.strut(v(r, low), v(high, top), .176);
  }
}

export function walls(k: ShedKit, plan: Plan, h: number, base = k.aluminium) {
  k.slab(base, plan, -.373, .463);
  k.slab(k.paint, plan, .463, h);
  for (const [j, a] of plan.entries()) {
    const b = plan[(j + 1) % plan.length], f = edge(a, b), w = length(a, b);
    k.box(base, f, 0, .413, .024, w, .157, .091);
    k.box(k.aluminium, f, 0, h - .217, .058, w + .143, .264, .183);
    k.box(k.ivory, f, 0, h + .029, .103, w + .261, .1, .241);
  }
}
