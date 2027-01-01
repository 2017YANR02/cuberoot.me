import { ShapeUtils, Vector2 } from 'three';
import { between, length, type Plan, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Lane } from './space-shanghai-banks31-shiliupu-lane-kit';

// The north block has two stair courts. On the eastern pair the short
// return in the middle of each frontage is on a different grid. A single
// pair of pitched planes is clipped to every external corner and return.
export function redRoof(k: Lane, plan: Plan, top: number, eave: number) {
  const last = plan.length === 12 ? 10 : plan.length / 2;
  const west = between(plan[0], plan[plan.length === 12 ? 1 : plan.length - 1], .5);
  const east = between(plan[last], plan[plan.length === 12 ? 11 : last - 1], .5);
  const north = plan.length === 12 ? plan.slice(1, 11) : plan.slice(last).reverse();
  const south = plan.length === 12 ? [plan[11], plan[0]] : plan.slice(0, last).reverse();
  const span = length(west, east);
  const depth = ([x, z]: Point) =>
    ((east[0] - west[0]) * (z - west[1]) - (east[1] - west[1]) * (x - west[0])) / span;
  const slope = (top - eave - .134) / Math.max(...plan.map(p => Math.abs(depth(p))));
  const at = ([x, z]: Point, y: number): Vec3 => [x, y, z];
  const high = (p: Point, raise = 0) => at(p, top - slope * Math.abs(depth(p)) + raise);

  function plane(a: Point, chain: Plan, b: Point) {
    const path = [a, ...chain, b];
    const mesh = ShapeUtils.triangulateShape(path.map(([x, z]) => new Vector2(x, z)), []);
    for (const [i, j, n] of mesh) k.terra.triangle(high(path[n]), high(path[j]), high(path[i]));
    for (let i = 1; i < path.length; i++) {
      const p = path[i - 1], q = path[i];
      k.lime.quad(at(p, eave - .002), high(p), high(q), at(q, eave - .002), 0, 0, 1, length(p, q));
      k.red.strut(high(p), high(q), .164, 4, .118);
      if (i === 1 || i === path.length - 1) continue;
      k.roof.strut(high(p, -.121), high(q, -.121), .156, 6);
    }
    const along = path.map(([x, z]) => ((b[0] - a[0]) * (x - a[0]) + (b[1] - a[1]) * (z - a[1])) / span);
    function edge(u: number) {
      const i = along.findIndex(v => v > u);
      return between(path[i - 1], path[i], (u - along[i - 1]) / (along[i] - along[i - 1]));
    }
    // Stop both sides of a seam at the first edge, even at stair courts.
    const steps = Math.ceil(span / .396);
    for (let i = 1; i < steps; i++) {
      const u = i * span / steps;
      if (along.some(v => Math.abs(v - u) < .055)) continue;
      k.red.quad(high(edge(u + .034), .018), high(edge(u - .034), .018),
        high(between(a, b, (u - .034) / span), .018), high(between(a, b, (u + .034) / span), .018));
    }
  }
  plane(west, north, east);
  plane(east, south, west);
  k.red.strut(high(west, .024), high(east, .024), .263, 6);
}
