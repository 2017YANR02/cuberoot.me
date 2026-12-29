import { useEffect, useState } from 'react';
import { statsUrl } from '@/lib/stats-base';
import { userErrorMessage } from '@/lib/user-error';
import type { WbDataset } from './types';

const URL = '/stats/world_bests.json';

export function useWbData() {
  const [data, setData] = useState<WbDataset | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch(statsUrl(URL))
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((j: WbDataset) => { if (!cancelled) setData(j); })
      .catch((e) => { if (!cancelled) setError(userErrorMessage(e, { zh: '世界最佳纪录加载失败，请重试。', en: 'Could not load world bests.' })); });
    return () => { cancelled = true; };
  }, [attempt]);

  function retry() {
    setError(null);
    setAttempt(value => value + 1);
  }
  return { data, error, retry };
}
