import { sha256 } from '../encoding.js';
import { parseInvitationToken } from '../validation/bindings.js';
import { assertOnlyKeys, requiredUuid, uuidParam } from '../validation/common.js';
import type { TeachingRouteContext } from './context.js';
import { assertQueryKeys, idempotencyKeyOf, jsonBody } from './request.js';

export function registerGroupInvitesRoutes({ routes, repository, withActor }: TeachingRouteContext): void {
  routes.get('/teaching/organizations/:orgSlug/groups/:groupId/invite', c => withActor(c, async (actor, requestId) => {
    const current = await repository.getGroupInvite(
      actor, c.req.param('orgSlug'), uuidParam(c.req.param('groupId'), 'groupId'), requestId,
    );
    return c.json(current);
  }));

  routes.post('/teaching/organizations/:orgSlug/groups/:groupId/invite', c => withActor(c, async (actor, requestId) => {
    const key = idempotencyKeyOf(c);
    const groupId = uuidParam(c.req.param('groupId'), 'groupId');
    const { value } = await jsonBody(c, 1024);
    assertOnlyKeys(value, ['expectedInviteId'], 'group invitation');
    const expectedId = value.expectedInviteId === null ? null : requiredUuid(value, 'expectedInviteId');
    const result = await repository.createGroupInvite(
      actor, c.req.param('orgSlug'), groupId, expectedId, key, sha256(groupId + ':' + expectedId), requestId,
    );
    return c.json(result.body, result.status);
  }));

  routes.post('/teaching/organizations/:orgSlug/groups/:groupId/invite/:inviteId/revoke', c => withActor(c, async (actor, requestId) => {
    const key = idempotencyKeyOf(c);
    const groupId = uuidParam(c.req.param('groupId'), 'groupId');
    const inviteId = uuidParam(c.req.param('inviteId'), 'inviteId');
    assertOnlyKeys((await jsonBody(c, 1024)).value, [], 'group invitation revocation');
    const result = await repository.revokeGroupInvite(
      actor, c.req.param('orgSlug'), groupId, inviteId, key, sha256(groupId + ':' + inviteId), requestId,
    );
    return c.json(result.body, result.status);
  }));

  routes.post('/teaching/group-invites/preview', c => withActor(c, async (actor, requestId) => {
    assertQueryKeys(c, []);
    const { token } = parseInvitationToken((await jsonBody(c, 1024)).value);
    return c.json(await repository.previewGroupInvite(actor, sha256(token), requestId));
  }));

  routes.post('/teaching/group-invites/join', c => withActor(c, async (actor, requestId) => {
    assertQueryKeys(c, []);
    const key = idempotencyKeyOf(c);
    const { token } = parseInvitationToken((await jsonBody(c, 1024)).value);
    const result = await repository.joinGroupInvite(actor, sha256(token), key, requestId);
    return c.json(result.body, result.status);
  }));
}
