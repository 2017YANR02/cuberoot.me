/**
 * WCA A4d1+ and A4d2+: at the instant the solve starts, 15.00 s incurs
 * +2 and 17.00 s incurs DNF. Practice limits shift both thresholds together.
 */
export type AutoPenalty = 'ok' | '+2' | 'DNF';

/**
 * @param inspectionMs how long inspection ran before the attempt started.
 *                     0 (or absent) when inspection was never entered.
 * @param limitSec     the configured limit in seconds; 0 = inspection off.
 */
export function inspectionPenalty(inspectionMs: number, limitSec: number): AutoPenalty {
  if (limitSec <= 0) return 'ok';
  if (!Number.isFinite(inspectionMs) || inspectionMs <= 0) return 'ok';
  if (inspectionMs >= (limitSec + 2) * 1000) return 'DNF';
  if (inspectionMs >= limitSec * 1000) return '+2';
  return 'ok';
}

/**
 * Format an active inspection for the timer face.
 *
 * Inspection counts up in whole seconds until the configured limit, then uses
 * the same +2/DNF boundary logic as the recorded solve. Invalid or disabled
 * input is deliberately rendered as zero so no NaN/Infinity reaches the UI.
 */
export function formatInspectionDisplay(inspectionMs: number, limitSec: number): string {
  if (!Number.isFinite(inspectionMs) || inspectionMs <= 0) return '0';
  if (!Number.isFinite(limitSec) || limitSec <= 0) return '0';
  const penalty = inspectionPenalty(inspectionMs, limitSec);
  return penalty === 'ok' ? String(Math.floor(inspectionMs / 1000)) : penalty;
}
