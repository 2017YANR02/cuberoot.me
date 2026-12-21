import { TeachingApiError } from './errors';
import { orgPath } from './pagination';
import { post, postWithoutIdempotency, request } from './transport';
import { boolean, exactRecord, isoTimestamp, nullableString, record, string, uuidString } from './validation';

function invitePath(slug: string, groupId: string) {
  return orgPath(slug, `/groups/${encodeURIComponent(groupId)}/invite`);
}

function parseInvite(value: unknown) {
  const item = exactRecord(value, ['id', 'expiresAt'], 'class invite');
  return { id: uuidString(item.id, 'invite.id'), expiresAt: isoTimestamp(item.expiresAt, 'invite.expiresAt') };
}

export async function getTeachingGroupInvite(slug: string, groupId: string) {
  const { invite } = exactRecord(await request(invitePath(slug, groupId)), ['invite'], 'class invitation');
  return invite === null ? null : parseInvite(invite);
}

export async function createTeachingGroupInvite(slug: string, groupId: string, expectedInviteId: string | null, key: string) {
  const response = record(await post(invitePath(slug, groupId), { expectedInviteId }, key), 'class invitation');
  // An idempotent replay returns metadata only. Never cache a recoverable copy of the secret.
  const token = response.token == null ? null : string(response.token, 'invite.token');
  if (token !== null && !/^[A-Za-z0-9_-]{43}$/.test(token)) {
    throw new TeachingApiError('INVALID_RESPONSE', 502, 'Invalid invitation');
  }
  return { invite: parseInvite(response.invite), token };
}

export async function revokeTeachingGroupInvite(slug: string, groupId: string, inviteId: string, key: string) {
  const path = invitePath(slug, groupId) + '/' + encodeURIComponent(inviteId) + '/revoke';
  const { invite } = exactRecord(await post(path, {}, key), ['invite'], 'revoke class invitation');
  if (invite !== null) throw new TeachingApiError('INVALID_RESPONSE', 502, 'Unexpected active invitation');
}

function parseClass(value: unknown) {
  const item = exactRecord(value, [
    'organizationName', 'orgSlug', 'campusName', 'groupName', 'studentDisplayName', 'expiresAt', 'alreadyJoined', 'newProfile',
  ], 'class admission');
  return {
    organizationName: string(item.organizationName, 'organizationName'),
    orgSlug: string(item.orgSlug, 'orgSlug'),
    campusName: nullableString(item.campusName, 'campusName'),
    groupName: string(item.groupName, 'groupName'),
    studentDisplayName: string(item.studentDisplayName, 'studentDisplayName'),
    expiresAt: isoTimestamp(item.expiresAt, 'expiresAt'),
    alreadyJoined: boolean(item.alreadyJoined, 'alreadyJoined'),
    newProfile: boolean(item.newProfile, 'newProfile'),
  };
}

export async function previewTeachingGroupInvite(token: string) {
  return parseClass(await postWithoutIdempotency('/v1/teaching/group-invites/preview', { token }));
}

export async function joinTeachingGroup(token: string, key: string) {
  const result = parseClass(await post('/v1/teaching/group-invites/join', { token }, key));
  if (!result.alreadyJoined) throw new TeachingApiError('INVALID_RESPONSE', 502, 'Could not confirm class membership');
  return result;
}
