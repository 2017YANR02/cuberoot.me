// @vitest-environment jsdom
import { act, createElement as h, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  role: 'owner', status: 'active', t: (zh: string) => zh, roster: vi.fn(),
  url: vi.fn(), students: vi.fn(), sessions: vi.fn(), members: vi.fn(), list: vi.fn(), packages: vi.fn(), campuses: vi.fn(),
  getStudent: vi.fn(), createStudent: vi.fn(), createSession: vi.fn(), createOther: vi.fn(),
  reports: vi.fn(), report: vi.fn(), templates: vi.fn(), versions: vi.fn(), createTemplate: vi.fn(),
  assignments: vi.fn(), assign: vi.fn(), subscribe: vi.fn(),
}));
vi.mock('@/hooks/useT', () => ({ useT: () => state.t }));
vi.mock('@/i18n/tr', () => ({ tr: ({ zh }: { zh: string }) => zh, useLang: () => 'zh' }));
vi.mock('@/lib/auth-store', () => ({ getSessionToken: () => 'fixture', getAuthUser: () => ({ uid: 3 }), useAuthUser: () => ({ uid: 3 }), subscribeAuthUser: state.subscribe }));
vi.mock('@/components/LiquidGlassChips', () => ({
  default: ({ items, onChange }: { items: { label: string; value: string }[]; onChange: (tab: string) => void }) =>
    items.map(item => h('button', { key: item.value, onClick: () => onChange(item.value) }, item.label)),
}));
vi.mock('next/navigation', () => ({ useParams: () => ({ orgSlug: 'demo' }) }));
vi.mock('@/components/AppLink', () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => h('a', { href }, children),
}));
vi.mock('@/app/[lang]/org/_components/OrgWorkspace', () => ({
  default: ({ children }: { children: (org: object) => ReactNode }) => children({ role: state.role, status: state.status, timezone: 'Asia/Shanghai' }),
  OrgSectionTitle: ({ children }: { children: ReactNode }) => h('h1', {}, children),
}));
vi.mock('@/lib/teaching-saas-api', () => ({
  TeachingApiError: class extends Error {},
  listTeachingStudents: state.students, listTeachingSessions: state.sessions, listTeachingMembers: state.members,
  listTeachingCampuses: state.campuses, listTeachingGroups: state.list, listTeachingPackageProducts: state.list,
  getTeachingSessionRoster: state.roster,
  getTeachingStudent: state.getStudent, listTeachingStudentPackages: state.packages, createTeachingStudent: state.createStudent,
  createTeachingSession: state.createSession, createTeachingMember: state.createOther, createTeachingCampus: state.createOther,
  createTeachingGroup: state.createOther, createTeachingPackageProduct: state.createOther,
  listTeachingWeeklyReports: state.reports, generateTeachingWeeklyReport: state.report,
  listTeachingTrainingAssignments: state.assignments, listTeachingTrainingTemplates: state.templates,
  listTeachingTrainingTemplateVersions: state.versions, createTeachingTrainingTemplate: state.createTemplate,
  createTeachingTrainingAssignment: state.assign,
}));

import { PlatformNavigationContext } from '@/lib/platform-navigation-context';
import Classes from '@/app/[lang]/org/[orgSlug]/classes/page';
import Campuses from '@/app/[lang]/org/[orgSlug]/campuses/page';
import Members from '@/app/[lang]/org/[orgSlug]/members/page';
import Packages from '@/app/[lang]/org/[orgSlug]/packages/page';
import Students from '@/app/[lang]/org/[orgSlug]/students/page';
import Sessions from '@/app/[lang]/org/[orgSlug]/sessions/page';
import Reports from '@/app/[lang]/org/[orgSlug]/reports/page';
import Training from '@/app/[lang]/org/[orgSlug]/training/page';

let root: Root;
let host: HTMLDivElement;
const list = (items: unknown[] = []) => ({ items, total: items.length, page: 1, pageSize: 25 });
const activeClass = { id: 'a', name: '一班', status: 'active', campusId: 'east', leads: [] };
const classStudent = (id: string, displayName = id, product?: string) => ({
  id, displayName, externalRef: null, hasPackages: !!product,
  packages: product ? [{ id: product, productName: product, creditUnit: 'lesson', remainingCredits: 4 }] : [],
});
const input = (name: string) => document.querySelector<HTMLInputElement>(`[name="${name}"]:not([type=hidden])`)
  ?? document.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
const button = (label: string) => [...document.querySelectorAll('button')].find(item => item.textContent === label)!;
const escape = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
const edit = async (element: HTMLInputElement | HTMLSelectElement, value: string) => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value')!.set!.call(element, value);
    element.dispatchEvent(new Event(element instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
  });
};
const mount = async (page: () => ReactNode, searchParams = '', platform = true) => {
  // The workspace first resolves access, then mounts the selected page. Let
  // the testing adapter sync its initial URL before the child consumes create.
  await act(async () => root.render(h(NuqsTestingAdapter, { searchParams, hasMemory: true, children: null })));
  await act(async () => root.render(h(NuqsTestingAdapter, {
    searchParams, hasMemory: true, onUrlUpdate: state.url,
    children: h(PlatformNavigationContext, { value: platform }, h(page)),
  })));
};

beforeEach(() => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.clearAllMocks();
  state.role = 'owner';
  state.status = 'active';
  for (const read of [state.list, state.members, state.sessions, state.students, state.packages,
    state.reports, state.assignments, state.templates, state.versions]) read.mockResolvedValue(list());
  state.roster.mockResolvedValue({ students: [] });
  state.sessions.mockResolvedValue({ ...list(), supportsGroupScheduling: true });
  state.campuses.mockResolvedValue(list([{ id: 'east', name: 'East', status: 'active' }]));
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.restoreAllMocks();
});

const pages = [
  { page: Classes, action: '新建班级', fields: ['name', 'campusId', 'teacherUserId', 'code'], restricted: 'teacher' },
  { page: Students, action: '添加学员', fields: ['displayName', 'externalRef', 'groupId'], restricted: 'assistant' },
  { page: Members, action: '添加成员', fields: ['userId', 'role', 'campusIds'], restricted: 'viewer' },
  { page: Packages, action: '新建课包产品', fields: ['code', 'name', 'creditUnit', 'totalCredits', 'validityDays', 'price', 'currency', 'creditType'], restricted: 'viewer' },
  { page: Campuses, action: '新增校区', fields: ['name', 'code', 'timezone'], restricted: 'teacher' },
  { page: Reports, action: '生成周报', fields: ['studentId', 'weekStart'], restricted: 'viewer' },
  { page: Training, action: '布置作业', fields: ['templateVersionId', 'scheduleKind', 'endsAt', 'startsAt', 'instructions'], restricted: 'assistant' },
  { page: Sessions, action: '安排课次', fields: ['groupId', 'startTime', 'duration', 'title'], restricted: 'teacher' },
];

it.each(pages)('opens $action only on demand and keeps all original fields', async ({ page, action, fields }) => {
  await mount(page);
  expect(document.querySelector('form')).toBeNull();
  expect(host.querySelector('.org-list-heading h1')).toBeTruthy();
  await act(async () => button(action).click());
  expect(dialog()?.getAttribute('aria-label')).toBe(action);
  expect([...dialog()!.querySelectorAll('[name]')].map(el => el.getAttribute('name'))).toEqual(fields);
  await act(async () => button('取消').click());
  expect(dialog()).toBeNull();
  expect(state.createOther).not.toHaveBeenCalled();
});

it.each(pages)('ignores the create URL for $action as $restricted', async ({ page, restricted }) => {
  state.role = restricted;
  await mount(page, '?create=1');
  expect(host.querySelector('[aria-haspopup="dialog"].btn-primary')).toBeNull();
  expect(document.querySelector('form')).toBeNull();
  if (page === Sessions) {
    expect(state.members).not.toHaveBeenCalled();
    expect(state.students).not.toHaveBeenCalled();
  }
});

it.each(pages)('does not allow $action for a suspended or archived school, including direct links', async ({ page }) => {
  state.status = 'suspended';
  await mount(page, '?create=1');
  expect(host.querySelector('h1')).toBeTruthy();
  expect(host.querySelector('.org-list-heading button')).toBeNull();
  expect(document.querySelector('form')).toBeNull();
  state.status = 'archived';
  await mount(page, '', false);
  expect(host.querySelector('h1')).toBeTruthy();
  expect(document.querySelector('form')).toBeNull();
  expect(state.createStudent).not.toHaveBeenCalled();
  expect(state.createSession).not.toHaveBeenCalled();
  expect(state.createOther).not.toHaveBeenCalled();
});

it('keeps the campus filter through pagination and preselects that campus for a new class', async () => {
  state.list.mockResolvedValue({ ...list([activeClass]), page: 2, total: 70 });
  await mount(Classes, '?campusId=east&page=2');
  expect(state.list).toHaveBeenCalledWith('demo', 2, 25, 'east');
  expect(host.querySelector('nav a')?.getAttribute('href')).toBe('/org/demo/classes?campusId=east&page=1');
  await act(async () => button('新建班级').click());
  expect(input('campusId').value).toBe('east');
});

it('creates a class with only its name when the organization has no campus or other staff', async () => {
  state.campuses.mockResolvedValue(list());
  await mount(Classes, '?create=1');
  await edit(input('name'), 'No campus');
  const submit = dialog()!.querySelector<HTMLButtonElement>('button[type=submit]')!;
  expect(submit.disabled).toBe(false);
  await act(async () => submit.click());
  expect(state.createOther).toHaveBeenCalledExactlyOnceWith('demo', {
    name: 'No campus', campusId: null, code: null,
  }, expect.any(String));
  expect(dialog()).toBeNull();
});

it('creates a class and its eligible lead together, clearing the choice when the campus changes', async () => {
  state.campuses.mockResolvedValue(list(['east', 'west'].map(id => ({ id, name: id, status: 'active' }))));
  state.members.mockResolvedValue(list([['east'], ['west'], []].map((campusIds, n) => ({
    userId: n + 1, role: 'teacher', displayName: 'Instructor', status: 'active', campusIds,
  }))));
  await mount(Classes, '?create=1&campusId=east');
  const submit = () => dialog()!.querySelector<HTMLButtonElement>('button[type=submit]')!;
  await edit(input('name'), 'Alpha');
  expect(submit().disabled).toBe(true);
  expect(input('teacherUserId').querySelectorAll('option')).toHaveLength(2);
  await edit(input('teacherUserId'), '1');
  expect(submit().disabled).toBe(false);
  await edit(input('campusId'), 'west');
  expect(input('teacherUserId').value).toBe('');
  expect(input('teacherUserId').querySelector('option[value="1"]')).toBeNull();
  expect(submit().disabled).toBe(true);
  await edit(input('teacherUserId'), '2');
  await act(async () => submit().click());
  expect(state.createOther).toHaveBeenCalledExactlyOnceWith('demo', {
    name: 'Alpha', campusId: 'west', teacherUserId: 2, code: null,
  }, expect.any(String));
  expect(dialog()).toBeNull();
});

it('keeps the original inline form on the standalone site and limits administrator invitations to owners', async () => {
  state.role = 'admin';
  await mount(Members, '', false);
  expect(dialog()).toBeNull();
  expect(host.querySelector('.org-section form')).toBeTruthy();
  expect(host.querySelector('option[value=admin]')).toBeNull();
  expect(host.querySelector('option[value=owner]')).toBeNull();
  expect(host.querySelectorAll('option')).toHaveLength(4);
});

it('allows finance to create a package and open credit adjustments', async () => {
  state.role = 'finance';
  await mount(Packages, '?create=1');
  expect(dialog()?.getAttribute('aria-label')).toBe('新建课包产品');
  expect(host.querySelector('a')?.getAttribute('href')).toBe('/org/demo/operations#credit-adjustments');
});

it('consumes the dashboard intent once and protects edited fields on Escape, backdrop, close and cancel', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  await mount(Students, '?create=1&page=2&q=abc');
  await vi.waitFor(() => expect(state.url).toHaveBeenCalled());
  const params = state.url.mock.lastCall![0].searchParams;
  expect(params.has('create')).toBe(false);
  expect(params.get('q')).toBe('abc');
  expect(params.get('page')).toBe('2');
  await edit(input('displayName'), 'Example');
  const backdrop = dialog()!.parentElement!;
  await act(async () => { escape(); });
  await act(async () => {
    backdrop.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    backdrop.click();
  });
  await act(async () => dialog()!.querySelector<HTMLButtonElement>('[aria-label="关闭"]')!.click());
  await act(async () => button('取消').click());
  expect(confirm).toHaveBeenCalledTimes(4);
  expect(input('displayName').value).toBe('Example');
  confirm.mockReturnValue(true);
  await act(async () => { escape(); });
  expect(dialog()).toBeNull();
  await act(async () => button('添加学员').click());
  expect(input('displayName').value).toBe('');
  await act(async () => button('取消').click());
  expect(confirm).toHaveBeenCalledTimes(5);
  expect(state.createStudent).not.toHaveBeenCalled();
});

it('adds a student with no campus or class and offers a direct scheduling link', async () => {
  state.campuses.mockResolvedValue(list());
  state.createStudent.mockResolvedValueOnce({ id: 's101', displayName: 'Example', groups: [] });
  await mount(Students, '?create=1');
  await edit(input('displayName'), 'Example');
  await act(async () => button('新建学员').click());
  expect(state.createStudent).toHaveBeenCalledWith('demo', { displayName: 'Example', externalRef: null }, expect.any(String));
  expect(host.querySelector('a[href="/org/demo/sessions?studentId=s101&create=1"]')).toBeTruthy();
});

it('requires an explicit choice before dropping an unavailable class', async () => {
  await mount(Students, '?create=1&groupId=archived');
  expect(button('新建学员').disabled).toBe(true);
  await edit(input('groupId'), '');
  expect(button('新建学员').disabled).toBe(false);
});

it('blocks concurrent submits and dismissal, then permits retry with the same operation key and data', async () => {
  let reject!: (reason: Error) => void;
  state.createStudent.mockImplementationOnce(() => new Promise((_, fail) => { reject = fail; })).mockResolvedValueOnce({});
  state.list.mockResolvedValue(list([activeClass]));
  await mount(Students, '?create=1');
  await edit(input('groupId'), 'a');
  await edit(input('displayName'), ' Example ');
  await edit(input('externalRef'), 'TEST-12');
  const form = dialog()!.querySelector('form')!;
  await act(async () => {
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    escape();
  });
  expect(state.createStudent).toHaveBeenCalledTimes(1);
  expect(state.createStudent).toHaveBeenCalledWith('demo', { displayName: 'Example', externalRef: 'TEST-12', groupId: 'a' }, expect.any(String));
  await act(async () => {
    button('取消').click();
    dialog()!.querySelector<HTMLButtonElement>('[aria-label="关闭"]')!.click();
    escape();
  });
  expect(dialog()).not.toBeNull();
  await act(async () => reject(new Error('offline')));
  expect(dialog()?.querySelector('[role=alert]')).toBeTruthy();
  expect(input('displayName').value).toBe(' Example ');
  await act(async () => button('新建学员').click());
  expect(state.createStudent.mock.calls[1]).toEqual(state.createStudent.mock.calls[0]);
  expect(dialog()).toBeNull();
  expect(host.textContent).toContain('学员已创建');
  expect(state.students).toHaveBeenCalledTimes(2);
});

it('sends the roster query to the API, preserves it in pagination and resets the page on clearing', async () => {
  state.students.mockResolvedValueOnce({ ...list([{ id: 's', displayName: 'A', status: 'active', accountUserId: null }]), page: 2, total: 85 });
  await mount(Students, '?page=2&q=A%2BB');
  expect(state.students).toHaveBeenCalledWith('demo', 2, 25, 'A+B');
  expect(host.querySelector('nav a')?.getAttribute('href')).toBe('/org/demo/students?q=A%2BB&page=1');
  expect(host.textContent).toContain('未绑定');
  await edit(host.querySelector<HTMLInputElement>('input[type=search]')!, '');
  expect(state.students).toHaveBeenLastCalledWith('demo', 1, 25, '');
});

it('shows school-local times, including overnight ends, and restores all sessions after date navigation', async () => {
  state.sessions.mockResolvedValueOnce({ ...list([{
    id: 'session', title: 'Class', status: 'completed', startsAt: '2026-12-19T15:00:00Z',
    endsAt: '2026-12-19T16:30:00Z', teachers: [{ displayName: 'Tutor' }], attendanceCount: 3,
  }]), page: 2, total: 70 });
  await mount(Sessions, '?page=2&date=2026-12-19');
  expect(state.sessions).toHaveBeenCalledWith('demo', 2, 25, '2026-12-19', undefined);
  expect(host.querySelector('nav a')?.getAttribute('href')).toBe('/org/demo/sessions?date=2026-12-19&page=1');
  expect(host.querySelector('time')?.textContent).toBe('23:00');
  expect(host.querySelector('time:last-child')?.textContent).toBe('2026-12-20 00:30');
  expect(host.textContent).toContain('已完成');
  await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="后一天"]')!.click());
  expect(state.sessions).toHaveBeenLastCalledWith('demo', 1, 25, '2026-12-20', undefined);
  await act(async () => button('全部课次').click());
  expect(state.sessions).toHaveBeenLastCalledWith('demo', 1, 25, undefined, undefined);
});

it('keeps multiple teacher assignments and student package selection isolated across retries and cancellation', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
  state.members.mockResolvedValue(list(['assistant', 'teacher', 'owner'].map((role, index) => ({
    userId: index + 1, displayName: 'Teacher' + index, status: 'active', role, campusIds: ['east'],
  }))));
  state.list.mockResolvedValue(list([activeClass]));
  state.roster.mockRejectedValueOnce(new Error('offline')).mockResolvedValue({
    students: [classStudent('one', 'one', 'First'), classStudent('two', 'two', 'Second')],
  });
  await mount(Sessions, '?create=1&groupId=a');
  const teachers = dialog()!.querySelectorAll<HTMLInputElement>('[name=teacherUserIds]');
  expect(teachers).toHaveLength(3);
  await act(async () => { teachers[0].click(); teachers[1].click(); });
  expect(dialog()?.querySelector('[role=alert]')).toBeTruthy();
  await act(async () => button('重试').click());
  await edit(dialog()!.querySelector('select[aria-label="one的记课方式"]')!, 'First');
  expect(dialog()!.querySelector<HTMLSelectElement>('[aria-label="one的记课方式"]')!.value).toBe('First');
  const second = dialog()!.querySelector<HTMLSelectElement>('[aria-label="two的记课方式"]')!;
  expect(second.textContent).not.toContain('First');
  await edit(second, 'Second');
  expect(dialog()?.textContent).toContain('Second');
  await act(async () => button('取消').click());
  expect(confirm).toHaveBeenCalledOnce();
  await act(async () => button('安排课次').click());
  expect(dialog()!.querySelector<HTMLSelectElement>('[aria-label="two的记课方式"]')!.value).toBe('pending');
  expect(dialog()?.querySelectorAll('input:checked')).toHaveLength(0);
  expect(state.createSession).not.toHaveBeenCalled();
});

it('submits the selected teachers, staged attendees, credits, times and school time zone unchanged', async () => {
  state.members.mockResolvedValue(list(['teacher', 'assistant'].map((role, index) => ({
    userId: index + 1, displayName: 'Staff ' + index, role, status: 'active', campusIds: ['east'],
  }))));
  state.list.mockResolvedValue(list([activeClass]));
  state.roster.mockResolvedValue({ students: [classStudent('s', 'Learner', 'p')] });
  state.createSession.mockResolvedValueOnce({});
  await mount(Sessions, '?create=1&date=2026-12-19');
  await edit(input('groupId'), 'a');
  await edit(input('title'), ' Practice ');
  await edit(input('startTime'), '10:00');
  const teachers = dialog()!.querySelectorAll<HTMLInputElement>('[name=teacherUserIds]');
  await act(async () => { teachers[0].click(); teachers[1].click(); });
  await edit(dialog()!.querySelector('select[aria-label="Learner的记课方式"]')!, 'p');
  await edit(dialog()!.querySelector<HTMLInputElement>('[aria-label="Learner的扣课数"]')!, '2');
  await act(async () => button('创建课次').click());
  expect(state.createSession).toHaveBeenCalledWith('demo', {
    title: 'Practice', timezone: 'Asia/Shanghai', teacherUserIds: [1, 2],
    groupId: 'a', expectedGroupStudentIds: ['s'],
    startsAt: '2026-12-19T02:00:00.000Z', endsAt: '2026-12-19T03:00:00.000Z',
    attendees: [{ studentId: 's', studentPackageId: 'p', creditCost: 2 }],
  }, expect.any(String));
  expect(dialog()).toBeNull();
  expect(state.sessions).toHaveBeenLastCalledWith('demo', 1, 25, '2026-12-19', 'a');
});

it('uses the server roster at school time and sends just the adjusted attendance', async () => {
  state.list.mockResolvedValue(list([activeClass, { ...activeClass, id: 'b', status: 'archived' }]));
  state.roster.mockImplementation(async (_slug, _group, at: string) => {
    const names = at < '2026-12-19T06:00' ? ['A', 'C'] : at < '2026-12-19T07:00' ? ['A', 'B', 'C'] : ['A', 'B', 'D'];
    return { students: names.map(id => classStudent(id)) };
  });
  await mount(Sessions, '?create=1&groupId=a&date=2026-12-19');
  expect(state.sessions).toHaveBeenCalledWith('demo', 1, 25, '2026-12-19', 'a');
  expect(input('groupId').value).toBe('a');
  expect(input('groupId').querySelector('[value=b]')).toBeNull();
  expect(state.roster).toHaveBeenLastCalledWith('demo', 'a', '2026-12-19T06:00:00.000Z', expect.any(AbortSignal));
  await edit(input('startTime'), '14:00');
  const names = () => [...dialog()!.querySelectorAll('.lesson-line strong')].map(node => node.textContent);
  expect(names()).toEqual(['A', 'B', 'C']);
  await act(async () => dialog()!.querySelector<HTMLButtonElement>('[aria-label="移除B"]')!.click());
  await edit(input('startTime'), '13:00');
  await edit(input('startTime'), '14:00');
  expect(names()).toEqual(['A', 'C']);
  expect(state.students).not.toHaveBeenCalled();
  expect(dialog()?.textContent).not.toContain('guest');
  await edit(input('startTime'), '15:00');
  expect(names()).toEqual(['A', 'D']);
  await act(async () => button('创建课次').click());
  expect(state.createSession).toHaveBeenCalledWith('demo', expect.objectContaining({
    groupId: 'a', expectedGroupStudentIds: ['A', 'B', 'D'], startsAt: '2026-12-19T07:00:00.000Z',
    attendees: ['A', 'D'].map(studentId => ({ studentId, studentPackageId: null, creditCost: 0 })),
  }), expect.any(String));
  expect(dialog()).toBeNull();
});

it('ignores a previous class response and blocks empty or missing classes', async () => {
  state.list.mockResolvedValue(list(['a', 'b'].map(id => ({ ...activeClass, id, name: id }))));
  const old = Promise.withResolvers<unknown>();
  state.roster.mockReturnValueOnce(old.promise);
  await mount(Sessions, '?create=1&groupId=a');
  expect(button('创建课次').disabled).toBe(true);
  await edit(input('groupId'), 'b');
  expect(state.roster.mock.calls[0][3].aborted).toBe(true);
  await act(async () => old.resolve({ students: [classStudent('s', 'Stale')] }));
  expect(dialog()?.textContent).toContain('开课时没有有效学员');
  expect(dialog()?.textContent).not.toContain('Stale');
  expect(button('创建课次').disabled).toBe(true);
  expect(state.packages).not.toHaveBeenCalled();
  await edit(input('groupId'), '');
  expect(dialog()?.querySelector('input[type=search]')).toBeNull();
  expect(button('创建课次').disabled).toBe(true);
  expect(state.createSession).not.toHaveBeenCalled();
});

it('rechecks the selected package on roster refresh before enabling submission', async () => {
  state.list.mockResolvedValue(list([activeClass]));
  const pending = Promise.withResolvers<unknown>();
  const student = classStudent('s', 'A', 'p');
  state.roster.mockResolvedValueOnce({ students: [student] }).mockReturnValueOnce(pending.promise);
  await mount(Sessions, '?create=1&groupId=a');
  await edit(dialog()!.querySelector('select[aria-label="A的记课方式"]')!, 'p');
  expect(button('创建课次').disabled).toBe(false);
  await act(async () => button('刷新名单').click());
  expect(button('创建课次').disabled).toBe(true);
  await act(async () => pending.resolve({ students: [{ ...student, packages: [] }] }));
  expect(button('创建课次').disabled).toBe(true);
  expect(dialog()?.textContent).toContain('没有可用课包');
  await edit(dialog()!.querySelector('select[aria-label="A的记课方式"]')!, 'free');
  expect(button('创建课次').disabled).toBe(false);
});

it('requires a teaching campus for both lead and assistant roles, resetting the selection on class changes', async () => {
  state.campuses.mockResolvedValue(list(['east', 'west'].map(id => ({ id, name: id, status: 'active' }))));
  state.list.mockResolvedValue(list([activeClass, { ...activeClass, id: 'b', campusId: 'west' }]));
  state.members.mockResolvedValue(list([['east'], ['west'], ['east', 'west'], []].map((campusIds, index) => ({
    userId: index + 1, displayName: 'Teacher ' + index, status: 'active', role: index === 2 ? 'assistant' : 'teacher', campusIds,
  }))));
  await mount(Sessions, '?create=1&groupId=a');
  const visible = () => [...dialog()!.querySelectorAll<HTMLInputElement>('[name=teacherUserIds]')];
  expect(visible().map(field => field.value)).toEqual(['1', '3']);
  await act(async () => visible()[0].click());
  await edit(input('groupId'), 'b');
  expect(visible().map(field => field.value)).toEqual(['2', '3']);
  expect(visible().some(field => field.checked)).toBe(false);
});

it('uses one snapshot for a thousand students and keeps changes across roster pages', async () => {
  state.list.mockResolvedValue(list([activeClass]));
  state.roster.mockResolvedValue({ students: Array.from({ length: 1000 }, (_, index) => classStudent('s' + index)) });
  await mount(Sessions, '?create=1&groupId=a');
  expect(state.roster).toHaveBeenCalledOnce();
  expect(state.packages).not.toHaveBeenCalled();
  expect(dialog()?.querySelectorAll('.lesson-roster .lesson-line strong')).toHaveLength(20);
  await act(async () => dialog()!.querySelector<HTMLButtonElement>('[aria-label="移除s0"]')!.click());
  await edit(dialog()!.querySelector('input[type=search]')!, 's999');
  await act(async () => dialog()!.querySelector<HTMLButtonElement>('[aria-label="移除s999"]')!.click());
  await act(async () => button('创建课次').click());
  expect(state.createSession.mock.calls[0][1].attendees).toHaveLength(998);
  expect(state.createSession.mock.calls[0][1].expectedGroupStudentIds).toHaveLength(1000);
});

it('prevents an older server from silently creating an ungrouped lesson', async () => {
  state.sessions.mockResolvedValue({ ...list(), supportsGroupScheduling: false });
  state.list.mockResolvedValue(list([activeClass]));
  state.roster.mockResolvedValue({ students: [classStudent('s')] });
  await mount(Sessions, '?create=1&groupId=a');
  expect(dialog()?.textContent).toContain('暂时无法按班级排课');
  expect(button('创建课次').disabled).toBe(true);
  await edit(input('groupId'), '');
  expect(button('创建课次').disabled).toBe(true);
});

it('resets roster filters on account change and leaves the same account alone', async () => {
  await mount(Students, '?q=private&page=4');
  const notify = state.subscribe.mock.calls.at(-1)![0];
  await act(async () => notify({ uid: 1 }, { uid: 1 }));
  expect(state.url).not.toHaveBeenCalled();
  await act(async () => notify({ uid: 2 }, { uid: 1 }));
  await vi.waitFor(() => expect(state.url).toHaveBeenCalled());
  const params = state.url.mock.lastCall![0].searchParams;
  expect(params.has('q') || params.has('page')).toBe(false);
});

it('retains weekly report validation, generates a draft and links to it after closing', async () => {
  state.students.mockResolvedValue(list([{ id: 's', displayName: 'Learner' }]));
  state.report.mockResolvedValue({ id: 'r' });
  await mount(Reports, '?create=1');
  await edit(input('studentId'), 's');
  input('weekStart').value = '2026-12-15';
  const submit = () => act(async () => {
    dialog()!.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
  await submit();
  expect(state.report).not.toHaveBeenCalled();
  expect(dialog()?.querySelector('[role=alert]')?.textContent).toContain('周一');
  input('weekStart').value = '2026-12-14';
  await submit();
  expect(state.report).toHaveBeenCalledWith('demo', { studentId: 's', weekStart: '2026-12-14' }, expect.any(String));
  expect(dialog()).toBeNull();
  expect(host.querySelector('a[href="/org/demo/reports/r"]')).not.toBeNull();
  expect(state.reports).toHaveBeenCalledTimes(2);
});

it('preselects a student outside the first page and saves a smart cube rule without template management', async () => {
  state.role = 'teacher';
  state.students.mockResolvedValue({ ...list([{ id: 's1', displayName: 'First', status: 'active' }]), total: 101 });
  state.getStudent.mockResolvedValue({ id: 's101', displayName: 'Selected learner', status: 'active' });
  state.assign.mockResolvedValue({ assignment: { id: 'draft' }, draftRevision: 'target' });
  await mount(Training, '?create=1&studentId=s101');
  expect(dialog()?.textContent).toContain('Selected learner');
  expect(input('templateVersionId').value).toBe('smart-cube');
  await edit(dialog()!.querySelector<HTMLInputElement>('[data-field=targetCount]')!, '12');
  await act(async () => button('保存草稿').click());
  expect(state.assign).toHaveBeenCalledWith('demo', expect.objectContaining({
    presetSource: 'timer', scheduleKind: 'once', expectedCount: 12, smartCubeTask: { eventId: '333', targetCount: 12, maxMs: null },
    studentIds: ['s101'], groupIds: [], goals: [],
  }), expect.any(String));
  expect(state.createTemplate).not.toHaveBeenCalled();
  await act(async () => button('布置作业').click());
  expect(dialog()?.textContent).not.toContain('Selected learner');
});

it('preselects a class for teachers and clears recipients after cancellation', async () => {
  state.role = 'teacher';
  state.list.mockResolvedValue(list([activeClass]));
  await mount(Training, '?create=1&groupId=a');
  expect(input('groupIds').value).toBe('a');
  expect(input('templateVersionId').value).toBe('smart-cube');
  await act(async () => button('取消').click());
  await act(async () => button('布置作业').click());
  expect(input('groupIds').value).toBe('');
  expect(button('发布作业').disabled).toBe(true);
});

it('keeps all practice targets and goals when a teacher opens assignment creation from the overview', async () => {
  state.role = 'teacher';
  state.templates.mockResolvedValue(list([{ id: 't', status: 'active' }]));
  state.versions.mockResolvedValue(list([{ id: 'v', source: 'timer', versionNumber: 1, title: 'Practice' }]));
  state.students.mockResolvedValue(list([{ id: 's', displayName: 'Learner', status: 'active' }]));
  state.assign.mockResolvedValue({ assignment: { id: 'draft' } });
  await mount(Training, '?create=1');
  expect(dialog()?.getAttribute('aria-label')).toBe('布置作业');
  await edit(input('templateVersionId'), 'v');
  for (const name of ['templateVersionId', 'title', 'instructions', 'scheduleKind', 'expectedCount',
    'startsAt', 'endsAt', 'groupIds', 'studentIds', 'evidenceCount', 'durationMinutes', 'successCount', 'bestResultSeconds']) {
    expect(input(name), name).toBeTruthy();
  }
  await edit(input('title'), 'Timed practice');
  await edit(input('instructions'), 'Complete the lesson');
  await edit(input('startsAt'), '2026-12-20T12:00');
  await edit(input('studentIds'), 's');
  await edit(input('bestResultSeconds'), '18');
  await act(async () => button('保存草稿').click());
  expect(state.assign).toHaveBeenCalledWith('demo', expect.objectContaining({
    templateVersionId: 'v', studentIds: ['s'], groupIds: [], title: 'Timed practice',
    goals: [{ metricKey: 'best_result_ms', operator: 'lte', targetValue: 18000 }],
  }), expect.any(String));
  expect(dialog()).toBeNull();
  expect(host.querySelector('a[href="/org/demo/training/assignments/draft"]')).not.toBeNull();
  await act(async () => button('常用练习').click());
  expect(button('新建模板')).toBeUndefined();
});

it('lets managers create a template then go to its version page without creating an assignment', async () => {
  state.createTemplate.mockResolvedValue({ id: 'new' });
  await mount(Training);
  await act(async () => button('常用练习').click());
  await act(async () => button('新建模板').click());
  await edit(input('name'), 'Practice');
  await act(async () => button('创建模板').click());
  expect(state.createTemplate).toHaveBeenCalledWith('demo', { name: 'Practice', description: '' }, expect.any(String));
  expect(state.assign).not.toHaveBeenCalled();
  expect(dialog()).toBeNull();
  expect(host.querySelector('a[href="/org/demo/training/templates/new"]')).not.toBeNull();
});

it.each([true, false])('preselects one student and can switch to a class (direct: %s)', async direct => {
  state.members.mockResolvedValue(list([{ userId: 3, role: 'owner', displayName: 'Teacher', status: 'active' }]));
  if (direct) state.campuses.mockResolvedValue(list());
  else state.list.mockResolvedValue(list([activeClass]));
  state.roster.mockResolvedValue({ students: [classStudent('s101', 'Private student'), classStudent('s102')] });
  state.createSession.mockResolvedValue({});
  await mount(Sessions, '?create=1&studentId=s101&date=2026-12-20');
  expect(state.getStudent).not.toHaveBeenCalled();
  expect(state.roster).toHaveBeenCalledWith('demo', null, expect.any(String), expect.any(AbortSignal));
  expect(button('创建课次').disabled).toBe(false);
  if (!direct) {
    await edit(input('groupId'), 'a');
    await act(async () => button('取消全选').click());
    expect(button('创建课次').disabled).toBe(true);
    await act(async () => dialog()!.querySelector<HTMLButtonElement>('[aria-label="选择Private student"]')!.click());
  }
  expect(dialog()?.textContent).toContain('只记出勤，不扣课时');
  await edit(input('startTime'), '23:30');
  await edit(input('duration'), '90');
  expect(dialog()?.textContent).toContain('2026-12-21 01:00');
  await act(async () => button('创建课次').click());
  expect(state.createSession).toHaveBeenCalledWith('demo', {
    title: '魔方课 23:30', timezone: 'Asia/Shanghai', teacherUserIds: [3],
    ...(!direct && { groupId: 'a', expectedGroupStudentIds: ['s101', 's102'] }),
    startsAt: '2026-12-20T15:30:00.000Z', endsAt: '2026-12-20T17:00:00.000Z',
    attendees: [{ studentId: 's101', studentPackageId: null, creditCost: 0 }],
  }, expect.any(String));
});

it('keeps the selected roster across pages and provides a one-click deadline for one-time practice', async () => {
  state.role = 'teacher';
  state.templates.mockResolvedValue(list([{ id: 't', status: 'active' }]));
  state.versions.mockResolvedValue(list([{ id: 'v', source: 'timer', versionNumber: 1, title: 'Practice', instructions: 'Try' }]));
  const students = Array.from({ length: 1000 }, (_, i) => ({ id: 's' + i, status: 'active', displayName: 'Student ' + i }));
  state.students.mockImplementation(async (_slug, page, size, q = '') => {
    const matched = students.filter(student => student.displayName.includes(q));
    return { items: matched.slice((page - 1) * size, page * size), page, total: matched.length, pageSize: size };
  });
  state.assign.mockResolvedValue({ assignment: { id: 'draft' } });
  await mount(Training, '?create=1');
  await edit(input('templateVersionId'), 'v');
  await edit(input('studentIds'), 's0');
  await act(async () => button('下一组学员').click());
  await edit(input('studentIds'), 's100');
  vi.useFakeTimers();
  try {
    await edit(dialog()!.querySelector('input[aria-label="搜索学员"]')!, 'Student 999');
    await act(async () => vi.advanceTimersByTimeAsync(320));
  } finally { vi.useRealTimers(); }
  expect(state.students).toHaveBeenLastCalledWith('demo', 1, 25, 'Student 999');
  expect(input('studentIds').querySelectorAll('option')).toHaveLength(2);
  await edit(input('studentIds'), 's999');
  await edit(input('scheduleKind'), 'once');
  await edit(input('startsAt'), '2026-12-30T14:00');
  await act(async () => button('3 天后截止').click());
  expect(input('endsAt').value).toBe('2027-01-02T14:00');
  await act(async () => button('保存草稿').click());
  expect(state.assign).toHaveBeenCalledWith('demo', expect.objectContaining({
    scheduleKind: 'once', studentIds: ['s0', 's100', 's999'], endsAt: new Date('2027-01-02T14:00').toISOString(),
  }), expect.any(String));
});
