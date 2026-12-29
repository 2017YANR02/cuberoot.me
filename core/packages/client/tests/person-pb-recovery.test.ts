// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import PersonPbTable from '@/components/persons/sections/PersonPbTable';
import PersonStudents from '@/components/persons/sections/PersonStudents';

const api = vi.hoisted(() => ({ user: vi.fn(), admin: vi.fn(), sessionFetch: vi.fn(), metadata: vi.fn() }));
vi.mock('@/lib/auth-store', () => ({
  useAuthUser: api.user, useIsAdmin: api.admin, getSessionToken: () => 'session',
}));
vi.mock('@/lib/session-fetch', () => ({ sessionFetch: api.sessionFetch }));
vi.mock('@/lib/installed-content', () => ({ installedCommunityDisabled: () => false, useInstalledCommunityDisabled: () => false }));
vi.mock('@/hooks/useT', () => ({ useT: () => (_: string, en: string) => en }));
vi.mock('@/components/EventIcon/EventIcon', () => ({ EventIcon: () => null }));
vi.mock('@/components/PersonLink', () => ({ default: ({ name }: { name: string }) => name }));
vi.mock('@/components/WcaEventSelector', () => ({ default: () => null }));
vi.mock('@/components/WcaTeacherCell', () => ({
  useWcaTeachers: () => ({ ready: false, teachers: new Map(), institutions: new Map() }),
  canAddWcaTeacherStudent: () => false, WcaStudentAdder: () => null, WcaTeacherCell: () => null,
}));
vi.mock('@/lib/wca-person-api', () => ({ fetchStudentMetadata: api.metadata }));
vi.mock('@/lib/wca-teachers-api', () => ({
  listWcaTeacherStudents: async () => [{ studentWcaId: '2020TEST01', studentName: 'Student A', eventId: '222' }],
  listWcaNamedStudents: async () => [],
}));

const wcaId = '2020TEST02';
const host = document.createElement('div');
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.resetAllMocks();
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});
const renderPb = () => act(async () => root.render(createElement(PersonPbTable, {
  wcaId, isZh: false, onVisibilityControlChange: vi.fn(),
})));

it.each(['person/2020TEST02', 'me', 'manage/2020TEST02'])('retries %s without mistaking a failed load for an empty PB list', async path => {
  api.user.mockReturnValue(path === 'me' ? { wcaId } : null);
  api.admin.mockReturnValue(path.startsWith('manage'));
  api.sessionFetch.mockResolvedValueOnce(Response.json({ error: 'internal' }, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ profile: { isPublic: true }, records: [
      { id: 1, eventId: '333', recordType: 'single', setSize: 1, resultValue: 876, happenedOn: '2026-01-02', isCurrent: true },
    ] }));
  await renderPb();
  expect(host.textContent).not.toContain('No public PBs');
  expect(host.textContent).not.toContain('internal');
  await act(async () => host.querySelector<HTMLButtonElement>('[role=alert] button')!.click());
  expect(host.querySelector('[role=alert]')).toBeNull();
  expect(host.textContent).toContain('8.76');
  expect(api.sessionFetch.mock.calls.map(([url]) => new URL(url, location.href).pathname.endsWith('/pb/' + path))).toEqual([true, true]);
});

it('keeps a private public-profile lookup empty without suggesting a retry', async () => {
  api.sessionFetch.mockResolvedValueOnce(Response.json({ error: 'profile not found' }, { status: 404 }));
  await renderPb();
  expect(host.textContent).toContain('No public PBs');
  expect(host.querySelector('[role=alert]')).toBeNull();
});

it('falls back to teaching relations and clears the unavailable 333 filter if enrichment rejects', async () => {
  api.metadata.mockRejectedValueOnce(new Error('offline'));
  await act(async () => root.render(createElement(PersonStudents, {
    teacherWcaId: wcaId, teacherCountryIso2: 'CN', isZh: false, mode: 'manage',
  })));
  expect(api.metadata).toHaveBeenCalledOnce();
  expect(host.querySelector('tbody')?.textContent).toContain('Student A');
});
