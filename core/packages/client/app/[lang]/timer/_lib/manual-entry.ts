import type { Solve, TimerManualEntryValue } from '@cuberoot/shared/timer';
import { makeSolve } from './storage/db';

export interface ManualEntrySlot {
  scramble: string;
  wca: { slot: string | null } | null;
  scrambleSource: NonNullable<Solve['scrambleSource']> | null;
  caseId: string | null;
}

/** A custom scramble must never inherit the displayed slot's official identity. */
export function makeManualSolve(value: TimerManualEntryValue, slot: ManualEntrySlot, displayScramble: string): Solve {
  const solve = makeSolve(value);
  if (value.mbld) solve.mbld = value.mbld;
  if (value.scramble !== displayScramble && value.scramble !== slot.scramble) return solve;
  solve.scramble = slot.scramble;
  if (slot.wca?.slot) solve.scrambleSource = { kind: 'wca', identity: slot.wca.slot };
  else if (slot.scrambleSource) solve.scrambleSource = slot.scrambleSource;
  if (slot.caseId) solve.caseId = slot.caseId;
  return solve;
}
