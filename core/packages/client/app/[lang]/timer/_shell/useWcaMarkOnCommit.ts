import { useCallback, useEffect, useRef } from 'react';
import { effectiveMs, formatMs, timerEventUsesStopwatch, type Solve } from '@cuberoot/shared/timer';

/** Only an explicit result edit or new solve may publish a mark. A newly visible
 * last row (session switch, import, delete or undo) is not a new result. */
export function useWcaMarkOnCommit(solves: readonly Solve[], owner: string, publish: (solve: Solve) => void) {
  const pending = useRef<{ id: string; owner: string } | null>(null);
  useEffect(() => {
    const intent = pending.current;
    pending.current = null;
    const last = solves.at(-1);
    if (intent && intent.owner === owner && last?.id === intent.id) publish(last);
  }, [solves, owner, publish]);
  return useCallback((id: string) => {
    pending.current = owner ? { id, owner } : null;
  }, [owner]);
}

/** The mark API has no move-count field. Preserve completion only for FMC. */
export function markTimeCs(solve: Solve): number | null {
  return timerEventUsesStopwatch(solve.event) ? Math.round(effectiveMs(solve) / 10) : null;
}

export function visibleMarkTime(event: string, timeCs: number | null): string | undefined {
  return event === '333fm' || timeCs == null ? undefined : formatMs(timeCs * 10);
}
