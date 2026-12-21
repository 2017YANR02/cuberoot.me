// @vitest-environment jsdom
import { act, createElement as h, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  role: 'owner', status: 'suspended', sessionStatus: 'scheduled', t: (zh: string) => zh,
  options: vi.fn(), makeups: vi.fn(), candidates: vi.fn(), markRead: vi.fn(), messages: vi.fn(),
  userId: 1, session: vi.fn(), leave: vi.fn(), save: vi.fn(), complete: vi.fn(), changeLead: vi.fn(),
  targets: vi.fn(), search: vi.fn(), sendInvite: vi.fn(),
  noLead: false, noCampus: false, campusOptional: false, newSchool: false, join: vi.fn(), setCampus: vi.fn(),
}));
vi.mock('@/lib/friends-api', () => ({ searchFriendUsers: state.search }));
vi.mock('@/lib/account-avatar', () => ({ resolveAccountAvatar: () => ({ src: '/avatar' }) }));
vi.mock('@/hooks/useT', () => ({ useT: () => state.t }));
vi.mock('@/lib/auth-store', () => ({ subscribeAuthUser: () => () => {}, useAuthUser: () => ({ uid: state.userId }), getSessionToken: () => 'session-' + state.userId, getAuthUser: () => ({ uid: state.userId }) }));
vi.mock('@/i18n/tr', () => ({ tr: ({ zh }: { zh: string }) => zh }));
vi.mock('next/dynamic', () => ({ default: () => () => null }));
vi.mock('next/navigation', () => ({ useParams: () => ({
  orgSlug: 'demo', studentId: 's', groupId: 'g', sessionId: 'lesson', conversationId: 'c',
  assignmentId: 'a', templateId: 't', reportId: 'r', lang: 'zh',
}) }));
vi.mock('@/components/AppLink', () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => h('a', { href }, children),
}));
vi.mock('@/components/UserIdLabel', () => ({ UserIdLabel: () => null }));
vi.mock('@/components/ContentSkeleton', () => ({ ContentSkeleton: () => null }));
vi.mock('@/components/teaching/TrainingDailyBoard', () => ({ default: () => null }));
vi.mock('@/components/teaching/WeeklyReportSections', () => ({
  default: () => 'Weekly summary', teachingVisibilityLabel: () => 'Staff',
}));
vi.mock('@/app/[lang]/org/_components/OrgWorkspace', () => ({
  default: ({ children }: { children: (org: object) => ReactNode }) => children({ role: state.role, status: state.status }),
}));
vi.mock('@/app/[lang]/org/_components/TrainingAssignmentForm', () => ({ default: () => h('form') }));
vi.mock('@/lib/teaching-training', async original => ({
  ...await original<typeof import('@/lib/teaching-training')>(),
  trainingSourceLabel: () => 'Timer',
}));
vi.mock('@/lib/speed-training/tracks', () => ({ TRACKS: [] }));
vi.mock('@/lib/notifications-unread', () => ({ refreshNotificationsUnread: vi.fn() }));

vi.mock('@/lib/teaching-saas-api', () => {
  const when = '2026-08-13T00:00:00.000Z';
  const student = { id: 's', displayName: 'Learner', status: 'active', accountUserId: null };
  const teacher = { displayName: 'Assigned teacher', role: 'teacher' };
  const page = (items: unknown[]) => ({ items, total: items.length, page: 1, pageSize: 25 });
  const conversation = {
    id: 'c', subject: 'Homework', createdBy: teacher, createdAt: when, lastMessageAt: when,
    lastReadSequence: 0, lastMessageSequence: 1, unreadCount: 1,
  };
  return {
    TeachingApiError: class extends Error {},
    getTeachingStudent: async () => state.join.mock.calls.length ? { ...student, groups: [
      { groupId: 'g', groupName: 'Class', campusId: 'east', campusName: 'East' },
    ] } : student,
    listTeachingGroups: async () => page(state.newSchool ? [] : [{ id: 'g', name: 'Class', campusId: 'east', status: 'active' }]),
    createTeachingStudentAccountIdInvite: state.sendInvite,
    createTeachingGroupMembership: state.join,
    getTeachingGroup: async () => ({ id: 'g', name: 'Class', campusId: state.noCampus ? null : 'east', campusOptional: state.campusOptional, status: 'active',
      leads: state.noLead ? [] : [{ assignmentId: 'a1', userId: 1, displayName: 'Assigned teacher', current: true, startsAt: '2020-01-01T00:00:00Z', endsAt: null }] }),
    changeTeachingGroupLead: state.changeLead,
    setTeachingGroupCampus: state.setCampus,
    listTeachingCampuses: async () => page(state.newSchool ? [] : [{ id: 'east', name: 'East', status: 'active' }]),
    listTeachingGroupMemberships: async () => page([{ id: 'm', student, effectiveFrom: when, effectiveTo: null }]),
    getCurrentTeachingStudentAccountBindingInvite: async () => state.newSchool ? null : ({ id: 'inv', status: 'pending', expiresAt: new Date(Date.now() + 3600000).toISOString() }),
    listTeachingTeacherAssignments: async () => page([{ id: 'teacher', teacher, effectiveFrom: '2020-01-01T00:00:00.000Z', effectiveTo: null }]),
    listTeachingMembers: state.options,
    listTeachingStudents: state.options,
    getTeachingWeeklyReport: async () => ({
      status: 'draft', visibility: 'staff_only', studentDisplayNameSnapshot: student.displayName, generatedByRoleSnapshot: 'owner', generatedAt: when,
    }),
    getTeachingTrainingTemplate: async () => ({ name: 'Practice template', status: 'active' }),
    listTeachingTrainingTemplateVersions: async () => page([]),
    getTeachingTrainingAssignment: async () => ({
      assignment: { id: 'a', expectedCount: 5, scheduleKind: 'once', title: 'Practice assignment', status: 'published', startsAt: when }, templateVersion: { toolConfig: {} }, goals: [],
    }),
    listTeachingTrainingAssignmentTargets: state.targets,
    listTeachingTrainingTargetEvidence: async () => page([{
      id: 'attempt', localDate: '2026-08-13', occurredAt: when, activity: 'solve',
      durationMs: 30000, resultMs: 30000, success: true, trustLevel: 'self_reported',
    }]),
    listTeachingTrainingTargetReviews: async () => page([{
      id: 'review', feedback: 'Good work', status: 'accepted', revision: 1, createdAt: when, rating: null,
    }]),
    saveTeachingAttendanceBatch: state.save, completeTeachingSession: state.complete,
    getTeachingSession: async () => state.session() ?? ({
      id: 'lesson', title: 'Lesson', timezone: 'Asia/Shanghai', startsAt: when, endsAt: when, status: state.sessionStatus, teachers: [teacher],
      attendance: [{ id: 'attendance', studentId: 's', displayName: 'Learner', status: 'excused', creditCost: 1 }],
    }),
    listTeachingLessonFeedback: async () => page([{
      id: 'feedback', summary: 'Previous feedback', revision: 1, visibility: 'staff_only', createdAt: when,
    }]),
    listTeachingLeaveRequests: async () => state.leave() ?? page(['approved', 'pending'].map(status => ({
      id: status, studentId: 's', requestedBy: teacher, createdAt: when, attendanceId: 'attendance', status,
    }))),
    listTeachingMakeupAttempts: state.makeups,
    listTeachingMakeupCandidates: state.candidates,
    listTeachingConversations: async () => ({ conversations: [conversation], page: 1, pageSize: 25, total: 1 }),
    getTeachingConversation: async () => ({ conversation }),
    listTeachingConversationMessages: state.messages,
    markTeachingConversationRead: state.markRead,
  };
});

import Student from '@/app/[lang]/org/[orgSlug]/students/[studentId]/page';
import Group from '@/app/[lang]/org/[orgSlug]/classes/[groupId]/page';
import Session from '@/app/[lang]/org/[orgSlug]/sessions/[sessionId]/page';
import Report from '@/app/[lang]/org/[orgSlug]/reports/[reportId]/page';
import Assignment from '@/app/[lang]/org/[orgSlug]/training/assignments/[assignmentId]/page';
import Review from '@/app/[lang]/org/[orgSlug]/training/assignments/[assignmentId]/students/[studentId]/page';
import Template from '@/app/[lang]/org/[orgSlug]/training/templates/[templateId]/page';
import Conversations from '@/app/[lang]/org/[orgSlug]/students/[studentId]/messages/page';
import Thread from '@/app/[lang]/org/[orgSlug]/students/[studentId]/messages/[conversationId]/page';

let host: HTMLDivElement;
let root: Root;
async function mount(page: () => ReactNode) {
  await act(async () => root.render(h(NuqsTestingAdapter, { children: h(page) })));
}

beforeEach(() => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.clearAllMocks();
  host = document.createElement('div');
  root = createRoot(host);
  state.role = 'owner';
  state.status = 'suspended';
  state.userId = 1;
  state.noLead = false;
  state.noCampus = false;
  state.campusOptional = false;
  state.newSchool = false;
  state.targets.mockReset().mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 });
  state.session.mockReset();
  state.leave.mockReset();
  state.sessionStatus = 'scheduled';
  state.makeups.mockResolvedValue({ items: [{ id: 'attempt', reason: 'Prior makeup', status: 'scheduled', targetSessionId: 'next' }] });
  state.candidates.mockResolvedValue({ items: [] });
  state.markRead.mockResolvedValue({ read: { lastReadSequence: 1 } });
  state.messages.mockResolvedValue({ messages: [], hasMore: false, nextAfterSequence: 1 });
  state.options.mockResolvedValue({ items: [], total: 0 });
});
afterEach(async () => { await act(async () => root.unmount()); });

it.each([
  { page: Student, name: 'student', text: '待使用邀请' },
  { page: Group, name: 'class', text: 'Learner' },
  { page: Report, name: 'report', text: 'Weekly summary' },
  { page: Assignment, name: 'assignment', text: 'Practice assignment' },
  { page: Review, name: 'review', text: 'Good work' },
  { page: Template, name: 'template', text: 'Practice template' },
  { page: Conversations, name: 'conversations', text: 'Homework' },
  { page: Thread, name: 'thread', text: 'Homework' },
])('preserves $name records without mounting write actions for a suspended organization', async ({ page, text }) => {
  await mount(page);
  expect(host.textContent).toContain(text);
  if (page === Student || page === Group) {
    expect(host.textContent).toContain('Assigned teacher');
    expect(host.textContent).not.toContain('已结束');
  }
  expect(state.options).not.toHaveBeenCalled();
  expect(state.markRead).not.toHaveBeenCalled();
  expect(host.querySelector('form, button, textarea')).toBeNull();
});

it.each(['scheduled', 'completed'])('keeps makeup and feedback history for archived %s sessions without mutations', async status => {
  state.status = 'archived';
  state.sessionStatus = status;
  await mount(Session);
  expect(host.textContent).toContain('Prior makeup');
  expect(host.textContent).toContain('Previous feedback');
  expect(host.textContent).toContain('待审批');
  expect(host.querySelector('button, textarea, input, form select')).toBeNull();
  expect(state.makeups).toHaveBeenCalledWith('demo', 'lesson', 'attendance');
  expect(state.candidates).not.toHaveBeenCalled();
});

it.each([true, false])('lets owners fill a vacant lead or replace one, never end it (vacant=%s)', async vacant => {
  state.status = 'active';
  state.noLead = vacant;
  state.options.mockResolvedValue({ items: [1, 2].map(userId => ({
    userId, role: 'teacher', displayName: 'Lead ' + userId, status: 'active', campusIds: ['east'],
  })), total: 2 });
  state.changeLead.mockResolvedValue({ id: 'g', name: 'Class', campusId: 'east', status: 'active',
    leads: [{ assignmentId: 'a2', userId: 2, displayName: 'Lead 2', current: true, startsAt: '2020-01-01T00:00:00Z', endsAt: null }] });
  await mount(Group);
  expect(state.options).not.toHaveBeenCalled();
  expect(host.textContent).toContain('邀请学员');
  expect(host.querySelector('[name=studentId]')).toBeNull();
  expect(host.textContent).toContain('结束分班');
  expect(host.textContent).not.toContain('结束负责');
  expect(host.querySelector('form')).toBeNull();
  const action = [...host.querySelectorAll('button')].find(button => button.textContent === (vacant ? '设置负责人' : '更换负责人'))!;
  await act(async () => action.click());
  const dialog = document.querySelector<HTMLElement>('[role=dialog]')!;
  expect(dialog.querySelector('input[type=datetime-local]')).toBeNull();
  const select = dialog.querySelector<HTMLSelectElement>('[name=teacherUserId]')!;
  if (!vacant) expect(select.querySelector('option[value="1"]')).toBeNull();
  await act(async () => { select.value = '2'; select.dispatchEvent(new Event('change', { bubbles: true })); });
  await act(async () => dialog.querySelector<HTMLButtonElement>('button[type=submit]')!.click());
  expect(state.changeLead).toHaveBeenCalledExactlyOnceWith('demo', 'g', {
    teacherUserId: 2, expectedAssignmentIds: vacant ? [] : ['a1'],
  }, expect.any(String));
  expect(host.textContent).toContain('Lead 2');
  expect(host.textContent).toContain('更换负责人');
});

it('lets a class operate with no campus and switch its lead without placing the class', async () => {
  state.status = 'active';
  state.newSchool = state.noCampus = state.campusOptional = true;
  state.options.mockResolvedValue({ items: [{ userId: 2, role: 'teacher', displayName: 'Teacher', status: 'active', campusIds: [] }], total: 1 });
  state.changeLead.mockResolvedValue({ id: 'g', name: 'Class', campusId: null, campusOptional: true, status: 'active',
    leads: [{ assignmentId: 'a2', userId: 2, displayName: 'Teacher', current: true, endsAt: null }] });
  await mount(Group);
  expect(host.textContent).toContain('邀请学员');
  expect(host.querySelector('a[href="/org/demo/sessions?groupId=g&create=1"]')).toBeTruthy();
  expect(host.textContent).toContain('布置任务');
  expect(host.textContent).not.toContain('请先设置校区');
  await act(async () => [...host.querySelectorAll('button')].find(b => b.textContent === '修改负责人或校区')!.click());
  const dialog = document.querySelector<HTMLElement>('[role=dialog]')!;
  expect(dialog.querySelector('[name=campusId]')).toBeNull();
  const select = dialog.querySelector<HTMLSelectElement>('[name=teacherUserId]')!;
  await act(async () => { select.value = '2'; select.dispatchEvent(new Event('change', { bubbles: true })); });
  await act(async () => dialog.querySelector<HTMLButtonElement>('button[type=submit]')!.click());
  expect(state.changeLead).toHaveBeenCalledExactlyOnceWith('demo', 'g', {
    teacherUserId: 2, expectedAssignmentIds: ['a1'],
  }, expect.any(String));
  expect(state.setCampus).not.toHaveBeenCalled();
});

it('places an old class and confirms the new campus lead in a single operation', async () => {
  state.status = 'active';
  state.noCampus = true;
  state.options.mockResolvedValue({ items: [{ userId: 2, role: 'teacher', displayName: 'Lee', status: 'active', campusIds: ['east'] }], total: 1 });
  state.setCampus.mockResolvedValue({ id: 'g', name: 'Class', campusId: 'east', status: 'active',
    leads: [{ assignmentId: 'a2', userId: 2, displayName: 'Lee', current: true, endsAt: null }] });
  await mount(Group);
  const action = [...host.querySelectorAll('button')].find(button => button.textContent === '设置校区和负责人')!;
  await act(async () => action.click());
  const dialog = document.querySelector<HTMLElement>('[role=dialog]')!;
  const submit = dialog.querySelector<HTMLButtonElement>('button[type=submit]')!;
  for (const [name, value] of [['campusId', 'east'], ['teacherUserId', '2']]) {
    expect(submit.disabled).toBe(true);
    const select = dialog.querySelector<HTMLSelectElement>(`[name=${name}]`)!;
    await act(async () => { select.value = value; select.dispatchEvent(new Event('change', { bubbles: true })); });
  }
  await act(async () => submit.click());
  expect(state.setCampus).toHaveBeenCalledExactlyOnceWith('demo', 'g', {
    campusId: 'east', teacherUserId: 2, expectedAssignmentIds: ['a1'],
  }, expect.any(String));
  expect(state.changeLead).not.toHaveBeenCalled();
  expect(host.textContent).toContain('Lee');
});

it('does not offer lead changes to the assigned teacher', async () => {
  state.role = 'teacher';
  state.status = 'active';
  await mount(Group);
  expect(host.textContent).toContain('Assigned teacher');
  expect(host.textContent).not.toContain('更换负责人');
  expect(state.options).not.toHaveBeenCalled();
});

it.each(['加入班级', '邀请学员'])('keeps optional controls inside the %s dialog for a new school', async action => {
  state.status = 'active';
  state.newSchool = true;
  await mount(Student);
  expect(host.querySelector('select')).toBeNull();
  await act(async () => [...host.querySelectorAll('button')].find(button => button.textContent === action)!.click());
  const dialog = document.querySelector('[role=dialog]')!;
  if (action === '加入班级') {
    expect(dialog.querySelector('select, button[type=submit]')).toBeNull();
    expect(dialog.querySelector('a[href="/org/demo/classes?create=1"]')).toBeTruthy();
  } else {
    expect(dialog.querySelector<HTMLSelectElement>('select[name=expiresInMinutes]')?.value).toBe('1440');
    expect(dialog.textContent).toContain('生成邀请链接');
  }
});

it.each(['42', '2020demo01'])('sends an invitation only after selecting the exact account for %s', async query => {
  state.status = 'active';
  state.newSchool = true;
  state.search.mockResolvedValue([
    { userId: 421, wcaId: '2020ABCD01', name: query },
    { userId: 42, wcaId: '2020DEMO01', name: 'Learner account' },
  ]);
  state.sendInvite.mockResolvedValue({ id: 'direct', status: 'pending', targetUserId: 42,
    expiresAt: new Date(Date.now() + 3600000).toISOString() });
  await mount(Student);
  await act(async () => [...host.querySelectorAll('button')].find(button => button.textContent === '邀请学员')!.click());
  const dialog = document.querySelector('[role=dialog]')!;
  await act(async () => [...dialog.querySelectorAll('button')].find(button => button.textContent === '按 ID 邀请')!.click());
  const input = dialog.querySelector<HTMLInputElement>('input[type=search]')!;
  const submit = dialog.querySelector<HTMLButtonElement>('button[type=submit]')!;
  expect(submit.disabled).toBe(true);
  vi.useFakeTimers();
  try {
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, query);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => vi.advanceTimersByTimeAsync(320));
  } finally { vi.useRealTimers(); }
  const matches = dialog.querySelectorAll<HTMLButtonElement>('.org-member-matches button');
  expect(matches).toHaveLength(1);
  await act(async () => matches[0].click());
  expect(state.sendInvite).not.toHaveBeenCalled();
  expect(submit.disabled).toBe(false);
  await act(async () => submit.click());
  expect(state.sendInvite).toHaveBeenCalledExactlyOnceWith('demo', 's', 1440, 42);
  expect(host.textContent).toContain('已邀请 ID 42');
  expect(host.textContent).not.toContain('复制邀请链接');
});

it('lets the owner schedule an unlinked student directly and add a class later', async () => {
  state.status = 'active';
  await mount(Student);
  expect(host.querySelector('a[href="/org/demo/sessions?studentId=s&create=1"]')).toBeTruthy();
  await act(async () => [...host.querySelectorAll('button')].find(button => button.textContent === '加入班级')!.click());
  const select = document.querySelector<HTMLSelectElement>('[role=dialog] [name=groupId]')!;
  await act(async () => {
    select.value = 'g';
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await act(async () => select.form!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
  expect(state.join).toHaveBeenCalledWith('demo', 'g', { studentId: 's' }, expect.any(String));
  expect(host.querySelector('a[href="/org/demo/classes/g"]')).toBeTruthy();
});

it.each([
  { page: Student, target: 'studentId=s' },
  { page: Group, target: 'groupId=g' },
])('offers a preselected assignment for $target only to authorized instructors', async ({ page, target }) => {
  const selector = `a[href="/org/demo/training?create=1&${target}"]`;
  state.role = 'teacher';
  await mount(page);
  expect(host.querySelector(selector)).toBeNull();
  state.status = 'active';
  await mount(page);
  expect(host.querySelector(selector)?.textContent).toBe('布置任务');
  state.role = 'assistant';
  await mount(page);
  expect(host.querySelector(selector)).toBeNull();
});

it('refreshes individual homework progress automatically and manually without blanking the roster', async () => {
  vi.useFakeTimers();
  state.status = 'active';
  const page = (count: number) => ({
    items: [{ id: 'target', targetKind: 'student', studentId: 's', studentDisplayNameSnapshot: 'Learner',
      progress: { count, attempts: count, linked: true, completed: count >= 5 }, evidenceCount: String(count) }],
    total: 1, page: 1, pageSize: 25,
  });
  const next = Promise.withResolvers<unknown>();
  state.targets.mockResolvedValueOnce(page(0)).mockReturnValueOnce(next.promise).mockResolvedValueOnce(page(5));
  try {
    await mount(Assignment);
    expect(state.targets).toHaveBeenCalledWith('demo', 'a', 1, 25, 'student');
    expect(host.textContent).toContain('未开始');
    await act(async () => vi.advanceTimersByTimeAsync(15000));
    expect(state.targets).toHaveBeenCalledTimes(2);
    expect(host.textContent).toContain('Learner');
    await act(async () => next.resolve(page(3)));
    expect(host.textContent).toContain('3 / 5');
    expect(host.textContent).toContain('进行中');
    await act(async () => host.querySelector<HTMLButtonElement>('.practice-progress button')!.click());
    expect(host.textContent).toContain('已完成');
    expect(host.querySelector('progress')?.value).toBe(5);
  } finally { vi.useRealTimers(); }
});

it('does not reintroduce assignment access through the read-only state', async () => {
  state.role = 'teacher';
  await mount(Student);
  expect(host.textContent).toContain('Learner');
  expect(host.textContent).not.toContain('Assigned teacher');
  expect(host.textContent).not.toContain('待使用邀请');
});

it('marks an active conversation as read and allows replies under the existing permission', async () => {
  state.status = 'active';
  await mount(Thread);
  expect(state.markRead).toHaveBeenCalledOnce();
  expect(host.querySelector('form textarea')).toBeTruthy();
});

it.each(['unmount', 'account'])('stops a pending message page from marking a different session read on %s', async change => {
  state.status = 'active';
  state.messages.mockResolvedValueOnce({ messages: [], hasMore: true, nextAfterSequence: 1 });
  await mount(Thread);
  expect(state.markRead).toHaveBeenCalledOnce();
  let resolve!: (result: object) => void;
  state.messages.mockImplementationOnce(() => new Promise(done => { resolve = done; }));
  const more = [...host.querySelectorAll('button')].find(button => button.textContent === '加载后续消息');
  await act(async () => more!.click());
  if (change === 'account') state.userId = 2;
  else await act(async () => root.render(null));
  await act(async () => resolve({ messages: [], nextAfterSequence: 2, hasMore: false }));
  expect(state.markRead).toHaveBeenCalledOnce();
});

it.each([
  { page: Student, text: '重新生成邀请' },
  { page: Report, text: '仅向教职员工发布' },
  { page: Assignment, text: '结束任务' },
  { page: Review, text: '保存批改' },
  { page: Template, text: '保存练习' },
  { page: Conversations, text: '发起主题' },
  { page: Session, text: '确认取消课次' },
])('keeps $text available to active owners', async ({ page, text }) => {
  state.status = 'active';
  await mount(page);
  expect([...host.querySelectorAll('button')].map(button => button.textContent)).toContain(text);
});

const fixture = {
  id: 'lesson', timezone: 'Asia/Shanghai', startsAt: '2026-12-20T06:00:00Z', endsAt: '2026-12-20T07:00:00Z',
  teachers: [], status: 'scheduled', title: 'Lesson',
  attendance: [
    { id: 'a', studentId: 'one', displayName: 'Sam', status: 'present', creditCost: 1, creditUnit: 'lesson' },
    { id: 'b', studentId: 'two', displayName: 'Sam', status: 'late', creditCost: 60, creditUnit: 'minute' },
  ],
};
const editField = async (element: HTMLSelectElement | HTMLTextAreaElement, value: string) => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value')!.set!.call(element, value);
    element.dispatchEvent(new Event(element instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
  });
};

it('keeps unsaved attendance out of settlement, then sends the checked snapshot and only changed rows', async () => {
  state.status = 'active';
  const updated = [ { ...fixture.attendance[0], status: 'absent' }, fixture.attendance[1] ];
  state.session.mockReturnValueOnce(fixture).mockReturnValue({ ...fixture, attendance: updated });
  state.leave.mockReturnValue({ items: [], total: 0 });
  await mount(Session);
  expect(host.textContent).toContain('扣 1 节 和 60 分钟');
  await editField(host.querySelector<HTMLSelectElement>('.lesson-attendance select')!, 'absent');
  expect(host.querySelector('.lesson-summary button[type=submit]')?.textContent).toBe('保存出勤');
  expect(state.complete).not.toHaveBeenCalled();
  await act(async () => { host.querySelector('.lesson-attendance form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
  expect(state.save).toHaveBeenCalledWith('demo', 'lesson', [{ attendanceId: 'a', status: 'absent', expectedStatus: 'present' }], expect.any(String));
  const confirm = [...host.querySelectorAll('button')].find(button => button.textContent === '确认下课，扣 60 分钟');
  await act(async () => confirm!.click());
  expect(state.complete).toHaveBeenCalledWith('demo', 'lesson', expect.any(String), updated);
});

it('separates drafts and audiences even when two students have the same name', async () => {
  state.status = 'active';
  state.session.mockReturnValue({ ...fixture, status: 'completed' });
  state.leave.mockReturnValue({ items: [], total: 0 });
  await mount(Session);
  const [student, audience] = host.querySelectorAll<HTMLSelectElement>('form.org-form select');
  const note = host.querySelector<HTMLTextAreaElement>('form.org-form textarea')!;
  expect(student.options[0].text).not.toBe(student.options[1].text);
  await editField(audience, 'student_and_guardians');
  await editField(note, 'Only for the first student');
  await editField(student, 'two');
  expect(note.value).toBe('');
  expect(audience.value).toBe('staff_only');
  await editField(student, 'one');
  expect(note.value).toBe('Only for the first student');
});

it('refreshes the lesson after returning to the window without replacing edited attendance', async () => {
  state.status = 'active';
  state.session.mockReturnValue(fixture);
  state.leave.mockReturnValue({ items: [], total: 0 });
  await mount(Session);
  const before = state.session.mock.calls.length;
  await act(async () => { window.dispatchEvent(new Event('focus')); });
  expect(state.session).toHaveBeenCalledTimes(before + 1);
  await editField(host.querySelector<HTMLSelectElement>('.lesson-attendance select')!, 'absent');
  await act(async () => { window.dispatchEvent(new Event('focus')); });
  expect(state.session).toHaveBeenCalledTimes(before + 1);
  expect(host.querySelector<HTMLSelectElement>('.lesson-attendance select')!.value).toBe('absent');
});
