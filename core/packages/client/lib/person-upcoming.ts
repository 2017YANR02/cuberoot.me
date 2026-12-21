import { statsUrl } from './stats-base';
import { loadPersonRegistrations } from '@cuberoot/shared/wca-person';
import type { Comp } from './comp-search';

/** Registration indexes can lag behind the calendar; retain only ongoing/future competitions. */
export function selectPersonUpcomingCompetitions(
  competitionIds: readonly string[],
  competitions: readonly Comp[],
  todayIso: string,
): Comp[] {
  const wantedIds = new Set(competitionIds);
  return competitions
    .filter((competition) => wantedIds.has(competition.id)
      && (competition.end_date || competition.start_date) >= todayIso)
    .sort((a, b) => a.start_date.localeCompare(b.start_date) || a.id.localeCompare(b.id));
}

/** 与比赛中心一致：静态报名索引先命中，WCA upcoming API 再补全。 */
export async function fetchPersonUpcomingCompetitionIds(wcaId: string): Promise<string[]> {
  return (await fetchPersonUpcomingCompetitions(wcaId)).ids;
}

export function fetchPersonUpcomingCompetitions(wcaId: string) {
  return loadPersonRegistrations(wcaId, statsUrl);
}
