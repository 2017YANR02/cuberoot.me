import { takeManualScramble, updateTimerHistorySolve, type Solve } from '@cuberoot/shared/timer';
import { timerCanSwitchScramble } from '../_lib/keymap';
import type { TimerPhase } from '../_shared/useTimer';

// Opening a history may run more than once in Strict Mode. Read the first
// line and advance the cursor together, never reset it in a later effect.
export function readManualLine(queue: string[], cursor: { current: number }, opening: boolean) {
  const taken = takeManualScramble(queue, opening ? 0 : cursor.current);
  cursor.current = taken.nextCursor;
  return taken.scramble;
}

export function updateSoloHistory(
  prev: Record<string, Solve[]>, event: Solve['event'], solveId: string, patch: Partial<Solve>,
) {
  const result = updateTimerHistorySolve(prev[event] ?? [], solveId, patch);
  return result.changed ? { ...prev, [event]: result.solves as Solve[] } : prev;
}

export function canReuseSoloScramble(solve: Solve, event: Solve['event'], phase: TimerPhase, multiEnabled: boolean) {
  return solve.event === event && !multiEnabled && timerCanSwitchScramble(phase);
}
