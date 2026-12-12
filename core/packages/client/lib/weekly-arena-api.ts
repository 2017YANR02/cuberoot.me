import type {
  WeeklyArenaActiveAttempt, WeeklyArenaAttempt, WeeklyArenaDnf, WeeklyArenaMe,
  WeeklyArenaMeta, WeeklyArenaResult, WeeklyArenaRow, WeeklyArenaSeason,
} from '@cuberoot/shared/weekly-arena';
import { apiUrl, competitionApiUrl } from '@/lib/api-base';
import { authHeaders, handleApi } from '@/lib/admin-api';
import { sessionFetch } from '@/lib/session-fetch';
import type { CompetitionReplay, CompetitionTelemetryReport } from '@/lib/online-competition-api';

export type WeeklyArenaScope = { project: string; country?: string; region?: string; continent?: string };
export type WeeklyArenaLeaderboard = { season: WeeklyArenaSeason; rows: WeeklyArenaRow[]; totalQualified: number };
export type WeeklyArenaDetails = { entry: Omit<WeeklyArenaRow, 'rank'>; top20Attempts: WeeklyArenaAttempt[] };

const base = '/v1/competitions/weekly';
const weekPath = (week: string) => `${base}/${encodeURIComponent(week)}`;

function params(scope: WeeklyArenaScope, pagination?: { limit: number; offset: number }) {
  const query = new URLSearchParams({ v: '2', project: scope.project });
  if (scope.country) query.set('country', scope.country);
  if (scope.region) query.set('region', scope.region);
  if (scope.continent) query.set('continent', scope.continent);
  if (pagination) {
    query.set('limit', String(pagination.limit));
    query.set('offset', String(pagination.offset));
  }
  return query;
}

function getPublic<T>(path: string, signal?: AbortSignal) {
  return fetch(apiUrl(path), { credentials: 'omit', signal }).then(handleApi<T>);
}

async function getPrivate<T>(path: string, signal?: AbortSignal) {
  return handleApi<T>(await sessionFetch(apiUrl(path), { headers: authHeaders(false), cache: 'no-store', signal }));
}

async function post<T>(week: string, segment: string, scope: WeeklyArenaScope, body: Record<string, unknown>, key?: string) {
  return handleApi<T>(await sessionFetch(competitionApiUrl(`${weekPath(week)}${segment}?${params(scope)}`, 'POST'), {
    method: 'POST', headers: { ...authHeaders(), 'Idempotency-Key': key ?? crypto.randomUUID() },
    cache: 'no-store', body: JSON.stringify(body),
  }));
}

export const getWeeklyArenaMeta = (signal?: AbortSignal) => getPublic<WeeklyArenaMeta>(`${base}/meta?v=1`, signal);
export const getWeeklyArenaLeaderboard = (week: string, scope: WeeklyArenaScope, limit = 50, offset = 0, signal?: AbortSignal) =>
  getPublic<WeeklyArenaLeaderboard>(`${weekPath(week)}/leaderboard?${params(scope, { limit, offset })}`, signal);
export const getWeeklyArenaMe = (week: string, scope: WeeklyArenaScope, signal?: AbortSignal) =>
  getPrivate<WeeklyArenaMe>(`${weekPath(week)}/me?${params(scope)}`, signal);
export const getWeeklyArenaDetails = (week: string, entryId: string, signal?: AbortSignal) =>
  getPublic<WeeklyArenaDetails>(`${weekPath(week)}/entries/${encodeURIComponent(entryId)}?v=1`, signal);
export const getWeeklyArenaReplay = (week: string, attemptId: string, own: boolean, signal?: AbortSignal) => {
  const path = `${weekPath(week)}${own ? '/me' : ''}/attempts/${encodeURIComponent(attemptId)}/replay?v=1`;
  return own ? getPrivate<CompetitionReplay>(path, signal) : getPublic<CompetitionReplay>(path, signal);
};
export const nextWeeklyArenaAttempt = (week: string, scope: WeeklyArenaScope, key: string) =>
  post<{ activeAttempt: WeeklyArenaActiveAttempt; serverNow: string }>(week, '/attempts/next', scope, {}, key);
export const syncWeeklyArenaLocation = (week: string, scope: WeeklyArenaScope) =>
  post<WeeklyArenaMe>(week, '/sync-location', scope, {});
export const startWeeklyArenaDevice = (week: string, scope: WeeklyArenaScope, id: string, body: {
  serverIssuedAt: string; scramble: string; startFacelets: string;
}, key: string) =>
  post<{ status: 'started'; runId: string } | (WeeklyArenaResult & { status: 'DNF' })>(week, `/attempts/${id}/telemetry/start`, scope, body, key);
export const setWeeklyArenaPhase = (week: string, scope: WeeklyArenaScope, id: string, phase: string, key?: string, inspectionMs?: number, reason?: Extract<WeeklyArenaDnf, 'scramble_timeout' | 'solve_timeout'>) =>
  post<{ activeAttempt: WeeklyArenaActiveAttempt } | WeeklyArenaResult>(week, `/attempts/${id}/phase`, scope, { phase, inspectionMs, reason }, key);
export const submitWeeklyArenaDevice = (week: string, scope: WeeklyArenaScope, id: string, body: CompetitionTelemetryReport, key: string) =>
  post<WeeklyArenaResult>(week, `/attempts/${id}/telemetry`, scope, { ...body, issueNext: true }, key);
export type WeeklyArenaReview = {
  id: string; week: string; project: string; name: string; attemptNumber: number;
  centiseconds: number; replay: CompetitionReplay | null;
};
export const getWeeklyArenaReviews = () => getPrivate<{ reviews: WeeklyArenaReview[] }>(`${base}/reviews`);
export async function ruleWeeklyArenaReview(id: string, decision: 'approve' | 'invalidate', note: string, key: string) {
  return handleApi<{ reviewed: boolean }>(await sessionFetch(competitionApiUrl(`${base}/reviews/${encodeURIComponent(id)}`, 'POST'), {
    method: 'POST', headers: { ...authHeaders(), 'Idempotency-Key': key }, cache: 'no-store',
    body: JSON.stringify({ decision, note }),
  }));
}
