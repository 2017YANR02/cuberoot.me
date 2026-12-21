'use client';

import { useEffect, useState } from 'react';
import { useContentRefreshKey } from '@/hooks/useContentRefreshKey';
import { isScheduleChange, scheduleChannel } from '@/lib/teaching/schedule-events';

export function useScheduleRefresh(orgSlug: string, enabled = true) {
  const focus = useContentRefreshKey(enabled);
  const [changes, setChanges] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const channel = scheduleChannel(encodeURIComponent(orgSlug));
    if (!channel) return;
    let timer: number | undefined;
    channel.onmessage = event => {
      if (!isScheduleChange(event.data) || document.visibilityState === 'hidden') return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setChanges(n => n + 1), 160);
    };
    return () => { window.clearTimeout(timer); channel.close(); };
  }, [orgSlug, enabled]);
  return focus + changes;
}
