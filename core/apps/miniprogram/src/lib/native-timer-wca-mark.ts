import type { TimerWcaScrambleMarkKey, TimerWcaScrambleMarkWrite } from '@cuberoot/shared/timer';
import { effectiveMs, type Solve } from '@cuberoot/shared/timer/types';
import { decodeTimerWcaCompetitionScrambleSlotIdentity } from '@cuberoot/shared/timer/wca-source-config';
import { getStoredSessionSnapshot, requestJson } from './auth';

/** Called synchronously after local persistence so the request keeps the saving account's token. */
export async function markNativeWcaSolve(solve: Solve, enabled: boolean): Promise<void> {
  // wx.request has no PATCH. Never substitute POST for update-only when marking is off.
  if (!enabled || solve.scrambleSource?.kind !== 'wca') return;
  const slot = decodeTimerWcaCompetitionScrambleSlotIdentity(solve.scrambleSource.identity);
  if (!slot || (solve.penalty !== 'ok' && solve.penalty !== '+2')) return;
  const token = getStoredSessionSnapshot().session?.token;
  if (!token) return;

  const timeCs = solve.event === '333fm' ? null : Math.round(effectiveMs(solve) / 10);
  if (timeCs !== null && (!Number.isSafeInteger(timeCs) || timeCs < 1 || timeCs > 36_000_000)) return;
  const body = {
    ci: slot.competitionId, e: slot.eventId, r: slot.roundTypeId, g: slot.groupId,
    x: slot.isExtra ? 1 : 0, n: slot.scrambleNumber, country: '', timeCs,
  } satisfies TimerWcaScrambleMarkKey & TimerWcaScrambleMarkWrite;
  await requestJson('/scramble-marks', { method: 'POST', token, body });
}
