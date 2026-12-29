import type { Solve } from '@cuberoot/shared/timer';
import { encodeReplayPayload } from '@cuberoot/shared/timer/replay-encode';

// URL replays get a fresh id on every import. Compare their normalized move
// clocks, not the id supplied by a remote share or the local timestamp alone.
function signature(solve: Solve) {
  return encodeReplayPayload({ ...solve, gyro: undefined, device: undefined, reconstruction: undefined });
}

export function localReplay(solve: Solve, history: readonly Solve[]) {
  const key = signature(solve);
  const matches = history.filter(item => item.event === solve.event && item.scramble === solve.scramble
    && Math.round(item.timeMs) === Math.round(solve.timeMs) && signature(item) === key);
  return matches.find(item => item.id === solve.id) ?? (matches.length === 1 ? matches[0] : undefined);
}

// A foreign replay is not a timed attempt. Keep only recent ratings for this
// session, without inserting results or retaining the pasted URL.
export function importedFeedback(uid: number | string | undefined, session: string, solve: Solve, change?: { reconOk?: boolean }) {
  const storageKey = 'timer.replayFeedback.' + (uid ?? 'guest') + '.' + session;
  const key = signature(solve);
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
    const ratings: Record<string, boolean> = data && typeof data === 'object' ? data : {};
    if (!change) return typeof ratings[key] === 'boolean' ? ratings[key] : undefined;
    delete ratings[key];
    if (change.reconOk !== undefined) ratings[key] = change.reconOk;
    localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(Object.entries(ratings).slice(-32))));
    return change.reconOk;
  } catch (error) {
    if (change) throw error;
    return undefined;
  }
}
