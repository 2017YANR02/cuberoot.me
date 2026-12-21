import { paginationOf, idempotencyKeyOf, jsonBody } from './request.js';
import { parseGroupInput, parseStudentGroupMembershipInput, teacherAssignmentTargetOf, parseGroupLeadInput } from '../validation/organizations.js';
import { sha256 } from '../encoding.js';
import { assertOnlyKeys, optionalString, requiredTimestamp, requiredUuid, uuidParam } from '../validation/common.js';
import { TeachingApiException } from '../errors.js';
import type { TeachingRouteContext } from './context.js';

export function registerGroupsRoutes({ routes, repository, withActor }: TeachingRouteContext): void {
  routes.get('/teaching/organizations/:orgSlug/groups', (c) => withActor(c, async (actor, requestId) => {
    const campus = c.req.query('campusId');
    if (campus !== undefined && c.req.queries('campusId')?.length !== 1) {
      throw new TeachingApiException('INVALID_INPUT', 400, 'campusId must be a single UUID');
    }
    const page = await repository.listGroups(actor, c.req.param('orgSlug'), paginationOf(c), requestId,
      campus === undefined ? undefined : uuidParam(campus, 'campusId'));
    return c.json({ groups: page.items, total: page.total, page: page.page, pageSize: page.pageSize });
  }));

  routes.post('/teaching/organizations/:orgSlug/groups', (c) => withActor(c, async (actor, requestId) => {
    const key = idempotencyKeyOf(c);
    const body = await jsonBody(c);
    const result = await repository.createGroup(
      actor, c.req.param('orgSlug'), parseGroupInput(body.value, actor.userId), key, sha256(body.raw), requestId,
    );
    return c.json(result.body, result.status);
  }));

  routes.get('/teaching/organizations/:orgSlug/groups/:groupId', (c) => withActor(c, async (actor, requestId) => {
    const group = await repository.getGroup(
      actor, c.req.param('orgSlug'), uuidParam(c.req.param('groupId'), 'groupId'), requestId,
    );
    return c.json({ group });
  }));

  routes.post('/teaching/organizations/:orgSlug/groups/:groupId/lead', (c) => withActor(c, async (actor, requestId) => {
    const groupId = uuidParam(c.req.param('groupId'), 'groupId');
    const key = idempotencyKeyOf(c);
    const body = await jsonBody(c, 65536);
    const result = await repository.setGroupLead(
      actor, c.req.param('orgSlug'), groupId, parseGroupLeadInput(body.value),
      key, sha256(groupId + ':' + body.raw), requestId,
    );
    return c.json(result.body, result.status);
  }));

  routes.post('/teaching/organizations/:orgSlug/groups/:groupId/campus', (c) => withActor(c, async (actor, requestId) => {
    const groupId = uuidParam(c.req.param('groupId'), 'groupId');
    const key = idempotencyKeyOf(c);
    const body = await jsonBody(c, 65536);
    assertOnlyKeys(body.value, ['campusId', 'teacherUserId', 'expectedAssignmentIds'], 'group campus');
    const { teacherUserId, expectedAssignmentIds } = body.value;
    const result = await repository.setGroupCampus(
      actor, c.req.param('orgSlug'), groupId, {
        campusId: requiredUuid(body.value, 'campusId'),
        ...parseGroupLeadInput({ teacherUserId, expectedAssignmentIds }),
      },
      key, sha256(groupId + ':' + body.raw), requestId,
    );
    return c.json(result.body, result.status);
  }));

  routes.post('/teaching/organizations/:orgSlug/groups/:groupId/archive', (c) => withActor(c, async (actor, requestId) => {
    const key = idempotencyKeyOf(c);
    const body = await jsonBody(c);
    if (Object.keys(body.value).length) {
      throw new TeachingApiException('INVALID_INPUT', 400, 'Group archive body must be empty');
    }
    const result = await repository.archiveGroup(
      actor, c.req.param('orgSlug'), uuidParam(c.req.param('groupId'), 'groupId'),
      key, sha256(c.req.param('groupId') + ':' + body.raw), requestId,
    );
    return c.json(result.body, result.status);
  }));

  routes.get('/teaching/organizations/:orgSlug/groups/:groupId/students', (c) => withActor(c, async (actor, requestId) => {
    const q = optionalString({ q: c.req.query('q')?.trim() || null }, 'q', 120);
    const at = c.req.query('at');
    const current = c.req.query('current');
    if (['q', 'at', 'current'].some(key => (c.req.queries(key)?.length ?? 0) > 1)
        || (current !== undefined && (current !== '1' || at !== undefined))) {
      throw new TeachingApiException('INVALID_INPUT', 400, 'Use single filters and choose either current=1 or at');
    }
    const page = await repository.listGroupStudents(
      actor, c.req.param('orgSlug'), uuidParam(c.req.param('groupId'), 'groupId'), {
        ...paginationOf(c), ...(q && { q }), ...(current && { current: true }),
        ...(at !== undefined && { at: requiredTimestamp({ at }, 'at') }),
      }, requestId,
    );
    return c.json({ memberships: page.items, total: page.total, page: page.page, pageSize: page.pageSize });
  }));

  routes.post('/teaching/organizations/:orgSlug/groups/:groupId/students', (c) => withActor(c, async (actor, requestId) => {
    const key = idempotencyKeyOf(c);
    const body = await jsonBody(c);
    const result = await repository.createStudentGroupMembership(
      actor, c.req.param('orgSlug'), uuidParam(c.req.param('groupId'), 'groupId'),
      parseStudentGroupMembershipInput(body.value), key, sha256(c.req.param('groupId') + ':' + body.raw), requestId,
    );
    return c.json(result.body, result.status);
  }));

  routes.post('/teaching/organizations/:orgSlug/student-group-memberships/:membershipId/revoke', (c) => withActor(c, async (actor, requestId) => {
    const key = idempotencyKeyOf(c);
    const body = await jsonBody(c);
    if (Object.keys(body.value).length) {
      throw new TeachingApiException('INVALID_INPUT', 400, 'Membership revoke body must be empty');
    }
    const result = await repository.revokeStudentGroupMembership(
      actor, c.req.param('orgSlug'), uuidParam(c.req.param('membershipId'), 'membershipId'),
      key, sha256(c.req.param('membershipId') + ':' + body.raw), requestId,
    );
    return c.json(result.body, result.status);
  }));

  routes.get('/teaching/organizations/:orgSlug/teacher-assignments', (c) => withActor(c, async (actor, requestId) => {
    const page = await repository.listTeacherAssignments(
      actor, c.req.param('orgSlug'), teacherAssignmentTargetOf(c), paginationOf(c), requestId,
    );
    return c.json({ assignments: page.items, total: page.total, page: page.page, pageSize: page.pageSize });
  }));

  routes.post('/teaching/organizations/:orgSlug/teacher-assignments/:assignmentId/revoke', (c) => withActor(c, async (actor, requestId) => {
    const key = idempotencyKeyOf(c);
    const body = await jsonBody(c);
    if (Object.keys(body.value).length) {
      throw new TeachingApiException('INVALID_INPUT', 400, 'Assignment revoke body must be empty');
    }
    const result = await repository.revokeTeacherAssignment(
      actor, c.req.param('orgSlug'), uuidParam(c.req.param('assignmentId'), 'assignmentId'),
      key, sha256(c.req.param('assignmentId') + ':' + body.raw), requestId,
    );
    return c.json(result.body, result.status);
  }));

}
