import { cubingRoundMeta, cubingUser, type CubingRound } from '@cuberoot/shared/cubing-live';
import { cubingHttp, fetchCubingJson, type fetchCubingLiveRound, fetchCubingCompetitors } from './cubing_source.js';

interface Competition {
  id: number; name: string; type: string;
  events: { eventId: string; roundCount: number; dualRounds?: boolean }[];
}

export async function fetchCubingMeta(slug: string) {
  // Confirm existence before requesting dependent resources (a cached 404 stops here).
  const competition = await fetchCubingJson<Competition>(slug);
  const rounds = await fetchCubingJson<CubingRound[]>(slug, '/live/rounds').catch(error => {
    // Upcoming competitions expose their roster before live results are enabled.
    if (error?.status === 404) return [];
    throw error;
  });
  if (!Number.isSafeInteger(competition.id) || competition.id <= 0 || !competition.name
    || !Array.isArray(competition.events) || !Array.isArray(rounds)) throw new Error('Invalid cubing.com competition');
  const events = competition.events.map(event => ({
    i: event.eventId, name: event.eventId, dual: event.dualRounds === true,
    rs: rounds.filter(round => round.eventId === event.eventId)
      .sort((a, b) => a.roundNumber - b.roundNumber)
      .map(round => {
        if (round.competitionId !== competition.id) throw new Error('Mismatched cubing.com competition');
        return cubingRoundMeta(round, round.roundNumber === event.roundCount ? 'f' : String(round.roundNumber));
      }),
  }));
  return { compId: competition.id, name: competition.name, type: competition.type, events, slug };
}

export async function collectCubingResults(slug: string, events: { rs: { i: string; e: string; s?: number; liveId?: string }[] }[],
  onProgress?: (progress: { step: 'cubing.results'; done: number; total: number }) => void) {
  const users: Record<string, ReturnType<typeof cubingUser> & { eventIds?: string[] }> = {};
  const resultsByRound: Record<string, Awaited<ReturnType<typeof fetchCubingLiveRound>>['results']> = {};
  const membersByFilter = { females: [] as number[], children: [] as number[], newcomers: [] as number[] };
  const rounds = events.flatMap(event => event.rs);
  // Read live rounds first. Even pending rounds can already contain attempts.
  // Refill each free slot without waiting for an unrelated slow round.
  const order = rounds.map((_, i) => i).sort((a, b) => Number(rounds[b].s === 2) - Number(rounds[a].s === 2));
  const snapshots: Awaited<ReturnType<typeof cubingHttp.collectRound>>[] = [];
  let next = 0, done = 0;
  let stopped = false;
  async function worker() {
    while (!stopped && next < order.length) {
      const index = order[next++];
      const round = rounds[index];
      try {
        snapshots[index] = await cubingHttp.collectRound(slug, round.e, Number(round.liveId), round.i);
      } catch (error) {
        stopped = true;
        throw error;
      }
      if (stopped) return;
      try { onProgress?.({ step: 'cubing.results', done: ++done, total: rounds.length }); } catch { /* UI progress is optional. */ }
    }
  }
  await Promise.all(Array.from({ length: Math.min(3, rounds.length) }, worker));
  // The public roster supplies gender and registrations, including entrants without results.
  // It does not expose age: never infer children's membership from a podium's top three.
  let roster: Awaited<ReturnType<typeof fetchCubingCompetitors>> | undefined;
  let rosterError: unknown;
  try {
    roster = await fetchCubingCompetitors(slug);
  } catch (error) {
    rosterError = error;
  }
  // Take the latest validated results after all reads, in schedule order.
  for (const [index, current] of snapshots.entries()) {
    const snapshot = current();
    Object.assign(users, snapshot.users);
    const round = Object.assign(rounds[index], snapshot.round);
    resultsByRound[`${round.e}:${round.i}`] = snapshot.results;
  }
  if (roster) Object.assign(users, roster);
  else {
    if (!Object.keys(users).length) throw rosterError;
    console.warn('[cubing-live] public roster unavailable:', (rosterError as Error).message);
  }
  for (const user of Object.values(users)) {
    if (user.gender === 'f') membersByFilter.females.push(user.number);
    if (!user.wcaid) membersByFilter.newcomers.push(user.number);
  }
  return { users, resultsByRound, membersByFilter };
}
