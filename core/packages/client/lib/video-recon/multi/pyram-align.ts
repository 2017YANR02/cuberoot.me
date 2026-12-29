import { alignTips } from './pyram-tips';
import { type Context, type Choice, matched, poseCost } from './pyram-search';
import type { Pose } from './pyram-pose';
import { applyTurn, type Turn } from './geometry';

export interface Change {
  turn: Turn;
  index: number;
  gain: number;
  visibleBefore?: number;
  visibleAfter?: number;
  ambiguous?: boolean;
}
export interface Sequence {
  rows: Choice[];
  start: Uint8Array;
  changes: Change[];
}

// A jump of the entire object with solved-looking faces often means it
// has been released. A toss can mimic turns without changing a single cap.
function flight(ctx: Context, start: number, end: number, finish: number[]) {
  const { rois, frames, width } = ctx;
  let bound = end;
  for (let i = end; i > start + 1; i--) {
    if (frames[end].time - frames[i].time > 0.9) break;
    const delta = Math.hypot(rois[i].x - rois[i - 1].x, rois[i].y - rois[i - 1].y) / width;
    if (delta > 0.37 && finish[i] > 2.7 && finish[i - 1] > 1.8) bound = i;
  }
  return bound;
}
interface Trace {
  pose: Pose;
  j: number;
  score: number;
  previous?: Trace;
}
/** Retime a proposed sequence against the frames. Dynamic programming
 * over (frame, completed move groups, pose) permits timing changes but
 * cannot insert moves, reorder them, or move the solution past release. */
export function align(
  ctx: Context,
  q: Sequence,
  finish: number[],
): (Sequence & { score: number }) | undefined {
  const { frames, poses, width } = ctx;
  const { rows, changes } = q,
    start = rows[0].index,
    end = rows.at(-1)!.index;
  const exact = [q.start],
    at = [start];
  for (const c of changes) {
    if (c.index !== at.at(-1)) {
      at.push(c.index);
      exact.push(exact.at(-1)!);
    }
    exact[exact.length - 1] = applyTurn(exact.at(-1)!, c.turn);
  }
  const bound = flight(ctx, start, end, finish);
  const m = exact.length - 1;
  if (bound - start < m) return;
  let prev: Trace[][] = [];
  for (let k = start; k <= end; k++) {
    const next: Trace[][] = [];
    const t = frames[k].time,
      dt = k > start ? t - frames[k - 1].time : 0;
    const ratio = Math.min(1.8, Math.max(0.6, dt * 30));
    for (let j = Math.max(0, m - Math.max(0, bound - k)); j <= Math.min(m, k - start); j++) {
      if ((j > 0 && t < frames[at[j]].time - 0.28) || (j < m && t > frames[at[j + 1]].time + 0.28)) continue;
      const hold = prev[j],
        advance = prev[j - 1];
      if (k > start && !hold && !advance) continue;
      const near = [...(hold ?? []), ...(advance ?? [])];
      const nodes: Trace[] = [];
      for (const pose of poses[k]) {
        const v = matched(pose, exact[j]);
        let best = k === start ? 0 : -Infinity,
          previous: Trace | undefined;
        for (const source of near) {
          const cost = poseCost(source.pose, pose, ratio, width, 6.8);
          const penalty = source.j !== j ? Math.min(0.5, Math.abs(frames[at[j]].time - t) * 2) : 0;
          const score = source.score - cost - penalty;
          if (score > best) {
            best = score;
            previous = source;
          }
        }
        nodes.push({ pose, score: best + v, previous, j });
      }
      next[j] = nodes.sort((a, b) => b.score - a.score).slice(0, 5);
    }
    prev = next;
  }
  let pick = prev[m]?.[0];
  if (!pick) return;
  const score = pick.score;
  const indices: number[] = [];
  const result = rows.slice();
  for (let k = end; k >= start; k--) {
    result[k - start] = {
      ...result[k - start],
      pose: pick.pose,
      state: alignTips(exact[pick.j]),
      move:
        pick.previous && pick.previous.j !== pick.j
          ? changes.find((c) => c.index === at[pick.j] && c.turn.token[0] < 'a')?.turn
          : undefined,
    };
    indices[pick.j] = k;
    if (pick.previous) pick = pick.previous;
  }
  const moved = changes.map((c) => ({ ...c, index: indices[at.indexOf(c.index)] }));
  return { ...q, rows: result, changes: moved, score };
}
