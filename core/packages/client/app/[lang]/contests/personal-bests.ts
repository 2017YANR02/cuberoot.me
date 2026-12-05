import type { ContestEvent, ContestResult } from '@/lib/contests-api';

export function personalBests(events: ContestEvent[], results: ContestResult[]) {
  const groups = new Map<string, ContestResult[]>();
  for (const row of results) {
    const group = groups.get(row.eventId);
    if (group) group.push(row);
    else groups.set(row.eventId, [row]);
  }
  return events.flatMap(event => {
    let single: ContestResult | undefined;
    let average: ContestResult | undefined;
    // RecordRanks ranks Ao5 for Bo5/Ao5 events and Mo3 for the other formats.
    const attempts = ['5', 'a'].includes(event.defaultRoundFormat ?? '') ? 5 : 3;
    for (const row of groups.get(event.eventId) ?? []) {
      if (row.best > 0 && (!single || row.best < single.best || (row.best === single.best && row.date < single.date))) single = row;
      if (event.defaultRoundFormat && row.attemptsText.length === attempts && row.average > 0 &&
          (!average || row.average < average.average || (row.average === average.average && row.date < average.date))) average = row;
    }
    return single || average ? [{ event, single, average }] : [];
  });
}
