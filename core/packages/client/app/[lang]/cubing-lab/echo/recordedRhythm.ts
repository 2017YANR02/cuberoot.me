import { CUBE_ORIENTATIONS, orientedFaceColors } from '@cuberoot/shared/timer/cube-orientation';
import { htmMoves } from '@cuberoot/shared/timer/reconstruct/htm';
import type { SolveMove } from '@cuberoot/shared/timer/types';
import { localTimerSnapshot } from '@/lib/local-timer-snapshot';
import { fromTaps } from './phrase';

export const LOOKBACK = 100;
const outer = /^[URFDLB]2?'?$/;
const token = (m: string) => m.replace(/2'$/, '2');

// Device streams report turns in a fixed color frame. Wide, slice and
// rotation timing cannot be recovered reliably from those turns alone.
export function canMatch(moves: string[]) {
  return moves.length >= 4 && moves.every((m, i) => outer.test(m) && m[0] !== moves[i - 1]?.[0]);
}

function paths(moves: string[]) {
  return new Set(CUBE_ORIENTATIONS.map(({ value }) => {
    const colors = orientedFaceColors(value);
    return moves.map(m => colors[m[0] as keyof typeof colors] + token(m).slice(1)).join(' ');
  }));
}

function lastRun(moves: SolveMove[], timeMs: number, size: number, target: Set<string>) {
  // The timer subtracts absolute clock readings while turns can be relative.
  // Allow sub-microsecond rounding at the stop, never out-of-order turns.
  if (moves.some(({ ts }, i) => ts - timeMs > 0.001 || (i > 0 && ts <= moves[i - 1].ts))) return;
  const turns = htmMoves(moves);
  // HTM may drop undo pairs or collapse several turns. A rhythm must be
  // contiguous. The only supported merge is two equal quarter turns.
  let count = 0;
  for (let i = turns.length - 1; i >= 0; i--) {
    const { startIdx, endIdx } = turns[i];
    const first = moves[startIdx].m;
    if (count && endIdx + 1 !== turns[i + 1].startIdx) count = 0;
    if (!outer.test(first) || (endIdx !== startIdx &&
        (endIdx !== startIdx + 1 || first.includes('2') || first !== moves[endIdx].m))) {
      count = 0;
      continue;
    }
    if (++count < size) continue;
    const run = turns.slice(i, i + size);
    if (!target.has(run.map(t => token(t.m)).join(' '))) continue;
    const times = run.map(t => t.ts);
    const gaps = fromTaps(times);
    const clipped = gaps.filter((gap, n) => gap !== Math.round(times[n + 1] - times[n])).length;
    return { gaps, clipped };
  }
}

export async function recordedRhythm(moves: string[], read: () => string | null | Promise<string | null> = localTimerSnapshot) {
  if (!canMatch(moves)) return 'unsupported';
  try {
    const raw = await read();
    if (raw === null) return 'empty';
    const { parseTimerDatabaseJson } = await import('@cuberoot/shared/timer/persistence');
    const db = parseTimerDatabaseJson(raw, { nowMs: 0, sessionId: 'default' });
    if (!db) return 'unavailable';
    const recent = Object.values(db.dataBySession)
      .flatMap(events => [...(events['333'] ?? []), ...(events.oll ?? []), ...(events.pll ?? [])])
      .filter(solve => solve.reconOk !== false && solve.moves?.length
        && (solve.penalty === 'ok' || solve.penalty === '+2'))
      .sort((a, b) => b.ts - a.ts)
      .slice(0, LOOKBACK);
    if (!recent.length) return 'empty';
    const target = paths(moves);
    for (const solve of recent) {
      const rhythm = lastRun(solve.moves!, solve.timeMs, moves.length, target);
      if (rhythm) return rhythm;
    }
    return 'missing';
  } catch {
    return 'unavailable';
  }
}
