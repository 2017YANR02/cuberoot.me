import { randomBytes } from 'node:crypto';
import { sql } from '../../db/connection.js';
import type { TeachingActor } from '../../utils/teaching_platform_assertion.js';
import { withDeniedAccessAudit } from '../access/audit.js';
import { accessForWrite, hasOrganizationCrmScope, requireWritable } from '../access/organization.js';
import { actorHasActiveGroupScope } from '../access/student.js';
import { sha256 } from '../encoding.js';
import { ConcealedTeachingPermissionDeniedException, TeachingApiException, crmConflict } from '../errors.js';
import type { TeachingSaasRepository } from '../repository-contract.js';
import { iso } from '../serialization/common.js';
import { beginIdempotency, completeIdempotency, consumeMutationAttempt } from '../transactions.js';
import type { JsonObject, MutationResult, Tx } from '../types.js';

const placementConflict = 'Contact the school to check your student profile and class placement';

function unavailable(): never {
  throw new TeachingApiException('RESOURCE_NOT_FOUND', 404, 'Class invitation unavailable');
}

async function manager(tx: Tx, actor: TeachingActor, slug: string, groupId: string) {
  const access = await accessForWrite(tx, actor.userId, slug);
  requireWritable(access);
  if (!hasOrganizationCrmScope(access.role)) {
    if (access.role !== 'teacher') {
      throw new TeachingApiException('PERMISSION_DENIED', 403, 'Only class teachers and administrators can manage invitations');
    }
    if (!await actorHasActiveGroupScope(tx, access.id, actor.userId, groupId)) {
      throw new ConcealedTeachingPermissionDeniedException('Group not found');
    }
  }
  const [group] = await tx`
    SELECT g.id FROM teaching_groups g
    LEFT JOIN teaching_campuses c ON c.organization_id = g.organization_id AND c.id = g.campus_id
    WHERE g.organization_id = ${access.id} AND g.id = ${groupId} AND g.status = 'active' AND (g.campus_optional OR c.status = 'active')`;
  if (!group) throw new TeachingApiException('RESOURCE_NOT_FOUND', 404, 'Active class not found');
  return access;
}

async function current(tx: Tx, organizationId: string, groupId: string) {
  const [invite] = await tx`
    SELECT id, expires_at FROM teaching_current_group_invites
    WHERE organization_id = ${organizationId} AND group_id = ${groupId}`;
  return invite ? { id: String(invite.id), expiresAt: iso(invite.expires_at) } : null;
}

async function audit(
  tx: Tx, actor: TeachingActor, organizationId: string, action: string, inviteId: string,
  requestId: string, metadata: JsonObject,
) {
  await tx`
    INSERT INTO teaching_audit_events (
      organization_id, actor_user_id, actor_role, actor_display_name,
      action, entity_type, entity_id, request_id, metadata
    ) VALUES (
      ${organizationId}, ${actor.userId},
      (SELECT role FROM organization_members WHERE organization_id = ${organizationId} AND user_id = ${actor.userId}),
      ${actor.displayName}, ${action}, 'teaching_group_invite', ${inviteId}, ${requestId}, ${sql.json(metadata)}
    )`;
}

// An existing account link is the only proof of profile ownership. Never match
// names or expose unlinked profiles when someone follows a shared invitation.
async function resolveInvitation(tx: Tx, actor: TeachingActor, tokenHash: string) {
  const [row] = await tx`
    SELECT i.*, s.id AS student_id, s.status AS student_status,
           COALESCE(s.display_name, u.display_name) AS display_name,
           EXISTS (
             SELECT 1 FROM student_group_memberships m
             WHERE m.organization_id = i.organization_id AND m.group_id = i.group_id AND m.student_id = s.id
               AND m.effective_from <= statement_timestamp()
               AND (m.effective_to IS NULL OR m.effective_to > statement_timestamp())
           ) AS joined,
           EXISTS (
             SELECT 1 FROM student_group_memberships m
             WHERE m.organization_id = i.organization_id AND m.group_id = i.group_id AND m.student_id = s.id
               AND (m.effective_to IS NULL OR m.effective_to >= i.created_at)
               -- Cancelling a future placement leaves an empty range. Its
               -- end is the planned start, not the time of cancellation.
               AND (m.effective_to IS DISTINCT FROM m.effective_from OR EXISTS (
                 SELECT 1 FROM teaching_audit_events e
                 WHERE e.organization_id = m.organization_id AND e.created_at >= i.created_at
                   AND e.action = 'group.student.revoke' AND e.outcome = 'succeeded'
                   AND e.entity_type = 'student_group_membership' AND e.entity_id = m.id::text
               ))
           ) AS occupied
    FROM teaching_current_group_invites i
    JOIN app_users u ON u.id = ${actor.userId}
    LEFT JOIN student_profiles s ON s.organization_id = i.organization_id AND s.account_user_id = u.id
    WHERE i.token_hash = ${tokenHash}`;
  if (!row) unavailable();
  // A future placement must not be advanced. An ended placement requires a
  // fresh link, so the same URL cannot undo an administrator's removal.
  if ((row.student_id && row.student_status !== 'active') || (!row.joined && row.occupied)) {
    throw new TeachingApiException('CONFLICT', 409, placementConflict);
  }
  const studentDisplayName = String(row.display_name ?? '').trim();
  if (!studentDisplayName || studentDisplayName.length > 160) {
    throw new TeachingApiException('CONFLICT', 409, 'Set an account display name of 1 to 160 characters before joining');
  }
  return {
    id: String(row.id), organizationId: String(row.organization_id), groupId: String(row.group_id),
    studentId: row.student_id == null ? null : String(row.student_id),
    preview: {
      organizationName: String(row.organization_name), orgSlug: String(row.slug),
      campusName: row.campus_name == null ? null : String(row.campus_name), groupName: String(row.group_name),
      studentDisplayName, expiresAt: iso(row.expires_at),
      newProfile: row.student_id == null, alreadyJoined: Boolean(row.joined),
    },
  };
}

export const groupInvitesRepository: Pick<TeachingSaasRepository,
  'getGroupInvite' | 'createGroupInvite' | 'revokeGroupInvite' | 'previewGroupInvite' | 'joinGroupInvite'> = {
  async getGroupInvite(actor, slug, groupId, requestId) {
    return withDeniedAccessAudit(actor, slug, 'group.invite.read', requestId, () => sql.begin(async tx => {
      const access = await manager(tx, actor, slug, groupId);
      return { invite: await current(tx, access.id, groupId) };
    }));
  },

  async createGroupInvite(actor, slug, groupId, expectedId, key, hash, requestId) {
    const action = 'group.invite.create';
    return withDeniedAccessAudit(actor, slug, action, requestId, async () => {
      await consumeMutationAttempt(actor.userId, action, 60, '1 hour');
      return await sql.begin(async tx => {
        const access = await manager(tx, actor, slug, groupId);
        const idem = await beginIdempotency(tx, actor.userId, access.id, action, key, hash);
        if ('replay' in idem) return idem.replay;
        const existing = await current(tx, access.id, groupId);
        if ((existing?.id ?? null) !== expectedId) {
          throw new TeachingApiException('CONFLICT', 409, 'Invitation changed. Refresh before replacing it');
        }
        await tx`
          UPDATE teaching_group_invites SET revoked_at = clock_timestamp()
          WHERE organization_id = ${access.id} AND group_id = ${groupId} AND revoked_at IS NULL`;
        const token = randomBytes(32).toString('base64url');
        const [created] = await tx`
          INSERT INTO teaching_group_invites (organization_id, group_id, created_by_user_id, token_hash)
          VALUES (${access.id}, ${groupId}, ${actor.userId}, ${sha256(token)})
          RETURNING id, expires_at`;
        const invite = { id: String(created.id), expiresAt: iso(created.expires_at) };
        await audit(tx, actor, access.id, action, invite.id, requestId, { groupId, replacedInviteId: expectedId });
        // The raw bearer token must never be persisted, including in replay data.
        await completeIdempotency(tx, idem.id, { status: 201, body: { invite } }, 'teaching_group_invite', invite.id);
        return { status: 201, body: { invite, token } };
      }) as MutationResult;
    });
  },

  async revokeGroupInvite(actor, slug, groupId, inviteId, key, hash, requestId) {
    const action = 'group.invite.revoke';
    return withDeniedAccessAudit(actor, slug, action, requestId, async () => {
      await consumeMutationAttempt(actor.userId, action, 60, '1 minute');
      return await sql.begin(async tx => {
        const access = await manager(tx, actor, slug, groupId);
        const idem = await beginIdempotency(tx, actor.userId, access.id, action, key, hash);
        if ('replay' in idem) return idem.replay;
        const [revoked] = await tx`
          UPDATE teaching_group_invites SET revoked_at = clock_timestamp()
          WHERE organization_id = ${access.id} AND group_id = ${groupId}
            AND id = ${inviteId} AND revoked_at IS NULL RETURNING id`;
        if (!revoked) unavailable();
        await audit(tx, actor, access.id, action, inviteId, requestId, { groupId });
        const result: MutationResult = { status: 200, body: { invite: null } };
        await completeIdempotency(tx, idem.id, result, 'teaching_group_invite', inviteId);
        return result;
      }) as MutationResult;
    });
  },

  async previewGroupInvite(actor, tokenHash) {
    await consumeMutationAttempt(actor.userId, 'group.invite.preview', 120, '1 hour');
    return sql.begin(async tx => (await resolveInvitation(tx, actor, tokenHash)).preview);
  },

  async joinGroupInvite(actor, tokenHash, key, requestId) {
    const action = 'group.invite.join';
    await consumeMutationAttempt(actor.userId, action, 60, '1 hour');
    try {
      return await sql.begin(async tx => {
        // Serialize first-time enrolment by account, even across different links.
        // School writes lock the organization exclusively. Multiple learners can
        // hold this shared lock while a replacement or revocation must wait.
        const [account] = await tx`SELECT id FROM app_users WHERE id = ${actor.userId} FOR NO KEY UPDATE`;
        if (!account) throw new TeachingApiException('UNAUTHENTICATED', 401, 'Authentication required');
        const [organization] = await tx`
          SELECT o.id FROM organizations o JOIN teaching_group_invites i ON i.organization_id = o.id
          WHERE i.token_hash = ${tokenHash} FOR SHARE OF o`;
        if (!organization) unavailable();
        const invite = await resolveInvitation(tx, actor, tokenHash);
        const { id, organizationId, groupId, preview } = invite;
        const idem = await beginIdempotency(tx, actor.userId, organizationId, action, sha256(key), tokenHash);
        if ('replay' in idem) return idem.replay;
        let studentId = invite.studentId;
        if (!studentId) {
          const [student] = await tx`
            INSERT INTO student_profiles (organization_id, account_user_id, account_linked_at, display_name, created_by_user_id)
            VALUES (${organizationId}, ${actor.userId}, clock_timestamp(), ${preview.studentDisplayName}, ${actor.userId})
            RETURNING id`;
          studentId = String(student.id);
        }
        if (!preview.alreadyJoined) {
          const [membership] = await tx`
            INSERT INTO student_group_memberships (organization_id, group_id, student_id, effective_from, created_by_user_id)
            VALUES (${organizationId}, ${groupId}, ${studentId}, clock_timestamp(), ${actor.userId})
            RETURNING id`;
          await audit(tx, actor, organizationId, action, id, requestId, {
            groupId, studentId, membershipId: String(membership.id), newProfile: preview.newProfile,
          });
        }
        // A queue of simultaneous joins may have outlived the link or the
        // issuer's assignment. Roll the entire operation back in that case.
        const [valid] = await tx`SELECT id FROM teaching_current_group_invites WHERE id = ${id}`;
        if (!valid) unavailable();
        const result: MutationResult = { status: 200, body: { ...preview, alreadyJoined: true } };
        await completeIdempotency(tx, idem.id, result, 'teaching_group_invite', id);
        return result;
      }) as MutationResult;
    } catch (error) {
      return crmConflict(error, placementConflict);
    }
  },
};
