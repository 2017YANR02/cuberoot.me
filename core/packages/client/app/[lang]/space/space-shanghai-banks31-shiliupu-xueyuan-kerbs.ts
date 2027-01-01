import { length, type Face, type Plan } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Street } from './space-shanghai-banks31-shiliupu-street-kit';

export function pavement(k: Street, p: Plan, y: number, fronts: number[], skips: number[] = []) {
  k.island(p, y);
  for (let j = 0; j < p.length; j++) {
    if (skips.includes(j)) continue;
    const a = p[j], b = p[(j + 1) % p.length], w = length(a, b);
    const f = shift(k.f, a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
    const deep = fronts.includes(j);
    const n = Math.ceil(w / (deep ? 1.295 : 1.841));
    const span = w / n;
    box(f, k.roof, w / 2, y - .023, .083, w - .031, .092, .171);
    box(f, k.dark, w / 2, y - .031, -.01, w - .078, .063, .037);
    for (let i = 0; i < n; i++) {
      const x = i * span;
      if (i > 0) {
        box(f, k.dark, x, y + .021, .085, .018, .011, .169);
        box(f, k.roof, x, y + .003, deep ? 1.137 : .318, .021, .015, deep ? 2.148 : .404);
      }
      if (i % 8 !== 2 || i === n - 1) continue;
      const g = shift(f, x + span * .496, .286);
      box(g, k.dark, 0, y + .007, 0, .629, .02, .181);
      for (let i = -4; i <= 4; i++)
        box(g, k.frame, i * .067, y + .019, 0, .023, .016, .172);
    }
  }
}

export function serviceBox(k: Street, f: Face) {
  k.pavingBlock(f, k.roof, 0, .262, 0, 1.246, .637);
  box(f, k.dark, 0, .859, 0, 1.151, 1.214, .548);
  box(f, k.roof, 0, 1.484, 0, 1.257, .097, .657);
  for (const s of [-1, 1]) {
    box(f, k.roof, s * .279, .878, .283, .534, 1.039, .059);
    box(f, k.dark, s * .101, .944, .319, .036, .197, .053);
    for (let i = 0; i < 4; i++) {
      const y = .426 + i * .057;
      sheet(k.dark, f, y, y + .021, s * .277 - .162, s * .277 + .162, .318);
    }
  }
}

export function planter(k: Street, f: Face, w: number, d: number) {
  k.pavingBlock(f, k.roof, 0, .403, 0, w, d);
  box(f, k.hedge, 0, .514, 0, w - .179, .244, d - .176);
  for (const s of [-1, 1]) box(f, k.pier, 0, .391, s * (d - .098) / 2, w + .034, .073, .116);
}
