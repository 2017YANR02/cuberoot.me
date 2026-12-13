// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';

const mocks = vi.hoisted(() => ({
  stage: vi.fn(),
  selectStage: vi.fn(),
  learning: vi.fn(),
  user: { uid: 1, name: '学员' } as { uid: number; name: string } | null,
  teachers: vi.fn(),
  sessionToken: vi.fn(),
  learningContexts: vi.fn(),
  load: vi.fn(),
  media: vi.fn(),
  settings: vi.fn(),
  saveSettings: vi.fn(),
}));

vi.mock('@/lib/platform-learning', async original => ({
  ...await original<typeof import('@/lib/platform-learning')>(), platformLearningRequest: mocks.learning,
}));
vi.mock('@/lib/platform-timer-stage', () => ({ readTimerStage: vi.fn(async () => null) }));
vi.mock('@/lib/platform-stage-preference', () => ({ accountLearningStage: mocks.stage, selectAccountStage: mocks.selectStage }));
vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));
vi.mock('@/lib/auth-store', () => ({ useAuthUser: () => mocks.user, useOwnerKey: () => mocks.user ? 'u1' : '', useIsAdmin: () => false, getSessionToken: mocks.sessionToken, nextQuery: (path: string) => `?next=${encodeURIComponent(path)}` }));
vi.mock('@/lib/teacher-directory-api', () => ({ fetchTeacherDirectory: mocks.teachers }));
vi.mock('@/lib/teaching-saas-api', () => ({ listTeachingLearningContexts: mocks.learningContexts }));
vi.mock('@/lib/platform-gateway', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/platform-gateway')>(), loadPlatformResource: mocks.load, loadPlatformLessonMedia: mocks.media, platformMediaBrowserUrl: (url: string) => url, PlatformPermissionError: class extends Error {} }));
vi.mock('@/lib/platform-homepage', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/platform-homepage')>(), loadHomepageSettings: mocks.settings, saveHomepageSettings: mocks.saveSettings }));
vi.mock('@/components/AppLink', () => ({ default: ({ prefetch: _prefetch, children, ...props }: React.ComponentProps<'a'> & { prefetch?: boolean; children: ReactNode }) => createElement('a', props, children) }));
vi.mock('next/image', () => ({ default: ({ src, alt, className, onError, unoptimized }: React.ComponentProps<'img'> & { unoptimized?: boolean }) => createElement('img', { src, alt, className, onError, 'data-unoptimized': unoptimized || undefined }) }));

import { PLATFORM_TIMER_EVENTS } from '@cuberoot/shared/platform';
import { EVENTS, fromWcaSpelling } from '@cuberoot/shared/timer/types';
import { storeStageAssessment } from '@/lib/platform-stage-assessment';
import { notifyHomework } from '@/lib/platform-timer-task';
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
  mocks.selectStage.mockReset().mockImplementation(async (_signal, stage) => ({ stage }));
  mocks.learning.mockReset().mockResolvedValue({ items: [] });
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

async function withHome(verify: (host: HTMLDivElement) => void | Promise<void>, query?: string) {
  const host = document.createElement('div');
  const root = createRoot(host);
  document.body.append(host);
  try {
    await act(async () => root.render(landingWithQueryState(query)));
    await verify(host);
    expect(host.querySelector('#study-training-title, .study-task-list, .study-task-check')).toBeNull();
    expect(host.textContent).not.toMatch(/今日练习|示例安排|计时完成后，回到这里勾选/);
  } finally {
    await act(async () => root.unmount());
    host.remove();
  }
}

function measurement(owner = 'guest') {
  storeStageAssessment(owner, { stage: 'sub60', ao5Ms: 34280,
    solves: Array.from({ length: 5 }, () => ({ ms: 34280, penalty: 'ok' })), measuredAt });
}

it('prerenders the greeting without a daily practice skeleton', () => {
  mocks.user = null;
  const host = document.createElement('div');
  host.innerHTML = renderToString(createElement(NuqsTestingAdapter, { children: createElement(PlatformPage) }));
  expect(host.querySelector('h1')?.textContent).toContain('从测 5 把开始');
  expect(host.querySelector('.study-task, .study-agenda')).toBeNull();
  expect(host.querySelector('.study-stage')?.getAttribute('aria-busy')).toBe('true');
  expect(mocks.load).not.toHaveBeenCalled();
});

it('shows a guest onboarding, course previews, and upcoming events', async () => {
  mocks.user = null;
  const upcoming = { id: 'event-42', title: '未来活动', data: { startsAt: new Date(Date.now() + 86400000).toISOString() } };
  mocks.load.mockImplementation(async resource => ({
    items: resource === 'courses' ? [publicCourse] : resource === 'events' ? [upcoming] : [],
  }));
  await withHome(host => {
    expect(host.querySelector('.study-intro')?.textContent).toContain('测 5 把，找到你的起点');
    expect(host.querySelector('.study-intro-actions .platform-button-primary')?.textContent).toBe('测试成绩');
    expect(host.querySelector('.study-intro-actions .platform-button-primary')?.getAttribute('href')).toContain('event=333&assess=stage');
    expect(host.querySelector('.study-agenda')).toBeNull();
    expect(mocks.load.mock.calls.some(([, options]) => options?.trialOnly)).toBe(false);
    expect(host.querySelector('.study-courses')?.textContent).toContain('可试听');
    expect(host.querySelector('.study-explore a[href="/platform/events/event-42"]')?.textContent).toBe('未来活动');
  });
});

it('keeps the instructor, lesson count and course labels separate in recommendations', async () => {
  mocks.user = null;
  const name = 'Zihao Yan (闫子豪)';
  const course = { ...publicCourse, title: 'SQ1 \u00b7 入门', data: {
    ...publicCourse.data, lessonCount: 1, instructors: [{ displayName: name }],
    presentation: { tags: ['puzzle:sq1', 'topic:beginner'] },
  } };
  mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? [course] : [] }));
  await withHome(host => {
    const card = host.querySelector('.study-courses .platform-course-card')!;
    expect(card.querySelector('.platform-course-cover-count')?.textContent).toBe('1 课时');
    expect(card.querySelector('.platform-course-card-byline')?.textContent).toBe(name);
    expect([...card.querySelectorAll('.platform-course-card-label')].map(label => label.textContent))
      .toEqual(['SQ1', '入门复原', '可试听']);
    expect(card.textContent).not.toMatch(/[\u00b7\u2022]/u);
  });
});

it('limits recommendations to four distinct courses and keeps the complete catalog link and trial', async () => {
  mocks.user = null;
  const all = Array.from({ length: 9 }, (_, i) => ({ id: String(i), title: 'Course ' + i, status: 'published' }));
  mocks.load.mockImplementation(async (resource, options) => {
    if (resource !== 'courses') return { items: [] };
    if (options.trialOnly) return { items: [publicCourse] };
    return options.puzzle ? { items: [publicCourse, all[0]] } : { items: all, total: 32 };
  });
  await withHome(host => {
    expect(host.querySelector('#study-courses-title')?.textContent).toBe('推荐课程');
    expect([...host.querySelectorAll('.study-courses .platform-course-card-link')].map(a => a.textContent))
      .toEqual(['三阶入门', 'Course 0', 'Course 1', 'Course 2']);
    expect(host.querySelector('.study-courses .platform-pagination')).toBeNull();
    expect(host.querySelector('.study-courses .study-heading a')?.getAttribute('href')).toBe('/platform/courses');
    expect(mocks.load.mock.calls.some(([, options]) => options?.trialOnly)).toBe(false);
  }, '?page=2');
});

it('orders by puzzle and stage, then prefers new material and different instructors', async () => {
  const course = (title: string, teacher: string, level = 'intermediate', puzzle = '333') => ({
    id: title, title, status: 'published', data: { lessonCount: 2, instructors: [{ id: teacher }], presentation: { tags: ['puzzle:' + puzzle, 'level:' + level] } },
  });
  const all = [
    course('其他项目', 'e', 'intermediate', '444'), course('初学', 'd', 'beginner'),
    course('学过', 'd'), course('十字', 'a'), course('配对', 'a'), course('入槽', 'b'),
    course('稳定 30 秒', 'c'), { ...course('空课', 'f'), data: { lessonCount: 0 } },
  ];
  mocks.stage.mockResolvedValue({ stage: 'sub30' });
  mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? all
    : resource === 'account-progress' ? [{ id: 'old', data: { courseId: '学过', status: 'completed' } }] : [] }));
  await withHome(host => {
    expect([...host.querySelectorAll('.study-courses .platform-course-card-link')].map(a => a.textContent))
      .toEqual(['稳定 30 秒', '十字', '入槽', '配对']);
  });
});

it('uses legacy puzzle titles, excludes empty lessons and fills with recent courses', async () => {
  mocks.user = null;
  const titles = ['综合训练', '三阶单手', '四阶降阶', '三阶入门', '2×2 basics', '三阶复盘'];
  const all = titles.map(title => ({ id: title, title, status: 'published' }));
  mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? [
    { ...publicCourse, data: { lessonCount: 0 } }, ...all, all[3],
  ] : [] }));
  await withHome(host => {
    expect([...host.querySelectorAll('.study-courses .platform-course-card-link')].map(a => a.textContent))
      .toEqual(['三阶入门', '三阶复盘', '综合训练', '三阶单手']);
  });
});

it('lets learners retry the catalog without blocking their assessment', async () => {
  let unavailable = true;
  mocks.load.mockImplementation(async (resource, options) => {
    if (resource === 'courses' && !options.trialOnly && unavailable) throw new Error('unavailable');
    return { items: resource === 'courses' ? [publicCourse] : [] };
  });
  await withHome(async host => {
    expect(mocks.load.mock.calls.some(([, options]) => options?.trialOnly)).toBe(false);
    unavailable = false;
    await act(async () => host.querySelector<HTMLButtonElement>('.study-courses [role="status"] button')!.click());
    expect(host.querySelector('.study-courses .platform-course-card-link')?.textContent).toBe('三阶入门');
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

it('displays a guest result with its exact gap without a separate daily checklist', async () => {
  mocks.user = null;
  measurement();
  await withHome(host => {
    expect(host.querySelector('.study-stage')?.textContent).toContain('距「稳定 30 秒」还差 4.28 秒');
    expect(host.querySelector('.study-stage a[href*="assess=stage"]')).not.toBeNull();
  });
});

it('lets a learner select a stage from the ladder and updates recommendations without changing Ao5', async () => {
  const assessment = { ao5Ms: 34280, solves: Array.from({ length: 5 }, () => ({ ms: 34280, penalty: 'ok' })), measuredAt };
  let stage = 'sub60';
  mocks.stage.mockImplementation(async () => ({ stage, assessment }));
  mocks.selectStage.mockImplementation(async (_signal, next) => { stage = next; return { stage, assessment }; });
  const courses = ['稳定 60 秒', '稳定 20 秒'].map(title => ({ id: title, title, status: 'published', data: { lessonCount: 1 } }));
  mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? courses : [] }));
  const checkSelected = (host: HTMLElement) => {
    expect(host.querySelector('.study-stage-selection')?.textContent).toContain('手动选择');
    expect(host.querySelector('[aria-current="step"]')?.getAttribute('aria-label')).toBe('稳定 20 秒');
    expect(host.querySelector('.study-stage-score strong')?.textContent).toBe('34.28秒');
    expect(host.querySelector('.study-courses .platform-course-card-link')?.textContent).toBe('稳定 20 秒');
  };
  await withHome(async host => {
    expect(host.querySelector('.study-stage-header a')?.textContent).toBe('重新测试');
    expect(host.querySelectorAll('.study-stage a[href*="assess=stage"]')).toHaveLength(1);
    expect(host.querySelector('.study-courses .platform-course-card-link')?.textContent).toBe('稳定 60 秒');
    await act(async () => host.querySelector<HTMLButtonElement>('button[aria-label="稳定 20 秒"]')!.click());
    expect(mocks.selectStage).toHaveBeenCalledExactlyOnceWith(expect.anything(), 'sub20');
    checkSelected(host);
  });
  await withHome(checkSelected);
});

it('supports a guest choice before testing, persists it locally and uses a newer measurement', async () => {
  mocks.user = null;
  await withHome(async host => {
    await act(async () => host.querySelector<HTMLButtonElement>('button[aria-label="手动选择阶段"]')!.click());
    const options = [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    expect(options).toHaveLength(6);
    await act(async () => options.find(item => item.textContent === '稳定 15 秒')!.click());
    expect(host.querySelector('.study-stage-score')).toBeNull();
    expect(host.querySelector('.study-stage-retest')?.textContent).toBe('测试成绩');
  });
  await withHome(host => {
    expect(host.querySelector('[aria-current="step"]')?.getAttribute('aria-label')).toBe('稳定 15 秒');
  });
  measurement();
  await withHome(host => {
    expect(host.querySelector('[aria-current="step"]')?.getAttribute('aria-label')).toBe('稳定 60 秒');
    expect(host.querySelector('.study-stage-score')?.textContent).toContain('34.28');
  });
  expect(mocks.selectStage).not.toHaveBeenCalled();
});

it('keeps the saved stage when a manual change fails and allows retry', async () => {
  mocks.stage.mockResolvedValue({ stage: 'sub30' });
  mocks.selectStage.mockRejectedValueOnce(new Error('offline'));
  await withHome(async host => {
    const select = () => act(async () => host.querySelector<HTMLButtonElement>('button[aria-label="稳定 10 秒"]')!.click());
    await select();
    expect(host.querySelector('.study-stage [role="alert"]')).toBeTruthy();
    expect(host.querySelector('[aria-current="step"]')?.getAttribute('aria-label')).toBe('稳定 30 秒');
    await select();
    expect(host.querySelector('.study-stage [role="alert"]')).toBeNull();
    expect(host.querySelector('[aria-current="step"]')?.getAttribute('aria-label')).toBe('稳定 10 秒');
  });
});

it('opens a linked preview without saving over the current stage', async () => {
  mocks.stage.mockResolvedValue({ stage: 'sub60' });
  await withHome(host => {
    expect(host.querySelector('[aria-current="step"]')?.getAttribute('aria-label')).toBe('稳定 60 秒');
    expect(host.querySelector('[aria-pressed="true"]')?.getAttribute('aria-label')).toBe('稳定 20 秒');
    expect(host.querySelector('.study-preview')?.textContent).toContain('正在预览「稳定 20 秒」');
    expect(host.querySelector('.study-preview button')?.textContent).toBe('回到我的阶段');
    expect(mocks.stage).toHaveBeenCalledOnce();
  }, '?stage=sub20');
});

it('keeps the enrolled lesson available and lets learners resume it from recommendations', async () => {
  mocks.stage.mockResolvedValue({ stage: 'sub20' });
  mocks.load.mockImplementation(async resource => ({
    items: resource === 'account-courses' ? [{ ...accountCourse, data: { ...accountCourse.data, progressBps: 5600 } }]
      : resource === 'courses' ? [publicCourse, { id: 'course-2', title: 'PLL01#', status: 'published' }] : [],
  }));
  await withHome(host => {
    const task = host.querySelector('.platform-home-lesson');
    expect(task?.getAttribute('href')).toBe('/platform/courses/course-1/learn/trial-1');
    expect(task?.textContent).toContain('继续学习');
    expect([...host.querySelectorAll('.study-courses .platform-course-card-link')].map(a => a.textContent)).toEqual(['PLL01#', '三阶入门']);
    const action = host.querySelector('.study-courses [data-action="learn"]');
    expect(action?.textContent).toBe('继续学习');
    expect(action?.getAttribute('href')).toBe('/platform/courses/course-1/learn/trial-1');
  });
});

it('allows resuming a preview without treating the course as unlocked', async () => {
  const trial = { ...publicCourse, data: {
    ...publicCourse.data, lessons: [{ ...publicCourse.data.lessons[0], accessScope: 'public' }],
  } };
  mocks.load.mockImplementation(async resource => ({
    items: resource === 'account-progress'
      ? [{ id: 'trial-1', data: { courseId: trial.id, status: 'in_progress', progressBps: 2500 } }]
      : resource === 'courses' ? [trial] : [],
  }));
  await withHome(host => {
    expect(host.querySelector('.platform-home-lesson')?.getAttribute('href')).toBe('/platform/courses/course-1/learn/trial-1');
    expect(host.querySelector('.study-courses')?.textContent).toContain('可试听');
    expect(host.querySelector('.study-courses [data-action="learn"]')).toBeNull();
  });
});

it('skips a removed lesson in recent progress and links to the current lesson', async () => {
  mocks.load.mockImplementation(async resource => ({
    items: resource === 'account-courses' ? [accountCourse] : resource === 'account-progress'
      ? [{ id: 'old', title: '已移除课时', data: { courseId: accountCourse.id, lessonId: 'old', status: 'in_progress' } }]
      : [],
  }));
  await withHome(host => {
    const task = host.querySelector('.platform-home-lesson');
    expect(task?.getAttribute('href')).toBe('/platform/courses/course-1/learn/trial-1');
    expect(task?.textContent).toContain('第一课');
    expect(task?.textContent).not.toContain('已移除课时');
  });
});

it('puts institutional work first while keeping public courses visible and the organization private', async () => {
  mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? [publicCourse] : [] }));
  mocks.sessionToken.mockReturnValue('session');
  mocks.learningContexts.mockResolvedValue([{ organization: { name: '机构名称' } }]);
  await withHome(host => {
    expect(host.querySelector('.study-agenda a')?.getAttribute('href')).toBe('/learn');
    expect(host.querySelector('.study-courses')?.textContent).toContain('三阶入门');
    expect(host.textContent).not.toContain('机构名称');
  });
});

it('shows an inline recovery state when progress fails', async () => {
  mocks.load.mockImplementation(async resource => {
    if (resource === 'account-progress') throw new Error('unavailable');
    return { items: [] };
  });
  await withHome(host => {
    expect(host.querySelector('.study-agenda [role="status"]')?.textContent).toContain('学习进度暂时无法读取');
    expect(host.querySelector('.study-intro-actions a')?.textContent).toBe('测试成绩');
  });
});


it('prioritizes the saved practice event without changing assigned tasks', async () => {
  const four = { ...publicCourse, id: 'four', title: '四阶降阶', data: {
    ...publicCourse.data, firstTrialLessonId: 'trial-4', presentation: { tags: ['puzzle:444'] },
  } };
  mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? [publicCourse, four] : [] }));
  const task = { lessonId: 'cross', courseId: 'course-1', titleZh: '底层十字', titleEn: 'Cross', taskVersion: 'first',
    timerTask: { eventId: '333', maxMs: 20000, targetCount: 5 }, qualifiedCount: 2, attemptCount: 4, completed: false };
  mocks.learning.mockImplementation(async path => path === '/me/practice-event' ? { eventId: '444' }
    : path === '/me/lesson-tasks' ? { items: [task] } : {});
  await withHome(host => {
    expect(host.querySelector('.study-stage .study-intro')).not.toBeNull();
    expect([...host.querySelectorAll('.study-courses .platform-course-card-link')].map(a => a.textContent))
      .toEqual(['四阶降阶', '三阶入门']);
    expect(host.querySelector('.study-courses .study-heading a')?.getAttribute('href')).toBe('/platform/courses');
    expect(host.querySelector('.study-stage .study-intro-actions a[href="/timer?event=444&assess=practice"]')).not.toBeNull();
    expect(host.querySelector('a[href*="assess=stage"]')).toBeNull();
    const homework = host.querySelector('.platform-home-tasks')!;
    expect(homework.textContent).toContain('已达标 2 / 5');
    expect(homework.querySelector('a[href="/timer?event=333&lessonTask=cross&taskVersion=first"]')).not.toBeNull();
    expect(homework.querySelector('button, input[type=checkbox]')).toBeNull();
  });
});

it.each(PLATFORM_TIMER_EVENTS.filter(event => event !== '333'))('shares the home practice layout and uses the selected timer for %s', async event => {
  mocks.user = null;
  localStorage.setItem('cuberoot:platform:practice-event:v1:guest', event);
  measurement();
  const timerId = fromWcaSpelling(event);
  expect(EVENTS.some(entry => entry.id === timerId)).toBe(true);
  await withHome(async host => {
    expect(host.querySelector('.study-first[data-onboarding] .study-stage .study-intro h3')?.textContent).toContain('找到你的起点');
    expect(host.querySelector('.study-intro-actions .platform-button-primary')?.getAttribute('href')).toBe('/timer?event=' + timerId + '&assess=practice');
    expect(host.querySelector('.study-intro-actions .platform-button-primary')?.textContent).toBe('测试成绩');
    expect(host.querySelector('.study-intro-actions .platform-home-secondary')?.getAttribute('href')).toBe('/platform/courses?puzzle=' + event);
    expect(host.querySelector('.study-ladder, .study-preview, .study-agenda, a[href*="assess=stage"]')).toBeNull();
  }, '?stage=sub20');
});

it('keeps legacy course recommendations by event without restoring daily checks', async () => {
  mocks.user = null;
  const courses = ['三阶单手基础手法', '二阶入门', '三阶入门'].map((title, i) => ({
    id: 'c' + i, title, status: 'published', data: { firstTrialLessonId: 'trial-' + i },
  }));
  mocks.load.mockImplementation(async (resource, options) => ({
    items: resource === 'courses' && !options.puzzle ? courses : [],
  }));
  for (const [event, index] of [['222', 1], ['333oh', 0], ['333', 2]] as const) {
    localStorage.setItem('cuberoot:platform:practice-event:v1:guest', event);
    await withHome(async host => {
      expect(host.querySelector('.study-courses .platform-course-card-link')?.textContent).toBe(courses[index].title);
      expect(host.querySelector('.study-agenda')).toBeNull();
    });
  }
});

it('keeps guest practice preferences local and separate from account homework', async () => {
  mocks.user = null;
  localStorage.setItem('cuberoot:platform:practice-event:v1:guest', 'pyram');
  await withHome(host => {
    expect(host.querySelector('.study-intro-actions a[href="/timer?event=pyra&assess=practice"]')).not.toBeNull();
    expect(host.querySelector('.platform-home-tasks')).toBeNull();
    expect(mocks.learning).not.toHaveBeenCalled();
  });
});

it('shows only the selected lesson and keeps the other lessons available in the picker', async () => {
  const item = { courseId: 'training', lessonId: 'lesson', courseTitleZh: '三阶速拧', titleZh: '十字与首组',
    timerTask: { eventId: '333', targetCount: 5, maxMs: 20000 }, qualifiedCount: 1, attemptCount: 2, completed: false };
  const rows = [
    { ...item, taskIndex: 1, taskVersion: 'second' },
    { ...item, taskIndex: 2, taskVersion: 'third' },
    { ...item, taskIndex: 0, taskVersion: 'first', qualifiedCount: 5, completed: true },
    { ...item, courseId: 'other', courseTitleZh: '其他课程', lessonId: 'other', titleZh: '顶层专项', taskIndex: 0, taskVersion: 'fourth' },
  ];
  mocks.learning.mockImplementation(async path => path === '/me/lesson-tasks' ? { items: rows } : {});
  mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? [publicCourse] : [] }));
  await withHome(async host => {
    const area = host.querySelector('.platform-home-tasks')!;
    expect(host.querySelectorAll('.platform-home-tasks')).toHaveLength(1);
    expect(area.querySelector('h2')?.textContent).toBe('课时作业');
    expect(area.textContent).toContain('已完成 1 / 3 项');
    expect(area.textContent).not.toMatch(/其他课程|免费试看|测 5 把|三阶入门|今日训练/);
    expect(area.querySelectorAll('.platform-home-lesson')).toHaveLength(1);
    expect(area.querySelectorAll('.platform-lesson-task')).toHaveLength(3);
    expect(area.querySelector('li')?.textContent).toContain('已完成');
    expect([...area.querySelectorAll('.platform-lesson-task a')].map(link => link.getAttribute('href'))).toEqual([
      '/timer?event=333&lessonTask=lesson&taskVersion=first',
      '/timer?event=333&lessonTask=lesson&taskVersion=second', '/timer?event=333&lessonTask=lesson&taskVersion=third',
    ]);
    expect(host.querySelectorAll('a[href*=taskVersion]')).toHaveLength(3);
    expect(host.querySelector('a[href*=fourth]')).toBeNull();
    await act(async () => area.querySelector<HTMLButtonElement>('button[aria-label="切换课时"]')!.click());
    await act(async () => [...document.querySelectorAll<HTMLElement>('[role=option]')].find(node => node.textContent?.includes('顶层专项'))!.click());
    expect(area.textContent).toContain('其他课程');
    expect(area.textContent).not.toContain('十字与首组');
    expect(area.querySelectorAll('.platform-lesson-task')).toHaveLength(1);
    expect(area.querySelector('.platform-home-lesson')?.getAttribute('href')).toBe('/platform/courses/other/learn/other');
    expect(area.querySelector('a[href*=taskVersion]')?.getAttribute('href')).toBe('/timer?event=333&lessonTask=other&taskVersion=fourth');
  });
});


it.each([true, false])('follows the account lesson in a long course before offering later homework (checkpoint %s)', async checkpoint => {
  const lessons = Array.from({ length: 16 }, (_, i) => ({ id: 'lesson-' + i, titleZh: `课时 ${i + 1}`, ordinal: i + 1 }));
  const course = { ...accountCourse, data: { ...accountCourse.data, lessons, continueLessonId: lessons[5].id } };
  const rows = lessons.map(({ id, titleZh }) => ({
    courseId: course.id, lessonId: id, titleZh, taskVersion: id,
    timerTask: { eventId: '333', maxMs: null, targetCount: 3 }, attemptCount: 0, qualifiedCount: 0, completed: false,
  }));
  mocks.learning.mockImplementation(async path => path === '/me/lesson-tasks' ? { items: rows } : {});
  mocks.load.mockImplementation(async resource => ({ items: resource === 'account-courses' ? [course]
    : resource === 'account-progress' && checkpoint ? [{ id: 'record', data: { lessonId: lessons[6].id,
      courseId: course.id, status: 'in_progress', progressBps: 6000 } }] : [] }));
  await withHome(async host => {
    expect(host.querySelectorAll('.platform-lesson-task')).toHaveLength(1);
    const link = () => host.querySelector('.platform-lesson-task a')?.getAttribute('href');
    expect(link()).toContain('lessonTask=' + lessons[checkpoint ? 6 : 5].id);
    await act(async () => host.querySelector<HTMLButtonElement>('button[aria-label="切换课时"]')!.click());
    const options = [...document.querySelectorAll<HTMLElement>('[role=option]')];
    expect(options).toHaveLength(16);
    await act(async () => options.find(option => option.textContent?.includes('课时 16'))!.click());
    expect(link()).toContain('lessonTask=lesson-15');
    expect(host.querySelectorAll('.platform-lesson-task')).toHaveLength(1);
  });
});

it('shows completed homework without a sample plan when the main event is 5×5', async () => {
  const completed = { lessonId: 'lesson', courseId: 'course', titleZh: '测试作业功能', taskVersion: 'v1',
    timerTask: { eventId: '333', maxMs: 20000, targetCount: 5 }, qualifiedCount: 5, attemptCount: 5,
    completed: true, completedAt: measuredAt };
  mocks.learning.mockImplementation(async path => path === '/me/practice-event' ? { eventId: '555' }
    : path === '/me/lesson-tasks' ? { items: [completed] } : {});
  await withHome(host => {
    expect(host.querySelector('.study-intro-actions a')?.getAttribute('href')).toBe('/timer?event=555&assess=practice');
    expect(host.querySelector('.study-agenda h2')?.textContent).toBe('课时作业');
    expect(host.querySelector('.study-agenda .study-task-count')?.textContent).toBe('已完成 1 / 1 项');
    expect(host.querySelector<HTMLProgressElement>('.study-agenda progress')?.value).toBe(5);
    expect(host.textContent).not.toMatch(/中心块衔接|棱块配对|已完成 0 \/ 3/);
  });
});

it('does not grant a new daily check-in for homework finished yesterday', async () => {
  const task = { lessonId: 'cross', courseId: 'course-1', titleZh: '底层十字', taskVersion: 'v1',
    timerTask: { eventId: '333', maxMs: 20000, targetCount: 5 }, qualifiedCount: 5, attemptCount: 6, completed: true,
    completedAt: new Date(Date.now() - 36 * 3600_000).toISOString() };
  mocks.learning.mockImplementation(async path => path === '/me/lesson-tasks' ? { items: [task] } :
    path.startsWith('/me/checkins?') ? { current: 0, checkedToday: false } : {});
  mocks.load.mockImplementation(async resource => ({ items: resource === 'account-courses' ? [accountCourse] : [] }));
  await withHome(host => {
    expect(host.querySelector('.platform-home-tasks')?.textContent).toContain('已完成 1 / 1 项');
    expect(host.querySelector('.study-agenda h2')?.textContent).toBe('课时作业');
    expect(mocks.learning.mock.calls.some(([path]) => path === '/me/checkins')).toBe(false);
  });
});

it('refreshes enrollment and manual completion without any lesson visits or invented solves', async () => {
  const task = { courseId: 'training', lessonId: 'first', courseTitleZh: '课程一', titleZh: '练习一', taskVersion: 'v',
    timerTask: { eventId: '333', targetCount: 5, maxMs: 10000, minTps: 4 }, qualifiedCount: 2, attemptCount: 3, completed: false };
  let enrolled = false;
  mocks.learning.mockImplementation(async path => path === '/me/lesson-tasks' && enrolled ? { items: [task] } : { items: [] });
  await withHome(async host => {
    expect(host.querySelector('.platform-home-tasks')).toBeNull();
    enrolled = true;
    await act(async () => notifyHomework());
    const row = host.querySelector('.platform-lesson-task')!;
    expect(row.textContent).toContain('10');
    expect(row.textContent).toContain('≥ 4 TPS');
    expect(row.textContent).toContain('已达标 2 / 5 把');
    expect(host.querySelector('.study-task-list')).toBeNull();
    Object.assign(task, { completed: true, completionMethod: 'manual', completedAt: measuredAt });
    await act(async () => notifyHomework());
    expect(row.textContent).toContain('已手动完成');
    expect(row.querySelector('progress')?.value).toBe(2);
    expect(host.querySelector('.platform-home-tasks .study-task-count')?.textContent).toBe('已完成 1 / 1 项');
    expect(host.querySelector('.study-task-list')).toBeNull();
    expect(mocks.learning.mock.calls.every(([path]) => !path.includes('/learning/lessons/'))).toBe(true);
  });
});

it.each(['list', 'recent'])('keeps delisted course content off the homepage when homework comes from %s', async source => {
  const course = { ...accountCourse, title: '已下架课程', data: { ...accountCourse.data, isPublic: false, courseStatus: 'published' } };
  const row = { lessonId: 'hidden-lesson', courseId: course.id, titleZh: '已下架课时', courseTitleZh: course.title, taskVersion: 'private',
    isPublic: false, timerTask: { eventId: '333', targetCount: 2, maxMs: null }, qualifiedCount: 0, attemptCount: 0, completed: false };
  const sourcePath = source === 'list' ? '/me/lesson-tasks' : '/learning/lessons/hidden-lesson/timer-task?all=1';
  mocks.learning.mockImplementation(async path => ({ items: path === sourcePath ? [row] : [] }));
  mocks.load.mockImplementation(async resource => ({ items: resource === 'account-courses' ? [course]
    : resource === 'account-progress' ? [{ id: 'checkpoint', data: { courseId: course.id, lessonId: row.lessonId, status: 'in_progress', isPublic: false } }] : [] }));
  localStorage.setItem('cuberoot:platform:last-task-lesson:u1', row.lessonId);
  await withHome(host => {
    expect(mocks.learning.mock.calls.some(([path]) => path === sourcePath)).toBe(true);
    expect(host.textContent).not.toMatch(/已下架课程|已下架课时/);
    expect(host.querySelector('.platform-home-tasks')).toBeNull();
  });
});
