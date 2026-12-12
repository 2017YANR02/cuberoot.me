import { platformContinuity, platformContinuityTurnValid, type PlatformMoveTrace } from '@cuberoot/shared/platform';
import type { CubeMoveMetadata } from '@/lib/bluetooth';
import { moveClockElapsed, type MoveClockSample } from '@cuberoot/shared/smart-cube/move-clock';
import { parseScramble } from '@cuberoot/puzzle-solvers/cube-moves';
import { applyMoves, applyScramble, isSolvedFaces, toFaceletString, type CubeFaces } from '@cuberoot/shared/timer/reconstruct/state';

export type ContinuityResult = Omit<PlatformMoveTrace, 'scramble'> & { ms: number };
export type ContinuityRun = {
  order: number;
  faces: CubeFaces;
  startedAt: number | null;
  metrics: ReturnType<typeof platformContinuity>;
  trace: ContinuityResult;
  status: 'active' | 'solved' | 'invalid';
};

export function beginContinuity(eventId: string, scramble: string): ContinuityRun | null {
  if (!/^([2-7])\1\1$/.test(eventId)) return null;
  const order = Number(eventId[0]);
  if (!scramble.trim().split(/\s+/).every(token => platformContinuityTurnValid(order, token))) return null;
  const faces = applyScramble(order, scramble);
  if (isSolvedFaces(faces)) return null;
  return {
    order, faces, startedAt: null, metrics: null, status: 'active',
    trace: { ms: 0, moves: [], moveTimesMs: [] },
  };
}

export function continuityTurn(run: ContinuityRun, move: string, now: number): ContinuityRun {
  if (run.status !== 'active' || !platformContinuityTurnValid(run.order, move)) return run;
  const startedAt = run.startedAt ?? now;
  const ms = Math.round(now - startedAt);
  const previous = run.trace;
  // Never manufacture time between simultaneous key presses or submit an incomplete trace.
  if (!Number.isFinite(ms) || ms > 86_400_000 || (previous.moves.length && ms <= previous.ms)) {
    return { ...run, status: 'invalid' };
  }
  const faces = applyMoves(run.faces, run.order, parseScramble(move));
  const trace = { ms, moves: [...previous.moves, move], moveTimesMs: [...previous.moveTimesMs, ms] };
  const solved = isSolvedFaces(faces);
  const metrics = platformContinuity(ms, trace.moveTimesMs);
  const invalid = solved ? !metrics : trace.moves.length >= 2000;
  return {
    order: run.order, faces, startedAt, trace, metrics,
    status: invalid ? 'invalid' : solved ? 'solved' : 'active',
  };
}

/** An armed physical attempt requires a verified scramble and one uninterrupted device clock. */
export function armSmartContinuity(initial: ContinuityRun, facelets: string | null) {
  if (initial.order !== 3 || initial.startedAt !== null || facelets !== toFaceletString(initial.faces)) return null;
  let run = initial;
  let elapsed = 0;
  let previous: MoveClockSample | undefined;

  function interrupt(): ContinuityRun {
    if (run.status === 'active') run = { ...run, status: 'invalid' };
    return run;
  }

  function move(token: string, timestamp: number, reported: string, metadata?: CubeMoveMetadata, clock?: MoveClockSample) {
    if (run.status !== 'active') return run;
    if (!clock || !Number.isFinite(timestamp) || metadata?.estimatedTime || metadata?.futureHistory) return interrupt();
    // Integrate consecutive samples without retroactively rescaling earlier pauses.
    const interval = moveClockElapsed(previous ?? clock, clock);
    if (interval === null || (previous && interval <= 0)) return interrupt();
    elapsed += interval;
    previous = clock;
    const next = continuityTurn(run, token, (run.startedAt ?? timestamp) + elapsed);
    if (next === run || toFaceletString(next.faces) !== reported) return interrupt();
    run = next;
    return run;
  }

  return { move, interrupt, matches: (reported: string | null) => reported === toFaceletString(run.faces) };
}
