// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';

const mocks = vi.hoisted(() => ({
  stage: vi.fn(),
  user: { uid: 1, name: '学员' } as { uid: number; name: string } | null,
  teachers: vi.fn(),
  sessionToken: vi.fn(),
  learningContexts: vi.fn(),
  load: vi.fn(),
  media: vi.fn(),
  settings: vi.fn(),
  saveSettings: vi.fn(),
}));

vi.mock('@/lib/platform-timer-stage', () => ({ readTimerStage: vi.fn(async () => null) }));
vi.mock('@/lib/platform-stage-preference', () => ({ accountLearningStage: mocks.stage }));
vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));
vi.mock('@/lib/auth-store', () => ({ useAuthUser: () => mocks.user, useOwnerKey: () => mocks.user ? 'u1' : '', useIsAdmin: () => false, getSessionToken: mocks.sessionToken, nextQuery: (path: string) => `?next=${encodeURIComponent(path)}` }));
vi.mock('@/lib/teacher-directory-api', () => ({ fetchTeacherDirectory: mocks.teachers }));
vi.mock('@/lib/teaching-saas-api', () => ({ listTeachingLearningContexts: mocks.learningContexts }));
vi.mock('@/lib/platform-gateway', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/platform-gateway')>(), loadPlatformResource: mocks.load, loadPlatformLessonMedia: mocks.media, platformMediaBrowserUrl: (url: string) => url, PlatformPermissionError: class extends Error {} }));
vi.mock('@/lib/platform-homepage', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/platform-homepage')>(), loadHomepageSettings: mocks.settings, saveHomepageSettings: mocks.saveSettings }));
vi.mock('@/components/AppLink', () => ({ default: ({ prefetch: _prefetch, children, ...props }: React.ComponentProps<'a'> & { prefetch?: boolean; children: ReactNode }) => createElement('a', props, children) }));
vi.mock('next/image', () => ({ default: ({ src, alt, className, onError, unoptimized }: React.ComponentProps<'img'> & { unoptimized?: boolean }) => createElement('img', { src, alt, className, onError, 'data-unoptimized': unoptimized || undefined }) }));

import { storeStageAssessment } from '@/lib/platform-stage-assessment';
import { PlatformLanding } from '@/components/platform/PlatformLanding';
import PlatformPage from '@/app/[lang]/platform/page';
import { courseCatalogDetails, matchesCourseCatalog } from '@/lib/platform-course-catalog';
import { PlatformHomepageAdmin } from '@/components/platform/PlatformHomepageAdmin';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function landingWithQueryState(searchParams?: string, onUrlUpdate?: () => void) {
  return createElement(NuqsTestingAdapter, { hasMemory: true, searchParams, onUrlUpdate, children: createElement(PlatformLanding) });
}

beforeEach(() => {
  mocks.user = { uid: 1, name: '学员' };
  mocks.stage.mockReset().mockImplementation(async (_signal, stage) => ({ stage: stage ?? null }));
  mocks.teachers.mockReset().mockResolvedValue([]);
  mocks.sessionToken.mockReset().mockReturnValue(null);
  mocks.learningContexts.mockReset().mockResolvedValue([]);
  mocks.load.mockReset().mockResolvedValue({ items: [] });
  mocks.media.mockReset().mockResolvedValue({ posterUrl: null });
  localStorage.clear();
  mocks.settings.mockReset().mockResolvedValue({ settings: { featuredItems: [], sections: [] }, content: [] });
  mocks.saveSettings.mockReset().mockImplementation(async settings => ({ settings }));
});

it('matches course search regardless of preview availability', () => {
  const course = { id: '60', title: '稳定 60 秒课程', data: { presentation: { tags: ['topic:speed'], trialLessonIds: ['trial'] } } };
  const details = courseCatalogDetails(course);
  expect(matchesCourseCatalog(course, details, { q: '60', puzzle: '', category: 'speed' })).toBe(true);
  expect(matchesCourseCatalog(course, details, { q: '30', puzzle: '', category: 'speed' })).toBe(false);
  const noTrial = { ...course, data: { presentation: { tags: ['topic:speed'], trialLessonIds: [] } } };
  expect(matchesCourseCatalog(noTrial, courseCatalogDetails(noTrial), { q: '60', puzzle: '', category: 'speed' })).toBe(true);
});


it('lets administrators select a real public organization and save the ordered feature list', async () => {
  mocks.settings.mockResolvedValue({ settings: { featuredItems: [], sections: ['latest'] }, content: [{
    type: 'organization', id: '42', titleZh: '真实机构', titleEn: 'School', summaryZh: '', summaryEn: '', coverUrl: null,
  }] });
  const host = document.createElement('div'), root = createRoot(host);
  document.body.append(host);
  try {
    await act(async () => root.render(createElement(PlatformHomepageAdmin)));
    const [type, content] = host.querySelectorAll('select');
    const change = (select: HTMLSelectElement, value: string) => act(() => { select.value = value; select.dispatchEvent(new Event('change', { bubbles: true })); });
    change(type, 'organization');
    expect([...content.options].map(option => option.text)).toContain('真实机构');
    change(content, '42');
    const add = [...host.querySelectorAll('button')].find(button => button.textContent?.includes('添加推荐'))!;
    act(() => add.click());
    expect(host.querySelector('.platform-homepage-featured-row')?.textContent).toContain('真实机构');
    await act(async () => host.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(mocks.saveSettings).toHaveBeenCalledWith({ featuredItems: [{ type: 'organization', id: '42', coverUrl: null, startsAt: null, endsAt: null }], sections: ['latest'] });
  } finally { await act(async () => root.unmount()); host.remove(); }
});

const publicCourse = {
  id: 'course-1', title: '三阶入门', status: 'published',
  data: { firstTrialLessonId: 'trial-1', lessons: [{ id: 'trial-1', ordinal: 1, titleZh: '第一课', durationSeconds: 360 }] },
};
const accountCourse = { ...publicCourse, status: 'active', data: { ...publicCourse.data, courseStatus: 'published', continueLessonId: 'trial-1' } };
const measuredAt = new Date().toISOString();

async function withHome(verify: (host: HTMLDivElement) => void, query?: string) {
  const host = document.createElement('div');
  const root = createRoot(host);
  document.body.append(host);
  try {
    await act(async () => root.render(landingWithQueryState(query)));
    verify(host);
  } finally {
    await act(async () => root.unmount());
    host.remove();
  }
}

function measurement(owner = 'guest') {
  storeStageAssessment(owner, { stage: 'sub60', ao5Ms: 34280,
    solves: Array.from({ length: 5 }, () => ({ ms: 34280, penalty: 'ok' })), measuredAt });
}

it('prerenders the greeting and three training placeholders', () => {
  mocks.user = null;
  const host = document.createElement('div');
  host.innerHTML = renderToString(createElement(NuqsTestingAdapter, { children: createElement(PlatformPage) }));
  expect(host.querySelector('h1')?.textContent).toContain('从测 5 把开始');
  expect(host.querySelectorAll('.study-task')).toHaveLength(3);
  expect(host.querySelector('.study-stage')?.getAttribute('aria-busy')).toBe('true');
  expect(mocks.load).not.toHaveBeenCalled();
});

it('shows a guest onboarding, a sample plan, a trial, and upcoming events', async () => {
  mocks.user = null;
  const upcoming = { id: 'event-42', title: '未来活动', data: { startsAt: new Date(Date.now() + 86400000).toISOString() } };
  mocks.load.mockImplementation(async resource => ({
    items: resource === 'courses' ? [publicCourse] : resource === 'events' ? [upcoming] : [],
  }));
  await withHome(host => {
    expect(host.querySelector('.study-intro')?.textContent).toContain('测 5 把，找到你的起点');
    expect(host.querySelector('.study-source')?.textContent).toContain('示例安排');
    expect(host.querySelector('.study-training a[href="/platform/courses/course-1/learn/trial-1"]')).not.toBeNull();
    expect(host.querySelector('.study-courses')?.textContent).toContain('可试听');
    expect(host.querySelector('.study-explore a[href="/platform/events/event-42"]')?.textContent).toBe('未来活动');
  });
});

it('uses a public lesson frame for courses without a working authored cover', async () => {
  mocks.user = null;
  const fallbackCoverUrl = '/v1/platform/lessons/97391393-6844-4f03-bcfc-f6cec7c56139/cover';
  const authoredCoverUrl = '/images/ruimin/gallery/photo-03.webp';
  const withoutCover = { ...publicCourse, data: { ...publicCourse.data, fallbackCoverUrl } };
  const withCover = { ...withoutCover, id: 'course-2', data: { ...withoutCover.data, presentation: { coverUrl: authoredCoverUrl } } };
  mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? [withoutCover, withCover] : [] }));

  await withHome(host => {
    const coverImages = () => [...host.querySelectorAll('.study-courses .platform-course-card-cover img')];
    const [generated, authored] = coverImages();
    expect(generated?.getAttribute('src')).toBe(fallbackCoverUrl);
    expect(generated?.getAttribute('data-unoptimized')).toBe('true');
    expect(authored?.getAttribute('src')).toBe(authoredCoverUrl);
    act(() => authored?.dispatchEvent(new Event('error')));
    expect(coverImages()[1]?.getAttribute('src')).toBe(fallbackCoverUrl);
  });
});

it('displays a guest result with its exact gap and completes the check task', async () => {
  mocks.user = null;
  measurement();
  await withHome(host => {
    expect(host.querySelector('.study-stage')?.textContent).toContain('距「稳定 30 秒」还差 4.28 秒');
    expect(host.querySelector('.study-task[data-done]')?.textContent).toContain('测 5 把 Ao5');
  });
});

it('shows a legacy stage from the account and keeps other stages read-only', async () => {
  mocks.stage.mockResolvedValue({ stage: 'sub60' });
  await withHome(host => {
    expect(host.querySelector('[aria-current="step"]')?.getAttribute('aria-label')).toBe('稳定 60 秒');
    expect(host.querySelector('[aria-pressed="true"]')?.getAttribute('aria-label')).toBe('稳定 20 秒');
    expect(host.querySelector('.study-preview')?.textContent).toContain('正在预览「稳定 20 秒」');
    expect(host.querySelector('.study-task button')?.getAttribute('aria-disabled')).toBe('true');
    expect(mocks.stage).toHaveBeenCalledOnce();
  }, '?stage=sub20');
});

it('keeps an enrolled lesson and practice in the plan when there is no homework', async () => {
  mocks.stage.mockResolvedValue({ stage: 'sub20' });
  mocks.load.mockImplementation(async resource => ({
    items: resource === 'account-courses' ? [accountCourse] : resource === 'courses' ? [{ ...publicCourse, id: 'course-2' }] : [],
  }));
  await withHome(host => {
    const task = host.querySelector('.study-task');
    expect(task?.querySelector('a')?.getAttribute('href')).toBe('/platform/courses/course-1/learn/trial-1');
    expect(host.querySelectorAll('.study-task')).toHaveLength(4);
    expect(host.querySelector('.study-courses h2')?.textContent).toBe('下一门推荐课');
  });
});

it('puts institutional work first, hides recommendations and keeps the organization private', async () => {
  mocks.sessionToken.mockReturnValue('session');
  mocks.learningContexts.mockResolvedValue([{ organization: { name: '机构名称' } }]);
  await withHome(host => {
    expect(host.querySelector('.study-task a')?.getAttribute('href')).toBe('/learn');
    expect(host.querySelector('.study-courses')).toBeNull();
    expect(host.textContent).not.toContain('机构名称');
  });
});

it('shows an inline recovery state when progress fails', async () => {
  mocks.load.mockImplementation(async resource => {
    if (resource === 'account-progress') throw new Error('unavailable');
    return { items: [] };
  });
  await withHome(host => {
    expect(host.querySelector('.study-training [role="status"]')?.textContent).toContain('学习进度暂时无法读取');
    expect(host.querySelector('.study-task')?.textContent).toContain('层先法入门');
  });
});
