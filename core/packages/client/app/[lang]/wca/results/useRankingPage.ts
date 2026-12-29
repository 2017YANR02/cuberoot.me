import { useWcaRetry } from '@/components/wca-stats/WcaLoadError';
import { useEffect, useState } from 'react';
import { apiUrl } from '@/lib/api-base';
import { userErrorMessage } from '@/lib/user-error';

// ---- 单项视图行 ----
interface ResultRow {
  resultId: string;
  rank: number; value: number; wcaId: string; name: string;
  countryId: string; iso2: string | null;
  compId: string; compName: string | null; compDate: string | null;
  attempts: number[];
  record: string | null;
}
interface PersonRow {
  rank: number; wcaId: string; name: string;
  value: number | null;
  countryId: string; iso2: string | null;
  compId: string | null; compName: string | null; compDate: string | null;
  attempts: number[];
}
type SingleData =
  | { mode: 'results'; rows: ResultRow[]; total: number }
  | { mode: 'persons'; rows: PersonRow[]; total: number };

// ---- 名次和视图行 ----
interface SorRow {
  rank: number;
  wcaId: string; name: string;
  countryId: string; iso2: string | null;
  eventsDone: number;
  totalWorldRank?: number;
  totalCountryRank?: number;
  subsetTotal?: number;
  ranks: number[];
  bestRank?: number | null;
  bestYear?: number | null;
  bestTotal?: number | null;
}
type Ranking = SingleData | { mode: 'sor'; rows: SorRow[]; total: number; events: string[] };
interface ResponseState {
  path: string;
  scope: string;
  ranking: Ranking | null;
  error: string | null;
}

export function useRankingPage(mode: Ranking['mode'] | null, params: URLSearchParams) {
  const [retryRevision, retry] = useWcaRetry();
  const query = new URLSearchParams(params);
  const event = query.get('event');
  const type = query.get('type');
  // Year-end snapshots only exist since 2003. Derive earlier standings from the actual attempts.
  const historical = mode === 'persons' && query.get('basis') === 'cumulative' && !query.has('q')
    && Number(query.get('year') ?? 2003) >= 2003;
  const endpoint = mode === 'sor' ? 'sum-of-ranks' : historical ? 'historical-ranks' : 'all-results';
  if (historical) query.delete('basis');
  else if (mode === 'persons') query.set('group', 'person');
  const path = mode ? `/v1/wca/${endpoint}?${query}` : null;
  // A same-table refresh may keep the old page visible. Never reuse it under a
  // different format, even on the first render before effect cleanup runs.
  for (const key of ['page', 'size', 'sort', 'dir']) query.delete(key);
  const scope = `${mode}?${query}`;
  const [response, setResponse] = useState<ResponseState | null>(null);
  const [pending, setPending] = useState(false);
  useEffect(() => {
    if (!path || !mode) return;
    const controller = new AbortController();
    setPending(true);
    fetch(apiUrl(path), { signal: controller.signal })
      .then(async r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const body = await r.json();
        if (controller.signal.aborted) return;
        if (body.type !== type || (mode !== 'sor' && body.event !== event) || !Array.isArray(body.rows)) {
          throw new Error('Unexpected ranking response');
        }
        setResponse({ path, scope, ranking: { ...body, mode }, error: null });
      })
      .catch(e => {
        if (controller.signal.aborted) return;
        const error = userErrorMessage(e, { zh: '成绩加载失败，请重试。', en: 'Could not load results.' });
        setResponse({ path, scope, ranking: null, error });
      })
      .finally(() => { if (!controller.signal.aborted) setPending(false); });
    return () => controller.abort();
  }, [mode, path, scope, event, type, retryRevision]);
  return {
    retry,
    ranking: response?.scope === scope ? response.ranking : null,
    loading: !!path && (pending || response?.path !== path),
    error: !pending && response?.path === path ? response.error : null,
  };
}
