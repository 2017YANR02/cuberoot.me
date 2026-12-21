// @vitest-environment jsdom
import { act, createElement as h, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  t: (zh: string) => zh,
  owner: 3,
  role: 'admin',
  search: vi.fn(), create: vi.fn(), preview: vi.fn(), consume: vi.fn(),
}));
vi.mock('@/hooks/useT', () => ({ useT: () => state.t }));
vi.mock('@/i18n/tr', () => ({ tr: ({ zh }: { zh: string }) => zh }));
vi.mock('next/navigation', () => ({ useParams: () => ({ orgSlug: 'school' }) }));
vi.mock('@/components/AppLink', () => ({
  default: ({ href, className, children, onNavigate }: { href: string; className?: string; children: ReactNode; onNavigate?: () => void }) =>
    h('a', { href, className, onClick: (e: Event) => { e.preventDefault(); onNavigate?.(); } }, children),
}));
vi.mock('@/lib/auth-store', () => ({
  getSessionToken: () => 'session-' + state.owner,
  getAuthUser: () => ({ uid: state.owner }),
  useAuthUser: () => ({ uid: state.owner, name: 'Account ' + state.owner }),
}));
vi.mock('@/lib/friends-api', () => ({ searchFriendUsers: state.search }));
vi.mock('@/lib/account-avatar', () => ({ resolveAccountAvatar: () => ({ src: '/avatar' }) }));
vi.mock('@/app/[lang]/org/_components/OrgWorkspace', () => ({
  default: ({ children }: { children: (org: object) => ReactNode }) =>
    children({ name: 'My school', role: state.role, status: 'active' }),
  OrgSectionTitle: ({ children }: { children: ReactNode }) => h('h1', {}, children),
}));
vi.mock('@/lib/teaching-saas-api', () => ({
  TeachingApiError: class extends Error {},
  createTeachingMember: state.create,
  previewTeachingGroupInvite: state.preview,
  joinTeachingGroup: state.consume,
  listTeachingCampuses: async () => ({ items: ['east', 'west'].map(id => ({ id, name: id, status: 'active' })),
    page: 1, pageSize: 100, total: 2 }),
  listTeachingMembers: async () => ({ items: [], page: 1, pageSize: 25, total: 0 }),
  previewTeachingStudentAccountBinding: state.preview,
  previewTeachingGuardianAccountBinding: state.preview,
  consumeTeachingStudentAccountBinding: state.consume,
  consumeTeachingGuardianAccountBinding: state.consume,
}));

import Members from '@/app/[lang]/org/[orgSlug]/members/page';
import Binding from '@/components/teaching/TeachingAccountBindingPage';

let host: HTMLElement;
let root: Root;
const preview = { studentDisplayName: 'Student', organizationName: 'My school', expiresAt: '2030-08-13T00:00:00Z' };
const render = async (kind: 'student' | 'guardian' | 'class') => act(async () => root.render(h(Binding, { kind })));
const search = async (query: string) => {
  const input = host.querySelector<HTMLInputElement>('input[type=search]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, query);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await act(async () => vi.advanceTimersByTimeAsync(320));
};
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.resetAllMocks();
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  state.owner = 3;
  state.role = 'admin';
  state.preview.mockResolvedValue(preview);
  window.history.replaceState(null, '', '/account/student-binding#token=demo');
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
});

it.each([false, true])('requires account confirmation and ignores stale, blocked and partial matches (assign campuses: %s)', async assignCampuses => {
  vi.useFakeTimers();
  const stale = Promise.withResolvers<unknown[]>();
  state.search.mockReturnValueOnce(stale.promise).mockResolvedValueOnce([
    { userId: 31, name: 'Other 4' },
    { userId: 4, name: 'Eva', wcaId: '2015EVAA01' },
    { userId: 4, name: 'Blocked', relationship: 'blocked' },
  ]);
  await act(async () => root.render(h(NuqsTestingAdapter, { children: h(Members) })));
  await search('Ev');
  await search('4');
  await act(async () => stale.resolve([{ userId: 12, name: 'Evan' }]));
  expect(state.search).toHaveBeenCalledWith('Ev');
  expect(host.querySelectorAll('.org-member-matches button')).toHaveLength(1);
  expect(host.textContent).toContain('2015EVAA01');
  const submit = host.querySelector<HTMLButtonElement>('button[type=submit]')!;
  expect(submit.disabled).toBe(true);
  await act(async () => host.querySelector<HTMLButtonElement>('.org-member-matches button')!.click());
  expect(state.create).not.toHaveBeenCalled();
  expect(host.textContent).toContain('Eva 将立即以老师身份加入「My school」');
  expect(host.querySelector('option[value=admin],option[value=owner]')).toBeNull();
  expect(submit.disabled).toBe(false);
  if (assignCampuses) await act(async () => host.querySelectorAll<HTMLInputElement>('[name=campusIds]').forEach(box => box.click()));
  await act(async () => submit.click());
  expect(state.create).toHaveBeenCalledExactlyOnceWith('school', {
    userId: 4, role: 'teacher', campusIds: assignCampuses ? ['east', 'west'] : [],
  }, expect.any(String));
});

it.each(['East', null])('requires explicit class confirmation and handles repeats (campus %s)', async campusName => {
  const token = 'a'.repeat(43);
  const invite = { ...preview, campusName, groupName: 'First class', alreadyJoined: false, newProfile: true };
  state.preview.mockResolvedValue(invite);
  state.consume.mockResolvedValue({ ...invite, alreadyJoined: true });
  window.history.replaceState(null, '', '/account/class-invite#token=' + token);
  await render('class');
  expect(host.textContent).toContain('First class');
  if (campusName) expect(host.textContent).toContain(campusName);
  else expect(host.textContent).not.toContain('校区');
  expect(host.textContent).toContain('新建学员档案');
  expect(state.consume).not.toHaveBeenCalled();
  const join = host.querySelector<HTMLButtonElement>('button.btn-primary')!;
  await act(async () => { join.click(); join.click(); });
  expect(state.consume).toHaveBeenCalledExactlyOnceWith(token, expect.any(String));
  expect(window.location.hash).toBe('');
  expect(host.textContent).toContain('已加入班级');
  state.preview.mockResolvedValue({ ...invite, alreadyJoined: true, newProfile: false });
  await act(async () => {
    window.history.replaceState(null, '', '/account/class-invite#token=' + token);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
  expect(host.textContent).toContain('已加入班级');
  expect(host.textContent).not.toContain('确认加入班级');
  expect(state.consume).toHaveBeenCalledOnce();
  expect(window.location.hash).toBe('');
});

it('displays the correct account and student, submits once and removes the one-time fragment', async () => {
  state.consume.mockResolvedValue({ student: { displayName: 'Student', organizationName: 'My school' } });
  await render('student');
  expect(host.textContent).toContain('Account 3');
  expect(host.textContent).toContain('Student');
  expect(host.textContent).toContain('My school');
  const confirm = host.querySelector<HTMLButtonElement>('button.btn-primary')!;
  await act(async () => { confirm.click(); confirm.click(); });
  expect(state.consume).toHaveBeenCalledExactlyOnceWith('demo');
  expect(window.location.hash).toBe('');
  expect(host.textContent).toContain('绑定成功');
  expect(host.querySelector('a')?.getAttribute('href')).toBe('/learn');
  state.owner = 7;
  await render('student');
  expect(host.textContent).not.toContain('Student');
  expect(state.preview).toHaveBeenCalledTimes(1);
});

it('clears a guardian invitation on cancel without consuming it', async () => {
  state.preview.mockResolvedValue({ ...preview, relationship: '家长' });
  await render('guardian');
  expect(host.textContent).toContain('家长');
  await act(async () => host.querySelector<HTMLAnchorElement>('a.btn-secondary')!.click());
  expect(window.location.hash).toBe('');
  expect(state.consume).not.toHaveBeenCalled();
});

it('does not bind an account changed since the preview', async () => {
  await render('student');
  state.owner = 17;
  await act(async () => host.querySelector<HTMLButtonElement>('button.btn-primary')!.click());
  expect(state.consume).not.toHaveBeenCalled();
  expect(host.textContent).not.toContain('Student');
});

const inviteId = '550e8400-e29b-41d4-a716-446655440000';

it('previews an inbox invitation and sends its ID only after explicit confirmation', async () => {
  window.history.replaceState(null, '', '/account/student-binding#invite=' + inviteId);
  state.consume.mockResolvedValue({ student: { displayName: 'Student', organizationName: 'My school' } });
  await render('student');
  expect(state.preview).toHaveBeenCalledExactlyOnceWith({ inviteId });
  expect(state.consume).not.toHaveBeenCalled();
  expect(host.textContent).toContain('Student');
  await act(async () => host.querySelector<HTMLButtonElement>('button.btn-primary')!.click());
  expect(state.consume).toHaveBeenCalledExactlyOnceWith({ inviteId });
  expect(window.location.hash).toBe('');
  expect(host.textContent).toContain('绑定成功');
});

it('invalidates a pending account confirmation when the invitation fragment changes', async () => {
  window.history.replaceState(null, '', '/account/student-binding#invite=' + inviteId);
  await render('student');
  window.history.replaceState(null, '', '/account/student-binding#token=other');
  await act(async () => host.querySelector<HTMLButtonElement>('button.btn-primary')!.click());
  expect(state.consume).not.toHaveBeenCalled();
  expect(host.textContent).not.toContain('Student');
});

it.each(['invite=invalid', 'invite=' + inviteId + '&token=demo', 'invite=' + inviteId + '&invite=' + inviteId])(
  'rejects malformed or ambiguous invitations (%s)', async fragment => {
    window.history.replaceState(null, '', '/account/student-binding#' + fragment);
    await render('student');
    expect(state.preview).not.toHaveBeenCalled();
    expect(state.consume).not.toHaveBeenCalled();
  },
);
