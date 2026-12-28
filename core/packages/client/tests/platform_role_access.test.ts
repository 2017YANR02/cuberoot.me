// @vitest-environment jsdom
import { act, createElement, useState, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PLATFORM_INSTRUCTOR_PLEDGE_VERSION } from '@cuberoot/shared/platform';
import { OrderQuoteConflict } from '@/lib/platform-checkout';
import type { PlatformActionId, PlatformActionResult } from '@/lib/platform-types';
import type { TeacherDirectoryEntry } from '@/lib/teacher-directory-api';

const state = vi.hoisted(() => ({
  user: null as null | { uid: number; name?: string }, locale: 'zh' as 'zh' | 'en', admin: false, mobile: false, load: vi.fn(), execute: vi.fn(), learning: vi.fn(), entry: vi.fn((path: string) => path), t: (zh: string) => zh, tEn: (_zh: string, en: string) => en,
  competitions: vi.fn(), competitionDetail: vi.fn(), myDirectory: vi.fn(), updateDirectory: vi.fn(), createDirectory: vi.fn(), push: vi.fn(), replace: vi.fn(), prepareImage: vi.fn(), uploadImage: vi.fn(), managedQuizzes: vi.fn(), managedLessonMedia: vi.fn(), createUpload: vi.fn(), chunk: vi.fn(),
  action: null as null | ((action: PlatformActionId, id?: string, payload?: Record<string, unknown>) => Promise<PlatformActionResult | undefined>),
  classroomQuery: vi.fn(),
  backEntry: '' as string,
}));
vi.mock('@/hooks/useDocumentTitle', () => ({ useDocumentTitle: vi.fn() }));
vi.mock('@/hooks/useT', () => ({ useT: () => state.locale === 'en' ? state.tEn : state.t }));
vi.mock('@/hooks/useIsMobile', () => ({ useIsMobile: () => state.mobile }));
vi.mock('@/hooks/useEntryRouter', () => ({ useEntryRouter: () => ({ push: state.push, replace: state.replace }) }));
vi.mock('@/i18n/tr', () => ({
  useLang: () => state.locale,
  tr: <T>({ zh, en }: { zh: T; en: T }, lang = state.locale) => lang === 'en' ? en : zh,
}));
vi.mock('@/lib/auth-store', () => ({ useAuthUser: () => state.user, useOwnerKey: () => state.user?.uid ? `u${state.user.uid}` : '', useIsAdmin: () => state.admin, nextQuery: () => '' }));
vi.mock('@/lib/entry-navigation', () => ({ currentEntryHref: state.entry, readEntryNavigationBack: () => null }));
vi.mock('nuqs', async original => {
  const { useState } = await import('react');
  return {
    ...await original<object>(),
    useQueryState: (key: string, parser: { defaultValue?: unknown; parse: (value: string) => unknown }) => useState(() => {
      const raw = new URLSearchParams(window.location.search).get(key);
      return (raw === null ? null : parser.parse(raw)) ?? parser.defaultValue ?? null;
    }),
    useQueryStates: (parsers: Record<string, { parse: (value: string) => unknown; defaultValue?: unknown }>) => {
      const [query, setQuery] = useState(() => {
        const search = new URLSearchParams(window.location.search);
        return Object.fromEntries(Object.entries(parsers).map(([key, parser]) => {
          const raw = search.get(key);
          return [key, (raw === null ? null : parser.parse(raw)) ?? parser.defaultValue ?? null];
        }));
      });
      return [query, (next: typeof query, options: unknown) => {
        if ('t' in parsers) state.classroomQuery(next, options);
        setQuery(previous => ({ ...previous, ...next }));
      }];
    },
  };
});
vi.mock('@/lib/platform-gateway', async original => ({ ...await original<object>(), loadPlatformResource: state.load, executePlatformAction: state.execute, loadPlatformManagedQuizzes: state.managedQuizzes, loadPlatformManagedLessonMedia: state.managedLessonMedia }));
vi.mock('@/lib/platform-learning', async original => ({ ...await original<object>(), platformLearningRequest: state.learning }));
vi.mock('@/components/platform/InstructorPayoutSettings', () => ({ InstructorPayoutSettings: () => createElement('div', {}, '收款方式') }));
vi.mock('@/lib/teacher-directory-api', async original => ({ ...await original<object>(), fetchMyTeacherDirectory: state.myDirectory, updateTeacherDirectoryEntry: state.updateDirectory, createTeacherDirectoryEntry: state.createDirectory, deleteTeacherDirectoryEntry: vi.fn() }));
vi.mock('@/lib/image-upload', () => ({ prepareImageUpload: state.prepareImage, uploadImageBlob: state.uploadImage }));
vi.mock('@/lib/drive-api', async original => ({ ...await original<object>(), createDriveUpload: state.createUpload, uploadDriveChunk: state.chunk }));
vi.mock('@/components/AppLink', () => ({ default: ({ children, href, className }: { children: ReactNode; href: string; className?: string }) => createElement('a', { href, className }, children) }));
vi.mock('@/components/PageBackLink', () => ({ default: ({ fallback, label, 'aria-label': ariaLabel, acceptEntry }: {
  fallback: string; label?: string; 'aria-label'?: string; acceptEntry?: (href: string) => boolean;
}) => createElement('a', { href: state.backEntry && acceptEntry?.(state.backEntry) ? state.backEntry : fallback,
  className: 'back-home', 'aria-label': label ?? ariaLabel }) }));
vi.mock('@/components/LangToggle', () => ({ default: () => createElement('button', { type: 'button' }, 'Language') }));
vi.mock('@/components/platform/PlatformDomainActions', async () => {
  const { PlatformInstructorApplication, PlatformInstructorReview } = await import('@/components/platform/PlatformInstructorApplication');
  const { PlatformInstructorActions } = await import('@/components/platform/PlatformInstructorActions');
  return { PlatformDomainActions: (props: import('@/components/platform/PlatformActionTypes').CommonProps) => {
    state.action = props.runAction;
    if (['teacher-apply','teacher-apply-start'].includes(props.definition.id)) return createElement(PlatformInstructorApplication, props);
    if (props.definition.id === 'admin-application') return createElement(PlatformInstructorReview, props);
    if (['instructor-course', 'instructor-lesson-edit', 'instructor-lesson-new', 'instructor-video-new'].includes(props.definition.id)) return createElement(PlatformInstructorActions, props);
    return createElement('button', {}, '操作');
  } };
});
vi.mock('@/components/platform/PlatformDomainContent', async () => {
  const { InstructorApplicationDetails } = await import('@/components/platform/PlatformInstructorApplication');
  const { PlatformCourseDetail } = await import('@/components/platform/PlatformCourseDetail');
  return { PlatformDomainContent: (props: Pick<import('@/components/platform/PlatformActionTypes').CommonProps, 'definition' | 'entity'> & { onSelectLesson?: (id: string) => void; courseBack?: ReactNode }) => {
    if (props.definition.id === 'admin-application' && props.entity) return createElement(InstructorApplicationDetails, { entity: props.entity, admin: true });
    if (props.definition.id === 'course-detail' && props.entity) return createElement(PlatformCourseDetail, { course: props.entity, lessons: [], back: props.courseBack });
    if (props.definition.id === 'course-lesson' && props.entity) {
      return createElement('button', { onClick: () => props.onSelectLesson?.('lesson-2') }, '下一节');
    }
    return null;
  } };
});
vi.mock('@/lib/online-competition-api', async original => ({ ...await original<object>(), listOnlineCompetitions: state.competitions, getOnlineCompetition: state.competitionDetail }));
vi.mock('@/components/platform/PlatformEntityList', async original => ({ ...await original<object>(), PlatformEntityList: ({ items }: { items: { title: string }[] }) => createElement('div', {}, items.map(item => item.title).join(',')) }));
vi.mock('@/components/platform/PlatformLanding', () => ({ PlatformLanding: () => null }));
vi.mock('@/components/platform/PlatformInfoViews', () => ({ PlatformAboutView: () => null, PlatformOrganizationAdmission: () => null, PlatformOfflineView: () => null, PlatformAccountView: () => null, PlatformCanonicalView: () => null }));
vi.mock('@/components/platform/PlatformOrderPayment', () => ({ PlatformOrderPayment: () => null }));
vi.mock('@/components/platform/PlatformQrAdmin', () => ({ PlatformQrAdmin: () => null }));
import { PlatformRouteView } from '@/components/platform/PlatformRouteView';
import { PlatformLearningPath } from '@/components/platform/PlatformLearningWorkspace';
import { PLATFORM_ROUTES } from '@/lib/platform-routes';
import { PlatformNavigationContext, PlatformInstructorAccessRefreshContext, PlatformSearchContext, type PlatformSearchBinding } from '@/lib/platform-navigation-context';
import { PlatformScopedSearch } from '@/components/platform/PlatformScopedSearch';
import { commerceMoney } from '@/lib/platform-commerce-format';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
// jsdom exposes dialog elements without the native top-layer methods.
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
}
const params = {};
const clickFilterButton = async (label: string) => act(async () => {
  const button = [...host.querySelectorAll<HTMLButtonElement>('.platform-filter-panel button')].find(item => item.textContent?.trim() === label);
  expect(button).toBeDefined();
  button!.click();
});
// Nested lazy modules can start loading after the first import resolves.
const waitForCatalog = (assertReady: () => void) => vi.waitFor(async () => {
  await act(async () => { await vi.dynamicImportSettled(); });
  assertReady();
}, { timeout: 2500 });
const openFilters = async () => act(async () => host.querySelector<HTMLButtonElement>('.platform-filter-trigger')!.click());
const render = async (id: string) => {
  await act(async () => root.render(createElement(PlatformRouteView, { definition: PLATFORM_ROUTES.find(route => route.id === id)!, params })));
  await act(async () => { await vi.dynamicImportSettled(); });
};
const renderInShell = async (id: string, routeParams = params) => act(async () => root.render(createElement(PlatformNavigationContext, { value: true },
  createElement(PlatformRouteView, { definition: PLATFORM_ROUTES.find(route => route.id === id)!, params: routeParams }))));
beforeEach(() => { vi.clearAllMocks(); state.locale = 'zh'; state.mobile = false; state.execute.mockReset(); state.user = { uid: 1 }; state.admin = false; state.action = null; state.competitions.mockReset().mockResolvedValue({ competitions: [] }); state.load.mockResolvedValue({ items: [] }); localStorage.removeItem('cuberoot:platform:instructor-apply:v1:u1'); for (const uid of [1, 2]) localStorage.removeItem(`cuberoot:platform:course-create:v1:${uid}`); host = document.createElement('div'); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); });

it('does not offer administrative creation actions to visitors or ordinary learners', async () => {
  for (const id of ['admin-events', 'admin-news', 'admin-products']) {
    for (const user of [null, { uid: 1 }]) {
      state.user = user;
      await render(id);
      expect(host.querySelector('.platform-state-permission')).not.toBeNull();
      expect(host.querySelector('a[href$="/new"]')).toBeNull();
    }
  }
  expect(state.load).not.toHaveBeenCalled();
  state.admin = true;
  await render('admin-events');
  expect(state.load).toHaveBeenCalledWith('admin-events', expect.objectContaining({ activitiesOnly: true }));
  await render('admin-event');
  expect(state.load).toHaveBeenLastCalledWith('admin-events', expect.objectContaining({ activitiesOnly: true }));
  await render('admin-events');
  expect(host.querySelector('a[href="/platform/admin/events/new"]')).not.toBeNull();
});

it('keeps learner actions usable if check-in or certificates fail, and separates current access from history', async () => {
  const course = { id: 'new', titleZh: '未开始', courseStatus: 'published', status: 'active',
    completedLessons: 0, totalLessons: 4, progressBps: 0, continueLessonId: 'first' };
  const items = [
    course,
    { ...course, id: 'partial', titleZh: '单节', progressBps: 600, availableLessons: 1, continueLessonId: 'second' },
    { ...course, id: 'old', titleZh: '历史记录', courseStatus: 'archived' },
    { ...course, id: 'expired', titleZh: '到期', hasCurrentGrant: false },
    { ...course, id: 'complete', titleZh: '结课', progressBps: 10000, completedLessons: 4 },
  ];
  state.learning.mockImplementation(async (path: string) => {
    if (path.startsWith('/me/courses')) return { items, total: items.length };
    if (path.startsWith('/me/progress')) return { items: [] };
    throw new Error('offline');
  });
  await render('account-courses');
  const library = host.querySelector('.platform-my-courses')!;
  expect(library.querySelector('a[href="/platform/courses/new/learn/first"]')?.textContent).toBe('开始学习');
  expect(library.querySelector('a[href="/platform/courses/partial/learn/second"]')?.textContent).toBe('继续学习');
  expect(library.querySelector('a[href="/platform/courses/complete/learn/first"]')?.textContent).toBe('复习');
  expect(library.textContent).toContain('可学 1 节');
  expect(library.querySelector('a[href*="/old"]')).toBeNull();
  expect(library.querySelector('a[href*="/expired/learn"]')).toBeNull();
  expect(library.textContent).not.toContain('领取结课证书');
  expect(host.textContent).toContain('证书暂时无法加载');
  expect(host.textContent).not.toContain('签到暂时无法加载');
  expect(library.querySelector('progress')).toBeNull();
  await render('progress');
  expect(host.textContent).toContain('签到暂时无法加载');
  expect(host.textContent).toContain('已完成 0 / 4 节');
  expect(host.textContent).toContain('平均课时进度 6%');
  expect(host.querySelectorAll('.platform-my-courses progress')).toHaveLength(items.length);
});

it('shows server course progress and hides price for redeemed courses only', async () => {
  const course = { id: 'course-1', title: '入门课程', data: { baseAmountMinor: 9900, currency: 'CNY' } };
  state.load.mockImplementation(async (resource: string) => ({ items: resource === 'account-courses'
    ? [{ id: course.id, title: course.title, status: 'active', data: { progressBps: 345, continueLessonId: 'lesson-2' } }]
    : [course] }));
  await render('courses');
  expect(host.querySelector('.platform-course-card-meta')?.textContent).toBe('3%');
  expect(host.textContent).toContain('继续学习');
  expect(host.querySelector('.platform-catalog-header h1')?.textContent).toBe('全部课程');
  expect(host.querySelector('.platform-catalog-header [role="status"]')?.textContent).toBe('共 1 门课程');
  expect(host.querySelector('.platform-course-toolbar')?.textContent).not.toContain('共 1 门课程');
  expect(host.querySelector('a[href="/platform/paths"]')).toBeNull();
  expect(host.querySelector('input[aria-label="搜索课程名称、讲师或关键词"]')).not.toBeNull();
  expect(host.querySelector('.platform-course-toolbar [role="switch"]')).toBeNull();
  expect(state.load.mock.calls.find(([resource]) => resource === 'courses')?.[1]).not.toHaveProperty('trialOnly');
  expect(host.textContent).not.toContain('已兑换');
  expect(host.textContent).not.toContain(commerceMoney(9900, 'CNY'));
  expect(host.querySelector('.platform-course-card-link')?.getAttribute('href')).toBe('/platform/courses/course-1');
  expect(host.querySelector('a.platform-catalog-card-actions')?.getAttribute('href')).toBe('/platform/courses/course-1/learn/lesson-2');
  state.user = null;
  await render('courses');
  expect(host.textContent).toContain(commerceMoney(9900, 'CNY'));
  expect(host.textContent).not.toContain('已兑换');
});

it('uses a single course cover at every width and falls back to the old portrait when needed', async () => {
  state.user = null;
  state.load.mockResolvedValue({
    items: [
      {
        id: 'course-both',
        title: '双封面课程',
        data: {
          presentation: {
            coverUrl: 'https://cdn.example.com/desktop.webp',
            mobileCoverUrl: 'https://cdn.example.com/mobile.webp',
          },
        },
      },
      {
        id: 'course-portrait-only',
        title: '旧版仅竖图课程',
        data: {
          presentation: {
            mobileCoverUrl: 'https://cdn.example.com/portrait-only.webp',
          },
        },
      },
    ],
  });
  await render('courses');
  const covers = [...host.querySelectorAll<HTMLElement>('.platform-course-catalog-courses .platform-course-card-cover')];
  expect(covers).toHaveLength(2);
  expect(covers[0].querySelector('source')).toBeNull();
  expect(covers[0].querySelector('img')?.getAttribute('src')).toBe('https://cdn.example.com/desktop.webp');
  expect(covers[1].querySelector('img')?.getAttribute('src')).toBe('https://cdn.example.com/portrait-only.webp');
});

it('keeps course filter controls mounted while the next catalog result is loading', async () => {
  state.user = null;
  const categories = ['puzzle:333', 'topic:beginner'];
  const result = Promise.withResolvers<{ items: []; categories: string[]; total: number }>();
  state.load.mockImplementation(async (_resource, options) => options.query ? result.promise : {
    items: [{ id: 'course', title: '入门课程' }], categories, total: 1,
  });
  await render('courses');
  const puzzleSelector = '.platform-course-toolbar button[aria-label="全部项目"]';
  await waitForCatalog(() => expect(host.querySelector(puzzleSelector)).not.toBeNull());
  const puzzle = host.querySelector(puzzleSelector);
  const filter = host.querySelector('.platform-course-toolbar .platform-filter-trigger');
  expect(filter).not.toBeNull();
  await openFilters();
  expect([...host.querySelectorAll('.platform-filter-panel legend')].map(item => item.textContent))
    .toEqual(['学习方向', '标价', '难度', '排序']);
  await clickFilterButton('应用筛选');
  const input = host.querySelector<HTMLInputElement>('input[aria-label="搜索课程名称、讲师或关键词"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '无匹配');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(host.querySelector(puzzleSelector)).toBe(puzzle);
  expect(host.querySelector('.platform-course-toolbar .platform-filter-trigger')).toBe(filter);
  expect(host.querySelector('.platform-catalog-skeleton')).not.toBeNull();
  expect(host.querySelector('.platform-course-card')).toBeNull();
  await act(async () => result.resolve({ items: [], categories, total: 0 }));
  expect(host.querySelector('.platform-catalog-skeleton')).toBeNull();
  expect(host.querySelector('.platform-catalog-result-count')?.textContent).toBe('找到 0 门课程');
});

it('shows one course return link while loading and in the ready sidebar', async () => {
  state.user = null;
  const result = Promise.withResolvers<{ items: { id: string; title: string }[] }>();
  state.load.mockReturnValue(result.promise);
  await renderInShell('course-detail', { id: 'course' });
  const back = host.querySelector('.page-heading > a.back-home');
  expect(back?.getAttribute('href')).toBe('/platform/courses');
  await act(async () => result.resolve({ items: [{ id: 'course', title: '示例课程' }] }));
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(host.querySelector('.platform-course-overview-back > a.back-home')?.getAttribute('href')).toBe('/platform/courses');
  expect(host.querySelectorAll('a.back-home')).toHaveLength(1);
  expect(host.querySelectorAll('h1')).toHaveLength(1);
  expect(host.querySelector('.platform-course-overview h1')?.textContent).toBe('示例课程');
});

it.each([
  ['/zh/platform/courses/cfop', '/zh/platform/courses/cfop'],
  ['/platform/courses/course-1', '/platform/courses/course-1'],
  ['/platform/courses/unrelated', '/platform/instructor/courses'],
  ['/platform/courses/draft-slug', '/platform/instructor/courses'],
])('returns from the editor only to the matching public course (%s)', async (source, expected) => {
  state.backEntry = source;
  state.load.mockResolvedValue({ items: [{ id: 'course-1', title: '三阶', status: 'published', data: { liveSlug: 'cfop', slug: 'draft-slug', lessons: [] } }] });
  try {
    await renderInShell('instructor-course', { id: 'course-1' });
    expect(host.querySelector('.platform-route-header .back-home')?.getAttribute('href')).toBe(expected);
  } finally { state.backEntry = ''; }
});

it('uses the instructor studio heading without a second visible title inside the shell', async () => {
  state.learning.mockResolvedValue({ courses: [], recent: [] });
  await renderInShell('instructor');
  expect(host.querySelector('h1')?.classList.contains('sr-only')).toBe(true);
  await renderInShell('instructor-courses');
  expect(host.querySelector('h1')?.classList.contains('sr-only')).toBe(false);
});

it('groups owned courses before the public catalog and keeps their learning shortcuts', async () => {
  const entries = Array.from({ length: 8 }, (_, index) => ({
    id: `course-${index}`, title: `课程 ${index}${index === 7 ? ' · 高级' : ''}`, summary: '不可显示在列表的说明',
    data: { baseAmountMinor: index === 1 ? 0 : 9900, enrollmentMode: index === 1 ? 'free' : index === 2 ? 'invite' : 'purchase',
      lessonCount: index === 0 ? 0 : 5,
      instructors: ['测试讲师 011 · CFOP', '测试讲师 012 · CFOP', '测试讲师 013 · CFOP'].map(displayNameZh => ({ displayNameZh })),
      presentation: { tags: ['puzzle:333', 'topic:beginner', 'topic:speed', 'level:advanced'], trialLessonIds: index === 0 ? ['preview-1'] : [] } },
  }));
  state.load.mockImplementation(async (resource: string) => ({ items: resource === 'account-courses'
    ? [{ id: 'course-4', title: entries[4]!.title, status: 'active', data: { progressBps: 0 } },
      { id: 'course-5', title: entries[5]!.title, status: 'active', data: { progressBps: 1000 } },
      { id: 'course-6', title: entries[6]!.title, status: 'active', data: { progressBps: 60 } },
      { id: 'course-7', title: entries[7]!.title, status: 'active', data: { progressBps: 10_000, continueLessonId: 'review-lesson' } }]
    : entries }));
  await render('courses');
  expect(host.querySelectorAll('.platform-course-catalog-grid')).toHaveLength(1);
  expect(host.querySelectorAll('.platform-course-card')).toHaveLength(8);
  expect(host.querySelector('.platform-course-toolbar')).not.toBeNull();
  expect(host.textContent).not.toContain('不可显示在列表的说明');
  const cards = [...host.querySelectorAll('.platform-course-card')];
  expect(cards.map(card => card.querySelector('.platform-course-card-link')?.getAttribute('href'))).toEqual(['course-4', 'course-5', 'course-6', 'course-7', 'course-0', 'course-1', 'course-2', 'course-3'].map(id => `/platform/courses/${id}`));
  expect(cards.map(card => card.querySelector('.platform-course-card-meta')?.textContent)).toEqual(['已解锁', '10%', '已开始', '已完成', commerceMoney(9900, 'CNY'), '免费', '兑换课程', commerceMoney(9900, 'CNY')]);
  const actions = [...host.querySelectorAll('a.platform-catalog-card-actions')];
  expect(actions.map(action => action.textContent)).toEqual(['开始学习', '继续学习', '继续学习', '复习']);
  expect(actions[3]?.getAttribute('href')).toBe('/platform/courses/course-7/learn/review-lesson');
  expect(cards[3]?.querySelector('h3')?.textContent).toBe('课程 7');
  expect(cards.every(card => card.querySelector('.platform-course-cover-puzzle')?.textContent === '三阶')).toBe(true);
  expect([...cards[0]!.querySelectorAll('.platform-course-card-label')].map(label => label.textContent)).toEqual(['入门复原', '速度提升']);
  expect(cards[0]?.querySelector('.platform-catalog-instructor-line .platform-course-lesson-count')?.textContent).toBe('5 课时');
  expect(cards[0]?.querySelector('.platform-catalog-card-labels .platform-course-level')?.textContent).toBe('高级');
  expect(cards[4]?.querySelector('.platform-catalog-instructor-line .platform-course-lesson-count')?.textContent).toBe('0 课时');
  expect(cards[4]?.querySelector('.platform-catalog-card-labels .platform-course-level')?.textContent).toBe('高级');
  expect(cards[0]?.querySelector('.platform-course-card-byline')?.textContent).toBe('测试讲师 011、测试讲师 012 等 3 位');
  expect(cards[4]?.querySelector('.platform-course-cover-count')).toBeNull();
  expect(cards.flatMap(card => [...card.querySelectorAll('a a, a button')])).toHaveLength(0);
  expect(cards[0]?.querySelector('progress')).toBeNull();
  expect(cards[1]?.querySelector<HTMLProgressElement>('.platform-catalog-card-footer progress')?.value).toBe(10);
  expect(host.querySelector('.platform-course-card-cover progress')).toBeNull();
  await openFilters();
  expect(host.querySelector('.platform-filter-group:last-child [aria-pressed=true]')?.textContent).toBe('最近更新');
  await clickFilterButton('应用筛选');
  state.user = null;
  await render('courses');
  expect(host.querySelectorAll('.platform-course-catalog-grid')).toHaveLength(1);
  expect(host.querySelector('a[href="/platform/paths"]')).toBeNull();
});

it('combines preview and current grants before pagination, with an account-scoped bookmark read', async () => {
  const previous = window.location.href;
  window.history.replaceState({}, '', '/zh/platform/courses?level=beginner&puzzle=333&trial=1&page=2');
  const entries = [
    { id: 'first', title: '基础课', data: { lessonCount: 2, presentation: { tags: ['puzzle:333'] } } },
    { id: 'second', title: '练习课', data: { lessonCount: 3, presentation: { tags: ['puzzle:333'] } } },
  ];
  const saved = (owner: number) => owner === 1 ? entries[0] : entries[1];
  state.load.mockImplementation(async (resource: string) => {
    if (resource === 'account-favorites') return { items: [{ id: saved(state.user!.uid)!.id, data: { targetType: 'course' } }] };
    if (resource === 'account-courses') return { items: [] };
    return { items: entries, total: 25, categories: ['puzzle:333'] };
  });
  const request = () => state.load.mock.calls.filter(([resource]) => resource === 'courses').at(-1)?.[1];
  const bookmarks = () => [...host.querySelectorAll('.platform-course-card-title button[aria-pressed]')].map(item => item.getAttribute('aria-pressed'));
  try {
    await render('courses');
    expect(request()).toMatchObject({ level: 'beginner', puzzle: '333', trialOnly: true, page: 2, owned: false });
    expect(bookmarks()).toEqual(['true','false']);
    const toggle = host.querySelector<HTMLButtonElement>('.platform-course-card-title button[aria-pressed=true]')!;
    const pending = Promise.withResolvers<void>();
    state.execute.mockReturnValueOnce(pending.promise);
    act(() => { toggle.click(); toggle.click(); });
    expect(state.execute).toHaveBeenCalledTimes(1);
    expect(state.execute.mock.calls[0][1]).toMatchObject({ action: 'favorite', resourceId: 'first', payload: { targetType: 'course', active: false } });
    await act(async () => pending.resolve());
    expect(bookmarks()).toEqual(['false', 'false']);
    await clickApplicationButton('已拥有', '.platform-course-quick');
    expect(request()).toMatchObject({ trialOnly: true, owned: true, page: 1, level: 'beginner', puzzle: '333' });
    expect(state.load.mock.calls.filter(([resource]) => resource === 'account-favorites')).toHaveLength(1);
    expect(bookmarks()).toEqual(['false', 'false']);
    await act(async () => host.querySelector<HTMLButtonElement>('.platform-clear-filters')!.click());
    expect(request()).toMatchObject({ owned: false, level: '', puzzle: '', page: 1 });
    expect(request().trialOnly).toBeFalsy();
    state.user = { uid: 2 };
    await render('courses');
    expect(bookmarks()).toEqual(['false', 'true']);
    expect(state.load.mock.calls.filter(([resource]) => resource === 'account-favorites')).toHaveLength(2);
  } finally { window.history.replaceState({}, '', previous); }
});

it('asks guests to sign in for an owned-only URL without loading a private catalog', async () => {
  const previous = window.location.href;
  window.history.replaceState({}, '', '/zh/platform/courses?owned=1&trial=1');
  state.user = null;
  try {
    await render('courses');
    expect(host.querySelector('.platform-owned-gate a')?.textContent).toBe('登录后查看已拥有课程');
    expect(state.load).not.toHaveBeenCalled();
    await act(async () => host.querySelector<HTMLButtonElement>('.platform-owned-gate button')!.click());
    expect(state.load).toHaveBeenCalledWith('courses', expect.objectContaining({ trialOnly: true, owned: false, page: 1 }));
    expect(host.querySelectorAll('.platform-course-quick')).toHaveLength(1);
  } finally { window.history.replaceState({}, '', previous); }
});

it('limits managing a course to its current account response and never exposes it in a preview', async () => {
  const { PlatformCourseDetail } = await import('@/components/platform/PlatformCourseDetail');
  const course = { id:'course', title:'演示课程', data:{ courseManagerKey:'u1' } };
  const show = async (preview = false) => act(async () => root.render(createElement(PlatformCourseDetail, { course, lessons: [], preview })));
  await show();
  expect(host.querySelector('.platform-manage-this-course')?.getAttribute('href')).toBe('/platform/instructor/courses/course');
  await show(true);
  expect(host.querySelector('.platform-manage-this-course')).toBeNull();
  state.user = { uid: 2 };
  await show();
  expect(host.querySelector('.platform-manage-this-course')).toBeNull();
  state.user = null;
  await show();
  expect(host.querySelector('.platform-manage-this-course')).toBeNull();
});

it('keeps the paid course terms accessible in a dialog without starting checkout', async () => {
  const { PlatformCourseDetail } = await import('@/components/platform/PlatformCourseDetail');
  const lessons = [{id:'trial', titleZh:'引言', accessScope:'public', hasVideo:true, durationSeconds:90},
    {id:'paid', titleZh:'正式课', accessScope:'entitled', hasVideo:false}];
  const course = { id:'course', title:'课程', data:{ enrollmentMode:'purchase', baseAmountMinor:6900, currency:'CNY', lessons } };
  document.body.append(host);
  try {
    await act(async () => root.render(createElement(PlatformCourseDetail, { course, lessons })));
    const actions=host.querySelector('.platform-course-overview-actions')!;
    expect(actions.querySelectorAll('.platform-button-primary')).toHaveLength(1);
    expect(actions.querySelector('.platform-button-primary')?.getAttribute('href')).toBe('/platform/courses/course?checkout=1');
    expect(actions.querySelector('.platform-course-resume')?.textContent).toContain('免费试看');
    expect(host.querySelector('.platform-course-purchase-info')?.textContent).toContain('1 分 30 秒');
    expect(host.querySelector('.platform-course-purchase-info')?.textContent).not.toContain('退款条件未说明');
    const show=host.querySelector<HTMLButtonElement>('.platform-course-terms')!;
    act(() => { show.focus(); show.click(); });
    expect(document.querySelector('[role=dialog]')?.textContent).toContain('未设固定到期日');
    expect(document.querySelector('[role=dialog]')?.textContent).toContain('退款条件未说明');
    act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    expect(document.activeElement).toBe(show);
    expect(document.querySelector('[role=dialog]')).toBeNull();
    expect(state.execute).not.toHaveBeenCalled();
  } finally { host.remove(); }
});

it('links a public catalog card to the course detail without fetching it eagerly', async () => {
  state.user = null;
  const course = { id: 'legacy-course', title: '入门课程', data: { enrollmentMode: 'invite', firstTrialLessonId: 'preview-1' } };
  state.load.mockResolvedValue({ items: [course], total: 1 });
  await render('courses');
  expect(host.querySelector('.platform-course-card-link')?.getAttribute('href')).toBe('/platform/courses/legacy-course');
  expect(host.querySelector('.platform-catalog-card-actions')).toBeNull();
  expect(host.querySelector('.platform-course-card-meta')?.textContent).toBe('兑换课程');
  expect(state.load.mock.calls.filter(([resource]) => resource === 'courses')).toEqual([
    ['courses', expect.objectContaining({ params: {}, page: 1, facets: true })],
  ]);
});

const fillCourseField = async (name: string, value: string, index = 0) => act(async () => {
  const label = [...host.querySelectorAll('label')].filter(item => item.querySelector('span')?.textContent === name && item.querySelector('input, textarea'))[index];
  const input = label?.querySelector<HTMLInputElement | HTMLTextAreaElement>('input, textarea');
  expect(input).toBeDefined();
  Object.getOwnPropertyDescriptor(input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value')!.set!.call(input, value);
  input!.dispatchEvent(new Event('input', { bubbles: true }));
});
const openCourseCreate = async (selector = '.platform-instructor-course-create-actions button') => {
  HTMLDialogElement.prototype.showModal ??= function () { this.open = true; };
  HTMLDialogElement.prototype.close ??= function () { this.open = false; };
  await act(async () => host.querySelector<HTMLButtonElement>(selector)!.click());
  await act(async () => { await vi.dynamicImportSettled(); });
};
const teachingTagTrigger = (index = 0) =>
  host.querySelectorAll<HTMLButtonElement>('.platform-course-tag-editor .compact-select-trigger')[index]!;
const selectTagOption = async (label: string) => {
  const button = [...host.querySelectorAll<HTMLButtonElement>('.platform-course-tag-editor [role="menuitem"]')]
    .find(item => item.querySelector('.pp-item-label')?.firstChild?.textContent === label);
  expect(button, label).toBeDefined();
  await act(async () => button!.click());
};
const chooseTeachingTag = async (event: string, skill: string) => {
  await act(async () => teachingTagTrigger().click());
  await selectTagOption(event);
  expect(teachingTagTrigger().getAttribute('aria-label')).toBe(event);
  await act(async () => teachingTagTrigger(1).click());
  await selectTagOption(skill);
  expect(teachingTagTrigger(1).getAttribute('aria-label')).toBe(skill);
};
const submitCourse = async () => act(async () => host.querySelector('form.platform-course-create')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
const signPledge = () => act(async () => host.querySelector<HTMLInputElement>('[data-application-field="pledge"]')!.click());
const submitApplication = async () => act(async () =>
  host.querySelector('form.platform-application-form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
const addSpecialtyPuzzle = async (puzzle: string) => {
  const field = host.querySelector('.platform-admission-specialties')!;
  await act(async () => field.querySelector<HTMLButtonElement>('button[aria-haspopup="menu"]')!.click());
  await act(async () => [...field.querySelectorAll<HTMLButtonElement>('.pp-item')]
    .find(button => button.querySelector('.pp-item-label')?.textContent === puzzle)!.click());
};
const specialtyOption = (id: string) =>
  host.querySelector<HTMLButtonElement>(`.platform-admission-specialties button[data-event="${id}"]`);
const fillApplicationField = async (key: string, value: string) => act(async () => {
  const input = host.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-application-field="${key}"]`)!;
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value')!.set!.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
});
const clickApplicationButton = async (text: string, selector = 'button') => act(async () => {
  const button = [...host.querySelectorAll<HTMLButtonElement>(selector)].find(button => button.textContent === text);
  expect(button).toBeDefined();
  button!.click();
});

it('restores course filters from the URL and resets pagination only on applying changes', async () => {
  state.user = null;
  state.mobile = true;
  state.locale = 'en';
  const previous = window.location.href;
  window.history.replaceState({}, '', '/platform/courses?level=unknown&price=paid&page=2');
  try {
    state.load.mockImplementation(async (_resource, options) => options.level === 'beginner' ? { items: [], total: 0 }
      : { items: [{ id: 'paid', title: 'Course', data: { enrollmentMode: 'purchase', baseAmountMinor: '500', currency: 'CNY' } }], total: 21 });
    await render('courses');
    expect(state.load).toHaveBeenCalledWith('courses', expect.objectContaining({ price: 'paid', level: 'unknown', page: 2 }));
    expect(host.querySelector('.platform-course-level')?.textContent).toBe('Level not set');
    expect(host.querySelector('.platform-course-lesson-count')?.textContent).toBe('Lesson count not listed');
    await openFilters();
    await clickFilterButton('Free');
    await clickFilterButton('Beginner');
    expect(state.load).toHaveBeenCalledTimes(1);
    await clickFilterButton('Apply filters');
    expect(state.load).toHaveBeenLastCalledWith('courses', expect.objectContaining({ price: 'free', level: 'beginner', page: 1 }));
    expect(host.textContent).toContain('No courses match');
    await act(async () => host.querySelector<HTMLButtonElement>('.platform-clear-filters')!.click());
    expect(state.load).toHaveBeenLastCalledWith('courses', expect.objectContaining({ price: '', level: '', page: 1 }));
    expect(host.querySelector('.platform-course-applied .clear-btn, .platform-course-applied .platform-clear-filters')).toBeNull();
  } finally {
    window.history.replaceState({}, '', previous);
  }
});

it('combines real catalog facets with the masthead and applies or resets them together', async () => {
  state.user = null;
  const items = [
    { id: 'course-1', title: '三阶入门课程', data: { presentation: { tags: ['puzzle:333', 'topic:beginner'], trialLessonIds: [] }, instructors: [{ displayName: 'legacy', displayNameZh: '示例讲师', displayNameEn: 'Example teacher' }], lessonCount: 3 } },
    { id: 'course-2', title: '二阶进阶课程', data: { presentation: { tags: ['puzzle:222', 'topic:speed'], trialLessonIds: [] } } },
    ...Array.from({ length: 4 }, (_, index) => ({ id: `course-${index + 3}`, title: `其他课程 ${index + 1}`, data: { presentation: { tags: ['puzzle:222', 'topic:speed'], trialLessonIds: [] } } })),
  ];
  state.load.mockImplementation(async (_resource, options) => {
    const filtered = items.filter(item => (!options.puzzle || item.data.presentation.tags.includes(`puzzle:${options.puzzle}`))
      && (!options.category || item.data.presentation.tags.includes(`topic:${options.category}`)) && (!options.query || item.title.includes(options.query)));
    return { items: filtered, total: filtered.length, categories: ['puzzle:333', 'puzzle:222', 'topic:beginner', 'topic:speed'],
      catalogTopicPuzzles: { beginner: ['333'], speed: ['222'] } };
  });
  function Embedded() {
    const [binding, setBinding] = useState<PlatformSearchBinding | null>(null);
    return createElement('div', null, createElement(PlatformScopedSearch, { lang: 'zh', scope: 'courses', binding }),
      createElement(PlatformNavigationContext, { value: true }, createElement(PlatformSearchContext, { value: { scope: 'courses', routeId: 'courses', bind: setBinding } },
        createElement(PlatformRouteView, { definition: PLATFORM_ROUTES.find(route => route.id === 'courses')!, params }))));
  }
  await act(async () => root.render(createElement(Embedded)));
  await waitForCatalog(() => expect(host.querySelectorAll('.platform-course-card')).toHaveLength(6));
  expect(host.querySelector('.platform-course-toolbar .platform-search')).toBeNull();
  expect(host.querySelector('.platform-filter-panel')).toBeNull();
  expect(host.querySelectorAll('.platform-course-card')).toHaveLength(6);
  expect(host.querySelector('.platform-course-card-byline')?.textContent).toContain('示例讲师');
  expect(host.querySelector('.platform-course-lesson-count')?.textContent).toContain('3 课时');
  expect(host.querySelector('.platform-course-card-meta')?.textContent).toBe('价格未标注');
  expect(host.querySelector('.platform-course-level')?.textContent).toBe('难度未标注');
  expect(host.querySelector('.platform-course-card-byline')?.textContent).not.toContain('legacy');
  await openFilters();
  expect(host.querySelector('.platform-filter-panel')?.textContent).toContain('全部项目');
  expect(host.querySelector('.platform-filter-panel')?.textContent).toContain('全部学习方向');
  expect(host.querySelector('.platform-filter-panel')?.textContent).toContain('全部价格');
  expect(host.querySelector('.platform-filter-panel')?.textContent).toContain('全部难度');
  expect(host.querySelector('.platform-filter-panel')?.textContent).toContain('最近更新');
  const projectSearch = host.querySelector<HTMLInputElement>('.platform-filter-search input')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(projectSearch, '三阶');
    projectSearch.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(host.querySelector('.platform-filter-scroll')?.textContent).not.toContain('二阶');
  await clickFilterButton('三阶');
  expect(host.querySelector('.platform-filter-panel')?.textContent).not.toContain('速度提升');
  await clickFilterButton('入门复原');
  expect(host.querySelectorAll('.platform-course-card')).toHaveLength(6);
  await clickFilterButton('应用筛选');
  expect(host.querySelector('.platform-filter-panel')).toBeNull();
  expect(host.querySelector('.platform-filter-count')?.textContent).toBe('2');
  expect(host.querySelectorAll('.platform-course-card')).toHaveLength(1);
  await openFilters();
  await clickFilterButton('二阶');
  expect(host.querySelector('.platform-filter-panel')?.textContent).not.toContain('入门复原');
  expect(host.querySelector('.platform-filter-panel')?.textContent).toContain('速度提升');
  await clickFilterButton('应用筛选');
  expect(host.querySelectorAll('.platform-course-card')).toHaveLength(5);
  expect(host.querySelector('.platform-filter-count')?.textContent).toBe('1');
  await openFilters();
  await clickFilterButton('重置');
  await clickFilterButton('应用筛选');
  expect(host.querySelector('.platform-filter-count')).toBeNull();
  expect(host.querySelectorAll('.platform-course-card')).toHaveLength(6);
  const input = host.querySelector<HTMLInputElement>('.platform-scoped-search input')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '三阶');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(host.querySelectorAll('.platform-course-card')).toHaveLength(1);
  expect(host.querySelector('.platform-course-card')?.textContent).toContain('三阶入门课程');
  expect(state.load.mock.calls.filter(call => call[0] === 'courses').map(call => call[1])).toEqual([
    expect.objectContaining({ page: 1, puzzle: '', category: '', query: '', facets: true }),
    expect.objectContaining({ page: 1, puzzle: '333', category: 'beginner', query: '', facets: true }),
    expect.objectContaining({ page: 1, puzzle: '222', category: '', query: '', facets: true }),
    expect.objectContaining({ page: 1, puzzle: '', category: '', query: '', facets: true }),
    expect.objectContaining({ page: 1, puzzle: '', category: '', query: '三阶', facets: true }),
  ]);
});

it('searches and sorts learning paths from the same masthead', async () => {
  state.user = null;
  state.load.mockImplementation(async (_resource, options) => ({
    items: options.query
      ? [{ id: 'path-1', title: '三阶入门路径' }]
      : [{ id: 'path-1', title: '三阶入门路径' }, { id: 'path-2', title: '进阶学习路径' }],
  }));
  function Embedded() {
    const [binding, setBinding] = useState<PlatformSearchBinding | null>(null);
    return createElement('div', null, createElement(PlatformScopedSearch, { lang: 'zh', scope: 'paths', binding }),
      createElement(PlatformNavigationContext, { value: true }, createElement(PlatformSearchContext, { value: { scope: 'paths', routeId: 'paths', bind: setBinding } },
        createElement(PlatformRouteView, { definition: PLATFORM_ROUTES.find(route => route.id === 'paths')!, params }))));
  }
  await act(async () => root.render(createElement(Embedded)));
  await waitForCatalog(() => expect(host.textContent).toContain('进阶学习路径'));
  expect(host.querySelector('.platform-toolbar')).toBeNull();
  await openFilters();
  expect(host.querySelector('.platform-filter-panel')?.textContent).toContain('最近更新');
  expect(host.querySelector('.platform-filter-panel')?.textContent).toContain('标题');
  await clickFilterButton('标题');
  await clickFilterButton('应用筛选');
  expect(state.load).toHaveBeenLastCalledWith('paths', expect.objectContaining({ sort: 'title', page: 1 }));
  await waitForCatalog(() => expect(host.textContent).toContain('进阶学习路径'));
  const input = host.querySelector<HTMLInputElement>('.platform-scoped-search input')!;
  expect(input.placeholder).toBe('搜索学习路径');
  vi.useFakeTimers();
  try {
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '三阶');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(state.load).toHaveBeenCalledTimes(2);
    await act(async () => { await vi.advanceTimersByTimeAsync(300); });
    expect(state.load).toHaveBeenLastCalledWith('paths', expect.objectContaining({ query: '三阶', sort: 'title', page: 1 }));
    expect(host.textContent).toContain('三阶入门路径');
    expect(host.textContent).not.toContain('进阶学习路径');
    await act(async () => host.querySelector<HTMLButtonElement>('.platform-scoped-search button[aria-label="清除"]')!.click());
    expect(state.load).toHaveBeenLastCalledWith('paths', expect.objectContaining({ query: null, page: 1 }));
    expect(host.textContent).toContain('进阶学习路径');
  } finally { vi.useRealTimers(); }
});

it('searches and sorts the instructor-owned course collection from the compact page heading without hiding course creation', async () => {
  state.user = { uid: 1 };
  state.load.mockImplementation(async (_resource, options) => ({ items: options.query
    ? [{ id: 'managed-1', title: '三阶入门课' }]
    : [{ id: 'managed-1', title: '三阶入门课' }, { id: 'managed-2', title: '进阶课程' }] }));
  await act(async () => root.render(createElement(PlatformNavigationContext, { value: true },
    createElement(PlatformRouteView, { definition: PLATFORM_ROUTES.find(route => route.id === 'instructor-courses')!, params }))));
  await waitForCatalog(() => expect(host.textContent).toContain('进阶课程'));
  expect(host.querySelectorAll('[data-search-scope="instructor-courses"]')).toHaveLength(1);
  expect(host.querySelector('.platform-route-header .platform-scoped-search--compact')).not.toBeNull();
  expect(host.querySelector('.platform-toolbar')).toBeNull();
  expect(host.querySelector('.platform-instructor-course-create-actions button[aria-haspopup=dialog]')?.textContent).toBe('创建课程');
  expect(host.querySelector('.platform-domain-form')).toBeNull();
  expect(host.textContent).toContain('进阶课程');
  await openFilters(); await clickFilterButton('标题'); await clickFilterButton('应用筛选');
  expect(state.load).toHaveBeenLastCalledWith('instructor-courses', expect.objectContaining({ sort: 'title', page: 1 }));
  const input = host.querySelector<HTMLInputElement>('.platform-scoped-search input')!;
  expect(input.placeholder).toBe('搜索讲师课程');
  vi.useFakeTimers();
  try {
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '三阶');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await vi.advanceTimersByTimeAsync(300);
    });
    expect(state.load).toHaveBeenLastCalledWith('instructor-courses', expect.objectContaining({ query: '三阶', sort: 'title', page: 1 }));
    expect(host.textContent).not.toContain('进阶课程');
    expect(host.querySelector('.platform-instructor-course-create-actions button[aria-haspopup=dialog]')).not.toBeNull();
    expect(host.querySelector('.platform-domain-form')).toBeNull();
    await act(async () => host.querySelector<HTMLButtonElement>('.platform-scoped-search button[aria-label="清除"]')!.click());
    expect(state.load).toHaveBeenLastCalledWith('instructor-courses', expect.objectContaining({ query: null, page: 1 }));
    expect(host.textContent).toContain('进阶课程');
  } finally { vi.useRealTimers(); }
});

it('uses smaller course-list page sizes and resets the page when the size changes', async () => {
  state.user = { uid: 1 };
  state.load.mockImplementation(async (_resource, options) => ({ items: [{id:'managed-1',title:'课程示例'}], total:24, page:options.page, pageSize:options.pageSize }));
  await render('instructor-courses');
  expect(state.load).toHaveBeenLastCalledWith('instructor-courses',expect.objectContaining({page:1,pageSize:5}));
  const pager=host.querySelector('.platform-instructor-course-list-page > .platform-pagination:last-child');
  expect(pager).not.toBeNull();
  const select=pager!.querySelector<HTMLSelectElement>('select')!;
  expect([...select.options].map(option=>option.value)).toEqual(['5','10','20']);
  expect(select.value).toBe('5');
  await act(async()=>pager!.querySelector<HTMLButtonElement>('button[aria-label="下一页"]')!.click());
  expect(state.load).toHaveBeenLastCalledWith('instructor-courses',expect.objectContaining({page:2,pageSize:5}));
  const size=host.querySelector<HTMLSelectElement>('.platform-pagination select')!;
  await act(async()=>{size.value='10';size.dispatchEvent(new Event('change',{bubbles:true}));});
  expect(state.load).toHaveBeenLastCalledWith('instructor-courses',expect.objectContaining({page:1,pageSize:10}));
});

it('creates a course draft in the list dialog and stays on the course list', async () => {
  state.user = null;
  await render('instructor-courses');
  expect(host.querySelector('.platform-instructor-course-create-actions button')).toBeNull();
  state.user = { uid: 2 };
  state.load.mockResolvedValue({ items: [] });
  await render('instructor-courses');
  await openCourseCreate();
  expect(host.querySelector('dialog.platform-course-create-dialog[open] h2')?.textContent).toBe('创建课程');
  const form = host.querySelector<HTMLFormElement>('.platform-course-create')!;
  expect(form.querySelectorAll('details, select')).toHaveLength(0);
  expect([...form.querySelectorAll('.platform-course-field-group > h3')].map(heading => heading.textContent))
    .toEqual(['教学标签（选填）', '报名与定价']);
  expect([...form.querySelectorAll('.platform-course-basics > * > span')].map(label => label.textContent))
    .toEqual(['课程名称', '课程摘要', '课程封面']);
  await submitCourse();
  expect(host.querySelector('[role="alert"]')?.textContent).toBe('请填写课程名称。');
  expect(state.execute).not.toHaveBeenCalled();
  await fillCourseField('课程名称', '测试课程');
  state.execute.mockRejectedValueOnce(new Error('Connection lost')).mockResolvedValueOnce({ course: { id: 'new-course' } });
  await submitCourse();
  expect(state.replace).not.toHaveBeenCalled();
  const draftKey = 'cuberoot:platform:course-create:v1:2';
  expect(JSON.parse(localStorage.getItem(draftKey)!).values.titleZh).toBe('测试课程');
  await submitCourse();
  const first = state.execute.mock.calls[0][1];
  expect(first).toMatchObject({ action: 'save-instructor-course', payload: {
    slug: expect.stringMatching(/^course-[a-f0-9-]+$/), titleZh: '测试课程', titleEn: '测试课程',
    enrollmentMode: 'free', currency: 'CNY', baseAmountMinor: 0, presentation: {}, status: 'draft',
    requestKey: expect.any(String),
  } });
  expect(state.execute.mock.calls[1][1]).toEqual(first);
  expect(state.replace).not.toHaveBeenCalled();
  expect(host.querySelector('dialog.platform-course-create-dialog')).toBeNull();
  const receipt = host.querySelector('.platform-course-created');
  expect(receipt?.textContent).toContain('测试课程');
  expect(receipt?.querySelector('a')?.getAttribute('href')).toBe('/platform/instructor/courses/new-course/lessons/new');
  expect(state.load).toHaveBeenLastCalledWith('instructor-courses', expect.anything());
  expect(localStorage.getItem(draftKey)).toBeNull();
});

it('keeps the course draft open when Escape dismisses the puzzle menu above the scrolling dialog', async () => {
  document.body.append(host);
  try {
    await render('instructor-courses');
    await openCourseCreate();
    await fillCourseField('课程名称', '四阶入门课');
    const dialog = host.querySelector<HTMLDialogElement>('.platform-course-create-dialog')!;
    const trigger = teachingTagTrigger();
    await act(async () => trigger.click());
    const menu = dialog.querySelector<HTMLElement>('[role="menu"]')!;
    expect(menu.getAttribute('popover')).toBe('manual');
    expect(menu.style.visibility).toBe('visible');
    const option = menu.querySelector<HTMLButtonElement>('[role="menuitem"]')!;
    expect(option.querySelector('.pp-item-label')?.textContent).toBe('四阶');
    expect(menu.querySelector('[aria-haspopup="menu"]')).toBeNull();
    const escape = async (target: HTMLElement) => act(async () => {
      // jsdom does not send the native dialog cancel event for unhandled Escape.
      if (target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))) {
        dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
      }
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    });
    await escape(option);
    expect(dialog.open).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);
    expect(dialog.querySelector<HTMLInputElement>('input[name="titleZh"]')?.value).toBe('四阶入门课');
    expect(trigger.textContent).toBe('选择项目');
    await act(async () => trigger.click());
    await selectTagOption('四阶');
    const skillTrigger = teachingTagTrigger(1);
    await act(async () => skillTrigger.click());
    await escape(dialog.querySelector<HTMLInputElement>('.platform-course-tag-editor input')!);
    expect(dialog.open).toBe(true);
    expect(skillTrigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(skillTrigger);
    expect(trigger.textContent).toBe('四阶');
    expect(skillTrigger.textContent).toBe('选择技术');
    await escape(skillTrigger);
    expect(host.querySelector('dialog')).toBeNull();
  } finally {
    host.remove();
  }
});

it('lets the instructor find, clear and replace the teaching tag before creating a course', async () => {
  state.execute.mockResolvedValue({ course: { id: 'new-course' } });
  await render('instructor-courses');
  await openCourseCreate();
  await fillCourseField('课程名称', '专项课程');
  await act(async () => teachingTagTrigger().click());
  const field = host.querySelector('.platform-course-tag-editor')!;
  const searchTag = async (placeholder: string, query: string) => {
    const search = field.querySelector<HTMLInputElement>('input')!;
    expect(search.placeholder).toBe(placeholder);
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(search, query);
      search.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true, bubbles: true }))).toBe(false);
  };
  expect(field.querySelectorAll('.compact-select-trigger')).toHaveLength(1);
  await searchTag('搜索项目', '333');
  expect(field.textContent).not.toContain('基础 F2L');
  await selectTagOption('三阶');
  expect(teachingTagTrigger(1).textContent).toBe('选择技术');
  await act(async () => teachingTagTrigger(1).click());
  expect(field.textContent).not.toContain('复形');
  await searchTag('搜索技术', 'F2L');
  await selectTagOption('基础 F2L');
  expect(teachingTagTrigger().textContent).toBe('三阶');
  expect(teachingTagTrigger(1).textContent).toBe('基础 F2L');
  await act(async () => teachingTagTrigger().click());
  await selectTagOption('三阶');
  expect(teachingTagTrigger(1).textContent).toBe('基础 F2L');
  await act(async () => teachingTagTrigger().click());
  await selectTagOption('SQ1');
  expect(teachingTagTrigger(1).textContent).toBe('选择技术');
  await act(async () => teachingTagTrigger(1).click());
  expect(field.textContent).not.toContain('F2L');
  await selectTagOption('复形');
  await act(async () => field.querySelector<HTMLButtonElement>('[aria-label="清除教学标签"]')!.click());
  expect(teachingTagTrigger().textContent).toBe('选择项目');
  expect(field.querySelectorAll('.compact-select-trigger')).toHaveLength(1);
  await chooseTeachingTag('SQ1', '复形');
  await submitCourse();
  expect(state.execute.mock.calls[0][1].payload.presentation.tags)
    .toEqual(['puzzle:sq1', 'skill:shape', 'topic:practice', 'level:beginner']);
});

it('drops the previous skill, topic and level when saving a different puzzle on its own', async () => {
  state.execute.mockResolvedValue({ course: { id: 'new-course' } });
  await render('instructor-courses');
  await openCourseCreate();
  await fillCourseField('课程名称', '三阶专项课');
  await chooseTeachingTag('三阶', '基础 F2L');
  await act(async () => teachingTagTrigger().click());
  await selectTagOption('二阶');
  await submitCourse();
  expect(state.execute.mock.calls[0][1].payload.presentation.tags).toEqual(['puzzle:222']);
});

it('waits for the single course cover upload without dropping the name or summary', async () => {
  state.load.mockResolvedValue({ items: [{ id: 'fixture', title: 'Instructor', data: { instructorStatus: 'active' } }] });
  state.prepareImage.mockImplementation(async (file: File) => ({ dataB64: file.name, mime: 'image/webp' }));
  const resolve = new Map<string, (image: { id: number; url: string }) => void>();
  state.uploadImage.mockImplementation((name: string) => new Promise(done => resolve.set(name, done)));
  await render('instructor-courses');
  await openCourseCreate();
  await fillCourseField('课程名称', '测试课程');
  const main = host.querySelector('.platform-course-basics')!;
  expect(main.querySelectorAll('input[name^="title"]')).toHaveLength(1);
  expect(main.querySelectorAll('input[type=file]')).toHaveLength(1);
  expect(main.querySelectorAll('textarea')).toHaveLength(1);
  await fillCourseField('课程摘要', '一份课程摘要');
  const form = host.querySelector<HTMLFormElement>('form.platform-domain-form')!;
  const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const files = form.querySelectorAll<HTMLInputElement>('input[type="file"]');
  expect(files).toHaveLength(1);
  await act(async () => {
    Object.defineProperty(files[0], 'files', { configurable: true, value: [new File(['test'], 'cover.webp', { type: 'image/webp' })] });
    files[0].dispatchEvent(new Event('change', { bubbles: true }));
  });
  expect(submit.disabled).toBe(true);
  await submitCourse();
  expect(state.execute).not.toHaveBeenCalled();
  await act(async () => { resolve.get('cover.webp')!({ id: 1, url: 'https://api.example.com/landscape.webp' }); });
  expect(submit.disabled).toBe(false);
  expect(form.querySelector('.platform-cover-preview img')?.getAttribute('src')).toBe('https://api.example.com/landscape.webp');
  expect(form.textContent).not.toContain('课程大纲');
  expect(form.textContent).not.toContain('添加章节');
  state.execute.mockResolvedValue({ course: { id: 'created' } });
  await submitCourse();
  expect(state.execute).toHaveBeenCalledWith(expect.objectContaining({ id: 'instructor-courses' }), expect.objectContaining({ payload: expect.objectContaining({
    titleZh: '测试课程', titleEn: '测试课程', summaryZh: '一份课程摘要', slug: expect.stringMatching(/^course-[a-f0-9-]+$/), baseAmountMinor: 0,
    presentation: { coverUrl: 'https://api.example.com/landscape.webp' },
  }) }));
});

it('restores the name, summary, and old cover from a device draft and keeps it unpublished', async () => {
  state.load.mockResolvedValue({ items: [{ id: 'fixture', title: 'Instructor', data: { instructorStatus: 'active' } }] });
  localStorage.setItem('cuberoot:platform:course-create:v1:1', JSON.stringify({ step: 6, values: {
    titleZh: '草稿课程', titleEn: 'Draft Course', summaryZh: '中文介绍', summaryEn: 'English introduction',
    enrollmentMode: 'purchase', baseAmountMinor: '12.34', currency: 'USD', slug: 'old-wizard', status: 'published', isPublic: false,
    presentation: JSON.stringify({ levelZh: '入门', outline: [{ label: '' }], mobileCoverUrl: 'https://api.example.com/old-cover.webp' }),
  } }));
  await render('instructor-courses');
  await openCourseCreate();
  expect(host.querySelector<HTMLInputElement>('input[name="titleZh"]')?.value).toBe('草稿课程');
  expect(host.querySelector('.platform-course-create details')).toBeNull();
  expect(host.querySelector('.platform-course-create')?.textContent).not.toContain('允许学员访问');
  expect(host.querySelector('.platform-cover-preview img')?.getAttribute('src')).toBe('https://api.example.com/old-cover.webp');
  state.execute.mockResolvedValue({ course: { id: 'migrated-course' } });
  await submitCourse();
  expect(state.execute.mock.calls[0][1].payload).toMatchObject({
    slug: expect.stringMatching(/^draft-course-[a-f0-9-]+$/), status: 'draft', titleEn: 'Draft Course', summaryZh: '中文介绍', summaryEn: 'English introduction',
    enrollmentMode: 'purchase', baseAmountMinor: 1234, currency: 'USD', presentation: { levelZh: '入门', coverUrl: 'https://api.example.com/old-cover.webp' },
  });
  expect(state.execute.mock.calls[0][1].payload.presentation).toEqual({ levelZh: '入门', coverUrl: 'https://api.example.com/old-cover.webp' });
  await act(async () => root.render(null));
  state.user = { uid: 2 };
  await render('instructor-courses');
  await openCourseCreate();
  expect(host.querySelector<HTMLInputElement>('input[name="titleZh"]')?.value).toBe('');
});

const chooseEditorTab = async (label: string) => {
  const tab = [...host.querySelectorAll<HTMLButtonElement>('.platform-instructor-course-management [role="radiogroup"] button')]
    .find(button => button.textContent?.trim() === label);
  expect(tab).toBeDefined();
  await act(async () => tab!.click());
};

it('offers deletion in the instructor list and ignores legacy visibility flags', async () => {
  const { PlatformEntityList } = await vi.importActual<typeof import('@/components/platform/PlatformEntityList')>('@/components/platform/PlatformEntityList');
  const definition = PLATFORM_ROUTES.find(route => route.id === 'instructor-courses')!;
  const items = [
    { id: 'listed', title: '原链接课程', status: 'unlisted', data: { isPublic: false } },
    { id: 'deleted', title: '旧课程', status: 'archived' },
  ];
  const onAction = vi.fn();
  await act(async () => root.render(createElement(PlatformEntityList, { definition, items, onAction, actionBusy: null, redeemedCourseIds: new Set<string>() })));
  expect(host.textContent).toContain('已发布');
  expect(host.textContent).not.toMatch(/不公开|允许学员访问|恢复为草稿|Unlisted/);
  const buttons = [...host.querySelectorAll('button')].filter(button => button.textContent === '删除课程');
  expect(buttons).toHaveLength(1);
  await act(async () => buttons[0].click());
  expect(onAction).toHaveBeenCalledExactlyOnceWith('delete-course', 'listed', undefined);
});

it.each(['published', 'unlisted'])('requires confirmation to delete a %s course and offers no visibility or restore action', async status => {
  const course = { id: 'course-live', title: '现有课程', status, data: { isPublic: false, lessons: [] } };
  state.load.mockResolvedValue({ items: [course] });
  state.execute.mockImplementation(async () => {
    state.load.mockResolvedValue({ items: [{ ...course, status: 'archived' }] });
    return { course: { id: course.id, status: 'archived' } };
  });
  const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
  try {
    await renderInShell('instructor-course', { id: course.id });
    await act(async () => { await vi.dynamicImportSettled(); });
    expect(host.textContent).not.toMatch(/允许学员访问|不公开|仅凭链接/);
    expect(host.querySelector('.platform-authoring-state')?.textContent).toContain('已发布');
    await chooseEditorTab('课程资料');
    const remove = [...host.querySelectorAll('button')].find(button => button.textContent === '删除课程')!;
    await act(async () => remove.click());
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('已购或已兑换'));
    expect(state.execute).not.toHaveBeenCalled();
    await act(async () => remove.click());
    expect(state.execute).toHaveBeenCalledExactlyOnceWith(expect.anything(), {
      action: 'delete-course', resourceId: course.id, payload: {},
    });
    expect(host.textContent).toContain('新建课程。');
    expect(host.textContent).not.toMatch(/恢复为草稿|新增课时/);
    expect(host.querySelector('.platform-course-fields')).toBeNull();
  } finally { confirm.mockRestore(); }
});

it('renders the managed course as a standalone editor without a redundant entity overview', async () => {
  state.managedLessonMedia.mockResolvedValue({ accessUrl: '/video/example.mp4' });
  state.managedQuizzes.mockResolvedValue({ items: [] });
  state.load.mockResolvedValue({ items: [{ id: 'course-test', title: '正在编辑的课程', data: {
    titleZh: '正在编辑的课程', titleEn: 'Editing course', slug: 'editing-course', currency: 'CNY', lessons: [
      { id: 'lesson-1', titleZh: '第一课', titleEn: 'First lesson', ordinal: 1, hasVideo: true, status: 'published', accessScope: 'public', slug: 'first-lesson' },
      { id: 'lesson-2', titleZh: '第二课', titleEn: 'Second lesson', ordinal: 2, mediaId: null, status: 'draft', accessScope: 'entitled', slug: 'second-lesson' },
    ],
  } }] });
  await renderInShell('instructor-course', { id: 'course-test' });
  await act(async () => { await vi.dynamicImportSettled(); });
  const header = host.querySelector('.platform-instructor-course-editor-page .platform-route-header');
  expect(header?.querySelector('.back-home')?.getAttribute('aria-label')).toBe('返回讲师课程');
  expect(header?.querySelector('.back-home')?.getAttribute('href')).toBe('/platform/instructor/courses');
  expect(header?.querySelector('h1')?.classList.contains('sr-only')).toBe(true);
  expect(host.querySelector('.platform-instructor-course-toolbar h2')?.textContent).toBe('正在编辑的课程');
  expect(host.querySelector('.platform-course-editor-heading')?.textContent).toContain('课时与测验');
  const manager = host.querySelector('.platform-instructor-lesson-manager')!;
  expect(host.querySelector('.platform-instructor-course-info')).toBeNull();
  expect(manager.querySelector('.platform-course-editor-heading a')).toBeNull();
  expect(manager.textContent).not.toContain('新增课时');
  expect(manager.querySelector('form')).toBeNull();
  const lessonRows = [...manager.querySelectorAll('.platform-instructor-lesson-row')];
  expect(lessonRows).toHaveLength(2);
  expect(lessonRows[0].textContent).toContain('已发布');
  expect(lessonRows[0].querySelector('.platform-instructor-lesson-title small')?.textContent).toContain('视频课时');
  expect(lessonRows[1].querySelector('.platform-instructor-lesson-title small')?.textContent).toContain('图文课时');
  expect(state.managedQuizzes).not.toHaveBeenCalled();
  expect(lessonRows[0].querySelector('a')?.getAttribute('href')).toBe('/platform/instructor/courses/course-test/lessons/lesson-1/edit');
  expect(lessonRows[1].querySelector('a')?.getAttribute('href')).toBe('/platform/instructor/courses/course-test/lessons/lesson-2/edit');
  await renderInShell('instructor-lesson-edit', { id: 'course-test', lessonId: 'lesson-1' });
  await act(async () => { await vi.dynamicImportSettled(); });
  const panel = host.querySelector('.platform-instructor-lesson-editor')!;
  expect(panel.querySelector('form')?.textContent).toContain('视频讲义（选填）');
  expect(panel.querySelector('video')).not.toBeNull();
  expect(host.querySelector('h1')?.textContent).toBe('第一课');
  expect(host.querySelector('.back-home')?.getAttribute('href')).toBe('/platform/instructor/courses/course-test');
  const reviewButtons = () => panel.querySelectorAll('button[value="publish"]');
  expect(reviewButtons()).toHaveLength(0);
  await fillCourseField('标题', '第一课修订');
  expect(reviewButtons()).toHaveLength(1);
  await fillCourseField('标题', '第一课');
  expect(reviewButtons()).toHaveLength(0);
  const newQuiz = [...panel.querySelectorAll('button')].find(button => button.textContent === '新建测验')!;
  await act(async () => newQuiz.click());
  expect(panel.querySelector('dialog[open] form')).not.toBeNull();
  expect(reviewButtons()).toHaveLength(0);
  await fillCourseField('标题', '课后练习', 1);
  expect(reviewButtons()).toHaveLength(0);
  const addQuestion = [...panel.querySelectorAll('button')].find(button => button.textContent === '添加一项')!;
  await act(async () => addQuestion.click());
  expect(reviewButtons()).toHaveLength(1);
  expect(reviewButtons()[0].textContent).toBe('发布测验');
  await act(async () => [...panel.querySelectorAll('button')].find(button => button.textContent === '取消新建')!.click());
  expect(reviewButtons()).toHaveLength(0);
  expect(host.querySelector('.platform-instructor-lesson-list')).toBeNull();
  expect(state.managedQuizzes).toHaveBeenCalledTimes(1);
  expect(state.managedQuizzes).toHaveBeenCalledWith(expect.objectContaining({ lessonId: 'lesson-1' }));
  await renderInShell('instructor-course', { id: 'course-test' });
  await chooseEditorTab('课程资料');
  expect(host.querySelector('.platform-instructor-lesson-manager')).toBeNull();
  const courseInfo = host.querySelector('.platform-instructor-course-info')!;
  expect([...courseInfo.querySelectorAll('input')].some(input => input.value === '正在编辑的课程')).toBe(true);
  expect(courseInfo.textContent).not.toContain('归档课程');
  expect(courseInfo.textContent).not.toContain('课程链接标识');
  expect(state.execute).not.toHaveBeenCalled();
});

it('offers the first lesson from the managed course when it has no lessons', async () => {
  state.load.mockResolvedValue({ items: [{ id: 'empty-course', title: '空课程', data: { titleZh: '空课程', titleEn: 'Empty course', lessons: [] } }] });
  await renderInShell('instructor-course', { id: 'empty-course' });
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(host.querySelector('.platform-instructor-lesson-manager')).toBeNull();
  expect(host.querySelector('a[href="/platform/instructor/courses/empty-course/lessons/new"]')?.textContent).toBe('新增课时');
  await chooseEditorTab('课程资料');
  expect(host.querySelector('.platform-instructor-course-info form')).not.toBeNull();
});

it('opens legacy course fragments and keeps later editor tab selections', async () => {
  const previousUrl = window.location.href;
  const coursePath = '/platform/instructor/courses/old-course-link';
  state.load.mockResolvedValue({ items: [{ id: 'old-course-link', title: '旧课程', data: { titleZh: '旧课程' } }] });
  window.history.replaceState({}, '', `${coursePath}#course-publication-review`);
  try {
    await renderInShell('instructor-course', { id: 'old-course-link' });
    await act(async () => { await vi.dynamicImportSettled(); });
    expect(host.querySelector('.platform-instructor-course-info')).not.toBeNull();
    await chooseEditorTab('课时目录');
    expect(host.querySelector('.platform-instructor-course-info')).toBeNull();

    await act(async () => {
      window.history.replaceState({}, '', `${coursePath}#course-publication-settings`);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(host.querySelector('.platform-instructor-course-info')).not.toBeNull();
  } finally {
    window.history.replaceState({}, '', previousUrl);
  }
});

it('opens a quiz from a legacy notification without letting obsolete reviews block edits', async () => {
  const oldUrl = window.location.href;
  const scroll = vi.fn();
  const previousScroll = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView');
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { value: scroll, configurable: true });
  const courseId = 'feedback-course';
  const lessonId = 'target-lesson';
  const quizId = 'target-quiz';
  const coursePath = `/platform/instructor/courses/${courseId}`;
  const quizLink = `${coursePath}?lesson=${lessonId}&quiz=${quizId}`;
  const feedback = '请调整第二个选项。';
  const course = {
    id: courseId, title: '通知测试课程', status: 'published', data: {
      titleZh: '通知测试课程', reviewId: 'course-review', reviewStatus: 'pending',
      lessons: [
        { id: 'other-lesson', titleZh: '其他课时', status: 'published' },
        { id: lessonId, titleZh: '目标课时', status: 'published' },
      ],
      contentReviewHistory: [{ id: 'quiz-review', lessonId, quizId, titleZh: '上次提交的测验', status: 'rejected', note: feedback,
        submittedAt: '2026-12-11T04:00:00.000Z', decidedAt: '2026-12-11T05:00:00.000Z', link: quizLink }],
    },
  };
  state.load.mockResolvedValue({ items: [course] });
  state.managedQuizzes.mockResolvedValue({ items: [{
    id: quizId, title: '上次提交的测验', status: 'published', data: {
      titleZh: '上次提交的测验', reviewId: 'quiz-review', reviewStatus: 'rejected', reviewNote: feedback,
    },
  }] });
  window.history.replaceState({}, '', quizLink);
  try {
    await renderInShell('instructor-course', { id: courseId });
    await act(async () => { await vi.dynamicImportSettled(); });
    const editPath = `${coursePath}/lessons/${lessonId}/edit?quiz=${quizId}`;
    expect(state.replace).toHaveBeenCalledWith('/zh' + editPath);
    window.history.replaceState({}, '', editPath);
    await renderInShell('instructor-lesson-edit', { id: courseId, lessonId });
    await act(async () => { await vi.dynamicImportSettled(); });
    const target = host.querySelector(`#quiz-${quizId}`);
    expect(target?.textContent).not.toContain(feedback);
    expect(target?.textContent).not.toContain('审核');
    const quizForm = host.querySelector<HTMLFormElement>(`#quiz-${quizId} form`);
    expect([...quizForm!.querySelectorAll('input')].map(input => input.value)).toContain('上次提交的测验');
    expect(host.querySelector('#lesson-other-lesson')).toBeNull();
    expect(scroll).toHaveBeenCalled();
    window.history.replaceState({}, '', coursePath + '?tab=history');
    await renderInShell('instructor-course', { id: courseId });
    expect(host.textContent).not.toContain('审核记录');
    expect(host.querySelector('.platform-instructor-lesson-manager')).not.toBeNull();
  } finally {
    window.history.replaceState({}, '', oldUrl);
    if (previousScroll) Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', previousScroll);
    else Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
  }
});

it('offers publication only while course details differ from the live version', async () => {
  state.load.mockResolvedValue({ items: [{ id: 'unchanged', title: '已通过课程', status: 'published', data: {
    titleZh: '已通过课程', titleEn: 'Approved course', summaryZh: '原摘要', currency: 'CNY', enrollmentMode: 'free',
    presentation: {}, lessons: [],
  } }] });
  await renderInShell('instructor-course', { id: 'unchanged' });
  await chooseEditorTab('课程资料');
  const form = host.querySelector<HTMLFormElement>('.platform-course-fields')!;
  const review = () => form.querySelector('button[value="publish"]');
  expect(review()).toBeNull();
  expect(form.textContent).toContain('与已发布版本一致');
  await fillCourseField('课程摘要', '新摘要');
  expect(review()).not.toBeNull();
  await fillCourseField('课程摘要', '原摘要');
  expect(review()).toBeNull();
  expect(state.execute).not.toHaveBeenCalled();
});

it('treats legacy link-only courses as published and submits only real edits', async () => {
  state.load.mockResolvedValue({ items: [{ id: 'old-link-course', title: '链接课程', status: 'unlisted', data: {
    isPublic: true, titleZh: '链接课程', titleEn: 'Link course', currency: 'CNY', enrollmentMode: 'free', lessons: [],
  } }] });
  state.execute.mockResolvedValue({ course: { id: 'old-link-course', status: 'published' } });
  await renderInShell('instructor-course', { id: 'old-link-course' });
  await chooseEditorTab('课程资料');
  const form = host.querySelector<HTMLFormElement>('.platform-course-fields')!;
  expect(form.querySelector('[value="publish"]')).toBeNull();
  expect(form.textContent).not.toContain('在公开目录列出');
  await fillCourseField('课程摘要', '修改后摘要');
  const submitter = form.querySelector<HTMLButtonElement>('[value="publish"]')!;
  expect(submitter).not.toBeNull();
  await act(async () => form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter })));
  expect(state.execute.mock.calls[0][1].payload).toMatchObject({ status: 'published', summaryZh: '修改后摘要' });
  expect(state.execute.mock.calls[0][1].payload).not.toHaveProperty('draftPublicationTarget');
});

it('publishes a course with the default public target without a separate visibility choice', async () => {
  state.load.mockResolvedValue({ items: [{ id: 'course-publish', title: '课程', status: 'draft', data: {
    titleZh: '课程', titleEn: 'Course', slug: 'course-publish', enrollmentMode: 'free', currency: 'CNY', lessons: [],
  } }] });
  state.execute.mockResolvedValue({ course: { id: 'course-publish' } });
  await renderInShell('instructor-course', { id: 'course-publish' });
  await act(async () => { await vi.dynamicImportSettled(); });
  await chooseEditorTab('课程资料');
  const form = host.querySelector<HTMLFormElement>('.platform-course-fields')!;
  expect(form.querySelectorAll('details')).toHaveLength(0);
  expect([...form.querySelectorAll('section.platform-course-field-group > h3')].map(heading => heading.textContent))
    .toEqual(['教学标签', '报名与定价']);
  expect(form.querySelectorAll('input[type=file]')).toHaveLength(1);
  expect(form.querySelector('[role="radiogroup"][aria-label="币种"]')).toBeNull();
  expect(form.querySelectorAll('input[type="number"]')).toHaveLength(0);
  expect(form.querySelector('[role="radiogroup"][aria-label="发布方式"]')).toBeNull();
  const draft = [...form.querySelectorAll<HTMLButtonElement>('button[type="submit"]')].find(button => button.textContent === '保存草稿')!;
  const review = form.querySelector<HTMLButtonElement>('button[value="publish"]')!;
  expect(review.textContent).toBe('发布课程');
  await fillCourseField('课程摘要', '保留还没单独保存的修改');
  const submit = (submitter: HTMLButtonElement) => act(async () => {
    form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter }));
  });
  await submit(draft);
  expect(state.execute.mock.calls[0][1].payload.status).toBe('draft');
  expect(state.execute.mock.calls[0][1].payload).not.toHaveProperty('slug');
  await fillCourseField('课程摘要', '直接发布的摘要');
  await submit(review);
  expect(state.execute.mock.calls[1][1].payload).toMatchObject({ status: 'published', summaryZh: '直接发布的摘要' });
  expect(state.execute.mock.calls[1][1].payload).not.toHaveProperty('slug');
});

it('edits a single summary in the interface language without rewriting legacy copy', async () => {
  state.locale = 'en';
  state.load.mockResolvedValue({ items: [{ id: 'legacy-course', title: 'Course', status: 'draft', data: {
    presentation: { tags: ['puzzle:333', 'puzzle:sq1', 'level:beginner', 'topic:practice', 'custom'] },
    slug: 'legacy-course', titleZh: '中文课名', titleEn: 'Course', descriptionEn: 'Older English description',
    descriptionZh: '旧中文说明', summaryZh: '', summaryEn: '', enrollmentMode: 'free', currency: 'CNY', lessons: [],
  } }] });
  state.execute.mockResolvedValue({ course: { id: 'legacy-course' } });
  await renderInShell('instructor-course', { id: 'legacy-course' });
  await act(async () => { await vi.dynamicImportSettled(); });
  await chooseEditorTab('Course details');
  const form = host.querySelector<HTMLFormElement>('.platform-course-fields')!;
  expect(form.querySelectorAll('input[name^="title"]')).toHaveLength(1);
  expect(form.querySelectorAll('textarea[name^="summary"]')).toHaveLength(1);
  expect(form.querySelector<HTMLTextAreaElement>('textarea[name="summaryEn"]')?.value).toBe('Older English description');
  await fillCourseField('Course summary', 'One updated summary');
  await act(async () => {
    const submitter = form.querySelector<HTMLButtonElement>('button[value="publish"]')!;
    form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter }));
  });
  const payload = state.execute.mock.calls[0][1].payload;
  expect(payload.presentation.tags).toEqual(['puzzle:333', 'puzzle:sq1', 'level:beginner', 'topic:practice', 'custom']);
  expect(payload).toMatchObject({ titleZh: '中文课名', titleEn: 'Course', summaryEn: 'One updated summary' });
  expect(payload).not.toHaveProperty('summaryZh');
  expect(payload).not.toHaveProperty('descriptionZh');
  expect(payload).not.toHaveProperty('descriptionEn');
});

it('renders the public course summary before legacy descriptions in either language', async () => {
  const { PlatformCourseSummary } = await import('@/components/platform/PlatformCourseSummary');
  const entity = { id: 'course', title: '课程', summary: '旧版摘要回退', data: {
    summaryZh: '一份正式摘要', descriptionZh: '旧中文说明', descriptionEn: 'Legacy English description',
  } };
  for (const lang of ['zh', 'en'] as const) {
    state.locale = lang;
    await act(async () => root.render(createElement(PlatformCourseSummary, { entity })));
    expect(host.textContent).toBe('一份正式摘要');
  }
  await act(async () => root.render(createElement(PlatformCourseSummary, {
    entity: { ...entity, data: { descriptionEn: 'Legacy English description' } },
  })));
  expect(host.textContent).toBe('Legacy English description');
});

it('links from stage recommendations to the full public catalog', async () => {
  const { StageCourses } = await import('@/components/platform/home/HomeExplore');
  await act(async () => root.render(createElement(StageCourses, { ownedCourses: new Map(),
    courses: [{ id: 'beginner', title: '入门', status: 'published', data: { presentation: { tags: ['topic:beginner'] } } }],
  })));
  expect(host.querySelector('.study-heading a')?.getAttribute('href')).toBe('/platform/courses');
});

it('creates and directly publishes a free course without first creating a draft', async () => {
  state.load.mockResolvedValue({ items: [] });
  state.execute.mockResolvedValue({ course: { id: 'new-free', status: 'published' } });
  await render('instructor-courses');
  await openCourseCreate();
  await fillCourseField('课程名称', '直接发布');
  const submitter = host.querySelector<HTMLButtonElement>('.platform-course-create button[value="publish"]')!;
  expect(submitter.disabled).toBe(false);
  await act(async () => submitter.form!.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter })));
  expect(state.execute.mock.calls[0][1]).toMatchObject({ action: 'save-instructor-course', payload: { status: 'published' } });
  expect(host.querySelector('.platform-course-created')?.textContent).toContain('已发布');
});

it('removes the course review filter even for legacy list URLs', async () => {
  state.admin = true;
  const previous = window.location.href;
  window.history.replaceState({}, '', '/platform/admin/courses?pending=1&reviewOnly=1');
  try {
    state.load.mockResolvedValue({ items: [{ id: 'course', title: '课程', status: 'draft' }] });
    await render('admin-courses');
    expect(host.textContent).not.toMatch(/仅看待审核|待审课程|课程审核/);
    const options = state.load.mock.calls.at(-1)![1];
    expect(options.pendingOnly).toBe(false);
    expect(options).not.toHaveProperty('reviewOnly');
  } finally { window.history.replaceState({}, '', previous); }
});

it('manages course listing and learner reviews without approval actions', async () => {
  const { PlatformAdminCourseManager } = await import('@/components/platform/PlatformCourseManager');
  const definition = PLATFORM_ROUTES.find(route => route.id === 'admin-course')!;
  const runAction = vi.fn().mockResolvedValue({});
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
  const renderCourse = (isPublic: boolean) => act(async () => root.render(createElement(PlatformAdminCourseManager, {
    definition, params: { id: 'course' }, busy: null, runAction,
    entity: { id: 'course', title: '三阶课程', status: 'published', data: {
      isPublic, reviewStatus: 'pending', reviewId: 'legacy',
      lessons: [{ id: 'draft', titleZh: '草稿课时', status: 'draft' }, { id: 'lesson', titleZh: '正式课时', status: 'published' }],
      reviewsForModeration: [{ id: 'review', authorName: '学员', rating: 4, body: '评价正文', status: 'published' },
        { id: 'hidden', rating: 3, status: 'hidden', moderationNote: '已处理的原因' }],
    } },
  })));
  try {
    await renderCourse(true);
    expect(host.textContent).not.toMatch(/待审|审核|通过|退回|草稿课时/);
    expect(host.textContent).toContain('正式课时');
    expect(host.textContent).toContain('评价正文');
    expect(host.textContent).toContain('已处理的原因');
    const click = async (label: string) => act(async () => [...host.querySelectorAll('button')].find(el => el.textContent === label)!.click());
    await click('下架课程');
    expect(runAction).toHaveBeenLastCalledWith('admin-save', 'course', { isPublic: false });
    await renderCourse(false);
    await click('重新上架');
    expect(runAction).toHaveBeenLastCalledWith('admin-save', 'course', { isPublic: true });
    expect(host.querySelector('textarea')).toBeNull();
    await click('隐藏评价');
    const note = host.querySelector<HTMLTextAreaElement>('dialog[open] textarea')!;
    expect(host.querySelector<HTMLButtonElement>('button[type=submit]')?.disabled).toBe(true);
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(note, '  垃圾广告  ');
      note.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(host.querySelector<HTMLButtonElement>('button[type=submit]')?.disabled).toBe(false);
    await act(async () => note.form!.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true })));
    expect(runAction).toHaveBeenLastCalledWith('hide-course-review', 'course', { reviewId: 'review', note: '垃圾广告' });
  } finally { confirm.mockRestore(); }
});

it('derives all course filters from one teaching tag and leaves access in the lesson forms', async () => {
  state.load.mockResolvedValue({ items: [{ id: 'trial-course', title: '课程', data: { titleZh: '课程', titleEn: 'Course', slug: 'trial-course', status: 'published', baseAmountMinor: 100, currency: 'CNY', enrollmentMode: 'purchase', presentation: { level: 'beginner', tags: ['puzzle:444', 'topic:beginner', 'level:beginner', 'custom'] }, lessons: [
    { id: 'intro', slug: 'intro-1', titleZh: '引言', accessScope: 'public', status: 'published' },
    { id: 'first', slug: 'lesson-1', titleZh: '第一课', accessScope: 'entitled', status: 'published' },
    { id: 'second', slug: 'lesson-2', titleZh: '第二课', accessScope: 'public', status: 'published' },
    { id: 'archived', titleZh: '已归档课时', accessScope: 'entitled', status: 'archived' },
  ] } }] });
  state.execute.mockResolvedValue({ course: { id: 'trial-course' } });
  await renderInShell('instructor-course', { id: 'trial-course' });
  await act(async () => { await vi.dynamicImportSettled(); });
  await chooseEditorTab('课程资料');
  expect(host.querySelector('.platform-course-trial-settings')).toBeNull();
  expect(teachingTagTrigger().textContent).toContain('四阶');
  await chooseTeachingTag('三阶', '基础 F2L');
  expect(state.execute).not.toHaveBeenCalled();
  await act(async () => host.querySelector('.platform-instructor-course-info form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
  expect(state.execute.mock.calls[0][1]).toMatchObject({
    action: 'save-instructor-course', resourceId: 'trial-course', payload: { presentation: { level: 'beginner' } },
  });
  expect([...state.execute.mock.calls[0][1].payload.presentation.tags].sort())
    .toEqual(['custom', 'level:intermediate', 'puzzle:333', 'skill:f2l', 'topic:practice']);
});

it('keeps the staged video while creating a course in the shared dialog', async () => {
  state.load.mockImplementation(async (resource: string) => ({
    items: resource === 'instructor-application' ? [{ id: 'author', title: 'Instructor', data: { instructorStatus: 'active' } }] : [],
  }));
  state.execute.mockImplementation(async (_definition, input) => input.action === 'save-instructor-course'
    ? { course: { id: 'course-for-video' } } : { lesson: { id: 'video-lesson', status: 'published' } });
  state.createUpload.mockResolvedValue({ id: 'upload-fixture', nodeId: 'node-fixture', receivedBytes: 0, chunkBytes: 4 });
  state.chunk.mockResolvedValue({ offset: 4, complete: true, nodeId: 'node-fixture' });
  await renderInShell('instructor-video-new');
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(host.querySelector('.platform-authoring-header h1')?.textContent).toBe('发布视频');
  expect(host.querySelector('.platform-video-course')).toBeNull();
  const input = host.querySelector<HTMLInputElement>('.platform-lesson-upload input[type=file]')!;
  await act(async () => {
    Object.defineProperty(input, 'files', { configurable: true, value: [new File(['mock'], 'lesson.mp4', { type: 'video/mp4' })] });
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  expect(state.createUpload).not.toHaveBeenCalled();
  expect(state.load).toHaveBeenCalledWith('instructor-courses', expect.objectContaining({ page: 1 }));
  const click = (label: string) => act(async () => [...host.querySelectorAll<HTMLButtonElement>('button')]
    .find(button => button.textContent?.trim() === label)!.click());
  await fillCourseField('课时标题（必填）', '第一段示范');
  await openCourseCreate('.platform-video-course button[aria-haspopup="dialog"]');
  expect(host.querySelector('dialog.platform-course-create-dialog[open] h2')?.textContent).toBe('创建课程');
  await fillCourseField('课程名称', '魔方入门');
  await chooseTeachingTag('三阶', '独立复原');
  await click('购买');
  await fillCourseField('基础价格（元）', '20');
  expect(host.querySelector('.platform-course-create button[type=submit]')?.textContent).toBe('创建并选中课程');
  await submitCourse();
  expect(state.replace).not.toHaveBeenCalled();
  expect(state.execute.mock.calls[0][1]).toMatchObject({ action: 'save-instructor-course', payload: {
    titleZh: '魔方入门', presentation: { tags: ['puzzle:333', 'skill:solve', 'topic:beginner', 'level:beginner'] }, enrollmentMode: 'purchase', baseAmountMinor: 2000, status: 'draft',
  } });
  expect(state.createUpload).toHaveBeenCalledOnce();
  expect(host.querySelector('dialog.platform-course-create-dialog')).toBeNull();
  await click('发布课时');
  expect(state.execute.mock.calls[1][1]).toMatchObject({
    action: 'save-course-lesson', resourceId: 'course-for-video', payload: { titleZh: '第一段示范', status: 'published', driveVideo: 'node-fixture' },
  });
  expect(host.querySelector('[role="status"]')?.textContent).toContain('课程和课时已发布。');
  expect(host.textContent).not.toMatch(/审核|送审/);
  expect(host.querySelector('.platform-lesson-create a')?.getAttribute('href')).toBe('/platform/instructor/courses/course-for-video');
  expect(state.replace).not.toHaveBeenCalled();
});

it('uploads a video before submitting an independent lesson and keeps its course scope', async () => {
  const key = 'cuberoot:platform:lesson-create:v1:1:course-upload-test';
  localStorage.setItem(key, JSON.stringify({ slug: 'lesson-draft', ordinal: 1, accessScope: 'public', titleZh: '', titleEn: '', bodyZh: '', bodyEn: '', mode: 'video' }));
  state.load.mockResolvedValue({ items: [{ id: 'course-upload-test', title: '测试课程', status: 'draft', data: { isPublic: false, enrollmentMode: 'purchase', lessons: [{ ordinal: 2 }, { ordinal: 9 }, { ordinal: 4 }] } }] });
  state.createUpload.mockResolvedValue({ id: 'upload-fixture', nodeId: 'node-fixture', receivedBytes: 0, chunkBytes: 4 });
  state.chunk.mockResolvedValue({ offset: 4, complete: true, nodeId: 'node-fixture' });
  state.execute.mockResolvedValue({ lesson: { id: 'new-lesson', status: 'published' } });
  await renderInShell('instructor-lesson-new', { id: 'course-upload-test' });
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(host.querySelector('.back-home')?.getAttribute('aria-label')).toBe('返回课程管理');
  expect(host.querySelector('.back-home')?.getAttribute('href')).toBe('/platform/instructor/courses/course-upload-test');
  expect(host.querySelector('.platform-lesson-create label.platform-create-title span')?.textContent).toBe('课时标题（必填）');
  expect(host.querySelector('details.platform-create-options')?.hasAttribute('open')).toBe(false);
  expect(host.querySelector('.platform-lesson-create-details select')).toBeNull();
  expect(host.querySelector('.platform-lesson-create-details button[data-selected]')?.textContent).toBe('试看课');
  expect(host.querySelector('.platform-lesson-create-details input[type=number]')).toBeNull();
  expect(host.querySelectorAll('.platform-lesson-create input:not([type=file])')).toHaveLength(1);
  expect(host.querySelectorAll('.platform-lesson-create textarea')).toHaveLength(1);
  const publish = [...host.querySelectorAll('button')].find(button => button.textContent === '发布课时')!;
  expect(publish.disabled).toBe(true);
  const input = host.querySelector<HTMLInputElement>('input[type=file]')!;
  await act(async () => {
    Object.defineProperty(input, 'files', { configurable: true, value: [new File(['mock'], 'lesson.mp4', { type: 'video/mp4', lastModified: 1 })] });
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  expect(state.createUpload).toHaveBeenCalledWith(expect.objectContaining({ size: 4, type: 'video/mp4' }), null, expect.any(AbortSignal), expect.any(Object));
  expect(state.chunk).toHaveBeenCalledWith('upload-fixture', 0, expect.any(Blob), expect.any(AbortSignal), expect.any(Function), expect.any(Object));
  expect(publish.disabled).toBe(false);
  expect(state.execute).not.toHaveBeenCalled();
  expect(host.querySelector<HTMLInputElement>('.platform-create-title input')?.value).toBe('lesson');
  await fillCourseField('课时标题（必填）', '新课时');
  await act(async () => host.querySelector<HTMLElement>('details.platform-create-options > summary')!.click());
  await fillCourseField('课时内容（选填）', '**讲义**');
  expect(JSON.parse(localStorage.getItem(key)!).titleZh).toBe('新课时');
  await act(async () => publish.click());
  expect(state.execute).toHaveBeenCalledWith(expect.objectContaining({ id: 'instructor-lesson-new' }), expect.objectContaining({ action: 'save-course-lesson', resourceId: 'course-upload-test', payload: expect.objectContaining({ titleZh: '新课时', titleEn: '新课时', ordinal: 10, appendToCourse: true, driveVideo: 'node-fixture', status: 'published' }) }));
  expect(state.execute.mock.calls.at(-1)?.[1].payload).toMatchObject({ accessScope: 'public', bodyZh: { markdown: '**讲义**' } });
  expect(host.querySelector('.platform-lesson-create [role="status"]')?.textContent).toBe('课程和课时已发布。');
  expect(host.textContent).not.toMatch(/审核|送审/);
  expect(host.textContent).not.toMatch(/课程资料尚未送审|允许学员访问/);
  expect(host.querySelector('.platform-lesson-create a')?.getAttribute('href')).toBe('/platform/instructor/courses/course-upload-test');
  expect(state.replace).not.toHaveBeenCalled();
  expect(localStorage.getItem(key)).toBeNull();
  const next = [...host.querySelectorAll('button')].find(button => button.textContent === '添加下一节')!;
  await act(async () => next.click());
  expect(host.querySelector<HTMLInputElement>('.platform-create-title input')?.value).toBe('');
  expect(host.querySelector('.platform-lesson-create-details button[data-selected]')?.textContent).toBe('权益课');
  expect(host.querySelector('.platform-lesson-dropzone')).not.toBeNull();
  expect(state.execute).toHaveBeenCalledOnce();
});

it('saves a published lesson edit as a working draft and submits a reopened draft explicitly', async () => {
  const { DomainForm } = await import('@/components/platform/PlatformForm');
  const { LESSON_EDIT_FIELDS } = await import('@/components/platform/PlatformFormDefinitions');
  const definition = PLATFORM_ROUTES.find(route => route.id === 'instructor-course')!;
  const runAction = vi.fn().mockResolvedValue({});
  const fields = LESSON_EDIT_FIELDS.filter(field => field.key === 'titleZh' || field.key === 'titleEn');
  const live = { titleZh: '原课时', titleEn: 'Published lesson' };
  const renderLesson = async (data: Record<string, unknown>) => act(async () => root.render(createElement(DomainForm, {
    definition, busy: null, runAction, resourceId: 'course',
    entity: { id: 'lesson', status: 'published', title: '课时', data },
    spec: { action: 'save-course-lesson', title: { zh: '编辑课时', en: 'Edit lesson' }, fields, payloadBase: { lessonId: 'lesson' } },
  })));
  const draft = () => host.querySelector<HTMLButtonElement>('button[type="submit"]:not([value])')!;
  const publish = () => host.querySelector<HTMLButtonElement>('button[value="publish"]');
  const submit = (submitter: HTMLButtonElement) => act(async () => {
    host.querySelector('form')!.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter }));
  });
  await renderLesson(live);
  expect(draft().textContent).toBe('保存草稿');
  expect(draft().disabled).toBe(true);
  expect(publish()).toBeNull();
  await fillCourseField('标题', '课时草稿');
  expect(draft().disabled).toBe(false);
  await submit(draft());
  expect(runAction).toHaveBeenNthCalledWith(1, 'save-course-lesson', 'course', expect.objectContaining({
    lessonId: 'lesson', titleZh: '课时草稿', status: 'working_draft',
  }));
  await renderLesson({ ...live, titleZh: '课时草稿', editStatus: 'draft' });
  expect(draft().disabled).toBe(true);
  await submit(publish()!);
  expect(runAction).toHaveBeenNthCalledWith(2, 'save-course-lesson', 'course', expect.objectContaining({
    lessonId: 'lesson', titleZh: '课时草稿', status: 'published',
  }));
});

it('requires a real change before a published quiz can be updated', async () => {
  const { DomainForm } = await import('@/components/platform/PlatformForm');
  const { QUIZ_FIELDS } = await import('@/components/platform/PlatformFormDefinitions');
  const definition = PLATFORM_ROUTES.find(route => route.id === 'instructor-course')!;
  const runAction = vi.fn();
  await act(async () => root.render(createElement(DomainForm, {
    definition, busy: null, runAction, resourceId: 'course',
    entity: { id: 'quiz', status: 'published', title: '配色测验', data: {
      titleZh: '配色测验', titleEn: 'Color quiz', revision: 2, currentRevision: 2, passingScoreBps: 6000,
      questions: [{ type: 'boolean', promptZh: '白色和黄色相对吗？', promptEn: '', choices: [], answerKey: true, explanation: '', points: 1 }],
    } },
    spec: { action: 'save-course-quiz', title: { zh: '编辑测验', en: 'Edit quiz' },
      fields: QUIZ_FIELDS.filter(field => field.key !== 'slug' && field.key !== 'status'), payloadBase: { lessonId: 'lesson', quizId: 'quiz' } },
  })));
  const review = () => host.querySelector('button[value="publish"]');
  expect(review()).toBeNull();
  await fillCourseField('分值', '2');
  expect(review()).not.toBeNull();
  await fillCourseField('分值', '1');
  expect(review()).toBeNull();
  expect(runAction).not.toHaveBeenCalled();
});

it('publishes news from one title and one article field while satisfying the existing API contract', async () => {
  const { DomainForm } = await import('@/components/platform/PlatformForm');
  const { ADMIN_FORMS } = await import('@/components/platform/PlatformFormDefinitions');
  const definition = PLATFORM_ROUTES.find(route => route.id === 'admin-news-new')!;
  const runAction = vi.fn().mockResolvedValue({});
  await act(async () => root.render(createElement(DomainForm, {
    definition, spec: ADMIN_FORMS[definition.id], busy: null, runAction,
  })));
  const labels = [...host.querySelectorAll('label > span')].map(label => label.textContent);
  expect(labels.filter(label => label === '标题' || label === '正文' || label === '摘要')).toEqual(['摘要', '标题', '正文']);
  expect(labels.every(label => !label?.startsWith('中文') && !label?.startsWith('英文'))).toBe(true);
  await fillCourseField('Slug', 'news-fixture');
  await fillCourseField('标题', '比赛资讯');
  await fillCourseField('正文', '活动报道');
  await act(async () => host.querySelector('form')!.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true })));
  expect(runAction).toHaveBeenCalledWith('admin-save', undefined, expect.objectContaining({
    titleZh: '比赛资讯', titleEn: '比赛资讯', bodyZh: { markdown: '活动报道' }, bodyEn: { markdown: '活动报道' },
  }));
});

it('requires the visible lesson title even when the draft has another stored title', async () => {
  const key = 'cuberoot:platform:lesson-create:v1:1:legacy-names';
  localStorage.setItem(key, JSON.stringify({
    slug: 'legacy-lesson', mode: 'text', titleZh: '原课时', titleEn: 'Earlier title', bodyZh: '', bodyEn: '',
  }));
  try {
    state.load.mockResolvedValue({ items: [{ id: 'legacy-names', title: '课程', data: { lessons: [] } }] });
    await renderInShell('instructor-lesson-new', { id: 'legacy-names' });
    await act(async () => { await vi.dynamicImportSettled(); });
    await fillCourseField('课时标题（必填）', '');
    const submit = [...host.querySelectorAll('button')].find(button => button.textContent === '发布课时')!;
    expect(submit.disabled).toBe(true);
    await act(async () => submit.click());
    expect(state.execute).not.toHaveBeenCalled();
  } finally {
    localStorage.removeItem(key);
  }
});

it('previews a saved video and handout for instructors and administrators without a review decision', async () => {
  const { PlatformLessonPreview } = await import('@/components/platform/PlatformLessonPreview');
  const lesson = { id: 'lesson', title: '课程', data: { mediaId: 'm1', bodyZh: { markdown: '视频讲义内容' } } };
  state.managedLessonMedia.mockResolvedValue({ accessUrl: '/video.mp4', posterUrl: '/cover.png' });
  for (const admin of [false, true]) {
    await act(async () => root.render(createElement(PlatformLessonPreview, { admin, courseId: 'course', lesson })));
    expect(state.managedLessonMedia).toHaveBeenLastCalledWith(admin ? 'admin' : 'instructor', 'course', 'lesson', expect.any(AbortSignal));
    expect(host.querySelector('.platform-lesson-preview-video video')).not.toBeNull();
    expect(host.textContent).toContain('视频讲义内容');
    expect(host.textContent).not.toMatch(/审核|退回/);
  }
});

it('combines the news query, real categories and sorting in the masthead', async () => {
  const id = 'news';
  state.user = null;
  state.load.mockImplementation(async (_resource, options) => ({
    categories: ['教学', '比赛'],
    items: options.query
      ? [{ id: 'item-1', title: '魔方比赛' }]
      : [{ id: 'item-1', title: '魔方比赛' }, { id: 'item-2', title: '教学内容' }],
  }));
  function Embedded() {
    const [binding, setBinding] = useState<PlatformSearchBinding | null>(null);
    return createElement('div', null, createElement(PlatformScopedSearch, { lang: 'zh', scope: id, binding }),
      createElement(PlatformNavigationContext, { value: true }, createElement(PlatformSearchContext, { value: { scope: id, routeId: id, bind: setBinding } },
        createElement(PlatformRouteView, { definition: PLATFORM_ROUTES.find(route => route.id === id)!, params }))));
  }
  await act(async () => root.render(createElement(Embedded)));
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(host.querySelector('.platform-toolbar')).toBeNull();
  expect(host.querySelector('.platform-scoped-search input')?.getAttribute('placeholder')).toBe('搜索资讯');
  await openFilters();
  expect(host.querySelector('.platform-filter-panel')?.getAttribute('aria-label')).toBe('筛选资讯');
  expect(host.querySelector('.platform-filter-panel')?.textContent).toContain('教学');
  expect(host.querySelector('.platform-filter-panel')?.textContent).toContain('比赛');
  await clickFilterButton('比赛');
  await clickFilterButton('标题');
  expect(state.load).toHaveBeenCalledTimes(1);
  await clickFilterButton('应用筛选');
  expect(state.load).toHaveBeenLastCalledWith(id, expect.objectContaining({ category: '比赛', sort: 'title', page: 1 }));
  expect(host.querySelector('.platform-filter-count')?.textContent).toBe('2');
  vi.useFakeTimers();
  try {
    const input = host.querySelector<HTMLInputElement>('.platform-scoped-search input')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '魔方');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => { await vi.advanceTimersByTimeAsync(300); });
    expect(state.load).toHaveBeenLastCalledWith(id, expect.objectContaining({ query: '魔方', category: '比赛', sort: 'title', page: 1 }));
    expect(host.textContent).not.toContain('教学内容');
    await openFilters();
    await clickFilterButton('重置');
    await clickFilterButton('应用筛选');
    expect(state.load).toHaveBeenLastCalledWith(id, expect.objectContaining({ query: '魔方', category: null, sort: 'updated', page: 1 }));
    expect(host.querySelector('.platform-filter-count')).toBeNull();
  } finally { vi.useRealTimers(); }
});

it('groups events, enriches competitions and applies inline filters across API pages', async () => {
  state.user = null;
  const event = (id: string, title: string, startsAt: string, endsAt: string, venue = {}, fromAmountMinor = 0) =>
    ({ id, title, data: { startsAt, endsAt, timezone: 'Asia/Shanghai', venue, fromAmountMinor } });
  const past = event('past', '往期线上赛', '2020-01-01T16:05:00Z', '2020-01-02T16:00:00Z', { online: true }, 1000);
  const upcoming = event('future', '魔方聚会', '2099-11-19T08:00:00Z', '2099-11-19T12:00:00Z', { online: true });
  state.load.mockImplementation(async (_resource, options) => ({
    items: options.page === 1 ? [past] : [upcoming],
    total: 2, page: options.page, pageSize: 1,
  }));
  state.competitions.mockResolvedValue({ competitions: [
    { id: past.id, organizationName: '魔方协会', supervisionMode: 'supervised', projects: ['333', '333', '222', '444', '555', '666'].map(project => ({ project })) },
    { id: upcoming.id, supervisionMode: 'offline', projects: [] },
    { id: 'unrelated', supervisionMode: 'offline', projects: [] },
  ] });
  state.competitionDetail.mockResolvedValue({ competition: { id: upcoming.id, offlineVenue: { city: '北京', address: '先锋场馆' } } });
  await render('events');
  expect(host.querySelector('.platform-catalog-header [role="status"]')?.textContent).toBe('共 2 场活动');
  await waitForCatalog(() => expect([...host.querySelectorAll('.platform-event-group-label')].map(node => node.textContent)).toEqual(['进行中与即将开始', '往期活动']));
  await vi.waitFor(async () => {
    await act(async () => { await vi.dynamicImportSettled(); });
    expect(host.querySelector('[data-event-state="ended"] .platform-event-organizer')?.textContent).toBe('主办方 魔方协会');
    expect(host.querySelector('[data-event-state="upcoming"] .platform-event-format')?.textContent).toBe('线下活动 北京 先锋场馆');
  }, { timeout: 2000 });
  expect(state.competitionDetail).toHaveBeenCalledExactlyOnceWith(upcoming.id);
  const pastCard = host.querySelector('[data-event-state="ended"]')!;
  expect(pastCard.querySelector('time')?.textContent).toBe('2020-01-02 00:05');
  expect(pastCard.querySelectorAll('time')).toHaveLength(1);
  expect(pastCard.querySelector('.platform-event-format')?.textContent).toBe('线上赛 视频监考');
  expect(pastCard.querySelectorAll('.platform-event-projects svg')).toHaveLength(4);
  expect(pastCard.querySelector('.platform-event-projects li:last-child')?.textContent).toBe('+1');
  expect(pastCard.querySelector('a')?.getAttribute('href')).toBe('/competitions/past#competition-results');

  await act(async () => host.querySelector<HTMLButtonElement>('button[aria-label="活动形式"]')!.click());
  await act(async () => [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')].find(option => option.textContent === '线下')!.click());
  expect(host.querySelector('.platform-catalog-header [role="status"]')?.textContent).toBe('找到 1 场活动');
  expect(host.querySelector('.platform-event-group-label')).toBeNull();
  expect(host.querySelector('.platform-event-card h2')?.textContent).toBe('魔方聚会');
  expect(host.querySelector('.platform-event-format')?.textContent).toBe('线下活动 北京 先锋场馆');

  const input = host.querySelector<HTMLInputElement>('input[aria-label="搜索活动名称或地点"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '先锋场馆');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(host.querySelector('.platform-event-card h2')?.textContent).toBe('魔方聚会');
  await act(async () => host.querySelector<HTMLButtonElement>('button[aria-label="活动状态"]')!.click());
  await act(async () => [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')].find(option => option.textContent === '已结束')!.click());
  expect(host.querySelector('.platform-catalog-header [role="status"]')?.textContent).toBe('找到 0 场活动');
  expect(host.textContent).toContain('没有匹配的活动');
  expect(state.load.mock.calls.map(([, options]) => options.page)).toEqual([1, 2]);
});

it.each(['events', 'news', 'paths', 'membership', 'leaderboard', 'teacher-apply'])('shows the page heading when there is no secondary navigation on %s', async id => {
  await renderInShell(id);
  expect(host.querySelector('h1')?.classList.contains('sr-only')).toBe(false);
  expect(host.querySelector('.platform-route-labels')).toBeNull();
  if (id === 'events') expect(host.querySelector('a[href="/competitions"]')).not.toBeNull();
  if (id === 'membership') expect(host.querySelector('.platform-route-header p')?.textContent).toContain('课程会员用于解锁课程');
});

it('preserves detail titles and visible headings when the corresponding workspace navigation is unavailable', async () => {
  state.admin = false;
  await renderInShell('admin-courses');
  expect(host.querySelector('h1')?.classList.contains('sr-only')).toBe(false);
  state.admin = true;
  await renderInShell('admin-courses');
  expect(host.querySelector('h1')?.classList.contains('sr-only')).toBe(true);
  state.load.mockResolvedValue({ items: [{ id: 'example', title: '实际活动名称', summary: '活动说明' }] });
  await renderInShell('event-detail', { id: 'example' });
  expect(host.querySelector('h1')?.textContent).toBe('实际活动名称');
  expect(host.querySelector('h1')?.classList.contains('sr-only')).toBe(false);
  expect(host.querySelector('.platform-route-labels')).toBeNull();
});

it.each(['course-section-introduction', 'course-section-trial', 'course-section-core', 'course-lesson'])('uses course detail as the classroom fallback on %s', async id => {
  state.load.mockImplementation(async (resource: string) => ({ items: resource === 'courses'
    ? [{ id: 'course-1', title: 'Cube course', data: { titleZh: '三阶入门课程', titleEn: 'Cube course', lessonAccess: [] } }]
    : [{ id: 'lesson-1', title: '十字' }] }));
  await renderInShell(id, { id: 'course-1', lessonId: 'lesson-1' });
  const heading = host.querySelector('.platform-course-classroom .platform-route-header h1');
  expect(heading?.textContent).toBe('三阶入门课程');
  expect(heading?.classList.contains('sr-only')).toBe(false);
  const back = host.querySelector('.platform-course-classroom .platform-route-header .back-home');
  expect(back?.getAttribute('aria-label')).toBe('返回课程详情');
  expect(back?.getAttribute('href')).toBe('/platform/courses/course-1');
});

it.each([
  ['teacher-apply', undefined, '申请审核中'],
  ['admin-applications', '张三', '张三'],
  ['admin-application', undefined, '未知申请人'],
] as const)('uses a human-readable application title on %s', async (id, applicantDisplayName, title) => {
  state.admin = id !== 'teacher-apply';
  const applicationId = '00000000-0000-4000-8000-000000000001';
  state.load.mockResolvedValue({ items: [{ id: applicationId, title: applicationId, status: 'pending', data: { applicantDisplayName } }] });
  await renderInShell(id, { id: applicationId });
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(host.textContent).toContain(title);
  expect(host.textContent).not.toContain(applicationId);
});

it('introduces instructor benefits before the independent application flow, including for guests', async () => {
  state.user=null;
  await renderInShell('teacher-apply');
  expect(host.querySelector('.platform-admission-benefit-grid')?.children).toHaveLength(4);
  expect(host.querySelector('.platform-admission-hero-copy a')?.getAttribute('href')).toBe('/account');
  expect(host.querySelector('form')).toBeNull();
  expect(state.load).not.toHaveBeenCalled();
  state.user={uid:1};
  await renderInShell('teacher-apply');
  await act(async()=>{await vi.dynamicImportSettled();});
  expect(host.querySelector('.platform-admission-hero-copy a')?.getAttribute('href')).toBe('/platform/teachers/apply/start');
  expect(host.querySelector('form')).toBeNull();
});

it('validates a single application, restores the account draft and preserves entries when submission fails', async () => {
  document.body.append(host);
  state.load.mockResolvedValue({ items: [], instructorHomepageDraft: true });
  state.execute.mockRejectedValueOnce(new Error('Connection interrupted')).mockResolvedValueOnce({ ok: true });
  localStorage.setItem('cuberoot:platform:instructor-apply:v1:u1', JSON.stringify({
    values: { specialties: '3×3\n三阶：速度提升' }, custom: '比赛心态',
  }));
  await render('teacher-apply-start');
  expect(host.querySelectorAll('.platform-application-form-section')).toHaveLength(3);
  expect(host.querySelector('form')?.noValidate).toBe(true);
  expect(host.querySelector('.platform-wizard-progress, .directory-editor-layout')).toBeNull();
  await submitApplication();
  expect(state.execute).not.toHaveBeenCalled();
  expect(host.querySelector('[data-application-field="publicName"]')?.getAttribute('aria-invalid')).toBe('true');
  await fillApplicationField('publicName', '测试讲师');
  expect(host.querySelector('[data-application-field="publicName"]')?.getAttribute('aria-invalid')).toBe('false');
  const meter = () => host.querySelector<HTMLProgressElement>('.platform-application-mobile-progress progress')!;
  expect(meter().max).toBe(6);
  expect(meter().value).toBe(2); // Name and specialties restored from the draft.
  await fillApplicationField('city', '上海');
  await clickApplicationButton('线上', 'button[role="radio"]');
  expect(host.querySelector('[data-application-field="city"]')).toBeNull();
  expect(meter().max).toBe(5);
  expect(meter().value).toBe(2);
  await clickApplicationButton('线上与线下', 'button[role="radio"]');
  expect(host.querySelector<HTMLInputElement>('[data-application-field="city"]')?.value).toBe('上海');
  const preview = () => host.querySelector('.platform-application-preview')!;
  expect(preview().textContent).toContain('测试讲师');
  expect(preview().textContent).toContain('上海');
  expect(specialtyOption('333')?.getAttribute('aria-pressed')).toBe('true');
  expect(host.querySelector('.platform-admission-specialties')?.textContent).toContain('三阶：速度提升');
  expect(host.querySelector('.platform-admission-specialties')?.textContent).toContain('比赛心态');
  await act(async () => specialtyOption('333')!.click());
  expect(specialtyOption('333')?.getAttribute('aria-pressed')).toBe('false');
  await act(async () => specialtyOption('333')!.click());
  await act(async () => host.querySelector<HTMLButtonElement>('button[aria-label="移除 三阶：速度提升"]')!.click());
  expect(preview().textContent).not.toContain('三阶：速度提升');
  await addSpecialtyPuzzle('枫叶');
  expect(host.querySelector('.platform-application-other-puzzles .pp-trigger')?.getAttribute('aria-label')).toBe('其他项目');
  expect(host.querySelector('[role="menuitemcheckbox"][aria-checked="true"] .pp-item-label')?.textContent).toBe('枫叶');
  expect(preview().textContent).toContain('枫叶');
  for (const id of ['222', '444', '555', '666', '777']) await act(async () => specialtyOption(id)!.click());
  expect(host.textContent).toContain('最多选择 8 个项目');
  expect(host.querySelector('.platform-admission-specialties')?.getAttribute('data-full')).toBe('true');
  await act(async () => specialtyOption('333oh')!.click());
  expect(specialtyOption('333oh')?.getAttribute('aria-pressed')).toBe('false');
  for (const id of ['222', '444', '555', '666', '777']) await act(async () => specialtyOption(id)!.click());
  await fillApplicationField('experience', '私密教学经历');
  await fillApplicationField('contact', 'demo@example.test');
  expect(host.textContent).toContain('草稿已自动保存');
  await render('teacher-apply');
  expect(host.querySelector('.platform-admission-start')?.textContent).toContain('继续填写申请');
  expect(host.textContent).not.toContain('私密教学经历');
  expect(host.querySelector('.platform-admission-intro img')).toBeNull();
  await render('teacher-apply-start');
  expect(host.querySelector('.platform-admission-specialties')?.textContent).toContain('比赛心态');
  expect(specialtyOption('333')?.getAttribute('aria-pressed')).toBe('true');
  await clickApplicationButton('线上', 'button[role="radio"]');
  expect(host.querySelector<HTMLButtonElement>('.platform-application-submit')?.disabled).toBe(true);
  await submitApplication();
  expect(state.execute).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(host.querySelector('[data-application-field="pledge"]'));
  await act(async () => host.querySelector<HTMLElement>('.platform-instructor-pledge summary')!.click());
  expect(host.querySelector('.platform-instructor-pledge[open]')?.textContent).toContain('著作权');
  await signPledge();
  expect(host.querySelector<HTMLButtonElement>('.platform-application-submit')?.disabled).toBe(false);
  await submitApplication();
  expect(state.execute).toHaveBeenCalledTimes(1);
  expect(state.replace).not.toHaveBeenCalled();
  expect(host.textContent).toContain('提交未完成，已填内容已保留');
  expect(host.textContent).toContain('比赛心态');
  await submitApplication();
  expect(state.execute).toHaveBeenCalledTimes(2);
  expect(state.execute).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'teacher-apply-start' }), {
    action: 'apply-instructor', resourceId: undefined, payload: {
      publicName: '测试讲师', publicNameEn: null, city: null, teachingMode: 'online',
      specialties: ['比赛心态', '三阶', '枫叶'], experience: '私密教学经历', achievements: null,
      contact: 'demo@example.test', profileDeferred: true, pledgeAccepted: true, pledgeVersion: PLATFORM_INSTRUCTOR_PLEDGE_VERSION,
    },
  });
  expect(localStorage.getItem('cuberoot:platform:instructor-apply:v1:u1')).toBeNull();
  expect(state.createDirectory).not.toHaveBeenCalled();
  expect(state.updateDirectory).not.toHaveBeenCalled();
  expect(state.replace).toHaveBeenCalledWith('/zh/platform/teachers/apply');
  host.remove();
});

it('uses one English name for the application and hides the duplicate when reopening it', async () => {
  state.locale = 'en';
  state.user = { uid: 1, name: 'Account name' };
  state.load.mockResolvedValue({ items: [], instructorHomepageDraft: true });
  state.execute.mockResolvedValue({ ok: true });
  const nameInputs = () => [...host.querySelectorAll<HTMLInputElement>('.platform-application-names input')];
  await render('teacher-apply-start');
  const [name] = nameInputs();
  expect(nameInputs()).toHaveLength(1);
  expect(name.labels?.[0]?.textContent).toBe('Name');
  expect(name.getAttribute('aria-required')).toBe('true');
  expect(name.placeholder).toBe('Preferred or full name');
  expect(name.value).toBe('Account name');
  expect(host.querySelector<HTMLInputElement>('[data-application-field="city"]')?.placeholder).toBe('e.g. London, New York, Singapore');
  expect(host.querySelector<HTMLTextAreaElement>('[data-application-field="contact"]')?.placeholder)
    .toBe('Email, Discord, WhatsApp, or phone — used for review only, never published');

  await fillApplicationField('publicNameEn', '');
  await submitApplication();
  expect(name.getAttribute('aria-invalid')).toBe('true');
  expect(host.textContent).toContain('Enter your name');
  await fillApplicationField('publicNameEn', 'Alex Lee');
  await fillApplicationField('city', 'London');
  await act(async () => specialtyOption('333')!.click());
  await fillApplicationField('experience', 'Weekly group lessons');
  await fillApplicationField('contact', 'alex@example.test');
  expect(host.querySelector('.platform-instructor-pledge')?.textContent).toContain('Instructor Content Compliance & Originality Pledge');
  await signPledge();
  await submitApplication();
  const application = state.execute.mock.calls[0][1].payload;
  expect(application).toMatchObject({ publicName: 'Alex Lee', publicNameEn: 'Alex Lee', city: 'London' });

  state.load.mockResolvedValue({ items: [{ id: 'english-app', title: 'Application', status: 'rejected', data: { application } }] });
  await render('teacher-apply');
  const names = [...host.querySelectorAll('.platform-application-details dt')].filter(label => /(?:Chinese name|^Name$)/.test(label.textContent ?? ''));
  expect(names.map(label => [label.textContent, label.nextElementSibling?.textContent])).toEqual([['Name', 'Alex Lee']]);
  await render('teacher-apply-start');
  expect(nameInputs().map(input => input.value)).toEqual(['Alex Lee']);
  expect(host.querySelector<HTMLInputElement>('[data-application-field="pledge"]')!.checked).toBe(false);
});

it('shows one name while preserving an existing distinct directory name', async () => {
  state.locale = 'en';
  state.load.mockResolvedValue({ items: [{ id: 'directory-profile', title: 'Profile', data: { directoryProfiles: [{
    nameZh: '李教练', nameEn: 'Alex Lee', locationZh: '伦敦', locationEn: 'London',
    specialtiesZh: ['二阶'], specialtiesEn: ['3×3'], teachingMode: 'both',
  }] } }], instructorHomepageDraft: true });
  state.execute.mockResolvedValue({ ok: true });
  await render('teacher-apply-start');
  const preview = host.querySelector('.platform-application-preview-identity > div')!;
  expect([...preview.children].map(node => node.textContent)).toEqual(['Alex Lee']);
  expect(host.querySelector<HTMLInputElement>('[data-application-field="city"]')?.value).toBe('London');
  expect(specialtyOption('333')?.getAttribute('aria-pressed')).toBe('true');
  expect(specialtyOption('222')?.getAttribute('aria-pressed')).toBe('false');
  await fillApplicationField('publicNameEn', 'Alex Chen');
  expect(host.querySelector('[data-application-field="publicName"]')).toBeNull();
  expect([...preview.children].map(node => node.textContent)).toEqual(['Alex Chen']);
  await fillApplicationField('experience', 'Weekly group lessons');
  await fillApplicationField('achievements', 'Recorded workshop');
  await fillApplicationField('contact', 'alex@example.test');
  expect(host.querySelector('.platform-instructor-pledge')?.textContent).toContain('Instructor Content Compliance & Originality Pledge');
  await signPledge();
  await submitApplication();
  const application = state.execute.mock.calls[0][1].payload;
  expect(application).toMatchObject({ publicNameEn: 'Alex Chen', publicName: '李教练' });
  state.load.mockResolvedValue({ items: [{ id: 'english-app', title: 'Application', status: 'pending', data: { application } }] });
  await render('teacher-apply');
  const details = [...host.querySelectorAll('.platform-application-details dt')];
  expect(details[0]?.textContent).toBe('Name');
  expect(details[0]?.nextElementSibling?.textContent).toBe('Alex Chen');
  expect(details.some(label => label.textContent === 'Chinese name')).toBe(false);
  expect(details.some(label => label.textContent === 'Results & portfolio')).toBe(true);
});

it('preserves an application when the API cannot accept a deferred profile', async () => {
  state.load.mockResolvedValue({ items: [], instructorHomepageDraft: false });
  await render('teacher-apply-start');
  await fillApplicationField('publicName', '待完善讲师');
  await fillApplicationField('city', '上海');
  await submitApplication();
  expect(host.textContent).toContain('请至少选择 1 个擅长项目');
  await act(async () => specialtyOption('333')!.click());
  await fillApplicationField('experience', '私密经历');
  await fillApplicationField('contact', 'review@example.test');
  await signPledge();
  await submitApplication();
  expect(state.execute).not.toHaveBeenCalled();
  expect(host.textContent).toContain('新版讲师申请需要更新服务');
  expect(host.querySelector<HTMLTextAreaElement>('[data-application-field="contact"]')?.value).toBe('review@example.test');
});

it('locks pending applications, restores rejected drafts and opens the approved instructor workspace', async () => {
  const id = 'demo-app';
  const data = { application: { publicName:'测试讲师',publicBio:'简介',city: '上海', teachingMode: 'both', experience: '教学经历样例', specialties: ['三阶'], contact: 'demo@example.test' }, createdAt: '2026-11-19T00:00:00Z' };
  const show = async (status: string, extra: Record<string, unknown> = {}) => {
    state.load.mockResolvedValue({ items: [{ id, title: id, status, data: { ...data, ...extra } }] });
    await renderInShell('teacher-apply', { id: status });
    await act(async () => { await vi.dynamicImportSettled(); });
  };
  await show('pending');
  expect(host.textContent).toContain('申请审核中');
  expect(host.querySelector('.platform-application-overview .platform-application-progress')).not.toBeNull();
  expect(host.querySelector('.platform-application-details .platform-application-specialty-tags svg')).not.toBeNull();
  expect(host.querySelector('form')).toBeNull();
  await show('rejected', { decisionNote: '补充教学成果' });
  expect(host.textContent).toContain('补充教学成果');
  expect(host.querySelector('a[href="/platform/teachers/apply/start"]')).not.toBeNull();
  await render('teacher-apply-start');
  expect(host.querySelector('.platform-application-previous-feedback')?.textContent).toContain('上次审核意见');
  expect(host.querySelector('.platform-application-previous-feedback')?.textContent).toContain('补充教学成果');
  expect([...host.querySelectorAll('textarea')].some(textarea => textarea.value === '教学经历样例')).toBe(true);
  await show('approved', { instructorStatus: 'active', teacherEntryId: 42, profileVisible: false });
  expect(host.querySelector('.platform-application-overview-actions a[href="/platform/instructor/videos/new"]')).not.toBeNull();
  expect(host.querySelector('.platform-application-overview-actions .platform-application-exit')).toBeNull();
  expect(host.querySelector('a[href="/platform/instructor"]')).not.toBeNull();
  expect(host.textContent).toContain('退出讲师身份');
  expect(host.textContent).toContain('当前资料已隐藏');
  expect(host.querySelector('form')).toBeNull();
});

it('keeps the pending application visible while its status refreshes', async () => {
  const pending = { id: 'refresh-app', title: 'Application', status: 'pending', data: { createdAt: '2026-11-19T12:00:00Z' } };
  state.load.mockResolvedValue({ items: [pending] });
  await render('teacher-apply');
  const next = Promise.withResolvers<{ items: typeof pending[] }>();
  state.load.mockReturnValueOnce(next.promise);
  await clickApplicationButton('刷新状态');
  expect([...host.querySelectorAll('button')].find(button => button.textContent === '刷新中…')?.disabled).toBe(true);
  expect(host.textContent).toContain('申请审核中');
  expect(host.querySelector('time')?.textContent).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  await act(async () => next.resolve({ items: [{ ...pending, status: 'rejected' }] }));
  expect(host.textContent).toContain('申请未通过');
  expect(host.querySelector('[aria-current="step"]')?.textContent).toBe('审核结果');
});

it('lets archived instructors apply again, preserves pending review and blocks suspended instructors', async () => {
  const id = 'demo-archived-app';
  const data = { application: { publicName:'测试讲师',publicBio:'简介',city: '上海', teachingMode: 'both', experience: '原教学经历', specialties: ['三阶'], contact: 'demo@example.test' } };
  const show = async (status: string, instructorStatus: string) => {
    state.load.mockResolvedValue({ items: [{ id, title: id, status, data: { ...data, instructorStatus } }] });
    await renderInShell('teacher-apply', { id: `${status}-${instructorStatus}` });
    await act(async () => { await vi.dynamicImportSettled(); });
  };
  await show('approved', 'archived');
  expect(host.textContent).toContain('讲师身份已停用');
  expect(host.querySelector('a[href="/platform/teachers/apply/start"]')).not.toBeNull();
  await render('teacher-apply-start');
  expect([...host.querySelectorAll('textarea')].some(textarea => textarea.value === '原教学经历')).toBe(true);
  await show('pending', 'archived');
  expect(host.textContent).toContain('申请审核中');
  expect(host.querySelector('form')).toBeNull();
  await show('approved', 'suspended');
  expect(host.textContent).toContain('讲师权限已暂停');
  expect(host.querySelector('form')).toBeNull();
  await show('approved', 'active');
  expect(host.querySelector('a[href="/platform/instructor"]')).not.toBeNull();
  expect(host.textContent).toContain('退出讲师身份');
});

it('preserves the application after withdrawal and refills the form', async () => {
  const refresh = vi.fn();
  const user = { uid: 1, name: '当前账号' };
  state.user = user;
  const pending = { id: 'application', title: 'application', status: 'pending', data: { application: {
    publicName: '原申请姓名', city: '上海', teachingMode: 'both', specialties: ['三阶'],
    experience: '原申请教学经历', contact: 'previous@example.test',
  } } };
  state.load.mockResolvedValue({ items: [pending] });
  state.execute.mockImplementationOnce(async () => {
    state.load.mockResolvedValue({ items: [{ ...pending, status: 'withdrawn' }] });
    return { ok: true };
  });
  await act(async () => root.render(createElement(PlatformInstructorAccessRefreshContext, { value: refresh },
    createElement(PlatformRouteView, { definition: PLATFORM_ROUTES.find(route => route.id === 'teacher-apply')!, params }))));
  await act(async () => { await vi.dynamicImportSettled(); });
  await clickApplicationButton('撤回申请');
  expect(host.querySelector('dialog')?.textContent).toContain('撤回本次申请？');
  expect(state.execute).not.toHaveBeenCalled();
  await clickApplicationButton('确认撤回', 'dialog button');
  expect(state.execute).toHaveBeenCalledWith(expect.objectContaining({ id: 'teacher-apply' }),
    expect.objectContaining({ action: 'withdraw-instructor-application', resourceId: pending.id }));
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(host.textContent).toContain('申请已撤回');
  expect(host.textContent).toContain('原申请姓名');
  expect(host.querySelector('dialog')).toBeNull();
  expect(host.querySelector('.platform-application-overview-actions a')?.getAttribute('href')).toBe('/platform/teachers/apply/start');

  await render('teacher-apply-start');
  expect(host.querySelector<HTMLInputElement>('[data-application-field="publicName"]')?.value).toBe('原申请姓名');
  expect(host.querySelector<HTMLInputElement>('[data-application-field="city"]')?.value).toBe('上海');
  expect(host.querySelector('.platform-application-specialty-tags')?.textContent).toBe('三阶');
  expect(host.querySelector<HTMLTextAreaElement>('[data-application-field="experience"]')?.value).toBe('原申请教学经历');
});

it('confirms self-archival, refreshes the workspace entry and shows the reapplication state', async () => {
  const refresh = vi.fn();
  const active = { id: 'application', title: 'application', status: 'approved', data: { instructorStatus: 'active' } };
  state.load.mockResolvedValue({ items: [active] });
  state.execute.mockImplementationOnce(async () => {
    state.load.mockResolvedValue({ items: [{ ...active, data: { instructorStatus: 'archived' } }] });
    return { ok: true };
  });
  await act(async () => root.render(createElement(PlatformNavigationContext, { value: true },
    createElement(PlatformInstructorAccessRefreshContext, { value: refresh }, createElement(PlatformRouteView, {
      definition: PLATFORM_ROUTES.find(route => route.id === 'teacher-apply')!, params: {},
    })))));
  await act(async () => { await vi.dynamicImportSettled(); });
  await clickApplicationButton('退出讲师身份');
  await clickApplicationButton('取消', 'dialog button');
  expect(state.execute).not.toHaveBeenCalled();
  expect(refresh).not.toHaveBeenCalled();
  expect(host.querySelector('dialog')).toBeNull();
  await clickApplicationButton('退出讲师身份');
  await clickApplicationButton('确认退出', 'dialog button');
  expect(state.execute).toHaveBeenCalledWith(expect.objectContaining({ id: 'teacher-apply' }), expect.objectContaining({ action: 'archive-instructor', resourceId: undefined }));
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(state.load).toHaveBeenCalledTimes(2);
  expect(host.textContent).toContain('讲师身份已停用');
  expect(host.textContent).not.toContain('退出讲师身份');
});

it('shares the draft between classic and canvas editors and saves the selected public mode with its layout', async () => {
  const profile = { id: 51, kind: 'teacher', nameZh: '经典讲师', nameEn: '', locationZh: '上海', locationEn: '', specialtiesZh: [],
    specialtiesEn: [], teachingMode: 'both', descriptionZh: '教学介绍', descriptionEn: '', contacts: {}, images: [], website: '', wcaId: '',
    isVisible: true, profileLayout: null };
  state.myDirectory.mockReset().mockResolvedValue([profile]);
  state.load.mockResolvedValue({ items: [{ id: 'fixture', title: 'fixture', data: { instructorStatus: 'active', teacherEntryId: 51 } }] });
  state.updateDirectory.mockImplementation(async (_id, draft) => ({ ...profile, ...draft }));
  const key = 'teacher-profile.editor-mode.u1';
  localStorage.setItem(key, 'classic');
  const switchMode = async (label: string) => act(async () => {
    const button = [...host.querySelectorAll<HTMLButtonElement>('.profile-builder-heading button[role=radio]')].find(item => item.textContent === label);
    expect(button).toBeDefined();
    button!.click();
  });
  try {
    await renderInShell('instructor-profile');
    await act(async () => { await vi.dynamicImportSettled(); });
    await fillCourseField('姓名', '跨模式草稿');
    expect(host.querySelector('.directory-profile-preview h2')?.textContent).toBe('跨模式草稿');
    await switchMode('画布编辑');
    expect(host.querySelector('.profile-builder-preview h1')?.textContent).toBe('跨模式草稿');
    expect(host.querySelector('.profile-builder-preview article.teacher-profile')?.getAttribute('data-template')).toBe('bento');
    await switchMode('经典表单');
    expect(state.updateDirectory).not.toHaveBeenCalled();
    await act(async () => host.querySelector('form.directory-form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(state.updateDirectory).toHaveBeenCalledWith(51, expect.objectContaining({ nameZh: '跨模式草稿' }));
    expect(state.updateDirectory.mock.calls[0][1].profileLayout).toMatchObject({ displayMode: 'classic', template: 'bento' });
    expect(state.updateDirectory.mock.calls[0][1].profileLayout.blocks).toHaveLength(3);
    expect(localStorage.getItem(key)).toBe('classic');
  } finally { localStorage.removeItem(key); }
});

it('applies a portable template to the canvas, shows missing photos, and undoes both parts of the draft', async () => {
  state.myDirectory.mockReset().mockResolvedValue([{
    id: 42, kind: 'teacher', nameZh: '原讲师', nameEn: '', locationZh: '', locationEn: '', teachingMode: 'both',
    specialtiesZh: [], specialtiesEn: [], descriptionZh: '原履历', descriptionEn: '', contacts: {}, website: '', wcaId: '',
    images: [], isVisible: false, profileLayout: { template: 'bento', displayMode: 'canvas', blocks: [{ kind: 'identity' }] },
  }]);
  state.load.mockResolvedValue({ items: [{ id: 'fixture', title: 'fixture', data: { instructorStatus: 'active', teacherEntryId: 42 } }] });
  await renderInShell('instructor-profile');
  await act(async () => { await vi.dynamicImportSettled(); });
  const click = async (label: string, scope: ParentNode = host) => act(async () => {
    const button = [...scope.querySelectorAll('button')].find(node => node.textContent?.trim() === label);
    expect(button).toBeDefined();
    button!.click();
  });
  await click('AI / 导入');
  const dialog = document.querySelector('[role="dialog"][aria-label="AI 与主页模板"]')!;
  expect(dialog.querySelector('[role="tabpanel"]:not([hidden])')?.getAttribute('aria-label')).toBe('连接 AI（MCP）');
  await click('模板导入 / 导出', dialog);
  const panel = dialog.querySelector('[role="tabpanel"]:not([hidden])')!;
  const raw = panel.querySelector('textarea')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(raw, JSON.stringify({
      schema: 'cuberoot.teacher-profile/v1', profile: { nameZh: '模板讲师' },
      layout: { template: 'bento', blocks: [{ kind: 'identity' }, { kind: 'teaching' }] },
    }));
    raw.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(panel.textContent).toContain('待补照片');
  await click('应用到画布（可撤销）', panel);
  expect(host.querySelector('#identity h1')?.textContent).toBe('模板讲师');
  expect(host.querySelector('#teaching')).not.toBeNull();
  expect(host.querySelector('.teacher-import-notice')?.textContent).toContain('已导入模板');
  await click('撤销');
  expect(host.querySelector('#identity h1')?.textContent).toBe('原讲师');
  expect(host.querySelector('#teaching')).toBeNull();
  expect(host.querySelector('.teacher-import-notice')).toBeNull();
  expect(state.updateDirectory).not.toHaveBeenCalled();
});

it('keeps all tiles during link editing and undoes draft fields and layout in order', async () => {
  const custom = Array.from({ length: 11 }, (_, index) => ({
    kind: index === 0 ? 'embed' as const : 'card' as const, id: `test-${index}`, titleZh: `卡片 ${index}`, titleEn: '', bodyZh: '', bodyEn: '',
  }));
  const profile = {
    id: 42, kind: 'teacher', nameZh: '原讲师', nameEn: '', locationZh: '上海', locationEn: '',
    specialtiesZh: ['三阶'], specialtiesEn: ['3x3'], teachingMode: 'online', descriptionZh: '原简介', descriptionEn: '',
    contacts: { wechat: 'original', email: 'teacher@example.test', youtube: 'invalid-channel' }, website: '', wcaId: '',
    isVisible: false, images: [],
    profileLayout: { template: 'bento', blocks: [
      { kind: 'identity', grid: { x: 0, y: 0, w: 2, h: 2 } },
      ...['courses', 'teaching', 'scripts', 'contact'].map(kind => ({ kind })), ...custom,
    ] },
  };
  state.myDirectory.mockReset().mockResolvedValue([profile]);
  state.load.mockResolvedValue({ items: [{ id: 'fixture', title: 'fixture', data: { instructorStatus: 'active', instructorDisplayName: '原讲师', teacherEntryId: 42 } }] });
  await renderInShell('instructor-profile');
  await act(async () => { await vi.dynamicImportSettled(); });
  const click = async (selector: string) => act(() => host.querySelector<HTMLButtonElement>(selector)!.click());
  const clickLabel = async (label: string, scope: ParentNode = host) => {
    const button = Array.from(scope.querySelectorAll('button')).find(node => node.textContent?.trim() === label);
    expect(button).toBeDefined();
    await act(() => button!.click());
  };
  const input = async (selector: string, value: string) => {
    const element = host.querySelector<HTMLInputElement>(selector)!;
    expect(element).not.toBeNull();
    await act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(element, value);
      element.dispatchEvent(new Event('input', { bubbles: true }));
    });
    return element;
  };
  await click('#profile-block-test-0 .teacher-bento-hit');
  await input('.teacher-embed-input input', 'https://');
  expect(host.querySelector('.teacher-embed-confirm')).toBeNull();
  expect(host.querySelectorAll('.teacher-bento-grid > .teacher-bento-tile')).toHaveLength(16);
  expect(host.querySelector('#profile-block-test-0 .bento-bookmark')).toBeNull();
  await input('.teacher-embed-input input', 'cuberoot.me');
  await click('.teacher-embed-confirm button');
  expect(host.querySelector('#profile-block-test-0 .bento-bookmark')?.getAttribute('href')).toBe('https://cuberoot.me/');
  await click('#contact .teacher-bento-hit');
  expect(host.querySelector('#contact .teacher-profile-contact-list')?.textContent).toContain('teacher@example.test');
  expect(host.querySelector('#contact .teacher-profile-social')?.textContent ?? '').not.toContain('invalid-channel');
  await click('#identity .teacher-bento-hit');
  await input('#identity h1 input', '新');
  await input('#identity h1 input', '新讲师');
  await click('#identity [data-identity-field="specialties"] button[aria-expanded]');
  const specialty = host.querySelector('.studio-tools .specialty-tag-editor')!;
  const wca = () => specialty.querySelector('button[data-event="333"]');
  expect(wca()?.getAttribute('aria-pressed')).toBe('true');
  await input('.studio-tools input[aria-label="添加自定义方向"]', '专项训练');
  await clickLabel('添加', specialty);
  expect(host.querySelector('#identity [data-identity-field="specialties"]')?.textContent).toContain('专项训练');
  expect(wca()?.getAttribute('aria-pressed')).toBe('true');
  expect(host.querySelector('.studio-inspector, .studio-inspector-divider, [aria-modal="true"]')).toBeNull();
  await clickLabel('完成');
  await clickLabel('撤销');
  expect(host.querySelector('#identity')?.textContent).not.toContain('专项训练');
  await clickLabel('撤销');
  expect(host.querySelector('#identity h1')?.textContent).toBe('原讲师');
  await clickLabel('撤销');
  expect(host.querySelector('#profile-block-test-0 .bento-bookmark')).toBeNull();
});

it('focuses the identity biography when a visible profile is missing its introduction', async () => {
  state.myDirectory.mockReset().mockResolvedValue([{
    id: 42, kind: 'teacher', nameZh: '讲师', nameEn: '', locationZh: '', locationEn: '',
    specialtiesZh: [], specialtiesEn: [], teachingMode: 'online', descriptionZh: '', descriptionEn: '',
    contacts: {}, website: '', wcaId: '', isVisible: true, images: [],
    profileLayout: { template: 'bento', blocks: [{ kind: 'identity' }, { kind: 'about' }] },
  }]);
  state.load.mockResolvedValue({ items: [{ id: 'fixture', title: 'fixture', data: { instructorStatus: 'active', instructorDisplayName: '讲师', teacherEntryId: 42 } }] });
  document.body.append(host);
  try {
    await renderInShell('instructor-profile');
    await act(async () => { await vi.dynamicImportSettled(); });
    await act(() => host.querySelector<HTMLButtonElement>('.directory-primary-button')!.click());
    await act(async () => { await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))); });
    expect(host.querySelector('#identity[data-selected]')).not.toBeNull();
    expect(host.querySelector('.studio-validation')?.textContent).toContain('请至少填写一个语言的介绍');
    expect(document.activeElement).toBe(host.querySelector('.identity-bio-input'));
    expect(state.updateDirectory).not.toHaveBeenCalled();
  } finally {
    host.remove();
  }
});

it.each([
  { dimensions: { w: 1200, h: 576 }, showsPhoto: false },
  { dimensions: { w: 840, h: 1200 }, showsPhoto: true },
])('shows a saved 2 × 1 portrait only when the slot photo matches its ratio ($showsPhoto)', async ({ dimensions, showsPhoto }) => {
  state.myDirectory.mockReset().mockResolvedValue([{
    id: 42, kind: 'teacher', nameZh: '演示讲师', nameEn: '', locationZh: '', locationEn: '',
    specialtiesZh: [], specialtiesEn: [], teachingMode: 'both', descriptionZh: '', descriptionEn: '',
    contacts: {}, website: '', wcaId: '', isVisible: false,
    images: [{ id: 1, url: '/ratio-portrait.png', kind: 'portrait', captionZh: '', captionEn: '' }],
    profileLayout: { template: 'bento', blocks: [{ kind: 'identity', grid: { x: 0, y: 0, w: 2, h: 1 }, stylePhotos: { byline: 1 } }],
      photoMeta: { 1: dimensions } },
  }]);
  state.load.mockResolvedValue({ items: [{ id: 'fixture', title: 'fixture', data: { instructorStatus: 'active', instructorDisplayName: '演示讲师', teacherEntryId: 42 } }] });
  await renderInShell('instructor-profile');
  await act(async () => { await vi.dynamicImportSettled(); });
  const frame = host.querySelector('#identity .identity-card-frame');
  expect(frame?.getAttribute('data-photo-edge')).toBe('left');
  const photo = frame?.querySelector('.identity-card-photo');
  expect(photo).not.toBeNull();
  if (showsPhoto) {
    expect(photo?.getAttribute('data-photo-id')).toBe('1');
    expect(photo?.querySelector('img')?.getAttribute('src')).toBe('/ratio-portrait.png');
  } else {
    expect(photo?.getAttribute('data-empty')).toBe('true');
    expect(photo?.querySelector('.identity-photo-monogram')).not.toBeNull();
    expect(photo?.querySelector('img')).toBeNull();
  }
});

it('shows the actual owned teaching profile within the instructor workspace and denies inactive accounts', async () => {
  const profile = { id: 42, kind: 'teacher', nameZh: '演示讲师', nameEn: 'Demo instructor', locationZh: '上海', locationEn: 'Shanghai', specialtiesZh: ['三阶'], specialtiesEn: ['3x3'], teachingMode: 'both', descriptionZh: '教学履历', descriptionEn: '', contacts: { wechat: 'demo' }, website: '', wcaId: '', isVisible: false, images: [{ id: 1, url: '/test-photo.png', kind: 'portrait', captionZh: '形象照', captionEn: '' }] };
  state.myDirectory.mockReset().mockResolvedValue([{ ...profile,
    profileLayout: { template: 'bento', blocks: [{ kind: 'identity', grid: { x: 0, y: 0, w: 2, h: 1 }, stylePhotos: { byline: 1 } }, { kind: 'about' }, { kind: 'contact' }],
      photoMeta: { 1: { w: 420, h: 600 } } } }]);
  state.load.mockResolvedValue({ items: [{ id: 'fixture', title: 'fixture', data: { instructorStatus: 'active', instructorDisplayName: '示例账号', teacherEntryId: 42 } }] });
  await renderInShell('instructor-profile');
  await act(async () => { await vi.dynamicImportSettled(); });
  expect([...host.querySelectorAll('h1.sr-only')].map(heading => heading.textContent)).toContain('讲师资料');
  expect(host.querySelector('.profile-builder-toolbar h2')?.textContent).toBe('个人主页');
  expect(host.textContent).toContain('演示讲师');
  expect(host.textContent).toContain('教学履历');
  expect(host.querySelector('#about')).toBeNull();
  await act(() => [...host.querySelectorAll('button')].find(button => button.textContent?.trim() === '添加')!.click());
  expect([...host.querySelectorAll('.studio-library button')].map(button => button.textContent?.trim())).toEqual(['图文', '智能卡片']);
  expect(host.textContent).toContain('仅自己可见');
  expect(host.querySelector('form.directory-form')).not.toBeNull();
  expect(host.querySelector('.profile-builder-preview .teacher-profile-portrait img')?.getAttribute('src')).toBe('/test-photo.png');
  await act(async () => host.querySelector<HTMLButtonElement>('#contact .teacher-bento-hit')!.click());
  expect(host.querySelector('.studio-inspector, .studio-inspector-divider, [aria-modal="true"]')).toBeNull();
  expect(host.querySelector('#contact .teacher-profile-contact-list')?.textContent).toContain('demo');
  await act(async () => host.querySelector<HTMLButtonElement>('#identity .teacher-bento-hit')!.click());
  state.updateDirectory.mockImplementation(async (_id, draft) => ({ ...profile, ...draft }));
  const cardName = host.querySelector<HTMLInputElement>('#identity h1 input[aria-label="姓名"]');
  expect(cardName).not.toBeNull();
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(cardName, '更新讲师');
    cardName!.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const form = host.querySelector<HTMLFormElement>('form.directory-form')!;
  const saveButton = form.querySelector<HTMLButtonElement>('.directory-primary-button')!;
  expect(saveButton.type).toBe('button');
  const implicitSubmit = new Event('submit', { bubbles: true, cancelable: true });
  await act(async () => form.dispatchEvent(implicitSubmit));
  expect(implicitSubmit.defaultPrevented).toBe(true);
  expect(state.updateDirectory).not.toHaveBeenCalled();
  await act(async () => saveButton.click());
  expect(state.updateDirectory).toHaveBeenCalledWith(42, expect.objectContaining({ nameZh: '更新讲师', contacts: { wechat: 'demo' }, images: profile.images }));
  const saved = state.updateDirectory.mock.lastCall?.[1];
  expect(saved.profileLayout.blocks.map((block: { kind: string }) => block.kind)).toEqual(['identity', 'about', 'contact']);
  expect(state.createDirectory).not.toHaveBeenCalled();
  expect(host.textContent).toContain('个人主页已保存');
  expect(host.querySelector('form.directory-form')).not.toBeNull();
  expect(host.querySelector('a[href="/platform/teachers/apply"]')?.textContent).toBe('讲师身份设置');
  state.myDirectory.mockClear();
  state.load.mockResolvedValue({ items: [{ id: 'fixture', title: 'fixture', data: { instructorStatus: 'archived' } }] });
  await renderInShell('instructor-profile', { id: 'archived' });
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(host.textContent).toContain('当前账号没有可用的讲师权限');
  expect(host.textContent).not.toContain('演示讲师');
  expect(state.myDirectory).not.toHaveBeenCalled();
});

const ownedProfile: TeacherDirectoryEntry = {
  id: 42, kind: 'teacher', nameZh: '可编辑讲师', nameEn: '', locationZh: '上海', locationEn: '', teachingMode: 'both',
  specialtiesZh: [], specialtiesEn: [], descriptionZh: '可编辑教学履历', descriptionEn: '', contacts: {},
  website: '', wcaId: '', isCurated: false, isVisible: false, images: [], createdAt: '', updatedAt: '',
};
const profileApplication = {
  instructorStatus: 'active', teacherEntryId: 42, instructorDisplayName: '旧版摘要姓名', instructorBioZh: '旧版讲师简介正文',
  application: {
    publicName: '原申请姓名', publicNameEn: 'Original applicant', publicBio: '原申请简介', city: '上海', teachingMode: 'both',
    specialties: ['三阶'], experience: '原申请教学经历', achievements: '原申请教学成果', contact: 'review@example.com',
    profileVisible: false, homepage: { descriptionEn: 'Original biography', contacts: { email: 'public@example.com' } },
  },
};
const loadProfileApplication = () =>
  state.load.mockResolvedValue({ items: [{ id: 'fixture', title: 'fixture', data: profileApplication }] });
const expectNoLegacyProfile = () => {
  expect(host.querySelector('.platform-application-profile-section, .platform-instructor-profile-entry, .platform-application-history, .platform-application-details')).toBeNull();
  expect(host.textContent).not.toMatch(/旧版摘要姓名|旧版讲师简介正文|原申请姓名|原申请教学经历/);
  expect(host.querySelector('form.directory-form')).toBeNull();
};
const expectProfileEditorWithHistory = () => {
  expect(host.querySelector('form.directory-form')).not.toBeNull();
  const history = host.querySelector<HTMLDetailsElement>('details.platform-application-history');
  expect(history?.open).toBe(false);
  expect(history?.querySelector('summary')?.textContent).toContain('查看原申请资料');
  expect(history?.textContent).toContain('原申请教学经历');
  expect(host.querySelectorAll('.platform-application-details')).toHaveLength(1);
  expect(host.textContent).not.toContain('旧版讲师简介正文');
};

it('shows only loading while the owned directory request is pending, then opens the editor directly', async () => {
  const directory = Promise.withResolvers<TeacherDirectoryEntry[]>();
  loadProfileApplication();
  state.myDirectory.mockReset().mockReturnValueOnce(directory.promise);
  await renderInShell('instructor-profile');
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(state.myDirectory).toHaveBeenCalledTimes(1);
  expect(host.querySelector('.platform-state-loading')?.textContent).toContain('正在加载');
  expectNoLegacyProfile();

  await act(async () => directory.resolve([ownedProfile]));
  expectProfileEditorWithHistory();
});

it.each([
  { action: 'link-instructor-profile', hasLegacyProfile: true, directoryCalls: 1 },
  { action: 'initialize-instructor-profile', hasLegacyProfile: false, directoryCalls: 2 },
] as const)('shows only syncing while $action is pending', async ({ action, hasLegacyProfile, directoryCalls }) => {
  const repair = Promise.withResolvers<PlatformActionResult>();
  const refreshedDirectory = Promise.withResolvers<TeacherDirectoryEntry[]>();
  state.myDirectory.mockReset().mockResolvedValueOnce(hasLegacyProfile ? [ownedProfile] : []);
  if (!hasLegacyProfile) state.myDirectory.mockReturnValueOnce(refreshedDirectory.promise);
  state.load.mockResolvedValue({ items: [{ id: 'fixture', title: 'fixture', data: {
    ...profileApplication, teacherEntryId: null, directoryProfiles: hasLegacyProfile ? [{ id: 42 }] : [],
  } }] });
  state.execute.mockReset().mockReturnValueOnce(repair.promise);
  await renderInShell('instructor-profile');
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(state.execute).toHaveBeenCalledTimes(1);
  expect(state.execute).toHaveBeenCalledWith(expect.objectContaining({ id: 'instructor-profile' }), expect.objectContaining({ action }));
  expect(host.querySelector('.platform-state-loading')?.textContent).toContain('正在同步个人主页…');
  expectNoLegacyProfile();

  await act(async () => repair.resolve({ ok: true, teacherEntryId: 42 }));
  expect(state.myDirectory).toHaveBeenCalledTimes(directoryCalls);
  if (!hasLegacyProfile) {
    expect(host.querySelector('.platform-state-loading')).not.toBeNull();
    expectNoLegacyProfile();
    await act(async () => refreshedDirectory.resolve([ownedProfile]));
  }
  expectProfileEditorWithHistory();
});

it('shows only the directory error and retries into the editor', async () => {
  const directory = Promise.withResolvers<TeacherDirectoryEntry[]>();
  const retry = Promise.withResolvers<TeacherDirectoryEntry[]>();
  loadProfileApplication();
  state.myDirectory.mockReset().mockReturnValueOnce(directory.promise).mockReturnValueOnce(retry.promise);
  await renderInShell('instructor-profile');
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(state.myDirectory).toHaveBeenCalledTimes(1);
  await act(async () => directory.reject(new Error('Directory unavailable')));
  const error = host.querySelector('.platform-state-error');
  expect(error?.textContent).toContain('讲师资料暂时无法加载。');
  expectNoLegacyProfile();
  const retryButton = error?.querySelector('button');
  expect(retryButton?.textContent).toBe('重试');
  await act(async () => retryButton!.click());
  expect(state.myDirectory).toHaveBeenCalledTimes(2);
  expect(host.querySelector('.platform-state-loading')).not.toBeNull();
  expectNoLegacyProfile();
  await act(async () => retry.resolve([ownedProfile]));
  expectProfileEditorWithHistory();
});

it('automatically connects a uniquely owned legacy profile and does not offer editing for ambiguous records', async () => {
  const profile = { id: 42, kind: 'teacher', nameZh: '历史资料', nameEn: '', locationZh: '', locationEn: '', specialtiesZh: [], specialtiesEn: [], teachingMode: 'both', descriptionZh: '教学简介', descriptionEn: '', contacts: {}, website: '', wcaId: '', isVisible: false, images: [] };
  state.myDirectory.mockResolvedValue([profile]);
  const active = { id: 'fixture', title: 'fixture', data: { instructorStatus: 'active', directoryProfiles: [{ id: 42 }] } };
  state.load.mockResolvedValue({ items: [active] });
  state.execute.mockImplementationOnce(async () => {
    state.load.mockResolvedValue({ items: [{ ...active, data: { ...active.data, teacherEntryId: 42 } }] });
    return { ok: true };
  });
  await renderInShell('instructor-profile');
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(host.textContent).not.toContain('接入已有个人主页');
  expect(state.execute).toHaveBeenCalledWith(expect.objectContaining({ id: 'instructor-profile' }), expect.objectContaining({ action: 'link-instructor-profile', payload: { teacherEntryId: 42 } }));
  expect(host.querySelector('form.directory-form')).not.toBeNull();
  state.myDirectory.mockResolvedValue([profile, { ...profile, id: 43 }]);
  state.load.mockResolvedValue({ items: [{ ...active, data: { instructorStatus: 'active', directoryProfiles: [{ id: 42 }, { id: 43 }] } }] });
  await renderInShell('instructor-profile', { id: 'ambiguous' });
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(host.querySelector('form.directory-form')).toBeNull();
  expect(host.textContent).toContain('请联系管理员');
  state.myDirectory.mockResolvedValue([profile]);
  state.load.mockResolvedValue({ items: [{ ...active, data: { instructorStatus: 'active', instructorProfileKnown: false } }] });
  await renderInShell('instructor-profile', { id: 'legacy-api' });
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(host.querySelector('form.directory-form')).not.toBeNull();
  expect(host.textContent).not.toContain('接入已有个人主页');
});

it('automatically creates a hidden homepage for an active instructor with no legacy profile', async () => {
  const active = { id: 'fixture', title: 'fixture', data: { instructorStatus: 'active', teacherEntryId: null, directoryProfiles: [] } };
  state.myDirectory.mockResolvedValue([]);
  state.load.mockResolvedValue({ items: [active] });
  state.execute.mockImplementationOnce(async () => {
    state.myDirectory.mockResolvedValue([{ id: 42, kind: 'teacher', nameZh: '新讲师', nameEn: '', locationZh: '', locationEn: '', specialtiesZh: [], specialtiesEn: [], teachingMode: 'both', descriptionZh: '', descriptionEn: '', contacts: {}, website: '', wcaId: '', isVisible: false, images: [] }]);
    state.load.mockResolvedValue({ items: [{ ...active, data: { ...active.data, teacherEntryId: 42 } }] });
    return { ok: true, teacherEntryId: 42 };
  });
  await renderInShell('instructor-profile');
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(host.textContent).not.toContain('创建个人主页');
  expect(host.textContent).not.toContain('请联系管理员');
  expect(state.execute).toHaveBeenCalledTimes(1);
  expect(state.execute).toHaveBeenCalledWith(expect.objectContaining({ id: 'instructor-profile' }), expect.objectContaining({ action: 'initialize-instructor-profile' }));
  expect(host.querySelector('form.directory-form')).not.toBeNull();
  expect(host.textContent).toContain('仅自己可见');
});

it('does not continuously retry a failed automatic profile repair', async () => {
  state.myDirectory.mockResolvedValue([]);
  state.load.mockResolvedValue({ items: [{ id: 'fixture', title: 'fixture', data: { instructorStatus: 'active', teacherEntryId: null, directoryProfiles: [] } }] });
  state.execute.mockRejectedValueOnce(new Error('Profile unavailable'));
  await renderInShell('instructor-profile');
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(state.execute).toHaveBeenCalledTimes(1);
  expect(host.textContent).toContain('个人主页暂时无法同步');
  expect(host.querySelector('form.directory-form')).toBeNull();
});

it('blocks guests and ordinary accounts before requesting admin resources, then permits admin loading', async () => {
  state.user = null;
  await render('admin-courses');
  expect(state.load).not.toHaveBeenCalled();
  expect(host.textContent).toContain('请先登录');
  state.user = { uid: 1 };
  await render('admin-courses');
  expect(state.load).not.toHaveBeenCalled();
  state.admin = true;
  state.load.mockResolvedValue({ items: [{ id: 'course', title: '管理课程 fixture' }] });
  await render('admin-courses');
  expect(state.load).toHaveBeenCalledWith('admin-courses', expect.anything());
  expect(host.textContent).toContain('管理课程 fixture');
});

it('shows instructor data only after a successful instructor response and handles denial', async () => {
  state.learning.mockResolvedValueOnce({ courseCount: 3, studentCount: 5, currentMonth:'2026-11',availableMinor:1200,availableCurrency:'CNY',recentCourses:[{id:'course-1',titleZh:'近期课程示例',status:'published',publishedLessons:2,learnerCount:3}], months: [{month:'2026-10',currency:'CNY',netAmountMinor:1000},{month:'2026-11',currency:'CNY',netAmountMinor:2500},{month:'2026-11',currency:'USD',netAmountMinor:3500}], payouts: [], recent: [{id:'preview-order',studentName:'示例学员',currency:'CNY',amountMinor:2500,createdAt:'2026-11-21T00:00:00Z'}] });
  await render('instructor');
  expect(state.learning).toHaveBeenCalledWith('/instructor/dashboard?view=overview&v=2', undefined, 'GET', expect.any(AbortSignal));
  expect(host.textContent).toContain('课程管理');
  expect(host.querySelector('.platform-instructor-metrics')?.textContent).toContain('2026-11');
  expect(host.querySelector('.platform-instructor-metrics')?.textContent).not.toContain('2026-10');
  expect(host.querySelector('.platform-instructor-metrics')?.textContent).toContain('可提现金额');
  expect(host.querySelector('.platform-studio-course-list')?.textContent).toContain('近期课程示例');
  expect(host.querySelector('.platform-instructor-activity-list')?.textContent).toContain('示例学员');
  expect([...host.querySelectorAll('.platform-instructor-task-grid a')].map(link=>link.getAttribute('href'))).toEqual(['/platform/instructor/courses','/platform/instructor/students','/platform/instructor/earnings','/platform/instructor/profile']);
  expect(host.textContent).not.toContain('月度收入');
  state.user = { uid: 2 };
  state.learning.mockRejectedValueOnce(new Error('Instructor access required'));
  await render('instructor');
  expect(host.textContent).toContain('讲师工作台服务暂不可用');
  expect(host.textContent).not.toContain('Instructor access required');
  expect(host.textContent).not.toContain('课程管理');
});

it('opens the earnings task with financial details and payout controls, without repeating the workspace overview', async () => {
  state.learning.mockResolvedValueOnce({ courseCount:3,studentCount:5,months:[],payouts:[],recent:[],currentMonth:'2026-11',availableMinor:0,availableCurrency:'CNY' });
  await render('instructor-earnings');
  expect(host.textContent).toContain('月度收入');
  expect(host.textContent).not.toContain('收款方式');
  expect(host.querySelector('.platform-instructor-task-grid')).toBeNull();
  expect(host.textContent).not.toContain('有效学员');
  expect(host.textContent).toContain('暂无收入记录');
  const transactionButton=[...host.querySelectorAll('button')].find(button=>button.textContent==='交易明细')!;
  state.learning.mockResolvedValueOnce({items:[],total:0});
  await act(async()=>transactionButton.click());
  expect(state.learning).toHaveBeenCalledWith('/instructor/earnings?page=1&pageSize=5&v=2',undefined,'GET',expect.any(AbortSignal));
  expect(host.textContent).toContain('暂无交易记录');
  const select=host.querySelector<HTMLSelectElement>('.platform-instructor-earnings > .platform-pagination:last-child select')!;
  expect([...select.options].map(option=>option.value)).toEqual(['5','10','20']);
  expect(select.value).toBe('5');
  state.learning.mockResolvedValueOnce({items:[],total:0});
  await act(async()=>{select.value='10';select.dispatchEvent(new Event('change',{bubbles:true}));});
  expect(state.learning).toHaveBeenLastCalledWith('/instructor/earnings?page=1&pageSize=10&v=2',undefined,'GET',expect.any(AbortSignal));
  await act(async()=>[...host.querySelectorAll('button')].find(button=>button.textContent==='收款与结算')!.click());
  expect(host.textContent).toContain('收款方式');
  state.learning.mockResolvedValueOnce({items:[],total:0});
  await act(async()=>[...host.querySelectorAll('button')].find(button=>button.textContent==='交易明细')!.click());
  expect(host.querySelector('.platform-instructor-earnings > .platform-pagination:last-child')).not.toBeNull();
});

it('uses actual older API data when overview extensions are not deployed yet', async () => {
  state.learning.mockResolvedValueOnce({courseCount:2,studentCount:1,months:[{month:'2026-10',currency:'CNY',netAmountMinor:1200}],recent:[]});
  state.learning.mockResolvedValueOnce({courses:[{id:'old',titleZh:'已归档示例',status:'archived'},{id:'live',titleZh:'当前课程',status:'published',lessons:[{status:'published'},{status:'draft'}]}]});
  state.learning.mockResolvedValueOnce({availableMinor:300,payouts:[]});
  await render('instructor');
  expect(host.textContent).toContain('最近月净收入');
  expect(host.querySelector('.platform-studio-course-list')?.textContent).toContain('当前课程');
  expect(host.querySelector('.platform-studio-course-list')?.textContent).toContain('1 节已发布课时');
  expect(host.querySelector('.platform-studio-course-list')?.textContent).not.toContain('已归档示例');
  expect(host.querySelector('.platform-studio-course-list')?.textContent).not.toContain('位有效学员');
  expect(host.querySelector('.platform-studio-metrics')?.textContent).toContain('3.00');
});

it('draws negative ledger months on the negative side and keeps all recorded months', async () => {
  const months=Array.from({length:13},(_,index)=>({month:`${index===12?'2025':'2026'}-${String(index===12?12:12-index).padStart(2,'0')}`,currency:'CNY',orders:1,saleAmountMinor:1000,refundAmountMinor:index===0?-1500:0,netAmountMinor:index===0?-500:1000}));
  state.learning.mockResolvedValueOnce({months,payouts:[],currentMonth:'2026-12',availableMinor:0,availableCurrency:'CNY'});
  await render('instructor-earnings');
  expect(host.querySelectorAll('.platform-studio-chart-row')).toHaveLength(12);
  expect(host.querySelector('.platform-studio-chart-negative i')).not.toBeNull();
  expect(host.querySelectorAll('.platform-studio-month-table tbody tr')).toHaveLength(13);
});

it('shows learner progress, retries certificate issuance with the same operation key, and prevents another issuance after success', async () => {
  state.learning.mockResolvedValueOnce({ items: [{ id:'entitlement',userId:'12',title:'测试学员',courseId:'course',courseTitle:'测试课程',status:'active',completedLessons:2,totalLessons:3,hasCertificate:false }], total:1 });
  state.learning.mockRejectedValueOnce(new Error('Connection interrupted'));
  state.learning.mockResolvedValueOnce({ id:'certificate',verificationCode:'verification-code' });
  await render('instructor-students');
  expect(state.learning).toHaveBeenCalledWith('/instructor/students?page=1&pageSize=5&v=2',undefined,'GET',expect.any(AbortSignal));
  const select=host.querySelector<HTMLSelectElement>('.platform-learning-workspace > .platform-pagination:last-child select')!;
  expect([...select.options].map(option=>option.value)).toEqual(['5','10','20']);
  expect(select.value).toBe('5');
  expect(host.querySelector('progress')?.value).toBe(2);
  const issue=[...host.querySelectorAll('button')].find(button=>button.textContent==='签发证书')!;
  await act(async()=>issue.click());
  expect(host.textContent).toContain('签发结果未确认');
  await act(async()=>[...host.querySelectorAll('button')].find(button=>button.textContent==='重试签发')!.click());
  const writes=state.learning.mock.calls.filter(args=>args[0]==='/instructor/certificates');
  expect(writes).toHaveLength(2);expect(writes[0][4]).toBe(writes[1][4]);
  expect(host.textContent).toContain('已签发证书');
  expect(host.querySelector('a[href="/platform/cert/verification-code"]')).not.toBeNull();
  expect([...host.querySelectorAll('button')].some(button=>button.textContent==='签发证书')).toBe(false);
});

it.each([
  ['zh', '/zh/platform/account/membership', '课程会员已生效。'],
  ['en', '/platform/account/membership', 'Your course membership is active.'],
] as const)('opens the signed-in membership after redeeming a plan (%s)', async (lang, path, message) => {
  state.locale = lang;
  state.execute.mockResolvedValueOnce({ membershipId: 'membership', courseId: null, entitlementId: null });
  await render('account-invites');
  await act(async () => { await state.action!('redeem-invite', undefined, { code: 'PLAN' }); });
  expect(host.querySelector('[role=status]')?.textContent).toBe(message);
  expect(state.replace).toHaveBeenCalledWith(path);
  expect(state.load).not.toHaveBeenCalled();
});

it('still opens a redeemed course directly', async () => {
  state.execute.mockResolvedValueOnce({ courseId: 'course-id', membershipId: null });
  await render('account-invites');
  state.entry.mockReturnValueOnce('#redeemed');
  await act(async () => { await state.action!('redeem-invite', undefined, { code: 'COURSE' }); });
  expect(state.entry).toHaveBeenCalledWith('/zh/platform/courses/course-id', 'replace');
  expect(state.replace).not.toHaveBeenCalled();
});

it('does not continue a former account redemption after its response arrives', async () => {
  let finish!: (result: PlatformActionResult) => void;
  state.execute.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  await render('account-invites');
  let pending!: Promise<PlatformActionResult | undefined>;
  await act(async () => { pending = state.action!('redeem-invite', undefined, { code: 'OLD-ACCOUNT' }); });
  state.user = { uid: 2 };
  await render('account-invites');
  await act(async () => { finish({ entitlementId: 'old-entitlement' }); await pending; });
  expect(state.load).not.toHaveBeenCalled();
  expect(state.entry).not.toHaveBeenCalled();
  expect(await pending).toBeUndefined();
});

it('drops old account data even when a resource ignores its aborted signal', async () => {
  let finish!: (result: unknown) => void;
  state.load.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }))
    .mockResolvedValueOnce({ items: [{ id: 'new', title: '当前账号订单' }] });
  await render('orders');
  const oldSignal = state.load.mock.calls[0][1].signal as AbortSignal;
  state.user = { uid: 2 };
  await render('orders');
  expect(oldSignal.aborted).toBe(true);
  await act(async () => finish({ items: [{ id: 'old', title: '旧账号订单' }] }));
  expect(host.textContent).toContain('当前账号订单');
  expect(host.textContent).not.toContain('旧账号订单');
});

it('discards cancelled path progress and clears a previous error after account refresh', async () => {
  let finish!: (value: unknown) => void;
  const entity = { id: 'path', title: '路径', data: { items: [{ courseId: 'course', title: '课程', totalLessons: 10 }] } };
  state.learning.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }))
    .mockRejectedValueOnce(new Error('网络暂不可用'));
  const renderPath = () => root.render(createElement(PlatformLearningPath, { entity }));
  await act(async () => renderPath());
  expect(state.learning.mock.calls.map(([path]) => path)).toEqual(['/me/courses?v=3']);
  const oldSignal = state.learning.mock.calls[0][3] as AbortSignal;
  state.user = { uid: 1 };
  await act(async () => renderPath());
  expect(oldSignal.aborted).toBe(true);
  expect(host.textContent).toContain('网络暂不可用');
  state.learning.mockResolvedValueOnce({ items: [{ id: 'course', completedLessons: 2, totalLessons: 10, progressBps: 2000 }] });
  state.user = { uid: 1 };
  await act(async () => renderPath());
  expect(host.textContent).not.toContain('网络暂不可用');
  await act(async () => finish({ items: [{ id: 'course', completedLessons: 10, totalLessons: 10, progressBps: 10000 }] }));
  expect(host.textContent).toContain('整体进度 2/10');
  expect(host.textContent).not.toContain('整体进度 10/10');
  state.user = null;
  await act(async () => renderPath());
  expect(host.querySelector('.platform-learning-path small')).toBeNull();
});

it('requests only lesson progress for lesson paths, and both sources for mixed paths', async () => {
  const lesson = { lessonId: 'one', courseId: 'course', title: '课时' };
  const course = { courseId: 'other', title: '课程', totalLessons: 4 };
  state.learning.mockImplementation(async path => ({ items: path === '/me/progress'
    ? [{ lessonId: 'one', status: 'completed' }] : [{ id: 'other', totalLessons: 4, completedLessons: 2 }] }));
  const renderPath = (items: object[]) => act(async () => root.render(createElement(PlatformLearningPath, {
    entity: { id: 'path', title: '路径', data: { items } },
  })));
  await renderPath([lesson]);
  expect(state.learning.mock.calls.map(([path]) => path)).toEqual(['/me/progress']);
  expect(host.textContent).toContain('整体进度 1/1');
  state.learning.mockClear();
  await renderPath([lesson, course]);
  expect(state.learning.mock.calls.map(([path]) => path)).toEqual(['/me/courses?v=3', '/me/progress']);
  expect(host.textContent).toContain('整体进度 3/5');
});

it('switches a direct classroom lesson through shallow query state without reloading the course', async () => {
  window.history.replaceState({}, '', '/zh/platform/courses/course-1/learn/lesson-1?lesson=lesson-1&t=35&entry=fixture');
  state.user = null;
  state.load.mockResolvedValue({ items: [{ id: 'course-1', title: 'Course', data: { lessons: [] } }] });
  try {
    await renderInShell('course-lesson', { id: 'course-1', lessonId: 'lesson-1' });
    await act(async () => { await vi.dynamicImportSettled(); });
    const next = [...host.querySelectorAll('button')].find(button => button.textContent === '下一节')!;
    await act(async () => next.click());
    expect(state.replace).not.toHaveBeenCalled();
    expect(state.classroomQuery).toHaveBeenCalledExactlyOnceWith({ lesson: 'lesson-2', t: null }, { history: 'replace' });
    expect(state.load).toHaveBeenCalledTimes(1);
  } finally { window.history.replaceState({}, '', '/'); }
});

it('defaults new lessons to requiring access and accepts an explicit public choice', async () => {
  state.load.mockResolvedValue({ items: [{ id: 'intro-course', title: 'Course', data: { lessons: [] } }] });
  state.execute.mockResolvedValue({ lesson: { id: 'new-intro', status: 'published' } });
  await renderInShell('instructor-lesson-new', { id: 'intro-course' });
  await act(async () => { await vi.dynamicImportSettled(); });
  const click = async (label: string) => act(async () => [...host.querySelectorAll('button')].find(button => button.textContent === label)!.click());
  await click('图文课时');
  const selectedAccess = () => host.querySelector('.platform-lesson-create-details button[data-selected]')?.textContent;
  expect(selectedAccess()).toBe('权益课');
  expect(host.querySelector('.platform-lesson-access')?.closest('details')).toBeNull();
  await click('试看课');
  expect(selectedAccess()).toBe('试看课');
  await fillCourseField('课时标题（必填）', '引言');
  await click('发布课时');
  expect(state.execute).not.toHaveBeenCalled();
  expect(host.textContent).toContain('请先添加图文内容');
  // Switching editors must retain both the lesson body and its viewing access.
  await click('视频课时');
  await fillCourseField('课时内容（选填）', '第一节讲义');
  await click('图文课时');
  await click('发布课时');
  expect(state.execute).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
    payload: expect.objectContaining({ accessScope: 'public' }),
  }));
});

it('edits course classification and retains the old audience while dropping retired targets and trial selections', async () => {
  state.load.mockResolvedValue({ items: [{ id: 'preview-course', title: 'Course', data: {
    titleZh: '课程', status: 'published', enrollmentMode: 'purchase', currency: 'CNY', baseAmountMinor: 2500,
    presentation: { level: '入门学员', target: '独立复原', trialLessonIds: [] },
    lessons: [
      { id: 'visible', titleZh: '公开课时', accessScope: 'public', status: 'published' },
      { id: 'queued', titleZh: '候选课时', accessScope: 'public', liveAccessScope: 'entitled', status: 'published', reviewStatus: 'pending' },
      { id: 'intro', titleZh: '引言课时', accessScope: 'public', lessonType: 'introduction', status: 'published' },
    ],
  } }] });
  state.execute.mockResolvedValue({});
  await renderInShell('instructor-course', { id: 'preview-course' });
  await act(async () => { await vi.dynamicImportSettled(); });
  await chooseEditorTab('课程资料');
  expect(host.querySelector('.platform-course-trial-settings')).toBeNull();
  const input = (label: string) => [...host.querySelectorAll('label')].find(item => item.querySelector('span')?.textContent === label)?.querySelector('input');
  expect(input('适合人群')).toBeUndefined();
  expect(input('英文适合人群')).toBeUndefined();
  expect(input('中文目标水平')).toBeUndefined();
  expect(input('英文目标水平')).toBeUndefined();
  expect(input('适合水平')).toBeUndefined();
  expect(input('目标水平')).toBeUndefined();
  await chooseTeachingTag('三阶', '独立复原');
  const form = host.querySelector('.platform-instructor-course-info form')!;
  await act(async () => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
  const action = state.execute.mock.calls.find(([, input]) => input.action === 'save-instructor-course');
  expect(action?.[1].payload.presentation).toMatchObject({ level: '入门学员', tags: expect.arrayContaining([expect.any(String)]) });
  expect(action?.[1].payload.presentation).not.toHaveProperty('target');
  expect(action?.[1].payload.presentation).not.toHaveProperty('trialLessonIds');
});

it('publishes edits from a quiz draft without modifying the live copy during save', async () => {
  const { DomainForm } = await import('@/components/platform/PlatformForm');
  const { QUIZ_FIELDS } = await import('@/components/platform/PlatformFormDefinitions');
  const definition = PLATFORM_ROUTES.find(route => route.id === 'instructor-lesson-edit')!;
  const runAction = vi.fn().mockResolvedValue({});
  const entity = { id: 'quiz', title: '新测验', status: 'published', data: { titleZh: '新测验', editStatus: 'draft',
    passingScoreBps: 7000, questions: [{ type: 'boolean', promptZh: '新题', choices: [], answerKey: true, points: 1 }] } };
  await act(async () => root.render(createElement(DomainForm, {
    definition, busy: null, runAction, resourceId: 'course', entity,
    spec: { action: 'save-course-quiz', title: { zh: '编辑测验', en: 'Edit quiz' },
      fields: QUIZ_FIELDS.filter(field => field.key !== 'slug' && field.key !== 'status'), payloadBase: { lessonId: 'lesson', quizId: 'quiz' } },
  })));
  expect(host.querySelector('button[value=publish]')?.textContent).toBe('发布更新');
  await fillCourseField('分值', '3');
  const submit = async (selector: string) => {
    const submitter = host.querySelector<HTMLButtonElement>(selector)!;
    expect(submitter.disabled).toBe(false);
    await act(async () => submitter.form!.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter })));
  };
  await submit('button[type=submit]:not([value])');
  expect(runAction).toHaveBeenLastCalledWith('save-course-quiz', 'course', expect.objectContaining({ status: 'draft', quizId: 'quiz' }));
  await submit('button[value=publish]');
  expect(runAction).toHaveBeenLastCalledWith('save-course-quiz', 'course', expect.objectContaining({ status: 'published', quizId: 'quiz' }));
});

it('keeps the selected card while removing tags, focuses small smart-card replacement, and undoes a library deletion', async () => {
  state.myDirectory.mockReset().mockResolvedValue([{
    id: 42, kind: 'teacher', nameZh: '原讲师', nameEn: '', locationZh: '', locationEn: '', teachingMode: 'online',
    specialtiesZh: ['三阶', '专项训练'], specialtiesEn: [], descriptionZh: '原简介', descriptionEn: '',
    contacts: {}, website: '', wcaId: '', isVisible: false,
    images: [{ id: 1, url: '/library.png', kind: 'teaching', captionZh: '图库测试照片', captionEn: '' }],
    profileLayout: { template: 'bento', blocks: [
      { kind: 'identity', grid: { x: 0, y: 0, w: 2, h: 2 } },
      { kind: 'embed', id: 'small', grid: { x: 2, y: 0, w: 2, h: .5 }, source: 'wechat:example_cube',
        titleZh: '', titleEn: '', bodyZh: '', bodyEn: '' },
      { kind: 'card', id: 'gallery', titleZh: '相册', titleEn: '', bodyZh: '', bodyEn: '',
        grid: { x: 2, y: 1, w: 2, h: 1 } },
    ] },
  }]);
  state.load.mockResolvedValue({ items: [{ id: 'fixture', data: { instructorStatus: 'active', teacherEntryId: 42 } }] });
  await renderInShell('instructor-profile');
  await act(async () => { await vi.dynamicImportSettled(); });
  const click = async (selector: string) => act(() => {
    const button = host.querySelector<HTMLButtonElement>(selector);
    expect(button).not.toBeNull();
    button!.click();
  });
  const toolbar = async (label: string) => act(() => {
    const button = [...host.querySelectorAll<HTMLButtonElement>('.studio-tool-row button')].find(node => node.textContent?.trim() === label);
    expect(button).toBeDefined();
    button!.click();
  });

  await click('#identity .teacher-bento-hit');
  for (const tag of ['专项训练', '三阶']) {
    await click(`#identity button[aria-label="移除 ${tag}"]`);
    expect(host.querySelector('#identity[data-selected]')).not.toBeNull();
  }
  await toolbar('完成');
  await click('#profile-block-small .teacher-bento-hit');
  await toolbar('更换');
  expect(host.querySelector('.teacher-focus-card .teacher-embed-input input')).not.toBeNull();
  expect(host.querySelectorAll('.teacher-bento-grid > .teacher-bento-tile')).toHaveLength(3);
  expect(host.querySelector('.teacher-bento-grid')?.hasAttribute('data-reading')).toBe(false);
  expect(host.querySelector('.studio-replace-embed')).toBeNull();
  await act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })));
  expect(host.querySelector('.teacher-focus-card')).toBeNull();
  expect(host.querySelector('#profile-block-small[data-selected]')).not.toBeNull();
  await toolbar('更换');
  await click('.teacher-focus-card .teacher-embed-cancel');
  expect(host.querySelector('.teacher-focus-card')).toBeNull();
  expect(host.querySelector('#profile-block-small[data-selected] .teacher-smart-contact')?.textContent).toContain('example_cube');
  await toolbar('完成');
  await click('#profile-block-gallery .teacher-bento-hit');
  await toolbar('照片');
  await click('button[aria-label="删除图库照片：图库测试照片"]');
  expect(host.querySelector('.card-photo-choice')).toBeNull();
  await act(() => [...host.querySelectorAll<HTMLButtonElement>('.profile-builder-actions button')]
    .find(node => node.textContent?.trim() === '撤销')!.click());
  expect(host.querySelector('button[aria-label="图库测试照片"]')).not.toBeNull();
  await click('button[aria-label="图库测试照片"]');
  const card = () => host.querySelector<HTMLElement>('#profile-block-gallery .teacher-card')!;
  await toolbar('样式');
  for (const [label, position] of [['图上', 'top'], ['图下', 'bottom'], ['图左', 'left'], ['图右', 'right']]) {
    const icon = host.querySelector(`.studio-settings [aria-label="${label}"]`);
    expect(icon).not.toBeNull();
    await act(() => icon!.closest('button')!.click());
    expect(card().dataset.slotPosition).toBe(position);
  }
  const separator = card().querySelector('[role="separator"]')!;
  await act(() => separator.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })));
  expect(card().style.getPropertyValue('--card-media-ratio')).toBe('55%');
  await act(() => separator.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true })));
  expect(card().style.getPropertyValue('--card-media-ratio')).toBe('');
});

it('starts an unset instructor homepage with real profile details, and preserves a saved clear across reload', async () => {
  const profile = {
    id: 42, kind: 'teacher', nameZh: '申请讲师', nameEn: 'Applicant Teacher',
    locationZh: '杭州', locationEn: 'Hangzhou', teachingMode: 'in_person',
    specialtiesZh: ['二阶'], specialtiesEn: ['2×2'], descriptionZh: '申请时填写的二阶教学经历', descriptionEn: '',
    contacts: { wechat: 'application_cube', email: 'lessons@example.test' }, website: '', wcaId: '2023DEMO01',
    isVisible: false, images: [{ id: 9, url: '/library-photo.webp', kind: 'teaching', captionZh: '', captionEn: '' }], profileLayout: null,
  };
  state.myDirectory.mockReset().mockResolvedValue([profile]);
  state.load.mockResolvedValue({ items: [{ id: 'fixture', title: 'fixture', data: {
    instructorStatus: 'active', teacherEntryId: 42, application: { contact: 'private@example.test' },
  } }] });
  const open = async () => {
    await renderInShell('instructor-profile');
    await act(async () => { await vi.dynamicImportSettled(); });
  };
  const button = async (label: string, scope: ParentNode = host) => act(() => {
    const item = [...scope.querySelectorAll<HTMLButtonElement>('button')].find(node => node.textContent?.trim() === label);
    expect(item).toBeDefined();
    item!.click();
  });
  const tiles = () => host.querySelectorAll('.teacher-bento-grid > .teacher-bento-tile');

  await open();
  expect(tiles()).toHaveLength(3);
  expect(host.querySelector('#identity h1')?.textContent).toBe('申请讲师');
  expect(host.querySelector('#identity')?.textContent).toContain('申请时填写的二阶教学经历');
  expect(host.querySelector('#identity')?.textContent).toContain('杭州');
  expect(host.querySelector('#identity .identity-card-photo img')).toBeNull();
  expect(host.querySelector('#profile-block-turn-studio')).toBeNull();
  expect(host.querySelector('#contact a[href="mailto:lessons@example.test"]')).not.toBeNull();
  expect(host.querySelector('#contact')?.textContent).toContain('application_cube');
  expect(host.querySelector('.profile-builder-preview')?.textContent).not.toContain('private@example.test');
  expect(state.updateDirectory).not.toHaveBeenCalled();

  await button('清空组件');
  expect(tiles()).toHaveLength(0);
  await button('撤销', host.querySelector('.studio-tools')!);
  expect(tiles()).toHaveLength(3);
  await button('清空组件');
  state.updateDirectory.mockImplementation(async (_id, draft) => ({ ...profile, ...draft }));
  await button('保存资料');
  const saved = state.updateDirectory.mock.lastCall?.[1];
  expect(saved?.profileLayout).toMatchObject({ blocks: [], identityHidden: true, displayMode: 'canvas' });
  expect(saved).toMatchObject({ nameZh: profile.nameZh, images: profile.images, contacts: profile.contacts });
  await act(() => root.render(null));
  state.myDirectory.mockResolvedValue([{ ...profile, ...saved }]);
  await open();
  expect(tiles()).toHaveLength(0);
  expect(host.querySelector('.studio-tools')?.textContent).toContain('添加');
});


it.each([
  ['me-membership', { orderId: 'order/one' }, '/zh/platform/orders/order%2Fone'],
  ['event-detail', { id: 'order-two' }, '/zh/platform/orders/order-two'],
] as const)('keeps %s mounted and goes to the confirmed order without reloading the list', async (id, response, target) => {
  state.load.mockResolvedValue({ items: [{ id: 'item', title: 'Sample' }] });
  state.execute.mockResolvedValue(response);
  await render(id);
  state.load.mockClear();
  await act(async () => { await state.action!('create-order'); });
  expect(state.push).toHaveBeenCalledWith(target);
  expect(state.load).not.toHaveBeenCalled();
});

it('shows a changed ticket price and requests a fresh quote without navigating', async () => {
  state.load.mockResolvedValue({ items: [{ id: 'event', title: 'Sample' }] });
  state.execute.mockRejectedValueOnce(new OrderQuoteConflict('Order total changed'));
  await render('event-detail');
  await act(async () => {
    const next = await state.action!('create-order', undefined, { expectedCurrency: 'CNY', expectedTotalAmountMinor: 500 });
    expect(next).toEqual({ status: 'requote' });
  });
  expect(host.textContent).toContain('价格已变动，请重新确认。');
  expect(state.push).not.toHaveBeenCalled();
});

it('keeps the checkout step separate and sends guests back to it after signing in', async () => {
  const original = location.href;
  try {
    window.history.replaceState({}, '', '/zh/platform/courses/course?checkout=1');
    state.user = null;
    state.load.mockResolvedValue({ items: [{ id: 'course', title: '进阶', data: {
      enrollmentMode: 'purchase', lessons: [{ id: 'paid', accessScope: 'entitled' }],
    } }] });
    await render('course-detail');
    expect(host.querySelector('h1')?.textContent).toBe('课程结算');
    expect(host.querySelector('a.back-home')?.getAttribute('href')).toBe('/platform/courses/course');
    expect(host.textContent).toContain('登录后继续结算');
    expect(host.querySelector('form, .platform-course-directory')).toBeNull();
    expect(state.execute).not.toHaveBeenCalled();
  } finally { window.history.replaceState({}, '', original); }
});

it.each([false, true])('shows signature evidence and gates the instructor decision (signed %s)', async signed => {
  state.admin = true;
  const application = signed ? {
    pledgeAccepted: true, pledgeVersion: PLATFORM_INSTRUCTOR_PLEDGE_VERSION, pledgeAcceptedAt: '2026-12-13T08:30:00Z',
  } : {};
  state.load.mockResolvedValue({ items: [{ id: 'a1', title: 'Teacher', status: 'pending', data: { application } }] });
  await renderInShell('admin-application', { id: 'a1' });
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(host.textContent).toContain(signed ? '已签署' : '无签署记录');
  if (signed) expect(host.textContent).toContain(PLATFORM_INSTRUCTOR_PLEDGE_VERSION);
  expect(host.querySelector<HTMLButtonElement>('.platform-application-review-action.platform-button-primary')?.disabled).toBe(!signed);
});

it('asks before revoking an instructor and has no revoke action for historical records', async () => {
  const { PlatformEntityList } = await vi.importActual<typeof import('@/components/platform/PlatformEntityList')>('@/components/platform/PlatformEntityList');
  const definition = PLATFORM_ROUTES.find(route => route.id === 'admin-teachers')!;
  const onAction = vi.fn();
  const items = ['active', 'archived', 'unverified'].map(status => ({ id: status, status, title: '讲师' }));
  await act(async () => root.render(createElement(PlatformEntityList, { definition, items, onAction, actionBusy: null, redeemedCourseIds: new Set<string>() })));
  const buttons = [...host.querySelectorAll('button')].filter(item => item.textContent === '撤销讲师权限');
  expect(buttons).toHaveLength(1);
  const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
  await act(async () => buttons[0].click());
  expect(onAction).not.toHaveBeenCalled();
  await act(async () => buttons[0].click());
  expect(confirm).toHaveBeenCalledWith(expect.stringContaining('已有学习权益和订单将保留'));
  expect(onAction).toHaveBeenCalledWith('admin-delete', 'active', undefined);
});

it.each(['purchase', 'free', 'invite'])('keeps only existing learning access on a delisted %s course', async enrollmentMode => {
  const { PlatformCourseDetail } = await import('@/components/platform/PlatformCourseDetail');
  const { canCheckoutCourse } = await import('@/lib/platform-course-catalog');
  const lessons = [{ id: 'entitled', titleZh: '有权课时', accessScope: 'entitled' },
    { id: 'locked', titleZh: '旧试看', accessScope: 'public' }];
  const course = { id: 'course', title: '已下架课程', data: { isPublic: false, lessons, enrollmentMode,
    lessonAccess: [{ id: 'entitled', status: 'in_progress' }] } };
  expect(canCheckoutCourse(course)).toBe(false);
  await act(async () => root.render(createElement(PlatformCourseDetail, { course, lessons, actions: '加入课程' })));
  expect(host.querySelector('.platform-course-resume')?.getAttribute('href')).toBe('/platform/courses/course/learn/entitled');
  expect(host.querySelector('.platform-course-lesson-locked')?.tagName).toBe('SPAN');
  expect(host.querySelector('[aria-label="分享课程"]')).toBeNull();
  expect(host.textContent).not.toMatch(/购买课程|兑换课程|加入课程|免费试看/);
});
