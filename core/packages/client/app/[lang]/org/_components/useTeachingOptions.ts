'use client';

import { useEffect, useState } from 'react';
import { useT } from '@/hooks/useT';
import type { TeachingPage } from '@/lib/teaching-saas-api';
import { teachingErrorMessage } from './OrgUi';

type LoadPage<T> = (page: number) => Promise<TeachingPage<T>>;

// Never present part of a class as the full roster, including while switching classes.
export function useTeachingOptions<T>(load: LoadPage<T> | null) {
  const t = useT();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ load: LoadPage<T>; items?: T[]; error?: string }>();
  useEffect(() => {
    if (!load) return;
    let active = true;
    async function read(fetchPage: LoadPage<T>) {
      const items: T[] = [];
      for (let page = 1; active; page++) {
        const data = await fetchPage(page);
        if (!active) return;
        items.push(...data.items);
        if (items.length >= data.total) break;
        if (!data.items.length) throw new Error('Incomplete selection options');
      }
      if (active) setResult({ load: fetchPage, items });
    }
    void read(load).catch(reason => {
      if (active) setResult({ load, error: teachingErrorMessage(reason, t) });
    });
    return () => { active = false; };
  }, [load, attempt, t]);
  const current = result?.load === load ? result : undefined;
  return {
    items: current?.items, error: current?.error, loading: !!load && !current,
    reload() { setResult(undefined); setAttempt(n => n + 1); },
  };
}
