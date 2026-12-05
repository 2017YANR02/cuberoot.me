import { apiUrl } from './api-base';

export interface ContestEvent {
  participants?: number;
  eventId: string; name: string; format: 'time' | 'time-3d' | 'number' | 'multi';
  category: { categoryId: string; name: string; videoBased: boolean };
  defaultRoundFormat?: 'a' | 'm' | '1' | '2' | '3' | '5';
  description?: string | null; rule?: string | null;
}
export interface ContestPerson { id: number; name: string; localizedName: string | null; regionCode: string; wcaId: string | null }
export interface ContestSummary {
  competitionId: string; shortName: string; regionCode: string; type: string;
  startDate?: string; endDate?: string; city?: string; participants?: number;
}
export interface ContestResult {
  id?: number; rankingId?: string; ranking?: number; type?: 'single' | 'average' | 'single-and-avg';
  eventId: string; date: string; personIds?: number[]; persons?: ContestPerson[];
  recordCategory?: 'competitions' | 'meetups' | 'online'; regionalSingleRecord?: string | null; regionalAverageRecord?: string | null;
  best: number; average: number; result?: number; resultText?: string; bestText?: string; averageText?: string;
  attemptsText: string[]; memoText?: (string | null)[]; roundId?: number;
  contest?: ContestSummary; competitionId?: string; videoLink?: string | null; discussionLink?: string | null;
}
export interface ContestCatalog { events: ContestEvent[]; regions: { code: string; name: string; type: string }[] }
export interface ContestDetail {
  contest: ContestSummary & { name: string; state: string; venue?: string; address?: string; description?: string; contact?: string; organizerIds: number[]; schedule?: unknown };
  events: ContestEvent[]; persons: ContestPerson[]; results: ContestResult[];
  rounds: { id: number; eventId: string; roundNumber: number; roundTypeId: string; format: string; timeLimitCentiseconds?: number; cutoffAttemptResult?: number }[];
}
export interface RankedContestBest { text: string; worldRank: number }
export interface ContestPersonBests { eventId: string; single: RankedContestBest | null; average: RankedContestBest | null }
export interface ContestPersonDetail { person: ContestPerson; persons: ContestPerson[]; contests: ContestSummary[]; results: ContestResult[]; hasMore: boolean }

export class ContestsError extends Error { constructor(public status: number) { super('Contests request failed'); } }
export async function getContestsData<T>(params: Record<string, string | number | undefined>, signal: AbortSignal): Promise<T> {
  const query = new URLSearchParams({ v: '1' });
  for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== '') query.set(key, String(value));
  const response = await fetch(apiUrl(`/v1/contests?${query}`), { signal });
  if (!response.ok) throw new ContestsError(response.status);
  return (await response.json()).data;
}

/** Keep every public detail/filter shareable without high-cardinality SSG routes. */
export function contestsHref(params: Record<string, string | number | undefined> = {}): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== '') query.set(key, String(value));
  let path = '/contests';
  if (params.view === 'person' && params.id) {
    path += '/persons/' + encodeURIComponent(String(params.id));
    query.delete('view');
    query.delete('id');
  }
  return `${path}${query.size ? `?${query}` : ''}`;
}

/** A career summary must include results older than the adapter's 100-row page. */
export async function getContestCareer(params: Record<string, string | number | undefined>, signal: AbortSignal): Promise<ContestPersonDetail> {
  const first = await getContestsData<ContestPersonDetail>({ ...params, offset: 0 }, signal);
  if (!first.hasMore) return first;
  const people = new Map(first.persons.map(p => [p.id, p]));
  const contests = new Map(first.contests.map(c => [c.competitionId, c]));
  const results = new Map(first.results.map(r => [r.id, r]));
  let page = first;
  let offset = 0;
  while (page.hasMore) {
    if (!page.results.length) throw new Error('Empty intermediate Contests page');
    offset += page.results.length;
    page = await getContestsData<ContestPersonDetail>({ ...params, offset }, signal);
    for (const person of page.persons) people.set(person.id, person);
    for (const contest of page.contests) contests.set(contest.competitionId, contest);
    for (const result of page.results) results.set(result.id, result);
  }
  return { person: first.person, persons: [...people.values()], contests: [...contests.values()], results: [...results.values()], hasMore: false };
}
