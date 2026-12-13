import { platformContinuity, platformContinuityTurnValid, platformTraceSupported, type PlatformMoveTrace } from '@cuberoot/shared/platform';
import { platformDrillComplete, platformDrillStart, platformDrillTurn, type PlatformDrillPosition } from '@cuberoot/shared/platform-drill-state';
import { CUBE_ORIENTATIONS, orientCubeFacelets, orientedFaceColors, faceShowingColor } from '@cuberoot/shared/timer/cube-orientation';
import type { CubeMoveMetadata } from '@/lib/bluetooth';
import { moveClockElapsed, type MoveClockSample } from '@cuberoot/shared/smart-cube/move-clock';
import { parseScramble } from '@cuberoot/puzzle-solvers/cube-moves';
import { applyMoves, fromFaceletString, toFaceletString, type CubeFaces } from '@cuberoot/shared/timer/reconstruct/state';

export type ContinuityResult = Omit<PlatformMoveTrace, 'scramble'> & { ms: number };
export type ContinuityRun = {
  eventId: string;
  drill?: string;
  order: number;
  faces: PlatformDrillPosition;
  startedAt: number | null;
  metrics: ReturnType<typeof platformContinuity>;
  trace: ContinuityResult;
  status: 'active' | 'solved' | 'invalid';
};

export function beginContinuity(eventId: string, scramble: string, drill?: string): ContinuityRun | null {
  if (!platformTraceSupported(eventId, drill)) return null;
  const order = eventId === 'pyram' ? 0 : Number(eventId[0]);
  const tokens = scramble.trim().split(/\s+/);
  if (!tokens.every(token => order ? platformContinuityTurnValid(order, token) : /^[URLB]'?$/.test(token))) return null;
  const faces = platformDrillStart(eventId, tokens.join(' '));
  if (platformDrillComplete(eventId, drill, faces)) return null;
  return {
    eventId, drill, order, faces, startedAt: null, metrics: null, status: 'active',
    trace: { ms: 0, moves: [], moveTimesMs: [] },
  };
}

export function continuityTurn(run: ContinuityRun, move: string, now: number): ContinuityRun {
  if (run.status !== 'active') return run;
  const faces = platformDrillTurn(run.eventId, run.faces, move);
  if (!faces) return run;
  const startedAt = run.startedAt ?? now;
  const ms = Math.round(now - startedAt);
  const previous = run.trace;
  // Two sensors can report a slice turn in the same millisecond. Only the total must be positive.
  if (!Number.isFinite(ms) || ms > 86_400_000 || (previous.moves.length && ms < previous.ms)) {
    return { ...run, status: 'invalid' };
  }
  const trace = { ...previous, ms, moves: [...previous.moves, move], moveTimesMs: [...previous.moveTimesMs, ms] };
  const solved = platformDrillComplete(run.eventId, run.drill, faces);
  const metrics = platformContinuity(ms, trace.moveTimesMs);
  const invalid = solved ? !metrics : trace.moves.length >= 2000;
  return {
    ...run, faces, startedAt, trace, metrics,
    status: invalid ? 'invalid' : solved ? 'solved' : 'active',
  };
}

// The setup grip translates device turns for deterministic replay only.
// The shared finish predicate independently checks all legal orientations.
// A 3×3 can also serve as a 2×2 by comparing only its eight corners.
export function lessonGrip(initial: ContinuityRun, facelets: string | null) {
  if (Array.isArray(initial.faces) || initial.order > 3 || !facelets || !fromFaceletString(facelets)) return null;
  const expected = toFaceletString(initial.faces);
  for (const { value } of CUBE_ORIENTATIONS) {
    const colors = orientedFaceColors(value);
    const rotated = orientCubeFacelets(facelets, value);
    let state = '';
    for (let i = 0; i < rotated.length; i++) {
      if (initial.order === 2 && ![0, 2, 6, 8].includes(i % 9)) continue;
      state += faceShowingColor(colors, rotated[i] as keyof CubeFaces);
    }
    if (state === expected) return colors;
  }
  return null;
}

/** An armed physical attempt requires a verified scramble and one uninterrupted device clock. */
export function armSmartContinuity(initial: ContinuityRun, facelets: string | null, maxGapMs?: number) {
  const frame = lessonGrip(initial, facelets);
  if (!frame || !facelets || initial.startedAt !== null) return null;
  const grip = frame;
  let deviceFaces = fromFaceletString(facelets)!;
  let run = initial;
  let elapsed = 0;
  let previous: MoveClockSample | undefined;

  function interrupt(): ContinuityRun {
    if (run.status === 'active') run = { ...run, status: 'invalid' };
    return run;
  }

  function move(token: string, timestamp: number, reported: string, metadata?: CubeMoveMetadata, clock?: MoveClockSample) {
    if (run.status !== 'active') return run;
    // GAN history supplies the recovered move and an interpolated device clock.
    // The trace can time the solve, but cannot prove a maximum pause.
    if (!clock || !Number.isFinite(timestamp) || metadata?.futureHistory
      || (metadata?.estimatedTime && maxGapMs !== undefined)) return interrupt();
    // Integrate consecutive samples without retroactively rescaling earlier pauses.
    const interval = moveClockElapsed(previous ?? clock, clock);
    if (interval === null) return interrupt();
    elapsed += interval;
    previous = clock;
    if (!platformContinuityTurnValid(3, token)) return interrupt();
    deviceFaces = applyMoves(deviceFaces, 3, parseScramble(token));
    if (toFaceletString(deviceFaces) !== reported) return interrupt();
    const normalized = faceShowingColor(grip, token[0] as keyof CubeFaces) + token.slice(1);
    const next = continuityTurn(run, normalized, (run.startedAt ?? timestamp) + elapsed);
    if (next === run) return interrupt();
    run = metadata?.estimatedTime ? { ...next, trace: { ...next.trace, estimatedTime: true } } : next;
    return run;
  }

  return { move, interrupt, matches: (reported: string | null) => reported === toFaceletString(deviceFaces) };
}
