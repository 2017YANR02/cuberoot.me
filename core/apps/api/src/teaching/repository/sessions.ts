import { query, sql } from '../../db/connection.js';
import { withDeniedAccessAudit } from '../access/audit.js';
import { accessForRead, requireSessionScope, accessForWrite, requireWritable, requirePermission } from '../access/organization.js';
import { type JsonValue, type JsonObject, type MutationResult } from '../types.js';
import { ConcealedTeachingPermissionDeniedException, TeachingApiException } from '../errors.js';
import { consumeMutationAttempt, beginIdempotency, completeIdempotency } from '../transactions.js';
import { lockManagedCancellationGraph, lockSessionGroup } from '../access/session.js';
import { insertTrainingAudit } from '../training/assignments.js';
import { attendanceToJson, makeupAttemptToJson, sessionGroupToJson, sessionSummaryToJson } from '../serialization/sessions.js';
import type { TeachingSaasRepository } from '../repository-contract.js';
import { MAX_SESSION_ATTENDEES, MAX_SESSION_ROSTER } from '../constants.js';
import { iso } from '../serialization/common.js';

// Staff-only schedule and dashboard projections. Keep learner session summaries separate.
export const SESSION_SUMMARY_FIELDS = `s.*,
  COALESCE((
    SELECT JSONB_AGG(JSONB_BUILD_OBJECT(
      'userId', st.teacher_user_id_snapshot,
      'displayName', st.teacher_display_name_snapshot,
      'role', st.role
    ) ORDER BY CASE st.role WHEN 'lead' THEN 0 WHEN 'assistant' THEN 1 ELSE 2 END,
               st.teacher_display_name_snapshot, st.id)
    FROM session_teachers st
    WHERE st.organization_id = s.organization_id AND st.session_id = s.id
  ), '[]'::jsonb) AS teachers,
  TO_JSONB(ARRAY(
    SELECT student.display_name
    FROM attendance_records attendee
    JOIN student_profiles student
      ON student.organization_id = attendee.organization_id AND student.id = attendee.student_id
    WHERE attendee.organization_id = s.organization_id AND attendee.session_id = s.id
    ORDER BY student.display_name, attendee.student_id
    LIMIT 3
  )) AS attendee_names,
  (SELECT COUNT(*)::int FROM attendance_records a
   WHERE a.organization_id = s.organization_id AND a.session_id = s.id) AS attendance_count`;

export const sessionsRepository: Pick<TeachingSaasRepository,
  'getSessionRoster' | 'listSessions' | 'getSession' | 'createSession' | 'saveAttendanceBatch' | 'completeSession' | 'cancelSession'> = {
  async getSessionRoster(actor, slug, groupId, startsAt, requestId, after) {
    return withDeniedAccessAudit(actor, slug, 'session.roster', requestId, async () => {
      const access = await accessForRead(actor.userId, slug);
      requireWritable(access);
      requirePermission(access, 'session:create');
      if (groupId !== null) requirePermission(access, 'group:read');
      requirePermission(access, 'student:read');
      requirePermission(access, 'package:read');
      // Keep the entire class snapshot together. Direct bookings only need the selected IDs.
      const limit = groupId === null ? MAX_SESSION_ATTENDEES : MAX_SESSION_ROSTER;
      // Students with expired or exhausted packages still need an explicit billing choice.
      const source = groupId === null
        ? sql`FROM student_profiles student
              WHERE student.organization_id = ${access.id} AND student.status = 'active'
                ${after ? sql`AND student.id > ${after}` : sql``}`
        : sql`FROM teaching_groups g
              LEFT JOIN teaching_campuses campus
                ON campus.organization_id = g.organization_id AND campus.id = g.campus_id
              LEFT JOIN (
                student_group_memberships m
                JOIN student_profiles student
                  ON student.organization_id = m.organization_id AND student.id = m.student_id AND student.status = 'active'
              ) ON m.organization_id = g.organization_id AND m.group_id = g.id
                AND m.effective_from <= ${startsAt}::timestamptz
                AND (m.effective_to IS NULL OR m.effective_to > ${startsAt}::timestamptz)
              WHERE g.organization_id = ${access.id} AND g.id = ${groupId}
                AND g.status = 'active' AND (g.campus_optional OR campus.status = 'active')`;
      const rows = await sql`
        SELECT student.id, student.display_name, student.external_ref,
          EXISTS (
            SELECT 1 FROM student_packages p
            WHERE p.organization_id = student.organization_id AND p.student_id = student.id
          ) AS has_packages,
          COALESCE((
            SELECT jsonb_agg(jsonb_build_object(
              'id', p.id, 'productName', p.product_name_snapshot,
              'creditUnit', p.credit_unit, 'remainingCredits', balance.credits
            ) ORDER BY p.created_at DESC, p.id)
            FROM student_packages p
            CROSS JOIN LATERAL (
              SELECT SUM(l.delta)::int AS credits FROM lesson_credit_ledger l
              WHERE l.organization_id = p.organization_id AND l.student_package_id = p.id
            ) balance
            WHERE p.organization_id = student.organization_id AND p.student_id = student.id
              AND p.lifecycle_status = 'active' AND p.valid_from <= ${startsAt}::timestamptz
              AND (p.valid_until IS NULL OR p.valid_until > ${startsAt}::timestamptz)
              AND balance.credits > 0
          ), '[]'::jsonb) AS packages
        ${source}
        ORDER BY ${groupId === null ? sql`student.id` : sql`student.display_name, student.id`}
        LIMIT ${limit + 1}`;
      if (groupId !== null && !rows.length) throw new TeachingApiException('RESOURCE_NOT_FOUND', 404, 'Active group not found');
      if (rows.length > MAX_SESSION_ROSTER) throw new TeachingApiException('INVALID_INPUT', 400, 'Too many students for the roster preview');
      const students = rows.slice(0, limit).filter(row => row.id != null).map(row => ({
        id: String(row.id), displayName: String(row.display_name),
        externalRef: row.external_ref == null ? null : String(row.external_ref),
        hasPackages: Boolean(row.has_packages), packages: row.packages as JsonValue,
      }));
      const roster: JsonObject = { groupId, startsAt, students };
      if (groupId === null) roster.next = rows.length > limit ? students[limit - 1].id : null;
      return roster;
    });
  },

  async listSessions(actor, slug, pagination, requestId, date, groupId) {
    return withDeniedAccessAudit(actor, slug, 'session.list', requestId, async () => {
      const access = await accessForRead(actor.userId, slug);
      const scope = requireSessionScope(access, 'session:read');
      const conditions = ['s.organization_id = ?'];
      const params: (string | number)[] = [access.id];
      if (scope !== 'organization') {
        conditions.push(`EXISTS (
          SELECT 1 FROM teaching_campus_session_teachers assigned
          WHERE assigned.organization_id = s.organization_id
            AND assigned.session_id = s.id
            AND assigned.teacher_user_id = ?
        )`);
        params.push(actor.userId);
      }
      if (date) {
        // Local midnights bound the day even across daylight-saving transitions.
        conditions.push('s.starts_at >= (?::date::timestamp AT TIME ZONE ?)',
          's.starts_at < ((?::date + 1)::timestamp AT TIME ZONE ?)');
        params.push(date, access.timezone, date, access.timezone);
      }
      if (groupId) {
        conditions.push('s.group_id = ?');
        params.push(groupId);
      }
      const source = `FROM teaching_sessions s WHERE ${conditions.join(' AND ')}`;
      const countQuery = query<{ count: number }>(`SELECT COUNT(*)::int AS count ${source}`, params);
      const sessionsQuery = query<Record<string, unknown>>(
        `SELECT ${SESSION_SUMMARY_FIELDS} ${source}
         ORDER BY s.starts_at ${date ? 'ASC' : 'DESC'}, s.id
         LIMIT ? OFFSET ?`,
        [...params, pagination.pageSize, pagination.offset],
      );
      const [countRows, rows] = await Promise.all([countQuery, sessionsQuery]);
      return {
        items: rows.map(sessionSummaryToJson),
        total: Number(countRows[0]?.count ?? 0), page: pagination.page, pageSize: pagination.pageSize,
      };
    });
  },

  async getSession(actor, slug, sessionId, requestId) {
    return withDeniedAccessAudit(actor, slug, 'session.read', requestId, async () => {
      const access = await accessForRead(actor.userId, slug);
      const scope = requireSessionScope(access, 'session:read');
      const rows = scope === 'organization'
        ? await query<Record<string, unknown>>(
            `SELECT s.*,
           COALESCE((
             SELECT JSONB_AGG(JSONB_BUILD_OBJECT(
               'userId', st.teacher_user_id_snapshot,
               'displayName', st.teacher_display_name_snapshot,
               'role', st.role
             ) ORDER BY CASE st.role WHEN 'lead' THEN 0 WHEN 'assistant' THEN 1 ELSE 2 END,
                        st.teacher_display_name_snapshot, st.id)
             FROM session_teachers st
             WHERE st.organization_id = s.organization_id AND st.session_id = s.id
           ), '[]'::jsonb) AS teachers
         FROM teaching_sessions s
         WHERE s.organization_id = ? AND s.id = ?`,
            [access.id, sessionId],
          )
        : await query<Record<string, unknown>>(
            `SELECT s.*,
           COALESCE((
             SELECT JSONB_AGG(JSONB_BUILD_OBJECT(
               'userId', st.teacher_user_id_snapshot,
               'displayName', st.teacher_display_name_snapshot,
               'role', st.role
             ) ORDER BY CASE st.role WHEN 'lead' THEN 0 WHEN 'assistant' THEN 1 ELSE 2 END,
                        st.teacher_display_name_snapshot, st.id)
             FROM session_teachers st
             WHERE st.organization_id = s.organization_id AND st.session_id = s.id
           ), '[]'::jsonb) AS teachers
         FROM teaching_sessions s
         WHERE s.organization_id = ? AND s.id = ?
           AND EXISTS (
             SELECT 1 FROM teaching_campus_session_teachers assigned
             WHERE assigned.organization_id = s.organization_id
               AND assigned.session_id = s.id
               AND assigned.teacher_user_id = ?
           )`,
            [access.id, sessionId, actor.userId],
          );
      if (!rows.length) {
        if (scope === 'assigned') {
          const existing = await query<Record<string, unknown>>(
            'SELECT 1 FROM teaching_sessions WHERE organization_id = ? AND id = ?',
            [access.id, sessionId],
          );
          if (existing.length) throw new ConcealedTeachingPermissionDeniedException('Session not found');
        }
        throw new TeachingApiException('RESOURCE_NOT_FOUND', 404, 'Session not found');
      }
      const row = rows[0];
      const attendance = await query<Record<string, unknown>>(
        `SELECT a.id, a.student_id, p.display_name, a.student_package_id, pkg.credit_unit,
                a.status, a.credit_cost, a.notes, a.updated_at
         FROM attendance_records a
         JOIN student_profiles p
           ON p.organization_id = a.organization_id AND p.id = a.student_id
         LEFT JOIN student_packages pkg
           ON pkg.organization_id = a.organization_id AND pkg.id = a.student_package_id AND pkg.student_id = a.student_id
         WHERE a.organization_id = ? AND a.session_id = ?
         ORDER BY p.display_name, a.student_id`,
        [access.id, sessionId],
      );
      return {
        id: String(row.id), title: String(row.title),
        ...sessionGroupToJson(row),
        startsAt: iso(row.starts_at),
        endsAt: iso(row.ends_at),
        timezone: String(row.timezone), status: String(row.status), version: Number(row.version),
        startedAt: row.started_at == null ? null : iso(row.started_at),
        completedAt: row.completed_at == null ? null : iso(row.completed_at),
        cancelledAt: row.cancelled_at == null ? null : iso(row.cancelled_at),
        teachers: row.teachers as JsonValue,
        attendance: attendance.map((item) => ({
          id: String(item.id), studentId: String(item.student_id), displayName: String(item.display_name),
          studentPackageId: item.student_package_id == null ? null : String(item.student_package_id),
          creditUnit: item.credit_unit == null ? null : String(item.credit_unit),
          status: String(item.status), creditCost: Number(item.credit_cost), notes: String(item.notes),
          updatedAt: iso(item.updated_at),
        })),
        createdAt: iso(row.created_at),
        updatedAt: iso(row.updated_at),
      };
    });
  },

  async createSession(actor, slug, input, idempotencyKey, requestHash, requestId) {
    return withDeniedAccessAudit(actor, slug, 'session.create', requestId, async () => {
      await consumeMutationAttempt(actor.userId, 'session.create', 120, '1 minute');
      return await sql.begin(async (tx) => {
        const access = await accessForWrite(tx, actor.userId, slug);
        requireWritable(access);
        requirePermission(access, 'session:create');
        if (input.groupId !== null) requirePermission(access, 'group:read');
        requirePermission(access, 'student:read');
        const idem = await beginIdempotency(tx, actor.userId, access.id, 'session.create', idempotencyKey, requestHash);
        if ('replay' in idem) return idem.replay;
        const { groupId } = input;
        const { groupName, campusId } = groupId === null
          ? { groupName: null, campusId: null }
          : await lockSessionGroup(tx, access.id, groupId, input.startsAt, input.expectedGroupStudentIds);
        const rows = await tx`
          INSERT INTO teaching_sessions (
            organization_id, title, starts_at, ends_at, timezone, created_by_user_id, group_id, group_name_snapshot, direct_booking
          ) VALUES (
            ${access.id}, ${input.title}, ${input.startsAt}, ${input.endsAt},
            ${input.timezone ?? access.timezone}, ${actor.userId}, ${groupId}, ${groupName}, ${groupId === null}
          )
          RETURNING id, title, starts_at, ends_at, timezone, status, version, created_at, updated_at`;
        const session = rows[0] as Record<string, unknown>;
        const sessionId = String(session.id);
        const teachers: JsonObject[] = [];
        for (let index = 0; index < input.teacherUserIds.length; index += 1) {
          const teacherUserId = input.teacherUserIds[index];
          const members = await tx`
            SELECT m.user_id, m.role, u.display_name,
              (m.role IN ('owner', 'admin') OR EXISTS (
                SELECT 1 FROM teaching_member_campuses mc
                WHERE mc.organization_id = m.organization_id AND mc.user_id = m.user_id
                  AND mc.campus_id = ${campusId}
              )) AS can_teach
            FROM organization_members m
            JOIN app_users u ON u.id = m.user_id
            WHERE m.organization_id = ${access.id} AND m.user_id = ${teacherUserId}
              AND m.status = 'active' AND m.role IN ('owner', 'admin', 'teacher', 'assistant')`;
          if (!members.length) {
            throw new TeachingApiException('RESOURCE_NOT_FOUND', 404, 'Assigned teacher is not an active teaching member');
          }
          const member = members[0] as Record<string, unknown>;
          if (campusId !== null && !member.can_teach) {
            throw new TeachingApiException('CONFLICT', 409, 'Teacher is not assigned to this campus');
          }
          const role = index === 0 ? 'lead' : 'assistant';
          await tx`
            INSERT INTO session_teachers (
              organization_id, session_id, teacher_user_id, teacher_user_id_snapshot,
              teacher_display_name_snapshot, role
            ) VALUES (
              ${access.id}, ${sessionId}, ${teacherUserId}, ${teacherUserId},
              ${String(member.display_name)}, ${role}
            )`;
          teachers.push({ userId: teacherUserId, displayName: String(member.display_name), role });
        }
        // Lock active attendees even when no class roster was locked above.
        const inserted = await tx`
          WITH eligible AS (
            SELECT student.id AS student_id, student.display_name, p.id AS package_id,
                   p.credit_unit, chosen."creditCost" AS credit_cost, chosen.position
            FROM jsonb_to_recordset(${sql.json(input.attendees.map((item, position) => ({ ...item, position })))}::jsonb)
              AS chosen("studentId" uuid, "studentPackageId" uuid, "creditCost" int, position int)
            JOIN student_profiles student
              ON student.organization_id = ${access.id} AND student.id = chosen."studentId" AND student.status = 'active'
            LEFT JOIN student_packages p
              ON p.organization_id = student.organization_id AND p.student_id = student.id AND p.id = chosen."studentPackageId"
             AND p.lifecycle_status = 'active' AND p.valid_from <= ${input.startsAt}::timestamptz
             AND (p.valid_until IS NULL OR p.valid_until > ${input.startsAt}::timestamptz)
            WHERE chosen."studentPackageId" IS NULL OR p.id IS NOT NULL
            FOR SHARE OF student
          ), inserted AS (
            INSERT INTO attendance_records (
              organization_id, session_id, student_id, student_package_id,
              status, credit_cost, notes, recorded_by_user_id
            )
            SELECT ${access.id}, ${sessionId}, student_id, package_id, 'expected', credit_cost, '', ${actor.userId}
            FROM eligible
            RETURNING id, student_id, student_package_id, status, credit_cost, notes, updated_at
          )
          SELECT inserted.*, eligible.display_name, eligible.credit_unit
          FROM inserted JOIN eligible USING (student_id)
          ORDER BY eligible.position`;
        if (inserted.length !== input.attendees.length) {
          throw new TeachingApiException('RESOURCE_NOT_FOUND', 404, 'Active student or selected package not found');
        }
        const attendance = inserted.map(row => ({
          id: String(row.id), studentId: String(row.student_id), displayName: String(row.display_name),
          studentPackageId: row.student_package_id == null ? null : String(row.student_package_id),
          creditUnit: row.credit_unit == null ? null : String(row.credit_unit),
          status: String(row.status), creditCost: Number(row.credit_cost), notes: String(row.notes),
          updatedAt: iso(row.updated_at),
        }));
        await tx`
          INSERT INTO session_events (
            organization_id, session_id, event_type, actor_user_id, actor_role,
            actor_display_name, request_id, metadata
          ) VALUES (
            ${access.id}, ${sessionId}, 'scheduled', ${actor.userId}, ${access.role},
            ${actor.displayName}, ${requestId},
            ${sql.json({ groupId, teacherUserIds: input.teacherUserIds, attendeeCount: attendance.length })}
          )`;
        await tx`
          INSERT INTO teaching_audit_events (
            organization_id, actor_user_id, actor_role, actor_display_name,
            action, entity_type, entity_id, request_id, metadata
          ) VALUES (
            ${access.id}, ${actor.userId}, ${access.role}, ${actor.displayName},
            'session.create', 'teaching_session', ${sessionId}, ${requestId},
            ${sql.json({ groupId, startsAt: input.startsAt, teacherCount: teachers.length, attendeeCount: attendance.length })}
          )`;
        const result: MutationResult = {
          status: 201,
          body: { session: {
            id: sessionId, title: String(session.title), groupId, groupName,
            startsAt: iso(session.starts_at),
            endsAt: iso(session.ends_at),
            timezone: String(session.timezone), status: String(session.status), version: Number(session.version),
            teachers, attendance, attendanceCount: attendance.length,
            startedAt: null, completedAt: null, cancelledAt: null,
            createdAt: iso(session.created_at),
            updatedAt: iso(session.updated_at),
          } },
        };
        await completeIdempotency(tx, idem.id, result, 'teaching_session', sessionId);
        return result;
      }) as MutationResult;
    });
  },

  async saveAttendanceBatch(actor, slug, sessionId, input, idempotencyKey, requestHash, requestId) {
    return withDeniedAccessAudit(actor, slug, 'session.attendance.batch', requestId, async () => {
      await consumeMutationAttempt(actor.userId, 'session.attendance.batch', 240, '1 minute');
      return await sql.begin(async (tx) => {
        const access = await accessForWrite(tx, actor.userId, slug);
        requireWritable(access);
        const scope = requireSessionScope(access, 'session:manage');
        const sessions = scope === 'organization'
          ? await tx`
              SELECT s.id, s.status FROM teaching_sessions s
              WHERE s.organization_id = ${access.id} AND s.id = ${sessionId}
              FOR UPDATE OF s`
          : await tx`
              SELECT s.id, s.status FROM teaching_sessions s
              WHERE s.organization_id = ${access.id} AND s.id = ${sessionId}
                AND EXISTS (
                  SELECT 1 FROM teaching_campus_session_teachers assigned
                  WHERE assigned.organization_id = s.organization_id
                    AND assigned.session_id = s.id
                    AND assigned.teacher_user_id = ${actor.userId}
                )
              FOR UPDATE OF s`;
        if (!sessions.length) {
          if (scope === 'assigned') {
            const existing = await tx`
              SELECT 1 FROM teaching_sessions
              WHERE organization_id = ${access.id} AND id = ${sessionId}`;
            if (existing.length) throw new ConcealedTeachingPermissionDeniedException('Session not found');
          }
          throw new TeachingApiException('RESOURCE_NOT_FOUND', 404, 'Session not found');
        }
        const idem = await beginIdempotency(
          tx, actor.userId, access.id, `session.attendance.batch:${sessionId}`, idempotencyKey, requestHash,
        );
        if ('replay' in idem) return idem.replay;
        if (!['scheduled', 'in_progress'].includes(String(sessions[0].status))) {
          throw new TeachingApiException('CONFLICT', 409, 'Attendance cannot change after the session is closed');
        }
        const attendanceIds = [...input.records.map((item) => item.attendanceId)].sort();
        const lockedAttendance = await tx`
          SELECT id, student_package_id, status FROM attendance_records
          WHERE organization_id = ${access.id} AND session_id = ${sessionId}
            AND id IN ${sql(attendanceIds)}
          ORDER BY student_package_id NULLS LAST, id
          FOR UPDATE`;
        if (lockedAttendance.length !== attendanceIds.length) {
          throw new TeachingApiException('RESOURCE_NOT_FOUND', 404, 'Attendance record not found');
        }
        const previous = new Map(lockedAttendance.map(row => [String(row.id), row.status]));
        if (input.records.some(item => item.expectedStatus !== undefined && previous.get(item.attendanceId) !== item.expectedStatus)) {
          throw new TeachingApiException('CONFLICT', 409, 'Attendance changed. Review the session before saving it.');
        }
        const protectedLeave = await tx`
          SELECT attendance_id FROM leave_requests
          WHERE organization_id = ${access.id}
            AND attendance_id IN ${sql(attendanceIds)}
            AND status IN ('pending', 'approved')
          ORDER BY attendance_id
          FOR UPDATE`;
        if (protectedLeave.length) {
          throw new TeachingApiException(
            'CONFLICT', 409,
            'Pending or approved leave attendance must be changed through the leave workflow',
          );
        }
        const updated = await tx`
          UPDATE attendance_records a
          SET status = changes.status, recorded_by_user_id = ${actor.userId}
          FROM jsonb_to_recordset(${sql.json(input.records)}::jsonb) AS changes("attendanceId" uuid, status text)
          WHERE a.organization_id = ${access.id} AND a.session_id = ${sessionId} AND a.id = changes."attendanceId"
          RETURNING a.id, a.student_id, a.student_package_id, a.status, a.credit_cost, a.notes, a.updated_at`;
        const byId = new Map(updated.map(row => [String(row.id), row]));
        const saved = input.records.map(item => {
          const row = byId.get(item.attendanceId);
          if (!row) throw new TeachingApiException('RESOURCE_NOT_FOUND', 404, 'Attendance record not found');
          return {
            id: String(row.id), studentId: String(row.student_id),
            studentPackageId: row.student_package_id == null ? null : String(row.student_package_id),
            status: String(row.status), creditCost: Number(row.credit_cost),
            notes: row.notes == null ? null : String(row.notes),
            updatedAt: iso(row.updated_at),
          };
        });
        await tx`
          INSERT INTO session_events (
            organization_id, session_id, event_type, actor_user_id, actor_role,
            actor_display_name, request_id, metadata
          ) VALUES (
            ${access.id}, ${sessionId}, 'attendance_updated', ${actor.userId}, ${access.role},
            ${actor.displayName}, ${requestId}, ${sql.json({ count: saved.length })}
          )`;
        await tx`
          INSERT INTO teaching_audit_events (
            organization_id, actor_user_id, actor_role, actor_display_name,
            action, entity_type, entity_id, request_id, metadata
          ) VALUES (
            ${access.id}, ${actor.userId}, ${access.role}, ${actor.displayName},
            'session.attendance.batch', 'teaching_session', ${sessionId}, ${requestId},
            ${sql.json({ count: saved.length })}
          )`;
        const result: MutationResult = { status: 200, body: { attendance: saved } };
        await completeIdempotency(tx, idem.id, result, 'teaching_session', sessionId);
        return result;
      }) as MutationResult;
    });
  },

  async completeSession(actor, slug, sessionId, idempotencyKey, requestHash, requestId, expectedAttendance) {
    return withDeniedAccessAudit(actor, slug, 'session.complete', requestId, async () => {
      await consumeMutationAttempt(actor.userId, 'session.complete', 120, '1 minute');
      return await sql.begin(async (tx) => {
        const access = await accessForWrite(tx, actor.userId, slug);
        requireWritable(access);
        const scope = requireSessionScope(access, 'session:manage');
        const sessions = scope === 'organization'
          ? await tx`
              SELECT s.id, s.status, s.starts_at, s.completed_at
              FROM teaching_sessions s
              WHERE s.organization_id = ${access.id} AND s.id = ${sessionId}
              FOR UPDATE OF s`
          : await tx`
              SELECT s.id, s.status, s.starts_at, s.completed_at
              FROM teaching_sessions s
              WHERE s.organization_id = ${access.id} AND s.id = ${sessionId}
                AND EXISTS (
                  SELECT 1 FROM teaching_campus_session_teachers assigned
                  WHERE assigned.organization_id = s.organization_id
                    AND assigned.session_id = s.id
                    AND assigned.teacher_user_id = ${actor.userId}
                )
              FOR UPDATE OF s`;
        if (!sessions.length) {
          if (scope === 'assigned') {
            const existing = await tx`
              SELECT 1 FROM teaching_sessions
              WHERE organization_id = ${access.id} AND id = ${sessionId}`;
            if (existing.length) throw new ConcealedTeachingPermissionDeniedException('Session not found');
          }
          throw new TeachingApiException('RESOURCE_NOT_FOUND', 404, 'Session not found');
        }
        const idem = await beginIdempotency(
          tx, actor.userId, access.id, `session.complete:${sessionId}`, idempotencyKey, requestHash,
        );
        if ('replay' in idem) return idem.replay;
        const session = sessions[0] as Record<string, unknown>;
        if (session.status === 'cancelled') {
          throw new TeachingApiException('CONFLICT', 409, 'A cancelled session cannot be completed');
        }
        const attendanceRows = await tx`
          SELECT id, student_id, student_package_id, status, credit_cost
          FROM attendance_records
          WHERE organization_id = ${access.id} AND session_id = ${sessionId}
          ORDER BY student_package_id NULLS LAST, id
          FOR UPDATE`;
        // The client snapshot is a precondition only. All debits use the locked rows.
        if (expectedAttendance) {
          const expected = new Map(expectedAttendance.map(item => [item.attendanceId, item]));
          if (attendanceRows.length !== expected.size || attendanceRows.some(row => {
            const item = expected.get(String(row.id));
            return !item || item.studentId !== row.student_id || item.status !== row.status
              || item.studentPackageId !== row.student_package_id || item.creditCost !== Number(row.credit_cost);
          })) {
            throw new TeachingApiException('CONFLICT', 409, 'Attendance changed. Review the session before completing it.');
          }
        }
        if (session.status === 'completed') {
          const totals = await tx`
            SELECT COUNT(*)::int AS attendance_count, COALESCE(-SUM(delta), 0)::int AS total_credits
            FROM lesson_credit_ledger
            WHERE organization_id = ${access.id} AND session_id = ${sessionId} AND entry_type = 'consume'`;
          const result: MutationResult = {
            status: 200,
            body: { session: { id: sessionId, status: 'completed', completedAt: iso(session.completed_at) },
              consumption: { attendanceCount: Number(totals[0].attendance_count), totalCredits: Number(totals[0].total_credits) } },
          };
          await completeIdempotency(tx, idem.id, result, 'teaching_session', sessionId);
          return result;
        }
        if (!attendanceRows.length) {
          throw new TeachingApiException('CONFLICT', 409, 'Session needs attendance before completion');
        }
        const pendingLeaves = await tx`
          SELECT id FROM leave_requests
          WHERE organization_id = ${access.id} AND session_id = ${sessionId} AND status = 'pending'
          ORDER BY attendance_id, id
          FOR UPDATE`;
        if (pendingLeaves.length) {
          throw new TeachingApiException('CONFLICT', 409, 'Resolve pending leave requests before completion');
        }
        if (attendanceRows.some((row) => row.status === 'expected')) {
          throw new TeachingApiException('CONFLICT', 409, 'Resolve all expected attendance before completion');
        }
        await tx`
          SELECT id FROM makeup_attempts
          WHERE organization_id = ${access.id} AND target_session_id = ${sessionId}
            AND status = 'scheduled'
          ORDER BY id FOR UPDATE`;
        const billable = attendanceRows.filter(row =>
          (row.status === 'present' || row.status === 'late') && row.student_package_id != null);
        const packageIds = [...new Set(billable.map((row) => String(row.student_package_id)))].sort();
        const lockedPackages = packageIds.length
          ? await tx`
              SELECT id, student_id, lifecycle_status, valid_from, valid_until
              FROM student_packages
              WHERE organization_id = ${access.id} AND id IN ${sql(packageIds)}
              ORDER BY id
              FOR UPDATE`
          : [];
        const completed = await tx`
          UPDATE teaching_sessions
          SET status = 'completed', completed_at = NOW(), version = version + 1
          WHERE organization_id = ${access.id} AND id = ${sessionId}
          RETURNING completed_at`;
        // Read balances in a fresh statement after all package locks have been
        // acquired. A writer that committed while we waited must be visible here.
        const balances = packageIds.length ? await tx`
          SELECT student_package_id, SUM(delta)::int AS balance
          FROM lesson_credit_ledger
          WHERE organization_id = ${access.id} AND student_package_id IN ${sql(packageIds)}
          GROUP BY student_package_id` : [];
        const remaining = new Map(balances.map(row => [String(row.student_package_id), Number(row.balance)]));
        const byPackage = new Map(lockedPackages.map(row => [String(row.id), row]));
        const sessionStartsAt = Date.parse(iso(session.starts_at));
        let totalCredits = 0;
        for (const attendance of billable) {
          const packageId = String(attendance.student_package_id);
          const studentPackage = byPackage.get(packageId);
          if (!studentPackage || studentPackage.student_id !== attendance.student_id) {
            throw new TeachingApiException('RESOURCE_NOT_FOUND', 404, 'Student package not found');
          }
          if (
            studentPackage.lifecycle_status !== 'active' ||
            Date.parse(iso(studentPackage.valid_from)) > sessionStartsAt ||
            (studentPackage.valid_until != null && Date.parse(iso(studentPackage.valid_until)) <= sessionStartsAt)
          ) {
            throw new TeachingApiException('CONFLICT', 409, 'Student package is not active for the session time');
          }
          const creditCost = Number(attendance.credit_cost);
          const balance = remaining.get(packageId) ?? 0;
          if (balance < creditCost) {
            throw new TeachingApiException('CONFLICT', 409, 'Student package has insufficient credits');
          }
          remaining.set(packageId, balance - creditCost);
          totalCredits += creditCost;
        }
        if (billable.length) {
          // Debit only the locked attendance snapshot. The per-row ledger
          // trigger and unique attendance constraint still apply to every row.
          const debits = await tx`
            INSERT INTO lesson_credit_ledger (
              organization_id, student_package_id, student_id, entry_type, delta,
              attendance_id, session_id, idempotency_key, reason, actor_user_id,
              actor_role, actor_display_name, metadata
            )
            SELECT a.organization_id, a.student_package_id, a.student_id, 'consume', -a.credit_cost,
                   a.id, a.session_id, 'attendance:' || a.id::text,
                   'Session attendance', ${actor.userId}, ${access.role}, ${actor.displayName},
                   jsonb_build_object('attendanceStatus', a.status)
            FROM attendance_records a
            WHERE a.organization_id = ${access.id} AND a.session_id = ${sessionId}
              AND a.id IN ${sql(billable.map(row => String(row.id)))}
              AND a.student_package_id IS NOT NULL AND a.status IN ('present', 'late')
            ORDER BY a.student_package_id, a.id
            RETURNING attendance_id`;
          if (debits.length !== billable.length) {
            throw new TeachingApiException('CONFLICT', 409, 'Attendance changed before credit consumption');
          }
        }
        const resolvedMakeups = await tx`
          UPDATE makeup_attempts attempt
          SET status = CASE attendance.status
                WHEN 'present' THEN 'fulfilled'
                WHEN 'late' THEN 'fulfilled'
                ELSE 'failed'
              END,
              resolved_by_user_id = ${actor.userId},
              resolved_by_user_id_snapshot = ${actor.userId},
              resolved_by_display_name_snapshot = ${actor.displayName},
              resolved_by_role_snapshot = ${access.role},
              resolution_reason = CASE attendance.status
                WHEN 'present' THEN 'Target attendance completed'
                WHEN 'late' THEN 'Target attendance completed'
                ELSE 'Target attendance was not billable'
              END,
              resolved_at = NOW()
          FROM attendance_records attendance
          WHERE attempt.organization_id = ${access.id}
            AND attempt.target_session_id = ${sessionId}
            AND attempt.status = 'scheduled'
            AND attendance.organization_id = attempt.organization_id
            AND attendance.id = attempt.target_attendance_id
            AND attendance.status IN ('present', 'late', 'absent', 'excused')
          RETURNING attempt.id, attempt.status, attempt.source_session_id`;
        for (const makeup of resolvedMakeups) {
          await tx`INSERT INTO session_events (
            organization_id, session_id, event_type, actor_user_id, actor_role,
            actor_display_name, request_id, metadata
          ) VALUES (
            ${access.id}, ${sessionId},
            ${makeup.status === 'fulfilled' ? 'makeup_fulfilled' : 'makeup_failed'},
            ${actor.userId}, ${access.role}, ${actor.displayName}, ${requestId},
            ${sql.json({ makeupAttemptId: String(makeup.id), sourceSessionId: String(makeup.source_session_id) })}
          )`;
        }
        await tx`
          INSERT INTO session_events (
            organization_id, session_id, event_type, actor_user_id, actor_role,
            actor_display_name, request_id, metadata
          ) VALUES (
            ${access.id}, ${sessionId}, 'completed', ${actor.userId}, ${access.role},
            ${actor.displayName}, ${requestId},
            ${sql.json({ attendanceCount: billable.length, totalCredits })}
          )`;
        await tx`
          INSERT INTO teaching_audit_events (
            organization_id, actor_user_id, actor_role, actor_display_name,
            action, entity_type, entity_id, request_id, metadata
          ) VALUES (
            ${access.id}, ${actor.userId}, ${access.role}, ${actor.displayName},
            'session.complete', 'teaching_session', ${sessionId}, ${requestId},
            ${sql.json({ attendanceCount: billable.length, totalCredits })}
          )`;
        const result: MutationResult = {
          status: 200,
          body: { session: { id: sessionId, status: 'completed', completedAt: iso(completed[0].completed_at) },
            consumption: { attendanceCount: billable.length, totalCredits } },
        };
        await completeIdempotency(tx, idem.id, result, 'teaching_session', sessionId);
        return result;
      }) as MutationResult;
    });
  },

  async cancelSession(actor, slug, sessionId, input, idempotencyKey, requestHash, requestId) {
    return withDeniedAccessAudit(actor, slug, 'session.cancel', requestId, async () => {
      await consumeMutationAttempt(actor.userId, 'session.cancel', 120, '1 minute');
      return await sql.begin(async (tx) => {
        const access = await accessForWrite(tx, actor.userId, slug);
        requireWritable(access);
        const cancellation = await lockManagedCancellationGraph(tx, access, actor, sessionId);
        const { session } = cancellation;
        const attendanceRows = await tx`
          SELECT attendance.*, student.display_name
          FROM attendance_records attendance
          JOIN student_profiles student
            ON student.organization_id = attendance.organization_id
           AND student.id = attendance.student_id
          WHERE attendance.organization_id = ${access.id} AND attendance.session_id = ${sessionId}
          ORDER BY attendance.student_package_id NULLS LAST, attendance.id
          FOR UPDATE OF attendance`;
        const leaveRows = await tx`
          SELECT * FROM leave_requests
          WHERE organization_id = ${access.id} AND session_id = ${sessionId} AND status = 'pending'
          ORDER BY attendance_id, id FOR UPDATE`;
        const attemptRows = await tx`
          SELECT * FROM makeup_attempts
          WHERE organization_id = ${access.id} AND status = 'scheduled'
            AND (source_session_id = ${sessionId} OR target_session_id = ${sessionId})
          ORDER BY id FOR UPDATE`;
        const idem = await beginIdempotency(
          tx, actor.userId, access.id, `session.cancel:${sessionId}`,
          idempotencyKey, requestHash,
        );
        if ('replay' in idem) return idem.replay;
        if (session.status === 'completed') {
          throw new TeachingApiException('CONFLICT', 409, 'A completed session cannot be cancelled');
        }
        if (session.status !== 'cancelled') {
          await tx`
            UPDATE leave_requests SET
              status = 'cancelled', decision_reason = ${input.reason},
              decided_by_user_id = ${actor.userId}, decided_by_user_id_snapshot = ${actor.userId},
              decided_by_display_name_snapshot = ${actor.displayName},
              decided_by_role_snapshot = ${access.role}, decided_at = NOW()
            WHERE organization_id = ${access.id} AND session_id = ${sessionId} AND status = 'pending'`;
          await tx`
            UPDATE makeup_attempts SET
              status = 'cancelled', resolved_by_user_id = ${actor.userId},
              resolved_by_user_id_snapshot = ${actor.userId},
              resolved_by_display_name_snapshot = ${actor.displayName},
              resolved_by_role_snapshot = ${access.role},
              resolution_reason = ${input.reason}, resolved_at = NOW()
            WHERE organization_id = ${access.id} AND status = 'scheduled'
              AND (source_session_id = ${sessionId} OR target_session_id = ${sessionId})`;
          await tx`
            UPDATE teaching_sessions
            SET status = 'cancelled', cancelled_at = NOW(), version = version + 1
            WHERE organization_id = ${access.id} AND id = ${sessionId}`;
          if (leaveRows.length) {
            await tx`INSERT INTO session_events (
              organization_id, session_id, event_type, actor_user_id, actor_role,
              actor_display_name, request_id, metadata
            ) VALUES (
              ${access.id}, ${sessionId}, 'leave_cancelled', ${actor.userId}, ${access.role},
              ${actor.displayName}, ${requestId}, ${sql.json({ count: leaveRows.length, reason: input.reason })}
            )`;
          }
          if (attemptRows.length) {
            await tx`INSERT INTO session_events (
              organization_id, session_id, event_type, actor_user_id, actor_role,
              actor_display_name, request_id, metadata
            ) VALUES (
              ${access.id}, ${sessionId}, 'makeup_cancelled', ${actor.userId}, ${access.role},
              ${actor.displayName}, ${requestId}, ${sql.json({ count: attemptRows.length, reason: input.reason })}
            )`;
          }
          await tx`INSERT INTO session_events (
            organization_id, session_id, event_type, actor_user_id, actor_role,
            actor_display_name, request_id, metadata
          ) VALUES (
            ${access.id}, ${sessionId}, 'cancelled', ${actor.userId}, ${access.role},
            ${actor.displayName}, ${requestId}, ${sql.json({ reason: input.reason })}
          )`;
          await insertTrainingAudit(
            tx, access, actor, 'session.cancel', 'teaching_session', sessionId, requestId,
            { reason: input.reason, leaveRequestCount: leaveRows.length, makeupAttemptCount: attemptRows.length },
          );
        }
        const details = await tx`
          SELECT session.*,
            COALESCE((SELECT JSONB_AGG(JSONB_BUILD_OBJECT(
              'userId', teacher.teacher_user_id_snapshot,
              'displayName', teacher.teacher_display_name_snapshot,
              'role', teacher.role
            ) ORDER BY CASE teacher.role WHEN 'lead' THEN 0 WHEN 'assistant' THEN 1 ELSE 2 END,
              teacher.teacher_display_name_snapshot, teacher.id)
             FROM session_teachers teacher
             WHERE teacher.organization_id = session.organization_id
               AND teacher.session_id = session.id), '[]'::jsonb) AS teachers
          FROM teaching_sessions session
          WHERE session.organization_id = ${access.id} AND session.id = ${sessionId}`;
        const detail = details[0] as Record<string, unknown>;
        const resolvedAttempts = attemptRows.length
          ? await tx`
              SELECT * FROM makeup_attempts
              WHERE organization_id = ${access.id}
                AND id IN ${sql(attemptRows.map((row) => String(row.id)))}
              ORDER BY created_at DESC, id DESC`
          : [];
        const sessionJson: JsonObject = {
          id: sessionId, title: String(detail.title),
          ...sessionGroupToJson(detail),
          startsAt: iso(detail.starts_at),
          endsAt: iso(detail.ends_at), timezone: String(detail.timezone),
          status: String(detail.status), version: Number(detail.version),
          startedAt: detail.started_at == null ? null : iso(detail.started_at),
          completedAt: detail.completed_at == null ? null : iso(detail.completed_at),
          cancelledAt: detail.cancelled_at == null ? null : iso(detail.cancelled_at),
          teachers: detail.teachers as JsonValue,
          attendance: attendanceRows.map((row) => ({
            ...attendanceToJson(row as Record<string, unknown>), displayName: String(row.display_name),
          })),
          attendanceCount: attendanceRows.length,
          createdAt: iso(detail.created_at),
          updatedAt: iso(detail.updated_at),
        };
        const result: MutationResult = {
          status: 200,
          body: { session: sessionJson, makeupAttempts: resolvedAttempts.map(makeupAttemptToJson) },
        };
        await completeIdempotency(tx, idem.id, result, 'teaching_session', sessionId);
        return result;
      }) as MutationResult;
    });
  },
};
