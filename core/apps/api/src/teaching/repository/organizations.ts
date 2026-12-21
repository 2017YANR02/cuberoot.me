import { query, sql } from '../../db/connection.js';
import { hasTeachingPermission } from '@cuberoot/shared/teaching';
import { asAccess, accessForRead, hasOrganizationCrmScope, requirePermission, accessForWrite, requireWritable } from '../access/organization.js';
import { withDeniedAccessAudit } from '../access/audit.js';
import { ACTIVE_STUDENT_SCOPE_CTE, activeStudentScopeParams } from '../access/student.js';
import { consumeMutationAttempt, beginIdempotency, completeIdempotency } from '../transactions.js';
import { type MutationResult, type Tx } from '../types.js';
import { TeachingApiException, uniqueConflict, crmConflict, ConcealedTeachingPermissionDeniedException } from '../errors.js';
import { memberToJson, studentToJson } from '../serialization/organizations.js';
import type { TeachingSaasRepository } from '../repository-contract.js';

// Project only memberships the actor can see, even if a student has classes
// at multiple campuses or is taught by more than one instructor.
function studentGroups(organizationScope: boolean) {
  return `COALESCE((
    SELECT JSONB_AGG(JSONB_BUILD_OBJECT(
      'groupId', g.id, 'groupName', g.name, 'campusId', c.id, 'campusName', c.name
    ) || CASE WHEN g.campus_optional THEN '{"campusOptional":true}'::jsonb ELSE '{}'::jsonb END
    ORDER BY c.name, g.name, g.id)
    FROM student_group_memberships membership
    JOIN teaching_groups g ON g.organization_id = membership.organization_id AND g.id = membership.group_id
    LEFT JOIN teaching_campuses c ON c.organization_id = g.organization_id AND c.id = g.campus_id
    WHERE membership.organization_id = student.organization_id AND membership.student_id = student.id
      AND membership.effective_from <= NOW() AND (membership.effective_to IS NULL OR membership.effective_to > NOW())
      AND g.status = 'active' AND (g.campus_id IS NULL OR c.status = 'active')
      ${organizationScope ? '' : `AND EXISTS (
        SELECT 1 FROM teaching_campus_assignments a
        JOIN active_scope_actor actor ON actor.organization_id = a.organization_id AND actor.user_id = a.teacher_user_id
        WHERE a.organization_id = g.organization_id AND a.group_id = g.id
          AND a.effective_from <= NOW() AND (a.effective_to IS NULL OR a.effective_to > NOW())
      )`}
  ), '[]'::jsonb) AS groups`;
}

async function addMemberCampuses(tx: Tx, organizationId: string, userId: number, campusIds: string[]) {
  if (!campusIds.length) return;
  await tx`
    INSERT INTO teaching_member_campuses (organization_id, user_id, campus_id)
    SELECT ${organizationId}, ${userId}, id FROM unnest(${campusIds}::uuid[]) AS campus(id)
    ON CONFLICT DO NOTHING`;
}

export const organizationsRepository: Pick<TeachingSaasRepository,
  'listOrganizations' | 'getOrganization' | 'getOrganizationSummary' | 'createOrganization' | 'listMembers' | 'createMember' | 'setMemberCampuses' | 'listStudents' | 'getStudent' | 'createStudent'> = {
  async listOrganizations(actor) {
    const rows = await query<Record<string, unknown>>(
      `SELECT o.id, o.slug, o.name, o.timezone, o.status, o.version, m.role
       FROM organization_members m
       JOIN organizations o ON o.id = m.organization_id
       WHERE m.user_id = ? AND m.status = 'active'
       ORDER BY o.name, o.slug`,
      [actor.userId],
    );
    return rows.map((row) => ({ ...asAccess(row) }));
  },

  async getOrganization(actor, slug, requestId) {
    return withDeniedAccessAudit(actor, slug, 'organization.read', requestId, async () => ({
      ...await accessForRead(actor.userId, slug),
    }));
  },

  async getOrganizationSummary(actor, slug, requestId) {
    return withDeniedAccessAudit(actor, slug, 'organization.summary', requestId, async () => {
      const access = await accessForRead(actor.userId, slug);
      const [memberRows, studentRows] = await Promise.all([
        hasTeachingPermission(access.role, 'member:read')
          ? query<Record<string, unknown>>(
              'SELECT COUNT(*)::int AS count FROM organization_members WHERE organization_id = ?',
              [access.id],
            )
          : Promise.resolve([]),
        hasTeachingPermission(access.role, 'student:read')
          ? hasOrganizationCrmScope(access.role)
            ? query<Record<string, unknown>>(
                'SELECT COUNT(*)::int AS count FROM student_profiles WHERE organization_id = ?',
                [access.id],
              )
            : query<Record<string, unknown>>(
                `${ACTIVE_STUDENT_SCOPE_CTE}
                 SELECT COUNT(*)::int AS count FROM scoped_student_ids`,
                activeStudentScopeParams(access, actor),
              )
          : Promise.resolve([]),
      ]);
      return {
        organization: { ...access },
        memberCount: hasTeachingPermission(access.role, 'member:read')
          ? Number(memberRows[0]?.count ?? 0)
          : null,
        studentCount: hasTeachingPermission(access.role, 'student:read')
          ? Number(studentRows[0]?.count ?? 0)
          : null,
      };
    });
  },

  async createOrganization(actor, input, idempotencyKey, requestHash, requestId) {
    await consumeMutationAttempt(actor.userId, 'organization.create', 10, '1 hour');
    try {
      return await sql.begin(async (tx) => {
        const idem = await beginIdempotency(tx, actor.userId, null, 'organization.create', idempotencyKey, requestHash);
        if ('replay' in idem) return idem.replay;
        const rows = await tx`
          INSERT INTO organizations (slug, name, timezone, created_by_user_id)
          VALUES (${input.slug}, ${input.name}, ${input.timezone}, ${actor.userId})
          RETURNING id, slug, name, timezone, status, version`;
        const org = rows[0] as Record<string, unknown>;
        const organizationId = String(org.id);
        await tx`
          INSERT INTO organization_members (organization_id, user_id, role, status, joined_at)
          VALUES (${organizationId}, ${actor.userId}, 'owner', 'active', NOW())`;
        await tx`
          INSERT INTO teaching_audit_events (
            organization_id, actor_user_id, actor_role, actor_display_name,
            action, entity_type, entity_id, request_id, metadata
          ) VALUES (
            ${organizationId}, ${actor.userId}, 'owner', ${actor.displayName},
            'organization.create', 'organization', ${organizationId}, ${requestId}, ${sql.json({ slug: input.slug })}
          )`;
        const result: MutationResult = {
          status: 201,
          body: {
            organization: {
              id: organizationId,
              slug: String(org.slug),
              name: String(org.name),
              timezone: String(org.timezone),
              status: String(org.status),
              version: Number(org.version),
              role: 'owner',
            },
          },
        };
        await completeIdempotency(tx, idem.id, result, 'organization', organizationId);
        return result;
      }) as MutationResult;
    } catch (error) {
      if (error instanceof TeachingApiException) throw error;
      return uniqueConflict(error, 'Organization slug already exists');
    }
  },

  async listMembers(actor, slug, pagination, requestId) {
    return withDeniedAccessAudit(actor, slug, 'member.list', requestId, async () => {
      const access = await accessForRead(actor.userId, slug);
      requirePermission(access, 'member:read');
      const [countRows, rows] = await Promise.all([
        query<Record<string, unknown>>(
          'SELECT COUNT(*)::int AS count FROM organization_members WHERE organization_id = ?',
          [access.id],
        ),
        query<Record<string, unknown>>(
      `SELECT m.user_id, u.display_name, u.avatar_url, m.role, m.status, m.joined_at, m.created_at,
              ARRAY(SELECT mc.campus_id FROM teaching_member_campuses mc
                    WHERE mc.organization_id = m.organization_id AND mc.user_id = m.user_id
                      AND (?::boolean OR m.user_id = ?) ORDER BY mc.campus_id) AS campus_ids
       FROM organization_members m
       JOIN app_users u ON u.id = m.user_id
       WHERE m.organization_id = ?
       ORDER BY CASE m.role
         WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 WHEN 'teacher' THEN 2
         WHEN 'assistant' THEN 3 WHEN 'finance' THEN 4 ELSE 5 END,
         u.display_name, m.user_id
       LIMIT ? OFFSET ?`,
          [hasOrganizationCrmScope(access.role), actor.userId, access.id, pagination.pageSize, pagination.offset],
        ),
      ]);
      return {
        items: rows.map(row => memberToJson(row, Array.isArray(row.campus_ids) ? row.campus_ids : [])),
        total: Number(countRows[0]?.count ?? 0),
        page: pagination.page,
        pageSize: pagination.pageSize,
      };
    });
  },

  async createMember(actor, slug, input, idempotencyKey, requestHash, requestId) {
    return withDeniedAccessAudit(actor, slug, 'member.create', requestId, async () => {
      await consumeMutationAttempt(actor.userId, 'member.create', 60, '1 minute');
      try {
      return await sql.begin(async (tx) => {
        const access = await accessForWrite(tx, actor.userId, slug);
        requireWritable(access);
        requirePermission(access, 'member:manage');
        if (input.role === 'admin' && access.role !== 'owner') {
          throw new TeachingApiException('PERMISSION_DENIED', 403, 'Only an owner can grant the admin role');
        }
        const idem = await beginIdempotency(tx, actor.userId, access.id, 'member.create', idempotencyKey, requestHash);
        if ('replay' in idem) return idem.replay;
        const users = await tx`SELECT id, display_name FROM app_users WHERE id = ${input.userId}`;
        if (!users.length) throw new TeachingApiException('RESOURCE_NOT_FOUND', 404, 'User not found');
        await tx`
          INSERT INTO organization_members (
            organization_id, user_id, role, status, invited_by_user_id, joined_at
          ) VALUES (${access.id}, ${input.userId}, ${input.role}, 'active', ${actor.userId}, NOW())`;
        await addMemberCampuses(tx, access.id, input.userId, input.campusIds);
        await tx`
          INSERT INTO teaching_audit_events (
            organization_id, actor_user_id, actor_role, actor_display_name,
            action, entity_type, entity_id, request_id, metadata
          ) VALUES (
            ${access.id}, ${actor.userId}, ${access.role}, ${actor.displayName},
            'member.create', 'organization_member', ${String(input.userId)}, ${requestId}, ${sql.json({ role: input.role, campusIds: input.campusIds })}
          )`;
        const result: MutationResult = {
          status: 201,
          body: {
            member: {
              userId: input.userId,
              displayName: String(users[0].display_name ?? ''),
              role: input.role,
              campusIds: input.campusIds,
              status: 'active',
            },
          },
        };
        await completeIdempotency(tx, idem.id, result, 'organization_member', String(input.userId));
        return result;
      }) as MutationResult;
      } catch (error) {
        if (error instanceof TeachingApiException) throw error;
        return crmConflict(error, 'User is already a member or selected campuses are unavailable');
      }
    });
  },

  async setMemberCampuses(actor, slug, userId, campusIds, expectedCampusIds, idempotencyKey, requestHash, requestId) {
    return withDeniedAccessAudit(actor, slug, 'member.campuses', requestId, async () => {
      await consumeMutationAttempt(actor.userId, 'member.campuses', 60, '1 minute');
      try {
        return await sql.begin(async tx => {
          const access = await accessForWrite(tx, actor.userId, slug);
          requireWritable(access);
          requirePermission(access, 'member:manage');
          const idem = await beginIdempotency(tx, actor.userId, access.id, 'member.campuses', idempotencyKey, requestHash);
          if ('replay' in idem) return idem.replay;
          const [member] = await tx`
            SELECT m.user_id, u.display_name, u.avatar_url, m.role, m.status, m.joined_at, m.created_at
            FROM organization_members m JOIN app_users u ON u.id = m.user_id
            WHERE m.organization_id = ${access.id} AND m.user_id = ${userId} FOR UPDATE OF m`;
          if (!member) throw new TeachingApiException('RESOURCE_NOT_FOUND', 404, 'Member not found');
          if (member.status !== 'active' || !['teacher', 'assistant'].includes(String(member.role))) {
            throw new TeachingApiException('CONFLICT', 409, 'Only active teachers and assistants can be assigned campuses');
          }
          const current = await tx`
            SELECT campus_id FROM teaching_member_campuses
            WHERE organization_id = ${access.id} AND user_id = ${userId}
            ORDER BY campus_id FOR UPDATE`;
          if (current.length !== expectedCampusIds.length
            || current.some((row, index) => row.campus_id !== expectedCampusIds[index])) {
            throw new TeachingApiException('CONFLICT', 409, 'Teaching campuses changed. Review the current assignments.');
          }
          const [conflict] = await tx`
            SELECT 1 FROM teaching_groups g
            WHERE g.organization_id = ${access.id} AND g.campus_id IS NOT NULL
              AND NOT (g.campus_id = ANY(${campusIds}::uuid[]))
              AND (
                EXISTS (SELECT 1 FROM teacher_assignments a
                  WHERE a.organization_id = g.organization_id AND a.group_id = g.id AND a.teacher_user_id = ${userId}
                    AND a.effective_to IS DISTINCT FROM a.effective_from AND (a.effective_to IS NULL OR a.effective_to > NOW()))
                OR EXISTS (SELECT 1 FROM teaching_sessions s
                  JOIN session_teachers t ON t.organization_id = s.organization_id AND t.session_id = s.id
                  WHERE s.organization_id = g.organization_id AND s.group_id = g.id AND t.teacher_user_id = ${userId}
                    AND s.status IN ('scheduled', 'in_progress'))
              ) LIMIT 1`;
          if (conflict) throw new TeachingApiException('CONFLICT', 409, 'A class or open session requires this campus');
          const removed = await tx`
            DELETE FROM teaching_member_campuses WHERE organization_id = ${access.id} AND user_id = ${userId}
              AND NOT (campus_id = ANY(${campusIds}::uuid[])) RETURNING campus_id`;
          await addMemberCampuses(tx, access.id, userId, campusIds);
          await tx`
            INSERT INTO teaching_audit_events (
              organization_id, actor_user_id, actor_role, actor_display_name,
              action, entity_type, entity_id, request_id, metadata
            ) VALUES (
              ${access.id}, ${actor.userId}, ${access.role}, ${actor.displayName},
              'member.campuses', 'organization_member', ${String(userId)}, ${requestId},
              ${sql.json({ campusIds, removedCampusIds: removed.map(row => String(row.campus_id)) })}
            )`;
          const result: MutationResult = { status: 200, body: { member: memberToJson(member, campusIds) } };
          await completeIdempotency(tx, idem.id, result, 'organization_member', String(userId));
          return result;
        }) as MutationResult;
      } catch (error) {
        return crmConflict(error, 'Invalid instructor or campus');
      }
    });
  },

  async listStudents(actor, slug, pagination, requestId) {
    return withDeniedAccessAudit(actor, slug, 'student.list', requestId, async () => {
      const access = await accessForRead(actor.userId, slug);
      requirePermission(access, 'student:read');
      const organizationScope = hasOrganizationCrmScope(access.role);
      // Both the count and the page must use the same authorized roster.
      // A search is literal, including '%' and '_' in external identifiers.
      const prefix = organizationScope ? '' : ACTIVE_STUDENT_SCOPE_CTE;
      const from = `FROM student_profiles student
        ${organizationScope ? '' : 'JOIN scoped_student_ids scope ON scope.id = student.id'}
        WHERE student.organization_id = ?
        ${pagination.q ? `AND (strpos(lower(student.display_name), lower(?)) > 0
          OR strpos(lower(student.external_ref), lower(?)) > 0)` : ''}`;
      const params = [...(organizationScope ? [] : activeStudentScopeParams(access, actor)), access.id,
        ...(pagination.q ? [pagination.q, pagination.q] : [])];
      const [countRows, rows] = await Promise.all([
        query<Record<string, unknown>>(`${prefix} SELECT COUNT(*)::int AS count ${from}`, params),
        query<Record<string, unknown>>(
          `${prefix}
           SELECT student.id, student.account_user_id, student.external_ref, student.display_name,
                  student.status, student.created_at, student.updated_at, ${studentGroups(organizationScope)}
           ${from}
           ORDER BY student.display_name, student.id
           LIMIT ? OFFSET ?`,
          [...params, pagination.pageSize, pagination.offset],
        ),
      ]);
      return {
        items: rows.map(studentToJson),
        total: Number(countRows[0]?.count ?? 0),
        page: pagination.page,
        pageSize: pagination.pageSize,
      };
    });
  },

  async getStudent(actor, slug, studentId, requestId) {
    return withDeniedAccessAudit(actor, slug, 'student.read', requestId, async () => {
      const access = await accessForRead(actor.userId, slug);
      requirePermission(access, 'student:read');
      const organizationScope = hasOrganizationCrmScope(access.role);
      const rows = organizationScope
        ? await query<Record<string, unknown>>(
            `SELECT id, account_user_id, external_ref, display_name, status, created_at, updated_at, ${studentGroups(true)}
             FROM student_profiles student WHERE organization_id = ? AND id = ?`,
            [access.id, studentId],
          )
        : await query<Record<string, unknown>>(
            `${ACTIVE_STUDENT_SCOPE_CTE}
             SELECT student.id, student.account_user_id, student.external_ref, student.display_name,
                    student.status, student.created_at, student.updated_at, ${studentGroups(organizationScope)}
             FROM student_profiles student
             JOIN scoped_student_ids scope ON scope.id = student.id
             WHERE student.id = ?`,
            [...activeStudentScopeParams(access, actor), studentId],
          );
      if (!rows.length) {
        const exists = await query<Record<string, unknown>>(
          'SELECT 1 FROM student_profiles WHERE organization_id = ? AND id = ?', [access.id, studentId],
        );
        if (exists.length && !organizationScope) {
          throw new ConcealedTeachingPermissionDeniedException('Student not found');
        }
        throw new TeachingApiException('RESOURCE_NOT_FOUND', 404, 'Student not found');
      }
      return studentToJson(rows[0]);
    });
  },

  async createStudent(actor, slug, input, idempotencyKey, requestHash, requestId) {
    return withDeniedAccessAudit(actor, slug, 'student.create', requestId, async () => {
      await consumeMutationAttempt(actor.userId, 'student.create', 120, '1 minute');
      try {
      return await sql.begin(async (tx) => {
        const access = await accessForWrite(tx, actor.userId, slug);
        requireWritable(access);
        requirePermission(access, 'student:manage');
        if (input.groupId) requirePermission(access, 'group:manage');
        const idem = await beginIdempotency(tx, actor.userId, access.id, 'student.create', idempotencyKey, requestHash);
        if ('replay' in idem) return idem.replay;
        const rows = await tx`
          INSERT INTO student_profiles (
            organization_id, external_ref, display_name, created_by_user_id
          ) VALUES (${access.id}, ${input.externalRef}, ${input.displayName}, ${actor.userId})
          RETURNING id, external_ref, display_name, status, created_at, updated_at`;
        const student = rows[0] as Record<string, unknown>;
        const [membership] = input.groupId ? await tx`
          WITH added AS (
            INSERT INTO student_group_memberships (organization_id, group_id, student_id, effective_from, created_by_user_id)
            VALUES (${access.id}, ${input.groupId}, ${String(student.id)}, NOW(), ${actor.userId})
            RETURNING id, organization_id, group_id
          )
          SELECT added.id, g.name AS group_name, g.campus_optional, c.id AS campus_id, c.name AS campus_name
          FROM added JOIN teaching_groups g ON g.organization_id = added.organization_id AND g.id = added.group_id
          LEFT JOIN teaching_campuses c ON c.organization_id = g.organization_id AND c.id = g.campus_id` : [];
        if (input.groupId && !membership) throw new TeachingApiException('CONFLICT', 409, 'Class or campus unavailable');
        await tx`
          INSERT INTO teaching_audit_events (
            organization_id, actor_user_id, actor_role, actor_display_name,
            action, entity_type, entity_id, request_id, metadata
          ) VALUES (
            ${access.id}, ${actor.userId}, ${access.role}, ${actor.displayName},
            'student.create', 'student', ${String(student.id)}, ${requestId}, ${sql.json({ externalRef: input.externalRef, groupId: input.groupId, membershipId: membership ? String(membership.id) : null })}
          )`;
        const result: MutationResult = {
          status: 201,
          body: {
            student: studentToJson({
              ...student,
              groups: membership ? [{
                groupId: input.groupId, groupName: String(membership.group_name),
                ...(membership.campus_optional && { campusOptional: true }),
                campusId: membership.campus_id == null ? null : String(membership.campus_id),
                campusName: membership.campus_name == null ? null : String(membership.campus_name),
              }] : [],
            }),
          },
        };
        await completeIdempotency(tx, idem.id, result, 'student', String(student.id));
        return result;
      }) as MutationResult;
      } catch (error) {
        if (error instanceof TeachingApiException) throw error;
        return crmConflict(error, 'Student external reference already exists or the class is unavailable');
      }
    });
  },
};
