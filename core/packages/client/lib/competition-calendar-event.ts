import { syncCalendarCompetitions, type CompetitionEventRef } from './calendar-api';
import type { CompetitionCalendarInput } from '@cuberoot/shared/calendar';
export { competitionCalendarRange, type CompetitionCalendarInput } from '@cuberoot/shared/calendar';

const pending = new Map<string, Promise<CompetitionEventRef>>();

/** Coalesce local clicks; the server atomically deduplicates across sources and devices. */
export function addCompetitionToCalendar(owner: string, input: CompetitionCalendarInput): Promise<CompetitionEventRef> {
  const key = `competition-calendar:${owner}:${input.id}`;
  const existing = pending.get(key);
  if (existing) return existing;
  const add = async () => {
    const event = await syncCalendarCompetitions([input], true, owner);
    if (!event) throw new Error('Calendar event unavailable');
    return event;
  };
  const result = (typeof navigator !== 'undefined' && navigator.locks
    ? navigator.locks.request(key, add) : add()).finally(() => pending.delete(key));
  pending.set(key, result);
  return result;
}
