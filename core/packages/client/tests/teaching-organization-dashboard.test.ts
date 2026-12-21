// @vitest-environment jsdom

import { act, createElement, useContext, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { TeachingOrganizationAccess, TeachingOrganizationDashboard } from '@/lib/teaching-saas-api';
import { PlatformNavigationContext } from '@/lib/platform-navigation-context';
import { platformNavigationHref } from '@/lib/platform-navigation';
import OrganizationOverviewPage from '@/app/[lang]/org/[orgSlug]/page';

const mocks = vi.hoisted(() => ({
  user: null as { uid: number } | null, lang: 'zh',
  org: {} as TeachingOrganizationAccess, load: vi.fn(), legacy: vi.fn(), verify: vi.fn(),
  members: vi.fn(), finance: vi.fn(), ledger: vi.fn(),
}));
vi.mock('@/lib/auth-store', () => ({ useAuthUser: () => mocks.user }));
vi.mock('@/hooks/useT', () => ({ useT: () => translate }));
function translate(zh: string, en: string) { return mocks.lang === 'en' ? en : zh; }
vi.mock('next/navigation', () => ({ useParams: () => ({ orgSlug: mocks.org.slug }) }));
vi.mock('@/lib/enterprise-verification-api', () => ({ getEnterpriseVerificationStatus: mocks.verify }));
vi.mock('@/lib/teaching-saas-api', async () => ({
  TeachingApiError: (await import('@/lib/teaching/errors')).TeachingApiError,
  getTeachingOrganizationDashboard: mocks.load, getTeachingOrganizationSummary: mocks.legacy,
  getTeachingOperationsOverview: mocks.finance, listTeachingCreditAdjustments: mocks.ledger, listTeachingMembers: mocks.members,
}));
vi.mock('@/components/AppLink', () => ({
  default: ({ href, children, prefetch: _prefetch, ...rest }: { href: string; children: ReactNode; prefetch?: boolean }) =>
    createElement('a', { ...rest, href: useContext(PlatformNavigationContext) ? platformNavigationHref(href) : href }, children),
}));
vi.mock('@/app/[lang]/org/_components/OrgWorkspace', () => ({
  default: ({ children }: { children: (org: TeachingOrganizationAccess) => ReactNode }) => children(mocks.org),
}));
vi.mock('@/app/[lang]/org/_components/EnterpriseVerification', () => ({
  default: () => createElement('div', { 'data-original-verification': '' }),
}));

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let root: Root;
let host: HTMLDivElement;
const dashboard = (options: Partial<TeachingOrganizationDashboard> = {}): TeachingOrganizationDashboard => ({
  organization: mocks.org, today: '2026-12-19', memberCount: 8, studentCount: 42, groupCount: 7, sessionCount: 13, completedCount: 5,
  sessions: [{
    groupId: 'group-1', groupName: '一班',
    id: 'session-1', title: 'F2L', startsAt: '2026-12-19T15:00:00.000Z', endsAt: '2026-12-19T16:30:00.000Z',
    timezone: 'UTC', status: 'in_progress', attendanceCount: 6, version: 1,
    teachers: [{ userId: 42, displayName: '陆舟', role: 'lead' }],
    startedAt: null, completedAt: null, cancelledAt: null, createdAt: '', updatedAt: '',
  }],
  pendingLeaves: { count: 1, sessionId: 'session-2', title: '入门课' },
  pendingReviews: { count: 3, assignmentId: 'task', studentId: 'student', title: '训练' },
  draftReports: { count: 2, reportId: 'draft' }, ...options,
});
const empty = () => dashboard({ sessions: [], memberCount: 1, studentCount: 0, groupCount: 0, sessionCount: 0, completedCount: 0,
  pendingLeaves: null, pendingReviews: null, draftReports: null });
const render = (platform = true) => act(async () => root.render(createElement(PlatformNavigationContext, {
  value: platform, children: createElement(OrganizationOverviewPage),
})));
const names = (selector: string) => [...host.querySelectorAll(selector)].map(n => n.textContent);
const links = (selector = '') => [...host.querySelectorAll(`${selector} a`)].map(n => n.getAttribute('href'));
const prefix = '/platform/org/riverside';
beforeEach(() => {
  vi.resetAllMocks();
  mocks.user = { uid: 42 };
  mocks.lang = 'zh';
  mocks.org = { id: 'org-1', slug: 'riverside', name: '课堂', timezone: 'Asia/Shanghai', status: 'active', version: 1, role: 'owner' };
  mocks.load.mockImplementation(async () => dashboard());
  mocks.legacy.mockImplementation(async () => ({ organization: mocks.org, memberCount: 5, studentCount: 17 }));
  mocks.verify.mockResolvedValue({ status: 'not_submitted' });
  mocks.members.mockResolvedValue({ items: [{ userId: 45, role: 'teacher', displayName: '王老师' }] });
  mocks.finance.mockResolvedValue({ packages: { active: 4, expiringSoon: 2, lowBalance: 1 }, sessions: { completed: 56 } });
  mocks.ledger.mockResolvedValue({ items: [{
    student: { id: 'student', displayName: '学员甲' },
    studentPackage: { productName: '周末课包', creditUnit: 'minute' },
    ledgerEntry: { id: 'credit-1', delta: -15, entryType: 'refund' },
  }] });
  host = document.createElement('div'); document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.useRealTimers(); });

it.each(['owner', 'admin'] as const)('scopes the %s overview to the current school and keeps real detail links', async role => {
  mocks.org.role = role;
  await render();
  expect(mocks.load).toHaveBeenCalledExactlyOnceWith('riverside', expect.any(AbortSignal));
  expect(mocks.legacy).not.toHaveBeenCalled();
  expect(names('.org-home-heading h1')).toEqual(['教学概览']);
  expect(names('.org-agenda h2')).toEqual(['待处理', '今日课表']);
  expect(host.querySelector('.org-home-session')?.textContent).toContain('班级 一班');
  expect(host.querySelector('.org-home-heading time')?.textContent).toContain('2026-12-19');
  expect(links('.org-home-heading')).toEqual([`${prefix}/schedule?create=1`]);
  expect(names('.org-home-metrics strong')).toEqual(['13', '42', '7', '8']);
  expect(names('.org-home-metrics a>span')[0]).toBe('今日开课');
  expect(host.querySelector('.org-home-metrics a')?.getAttribute('title')).toBe('不含已取消的课次');
  expect(links('.org-home-metrics')[0]).toBe(`${prefix}/schedule?date=2026-12-19`);
  expect(links('.org-home-shortcuts')).toEqual(['training', 'reports', 'packages', 'campuses'].map(id => `${prefix}/${id}`));
  expect(names('.org-home-session time')).toEqual(['23:00', '2026-12-20 00:30']);
  expect(host.querySelector('.org-home-session')?.textContent).toContain('6 位学员');
  expect(names('.org-home-summary')).toEqual(['今天还有 7 节课', '今天已完成 5 节课']);
  expect([...host.querySelectorAll('.org-home-summary')].every(item => item.getAttribute('href') === `${prefix}/schedule?date=2026-12-19`)).toBe(true);
  expect(links()).toEqual(expect.arrayContaining([
    `${prefix}/sessions/session-1`, `${prefix}/sessions/session-2`, `${prefix}/training/assignments/task/students/student`,
    `${prefix}/reports/draft`, `${prefix}/verification`, `${prefix}/schedule`,
  ]));
  expect(host.textContent).toContain('3 份');
  expect(mocks.verify).toHaveBeenCalledExactlyOnceWith('riverside', expect.any(AbortSignal));
  expect(host.querySelector('[data-original-verification]')).toBeNull();
  expect(links('.org-home-tools')).toEqual(['/timer', '/predict', '/alg', '/sim']);
});

it.each(['teacher', 'assistant'] as const)('limits %s to assigned work and the appropriate primary action', async role => {
  mocks.org.role = role;
  await render();
  expect(links('.org-home-heading')).toEqual([`${prefix}/training${role === 'teacher' ? '?create=1' : ''}`]);
  expect(links('.org-home-shortcuts')).toEqual([`${prefix}/training`, `${prefix}/reports`]);
  expect(names('.org-agenda h2')).toEqual(['今日课表', '待处理']);
  expect(names('.org-inbox strong')[0]).toBe('训练待批改');
  expect(names('.org-home-metrics a>span').slice(0, 2)).toEqual(['今日授课', '负责学员']);
  expect(links().join(' ')).not.toMatch(/verification|schedule\?create|operations|packages|students\?create/);
  expect(mocks.verify).not.toHaveBeenCalled();
  expect(mocks.finance).not.toHaveBeenCalled();
});

it('uses setup actions instead of a wall of zeroes for a new school, not an empty teacher roster', async () => {
  mocks.load.mockImplementation(async () => empty());
  await render();
  expect(host.querySelector('.org-home-metrics')).toBeNull();
  expect(links('.org-home-heading')).toEqual([`${prefix}/schedule?create=1`]);
  expect(links()).toContain(`${prefix}/classes`);
  expect(links()).toEqual(expect.arrayContaining([`${prefix}/classes?create=1`, `${prefix}/members?create=1`, `${prefix}/verification`]));
  expect(mocks.verify).not.toHaveBeenCalled();
  mocks.org = { ...mocks.org, role: 'assistant' };
  await render();
  expect(host.querySelector('.org-home-metrics')).not.toBeNull();
  expect(links().join(' ')).not.toContain('create=');
  expect(host.textContent).toContain('今天没有要上的课');
  expect(host.textContent).toContain('暂无待处理事项');
});

it('shows the completed day without an empty schedule message and leaves paid verification alone', async () => {
  mocks.load.mockImplementation(async () => dashboard({
    sessions: [], completedCount: 3, sessionCount: 3, pendingLeaves: null, pendingReviews: null, draftReports: null,
  }));
  mocks.verify.mockResolvedValue({ status: 'pending_review' });
  await render();
  expect(names('.org-home-summary')).toEqual(['今天已完成 3 节课']);
  expect(host.textContent).not.toContain('今天没有要上的课');
  expect(host.textContent).toContain('暂无待处理事项');
  expect(links()).not.toContain(`${prefix}/verification`);
});

it.each(['closed', 'verified', 'pending_review', 'awaiting_transfer', 'expired', 'rejected', 'revoked'] as const)(
  'uses only actionable verification status for %s and exposes no sensitive details', async status => {
    mocks.verify.mockResolvedValue(status === 'closed' ? null : { status });
    await render();
    const visible = !['closed', 'verified', 'pending_review'].includes(status);
    expect(links().includes(`${prefix}/verification`)).toBe(visible);
    expect(host.textContent).not.toMatch(/转账|打款|去认证/);
  });

it('shows application status without requesting payment details', async () => {
  mocks.verify.mockResolvedValue({ status: 'awaiting_transfer' });
  await render();
  expect(host.textContent).toContain('核对本次申请状态');
  expect(host.textContent).not.toMatch(/转账|打款|去认证/);
});

it.each(['suspended', 'archived'] as const)('keeps %s schools readable without creation or action requests', async status => {
  mocks.org.status = status;
  await render();
  expect(names('.org-home-heading .org-home-meta')).toEqual([status === 'suspended' ? '已暂停' : '已归档']);
  expect(links()).toEqual([`${prefix}/students`, `${prefix}/members`, `${prefix}/operations`, '/timer', '/predict', '/alg', '/sim']);
  expect(mocks.legacy).toHaveBeenCalledOnce();
  mocks.org = { ...mocks.org, role: 'viewer' };
  await render();
  expect(links()).toEqual([`${prefix}/members`, '/timer', '/predict', '/alg', '/sim']);
  for (const request of [mocks.load, mocks.verify, mocks.finance, mocks.ledger, mocks.members]) expect(request).not.toHaveBeenCalled();
});

it('uses only the existing financial and ledger APIs for finance', async () => {
  mocks.org.role = 'finance';
  await render();
  expect(names('.org-home-metrics strong')).toEqual(['4', '2', '1', '56']);
  expect(links('.org-home-metrics')[0]).toBe(`${prefix}/packages`);
  expect(host.textContent).toContain('-15 分钟');
  expect(links('.org-home-heading')).toEqual([`${prefix}/packages?create=1`]);
  expect(links()).toContain(`${prefix}/students/student/credits`);
  expect(links()).not.toContain(`${prefix}/students`);
  expect(mocks.load).not.toHaveBeenCalled();
  expect(mocks.verify).not.toHaveBeenCalled();
  expect(mocks.finance).toHaveBeenCalledOnce();
  expect(mocks.ledger).toHaveBeenCalledExactlyOnceWith('riverside', 1, 3);
});

it('only shows the roster and training tools to read-only members', async () => {
  mocks.org.role = 'viewer';
  await render();
  expect(links()).toEqual([`${prefix}/members`, '/timer', '/predict', '/alg', '/sim']);
  expect(host.textContent).toContain('王老师');
  expect(mocks.members).toHaveBeenCalledExactlyOnceWith('riverside', 1, 3);
  for (const restricted of [mocks.verify, mocks.finance, mocks.ledger, mocks.load]) expect(restricted).not.toHaveBeenCalled();
});

it('keeps delayed requests isolated when switching schools or accounts', async () => {
  const first = Promise.withResolvers<TeachingOrganizationDashboard>();
  const other = Promise.withResolvers<TeachingOrganizationDashboard>();
  const original = dashboard();
  mocks.load.mockReturnValueOnce(first.promise).mockImplementationOnce(async () => empty()).mockReturnValueOnce(other.promise);
  await render();
  const signal = mocks.load.mock.calls[0][1] as AbortSignal;
  mocks.org = { ...mocks.org, id: 'org-2', slug: 'other' };
  await render();
  expect(signal.aborted).toBe(true);
  expect(host.textContent).toContain('邀请学员');
  await act(async () => first.resolve(original));
  expect(host.textContent).not.toContain('F2L');
  mocks.user = { uid: 47 };
  await render();
  expect(host.textContent).not.toContain('建立学员档案');
  mocks.user = null;
  await render();
  await act(async () => other.resolve(original));
  expect(host.textContent).toBe('');
});

it('blocks mismatched role data and retries without first rendering stale details', async () => {
  mocks.load.mockResolvedValueOnce(dashboard({ organization: { ...mocks.org, role: 'teacher' } }));
  await render();
  expect(host.querySelector('[role="alert"]')).not.toBeNull();
  expect(host.textContent).not.toContain('陆舟');
  expect(mocks.verify).not.toHaveBeenCalled();
  await act(async () => host.querySelector<HTMLButtonElement>('.org-home-retry button')!.click());
  expect(host.querySelector('[role="alert"]')).toBeNull();
  expect(host.textContent).toContain('陆舟');
});

it('keeps the schedule readable when the verification request fails and retries just that section', async () => {
  mocks.verify.mockRejectedValueOnce(new Error('offline'));
  await render();
  expect(host.textContent).toContain('陆舟');
  expect(host.querySelector('.org-home-retry')).not.toBeNull();
  await act(async () => host.querySelector<HTMLButtonElement>('.org-home-retry button')!.click());
  expect(mocks.load).toHaveBeenCalledOnce();
  expect(mocks.verify).toHaveBeenCalledTimes(2);
  expect(links()).toContain(`${prefix}/verification`);
});

it('refreshes the roster at school midnight, independently of browser locale', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-19T15:59:59Z'));
  mocks.lang = 'en';
  mocks.load.mockResolvedValueOnce(dashboard()).mockResolvedValueOnce(dashboard({ today: '2026-12-20' }));
  await render();
  expect(host.textContent).toContain('Teaching overview');
  expect(host.querySelector('.org-home-heading time')?.textContent).toContain('2026-12-19 Sat');
  await act(async () => { await vi.advanceTimersByTimeAsync(2_500); });
  expect(mocks.load).toHaveBeenCalledTimes(2);
  expect(host.querySelector('.org-home-heading time')?.textContent).toContain('2026-12-20 Sun');
});

it('keeps standalone teacher task creation separate from scheduling and student creation', async () => {
  mocks.org.role = 'teacher';
  await render(false);
  expect(links('.org-overview-actions')).toEqual(['/org/riverside/training?create=1']);
  expect(mocks.verify).not.toHaveBeenCalled();
});

it('retains standalone organization pages with their original summary, verification and tool links', async () => {
  await render(false);
  expect(host.querySelector('[data-original-verification]')).not.toBeNull();
  expect(mocks.legacy).toHaveBeenCalledExactlyOnceWith('riverside');
  expect(mocks.load).not.toHaveBeenCalled();
  expect(host.querySelector('.org-home')).toBeNull();
  expect(links('.org-tool-grid')).toEqual(['/timer', '/predict', '/alg', '/sim']);
});
