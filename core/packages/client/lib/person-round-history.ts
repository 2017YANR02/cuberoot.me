import { fetchWcaPersonCompetitions, fetchWcaPersonLiveResults, fetchWcaPersonResults } from './wca-person-api';
import { mergePersonLive } from './person-live-merge';

export async function personRoundHistory(id: string) {
  const [official, comps, live] = await Promise.all([
    fetchWcaPersonResults(id).catch(() => []),
    fetchWcaPersonCompetitions(id).catch(() => []),
    fetchWcaPersonLiveResults(id).catch(() => null),
  ]);
  return mergePersonLive(official, comps, live?.results ?? [], live?.comps ?? []);
}
