// @vitest-environment jsdom
import { act, createElement, useState, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { PlatformActionId, PlatformActionResult } from '@/lib/platform-types';
import type { TeacherDirectoryEntry } from '@/lib/teacher-directory-api';

const state = vi.hoisted(() => ({
  user: null as null | { uid: number; name?: string }, locale: 'zh' as 'zh' | 'en', admin: false, load: vi.fn(), execute: vi.fn(), learning: vi.fn(), entry: vi.fn((path: string) => path), t: (zh: string) => zh, tEn: (_zh: string, en: string) => en,
  competitions: vi.fn(), competitionDetail: vi.fn(), myDirectory: vi.fn(), updateDirectory: vi.fn(), createDirectory: vi.fn(), replace: vi.fn(), prepareImage: vi.fn(), uploadImage: vi.fn(), managedQuizzes: vi.fn(), createUpload: vi.fn(), chunk: vi.fn(),
  action: null as null | ((action: PlatformActionId, id?: string, payload?: Record<string, unknown>) => Promise<PlatformActionResult | undefined>),
  classroomQuery: vi.fn(),
}));
vi.mock('@/hooks/useT', () => ({ useT: () => state.locale === 'en' ? state.tEn : state.t }));
vi.mock('@/hooks/useIsMobile', () => ({ useIsMobile: () => false }));
vi.mock('@/hooks/useEntryRouter', () => ({ useEntryRouter: () => ({ push: vi.fn(), replace: state.replace }) }));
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
    useQueryState: (_key: string, parser: { defaultValue?: unknown }) => useState(parser.defaultValue ?? null),
    useQueryStates: () => {
      const [query, setQuery] = useState(() => {
        const search = new URLSearchParams(window.location.search);
        return { lesson: search.get('lesson'), t: search.has('t') ? Number(search.get('t')) : null };
      });
      return [query, (next: typeof query, options: unknown) => {
        state.classroomQuery(next, options);
        setQuery(next);
      }];
    },
  };
});
vi.mock('@/lib/platform-gateway', async original => ({ ...await original<object>(), loadPlatformResource: state.load, executePlatformAction: state.execute, loadPlatformManagedQuizzes: state.managedQuizzes }));
vi.mock('@/lib/platform-learning', async original => ({ ...await original<object>(), platformLearningRequest: state.learning }));
vi.mock('@/components/platform/InstructorPayoutSettings', () => ({ InstructorPayoutSettings: () => createElement('div', {}, '收款方式') }));
vi.mock('@/lib/teacher-directory-api', async original => ({ ...await original<object>(), fetchMyTeacherDirectory: state.myDirectory, updateTeacherDirectoryEntry: state.updateDirectory, createTeacherDirectoryEntry: state.createDirectory, deleteTeacherDirectoryEntry: vi.fn() }));
vi.mock('@/lib/image-upload', () => ({ prepareImageUpload: state.prepareImage, uploadImageBlob: state.uploadImage }));
vi.mock('@/lib/drive-api', async original => ({ ...await original<object>(), createDriveUpload: state.createUpload, uploadDriveChunk: state.chunk }));
vi.mock('@/components/AppLink', () => ({ default: ({ children, href, className }: { children: ReactNode; href: string; className?: string }) => createElement('a', { href, className }, children) }));
vi.mock('@/components/PageBackLink', () => ({ default: ({ fallback, label }: { fallback: string; label?: string }) => createElement('a', { href: fallback, className: 'back-home', 'aria-label': label }) }));
vi.mock('@/components/LangToggle', () => ({ default: () => createElement('button', { type: 'button' }, 'Language') }));
vi.mock('@/components/platform/PlatformDomainActions', async () => {
  const { PlatformInstructorApplication, PlatformInstructorReview } = await import('@/components/platform/PlatformInstructorApplication');
  const { PlatformInstructorActions } = await import('@/components/platform/PlatformInstructorActions');
  return { PlatformDomainActions: (props: import('@/components/platform/PlatformActionTypes').CommonProps) => {
    state.action = props.runAction;
    if (['teacher-apply','teacher-apply-start'].includes(props.definition.id)) return createElement(PlatformInstructorApplication, props);
    if (props.definition.id === 'admin-application') return createElement(PlatformInstructorReview, props);
    if (['instructor-course-new', 'instructor-course', 'instructor-lesson-new'].includes(props.definition.id)) return createElement(PlatformInstructorActions, props);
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
const openFilters = async () => act(async () => host.querySelector<HTMLButtonElement>('.platform-filter-trigger')!.click());
const render = async (id: string) => {
  await act(async () => root.render(createElement(PlatformRouteView, { definition: PLATFORM_ROUTES.find(route => route.id === id)!, params })));
  await act(async () => { await vi.dynamicImportSettled(); });
};
const renderInShell = async (id: string, routeParams = params) => act(async () => root.render(createElement(PlatformNavigationContext, { value: true },
  createElement(PlatformRouteView, { definition: PLATFORM_ROUTES.find(route => route.id === id)!, params: routeParams }))));
beforeEach(() => { vi.clearAllMocks(); state.locale = 'zh'; state.execute.mockReset(); state.user = { uid: 1 }; state.admin = false; state.action = null; state.competitions.mockReset().mockResolvedValue({ competitions: [] }); state.load.mockResolvedValue({ items: [] }); localStorage.removeItem('cuberoot:platform:instructor-apply:v1:u1'); for (const uid of [1, 2]) localStorage.removeItem(`cuberoot:platform:course-create:v1:${uid}`); host = document.createElement('div'); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); });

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

it('uses mobile portrait cover on narrow screens when provided and preserves landscape-only covers', async () => {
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
        id: 'course-desktop-only',
        title: '仅横版封面课程',
        data: {
          presentation: {
            coverUrl: 'https://cdn.example.com/only-desktop.webp',
          },
        },
      },
    ],
  });
  await render('courses');
  const covers = [...host.querySelectorAll<HTMLElement>('.platform-course-catalog-courses .platform-course-card-cover')];
  expect(covers).toHaveLength(2);
  expect(covers[0].dataset.mobileCover).toBe('portrait');
  expect(covers[0].querySelector('source[media="(max-width: 600px)"]')?.getAttribute('srcset')).toBe('https://cdn.example.com/mobile.webp');
  expect(covers[0].querySelector('img')?.getAttribute('src')).toBe('https://cdn.example.com/desktop.webp');
  expect(covers[1].dataset.mobileCover).toBeUndefined();
  expect(covers[1].querySelector('source')).toBeNull();
  expect(covers[1].querySelector('img')?.getAttribute('src')).toBe('https://cdn.example.com/only-desktop.webp');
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
  const puzzle = host.querySelector(puzzleSelector);
  const topic = host.querySelector('.platform-course-toolbar button[aria-label="学习方向"]');
  expect(puzzle).not.toBeNull();
  expect(topic).not.toBeNull();
  const input = host.querySelector<HTMLInputElement>('input[aria-label="搜索课程名称、讲师或关键词"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '无匹配');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(host.querySelector(puzzleSelector)).toBe(puzzle);
  expect(host.querySelector('.platform-course-toolbar button[aria-label="学习方向"]')).toBe(topic);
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
  expect([...cards[0]!.querySelectorAll('.platform-course-card-label')].map(label => label.textContent)).toEqual(['入门复原', '速度提升', '高级']);
  expect(cards[0]?.querySelector('.platform-course-card-byline')?.textContent).toBe('测试讲师 011、测试讲师 012 等 3 位');
  expect(cards[4]?.querySelector('.platform-course-cover-count')).toBeNull();
  expect(cards.flatMap(card => [...card.querySelectorAll('a a, a button')])).toHaveLength(0);
  expect(cards[0]?.querySelector('progress')).toBeNull();
  expect(cards[1]?.querySelector<HTMLProgressElement>('.platform-catalog-card-footer progress')?.value).toBe(10);
  expect(host.querySelector('.platform-course-card-cover progress')).toBeNull();
  expect(host.querySelector('.platform-catalog-sort button')?.textContent).toBe('排序：最近更新');
  state.user = null;
  await render('courses');
  expect(host.querySelectorAll('.platform-course-catalog-grid')).toHaveLength(1);
  expect(host.querySelector('a[href="/platform/paths"]')).toBeNull();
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

const fillCourseField = async (name: string, value: string) => act(async () => {
  const label = [...host.querySelectorAll('label')].find(item => item.querySelector('span')?.textContent === name && item.querySelector('input, textarea'));
  const input = label?.querySelector<HTMLInputElement | HTMLTextAreaElement>('input, textarea');
  expect(input).toBeDefined();
  Object.getOwnPropertyDescriptor(input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value')!.set!.call(input, value);
  input!.dispatchEvent(new Event('input', { bubbles: true }));
});
const advanceCourse = async () => act(async () => host.querySelector('form.platform-course-wizard')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
const submitApplication = async () => act(async () =>
  host.querySelector('form.platform-application-form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
const currentCourseStep = () => host.querySelector('.platform-wizard-progress [aria-current="step"]')?.getAttribute('aria-label');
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
  expect(host.querySelector('.platform-course-toolbar .platform-search')).toBeNull();
  expect(host.querySelector('.platform-filter-panel')).toBeNull();
  expect(host.querySelectorAll('.platform-course-card')).toHaveLength(6);
  expect(host.querySelector('.platform-course-card-byline')?.textContent).toContain('示例讲师');
  expect(host.querySelector('.platform-course-cover-count')?.textContent).toContain('3 课时');
  expect(host.querySelector('.platform-course-card-byline')?.textContent).not.toContain('legacy');
  await openFilters();
  expect(host.querySelector('.platform-filter-panel')?.textContent).toContain('全部项目');
  expect(host.querySelector('.platform-filter-panel')?.textContent).toContain('全部学习方向');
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
  expect(host.querySelector('.platform-toolbar')).toBeNull();
  await openFilters();
  expect(host.querySelector('.platform-filter-panel')?.textContent).toContain('最近更新');
  expect(host.querySelector('.platform-filter-panel')?.textContent).toContain('标题');
  await clickFilterButton('标题');
  await clickFilterButton('应用筛选');
  expect(state.load).toHaveBeenLastCalledWith('paths', expect.objectContaining({ sort: 'title', page: 1 }));
  expect(host.textContent).toContain('进阶学习路径');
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
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(host.querySelectorAll('[data-search-scope="instructor-courses"]')).toHaveLength(1);
  expect(host.querySelector('.platform-route-header .platform-scoped-search--compact')).not.toBeNull();
  expect(host.querySelector('.platform-toolbar')).toBeNull();
  expect(host.querySelector('a[href="/platform/instructor/courses/new"]')?.textContent).toBe('创建课程');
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
    expect(host.querySelector('a[href="/platform/instructor/courses/new"]')).not.toBeNull();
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

it('opens the dedicated creation form only for an active instructor and navigates to the new course after saving', async () => {
  state.load.mockResolvedValue({ items: [{ id: 'fixture', title: 'Instructor', data: { instructorStatus: 'archived' } }] });
  await render('instructor-course-new');
  expect(host.querySelector('form.platform-domain-form')).toBeNull();
  expect(host.textContent).toContain('当前账号没有可用的讲师权限');
  state.user = { uid: 2 };
  state.load.mockResolvedValue({ items: [{ id: 'fixture', title: 'Instructor', data: { instructorStatus: 'active' } }] });
  await render('instructor-course-new');
  expect(host.querySelector('form.platform-domain-form')).not.toBeNull();
  const back = host.querySelector('.platform-route-header .back-home');
  expect(back?.getAttribute('aria-label')).toBe('返回讲师工作台');
  expect(back?.getAttribute('href')).toBe('/platform/instructor');
  expect(host.querySelectorAll('.platform-wizard-progress li')).toHaveLength(7);
  expect(currentCourseStep()).toBe('基本信息');
  expect(host.querySelector('button[aria-label="币种"]')).toBeNull();
  await advanceCourse();
  expect(currentCourseStep()).toBe('基本信息');
  await fillCourseField('课程链接标识（选填）', 'fixture-course');
  await fillCourseField('中文标题', '测试课程');
  await fillCourseField('英文标题', 'Fixture Course');
  for (const step of ['课程定位', '课程介绍', '课程封面', '课程大纲', '报名与定价']) {
    await advanceCourse();
    expect(currentCourseStep()).toBe(step);
  }
  expect(host.querySelector('button[aria-label="币种"]')).toBeNull();
  const enrollment = host.querySelector<HTMLButtonElement>('button[aria-label="报名方式"]')!;
  await act(async () => enrollment.click());
  const purchase = [...document.body.querySelectorAll<HTMLButtonElement>('.compact-select-popup[aria-label="报名方式"] [role="option"]')]
    .find(item => item.textContent === '购买')!;
  await act(async () => purchase.click());
  const currency = host.querySelector<HTMLButtonElement>('button[aria-label="币种"]')!;
  expect(currency.textContent).toContain('人民币（CNY）');
  expect(host.querySelectorAll('form .platform-form-select')).toHaveLength(2);
  await act(async () => currency.click());
  const currencies = [...document.body.querySelectorAll<HTMLButtonElement>('.compact-select-popup[aria-label="币种"] [role="option"]')];
  expect(currencies.map(item => item.textContent)).toEqual(['人民币（CNY）', '美元（USD）']);
  await act(async () => currencies[1].click());
  expect(currency.textContent).toContain('美元（USD）');
  state.execute.mockResolvedValue({ course: { id: 'new-course' } });
  await fillCourseField('基础价格（美元）', '12.34');
  await advanceCourse();
  expect(currentCourseStep()).toBe('确认创建');
  expect(host.querySelector('.platform-wizard-review')?.textContent).toContain('USD 12.34');
  expect(state.execute).not.toHaveBeenCalled();
  await advanceCourse();
  expect(state.execute).toHaveBeenCalledWith(expect.objectContaining({ id: 'instructor-course-new' }), expect.objectContaining({ action: 'save-instructor-course', resourceId: undefined, payload: expect.objectContaining({ slug: 'fixture-course', titleZh: '测试课程', currency: 'USD', baseAmountMinor: 1234 }) }));
  expect(state.replace).toHaveBeenCalledWith('/zh/platform/instructor/courses/new-course');
  expect(localStorage.getItem('cuberoot:platform:course-create:v1:2')).toBeNull();
});

it('uploads both course covers without dropping other form edits and waits for uploads before creating the course', async () => {
  state.load.mockResolvedValue({ items: [{ id: 'fixture', title: 'Instructor', data: { instructorStatus: 'active' } }] });
  state.prepareImage.mockImplementation(async (file: File) => ({ dataB64: file.name, mime: 'image/webp' }));
  const resolve = new Map<string, (image: { id: number; url: string }) => void>();
  state.uploadImage.mockImplementation((name: string) => new Promise(done => resolve.set(name, done)));
  await render('instructor-course-new');
  await fillCourseField('中文标题', '测试课程');
  await fillCourseField('英文标题', 'Fixture Course');
  await advanceCourse();
  await fillCourseField('中文适合人群', '入门');
  await advanceCourse();
  await advanceCourse();
  expect(currentCourseStep()).toBe('课程封面');
  const form = host.querySelector<HTMLFormElement>('form.platform-domain-form')!;
  const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const files = [...form.querySelectorAll<HTMLInputElement>('input[type="file"]')];
  expect(files).toHaveLength(2);
  await act(async () => {
    files.forEach((input, index) => {
      Object.defineProperty(input, 'files', { configurable: true, value: [new File(['test'], `cover-${index}.webp`, { type: 'image/webp' })] });
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
  });
  expect(submit.disabled).toBe(true);
  await advanceCourse();
  expect(currentCourseStep()).toBe('课程封面');
  expect(state.execute).not.toHaveBeenCalled();
  await act(async () => { resolve.get('cover-1.webp')!({ id: 2, url: 'https://api.example.com/portrait.webp' }); });
  expect(submit.disabled).toBe(true);
  await act(async () => { resolve.get('cover-0.webp')!({ id: 1, url: 'https://api.example.com/landscape.webp' }); });
  expect(submit.disabled).toBe(false);
  expect([...form.querySelectorAll('.platform-cover-preview img')].map(image => image.getAttribute('src'))).toEqual(['https://api.example.com/landscape.webp', 'https://api.example.com/portrait.webp']);
  await advanceCourse();
  expect(currentCourseStep()).toBe('课程大纲');
  await act(async () => [...form.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent === '添加章节')!.click());
  await fillCourseField('章节', '第一章');
  await act(async () => [...form.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent === '添加章节')!.click());
  expect([...form.querySelectorAll('label')].filter(label => label.querySelector('span')?.textContent === '章节')).toHaveLength(1);
  await advanceCourse();
  expect(currentCourseStep()).toBe('课程大纲');
  await fillCourseField('章节', '第二章');
  await advanceCourse();
  await advanceCourse();
  state.execute.mockResolvedValue({ course: { id: 'created' } });
  await act(async () => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
  expect(state.execute).toHaveBeenCalledWith(expect.objectContaining({ id: 'instructor-course-new' }), expect.objectContaining({ payload: expect.objectContaining({
    titleZh: '测试课程', slug: expect.stringMatching(/^fixture-course-[a-f0-9-]+$/), baseAmountMinor: 0,
    presentation: expect.objectContaining({ levelZh: '入门', coverUrl: 'https://api.example.com/landscape.webp', mobileCoverUrl: 'https://api.example.com/portrait.webp', outline: [{ label: '第一章' }, { label: '第二章' }] }),
  }) }));
});

it('restores the current step and both course introduction languages from an account-scoped local draft', async () => {
  state.load.mockResolvedValue({ items: [{ id: 'fixture', title: 'Instructor', data: { instructorStatus: 'active' } }] });
  await render('instructor-course-new');
  await fillCourseField('中文标题', '草稿课程');
  await fillCourseField('英文标题', 'Draft Course');
  await advanceCourse();
  await advanceCourse();
  await fillCourseField('中文摘要', '中文介绍');
  await act(async () => [...host.querySelectorAll<HTMLButtonElement>('.platform-wizard-copy-languages button')].find(button => button.textContent === 'English')!.click());
  await fillCourseField('英文摘要', 'English introduction');
  await act(async () => root.render(null));
  await render('instructor-course-new');
  expect(currentCourseStep()).toBe('课程介绍');
  expect([...host.querySelectorAll('textarea')].map(input => input.value)).toContain('中文介绍');
  await act(async () => [...host.querySelectorAll<HTMLButtonElement>('.platform-wizard-copy-languages button')].find(button => button.textContent === 'English')!.click());
  expect([...host.querySelectorAll('textarea')].map(input => input.value)).toContain('English introduction');
  await act(async () => [...host.querySelectorAll<HTMLButtonElement>('.platform-wizard-footer button')].find(button => button.textContent?.includes('上一步'))!.click());
  expect(currentCourseStep()).toBe('课程定位');
  await act(async () => root.render(null));
  state.user = { uid: 2 };
  await render('instructor-course-new');
  expect(currentCourseStep()).toBe('基本信息');
  expect([...host.querySelectorAll('input')].map(input => input.value)).not.toContain('草稿课程');
});

it('renders the managed course as a standalone editor without a redundant entity overview', async () => {
  state.managedQuizzes.mockResolvedValue({ items: [] });
  state.load.mockResolvedValue({ items: [{ id: 'course-test', title: '正在编辑的课程', data: {
    titleZh: '正在编辑的课程', titleEn: 'Editing course', slug: 'editing-course', currency: 'CNY', lessons: [
      { id: 'lesson-1', titleZh: '第一课', titleEn: 'First lesson', ordinal: 1, status: 'published', accessScope: 'public', slug: 'first-lesson' },
      { id: 'lesson-2', titleZh: '第二课', titleEn: 'Second lesson', ordinal: 2, status: 'draft', accessScope: 'entitled', slug: 'second-lesson' },
    ],
  } }] });
  await renderInShell('instructor-course', { id: 'course-test' });
  await act(async () => { await vi.dynamicImportSettled(); });
  const header = host.querySelector('.platform-instructor-course-editor-page .platform-route-header');
  expect(header?.querySelector('.back-home')?.getAttribute('aria-label')).toBe('返回讲师课程');
  expect(header?.querySelector('.back-home')?.getAttribute('href')).toBe('/platform/instructor/courses');
  expect(header?.querySelector('h1')?.classList.contains('sr-only')).toBe(true);
  expect(host.querySelector('.platform-instructor-course-toolbar h2')?.textContent).toBe('正在编辑的课程');
  expect([...host.querySelectorAll<HTMLInputElement>('form input')].some(input => input.value === '正在编辑的课程')).toBe(true);
  expect(host.querySelector('.platform-course-editor-heading')?.textContent).toContain('课时与测验');
  const manager = host.querySelector('.platform-instructor-lesson-manager')!;
  const courseInfo = host.querySelector('.platform-instructor-course-info')!;
  expect(manager.compareDocumentPosition(courseInfo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(manager.querySelector('.platform-course-editor-heading a')).toBeNull();
  expect(manager.textContent).not.toContain('新增课时');
  expect(manager.querySelector('form')).toBeNull();
  const lessonRows = [...manager.querySelectorAll('.platform-instructor-lesson-row')];
  expect(lessonRows).toHaveLength(2);
  expect(lessonRows[0].textContent).toContain('已发布');
  expect(state.managedQuizzes).not.toHaveBeenCalled();
  await act(async () => lessonRows[0].querySelector<HTMLButtonElement>('.platform-instructor-lesson-toggle')!.click());
  expect(lessonRows[0].querySelector('form')).not.toBeNull();
  expect(lessonRows[1].querySelector('form')).toBeNull();
  expect(state.managedQuizzes).toHaveBeenCalledTimes(1);
  expect(state.managedQuizzes).toHaveBeenCalledWith(expect.objectContaining({ lessonId: 'lesson-1' }));
  expect(courseInfo.textContent).toContain('归档课程');
  expect(state.execute).not.toHaveBeenCalled();
});

it('offers the first lesson from the managed course when it has no lessons', async () => {
  state.load.mockResolvedValue({ items: [{ id: 'empty-course', title: '空课程', data: { titleZh: '空课程', titleEn: 'Empty course', lessons: [] } }] });
  await renderInShell('instructor-course', { id: 'empty-course' });
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(host.querySelector('.platform-instructor-lesson-manager')).toBeNull();
  expect(host.querySelector('.platform-instructor-course-info form')).not.toBeNull();
  expect(host.querySelector('a[href="/platform/instructor/courses/empty-course/lessons/new"]')?.textContent).toBe('新增课时');
});

it('assigns course difficulty with tags and leaves viewing access in the lesson forms', async () => {
  state.load.mockResolvedValue({ items: [{ id: 'trial-course', title: '课程', data: { titleZh: '课程', titleEn: 'Course', slug: 'trial-course', status: 'published', baseAmountMinor: 100, currency: 'CNY', enrollmentMode: 'purchase', presentation: { level: 'beginner' }, lessons: [
    { id: 'intro', slug: 'intro-1', titleZh: '引言', accessScope: 'public', status: 'published' },
    { id: 'first', slug: 'lesson-1', titleZh: '第一课', accessScope: 'entitled', status: 'published' },
    { id: 'second', slug: 'lesson-2', titleZh: '第二课', accessScope: 'public', status: 'published' },
    { id: 'archived', titleZh: '已归档课时', accessScope: 'entitled', status: 'archived' },
  ] } }] });
  state.execute.mockResolvedValue({ course: { id: 'trial-course' } });
  await renderInShell('instructor-course', { id: 'trial-course' });
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(host.querySelector('.platform-course-trial-settings')).toBeNull();
  const level = [...host.querySelectorAll<HTMLButtonElement>('.platform-course-tag-editor button')].find(button => button.textContent === '进阶')!;
  await act(async () => level.click());
  expect(level.getAttribute('aria-pressed')).toBe('true');
  expect(state.execute).not.toHaveBeenCalled();
  await act(async () => host.querySelector('.platform-instructor-course-info form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
  expect(state.execute).toHaveBeenCalledWith(expect.objectContaining({ id: 'instructor-course' }), expect.objectContaining({ action: 'save-instructor-course', resourceId: 'trial-course', payload: expect.objectContaining({ presentation: expect.objectContaining({ level: 'beginner', tags: ['level:intermediate'] }) }) }));
});

it('uploads a video before publishing an independent lesson and keeps its course scope', async () => {
  const key = 'cuberoot:platform:lesson-create:v1:1:course-upload-test';
  localStorage.setItem(key, JSON.stringify({ slug: 'lesson-draft', ordinal: 1, accessScope: 'public', titleZh: '', titleEn: '', bodyZh: '', bodyEn: '', mode: 'video' }));
  state.load.mockResolvedValue({ items: [{ id: 'course-upload-test', title: '测试课程', data: { enrollmentMode: 'purchase', lessons: [{ ordinal: 2 }, { ordinal: 9 }, { ordinal: 4 }] } }] });
  state.createUpload.mockResolvedValue({ id: 'upload-fixture', nodeId: 'node-fixture', receivedBytes: 0, chunkBytes: 4 });
  state.chunk.mockResolvedValue({ offset: 4, complete: true, nodeId: 'node-fixture' });
  state.execute.mockResolvedValue({ lesson: { id: 'new-lesson' } });
  await renderInShell('instructor-lesson-new', { id: 'course-upload-test' });
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(host.querySelector('.back-home')?.getAttribute('aria-label')).toBe('返回课程管理');
  expect(host.querySelector('.back-home')?.getAttribute('href')).toBe('/platform/instructor/courses/course-upload-test');
  expect([...host.querySelectorAll('.platform-lesson-create-details label span')].map(label => label.textContent)).toEqual(['中文标题', '英文标题', '中文课时内容', '英文课时内容']);
  expect(host.querySelector('.platform-lesson-create-details select')).toBeNull();
  expect(host.querySelector('.platform-lesson-create-details button[data-selected]')?.textContent).toBe('试看课');
  expect(host.querySelector('.platform-lesson-create-details input[type=number]')).toBeNull();
  const publish = [...host.querySelectorAll('button')].find(button => button.textContent === '提交审核')!;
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
  await fillCourseField('中文标题', '新课时');
  await fillCourseField('中文课时内容', '**讲义**');
  expect(JSON.parse(localStorage.getItem(key)!).titleZh).toBe('新课时');
  await act(async () => publish.click());
  expect(state.execute).toHaveBeenCalledWith(expect.objectContaining({ id: 'instructor-lesson-new' }), expect.objectContaining({ action: 'save-course-lesson', resourceId: 'course-upload-test', payload: expect.objectContaining({ titleZh: '新课时', titleEn: '新课时', ordinal: 10, appendToCourse: true, driveVideo: 'node-fixture', status: 'published' }) }));
  expect(state.execute.mock.calls.at(-1)?.[1].payload).toMatchObject({ accessScope: 'public', bodyZh: { markdown: '**讲义**' } });
  expect(state.replace).toHaveBeenCalledWith('/zh/platform/instructor/courses/course-upload-test');
  expect(localStorage.getItem(key)).toBeNull();
});

it('shows a submitted publication as pending and gives administrators explicit decision controls', async () => {
  const { PlatformContentReview } = await import('@/components/platform/PlatformContentReview');
  const runAction = vi.fn().mockResolvedValue({});
  const entity = { id: 'review-course', title: '待审核课程', status: 'draft', data: {
    reviewId: 'review-1', reviewStatus: 'pending', titleZh: '待审核课程', reviewTargetStatus: 'published',
    reviewMetadata: { currency: 'CNY', baseAmountMinor: 1000 }, descriptionZh: '课程介绍',
  } };
  await act(async () => root.render(createElement(PlatformContentReview, { entity, courseId: entity.id, admin: false, busy: null, runAction })));
  expect(host.textContent).toContain('待审核');
  expect(host.textContent).toContain('撤回审核');
  expect(host.textContent).not.toContain('审核通过并发布');
  await act(async () => root.render(createElement(PlatformContentReview, { entity, courseId: entity.id, admin: true, busy: null, runAction })));
  expect(host.textContent).toContain('课程介绍');
  const reject = [...host.querySelectorAll('button')].find(button => button.textContent === '驳回')!;
  expect(reject.disabled).toBe(true);
  const approve = [...host.querySelectorAll('button')].find(button => button.textContent === '审核通过并发布')!;
  await act(async () => approve.click());
  expect(runAction).toHaveBeenCalledWith('decide-content-review', entity.id, { reviewId: 'review-1', decision: 'approved', note: '' });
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
  ] });
  state.competitionDetail.mockResolvedValue({ competition: { id: upcoming.id, offlineVenue: { city: '北京', address: '先锋场馆' } } });
  await render('events');
  expect(host.querySelector('.platform-catalog-header [role="status"]')?.textContent).toBe('共 2 场活动');
  expect([...host.querySelectorAll('.platform-event-group-label')].map(node => node.textContent)).toEqual(['进行中与即将开始', '往期活动']);
  await vi.waitFor(async () => {
    await act(async () => { await vi.dynamicImportSettled(); });
    expect(host.querySelector('[data-event-state="ended"] .platform-event-organizer')?.textContent).toBe('主办方 魔方协会');
    expect(host.querySelector('[data-event-state="upcoming"] .platform-event-format')?.textContent).toBe('线下活动 · 北京 · 先锋场馆');
  }, { timeout: 2000 });
  const pastCard = host.querySelector('[data-event-state="ended"]')!;
  expect(pastCard.querySelector('time')?.textContent).toBe('2020-01-02 00:05');
  expect(pastCard.querySelectorAll('time')).toHaveLength(1);
  expect(pastCard.querySelector('.platform-event-format')?.textContent).toBe('线上赛 · 视频监考');
  expect(pastCard.querySelectorAll('.platform-event-projects svg')).toHaveLength(4);
  expect(pastCard.querySelector('.platform-event-projects li:last-child')?.textContent).toBe('+1');
  expect(pastCard.querySelector('a')?.getAttribute('href')).toBe('/competitions/past#competition-results');

  await act(async () => host.querySelector<HTMLButtonElement>('button[aria-label="活动形式"]')!.click());
  await act(async () => [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')].find(option => option.textContent === '线下')!.click());
  expect(host.querySelector('.platform-catalog-header [role="status"]')?.textContent).toBe('找到 1 场活动');
  expect(host.querySelector('.platform-event-group-label')).toBeNull();
  expect(host.querySelector('.platform-event-card h2')?.textContent).toBe('魔方聚会');
  expect(host.querySelector('.platform-event-format')?.textContent).toBe('线下活动 · 北京 · 先锋场馆');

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
  expect(host.querySelector('h1')?.classList.contains('sr-only')).toBe(id === 'leaderboard');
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

it.each(['course-section-introduction', 'course-section-trial', 'course-section-core', 'course-lesson'])('shows a fixed course detail back link in the classroom on %s', async id => {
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
  await fillApplicationField('city', '上海');
  await clickApplicationButton('线上', 'button[role="radio"]');
  expect(host.querySelector('[data-application-field="city"]')).toBeNull();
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
  await render('teacher-apply-start');
  expect(host.querySelector('.platform-admission-specialties')?.textContent).toContain('比赛心态');
  expect(specialtyOption('333')?.getAttribute('aria-pressed')).toBe('true');
  await clickApplicationButton('线上', 'button[role="radio"]');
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
      contact: 'demo@example.test', profileDeferred: true,
    },
  });
  expect(localStorage.getItem('cuberoot:platform:instructor-apply:v1:u1')).toBeNull();
  expect(state.createDirectory).not.toHaveBeenCalled();
  expect(state.updateDirectory).not.toHaveBeenCalled();
  expect(state.replace).toHaveBeenCalledWith('/platform/teachers/apply');
});

it('uses one English name for the application and hides the duplicate when reopening it', async () => {
  state.locale = 'en';
  state.user = { uid: 1, name: 'Account name' };
  state.load.mockResolvedValue({ items: [], instructorHomepageDraft: true });
  state.execute.mockResolvedValue({ ok: true });
  const nameInputs = () => [...host.querySelectorAll<HTMLInputElement>('.platform-application-names input')];
  await render('teacher-apply-start');
  const [name, chineseName] = nameInputs();
  expect(name.labels?.[0]?.textContent).toBe('Name');
  expect(name.getAttribute('aria-required')).toBe('true');
  expect(name.placeholder).toBe('Preferred or full name');
  expect(name.value).toBe('Account name');
  expect(chineseName.labels?.[0]?.textContent).toBe('Chinese nameOptional');
  expect(chineseName.getAttribute('aria-required')).toBe('false');
  expect(chineseName.placeholder).toBe('If you also teach in Chinese');
  expect(chineseName.value).toBe('');
  expect(host.querySelector<HTMLInputElement>('[data-application-field="city"]')?.placeholder).toBe('e.g. London, New York, Singapore');
  expect(host.querySelector<HTMLTextAreaElement>('[data-application-field="contact"]')?.placeholder)
    .toBe('Email, Discord, WhatsApp, or phone — used for review only, never published');

  await fillApplicationField('publicNameEn', '');
  await submitApplication();
  expect(name.getAttribute('aria-invalid')).toBe('true');
  expect(chineseName.getAttribute('aria-invalid')).toBe('false');
  expect(host.textContent).toContain('Enter your name');
  await fillApplicationField('publicNameEn', 'Alex Lee');
  await fillApplicationField('city', 'London');
  await act(async () => specialtyOption('333')!.click());
  await fillApplicationField('experience', 'Weekly group lessons');
  await fillApplicationField('contact', 'alex@example.test');
  await submitApplication();
  const application = state.execute.mock.calls[0][1].payload;
  expect(application).toMatchObject({ publicName: 'Alex Lee', publicNameEn: 'Alex Lee', city: 'London' });

  state.load.mockResolvedValue({ items: [{ id: 'english-app', title: 'Application', status: 'rejected', data: { application } }] });
  await render('teacher-apply');
  const names = [...host.querySelectorAll('.platform-application-details dt')].filter(label => /(?:Chinese name|^Name$)/.test(label.textContent ?? ''));
  expect(names.map(label => [label.textContent, label.nextElementSibling?.textContent])).toEqual([['Name', 'Alex Lee']]);
  await render('teacher-apply-start');
  expect(nameInputs().map(input => input.value)).toEqual(['Alex Lee', '']);
});

it('prefers English directory details and keeps each name in its own field', async () => {
  state.locale = 'en';
  state.load.mockResolvedValue({ items: [{ id: 'directory-profile', title: 'Profile', data: { directoryProfiles: [{
    nameZh: '李教练', nameEn: 'Alex Lee', locationZh: '伦敦', locationEn: 'London',
    specialtiesZh: ['二阶'], specialtiesEn: ['3×3'], teachingMode: 'both',
  }] } }], instructorHomepageDraft: true });
  state.execute.mockResolvedValue({ ok: true });
  await render('teacher-apply-start');
  const preview = host.querySelector('.platform-application-preview-identity > div')!;
  expect([...preview.children].map(node => node.textContent)).toEqual(['Alex Lee', '李教练']);
  expect(host.querySelector<HTMLInputElement>('[data-application-field="city"]')?.value).toBe('London');
  expect(specialtyOption('333')?.getAttribute('aria-pressed')).toBe('true');
  expect(specialtyOption('222')?.getAttribute('aria-pressed')).toBe('false');
  await fillApplicationField('publicNameEn', 'Alex Chen');
  await fillApplicationField('publicName', '陈教练');
  expect([...preview.children].map(node => node.textContent)).toEqual(['Alex Chen', '陈教练']);
  await fillApplicationField('experience', 'Weekly group lessons');
  await fillApplicationField('achievements', 'Recorded workshop');
  await fillApplicationField('contact', 'alex@example.test');
  await submitApplication();
  const application = state.execute.mock.calls[0][1].payload;
  expect(application).toMatchObject({ publicNameEn: 'Alex Chen', publicName: '陈教练' });
  state.load.mockResolvedValue({ items: [{ id: 'english-app', title: 'Application', status: 'pending', data: { application } }] });
  await render('teacher-apply');
  const details = [...host.querySelectorAll('.platform-application-details dt')];
  expect(details.slice(0, 2).map(label => [label.textContent, label.nextElementSibling?.textContent]))
    .toEqual([['Name', 'Alex Chen'], ['Chinese name', '陈教练']]);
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
    await fillCourseField('中文名称', '跨模式草稿');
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
  const cardName = host.querySelector<HTMLInputElement>('#identity h1 input[aria-label="中文名称"]');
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
  expect(host.querySelector('a[href="/platform/teachers/apply"]')).toBeNull();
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
  expect(host.textContent).toContain('Instructor access required');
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
    .mockResolvedValueOnce({ items: [] })
    .mockRejectedValueOnce(new Error('网络暂不可用'))
    .mockResolvedValueOnce({ items: [] });
  const renderPath = () => root.render(createElement(PlatformLearningPath, { entity }));
  await act(async () => renderPath());
  const oldSignal = state.learning.mock.calls[0][3] as AbortSignal;
  state.user = { uid: 1 };
  await act(async () => renderPath());
  expect(oldSignal.aborted).toBe(true);
  expect(host.textContent).toContain('网络暂不可用');
  state.learning.mockResolvedValueOnce({ items: [{ id: 'course', completedLessons: 2, totalLessons: 10, progressBps: 2000 }] })
    .mockResolvedValueOnce({ items: [] });
  state.user = { uid: 1 };
  await act(async () => renderPath());
  expect(host.textContent).not.toContain('网络暂不可用');
  await act(async () => finish({ items: [{ id: 'course', completedLessons: 10, totalLessons: 10, progressBps: 10000 }] }));
  expect(host.textContent).toContain('整体进度 2/10');
  expect(host.textContent).not.toContain('整体进度 10/10');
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
  state.execute.mockResolvedValue({ lesson: { id: 'new-intro' } });
  await renderInShell('instructor-lesson-new', { id: 'intro-course' });
  await act(async () => { await vi.dynamicImportSettled(); });
  const click = async (label: string) => act(async () => [...host.querySelectorAll('button')].find(button => button.textContent === label)!.click());
  await click('图文课时');
  const selectedAccess = () => host.querySelector('.platform-lesson-create-details button[data-selected]')?.textContent;
  expect(selectedAccess()).toBe('权益课');
  await click('试看课');
  expect(selectedAccess()).toBe('试看课');
  await fillCourseField('中文标题', '引言');
  await click('提交审核');
  expect(state.execute).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
    payload: expect.objectContaining({ accessScope: 'public' }),
  }));
});

it('edits audience fields and omits legacy targets and trial selections', async () => {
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
  expect(host.querySelector('.platform-course-trial-settings')).toBeNull();
  const input = (label: string) => [...host.querySelectorAll('label')].find(item => item.querySelector('span')?.textContent === label)?.querySelector('input');
  expect(['中文适合人群', '英文适合人群'].map(label => input(label)?.value)).toEqual(['入门学员', '入门学员']);
  expect(input('中文目标水平')).toBeUndefined();
  expect(input('英文目标水平')).toBeUndefined();
  expect(input('适合水平')).toBeUndefined();
  expect(input('目标水平')).toBeUndefined();
  const form = host.querySelector('.platform-instructor-course-info form')!;
  await act(async () => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
  const action = state.execute.mock.calls.find(([, input]) => input.action === 'save-instructor-course');
  expect(action?.[1].payload.presentation).toMatchObject({ level: '入门学员' });
  expect(action?.[1].payload.presentation).not.toHaveProperty('target');
  expect(action?.[1].payload.presentation).not.toHaveProperty('trialLessonIds');
});

it('reads a pending quiz in both roles and displays its live question comparison for administrators', async () => {
  const { PlatformContentReview } = await import('@/components/platform/PlatformContentReview');
  const runAction = vi.fn().mockResolvedValue({});
  const entity = { id: 'quiz', title: '新测验', data: {
    titleZh: '新测验', reviewId: 'review-quiz', reviewStatus: 'pending', passingScoreBps: 7000,
    questions: [{ promptZh: '新题', choices: ['选项甲', '选项乙'], answerKey: 1, explanation: '新解析' }],
    reviewBase: { titleZh: '旧测验', passingScoreBps: 6000, questions: [{ promptZh: '旧题', choices: ['旧选项'], explanation: '旧解析' }] },
  } };
  await act(async () => root.render(createElement(PlatformContentReview, { entity, courseId: 'course', quiz: true, admin: false, busy: null, runAction })));
  expect(host.textContent).toContain('新解析');
  expect(host.textContent).toContain('撤回审核');
  await act(async () => root.render(createElement(PlatformContentReview, { entity, courseId: 'course', quiz: true, admin: true, busy: null, runAction })));
  expect(host.textContent).toContain('60%');
  expect(host.textContent).toContain('70%');
  expect(host.textContent).toContain('旧选项');
  expect(host.textContent).toContain('选项乙');
  expect(host.textContent).toContain('旧解析');
  expect(host.textContent).toContain('新解析');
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
