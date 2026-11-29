'use client';

import { useEffect, useState } from 'react';
import { getWeeklyArenaMeta } from '@/lib/weekly-arena-api';

export function useWeeklyArenaClock() {
  const [clock, setClock] = useState<{ now: number; offset: number } | null>(null);
  const [meta, setMeta] = useState<Awaited<ReturnType<typeof getWeeklyArenaMeta>> | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let current = new AbortController();
    const load = () => {
      current.abort();
      current = new AbortController();
      const { signal } = current;
      void getWeeklyArenaMeta(signal).then(data => {
        if (signal.aborted) return;
        const now = Date.parse(data.serverNow);
        setMeta(data);
        setClock({ now, offset: now - performance.now() });
        setFailed(false);
      }).catch(() => { if (!signal.aborted) setFailed(true); });
    };
    load();
    const timer = window.setInterval(load, 30_000);
    return () => { window.clearInterval(timer); current.abort(); };
  }, []);
  const offset = clock?.offset;
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (offset == null) return;
    const update = () => setTick(performance.now() + offset);
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [offset]);
  return { meta, now: tick || clock?.now || 0, failed };
}

export function weeklyArenaCountdown(endsAt: string, now: number) {
  const minutes = Math.ceil(Math.max(0, Date.parse(endsAt) - now) / 60_000);
  const days = Math.floor(minutes / 1440);
  const clock = `${String(Math.floor(minutes % 1440 / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  return days ? `${days}d ${clock}` : clock;
}
