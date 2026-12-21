// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PLATFORM_ROUTES } from '@/lib/platform-routes';
import { PlatformLearningWorkspace } from '@/components/platform/PlatformLearningWorkspace';

const mocks = vi.hoisted(() => ({ request: vi.fn(), uid: 1 }));
vi.mock('@/lib/auth-store', () => ({ useOwnerKey: () => 'u' + mocks.uid, getOwnerKey: () => 'u' + mocks.uid }));
vi.mock('@/lib/platform-learning', async original => ({
  ...await original<typeof import('@/lib/platform-learning')>(), platformLearningRequest: mocks.request,
}));
vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));
vi.mock('@/components/AppLink', () => ({
  default: ({ href, children, className }: { href: string; children: ReactNode; className?: string }) =>
    createElement('a', { href, className }, children),
}));

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  mocks.uid = 1;
  mocks.request.mockReset();
  host = document.createElement('div');
  root = createRoot(host);
});
afterEach(() => act(() => root.unmount()));

async function render(id: string) {
  const definition = PLATFORM_ROUTES.find(item => item.id === id)!;
  await act(async () => root.render(createElement(NuqsTestingAdapter, {
    children: createElement(PlatformLearningWorkspace, { definition }),
  })));
}

it('offers a catalog and redemption actions without fetching history or rewards for an empty library', async () => {
  mocks.request.mockResolvedValue({ items: [], total: 0 });
  await render('account-courses');
  expect(host.querySelector('a[href="/platform/courses"]')?.textContent).toBe('浏览课程');
  expect(host.querySelector('a[href="/platform/account/invites"]')?.textContent).toBe('兑换课程');
  expect(mocks.request.mock.calls.map(([path]) => path)).toEqual(['/me/courses?page=1&pageSize=12&v=5']);
});

it('promotes a playable course only once while optional certificates are still loading', async () => {
  const pending = Promise.withResolvers<{ items: [] }>();
  const row = { courseStatus: 'published', status: 'active', totalLessons: 2, completedLessons: 1, progressBps: 5000 };
  mocks.request.mockImplementation(async path => path === '/me/certificates' ? pending.promise : {
    items: [
      { ...row, id: 'old', titleZh: '已到期', hasCurrentGrant: false, continueLessonId: 'locked' },
      { ...row, id: 'active', titleZh: '在学', continueLessonId: 'continue', lastInProgressAt: '2026-12-18T12:00:00Z', progressBps: 0, completedLessons: 0 },
    ],
  });
  await render('account-courses');
  expect(host.querySelectorAll('.platform-my-course')).toHaveLength(2);
  expect(host.querySelector('[data-lead] .platform-course-open')?.getAttribute('href')).toBe('/platform/courses/active/learn/continue');
  expect(host.querySelector('[data-lead] .platform-course-open')?.textContent).toBe('继续学习');
  expect(host.querySelector('a[href*="locked"]')).toBeNull();
  await act(async () => pending.resolve({ items: [] }));
  expect(host.querySelectorAll('a[href*="/learn/"]')).toHaveLength(1);
});

it('keeps trial history and badges accessible without enrollment, and never checks in on page load', async () => {
  mocks.request.mockImplementation(async (path, body) => {
    if (path.startsWith('/me/checkins?')) return { current: 0, longest: 0, balance: 12, checkedToday: false, today: '2026-12-19', timezone: 'UTC' };
    if (path === '/me/progress?context=lesson') return { items: [
      { lessonId: 'a', courseId: 'one', title: '试看课', positionSeconds: 85, isPublic: true },
      { lessonId: 'b', courseId: 'hidden', title: '旧课', status: 'completed', isPublic: false },
    ] };
    if (body) return { balance: 17 };
    return { items: [] };
  });
  await render('progress');
  expect(host.textContent).toContain('12 积分');
  expect(host.textContent).not.toMatch(/连续 0 天|最长 0 天/);
  expect(host.textContent).toContain('1:25');
  expect(host.querySelector('a[href="/platform/account/badges"]')).not.toBeNull();
  expect(host.querySelector('a[href*="/learn/"], a[href*="hidden"]')).toBeNull();
  expect(mocks.request.mock.calls.every(([, , method]) => method === 'GET')).toBe(true);
  await act(async () => host.querySelector<HTMLButtonElement>('.platform-study-checkin-action')!.click());
  expect(mocks.request.mock.calls.filter(([path]) => path === '/me/checkins')).toEqual([
    ['/me/checkins', { timezone: 'UTC', localDate: '2026-12-19' }],
  ]);
});

it('links only confirmed lessons to their checkpoint and preserves course context for repeated titles', async () => {
  mocks.request.mockImplementation(async path => path === '/me/progress?context=lesson' ? { items: [
    { courseId: 'a', lessonId: 'one', courseTitleZh: '二阶', title: '演示短片一', positionSeconds: 7, canResume: true },
    { courseId: 'b', lessonId: 'two', courseTitleEn: 'F2L', title: '演示短片一', status: 'completed', canResume: true },
    { courseId: 'c', lessonId: 'old', title: '旧版', positionSeconds: 20, isPublic: true, canResume: false },
  ] } : {});
  await render('progress');
  const links = [...host.querySelectorAll('.platform-study-history a')];
  expect(links.map(link => link.getAttribute('href'))).toEqual([
    '/platform/courses/a/learn/one?t=7', '/platform/courses/b/learn/two?t=0', '/platform/courses/c',
  ]);
  expect(links[0].textContent).toMatch(/二阶.*演示短片一.*0:07.*继续学习/);
  expect(links[1].textContent).toMatch(/F2L.*重新学习/);
  expect(links[2].textContent).toContain('查看课程');
});

it('opens all lessons without moving course progress and restores focus after Escape', async () => {
  const items = Array.from({ length: 7 }, (_, i) => ({
    courseId: 'course', lessonId: String(i), title: `课时${i}`, positionSeconds: i + 1, canResume: true,
  }));
  mocks.request.mockImplementation(async path => path === '/me/progress?context=lesson' ? { items } : { items: [] });
  document.body.append(host);
  try {
    await render('progress');
    const button = host.querySelector<HTMLButtonElement>('.platform-history-section [aria-haspopup="dialog"]')!;
    button.focus();
    await act(async () => button.click());
    const dialog = document.querySelector('[role="dialog"][aria-label="课时记录"]')!;
    expect(host.querySelectorAll('.platform-study-history a')).toHaveLength(5);
    expect(dialog.querySelectorAll('.platform-study-history a')).toHaveLength(7);
    expect(dialog.querySelector('li:last-child a')?.getAttribute('href')).toBe('/platform/courses/course/learn/6?t=7');
    await act(async () => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(button);
  } finally { host.remove(); }
});

it('loads Markdown only for rendered notes and preserves the video timestamp', async () => {
  mocks.request.mockResolvedValue({ items: [{
    id: 'note', body: '**Cross**', courseId: 'course', lessonId: 'lesson', positionSeconds: 8,
  }] });
  await render('account-notes');
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(host.querySelector('.platform-prose strong')?.textContent).toBe('Cross');
  expect(host.querySelector('.platform-note-open')?.getAttribute('href')).toBe('/platform/courses/course/learn/lesson?t=8');
});

it('drops old progress after changing accounts and ignores stale check-in clicks', async () => {
  const old = Promise.withResolvers<{ items: object[] }>();
  mocks.request.mockImplementation(async path => {
    if (path.startsWith('/me/checkins?')) return { current: 2, longest: 3, balance: mocks.uid, checkedToday: false };
    if (path === '/me/progress?context=lesson' && mocks.uid === 1) return old.promise;
    return { items: [] };
  });
  await render('progress');
  expect(host.textContent).toContain('1 积分');
  mocks.uid = 2;
  await act(async () => host.querySelector<HTMLButtonElement>('.platform-study-checkin-action')!.click());
  await render('progress');
  await act(async () => old.resolve({ items: [{ lessonId: 'old', title: '上个账号的课时', status: 'completed' }] }));
  expect(host.textContent).not.toContain('上个账号的课时');
  expect(host.textContent).toContain('2 积分');
  expect(mocks.request.mock.calls.every(([, , method]) => method === 'GET')).toBe(true);
});
