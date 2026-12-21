import { expect, it, vi } from 'vitest';
import { platformNavigationHref } from '@/lib/platform-navigation';
import { getTeachingOrganizationDashboard } from '@/lib/teaching/dashboard';
import { listTeachingStudents } from '@/lib/teaching/organizations';
import { getTeachingSession, getTeachingSessionRoster, listTeachingSessions } from '@/lib/teaching/sessions';

const request = vi.hoisted(() => vi.fn());
vi.mock('@/lib/teaching/transport', () => ({ request, post: vi.fn() }));

it('preserves date, pagination and creation intent in the organization workspace', () => {
  expect(platformNavigationHref('/org/demo/sessions?date=2026-12-20&page=2'))
    .toBe('/platform/org/demo/schedule?date=2026-12-20&page=2');
  expect(platformNavigationHref('/en/org/demo/sessions?create=1')).toBe('/en/platform/org/demo/schedule?create=1');
  expect(platformNavigationHref('/org/demo/students?q=A%2BB&page=3')).toBe('/platform/org/demo/students?q=A%2BB&page=3');
  expect(platformNavigationHref('/org/demo/operations#credit-adjustments')).toBe('/platform/org/demo/operations#credit-adjustments');
});

it('sends filters to the existing paginated list endpoints and preserves the unfiltered URLs', async () => {
  const response = { sessions: [], students: [], total: 0, page: 1, pageSize: 25 };
  request.mockResolvedValue(response);
  await listTeachingSessions('demo', 2, 25, '2026-12-19');
  expect(request).toHaveBeenLastCalledWith('/v1/teaching/organizations/demo/sessions?page=2&pageSize=25&date=2026-12-19');
  await listTeachingSessions('demo');
  expect(request).toHaveBeenLastCalledWith('/v1/teaching/organizations/demo/sessions?page=1&pageSize=25');
  await listTeachingSessions('demo', 1, 25, '2026-12-19', 'class-a');
  expect(request).toHaveBeenLastCalledWith('/v1/teaching/organizations/demo/sessions?page=1&pageSize=25&date=2026-12-19&groupId=class-a');
  await listTeachingStudents('demo', 3, 25, ' A+B ');
  expect(request).toHaveBeenLastCalledWith('/v1/teaching/organizations/demo/students?page=3&pageSize=25&q=A%2BB');
  await listTeachingStudents('demo');
  expect(request).toHaveBeenLastCalledWith('/v1/teaching/organizations/demo/students?page=1&pageSize=25');
});

it('continues a direct roster by student ID and rejects a repeated cursor', async () => {
  const startsAt = '2099-01-01T08:00:00Z';
  const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const student = { id, displayName: 'Z', externalRef: null, packages: [], hasPackages: false };
  const first = { groupId: null, startsAt, students: [student], next: id };
  const other = { ...student, id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', displayName: 'A' };
  request.mockResolvedValueOnce(first).mockResolvedValueOnce({ ...first, students: [other], next: null });
  expect((await getTeachingSessionRoster('demo', null, startsAt)).students).toEqual([other, student]);
  expect(request).toHaveBeenLastCalledWith('/v1/teaching/organizations/demo/session-roster?startsAt=' +
    encodeURIComponent(startsAt) + '&after=' + id, { signal: undefined });
  request.mockResolvedValueOnce(first).mockResolvedValueOnce(first);
  await expect(getTeachingSessionRoster('demo', null, startsAt)).rejects.toThrow();
});

it('reads substitute teacher snapshots on the dashboard, schedule and details without widening membership roles', async () => {
  const organization = {
    id: 'school', name: 'School', slug: 'demo', version: 1, status: 'active', timezone: 'Asia/Shanghai', role: 'teacher',
  };
  const teacher = { userId: 12, displayName: 'Local teacher', role: 'substitute' };
  const session = {
    groupId: '41d2ec6d-5007-435d-984a-49416e2d0146', groupName: 'Class A',
    id: '11b53a25-a95c-4c43-a1e5-19ba1ab8814c', title: 'Lesson', startsAt: '2026-12-19T02:00:00.000Z',
    endsAt: '2026-12-19T03:00:00.000Z', timezone: organization.timezone, status: 'scheduled', version: 1,
    startedAt: null, completedAt: null, cancelledAt: null, attendanceCount: 0, teachers: [teacher],
    createdAt: '2026-12-18T02:00:00.000Z', updatedAt: '2026-12-18T02:00:00.000Z',
  };
  const dashboard = {
    organization, today: '2026-12-19', memberCount: 1, studentCount: 0, groupCount: 0,
    sessionCount: 1, completedCount: 0, sessions: [session], pendingLeaves: null, pendingReviews: null, draftReports: null,
  };
  request.mockResolvedValueOnce({ dashboard })
    .mockResolvedValueOnce({ sessions: [session], total: 1, page: 1, pageSize: 25 })
    .mockResolvedValueOnce({ session: { ...session, attendance: [] } })
    .mockResolvedValueOnce({ dashboard: { ...dashboard, organization: { ...organization, role: 'substitute' } } })
    .mockResolvedValueOnce({ session: { ...session, attendance: [], teachers: [{ ...teacher, role: 'unknown' }] } });
  await expect(getTeachingOrganizationDashboard('demo')).resolves.toMatchObject({ sessions: [{ teachers: [teacher] }] });
  await expect(listTeachingSessions('demo')).resolves.toMatchObject({ items: [{ teachers: [teacher] }] });
  await expect(getTeachingSession('demo', session.id)).resolves.toMatchObject({ teachers: [teacher], groupName: 'Class A', groupId: session.groupId });
  await expect(getTeachingOrganizationDashboard('demo')).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  await expect(getTeachingSession('demo', session.id)).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  request.mockResolvedValueOnce({ sessions: [session], total: 1, page: 1, pageSize: 25 });
  await expect(listTeachingSessions('demo', 1, 25, undefined, 'another')).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
});

it('handles calendar-day changes, missing times and both occurrences of a repeated hour', async () => {
  const { lessonStarts, durationUntil, lessonRange } = await import('@/lib/teaching/lesson-time');
  const zone = 'America/New_York';
  expect(lessonStarts('2026-03-08', '02:30', zone)).toEqual([]);
  expect(lessonStarts('2026-11-01', '01:30', zone).map(at => at.toISOString()))
    .toEqual(['2026-11-01T05:30:00.000Z', '2026-11-01T06:30:00.000Z']);
  const [start] = lessonStarts('2026-12-31', '23:30', 'Asia/Shanghai');
  expect(durationUntil(start, '00:45', 'Asia/Shanghai')).toBe(75);
  expect(lessonRange({ startsAt: start.toISOString(), endsAt: '2026-12-31T16:45:00Z', timezone: 'Asia/Shanghai' }))
    .toBe('2026-12-31 23:30 – 2027-01-01 00:45 (Asia/Shanghai)');
});
