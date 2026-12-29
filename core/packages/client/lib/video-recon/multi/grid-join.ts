import { rigidOrientations } from './cube-geometry';
import { applyTurn, playTurns, type PuzzleGeometry, type Turn } from './geometry';
import { reorientTurns } from './grid-grip';
import { sameState } from './search';
import type { MultiResult, VideoTurn } from './types';

interface Alignment {
  first: number;
  second: number;
  grip: Turn;
  overlap: number;
  error: number;
}

function midpoint(move: VideoTurn) {
  return (move.start + move.end) / 2;
}

/** Align two independently measured pieces of one solve. Matching the
 * colours once is insufficient, especially with indistinguishable centres.
 * Check every individual sticker through a run of simultaneous actions.
 * Permit complementary widths only when they differ by a rigid rotation. */
export function joinGrid(
  puzzle: PuzzleGeometry, start: MultiResult, entry: Uint8Array, moves: VideoTurn[],
) {
  if (start.segment?.kind !== 'prefix' || !moves.length || start.segment.end < moves[0].start) return;
  const a = start.moves, b = moves;
  const grips = rigidOrientations(puzzle);
  const turns = new Map(puzzle.turns.map(t => [t.token, t]));
  const origin = playTurns(puzzle, puzzle.parse(start.segment.setup));
  const firstGrip = grips.find(t => t.token === (start.initialGrip ?? ''));
  if (!firstGrip) return;
  function states(initial: Uint8Array, list: VideoTurn[]) {
    const path = [initial];
    for (const { token } of list) {
      const turn = turns.get(token);
      if (!turn) return;
      path.push(applyTurn(path.at(-1)!, turn));
    }
    return path;
  }
  const p = states(applyTurn(origin, firstGrip), a), q = states(entry, b);
  if (!p || !q || !sameState(q.at(-1)!, puzzle.solved)) return;
  let best: Alignment | undefined;
  for (let i = 0; i + 4 <= a.length; i++) {
    for (let j = 0; j + 4 <= b.length; j++) {
      if (Math.abs(midpoint(a[i]) - midpoint(b[j])) > .115) continue;
      const initial = grips.find(g => g.to.every((to, k) => p[i][k] === q[j][to]));
      if (!initial) continue;
      const aligned: Turn[] = [initial];
      let error = 0;
      for (let k = 0; i + k < a.length && j + k < b.length; k++) {
        const left = a[i + k], right = b[j + k];
        const delta = Math.abs(midpoint(left) - midpoint(right));
        if (delta > .115 || left.uncertain || right.uncertain) break;
        const x = turns.get(left.token)!, y = turns.get(right.token)!;
        const source = aligned[k];
        const next = grips.find(g => x.to.every((to, slot) => g.to[to] === y.to[source.to[slot]]));
        if (!next) break;
        aligned.push(next);
        error += delta;
      }
      const overlap = aligned.length - 1;
      if (overlap < 4 || error / overlap > .072) continue;
      for (let at = 2; at <= overlap - 2; at++) {
        const gap = b[j + at].start - a[i + at - 1].end;
        if (gap < -1e-6 || gap > .24) continue;
        const candidate = { first: i + at, second: j + at, grip: aligned[at], overlap, error };
        if (!best || overlap > best.overlap || (overlap === best.overlap && error < best.error)) best = candidate;
        break;
      }
    }
  }
  if (!best) return;
  const { first, second, grip } = best;
  const rewrite = reorientTurns(puzzle, grip);
  const prefix: VideoTurn[] = [];
  for (const move of a.slice(0, first)) {
    const t = rewrite(move.token);
    if (!t) return;
    prefix.push({ ...move, token: t.token });
  }
  const initial = grips.find(t => t.to.every((to, k) => to === grip.to[firstGrip.to[k]]));
  if (!initial) return;
  const result = prefix.concat(b.slice(second));
  const final = playTurns(puzzle, result.map(t => t.token), applyTurn(origin, initial));
  if (!sameState(final, puzzle.solved)) return;
  return { ...best, moves: result, initialGrip: initial.token || undefined };
}
