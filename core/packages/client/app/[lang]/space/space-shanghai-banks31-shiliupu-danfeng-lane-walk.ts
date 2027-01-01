import type { Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { Span } from './space-shanghai-banks31-shiliupu-lane-kit';
import type { Street } from './space-shanghai-banks31-shiliupu-street-kit';

// Surveyed centreline of road 40034444 in the local passage grid.
// The stone gutter follows the bend, not the straighter house fronts.
const centre: Point[] = [
  [-3.98, -2.23], [41.83, -2.88], [57.96, -3.08], [67.86, -3.51], [79.06, -3.4],
  [80.81, -3.37], [100.75, -3.56], [131.36, -2.33],
];
function margin(u: number, side: number) {
  const i = centre.findIndex(p => p[0] >= u);
  const [a, b] = centre[i - 1], [c, d] = centre[i];
  return b + (d - b) * (u - a) / (c - a) + 3.069 * side;
}

export function stoneVerge(k: Street, [n, s, e, w]: Span, west: boolean) {
  const side = west ? 1 : -1;
  const wall = west ? e : w;
  const lo = n + .047, hi = s - .064, count = Math.ceil((hi - lo) / 1.373);
  const step = (hi - lo) / count;
  const slab = (u: number, v: number, offset: number, depth: number) => {
    const start = margin(u, side), end = margin(v, side);
    const a = start + side * offset, b = end + side * offset;
    const far = wall + .051 * side;
    return [[u, a], [v, b], [v, depth ? b + side * depth : far], [u, depth ? a + side * depth : far]] as Point[];
  };
  for (let i = 0; i < count; i++) {
    const u = lo + i * step, v = u + step;
    k.island(slab(u, v, 0, 0), .026, k.roof);
    k.island(slab(u + .011, v - .014, .039, .129), .067, i % 6 ? k.paving : k.pier);
    k.island(slab(u + .006, v - .011, .191, 0), .055, i % 5 ? k.paving : k.roof);
    const x = (u + v) / 2, depth = (wall - margin(x, side)) * side;
    if (i % 7 !== 3 || depth < .789) continue;
    const f = shift(k.f, x, margin(x, side) + .387 * side);
    box(f, k.dark, 0, .054, 0, .727, .017, .324);
    for (let j = -4; j <= 4; j++) box(f, k.roof, .078 * j, .065, 0, .032, .023, .304);
  }
}
