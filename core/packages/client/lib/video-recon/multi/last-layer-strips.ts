import type { PuzzleGeometry, Turn, Vec3 } from './geometry';
import { reduced, type GridEvidence } from './grid-readout';
import type { LayerEvidence } from './last-layer-evidence';
import type { LayerAlignment } from './last-layer-refine';
import { cross, dot, facing, project, type CameraPose } from './projection';

/** Positive = old colours, negative = new. When a hand obscures the
 * silhouette the fitted grid can stop one row too soon. Scan inward from
 * outside the silhouette to the first opaque strip, even if its colour
 * agrees with neither hypothesis. Never extend through a visible face. */
function strip(puzzle: PuzzleGeometry, turn: Turn, start: Uint8Array, end: Uint8Array) {
  const n = Number(puzzle.id[0]), pitch = 3 / n;
  const axis = reduced.slots[9 * 'URFDLB'.indexOf(turn.token[0]) + 4].normal;
  const cell = (x: number) => x === 0 ? 0 : x === n - 1 ? 2 : 1;
  const points = puzzle.slots.flatMap(({ center, normal }, i) => {
    if (dot(center, axis) < 1.5 - .6 * pitch || dot(normal, axis) !== 0) return [];
    const k = Math.floor(i / (n * n)) * 9 + cell(Math.floor(i / n) % n) * 3 + cell(i % n);
    if (start[k] === end[k]) return [];
    const offset = (v: Vec3): Vec3 => [
      center[0] + pitch * v[0], center[1] + pitch * v[1], center[2] + pitch * v[2],
    ];
    return [{ center, normal, next: offset(axis), side: offset(cross(normal, axis)), a: start[k], b: end[k] }];
  });
  return ({ frame }: GridEvidence, pose: CameraPose) => {
    const { ink, width, height } = frame;
    const silhouette = dot(pose.toward, axis) - 1.5 * pose.perspective < -.1;
    let score = 0;
    for (const { center, normal, next, side, a, b } of points) {
      const face = facing(pose, center, normal);
      if (face < .09) continue;
      const [x, y] = project(pose, center), [u, v] = project(pose, next), [s, t] = project(pose, side);
      const d = Math.hypot(u - x, v - y);
      if (d < 1) continue;
      const first = Math.ceil(silhouette ? 2 * pitch * pose.scale : .24 * d);
      const last = -Math.ceil(silhouette ? .65 * pitch * pose.scale : .29 * d);
      const depth = Math.max(2, .34 * d);
      for (let j = -2; j <= 2; j++) {
        const x0 = x + .14 * j * (s - x), y0 = y + .14 * j * (t - y);
        let mass = 0, delta = 0;
        for (let r = first; r >= last && mass < depth; r--) {
          const i = Math.floor(x0 + (u - x) * r / d), k = Math.floor(y0 + (v - y) * r / d);
          if (i < 0 || k < 0 || i >= width || k >= height) continue;
          const code = ink[i + k * width], label = code & 15;
          if (label > 5 || code < 64) continue;
          const weight = .14 + .86 * (code >>> 4) / 15;
          mass += weight;
          if (label === a) delta += weight;
          if (label === b) delta -= weight;
        }
        score += Math.min(1, 1.8 * face) * delta / Math.max(depth, mass) / 5;
      }
    }
    return score * 5 / n;
  };
}

/** A commuting pair can only be ordered if both changes are independently
 * visible. Require the first layer to have changed while the second has
 * not, bracketed by images supporting the two joint endpoints. Use the
 * weaker of the original and refined views at each observation. */
export function stripEvidence(
  puzzle: PuzzleGeometry, rows: GridEvidence[], fit: LayerAlignment, evidence: LayerEvidence,
) {
  const { plan, intervals } = fit;
  const probes = plan.turns.map((turn, k) => {
    const probe = strip(puzzle, turn, plan.states[k], plan.states[k + 1]);
    return (i: number) => {
      const raw = probe(rows[i], rows[i].pose), local = probe(rows[i], evidence.poses[i]);
      return { before: Math.min(raw, local), after: -Math.max(raw, local) };
    };
  });
  return intervals.map(({ from, to }, k) => {
    const lo = Math.max(0, from - 2);
    const pair = evidence.challenges[k].swapped !== undefined;
    const hi = Math.min(rows.length - 1, (pair ? intervals[k + 1].to : to) + 2);
    let pre = 0, post = 0, before = 0, aligned = 0, reversed = 0, same = 0, other = 0;
    for (let i = lo; i <= hi; i++) {
      const a = probes[k](i);
      if (i <= from) pre = Math.max(pre, a.before);
      if (i >= to && i <= to + 2) post = Math.max(post, a.after);
      if (!pair) continue;
      const b = probes[k + 1](i);
      aligned = Math.max(aligned, Math.min(same, a.after, b.after));
      reversed = Math.max(reversed, Math.min(other, a.after, b.after));
      same = Math.max(same, Math.min(before, a.after, b.before));
      other = Math.max(other, Math.min(before, a.before, b.after));
      before = Math.max(before, Math.min(a.before, b.before));
    }
    return { local: Math.min(pre, post), order: aligned - reversed };
  });
}
