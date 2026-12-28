import type { Vec3 } from './space-state';
import { localFace, type Face } from './space-shanghai-block';
import { mid, type SkyKit } from './space-shanghai-sh-tower-skybox-kit';

export const frameAt = (a: Vec3, b: Vec3) => {
  const [x, , z] = mid(a, b, .5);
  return localFace(x, z, Math.atan2(b[2] - a[2], b[0] - a[0]));
};

// The 2025 entrance uses coloured film on the lower glass, with a new
// colour sequence across each joint. Interleave adjacent dye colours in
// thin bands. These survive the normal material batching and GLB route.
export function spectrum(k: SkyKit, f: Face, width: number, left: number, right: number,
  height: number, phase: number, depth = 0, reverse = false) {
  const { m, pen } = k;
  const verts = (u: number, v: number) => f((u - .5) * width, left * (1 - u) + right * u + height * v, depth);
  const paint = (i: number, a: number, b: number) => {
    const p = pen(m.fascia[(i + phase + 16) % 8]);
    const u = reverse ? 1 : 0;
    p.quad(verts(u, a), verts(1 - u, a), verts(1 - u, b), verts(u, b));
  };
  // Each interleaved colour covers the complement of its neighbour.
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 5; j++) {
      const a = (i * 5 + j) / 25, b = a + .04, t = a + .04 * (.9 - j / 5);
      paint(i, a, t);
      paint(i + 1, t, b);
    }
  }
}

export function crest(k: SkyKit, f: Face, y: number, d: number, size: number) {
  const { pen, m } = k;
  const p = (x: number, h: number) => f(size * x, y + size * h, d);
  const A = p(-.48, .257), B = p(0, .543), C = p(.48, .257), D = p(0, -.026);
  const E = p(-.48, -.277), F = p(0, -.556), G = p(.48, -.277);
  for (let i = 0; i < 3; i++) {
    const u = i / 3, v = (i + 1) / 3;
    pen(m.fascia[(7 + i) % 8]).quad(mid(A, D, u), mid(A, D, v), mid(B, C, v), mid(B, C, u));
    pen(m.fascia[5 - i]).quad(mid(E, F, u), mid(E, F, v), mid(A, D, v), mid(A, D, u));
    pen(m.fascia[2 - i]).quad(mid(F, G, u), mid(F, G, v), mid(D, C, v), mid(D, C, u));
  }
  const ink = pen(m.iron);
  ink.chain([A, B, C, G, F, E], size * .031, 4, true);
  ink.chain([A, D, C], size * .027);
  ink.strut(D, F, size * .027);
  for (let i = 1; i <= 2; i++) {
    const a = mid(A, D, i / 3), b = mid(C, D, i / 3);
    ink.chain([mid(E, F, i / 3), a, mid(B, C, i / 3)], size * .021);
    ink.strut(b, mid(G, F, i / 3), size * .021);
  }
}
