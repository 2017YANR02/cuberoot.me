import { parseTargetTime } from '@cuberoot/shared/timer/training-settings';
import { timerQuickTimeText } from '@cuberoot/shared/timer/manual-entry';
import { median } from '../median';

export type Side = 'A' | 'B';
export type Result = number | 'DNF';
export const lengths = [2, 4, 6, 10] as const;
type Trial = {
  names: Record<Side, string>;
  first: Side;
  scrambles: string[];
  results: Result[];
  // Optional extra scrambles follow the planned set. Their order is
  // dictated by missing data, not by the parity of their row number.
  makeups?: Side[];
};
// A stopped time stays separate until the player confirms it. It never
// contributes to an analysis and is not copied into the following trial.
export type Match = Trial & { previous?: Trial; older?: Trial; pending?: number };
export type Attempt = { source: Match; index: number };

// Keep a local entry bound to its original cube and scramble. A remote
// confirmation changes the slot from pending to recorded, even at equal times.
export function checkAttempt(attempt: Attempt, latest: Match | null) {
  const { source, index } = attempt;
  if (!latest || source.first !== latest.first || source.names.A !== latest.names.A || source.names.B !== latest.names.B
    || source.scrambles.length !== latest.scrambles.length
    || source.scrambles.some((s, i) => s !== latest.scrambles[i] || firstOn(source, i) !== firstOn(latest, i))) return 'replaced';
  if (index > latest.results.length) return 'rewound';
  if (index < source.results.length) return latest.results[index] === source.results[index] ? 'same' : 'changed';
  return index === latest.results.length && source.pending === latest.pending ? 'same' : 'changed';
}

export const other = (s: Side) => s === 'A' ? 'B' : 'A';
export const plannedPairs = (match: Trial) => match.scrambles.length - (match.makeups?.length ?? 0);
export function firstOn(match: Trial, row: number): Side {
  return match.makeups?.[row - plannedPairs(match)] ?? (row % 2 ? other(match.first) : match.first);
}
export function sideAt(match: Match, attempt: number) {
  const first = firstOn(match, Math.floor(attempt / 2));
  return attempt % 2 ? other(first) : first;
}

function validTrial(v: unknown): v is Trial {
  if (!v || typeof v !== 'object') return false;
  const m = v as Match;
  return (m.first === 'A' || m.first === 'B')
    && [m.names?.A, m.names?.B].every(s => typeof s === 'string' && s.length <= 36)
    && (m.makeups === undefined || (Array.isArray(m.makeups) && m.makeups.length >= 1 && m.makeups.length <= 2
      && m.makeups.every(side => side === 'A' || side === 'B') && new Set(m.makeups).size === m.makeups.length))
    && Array.isArray(m.scrambles) && lengths.some(n => plannedPairs(m) === n)
    && m.scrambles.every(s => typeof s === 'string' && s.length <= 128 && /^(?:[URFDLB][2']? ){19}[URFDLB][2']?$/.test(s))
    && Array.isArray(m.results) && m.results.length <= m.scrambles.length * 2
    && (!m.makeups || m.results.length >= (m.scrambles.length - 1) * 2)
    && m.results.every(n => n === 'DNF' || (typeof n === 'number' && Number.isSafeInteger(n) && n > 0 && n < 3600000));
}

function validPrevious(previous: Trial, current: Trial) {
  return validTrial(previous) && !('previous' in previous) && !('older' in previous) && !('pending' in previous)
    && previous.names.A === current.names.A && previous.names.B === current.names.B
    && previous.first !== current.first && plannedPairs(previous) === plannedPairs(current)
    && previous.results.length === previous.scrambles.length * 2;
}

export function validMatch(v: unknown): v is Match | null {
  if (v === null) return true;
  if (!validTrial(v)) return false;
  const { previous, older, pending } = v as Match;
  if (pending !== undefined && (!Number.isSafeInteger(pending) || pending <= 0 || pending >= 3600000
    || v.results.length >= 2 * v.scrambles.length)) return false;
  if (!previous) return previous === undefined && older === undefined;
  return validPrevious(previous, v) && (older === undefined ||
    (!v.makeups && v.results.length < 2 * v.scrambles.length && validPrevious(older, previous)));
}

// Retain the last two completed sessions until the new session actually
// finishes. Opening a retest and then abandoning it must be lossless.
export function retest(match: Match, draw: () => string): Match {
  const { first, names, scrambles, results, makeups } = match;
  return {
    first: other(first), names, scrambles: Array.from({ length: plannedPairs(match) }, () => draw()), results: [],
    previous: { first, names, scrambles, results, ...(makeups && { makeups }) },
    ...(match.previous && { older: match.previous }),
  };
}

export function previousMatch({ previous, older }: Match): Match | null {
  return previous ? { ...previous, ...(older && { previous: older }) } : null;
}

export function saveResult(match: Match, index: number, result: Result): Match {
  const results = match.results.slice();
  results[index] = result;
  const next = { ...match, results };
  if (index === match.results.length) delete next.pending;
  if (results.length === 2 * match.scrambles.length) delete next.older;
  return next;
}

// Offer one fresh pair per missing order. Do not allow additional solves
// to selectively change an existing estimate, or overwrite either DNF.
export function missingOrder(match: Match) {
  if (match.results.length !== match.scrambles.length * 2) return;
  const { left, right } = analyse(match);
  const orders: Side[] = [match.first, other(match.first)];
  return orders.find(side =>
    !match.makeups?.includes(side) && (side === 'A' ? left : right) === null);
}

export function addMakeup(match: Match, draw: () => string): Match {
  const side = missingOrder(match);
  if (!side) return match;
  return { ...match, makeups: [...(match.makeups ?? []), side], scrambles: [...match.scrambles, draw()] };
}

export function cancelMakeup(match: Match): Match {
  if (!match.makeups || match.results.length === match.scrambles.length * 2) return match;
  const makeups = match.makeups.slice(0, -1);
  const scrambles = match.scrambles.slice(0, -1);
  return { ...match, makeups: makeups.length ? makeups : undefined, scrambles,
    results: match.results.slice(0, scrambles.length * 2), pending: undefined };
}

export function timeInput(raw: string): Result | null {
  const s = raw.normalize('NFKC').trim().replace(',', '.');
  if (/^dnf$/i.test(s)) return 'DNF';
  if (!/^(?:\d{1,4}|[0-5]?\d:[0-5]?\d)(?:\.\d{1,3})?$/.test(s)) return null;
  const value = parseTargetTime(s);
  return value && value < 3600000 ? value : null;
}

// Keep one- and two-digit times in seconds. Longer strings of digits
// may have been entered as minutes, seconds and hundredths on a timer.
export function quickTime(raw: string) {
  const digits = raw.normalize('NFKC').trim();
  if (!/^\d{3,6}$/.test(digits)) return null;
  const value = timeInput(timerQuickTimeText(digits));
  return typeof value === 'number' ? value : null;
}

export function seconds(result: Result) {
  return result === 'DNF' ? result : (result / 1000).toFixed(3).replace(/(\.\d\d)0$/, '$1');
}

function leaderInBoth(ab: number, ba: number): Side | null {
  return ab > 0 && ba > 0 ? 'A' : ab < 0 && ba < 0 ? 'B' : null;
}

// delta is B minus A. Under an additive order effect, (AB + BA) / 2
// estimates the cube difference and (BA - AB) / 2 the second-run advantage.
// Give each order the same weight even when a DNF removes an entire pair.
export function analyse(match: Match) {
  const failed = { A: 0, B: 0 };
  const covered = new Set<Side>();
  const rows = match.scrambles.map((scramble, i) => {
    const first = firstOn(match, i);
    const a = match.results[2 * i + Number(first === 'B')];
    const b = match.results[2 * i + Number(first === 'A')];
    if (a === 'DNF') failed.A++;
    if (b === 'DNF') failed.B++;
    const delta = typeof a === 'number' && typeof b === 'number' ? b - a : null;
    const makeup = i >= plannedPairs(match);
    if (!makeup && delta !== null) covered.add(first);
    // A corrected DNF can restore the original order. Keep the extra pair
    // in the log, but it can no longer change the estimate or sensitivity.
    return { first, scramble, a, b, delta, makeup, excluded: makeup && covered.has(first) };
  });
  // Omit a whole pair by its original index. Removing it from the trial
  // itself would silently reverse the order of every subsequent scramble.
  const deltas = (side: Side, omit = -1) => rows.flatMap((row, i) =>
    i !== omit && !row.excluded && row.first === side && row.delta !== null ? [row.delta] : []);
  const ab = deltas('A'), ba = deltas('B');
  const left = median(ab), right = median(ba);
  const effect = left === null || right === null ? null : {
    gap: (left + right) / 2,
    repeat: (right - left) / 2,
    agrees: leaderInBoth(left, right) !== null,
  };
  let sensitivity = null;
  if (match.results.length === 2 * rows.length && ab.length >= 2 && ba.length >= 2 && left !== null && right !== null) {
    const leader = leaderInBoth(left, right);
    let changed = 0, largestShift = 0;
    let pair: number | null = null;
    let without: Side | null = null;
    for (const [i, row] of rows.entries()) {
      if (row.excluded || row.delta === null) continue;
      const revised = median(deltas(row.first, i))!;
      const next = row.first === 'A' ? leaderInBoth(revised, right) : leaderInBoth(left, revised);
      if (next === leader) continue;
      changed++;
      // Prefer the largest change to the affected median, then the earliest pair.
      const shift = Math.abs(revised - (row.first === 'A' ? left : right));
      if (shift > largestShift) {
        largestShift = shift;
        pair = i + 1;
        without = next;
      }
    }
    sensitivity = { leader, changed, pair, without };
  }
  return { failed, rows, effect, left, right, pairs: ab.length + ba.length, sensitivity };
}

export function consistency(previous: Trial, current: Trial) {
  const before = analyse(previous).effect;
  const after = analyse(current).effect;
  if (!before || !after) return 'incomplete';
  if (!before.agrees || !after.agrees) return 'unclear';
  if (Math.sign(before.gap) !== Math.sign(after.gap)) return 'reversed';
  return after.gap > 0 ? 'A' : 'B';
}
