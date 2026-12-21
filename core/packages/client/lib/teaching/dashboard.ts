import { hasTeachingPermission } from '@cuberoot/shared/teaching';
import { TeachingApiError } from './errors';
import { organization } from './organizations';
import { orgPath } from './pagination';
import { sessionSummary } from './sessions';
import { request } from './transport';
import type { TeachingOrganizationDashboard } from './types';
import { exactRecord, integer, isoDate, isoTimestamp, nullableInteger, string, uuidString } from './validation';

export async function getTeachingOrganizationDashboard(
  orgSlug: string,
  signal?: AbortSignal,
): Promise<TeachingOrganizationDashboard> {
  const envelope = exactRecord(await request(orgPath(orgSlug, '/dashboard'), { signal }), ['dashboard'], 'dashboard');
  const item = exactRecord(envelope.dashboard, [
    'organization', 'today', 'memberCount', 'studentCount', 'groupCount', 'sessionCount',
    'completedCount', 'sessions', 'pendingLeaves', 'pendingReviews', 'draftReports',
  ], 'dashboard');
  const school = organization(item.organization);
  const sessionCount = nullableInteger(item.sessionCount, 'dashboard.sessionCount');
  const completedCount = nullableInteger(item.completedCount, 'dashboard.completedCount');
  if (school.slug !== orgSlug || school.status !== 'active' || !Array.isArray(item.sessions)
    || item.sessions.length > 5 || (sessionCount === null) !== (completedCount === null)
    || (completedCount ?? 0) + item.sessions.length > (sessionCount ?? 0)) {
    throw new TeachingApiError('INVALID_RESPONSE', 502, 'Invalid organization dashboard');
  }
  const sessions = item.sessions.map(sessionSummary);
  for (const session of sessions) {
    uuidString(session.id, 'session.id');
    isoTimestamp(session.startsAt, 'session.startsAt');
    isoTimestamp(session.endsAt, 'session.endsAt');
    if (session.endsAt <= session.startsAt || (session.status !== 'scheduled' && session.status !== 'in_progress')) {
      throw new TeachingApiError('INVALID_RESPONSE', 502, 'Invalid dashboard session');
    }
  }
  const leaves = item.pendingLeaves === null ? null
    : exactRecord(item.pendingLeaves, ['count', 'sessionId', 'title'], 'dashboard.pendingLeaves');
  const reviews = item.pendingReviews === null ? null
    : exactRecord(item.pendingReviews, ['count', 'assignmentId', 'studentId', 'title'], 'dashboard.pendingReviews');
  const reports = item.draftReports === null ? null
    : exactRecord(item.draftReports, ['count', 'reportId'], 'dashboard.draftReports');
  const studentCount = nullableInteger(item.studentCount, 'dashboard.studentCount');
  const groupCount = nullableInteger(item.groupCount, 'dashboard.groupCount');
  if ((studentCount !== null && !hasTeachingPermission(school.role, 'student:read'))
    || (groupCount !== null && !hasTeachingPermission(school.role, 'group:read'))
    || (sessionCount !== null && !hasTeachingPermission(school.role, 'session:read'))
    || (leaves && !hasTeachingPermission(school.role, 'session:manage'))
    || (reviews && !hasTeachingPermission(school.role, 'training:review'))
    || (reports && !hasTeachingPermission(school.role, 'report:manage'))) {
    throw new TeachingApiError('INVALID_RESPONSE', 502, 'Dashboard outside member scope');
  }
  return {
    organization: school,
    today: isoDate(item.today, 'dashboard.today'),
    memberCount: nullableInteger(item.memberCount, 'dashboard.memberCount'),
    studentCount,
    groupCount,
    sessionCount,
    completedCount,
    sessions,
    pendingLeaves: leaves && {
      count: integer(leaves.count, 'pendingLeaves.count', 1),
      sessionId: uuidString(leaves.sessionId, 'pendingLeaves.sessionId'),
      title: string(leaves.title, 'pendingLeaves.title'),
    },
    pendingReviews: reviews && {
      count: integer(reviews.count, 'pendingReviews.count', 1),
      assignmentId: uuidString(reviews.assignmentId, 'pendingReviews.assignmentId'),
      studentId: uuidString(reviews.studentId, 'pendingReviews.studentId'),
      title: string(reviews.title, 'pendingReviews.title'),
    },
    draftReports: reports && {
      count: integer(reports.count, 'draftReports.count', 1),
      reportId: uuidString(reports.reportId, 'draftReports.reportId'),
    },
  };
}
