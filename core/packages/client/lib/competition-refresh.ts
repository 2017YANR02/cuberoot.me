import { competitionFetch, CompetitionVerificationRequired } from './competition-access';

export interface CompetitionTiming {
  firstRoundAt?: number;
  startDate?: string;
  endDate?: string;
  stale?: boolean;
}

/** Dates without a venue zone must cover every possible local competition day. */
export function competitionWindow(timing: CompetitionTiming, now: number) {
  const start = timing.firstRoundAt || Date.parse(timing.startDate ?? '') - 14 * 3600_000;
  const end = Date.parse(timing.endDate ?? '') + 36 * 3600_000;
  return {
    upcoming: now < start,
    past: now >= end,
    wakeAt: now < start ? start : now < end ? end : undefined,
  };
}

export function retryDelayMs(value: string | null | undefined): number {
  if (!value) return 0;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  return Math.max(0, (Date.parse(value) || 0) - Date.now());
}

export class CompetitionReadError extends Error {
  constructor(readonly status: number, readonly code: string, readonly retryMs: number) {
    super(code || 'HTTP ' + status);
  }
}

/** A server cooldown still applies after the visitor changes rounds or a snapshot replaces the current one. */
export function isCompetitionThrottle(error: unknown) {
  return error instanceof CompetitionReadError && (error.retryMs > 0 || error.status === 429);
}

export async function readCompetitionJson<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await competitionFetch(path, { signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)]) });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new CompetitionReadError(response.status, body?.code ?? '', retryDelayMs(response.headers?.get('retry-after')));
  }
  return response.json();
}

/** Access denials and exhausted visitor budgets need user action. Never switch transports to retry them. */
export function competitionRetryMs(error: unknown, failures: number): number | null {
  if (error instanceof CompetitionVerificationRequired) return null;
  if (error instanceof CompetitionReadError) {
    if (error.code === 'competition_session_limited' || [400, 401, 403, 404].includes(error.status)) return null;
    return Math.max(error.retryMs, Math.min(120_000, 15_000 * 2 ** failures));
  }
  return Math.min(120_000, 15_000 * 2 ** failures);
}

export interface CompetitionSnapshot extends CompetitionTiming {
  slug: string;
  source?: string;
  fetchedAt: number;
  partial?: boolean;
  latestRoundAt?: number;
}

/** Protect an already rendered round against a slower full-snapshot response. */
export function acceptCompetitionSnapshot<T extends CompetitionSnapshot>(current: T | null, next: T): T {
  if (!current) return next;
  if (next.slug !== current.slug || (!current.partial && next.partial)) return current;
  if (current.source === next.source && next.fetchedAt < Math.max(current.fetchedAt, current.latestRoundAt ?? 0)) return current;
  return next;
}

/** A status read must not download another roster. Older APIs may still return the complete snapshot. */
export async function readChangedCompetition<T extends CompetitionSnapshot>(
  path: string, previous: CompetitionSnapshot, hasResults: boolean, signal: AbortSignal, requestedSource?: string,
  onStale?: () => void,
): Promise<T | null> {
  const status = await readCompetitionJson<T & { hasResults?: boolean; resultsByRound?: Record<string, unknown[]> }>(
    path + '&only=status', signal,
  );
  if (signal.aborted || status.slug !== previous.slug || status.fetchedAt < previous.fetchedAt
    || (requestedSource && status.source !== requestedSource)) return null;
  if (status.stale) { onStale?.(); return null; }
  const complete = !!status.resultsByRound;
  const nextHasResults = complete
    ? Object.values(status.resultsByRound!).some(rows => rows.length > 0)
    : status.hasResults;
  if (hasResults && !nextHasResults) return null;
  if (!previous.stale && (!nextHasResults || (status.fetchedAt === previous.fetchedAt && previous.source === status.source))) return null;
  const next = complete ? status : await readCompetitionJson<T>(path, signal);
  if (signal.aborted || (requestedSource && next.source !== requestedSource)) return null;
  return next.slug === previous.slug && !next.stale && !next.partial && next.fetchedAt >= status.fetchedAt ? next : null;
}
