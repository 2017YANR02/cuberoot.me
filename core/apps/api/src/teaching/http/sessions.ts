import type { Context } from 'hono';
import { isValidIsoDate } from '@cuberoot/shared/iso-date';
import { assertQueryKeys, paginationOf, idempotencyKeyOf, jsonBody } from './request.js';
import { parseSessionInput, parseAttendanceBatchInput, parseExpectedAttendance, parseSessionCancelInput } from '../validation/sessions.js';
import { sha256, stableJson } from '../encoding.js';
import { requiredTimestamp, uuidParam } from '../validation/common.js';
import { ATTENDANCE_BODY_BYTES } from '../constants.js';
import { TeachingApiException } from '../errors.js';
import type { TeachingRouteContext } from './context.js';

export function registerSessionsRoutes({ routes, repository, withActor }: TeachingRouteContext): void {
  const roster = (c: Context, slug: string, groupId: string | null) => withActor(c, async (actor, requestId) => {
    assertQueryKeys(c, groupId === null ? ['startsAt', 'after'] : ['startsAt']);
    const after = c.req.query('after');
    if (after !== undefined && c.req.queries('after')?.length !== 1) {
      throw new TeachingApiException('INVALID_INPUT', 400, 'Provide a single student cursor');
    }
    if (c.req.queries('startsAt')?.length !== 1) {
      throw new TeachingApiException('INVALID_INPUT', 400, 'Provide one session start time');
    }
    const startsAt = requiredTimestamp({ startsAt: c.req.query('startsAt') ?? null }, 'startsAt');
    return c.json(await repository.getSessionRoster(
      actor, slug, groupId === null ? null : uuidParam(groupId, 'groupId'), startsAt, requestId,
      after === undefined ? undefined : uuidParam(after, 'after'),
    ));
  });
  routes.get('/teaching/organizations/:orgSlug/groups/:groupId/session-roster', (c) =>
    roster(c, c.req.param('orgSlug'), c.req.param('groupId')));
  routes.get('/teaching/organizations/:orgSlug/session-roster', (c) =>
    roster(c, c.req.param('orgSlug'), null));

  routes.get('/teaching/organizations/:orgSlug/sessions', (c) => withActor(c, async (actor, requestId) => {
    const date = c.req.query('date');
    if (date !== undefined && (!isValidIsoDate(date) || c.req.queries('date')?.length !== 1)) {
      throw new TeachingApiException('INVALID_INPUT', 400, 'date must be a single YYYY-MM-DD calendar date');
    }
    const groupId = c.req.query('groupId');
    if (groupId !== undefined && c.req.queries('groupId')?.length !== 1) {
      throw new TeachingApiException('INVALID_INPUT', 400, 'groupId must be a single UUID');
    }
    const page = await repository.listSessions(
      actor, c.req.param('orgSlug'), paginationOf(c), requestId, date,
      groupId === undefined ? undefined : uuidParam(groupId, 'groupId'),
    );
    // Older servers ignore groupId on POST. Advertise support even for an empty schedule.
    return c.json({ sessions: page.items, total: page.total, page: page.page, pageSize: page.pageSize, supportsGroupScheduling: true });
  }));

  routes.post('/teaching/organizations/:orgSlug/sessions', (c) => withActor(c, async (actor, requestId) => {
    const key = idempotencyKeyOf(c);
    const body = await jsonBody(c, ATTENDANCE_BODY_BYTES);
    const result = await repository.createSession(
      actor, c.req.param('orgSlug'), parseSessionInput(body.value), key, sha256(body.raw), requestId,
    );
    return c.json(result.body, result.status);
  }));

  routes.get('/teaching/organizations/:orgSlug/sessions/:sessionId', (c) => withActor(c, async (actor, requestId) => {
    const session = await repository.getSession(
      actor, c.req.param('orgSlug'), uuidParam(c.req.param('sessionId'), 'sessionId'), requestId,
    );
    return c.json({ session });
  }));

  routes.post('/teaching/organizations/:orgSlug/sessions/:sessionId/attendance/batch', (c) => withActor(c, async (actor, requestId) => {
    const key = idempotencyKeyOf(c);
    const body = await jsonBody(c, ATTENDANCE_BODY_BYTES);
    const result = await repository.saveAttendanceBatch(
      actor, c.req.param('orgSlug'), uuidParam(c.req.param('sessionId'), 'sessionId'),
      parseAttendanceBatchInput(body.value), key, sha256(body.raw), requestId,
    );
    return c.json(result.body, result.status);
  }));

  routes.post('/teaching/organizations/:orgSlug/sessions/:sessionId/complete', (c) => withActor(c, async (actor, requestId) => {
    const key = idempotencyKeyOf(c);
    const body = await jsonBody(c, ATTENDANCE_BODY_BYTES);
    const result = await repository.completeSession(
      actor, c.req.param('orgSlug'), uuidParam(c.req.param('sessionId'), 'sessionId'),
      key, sha256(body.raw), requestId, parseExpectedAttendance(body.value),
    );
    return c.json(result.body, result.status);
  }));

  routes.post('/teaching/organizations/:orgSlug/sessions/:sessionId/cancel', (c) => withActor(c, async (actor, requestId) => {
    const sessionId = uuidParam(c.req.param('sessionId'), 'sessionId');
    const body = await jsonBody(c, 4_096);
    const input = parseSessionCancelInput(body.value);
    const result = await repository.cancelSession(
      actor, c.req.param('orgSlug'), sessionId, input, idempotencyKeyOf(c),
      sha256(stableJson({ sessionId, input })), requestId,
    );
    return c.json(result.body, result.status);
  }));

}
