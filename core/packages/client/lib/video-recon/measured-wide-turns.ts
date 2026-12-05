import turns from './pose-fitter/tables/render-turns.json';
import { relativeCubeGrip } from './engine/cube-orientation';
import type { MeasuredCubeFrame } from './engine/projected-cube';
import type { MoveStep } from './engine/move-search-types';

const geometry: Record<string, { axis: number; angles: number[] }> = turns;
const PRE_SECONDS = 0.15;
const POST_SECONDS = 0.12;

interface MeasuredWideTurn {
  token: string;
  first: MeasuredCubeFrame;
  last: MeasuredCubeFrame;
  commit: number;
}

/** A wide turn holds the opposite outer layer still while the centre and the
 * other two layers rotate together. Use only poses around this commit. */
export function measuredWideTurns(rows: readonly MeasuredCubeFrame[], commits: readonly MoveStep[], fps: number) {
  const indices = new Map(rows.map((row, index) => [row.frame, index]));
  const result: MeasuredWideTurn[] = [];
  const maxGap = Math.max(0.06, 2 / fps);
  for (const [index, step] of commits.entries()) {
    if (step.state_moves.length !== 1) continue;
    const move = step.state_moves[0].replaceAll('’', "'").replace(/2'$/, '2');
    if (!/^[RLUDFB](?:2|')?$/.test(move)) continue;
    const center = indices.get(step.frame_index);
    if (center === undefined) continue;
    const turn = geometry[move];
    const layer = turn.angles.findIndex(angle => angle !== 0);
    const timestamp = rows[center].timestamp;
    const previous = commits[index - 1]?.frame_index ?? -Infinity;
    const next = commits[index + 1]?.frame_index ?? Infinity;
    let lo = center, hi = center;
    while (lo > 0 && rows[lo - 1].frame >= previous && timestamp - rows[lo - 1].timestamp <= PRE_SECONDS
      && rows[lo].timestamp - rows[lo - 1].timestamp <= maxGap) lo--;
    while (hi + 1 < rows.length && rows[hi + 1].frame < next && rows[hi + 1].timestamp - timestamp <= POST_SECONDS
      && rows[hi + 1].timestamp - rows[hi].timestamp <= maxGap) hi++;
    const moving = rows.slice(lo, hi + 1).filter(({ pose }) => pose.axis === turn.axis
      && Math.abs(pose.angles[layer] - 90 * Math.round(pose.angles[layer] / 90)) >= 12);
    if (!moving.length) continue;
    let best: MeasuredWideTurn | undefined;
    let bestError = 30;
    for (let i = lo; i < center; i++) {
      for (let j = center; j <= hi; j++) {
        const first = rows[i], last = rows[j];
        if (!moving.some(row => row.frame >= first.frame && row.frame <= last.frame)) continue;
        const grip = relativeCubeGrip(first.pose.rotation, last.pose.rotation);
        if (grip.moves.length !== 1 || grip.axis !== turn.axis || grip.errorDegrees > bestError) continue;
        const token = grip.moves[0];
        if ((geometry[token].angles[0] + turn.angles[layer]) % 360 !== 0) continue;
        if (best && grip.errorDegrees === bestError) continue;
        best = { token, first, last, commit: step.frame_index };
        bestError = grip.errorDegrees;
      }
    }
    if (best) result.push(best);
  }
  return result;
}
