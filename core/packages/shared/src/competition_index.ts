export interface CompetitionIndexRow {
  id: string;
}

/** A generated competition index is an asserted contract, not best-effort UI data. */
export class CompetitionIndexContractError extends Error {
  override name = 'CompetitionIndexContractError';
}

export function assertUniqueCompetitionIndex<T extends CompetitionIndexRow>(
  rows: readonly T[],
  source: string,
): void {
  const ids = new Set<string>();
  for (const row of rows) {
    const id = typeof row?.id === 'string' ? row.id.trim() : '';
    if (!id) {
      throw new CompetitionIndexContractError(`${source} contains an invalid competition id`);
    }
    if (ids.has(id)) {
      throw new CompetitionIndexContractError(
        `${source} contains duplicate competition id: ${id}`,
      );
    }
    ids.add(id);
  }
}

type Counts = Record<string, number>;

export interface PendingCompetitionDetails {
  planned_rounds?: Counts;
  registered?: number;
  registered_by_event?: Counts;
}

/** Keep plans and registrations separate from counts derived from results. */
export function pendingCompetitionDetails(
  history: PendingCompetitionDetails & { events?: string[] },
  upcoming?: { events?: string[]; rounds?: Counts; event_regs?: Counts; registered?: number },
  schedule: Counts = {},
) {
  const planned = { ...history.planned_rounds };
  const events = new Set([...(history.events ?? []), ...(upcoming?.events ?? []), ...Object.keys(planned)]);
  for (const source of [schedule, upcoming?.rounds ?? {}]) {
    for (const [event, count] of Object.entries(source)) {
      events.add(event);
      if (count > 0) planned[event] = count;
    }
  }
  const registrations = { ...history.registered_by_event, ...upcoming?.event_regs };
  const registered = upcoming?.registered || history.registered;
  return {
    events: [...events],
    ...(registered && registered > 0 ? { registered } : {}),
    ...(Object.keys(planned).length ? { planned_rounds: planned } : {}),
    ...(Object.keys(registrations).length ? { registered_by_event: registrations } : {}),
  };
}

/**
 * Merge two independently generated indexes. Duplicates inside either source
 * are upstream bugs; overlap between past/upcoming is expected and upcoming
 * wins by default. Consumers with result data can resolve overlap per field.
 */
export function mergeCompetitionIndexes<T extends CompetitionIndexRow>(
  past: readonly T[],
  upcoming: readonly T[],
  sources: { past: string; upcoming: string; overlap?: (past: T, upcoming: T) => T } = {
    past: 'past competition index',
    upcoming: 'upcoming competition index',
  },
): T[] {
  assertUniqueCompetitionIndex(past, sources.past);
  assertUniqueCompetitionIndex(upcoming, sources.upcoming);
  const merged = new Map<string, T>();
  for (const competition of past) merged.set(competition.id, competition);
  for (const competition of upcoming) {
    const history = merged.get(competition.id);
    merged.set(competition.id, history && sources.overlap ? sources.overlap(history, competition) : competition);
  }
  return [...merged.values()];
}

export const CANCELLED_BUFFER_DAYS = 60;

export function defaultCancelledCutoffIso(now = Date.now()): string {
  const d = new Date(now);
  d.setUTCDate(d.getUTCDate() - CANCELLED_BUFFER_DAYS);
  return d.toISOString().slice(0, 10);
}

/** Historical heuristic only. A missing event list is unknown, not evidence of cancellation. */
export function isCancelledComp(
  c: { end_date?: string; start_date: string; events?: string[] },
  cutoffIso: string = defaultCancelledCutoffIso(),
): boolean {
  const endIso = c.end_date || c.start_date;
  return !!endIso && endIso < cutoffIso && c.events?.length === 0;
}
