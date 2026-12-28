// Registrations describe the whole competition. Live rows can arrive one at
// a time and also include late entrants missing from the registration feed.
export function buildPsychRoster(data: {
  users: Record<string, { number: number; eventIds?: string[] }>;
  events: { i: string; rs: { i: string }[] }[];
  resultsByRound: Record<string, { n: number }[]>;
}) {
  const entrants = new Map<string, Set<number>>();
  const userEvents = new Map<number, string[]>();
  for (const event of data.events) entrants.set(event.i, new Set());
  for (const user of Object.values(data.users)) {
    for (const id of user.eventIds ?? []) entrants.get(id)?.add(user.number);
  }
  for (const event of data.events) {
    const numbers = entrants.get(event.i)!;
    for (const round of event.rs) {
      for (const row of data.resultsByRound[`${event.i}:${round.i}`] ?? []) {
        if (data.users[String(row.n)]) numbers.add(row.n);
      }
    }
    for (const n of numbers) {
      if (!userEvents.has(n)) userEvents.set(n, []);
      userEvents.get(n)!.push(event.i);
    }
  }
  return { entrants, userEvents };
}

export function sumPsychRanks(n: number, perEvent: ReadonlyMap<number, number>[]) {
  let total = 0;
  let done = 0;
  const ranks = perEvent.map(rankOf => {
    const place = rankOf.get(n);
    const rank = place ?? rankOf.size + 1;
    total += rank;
    if (place != null) done++;
    return { rank, missing: place == null };
  });
  return { total, done, ranks };
}
