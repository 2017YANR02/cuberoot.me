'use client';

import { pollWhileVisible } from './competition-polling';
import { useEffect, useState } from 'react';
import { getWeeklyArenaMeta } from '@/lib/weekly-arena-api';

export function useWeeklyArenaClock() {
  const [clock, setClock] = useState<{ now: number; offset: number } | null>(null);
  const [meta, setMeta] = useState<Awaited<ReturnType<typeof getWeeklyArenaMeta>> | null>(null);
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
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
    const stop = pollWhileVisible(load, 30_000);
    return () => { stop(); current.abort(); };
  }, [revision]);
  const offset = clock?.offset;
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (offset == null) return;
    const update = () => setTick(performance.now() + offset);
    return pollWhileVisible(update, 1000);
  }, [offset]);
  return { meta, now: tick || clock?.now || 0, failed, retry: () => setRevision(value => value + 1) };
}

export function weeklyArenaCountdown(endsAt: string, now: number) {
  const minutes = Math.ceil(Math.max(0, Date.parse(endsAt) - now) / 60_000);
  const days = Math.floor(minutes / 1440);
  const clock = `${String(Math.floor(minutes % 1440 / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  return days ? `${days}d ${clock}` : clock;
}
