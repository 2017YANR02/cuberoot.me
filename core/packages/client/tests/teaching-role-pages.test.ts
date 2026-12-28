// @vitest-environment jsdom
import { act, createElement, useLayoutEffect, useState, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { TeachingLearningContext } from '@cuberoot/shared/teaching';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';

const mocks = vi.hoisted(() => ({ user: null as null | { uid: number }, contexts: vi.fn(), reply: vi.fn(), conversation: vi.fn(), router: { replace: vi.fn(), push: vi.fn() }, orgContexts: vi.fn(), sessions: vi.fn(), reports: vi.fn(), feedback: vi.fn(), assignments: vi.fn(), organization: vi.fn(), organizations: vi.fn(), createOrganization: vi.fn(), t: (zh: string) => zh, pathname: '/org/fixture' }));
vi.mock('@/lib/notifications-api', () => ({ fetchNotifications: async () => [] }));
vi.mock('@/hooks/useT', () => ({ useT: () => mocks.t }));
vi.mock('@/lib/auth-store', () => ({ useAuthUser: () => mocks.user, getAuthUser: () => mocks.user, getSessionToken: () => mocks.user ? `fixture-${mocks.user.uid}` : '', nextQuery: () => '', loginHref: () => '/account?next=' + encodeURIComponent(mocks.pathname), hasAdminAccess: () => false }));
vi.mock('@/lib/teaching-saas-api', () => ({ TeachingApiError: class extends Error { constructor(public code: string, public status: number, detail: string) { super(detail); } }, listTeachingLearningContexts: mocks.contexts, listTeachingOrganizationLearningContexts: mocks.orgContexts, listLearnerTeachingSessions: mocks.sessions, listLearnerTeachingWeeklyReports: mocks.reports, listLearnerTeachingLessonFeedback: mocks.feedback, listSelfTeachingTrainingAssignments: mocks.assignments, getTeachingConversation: mocks.conversation, replyTeachingConversation: mocks.reply,
  listTeachingConversationMessages: async () => ({ messages: [], nextAfterSequence: 0, hasMore: false }),
  getTeachingOrganization: mocks.organization, listTeachingOrganizations: mocks.organizations, createTeachingOrganization: mocks.createOrganization }));
vi.mock('@/hooks/useEntryRouter', () => ({ useEntryRouter: () => mocks.router }));
vi.mock('next/navigation', () => ({ usePathname: () => mocks.pathname, useParams: () => ({ orgSlug: 'school', studentId: 'student-school', lang: 'zh' }) }));
vi.mock('@/components/AppLink', () => ({ default: (props: React.ComponentProps<'a'> & { onNavigate?: (event: { preventDefault(): void }) => void }) => {
  const { href, className, title, children, 'aria-current': current, 'aria-label': label } = props;
  return createElement('a', { href, className, title,
    onClick: (event: React.MouseEvent) => { event.preventDefault(); props.onNavigate?.(event); }, 'aria-current': current, 'aria-label': label }, children);
} }));
vi.mock('@/components/PageHeading', () => ({ default: ({ children }: { children: ReactNode }) => createElement('h1', {}, children) }));
vi.mock('@/components/BackHome', () => ({ default: () => null }));
vi.mock('@/components/PageBackLink', () => ({ default: ({ fallback, acceptEntry }: {
  fallback: string; acceptEntry?: (href: string) => boolean;
}) => createElement('a', { className: 'back', href: fallback,
  'data-student': acceptEntry?.('/platform/org/fixture/students/example'),
  'data-other': acceptEntry?.('/platform/org/private/packages') }) }));
vi.mock('@/components/teaching/TrainingDailyBoard', () => ({
  default: ({ review }: { review?: ReactNode }) => createElement('section', { className: 'daily-board' }, review),
}));
vi.mock('@/components/teaching/TeachingUi', async original => ({
  ...await original<typeof import('@/components/teaching/TeachingUi')>(),
  teachingErrorMessage: (reason: Error) => reason.message,
}));
vi.mock('@/app/[lang]/org/_components/OrgUi', () => ({ MutationMessage: ({ message }: { message: string }) => message, teachingErrorMessage: (reason: Error) => reason.message, teachingRoleLabel: (role: string) => role, useOperationKey: () => ({ get: () => 'fixture-key', reset: vi.fn() }) }));
vi.mock('@/app/[lang]/org/_components/EnterpriseVerificationAdmin', () => ({ default: () => null }));
import LearningCenterPage from '@/app/[lang]/learn/page';
import LearnerOverviewPage from '@/app/[lang]/learn/[orgSlug]/students/[studentId]/page';
import LearnerTrainingPage from '@/app/[lang]/training/[orgSlug]/page';
import OrganizationsPage from '@/app/[lang]/org/page';
import OrgWorkspace, { OrgSectionTitle } from '@/app/[lang]/org/_components/OrgWorkspace';
import { PlatformEntryRolesContext, PlatformNavigationContext } from '@/lib/platform-navigation-context';
import { platformSharedPathname } from '@/lib/platform-navigation';
import PlatformOrganizationStudio from '@/components/platform/PlatformOrganizationStudio';
import { organizationEntry, rememberOrganization } from '@/lib/teaching/organization-entry';
import { TeachingApiError, type TeachingOrganizationAccess } from '@/lib/teaching-saas-api';
import { CreateSchoolDialog } from '@/components/teaching/OrganizationDirectory';
import TeachingConversationThread from '@/components/teaching/TeachingConversationThread';
import LearnerWorkspace from '@/components/teaching/LearnerWorkspace';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLDivElement;
beforeEach(() => { vi.clearAllMocks(); localStorage.clear(); mocks.organization.mockReset(); mocks.user = { uid: 1 }; mocks.pathname = '/org/fixture'; host = document.createElement('div'); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); });
const context = (kind: 'student' | 'guardian', name: string): TeachingLearningContext => ({
  organization: { id: `org-${name}`, slug: name, name: `机构 ${name}`, timezone: 'Asia/Shanghai', status: 'active' },
  student: { id: `student-${name}`, displayName: `学员 ${name}`, status: 'active' },
  relationships: kind === 'student' ? [{ kind: 'student' }] : [{ kind: 'guardian', guardianLinkId: 'guardian', relationship: '家长' }],
} as TeachingLearningContext);

function institution(slug = 'fixture', role: TeachingOrganizationAccess['role'] = 'owner',
  status: TeachingOrganizationAccess['status'] = 'active'): TeachingOrganizationAccess {
  return { id: 'id-' + slug, slug, name: '机构 ' + slug, role, status, version: 1, timezone: 'Asia/Shanghai' };
}

async function renderOrganization(path: string, title: string) {
  mocks.pathname = path;
  const workspace = createElement(OrgWorkspace, { orgSlug: 'fixture', children: () => createElement(OrgSectionTitle, null, title) });
  const platform = path.startsWith('/zh/platform/');
  const studio = platform ? createElement(PlatformOrganizationStudio, {
    owner: String(mocks.user?.uid), orgSlug: 'fixture', pathname: platformSharedPathname(path),
    parentHref: path.endsWith('/credits') ? '/platform/org/fixture/students/example' : '/platform/org/fixture',
    headerStart: '品牌', headerAction: null, children: workspace,
  }) : workspace;
  await act(async () => root.render(createElement(PlatformNavigationContext, { value: platform }, studio)));
}

it('warns before switching schools after a failed reply but clears the guard after a successful retry', async () => {
  const actor = { role: 'teacher', displayName: '老师' };
  const createdAt = '2026-01-02T00:00:00Z';
  const conversation = { subject: '课堂消息', student: { displayName: '学员' }, createdBy: actor, createdAt, lastReadSequence: 0 };
  mocks.organization.mockResolvedValue(institution());
  mocks.organizations.mockResolvedValue([institution(), institution('other')]);
  mocks.conversation.mockResolvedValue({ conversation });
  mocks.reply.mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce({
    conversation, message: { id: 'reply', sequence: 1, author: actor, createdAt, body: '回复' },
  });
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  document.body.append(host);
  try {
    await act(async () => root.render(createElement(PlatformOrganizationStudio, {
      owner: '1', orgSlug: 'fixture', pathname: '/org/fixture/students/student/messages/thread',
      parentHref: '/platform/org/fixture', headerStart: null, headerAction: null,
      children: createElement(TeachingConversationThread, {
        orgSlug: 'fixture', studentId: 'student', conversationId: 'thread', baseHref: '/org/fixture',
        canReply: true, canMarkRead: false,
      }),
    })));
    const field = host.querySelector('textarea')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(field, '回复');
      field.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => field.form!.requestSubmit());
    await act(async () => host.querySelector<HTMLButtonElement>('.org-switch-sidebar')!.click());
    const link = document.querySelector<HTMLAnchorElement>('.org-school-list a[href="/org/other"]')!;
    await act(async () => link.click());
    expect(confirm).toHaveBeenCalledOnce();
    expect(field.value).toBe('回复');
    await act(async () => field.form!.requestSubmit());
    expect(field.value).toBe('');
    await act(async () => link.click());
    expect(confirm).toHaveBeenCalledOnce();
    expect(document.querySelector('.org-school-list')).toBeNull();
  } finally {
    confirm.mockRestore();
    host.remove();
  }
});

it('shows the page heading in the school studio and preserves standalone navigation', async () => {
  mocks.organization.mockResolvedValue(institution());
  await renderOrganization('/zh/platform/org/fixture/students', '学员管理');
  expect(host.querySelector('h1')?.textContent).toBe('学员管理');
  expect(host.querySelector('.org-switch-sidebar .af-nav-label')?.textContent).toBe('机构 fixture');
  expect(host.querySelector('.org-nav')).toBeNull();
  await renderOrganization('/zh/org/fixture/students', '学员');
  expect(host.querySelector('h2')?.textContent).toBe('学员');
  expect(host.querySelectorAll('.org-nav a')).toHaveLength(11);
  expect(host.querySelector('.org-nav [aria-current]')?.textContent).toBe('学员');
  await renderOrganization('/zh/platform/org/fixture/students/example', '学员详情');
  expect(host.querySelector('h1')?.textContent).toBe('学员详情');
  expect(host.querySelector('.af-nav-menu [aria-current]')?.textContent).toBe('学员管理');
});

it.each([
  ['owner', 12], ['admin', 12], ['teacher', 8], ['assistant', 8], ['finance', 4], ['viewer', 2],
] as const)('shows the permitted destinations directly for %s', async (role, count) => {
  mocks.organization.mockResolvedValue(institution('fixture', role));
  await renderOrganization('/zh/platform/org/fixture/members', '团队成员');
  const destinations = () => Array.from(host.querySelectorAll('.af-nav-menu a'), link => link.getAttribute('href'));
  const links = destinations();
  expect(links).toHaveLength(count);
  expect(new Set(links).size).toBe(count);
  expect(host.querySelectorAll('.af-nav-menu a[aria-current]')).toHaveLength(1);
  expect(host.querySelector('.af-nav-menu [aria-current]')?.textContent).toBe('团队成员');
  expect(host.querySelector('.af-nav-sidebar details')).toBeNull();
  if (role === 'viewer') expect(links).toEqual(['/org/fixture', '/org/fixture/members']);
  expect(links.includes('/org/fixture/verification')).toBe(role === 'owner' || role === 'admin');

  const shell = host.querySelector('.workspace-navigation-shell');
  const toggle = host.querySelector<HTMLButtonElement>('.af-nav-sidebar .af-nav-toggle')!;
  expect(shell?.querySelector('.af-nav-body > .af-nav-corner')).not.toBeNull();
  expect(host.querySelectorAll('.af-nav-menu .af-nav-link > .af-nav-icon svg')).toHaveLength(count + 1);
  expect(links.includes('/org/fixture/sessions')).toBe(!['viewer', 'finance'].includes(role));
  for (const collapsed of [true, false]) {
    await act(async () => toggle.click());
    expect(shell?.getAttribute('data-collapsed')).toBe(String(collapsed));
    expect(toggle.getAttribute('aria-expanded')).toBe(String(!collapsed));
    expect(destinations()).toEqual(links);
    const selected = host.querySelector('.af-nav-menu a[aria-current="page"]');
    expect(selected?.getAttribute('aria-label')).toBe('团队成员');
    expect(selected?.getAttribute('title')).toBe(collapsed ? '团队成员' : null);
  }
});

it('keeps the school sidebar collapsed when navigating from schedule and restores its labels', async () => {
  mocks.organization.mockResolvedValue(institution('fixture', 'admin'));
  await renderOrganization('/zh/platform/org/fixture/schedule', '课次与排课');
  const toggle = host.querySelector<HTMLButtonElement>('.af-nav-toggle')!;
  await act(async () => toggle.click());
  expect(host.querySelector('.af-nav-menu [aria-current]')?.getAttribute('title')).toBe('课次与排课');
  await renderOrganization('/zh/platform/org/fixture/students', '学员管理');
  expect(host.querySelector('.af-nav-toggle')?.getAttribute('aria-expanded')).toBe('false');
  expect(host.querySelector('.af-nav-menu [aria-current]')?.getAttribute('title')).toBe('学员管理');
  await act(async () => toggle.click());
  expect(host.querySelector('.af-nav-menu [aria-current] .af-nav-label')?.textContent).toBe('学员管理');
  expect(host.querySelector('.org-switch-sidebar')?.getAttribute('aria-label')).toBe('我的机构 机构 fixture 管理员');
});

it('selects schedule by its canonical path and clears private content on loss of permission', async () => {
  mocks.organization.mockResolvedValueOnce(institution()).mockResolvedValueOnce(institution('fixture', 'viewer'));
  await renderOrganization('/zh/platform/org/fixture/schedule', '课次与排课');
  expect(host.querySelector('.af-nav-menu a[aria-current]')?.getAttribute('href')).toBe('/org/fixture/sessions');
  expect(host.querySelectorAll('.org-nav-label')).toHaveLength(3);
  expect(host.querySelector('.org-content')).not.toBeNull();
  await act(async () => { document.dispatchEvent(new Event('visibilitychange')); });
  expect(host.querySelector('.org-content')).toBeNull();
  expect(host.querySelector('.platform-state-permission')).not.toBeNull();
  expect(host.querySelectorAll('.af-nav-menu a')).toHaveLength(2);
});

it('separates a finance ledger from the private student route', async () => {
  mocks.organization.mockResolvedValue(institution('fixture', 'finance'));
  await renderOrganization('/zh/platform/org/fixture/students/example/credits', '课包与流水');
  expect(host.querySelector('.af-nav-menu [aria-current]')?.textContent).toBe('课包管理');
  expect(host.querySelector('h1')?.textContent).toBe('课包与流水');
  expect(host.querySelector('.back')?.getAttribute('href')).toBe('/platform/org/fixture/packages');
  expect(host.querySelector('.back')?.getAttribute('data-student')).toBe('false');
  expect(host.querySelector('.back')?.getAttribute('data-other')).toBe('false');
  await renderOrganization('/zh/platform/org/fixture/students/example/responsibilities', '学员详情');
  expect(host.querySelector('.org-content')).toBeNull();
  expect(host.textContent).not.toContain('学员详情');
});

it.each([403, 404])('shows the authorized school list after a %s without exposing the unavailable school', async status => {
  mocks.organization.mockRejectedValueOnce(new TeachingApiError('ORGANIZATION_NOT_FOUND', status, 'Old private school name'));
  mocks.organizations.mockResolvedValueOnce([institution('other')]);
  await renderOrganization('/zh/platform/org/fixture/students', '旧机构学员');
  expect(host.querySelector('.org-school-list a')?.getAttribute('href')).toBe('/org/other');
  expect(host.querySelector('.org-content, .af-nav-sidebar')).toBeNull();
  expect(host.textContent).not.toMatch(/Old private school name|旧机构学员/);
});

it('keeps temporary membership failures recoverable without assuming the school is gone', async () => {
  mocks.organization.mockRejectedValueOnce(new TeachingApiError('TIMEOUT', 408, 'Timed out')).mockResolvedValueOnce(institution());
  await renderOrganization('/zh/platform/org/fixture/students', '学员管理');
  expect(host.querySelector('.org-content')).toBeNull();
  expect(mocks.organizations).not.toHaveBeenCalled();
  await act(async () => host.querySelector<HTMLButtonElement>('.org-studio-actions .btn-secondary')!.click());
  expect(host.querySelector('h1')?.textContent).toBe('学员管理');
});

it('preserves historical access but does not offer verification for inactive schools', async () => {
  mocks.organization.mockResolvedValue(institution('fixture', 'owner', 'archived'));
  await renderOrganization('/zh/platform/org/fixture/students', '学员管理');
  expect(host.querySelector('.org-content')).not.toBeNull();
  expect(host.querySelectorAll('.af-nav-menu a')).toHaveLength(11);
  expect(host.querySelector('a[href$="/verification"]')).toBeNull();
});

it('generates the school address on submit and reuses it after a network failure', async () => {
  const onCreated = vi.fn();
  mocks.createOrganization.mockRejectedValueOnce(new Error('Offline'))
    .mockImplementationOnce(async ({ slug }) => institution(slug));
  await act(async () => root.render(createElement(CreateSchoolDialog, { onCreated, onClose: vi.fn() })));
  const form = document.querySelector<HTMLFormElement>('.org-school-create')!;
  expect(form.querySelector('[name="slug"]')).toBeNull();
  expect(form.textContent).not.toContain('工作台地址');
  const name = form.querySelector<HTMLInputElement>('[name="name"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(name, '测试课堂');
    name.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await act(async () => form.requestSubmit());
  await act(async () => form.requestSubmit());
  const [input, key] = mocks.createOrganization.mock.calls[0];
  expect(input).toEqual({ name: '测试课堂', timezone: 'Asia/Shanghai', slug: expect.stringMatching(/^school-[a-f0-9]{12}$/) });
  expect(mocks.createOrganization).toHaveBeenNthCalledWith(2, input, key);
  expect(onCreated).toHaveBeenCalledWith(institution(input.slug));
});

it('uses only a live membership belonging to the current account to restore a school', () => {
  const a = institution('a'), b = institution('b'), c = institution('c');
  expect(organizationEntry('1', [])).toBeNull();
  expect(organizationEntry('1', [a])).toEqual(a);
  expect(organizationEntry('1', [a, b])).toBeNull();
  rememberOrganization('1', b);
  expect(organizationEntry('1', [a, b])).toEqual(b);
  expect(organizationEntry('1', [a, c])).toBeNull();
  expect(organizationEntry('1', [{ ...b, status: 'suspended' }])).toBeNull();
  expect(organizationEntry('2', [a, b])).toBeNull();
  expect(organizationEntry('1', [{ ...b, status: 'archived' }, a])).toEqual(a);
});

it('does not show the selection step for one school, and keeps a first or multiple school choice accessible', async () => {
  mocks.pathname = '/zh/platform/org';
  async function render(organizations: TeachingOrganizationAccess[]) {
    const value = { instructor: 'none' as const, learner: false, organization: !!organizations.length, organizations,
      failed: false, checking: false, retry: vi.fn() };
    await act(async () => root.render(createElement(NuqsTestingAdapter, { children:
      createElement(PlatformNavigationContext, { value: true }, createElement(PlatformEntryRolesContext, { value }, createElement(OrganizationsPage))) })));
  }
  await render([]);
  expect(host.querySelector('h1')?.textContent).toBe('创建第一家机构');
  await render([institution('one'), institution('two'), institution('old', 'owner', 'archived')]);
  expect(host.querySelectorAll('.org-school-list a')).toHaveLength(3);
  expect(mocks.router.replace).not.toHaveBeenCalled();
  await render([institution('one')]);
  expect(mocks.router.replace).toHaveBeenCalledWith('/zh/org/one');
  expect(mocks.organizations).not.toHaveBeenCalled();
  expect(host.querySelector('.org-school-list')).toBeNull();
});

it('keeps the organization deep link through sign-in without rendering private navigation', async () => {
  mocks.user = null;
  mocks.pathname = '/zh/platform/org/fixture/training?page=2';
  await act(async () => root.render(createElement(PlatformNavigationContext, { value: true },
    createElement(OrgWorkspace, { orgSlug: 'fixture', children: () => 'private' }))));
  expect(mocks.organization).not.toHaveBeenCalled();
  expect(host.querySelector('.af-nav-menu, .org-content')).toBeNull();
  expect(host.querySelector('a')?.getAttribute('href')).toBe('/account?next=' + encodeURIComponent(mocks.pathname));
});

it('renders student training access and guardian learner links from their own contexts', async () => {
  mocks.contexts.mockResolvedValueOnce([context('student', 'self')]).mockResolvedValueOnce([context('guardian', 'child')]);
  await act(async () => root.render(createElement(LearningCenterPage)));
  expect(host.querySelector('a[href="/training/self"]')).not.toBeNull();
  expect(host.textContent).toContain('本人');
  mocks.user = { uid: 2 };
  await act(async () => root.render(createElement(LearningCenterPage)));
  expect(host.querySelector('a[href="/learn/child/students/student-child"]')).not.toBeNull();
  expect(host.textContent).toContain('监护人：家长');
  expect(host.querySelector('a[href^="/training/"]')).toBeNull();
});

it('removes previous student training links immediately while the next account loads', async () => {
  let finish!: (value: TeachingLearningContext[]) => void;
  mocks.contexts.mockResolvedValueOnce([context('student', 'private')]).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  await act(async () => root.render(createElement(LearningCenterPage)));
  expect(host.textContent).toContain('机构 private');
  mocks.user = { uid: 2 };
  await act(async () => root.render(createElement(LearningCenterPage)));
  expect(host.textContent).not.toContain('机构 private');
  expect(host.querySelector('a[href="/training/private"]')).toBeNull();
  await act(async () => finish([context('guardian', 'current')]));
  expect(host.textContent).toContain('学员 current');
});

it('does not let an old institution request overwrite a later account', async () => {
  let finish!: (value: unknown[]) => void;
  mocks.organizations.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }))
    .mockResolvedValueOnce([{ id: 'new', slug: 'new', name: '新机构', role: 'owner', status: 'active' }]);
  await act(async () => root.render(createElement(NuqsTestingAdapter, { children: createElement(OrganizationsPage) })));
  mocks.user = { uid: 2 };
  await act(async () => root.render(createElement(NuqsTestingAdapter, { children: createElement(OrganizationsPage) })));
  expect(host.textContent).toContain('新机构');
  await act(async () => finish([{ id: 'old', slug: 'old', name: '旧账号私有机构', role: 'owner', status: 'active' }]));
  expect(host.textContent).not.toContain('旧账号私有机构');
  expect(host.textContent).toContain('新机构');
});

it('does not request private learner or institution resources for guests', async () => {
  mocks.user = null;
  await act(async () => root.render(createElement(LearningCenterPage)));
  expect(mocks.contexts).not.toHaveBeenCalled();
  expect(host.textContent).toContain('登录');
  await act(async () => root.render(createElement(NuqsTestingAdapter, { children: createElement(OrganizationsPage) })));
  expect(mocks.organizations).not.toHaveBeenCalled();
});

it('remounts organization children before loading a different account or organization', async () => {
  let finish!: (value: unknown) => void;
  mocks.organization.mockResolvedValueOnce({ id: 'old', slug: 'fixture', name: '原账号机构', role: 'owner', status: 'active' })
    .mockResolvedValueOnce({ id: 'old', slug: 'fixture', name: '原账号机构', role: 'owner', status: 'active' })
    .mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }))
    .mockResolvedValueOnce({ id: 'other', slug: 'other', name: '另一个机构', role: 'teacher', status: 'active' });
  let mounts = 0;
  function PrivateDraft() {
    const [owner] = useState(() => { mounts++; return mocks.user?.uid; });
    return createElement('p', {}, `私有草稿 ${owner}`);
  }
  const render = (orgSlug = 'fixture') => root.render(createElement(OrgWorkspace, { orgSlug, children: () => createElement(PrivateDraft) }));
  await act(async () => render());
  expect(host.textContent).toContain('私有草稿 1');
  mocks.user = { uid: 1 };
  await act(async () => render());
  expect(mounts).toBe(1);
  mocks.user = { uid: 2 };
  await act(async () => render());
  expect(host.textContent).not.toContain('原账号机构');
  expect(host.textContent).not.toContain('私有草稿 1');
  await act(async () => render('other'));
  await act(async () => finish({ id: 'stale', slug: 'fixture', name: '延迟机构', role: 'owner', status: 'active' }));
  expect(host.textContent).toContain('另一个机构');
  expect(host.textContent).toContain('私有草稿 2');
  expect(host.textContent).not.toContain('延迟机构');
});

it('never commits the former learner context or child draft after account changes', async () => {
  const commits: string[] = [];
  let finish!: (value: TeachingLearningContext[]) => void;
  mocks.orgContexts.mockResolvedValueOnce([context('student', 'self')])
    .mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  function PrivateView({ isSelf }: { isSelf: boolean }) {
    const [draftOwner] = useState(() => mocks.user?.uid);
    useLayoutEffect(() => { commits.push(`${mocks.user?.uid}:${isSelf}:${draftOwner}`); });
    return createElement('p', {}, `草稿 ${draftOwner}`);
  }
  const render = () => root.render(createElement(LearnerWorkspace, {
    orgSlug: 'self', studentId: 'student-self', children: (_context, isSelf) => createElement(PrivateView, { isSelf }),
  }));
  await act(async () => render());
  expect(host.textContent).toContain('学员本人');
  mocks.user = { uid: 2 };
  await act(async () => render());
  expect(commits).not.toContain('2:true:1');
  expect(host.textContent).not.toContain('草稿 1');
  await act(async () => finish([context('guardian', 'self')]));
  expect(host.textContent).toContain('监护人：家长');
  expect(host.textContent).toContain('草稿 2');
  expect(host.querySelector('a[href^="/training/"]')).toBeNull();
});


it('distinguishes school learners and guardians in one account and keeps training on the matching profile', async () => {
  mocks.contexts.mockResolvedValueOnce([context('student', 'self'), context('guardian', 'child')]);
  await act(async () => root.render(createElement(LearningCenterPage)));
  expect(host.querySelector('h1')?.textContent).toBe('机构学习');
  expect(host.querySelectorAll('a[href^="/training/"]')).toHaveLength(1);
  const self = host.querySelector('a[href="/training/self"]')?.closest('li');
  expect(self?.textContent).toContain('学员本人');
  expect(self?.textContent).toContain('机构 self');
  const child = host.querySelector('a[href="/learn/child/students/student-child"]')?.closest('li');
  expect(child?.textContent).toContain('监护人：家长');
  expect(child?.textContent).toContain('课表与反馈');
  expect(child?.querySelector('a[href^="/training/"]')).toBeNull();
});

it('loads the selected learner summaries only after verifying the organization and profile', async () => {
  const wrongSchool = { ...context('student', 'school'), organization: { slug: 'other', name: '其他机构' } };
  mocks.orgContexts.mockResolvedValueOnce([wrongSchool]).mockResolvedValueOnce([context('guardian', 'school')]);
  mocks.sessions.mockResolvedValueOnce({ items: [], total: 3 });
  mocks.reports.mockResolvedValueOnce({ items: [{ weekStart: '2026-12-07', weekEnd: '2026-12-13' }] });
  mocks.feedback.mockResolvedValueOnce({ items: [{ summary: '已发布反馈内容' }] });
  await act(async () => root.render(createElement(LearnerOverviewPage)));
  expect(host.querySelector('[role="alert"]')).not.toBeNull();
  expect(mocks.sessions).not.toHaveBeenCalled();
  expect(mocks.reports).not.toHaveBeenCalled();
  expect(mocks.feedback).not.toHaveBeenCalled();
  await act(async () => host.querySelector('button')!.click());
  expect(mocks.sessions).toHaveBeenCalledExactlyOnceWith('school', 'student-school', 1, 25);
  for (const request of [mocks.reports, mocks.feedback]) {
    expect(request).toHaveBeenCalledExactlyOnceWith('school', 'student-school', 1, 1);
  }
  expect(host.textContent).toContain('机构 school');
  expect(host.textContent).toContain('监护人：家长');
  expect(host.textContent).toContain('2026-12-07');
  expect(host.textContent).toContain('已发布反馈内容');
  expect(mocks.assignments).not.toHaveBeenCalled();
  expect(host.querySelector('a[href^="/training/"]')).toBeNull();
});

it('launches smart assignments in the verified timer from a learner profile', async () => {
  mocks.orgContexts.mockResolvedValueOnce([context('student', 'school')]);
  mocks.sessions.mockResolvedValueOnce({ items: [], total: 0 });
  mocks.reports.mockResolvedValueOnce({ items: [], total: 0 });
  mocks.feedback.mockResolvedValueOnce({ items: [] });
  mocks.assignments.mockResolvedValueOnce({ items: [{
    assignment: { id: 'task', title: 'Smart', status: 'published', scheduleKind: 'once',
      startsAt: '2020-01-01T00:00:00Z', endsAt: '2099-01-01T00:00:00Z', expectedCount: 5 },
    templateVersion: { source: 'timer', toolConfig: { schemaVersion: 1,
      smartCubeTask: { eventId: '333', targetCount: 5, maxMs: 20000 } } },
    target: { evidenceCount: '2' },
  }] });
  await act(async () => root.render(createElement(LearnerOverviewPage)));
  expect(host.querySelector('a[href^="/timer"]')?.getAttribute('href')).toBe('/timer?trainingOrg=school&trainingAssignment=task&smartCubeTask=1');
});

it('shows only an active self assignment action and lets one failed preview retry independently', async () => {
  mocks.orgContexts.mockResolvedValueOnce([context('student', 'school')]);
  mocks.sessions.mockResolvedValueOnce({ items: [], total: 0 });
  mocks.reports.mockResolvedValueOnce({ items: [], total: 0 });
  mocks.feedback.mockRejectedValueOnce(new Error('反馈加载失败')).mockResolvedValueOnce({ items: [{ summary: '再练一次' }] });
  mocks.assignments.mockResolvedValueOnce({ items: [{
    assignment: { id: 'task', title: '本周训练', status: 'published', startsAt: '2020-01-01T00:00:00Z', endsAt: null, expectedCount: 5 },
    templateVersion: { source: 'timer', toolConfig: { schemaVersion: 1 } },
    target: { evidenceCount: '0' },
  }] });
  await act(async () => root.render(createElement(LearnerOverviewPage)));
  expect(mocks.assignments).toHaveBeenCalledExactlyOnceWith('school', 1, 25);
  expect(host.querySelector('a[href^="/timer"]')?.getAttribute('href')).toContain('task');
  expect(host.querySelector('[role="alert"] button')?.textContent).toBe('重试');
  await act(async () => host.querySelector<HTMLButtonElement>('[role="alert"] button')!.click());
  expect(host.textContent).toContain('再练一次');
  expect(mocks.assignments).toHaveBeenCalledTimes(1);
  expect(mocks.sessions).toHaveBeenCalledTimes(1);
});

it.each([
  ['in_progress', null, true],
  ['scheduled', 'pending', true],
  ['scheduled', null, false],
] as const)('orders self previews by session %s and leave %s without opening a closed assignment', async (status, leave, first) => {
  mocks.orgContexts.mockResolvedValueOnce([context('student', 'school')]);
  mocks.sessions.mockResolvedValueOnce({ items: [{
    title: '测试课次', status, startsAt: '2026-12-20T06:00:00Z', endsAt: '2026-12-20T07:00:00Z',
    timezone: 'Asia/Shanghai', activeLeaveRequest: leave ? { status: leave } : null,
  }], total: 3 });
  mocks.reports.mockResolvedValueOnce({ items: [], total: 0 });
  mocks.feedback.mockResolvedValueOnce({ items: [], total: 0 });
  mocks.assignments.mockResolvedValueOnce({ items: [{
    assignment: { id: 'closed', title: '已结束练习', status: 'closed', startsAt: '2020-01-01T00:00:00Z', endsAt: null, expectedCount: 5 },
    templateVersion: { source: 'timer', toolConfig: { schemaVersion: 1 } },
    target: { evidenceCount: '1' },
  }], total: 1 });
  await act(async () => root.render(createElement(LearnerOverviewPage)));
  expect(host.querySelector('.school-priorities a')?.getAttribute('href')).toBe(first
    ? '/learn/school/students/student-school/sessions' : '/training/school');
  expect(host.querySelector('a[href^="/timer"]')).toBeNull();
  expect(host.textContent).toContain('共 3 节课');
  expect(mocks.assignments).toHaveBeenCalledTimes(1);
});

it.each(['in_progress', 'pending', 'scheduled'] as const)('looks past later records to find %s and available practice', async state => {
  mocks.orgContexts.mockResolvedValueOnce([context('student', 'school')]);
  const later = { title: '远期课次', status: 'scheduled', timezone: 'Asia/Shanghai',
    startsAt: '2099-12-01T12:00:00Z', endsAt: '2099-12-01T13:00:00Z' };
  mocks.sessions.mockResolvedValueOnce({ items: [
    { ...later, status: 'cancelled' }, later,
    { ...later, title: '当前关注的课次', startsAt: '2099-08-01T12:00:00Z', endsAt: '2099-08-01T13:00:00Z',
      status: state === 'in_progress' ? state : 'scheduled', activeLeaveRequest: state === 'pending' ? { status: state } : null },
    { ...later, title: '历史课次', status: 'completed', startsAt: '2020-08-01T12:00:00Z', endsAt: '2020-08-01T13:00:00Z' },
  ], total: 4 });
  mocks.reports.mockResolvedValueOnce({ items: [], total: 0 });
  mocks.feedback.mockResolvedValueOnce({ items: [], total: 0 });
  const task = (id: string, status: string, startsAt: string) => ({
    assignment: { id, title: id, status, startsAt, endsAt: null, expectedCount: 5 },
    templateVersion: { source: 'timer', toolConfig: { schemaVersion: 1 } },
    target: { evidenceCount: '0' },
  });
  mocks.assignments.mockResolvedValueOnce({ items: [
    task('future', 'published', '2099-12-01T12:00:00Z'),
    task('closed', 'closed', '2021-08-01T12:00:00Z'),
    task('ready', 'published', '2020-08-01T12:00:00Z'),
  ], total: 3 });
  await act(async () => root.render(createElement(LearnerOverviewPage)));
  expect(host.textContent).toContain('当前关注的课次');
  expect(host.textContent).not.toContain('远期课次');
  expect(host.querySelector('a[href^="/timer"]')?.getAttribute('href')).toContain('ready');
  expect(host.querySelector('.school-priorities a')?.getAttribute('href')).toBe(
    state === 'scheduled' ? '/training/school' : '/learn/school/students/student-school/sessions');
});

const homeworkId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
function renderNotification() {
  root.render(createElement(NuqsTestingAdapter, { searchParams: '?start=' + homeworkId, children: createElement(LearnerTrainingPage) }));
}
const work = {
  assignment: { id: homeworkId, title: 'Smart', startsAt: '2020-01-01T00:00:00Z', endsAt: null, status: 'published' },
  target: { assignmentId: homeworkId },
  templateVersion: { source: 'timer', toolConfig: { schemaVersion: 1, smartCubeTask: { eventId: '333', targetCount: 5, maxMs: null } } },
};

it.each(['once', 'daily'])('returns from the timer to the right %s assignment and its review', async scheduleKind => {
  const item = {
    assignment: { ...work.assignment, scheduleKind, expectedCount: 1 },
    target: { ...work.target, latestReviewStatus: 'accepted', evidenceCount: 2 },
    templateVersion: { source: 'timer', toolConfig: { schemaVersion: 1 } },
    goals: [],
  };
  mocks.assignments.mockReset().mockResolvedValue({ items: [item] });
  await act(async () => root.render(createElement(NuqsTestingAdapter, {
    searchParams: '?assignment=' + homeworkId, children: createElement(LearnerTrainingPage),
  })));
  expect(mocks.assignments).toHaveBeenCalledWith('school', 1, 1, homeworkId);
  expect(!!host.querySelector('.daily-board')).toBe(scheduleKind === 'daily');
  expect(host.textContent).toContain('已通过');
  if (scheduleKind === 'once') {
    expect(host.textContent).toContain('已练 2 次，目标 1 次');
    expect(host.querySelector('progress')?.value).toBe(1);
  }
});

it.each([
  ['timer', work.templateVersion.toolConfig, '/timer', '&smartCubeTask=1'],
  ['timer', { schemaVersion: 1 }, '/timer', ''],
  ['alg-trainer', { schemaVersion: 1 }, '/timer', '&training=%2Falg%2F3x3'],
  ['predict', { schemaVersion: 1 }, '/predict', ''],
] as const)('opens the exact %s exercise from the notification without another click', async (source, toolConfig, path, extra) => {
  mocks.assignments.mockReset().mockResolvedValue({ items: [{ ...work, templateVersion: { source, toolConfig } }] });
  await act(async () => renderNotification());
  expect(mocks.assignments).toHaveBeenCalledExactlyOnceWith('school', 1, 1, homeworkId);
  expect(mocks.router.replace).toHaveBeenCalledExactlyOnceWith('/zh' + path + '?trainingOrg=school&trainingAssignment=' + homeworkId + extra);
});

it.each([
  { ...work.assignment, id: 'some-other-assignment' },
  { ...work.assignment, status: 'closed' },
  { ...work.assignment, endsAt: '2021-01-01T00:00:00Z' },
  { ...work.assignment, startsAt: '2099-01-01T00:00:00Z' },
])('does not launch unavailable or mismatched homework: %o', async assignment => {
  mocks.assignments.mockReset().mockResolvedValue({ items: [{ ...work, assignment }] });
  await act(async () => renderNotification());
  expect(mocks.router.replace).not.toHaveBeenCalled();
  expect(host.textContent).toContain('查看全部作业');
});

it('discards an old notification lookup if the learner switches accounts', async () => {
  const response = Promise.withResolvers<unknown>();
  mocks.assignments.mockReset().mockReturnValueOnce(response.promise).mockResolvedValue({ items: [] });
  await act(async () => renderNotification());
  mocks.user = { uid: 2 };
  await act(async () => renderNotification());
  await act(async () => response.resolve({ items: [work] }));
  expect(mocks.router.replace).not.toHaveBeenCalled();
  expect(host.textContent).toContain('这份作业不可用');
});

it('keeps the school deep link at login and clears training data before loading the next account', async () => {
  const render = () => root.render(createElement(NuqsTestingAdapter, { children: createElement(LearnerTrainingPage) }));
  mocks.user = null;
  mocks.pathname = '/zh/training/school?assignment=example&page=2';
  await act(async () => render());
  expect(host.querySelector('a')?.getAttribute('href')).toBe('/account?next=' + encodeURIComponent(mocks.pathname));
  expect(mocks.assignments).not.toHaveBeenCalled();
  mocks.assignments.mockResolvedValueOnce({ items: [{
    assignment: { id: 'a', title: '本人的训练', status: 'closed', scheduleKind: 'single' },
    template: { name: '计时训练' }, templateVersion: { source: 'timer', toolConfig: {} },
    target: { evidenceCount: 1 }, goals: [],
  }], page: 1, pageSize: 25, total: 1 }).mockImplementationOnce(() => new Promise(() => {}));
  mocks.user = { uid: 1 };
  await act(async () => render());
  expect(host.textContent).toContain('本人的训练');
  mocks.user = { uid: 2 };
  await act(async () => render());
  expect(host.textContent).not.toContain('本人的训练');
});
