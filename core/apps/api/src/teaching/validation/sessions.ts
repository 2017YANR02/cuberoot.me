import { TEACHING_ATTENDANCE_STATUSES, type TeachingAttendanceStatus } from '@cuberoot/shared/teaching';
import { type JsonObject, type CreateSessionInput, type AttendanceSnapshot, type AttendanceBatchInput, type LeaveRequestInput, type LeaveDecisionInput, type MakeupScheduleInput, type SessionCancelInput } from '../types.js';
import { requiredTimestamp, requiredUuid, optionalUuid, requiredUuidArray, requiredInteger, requiredString, validTimezone, assertOnlyKeys } from './common.js';
import { MAX_SESSION_ATTENDEES, MAX_SESSION_ROSTER } from '../constants.js';
import { TeachingApiException } from '../errors.js';

function attendanceBilling(item: JsonObject) {
  if (item.studentPackageId === null) {
    return { studentPackageId: null, creditCost: requiredInteger(item, 'creditCost', 0, 0) };
  }
  return {
    studentPackageId: requiredUuid(item, 'studentPackageId'),
    creditCost: requiredInteger(item, 'creditCost', 1, 1_000_000),
  };
}

export function parseExpectedAttendance(body: JsonObject): AttendanceSnapshot[] | undefined {
  assertOnlyKeys(body, ['expectedAttendance'], 'session completion');
  const raw = body.expectedAttendance;
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw) || !raw.length) {
    throw new TeachingApiException('INVALID_INPUT', 400, 'Expected at least one attendance record');
  }
  const seen = new Set<string>();
  return raw.map((entry) => {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
      throw new TeachingApiException('INVALID_INPUT', 400, 'Expected an attendance record');
    }
    const item = entry as JsonObject;
    assertOnlyKeys(item, ['attendanceId', 'studentId', 'status', 'studentPackageId', 'creditCost'], 'attendance snapshot');
    const attendanceId = requiredUuid(item, 'attendanceId');
    const status = TEACHING_ATTENDANCE_STATUSES.find(value => value === item.status);
    if (!status || seen.has(attendanceId)) {
      throw new TeachingApiException('INVALID_INPUT', 400, 'Invalid attendance status or duplicate attendance ID');
    }
    seen.add(attendanceId);
    return { attendanceId, studentId: requiredUuid(item, 'studentId'), status, ...attendanceBilling(item) };
  });
}

export function parseSessionInput(body: JsonObject): CreateSessionInput {
  const startsAt = requiredTimestamp(body, 'startsAt');
  const endsAt = requiredTimestamp(body, 'endsAt');
  if (new Date(endsAt).getTime() <= new Date(startsAt).getTime()) {
    throw new TeachingApiException('INVALID_INPUT', 400, 'endsAt must be after startsAt');
  }
  const rawTeacherIds = body.teacherUserIds ?? [];
  if (!Array.isArray(rawTeacherIds) || rawTeacherIds.length > 20) {
    throw new TeachingApiException('INVALID_INPUT', 400, 'teacherUserIds must contain at most 20 user IDs');
  }
  const teacherUserIds = rawTeacherIds.map((value) => {
    if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0) {
      throw new TeachingApiException('INVALID_INPUT', 400, 'teacherUserIds must contain positive integers');
    }
    return value;
  });
  if (new Set(teacherUserIds).size !== teacherUserIds.length) {
    throw new TeachingApiException('INVALID_INPUT', 400, 'teacherUserIds must not contain duplicates');
  }
  const rawAttendees = body.attendees ?? [];
  if (!Array.isArray(rawAttendees) || !rawAttendees.length || rawAttendees.length > MAX_SESSION_ATTENDEES) {
    throw new TeachingApiException('INVALID_INPUT', 400, `attendees must contain between 1 and ${MAX_SESSION_ATTENDEES} records`);
  }
  const attendees = rawAttendees.map((raw, index) => {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
      throw new TeachingApiException('INVALID_INPUT', 400, `attendees[${index}] must be an object`);
    }
    const item = raw as JsonObject;
    return {
      studentId: requiredUuid(item, 'studentId'),
      ...attendanceBilling(item),
    };
  });
  if (new Set(attendees.map((item) => item.studentId)).size !== attendees.length) {
    throw new TeachingApiException('INVALID_INPUT', 400, 'attendees must not repeat a student');
  }
  const session = {
    title: requiredString(body, 'title', 160),
    startsAt,
    endsAt,
    timezone: body.timezone === undefined ? null : validTimezone(requiredString(body, 'timezone', 64)),
    teacherUserIds,
    attendees,
  };
  const groupId = optionalUuid(body, 'groupId');
  if (groupId === null) {
    if (body.expectedGroupStudentIds !== undefined) {
      throw new TeachingApiException('INVALID_INPUT', 400, 'expectedGroupStudentIds requires a groupId');
    }
    return { ...session, groupId };
  }
  const expectedGroupStudentIds = requiredUuidArray(body, 'expectedGroupStudentIds', MAX_SESSION_ROSTER);
  const expected = new Set(expectedGroupStudentIds);
  if (attendees.some(attendee => !expected.has(attendee.studentId))) {
    throw new TeachingApiException('INVALID_INPUT', 400, 'Choose one or more students from the selected class');
  }
  return { ...session, groupId, expectedGroupStudentIds };
}

export function parseAttendanceBatchInput(body: JsonObject): AttendanceBatchInput {
  assertOnlyKeys(body, ['records'], 'attendance batch input');
  if (!Array.isArray(body.records) || body.records.length < 1) {
    throw new TeachingApiException('INVALID_INPUT', 400, 'records must contain at least one attendance update');
  }
  const records = body.records.map((raw, index) => {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
      throw new TeachingApiException('INVALID_INPUT', 400, `records[${index}] must be an object`);
    }
    const item = raw as JsonObject;
    assertOnlyKeys(item, ['attendanceId', 'status', 'expectedStatus'], `records[${index}]`);
    const expectedStatus = TEACHING_ATTENDANCE_STATUSES.find(value => value === item.expectedStatus);
    if (item.expectedStatus !== undefined && !expectedStatus) {
      throw new TeachingApiException('INVALID_INPUT', 400, `records[${index}].expectedStatus is invalid`);
    }
    if (typeof item.status !== 'string' || !['present', 'late', 'absent'].includes(item.status)) {
      throw new TeachingApiException(
        'INVALID_INPUT', 400,
        `records[${index}].status must be present, late, or absent; excused requires leave approval`,
      );
    }
    return {
      attendanceId: requiredUuid(item, 'attendanceId'),
      status: item.status as Extract<TeachingAttendanceStatus, 'present' | 'late' | 'absent'>,
      ...(expectedStatus && { expectedStatus }),
    };
  });
  if (new Set(records.map((item) => item.attendanceId)).size !== records.length) {
    throw new TeachingApiException('INVALID_INPUT', 400, 'records must not repeat an attendanceId');
  }
  return { records };
}

export function parseLeaveRequestInput(body: JsonObject): LeaveRequestInput {
  assertOnlyKeys(body, ['reason'], 'leave request input');
  return { reason: requiredString(body, 'reason', 500) };
}

export function parseLeaveDecisionInput(body: JsonObject): LeaveDecisionInput {
  assertOnlyKeys(body, ['decision', 'reason'], 'leave decision input');
  if (body.decision !== 'approved' && body.decision !== 'rejected') {
    throw new TeachingApiException('INVALID_INPUT', 400, 'decision must be approved or rejected');
  }
  return { decision: body.decision, reason: requiredString(body, 'reason', 500) };
}

export function parseMakeupScheduleInput(body: JsonObject): MakeupScheduleInput {
  assertOnlyKeys(body, ['targetSessionId', 'reason'], 'makeup schedule input');
  return {
    targetSessionId: requiredUuid(body, 'targetSessionId'),
    reason: requiredString(body, 'reason', 500),
  };
}

export function parseSessionCancelInput(body: JsonObject): SessionCancelInput {
  assertOnlyKeys(body, ['reason'], 'session cancellation input');
  return { reason: requiredString(body, 'reason', 500) };
}
