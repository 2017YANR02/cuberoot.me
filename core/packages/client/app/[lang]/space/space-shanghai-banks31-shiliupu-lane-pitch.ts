import { between, length, type Point } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Lane } from './space-shanghai-banks31-shiliupu-lane-kit';

// Lay a roof on a surveyed quadrilateral. Opposite eaves may have
// different lengths. The centre ridge follows the two gable midpoints.
export function pitch(k: Lane, [a, b, c, d]: Point[], eave: number, rise: number, red: boolean,
  party = 0, cap: Members = k.brick) {
  const tile = red ? k.terra : k.slate, ridge = red ? k.red : k.stain;
  const peak = eave + rise;
  const at = ([x, z]: Point, y: number): [number, number, number] => [x, y, z];
  const first = between(a, d, .5), last = between(b, c, .5);
  cap.triangle(at(d, eave), at(first, peak), at(a, eave));
  cap.triangle(at(b, eave), at(last, peak), at(c, eave));
  for (const [p, q, u, v] of [[a, b, first, last], [c, d, last, first]]) {
    tile.quad(at(q, eave), at(p, eave), at(u, peak), at(v, peak), 0, 0, length(p, u), length(p, q));
    tile.strut(at(p, eave + .019), at(q, eave + .019), .181);
    k.stain.strut(at(p, eave - .117), at(q, eave - .117), .136, 4, .099);
    const n = Math.ceil(length(p, q) / .319);
    // These skewed roofs are two triangles. A straight stripe across
    // the bilinear surface disappears beneath one face. Break the ridge
    // lines at the very same diagonal as the roof itself.
    const cross = (t: number, h: number) => at(between(u, q, t), peak - rise * t + h);
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const t0 = t - .112 / n, t1 = t + .112 / n;
      ridge.quad(at(between(p, q, t1), eave + .017), at(between(p, q, t0), eave + .017),
        cross(t0, .017), cross(t1, .017));
      ridge.quad(cross(t1, .017), cross(t0, .017),
        at(between(u, v, t0), peak + .017), at(between(u, v, t1), peak + .017));
    }
    for (let j = 0; j <= party + 1; j++) {
      const t = j / (party + 1), low = between(p, q, t), high = between(u, v, t);
      if (j > 0 && j <= party) {
        k.brick.chain([at(low, eave + .031), cross(t, .031), at(high, peak + .031)], .199, 4, false, .333);
        ridge.chain([at(low, eave + .193), cross(t, .193), at(high, peak + .193)], .27, 4, false, .094);
      } else {
        ridge.strut(at(low, eave + .027), at(high, peak + .027), .162, 5);
      }
    }
  }
  tile.strut(at(first, peak + .051), at(last, peak + .051), .234, 6);
}
