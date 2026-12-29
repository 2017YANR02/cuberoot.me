import { useLayoutEffect } from 'react';
import type { EventId } from '../_lib/types';
import { selectSessionForEvent } from '../_lib/storage/db';

/** Match the resolved route on entry and navigation, including a return from battle.
 * A manual group change within the same event must remain a manual choice. */
export function useAutomaticTimerSession(event: EventId, enabled: boolean, reload: () => void) {
  useLayoutEffect(() => {
    if (enabled && selectSessionForEvent(event, true).changed) reload();
  }, [event, enabled, reload]);
}
