import { fetchWcaPersonCompetitions, fetchWcaPersonLiveResults, fetchWcaPersonResults,
  type WcaResultRow, type WcaCompetition, type PersonLiveResultsResponse } from './wca-person-api';
import { mergePersonLive } from './person-live-merge';

export async function personRoundHistory(id: string, onFresh?: (history: ReturnType<typeof mergePersonLive>) => void) {
  let results: WcaResultRow[] | undefined;
  let comps: WcaCompetition[] | undefined;
  let live: PersonLiveResultsResponse | null | undefined;
  const publish = () => {
    if (onFresh && results && comps && live !== undefined) {
      onFresh(mergePersonLive(results, comps, live?.results ?? [], live?.comps ?? []));
    }
  };
  const [initialResults, initialComps, liveRows] = await Promise.all([
    fetchWcaPersonResults(id, onFresh && (fresh => { results = fresh; publish(); })).catch(() => []),
    fetchWcaPersonCompetitions(id, onFresh && (fresh => { comps = fresh; publish(); })).catch(() => []),
    fetchWcaPersonLiveResults(id).catch(() => null),
  ]);
  // A fast official refresh may already have beaten the live request.
  results ??= initialResults;
  comps ??= initialComps;
  live = liveRows;
  return mergePersonLive(results, comps, live?.results ?? [], live?.comps ?? []);
}
