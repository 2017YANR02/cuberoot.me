// @vitest-environment jsdom
import { act, createElement, StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import { parseAsString, useQueryState } from 'nuqs';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  stage: vi.fn(),
  evidence: vi.fn(),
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
  slides: vi.fn(),
}));

vi.mock('@/lib/platform-learning', async original => ({
  ...await original<typeof import('@/lib/platform-learning')>(), platformLearningRequest: mocks.learning,
}));
vi.mock('@/hooks/useEntryRouter', () => ({ useEntryRouter: () => ({ replace: mocks.replace }) }));
vi.mock('@/lib/platform-timer-stage', () => ({ readTimerEvidence: mocks.evidence }));
vi.mock('@/lib/platform-stage-preference', () => ({ accountLearningStage: mocks.stage, selectAccountStage: mocks.selectStage }));
vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));
vi.mock('@/lib/auth-store', () => ({ useAuthUser: () => mocks.user, getAuthUser: () => mocks.user, useOwnerKey: () => mocks.user ? 'u1' : '', getOwnerKey: () => mocks.user ? 'u1' : '', useIsAdmin: () => false, getSessionToken: mocks.sessionToken, nextQuery: (path: string) => `?next=${encodeURIComponent(path)}` }));
vi.mock('@/lib/teacher-directory-api', () => ({ fetchTeacherDirectory: mocks.teachers }));
vi.mock('@/lib/teaching-saas-api', () => ({ listTeachingLearningContexts: mocks.learningContexts }));
vi.mock('@/lib/platform-gateway', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/platform-gateway')>(), loadPlatformResource: mocks.load, loadPlatformLessonMedia: mocks.media, platformMediaBrowserUrl: (url: string) => url, PlatformPermissionError: class extends Error {} }));
vi.mock('@/lib/platform-homepage', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/platform-homepage')>(), loadHomepageSlides: mocks.slides, loadHomepageSettings: mocks.settings, saveHomepageSettings: mocks.saveSettings }));
vi.mock('@/components/AppLink', () => ({ default: ({ prefetch: _prefetch, children, ...props }: React.ComponentProps<'a'> & { prefetch?: boolean; children: ReactNode }) => createElement('a', props, children) }));
vi.mock('next/image', () => ({ default: ({ src, alt, className, onError, unoptimized }: React.ComponentProps<'img'> & { unoptimized?: boolean }) => createElement('img', { src, alt, className, onError, 'data-unoptimized': unoptimized || undefined }) }));

import { PLATFORM_TIMER_EVENTS } from '@cuberoot/shared/platform';
import { EVENTS, fromWcaSpelling } from '@cuberoot/shared/timer/types';
import { saveGuestLessonProgress } from '@/lib/platform-learning';
import { entrySignals } from '@/components/platform/home/entry-signals';
import { saveStageEstimate } from '@/lib/platform-stage-estimate';
import { asAssessmentStage, storeStageAssessment } from '@/lib/platform-stage-assessment';
import { notifyHomework } from '@/lib/platform-timer-task';
import { emptySkillProfile, skillCourseTags } from '@/lib/platform-skills';
import { PlatformSkills } from '@/components/platform/PlatformSkills';
import { PlatformLanding } from '@/components/platform/PlatformLanding';
import { usePracticeEvent } from '@/components/platform/home/PracticeEvent';
import { useOwnerKey } from '@/lib/auth-store';
import { PlatformEntryRolesContext, PlatformNavigationContext } from '@/lib/platform-navigation-context';
import PlatformPage from '@/app/[lang]/platform/page';
import { courseCatalogDetails, matchesCourseCatalog } from '@/lib/platform-course-catalog';
import { PlatformHomepageAdmin } from '@/components/platform/PlatformHomepageAdmin';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function StandaloneLanding() {
  const preference = usePracticeEvent(useOwnerKey() || 'guest');
  const [stage, setStage] = useQueryState('stage', parseAsString);
  return createElement(PlatformLanding, { preference, previewStage: asAssessmentStage(stage), onExitPreview: () => void setStage(null) });
}

function landingWithQueryState(searchParams?: string, onUrlUpdate?: () => void) {
  return createElement(NuqsTestingAdapter, { hasMemory: true, searchParams, onUrlUpdate, children: createElement(StandaloneLanding) });
}

beforeEach(() => {
  mocks.user = { uid: 1, name: '学员' };
  mocks.replace.mockReset();
  mocks.evidence.mockReset().mockResolvedValue(null);
  mocks.stage.mockReset().mockImplementation(async (_signal, stage) => ({ stage: stage ?? null }));
  mocks.selectStage.mockReset().mockImplementation(async (_signal, stage) => ({ stage }));
  mocks.learning.mockReset().mockImplementation(async path =>
    path === '/me/entry?v=2' ? {} : path.startsWith('/me/skills?eventId=') ? emptySkillProfile(new URLSearchParams(path.split('?')[1]).get('eventId')!) : { items: [] });
  mocks.slides.mockReset().mockResolvedValue([]);
  mocks.teachers.mockReset().mockResolvedValue([]);
  mocks.sessionToken.mockReset().mockReturnValue(null);
  mocks.learningContexts.mockReset().mockResolvedValue([]);
  mocks.load.mockReset().mockResolvedValue({ items: [] });
  mocks.media.mockReset().mockResolvedValue({ posterUrl: null });
  localStorage.clear();
  sessionStorage.clear();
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

function openAssessment(host: HTMLElement) {
  if (!document.querySelector('[role=dialog]')) act(() => host.querySelector<HTMLButtonElement>('.study-stage-test')!.click());
  const dialog = document.querySelector<HTMLElement>('[role=dialog]')!;
  expect(dialog.querySelector('.study-test-options')).not.toBeNull();
  return dialog;
}

function closeAssessment() {
  act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  expect(document.querySelector('[role=dialog]')).toBeNull();
}

function measurement(owner = 'guest') {
  storeStageAssessment(owner, { stage: 'sub60', ao5Ms: 34280,
    solves: Array.from({ length: 5 }, () => ({ ms: 34280, penalty: 'ok' })), measuredAt });
}

it('prerenders one learning center without making any private request', () => {
  mocks.user = null;
  const html = renderToString(createElement(NuqsTestingAdapter, { children: createElement(PlatformPage) }));
  expect(html).toContain('学习中心');
  expect(html).not.toMatch(/我是学生|我是讲师|切换方向|随便看看/);
  expect(mocks.learning).not.toHaveBeenCalled();
  expect(mocks.load).not.toHaveBeenCalled();
});

it('prerenders the greeting without a daily practice skeleton', () => {
  mocks.user = null;
  const host = document.createElement('div');
  host.innerHTML = renderToString(createElement(NuqsTestingAdapter, { children: createElement(StandaloneLanding) }));
  expect(host.querySelector('h1')?.textContent).toContain('学习中心');
  expect(host.querySelector('.study-task, .study-agenda')).toBeNull();
  expect(host.querySelector('.study-stage')?.getAttribute('aria-busy')).toBe('true');
  expect(mocks.load).not.toHaveBeenCalled();
});

it('shows a verified guest preview before recommendations and does not resume a private lesson', async () => {
  mocks.user = null;
  saveGuestLessonProgress('trial-1', 15, false, publicCourse.id);
  for (const scope of ['public', 'entitled']) {
    const course = { ...publicCourse, data: { ...publicCourse.data, lessons: [{ ...publicCourse.data.lessons[0], accessScope: scope }] } };
    mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? [course] : [] }));
    const host = document.createElement('div'), root = createRoot(host);
    try {
      await act(async () => root.render(createElement(NuqsTestingAdapter, { children: createElement(PlatformPage) })));
      const link = host.querySelector('.study-greeting + .study-agenda .study-resume');
      if (scope === 'public') {
        expect(link?.getAttribute('href')).toBe('/platform/courses/course-1/learn/trial-1');
        expect(link?.textContent).toContain('第一课');
        expect(link?.textContent).toContain('继续试看');
      } else expect(link).toBeNull();
    } finally { await act(async () => root.unmount()); }
  }
});

it('lets a learner resume while homework is loading and keeps the same link when it arrives', async () => {
  const homework = Promise.withResolvers<unknown>();
  mocks.learning.mockImplementation(async path => path === '/me/lesson-tasks' ? homework.promise
    : path.startsWith('/me/skills?') ? emptySkillProfile('333') : { items: [] });
  mocks.load.mockImplementation(async resource => ({ items: resource === 'account-courses' ? [accountCourse] : [] }));
  await withHome(async host => {
    const link = host.querySelector('.study-resume');
    expect(link?.getAttribute('href')).toBe('/platform/courses/course-1/learn/trial-1');
    expect(host.querySelector('.study-current .study-heading a')?.getAttribute('href')).toBe('/platform/account/courses');
    expect(host.querySelector('.platform-home-tasks')).toBeNull();
    await act(async () => homework.resolve({ items: [{ courseId: accountCourse.id, lessonId: 'trial-1', taskVersion: 'v1',
      timerTask: { eventId: '333', maxMs: 20000, targetCount: 5 }, qualifiedCount: 2, attemptCount: 2, completed: false }] }));
    expect(host.querySelector('.study-resume')).toBe(link);
    expect(host.querySelectorAll('.platform-home-lesson')).toHaveLength(1);
    expect(host.querySelector('.study-agenda .platform-lesson-task a')?.getAttribute('href')).toContain('lessonTask=trial-1');
    expect(host.querySelector('.study-agenda .platform-lesson-task a')?.textContent).toContain('继续计时');
  });
});

it('uses the lesson poster before the course cover and keeps the resume link if neither loads', async () => {
  const course = { ...accountCourse, data: { ...accountCourse.data, presentation: { coverUrl: '/lesson-course.png' },
    lessons: [{ ...publicCourse.data.lessons[0], posterUrl: '/lesson.png', hasVideo: false }] } };
  mocks.load.mockImplementation(async resource => ({ items: resource === 'account-courses' ? [course] : [] }));
  await withHome(host => {
    const image = () => host.querySelector<HTMLImageElement>('.study-resume img');
    expect(image()?.getAttribute('src')).toBe('/lesson.png');
    act(() => image()?.dispatchEvent(new Event('error')));
    expect(image()?.getAttribute('src')).toBe('/lesson-course.png');
    act(() => image()?.dispatchEvent(new Event('error')));
    expect(host.querySelector('.study-resume .platform-catalog-course-art')).not.toBeNull();
    expect(host.querySelector('.study-resume')?.getAttribute('href')).toBe('/platform/courses/course-1/learn/trial-1');
    expect(mocks.media).not.toHaveBeenCalled();
  });
});

it('offers an introductory course and events without assigning an untested guest a stage', async () => {
  mocks.user = null;
  const upcoming = { id: 'event-42', title: '未来活动', data: { startsAt: new Date(Date.now() + 86400000).toISOString() } };
  mocks.load.mockImplementation(async resource => ({
    items: resource === 'courses' ? [publicCourse] : resource === 'events' ? [upcoming] : [],
  }));
  await withHome(host => {
    expect(host.querySelector('.study-home > .study-greeting + .study-courses')).not.toBeNull();
    expect(host.querySelector('.study-test-options, .study-puzzle, .study-stage-details')).toBeNull();
    expect(host.querySelector('.study-stage details, .study-stage [aria-expanded]')).toBeNull();
    expect(host.textContent).not.toMatch(/先逛逛|从零入门|想从哪里开始/);
    expect(openAssessment(host).querySelector('.study-test-options a[href*="quick=1"]')?.getAttribute('href')).toContain('event=333&assess=stage');
    expect(openAssessment(host).querySelector('.study-test-options a:not([href*="quick"])')?.textContent).toBe('测 5 把');
    const help = openAssessment(host);
    expect(help.getAttribute('aria-label')).toBe('3×3测评');
    expect(help.textContent).toContain('不计入课时作业');
    expect(help.textContent).toContain('实测成绩保留');
    expect(help.textContent).toContain('至少要 5 分钟，另需打乱时间');
    expect(host.querySelector('.study-agenda')).toBeNull();
    expect(mocks.load.mock.calls.some(([, options]) => options?.trialOnly)).toBe(false);
    expect(openAssessment(host).querySelector('.study-stage-score, .study-ladder')).toBeNull();
    expect(host.querySelector('.study-courses .platform-course-card-link')?.textContent).toBe('三阶入门');
    expect(host.querySelector('.study-course-reason')?.textContent).toBe('从基础开始');
    expect(host.querySelector('.study-explore a[href="/platform/events/event-42"]')?.textContent).toBe('未来活动');
  });
});

function stageAction(host: HTMLElement, label: string) {
  const button = [...(document.querySelector('[role=dialog]') ?? host).querySelectorAll<HTMLButtonElement>('button')].find(node => node.textContent === label);
  return act(async () => button!.click());
}

it('changes course recommendations immediately without treating a self-report as an assessment', async () => {
  mocks.user = null;
  const practice = { id: 'practice', title: '三阶基础训练', data: { lessonCount: 1, presentation: { tags: ['puzzle:333', 'topic:speed'] } } };
  mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? [publicCourse, practice] : [] }));
  await withHome(async host => {
    const course = () => host.querySelector('.study-courses .platform-course-card-link')?.textContent;
    for (const choice of ['不会复原', '不确定']) {
      await stageAction(host, '设置水平');
      await stageAction(host, choice);
      expect(course()).toBe(publicCourse.title);
      expect(host.querySelector('.study-stage [role=status]')?.textContent).toContain('暂定推荐');
    }
    await stageAction(host, '设置水平');
    await stageAction(host, '能复原但不稳定');
    expect(course()).toBe(practice.title);
    expect(openAssessment(host).querySelector('.study-estimate-summary')?.textContent).toContain('你已经能复原');
    closeAssessment();
    await stageAction(host, '设置水平');
    const input = document.querySelector<HTMLInputElement>('.study-estimate-options input')!;
    const enter = async (value: string) => {
      await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await stageAction(host, '看推荐');
    };
    await enter('1:75');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    await enter('1:15');
    expect(openAssessment(host).querySelector('.study-estimate-summary')?.textContent).toContain('约为 75 秒');
    expect(openAssessment(host).querySelector('.study-stage-score, .study-ladder')).toBeNull();
  });
  await withHome(async host => {
    expect(openAssessment(host).querySelector('.study-estimate-summary')?.textContent).toContain('不是 Ao5');
    await stageAction(host, '取消暂定');
    expect(openAssessment(host).querySelector('.study-estimate-summary')).toBeNull();
  });
  expect(mocks.selectStage).not.toHaveBeenCalled();
  expect(localStorage.getItem('cuberoot-platform-stage-assessment:v1:guest')).toBeNull();
});

it('suggests a new level only from newer practice, supports undo, and keeps previous Ao5 intact', async () => {
  mocks.user = null;
  measurement();
  const time = Date.now();
  saveStageEstimate('guest', '333', { kind: 'single', ms: 23000 }, undefined, time - 10);
  mocks.evidence.mockResolvedValue({ latestAt: time - 1, count: 7, medianMs: 14200 });
  await withHome(async host => {
    const summary = () => openAssessment(host).querySelector('.study-estimate-summary')?.textContent;
    expect(summary()).toContain('快测 1 把用时 23 秒');
    expect(openAssessment(host).querySelector('.study-proposal')?.textContent).toContain('最近 7 把有效计时的中位数为 14.2 秒');
    await stageAction(host, '更新推荐');
    expect(summary()).toContain('15 秒阶段');
    expect(openAssessment(host).querySelector('.study-proposal')).toBeNull();
  });
  await withHome(async host => {
    openAssessment(host);
    await stageAction(host, '撤销更新');
    expect(openAssessment(host).querySelector('.study-estimate-summary')?.textContent).toContain('快测 1 把用时 23 秒');
    await stageAction(host, '取消暂定');
    expect(openAssessment(host).querySelector('.study-stage-score')?.textContent).toContain('34.28');
  });
  await withHome(host => expect(openAssessment(host).querySelector('.study-proposal')).toBeNull());
  expect(mocks.selectStage).not.toHaveBeenCalled();
});

it('recovers a paused puzzle after reopening the site even with a retired browsing goal', async () => {
  mocks.user = null;
  const signals = () => entrySignals('', new AbortController().signal);
  saveStageEstimate('u1', '333', { kind: 'unsure' });
  expect((await signals()).eventId).toBeUndefined();
  saveStageEstimate('guest', 'pyra', { kind: 'inconsistent' });
  expect((await signals()).eventId).toBe('pyram');
  localStorage.setItem('cuberoot-stage-assessment-draft:guest:444', JSON.stringify({ owner: 'guest', solves: [{ ms: 92000, penalty: 'ok' }] }));
  expect((await signals()).eventId).toBe('444');
  localStorage.setItem('cuberoot:platform:entry:v4:guest', JSON.stringify({ space: 'student', intent: 'browse' }));
  expect((await signals()).eventId).toBe('444');
});

it('keeps a paused test accessible alongside a quick estimate and lets a completed test supersede it', async () => {
  mocks.user = null;
  saveStageEstimate('guest', '333', { kind: 'single', ms: 16000 }, undefined, Date.parse(measuredAt) - 1);
  localStorage.setItem('cuberoot-stage-assessment-draft:guest:333', JSON.stringify({ owner: 'guest', solves: [{ ms: 24000, penalty: 'ok' }] }));
  await withHome(host => {
    expect(host.querySelector('.study-stage a[href*="assess=stage"]')?.textContent).toContain('继续测评（1/5）');
    expect(host.querySelector('.study-stage [role=status]')?.textContent).toContain('暂定推荐');
  });
  measurement();
  await withHome(host => {
    expect(openAssessment(host).querySelector('.study-estimate-summary')).toBeNull();
    expect(openAssessment(host).querySelector('.study-stage-score')?.textContent).toContain('34.28');
  });
});

it('keeps configured highlights separate from personal recommendations and respects hidden courses', async () => {
  mocks.user = null;
  localStorage.setItem('cuberoot:platform:guest-stage:v1', JSON.stringify({ stage: 'first-solve' }));
  localStorage.setItem('cuberoot:platform:guest-skills:v1:333', JSON.stringify({ ...emptySkillProfile('333'), dismissed: ['hidden'] }));
  mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? [publicCourse] : [] }));
  mocks.slides.mockResolvedValue(['hidden', publicCourse.id, 'featured', 'latest'].map(id => ({
    type: 'course', section: 'featured', id, titleZh: id, titleEn: id, coverUrl: 'javascript:invalid',
  })));
  await withHome(host => {
    expect([...host.querySelectorAll('.study-shortcuts a')].map(link => link.getAttribute('href')))
      .toEqual(['/platform/skills', '/platform/courses?puzzle=333']);
    expect(host.querySelector('.study-courses .platform-course-card-link')?.textContent).toBe(publicCourse.title);
    expect([...host.querySelectorAll('.study-feature')].map(link => link.getAttribute('href')))
      .toEqual(['/platform/courses/featured', '/platform/courses/latest']);
    expect(host.querySelector('.study-feature img')).toBeNull();
  });
});

it('keeps the instructor, lesson count and course labels separate in recommendations', async () => {
  mocks.user = null;
  localStorage.setItem('cuberoot:platform:practice-event:v1:guest', 'sq1');
  localStorage.setItem('cuberoot:platform:guest-skills:v1:sq1', JSON.stringify({ ...emptySkillProfile('sq1'), skills: { solve: 'unlearned' } }));
  const name = 'Zihao Yan (闫子豪)';
  const course = { ...publicCourse, title: 'SQ1 \u00b7 入门', data: {
    ...publicCourse.data, lessonCount: 1, instructors: [{ displayName: name }],
    presentation: { tags: ['puzzle:sq1', 'topic:beginner'] },
  } };
  mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? [course] : [] }));
  await withHome(host => {
    const card = host.querySelector('.study-courses .platform-course-card')!;
    expect(host.querySelector('.study-shortcuts > a .study-resource-facts')?.textContent).toContain('1 门可试听');
    expect(card.querySelector('.platform-catalog-instructor-line .platform-course-lesson-count')?.textContent).toBe('1 课时');
    expect(card.querySelector('.platform-course-cover-count')).toBeNull();
    expect(card.querySelector('.platform-course-card-byline')?.textContent).toBe(name);
    expect([...card.querySelectorAll('.platform-course-card-label')].map(label => label.textContent))
      .toEqual(['SQ1', '入门复原', '可试听']);
    expect(card.textContent).not.toMatch(/[\u00b7\u2022]/u);
  });
});

it('limits recommendations to four distinct courses and keeps the complete catalog link and trial', async () => {
  mocks.user = null;
  localStorage.setItem('cuberoot:platform:guest-stage:v1', JSON.stringify({ stage: 'first-solve' }));
  const all = Array.from({ length: 9 }, (_, i) => ({ id: String(i), title: '三阶入门 ' + i, status: 'published' }));
  mocks.load.mockImplementation(async (resource, options) => {
    if (resource !== 'courses') return { items: [] };
    if (options.trialOnly) return { items: [publicCourse] };
    return { items: [publicCourse, all[0], ...all] };
  });
  await withHome(host => {
    expect(host.querySelector('#study-courses-title')?.textContent).toBe('推荐课程');
    expect([...host.querySelectorAll('.study-courses .platform-course-card-link')].map(a => a.textContent))
      .toEqual(['三阶入门', '三阶入门 0', '三阶入门 1', '三阶入门 2']);
    expect(host.querySelector('.study-courses')?.textContent).toContain('可试听');
    expect(mocks.load).toHaveBeenCalledWith('courses', expect.objectContaining({ puzzle: '333' }));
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

it('uses legacy puzzle titles without filling spare places from unrelated courses', async () => {
  mocks.stage.mockResolvedValue({ stage: 'first-solve' });
  const titles = ['综合训练', '三阶单手', '四阶降阶', '三阶入门', '2×2 basics', '三阶复盘', 'F2L 入门'];
  const all = titles.map(title => ({ id: title, title, status: 'published' }));
  mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? [
    { ...publicCourse, data: { lessonCount: 0 } }, ...all, all[3],
  ] : [] }));
  await withHome(host => {
    expect([...host.querySelectorAll('.study-courses .platform-course-card-link')].map(a => a.textContent))
      .toEqual(['三阶入门']);
  });
});

it('lets learners retry the catalog without blocking their assessment', async () => {
  mocks.stage.mockResolvedValue({ stage: 'first-solve' });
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
  localStorage.setItem('cuberoot:platform:guest-stage:v1', JSON.stringify({ stage: 'first-solve' }));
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
    expect(host.querySelector('.study-stage-details')).toBeNull();
    expect(openAssessment(host).textContent).toContain('距「稳定 30 秒」还差 4.28 秒');
    expect(openAssessment(host).querySelector('a[href*="assess=stage"]')).not.toBeNull();
  });
});

it('previews the ladder choice in the existing level row, cancels it and saves only on confirmation', async () => {
  const assessment = { ao5Ms: 34280, solves: Array.from({ length: 5 }, () => ({ ms: 34280, penalty: 'ok' })), measuredAt };
  let stage = 'sub60';
  mocks.stage.mockImplementation(async () => ({ stage, assessment }));
  mocks.selectStage.mockImplementation(async (_signal, next) => { stage = next; return { stage, assessment }; });
  const courses = ['稳定 60 秒', '稳定 20 秒'].map(title => ({
    id: title, title, status: 'published', data: { lessonCount: 1, presentation: { tags: ['puzzle:333'] } },
  }));
  mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? courses : [] }));
  const checkSelected = (host: HTMLElement) => {
    expect(openAssessment(host).querySelector('.study-stage-selection')?.textContent).toContain('手动选择');
    expect(openAssessment(host).querySelector('[aria-current="step"]')?.getAttribute('aria-label')).toBe('稳定 20 秒');
    expect(openAssessment(host).querySelector('.study-stage-score strong')?.textContent).toBe('34.28秒');
    expect(host.querySelector('.study-courses .platform-course-card-link')?.textContent).toBe('稳定 20 秒');
    expect(host.querySelectorAll('.study-courses .platform-course-card-link')).toHaveLength(1);
  };
  await withHome(async host => {
    const actions = host.querySelector('.study-stage-actions');
    const value = host.querySelector('.study-stage-value')!;
    const status = value.querySelector('[role="status"]')!;
    const recommended = () => host.querySelector('.study-courses .platform-course-card-link')?.textContent;
    const chooseTwenty = () => {
      const dialog = openAssessment(host);
      expect(dialog.querySelector('[aria-current="step"]')?.getAttribute('aria-label')).toBe('稳定 60 秒');
      return act(async () => dialog.querySelector<HTMLButtonElement>('button[aria-label="稳定 20 秒"]')!.click());
    };
    expect(status.textContent).toBe('稳定 60 秒');
    expect(openAssessment(host).querySelector('.study-test-options a')?.textContent).toBe('测 5 把');
    expect(openAssessment(host).querySelectorAll('a[href*="assess=stage"]:not([href*="quick"])')).toHaveLength(1);
    expect(recommended()).toBe('稳定 60 秒');
    await chooseTwenty();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(host.querySelector('.study-stage-actions')).toBe(actions);
    expect(host.querySelector('.study-stage-value [role="status"]')).toBe(status);
    expect(status.textContent).toContain('稳定 20 秒');
    expect(status.textContent).toContain('预览');
    expect(recommended()).toBe('稳定 20 秒');
    expect(stage).toBe('sub60');
    expect(mocks.selectStage).not.toHaveBeenCalled();
    await act(async () => value.querySelector<HTMLButtonElement>('.study-stage-cancel')!.click());
    expect(document.activeElement).toBe(host.querySelector('.study-stage-test'));
    expect(status.textContent).toBe('稳定 60 秒');
    expect(value.querySelector('button')).toBeNull();
    expect(recommended()).toBe('稳定 60 秒');
    expect(mocks.selectStage).not.toHaveBeenCalled();
    await chooseTwenty();
    await act(async () => value.querySelector<HTMLButtonElement>('[aria-label="保存阶段"]')!.click());
    expect(mocks.selectStage).toHaveBeenCalledExactlyOnceWith(expect.anything(), 'sub20');
    expect(document.activeElement).toBe(host.querySelector('.study-stage-test'));
    expect(status.textContent).toBe('稳定 20 秒');
    expect(value.querySelector('button')).toBeNull();
    checkSelected(host);
  });
  await withHome(checkSelected);
});

it('keeps the scrolled stage controls in view when the preview changes the number of course rows', async () => {
  mocks.stage.mockResolvedValue({ stage: 'sub30' });
  const scroll = vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
  vi.stubGlobal('scrollY', 400);
  try {
    await withHome(async host => {
      const panel = host.querySelector<HTMLElement>('.study-stage')!;
      const bounds = vi.spyOn(panel, 'getBoundingClientRect').mockImplementation(() =>
        new DOMRect(16, panel.querySelector('.study-stage-confirm') ? 245 : 380, 208, 76));
      const pick = () => {
        const dialog = openAssessment(host);
        return act(async () => dialog.querySelector<HTMLButtonElement>('button[aria-label="稳定 20 秒"]')!.click());
      };
      await pick();
      expect(scroll).toHaveBeenLastCalledWith({ top: -135, behavior: 'instant' });
      await act(async () => host.querySelector<HTMLButtonElement>('.study-stage-cancel')!.click());
      expect(scroll).toHaveBeenLastCalledWith({ top: 135, behavior: 'instant' });
      // A browser that already anchored the row should see no additional scrolling.
      bounds.mockReturnValue(new DOMRect(16, 380, 208, 76));
      await pick();
      expect(scroll).toHaveBeenCalledTimes(2);
      // Keep fractional corrections so repeated changes don't accumulate a pixel each time.
      bounds.mockImplementation(() =>
        new DOMRect(16, panel.querySelector('.study-stage-confirm') ? 380 : 380.53125, 208, 76));
      await act(async () => host.querySelector<HTMLButtonElement>('.study-stage-cancel')!.click());
      expect(scroll).toHaveBeenLastCalledWith({ top: 0.53125, behavior: 'instant' });
      bounds.mockRestore();
    });
  } finally {
    scroll.mockRestore();
    vi.unstubAllGlobals();
  }
});

it('supports a guest choice before testing, persists it locally and uses a newer measurement', async () => {
  mocks.user = null;
  await withHome(async host => {
    const value = host.querySelector('.study-stage-value')!;
    expect(value.textContent).toBe('');
    await stageAction(host, '设置水平');
    await act(async () => document.querySelector<HTMLButtonElement>('.study-level-grid button')!.click());
    expect(value.textContent).toContain('预览');
    await act(async () => value.querySelector<HTMLButtonElement>('.study-stage-cancel')!.click());
    expect(value.textContent).toBe('');
    expect(localStorage.getItem('cuberoot:platform:guest-stage:v1')).toBeNull();
    await stageAction(host, '设置水平');
    const options = [...document.querySelectorAll<HTMLButtonElement>('.study-level-grid button')];
    expect(options).toHaveLength(6);
    await act(async () => options.find(item => item.textContent === '稳定 15 秒')!.click());
    await act(async () => host.querySelector<HTMLButtonElement>('.study-stage-confirm')!.click());
    expect(openAssessment(host).querySelector('.study-stage-score')).toBeNull();
    expect(openAssessment(host).querySelector('.study-test-options a')?.textContent).toBe('测 5 把');
  });
  await withHome(host => {
    expect(openAssessment(host).querySelector('[aria-current="step"]')?.getAttribute('aria-label')).toBe('稳定 15 秒');
  });
  measurement();
  await withHome(host => {
    expect(openAssessment(host).querySelector('[aria-current="step"]')?.getAttribute('aria-label')).toBe('稳定 60 秒');
    expect(openAssessment(host).querySelector('.study-stage-score')?.textContent).toContain('34.28');
  });
  expect(mocks.selectStage).not.toHaveBeenCalled();
});

it('keeps the saved stage when a manual change fails and allows retry', async () => {
  mocks.stage.mockResolvedValue({ stage: 'sub30' });
  mocks.selectStage.mockRejectedValueOnce(new Error('offline'));
  await withHome(async host => {
    const select = () => {
      const dialog = openAssessment(host);
      return act(async () => dialog.querySelector<HTMLButtonElement>('button[aria-label="稳定 10 秒"]')!.click());
    };
    await select();
    await act(async () => host.querySelector<HTMLButtonElement>('.study-stage-confirm')!.click());
    expect(host.querySelector('.study-stage-value [role="alert"]')?.textContent).toContain('未保存');
    expect(host.querySelector('.study-stage-confirm')?.textContent).toBe('重试');
    expect(openAssessment(host).querySelector('[aria-current="step"]')?.getAttribute('aria-label')).toBe('稳定 30 秒');
    await select();
    expect(host.querySelector('.study-stage [role="alert"]')).toBeNull();
    await act(async () => host.querySelector<HTMLButtonElement>('.study-stage-confirm')!.click());
    expect(host.querySelector('.study-stage [role="alert"]')).toBeNull();
    expect(openAssessment(host).querySelector('[aria-current="step"]')?.getAttribute('aria-label')).toBe('稳定 10 秒');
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

it('keeps a beginner enrollment resumable without recommending it or SQ1 to a 3×3 solver', async () => {
  mocks.stage.mockResolvedValue({ stage: 'sub20' });
  mocks.load.mockImplementation(async resource => ({
    items: resource === 'account-courses' ? [{ ...accountCourse, data: { ...accountCourse.data, progressBps: 5600 } }]
      : resource === 'courses' ? [
        { ...publicCourse, title: '讲师课程', data: { presentation: { tags: ['puzzle:333', 'topic:beginner'] } } },
        { id: 'course-2', title: '三阶魔方 PLL01#', status: 'published' },
        { id: 'course-3', title: 'sq1基础复原方法', data: { presentation: { tags: ['puzzle:sq1', 'level:beginner'] } } },
        { id: 'unknown', title: '稳定 20 秒' },
        { id: 'unrated', title: '三阶课程' },
        { id: 'mistagged', title: '三阶魔方入门', data: { presentation: { tags: ['level:advanced'] } } },
        { id: 'conflict', title: '三阶稳定 20 秒', data: { presentation: { tags: ['topic:beginner', 'level:advanced'] } } },
      ] : [],
  }));
  await withHome(host => {
    const task = host.querySelector('.platform-home-lesson');
    expect(task?.getAttribute('href')).toBe('/platform/courses/course-1/learn/trial-1');
    expect(task?.textContent).toContain('继续学习');
    expect([...host.querySelectorAll('.study-courses .platform-course-card-link')].map(a => a.textContent)).toEqual(['三阶魔方 PLL01#']);
    expect(host.querySelector('.study-courses [data-action="learn"]')).toBeNull();
  });
});

it('recommends the 60s goal after successful slow solves without changing the measured stage', async () => {
  mocks.stage.mockResolvedValue({ stage: 'first-solve', assessment: { ao5Ms: 81000, measuredAt,
    solves: Array.from({ length: 5 }, () => ({ ms: 81000, penalty: 'ok' })) } });
  mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? [
    publicCourse, { id: 'goal', title: '三阶稳定 60 秒' }, { id: 'other', title: '三阶稳定 30 秒' },
    { id: 'lbl', title: '三阶层先法入门', data: { presentation: { tags: ['topic:speed'] } } },
  ] : [] }));
  await withHome(host => {
    expect(openAssessment(host).querySelector('[aria-current="step"]')?.getAttribute('aria-label')).toBe('入门复原');
    expect([...host.querySelectorAll('.study-courses .platform-course-card-link')].map(a => a.textContent))
      .toEqual(['三阶稳定 60 秒']);
  });
});

it('hides the section when there are no matches and keeps a matching enrolled course in preview', async () => {
  mocks.stage.mockResolvedValue({ stage: 'sub30' });
  mocks.load.mockImplementation(async resource => ({
    items: resource === 'account-courses' ? [{ ...accountCourse, data: { ...accountCourse.data, progressBps: 5600 } }]
      : resource === 'courses' ? [publicCourse] : [],
  }));
  await withHome(host => expect(host.querySelector('.study-courses')).toBeNull());
  await withHome(host => {
    const action = host.querySelector('.study-courses [data-action="learn"]');
    expect(action?.textContent).toBe('继续学习');
    expect(action?.getAttribute('href')).toBe('/platform/courses/course-1/learn/trial-1');
  }, '?stage=first-solve');
});

it('allows resuming a preview without treating the course as unlocked', async () => {
  mocks.stage.mockResolvedValue({ stage: 'first-solve' });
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

it.each([
  [['student'], '查看课表与训练任务'],
  [['guardian'], '查看课表与反馈'],
  [['guardian', 'student'], '查看课表与训练任务'],
] as const)('offers the right school activity for %j while keeping the organization private', async (relationships, label) => {
  mocks.stage.mockResolvedValue({ stage: 'first-solve' });
  mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? [publicCourse] : [] }));
  mocks.sessionToken.mockReturnValue('session');
  mocks.learningContexts.mockResolvedValue([{ organization: { name: '机构名称' }, relationships: relationships.map(kind => ({ kind })) }]);
  await withHome(host => {
    expect(host.querySelector('.study-agenda a')?.getAttribute('href')).toBe('/learn');
    expect(host.querySelector('.study-school h2')?.textContent).toBe('机构学习');
    expect(host.querySelector('.study-school .study-resource-facts')?.textContent).toBe(label);
    expect(host.querySelector('.study-courses')?.textContent).toContain('三阶入门');
    expect(host.textContent).not.toContain('机构名称');
  });
});

it('loads teachers once across strict mode effect restarts and starts the public catalog while preferences are pending', async () => {
  const profile = Promise.withResolvers<ReturnType<typeof emptySkillProfile>>();
  mocks.learning.mockImplementation(async path => path.startsWith('/me/skills?') ? profile.promise : { items: [] });
  mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? [publicCourse] : [] }));
  const host = document.createElement('div'), root = createRoot(host);
  try {
    await act(async () => root.render(createElement(StrictMode, {}, landingWithQueryState())));
    expect(mocks.teachers).toHaveBeenCalledOnce();
    expect(mocks.load).toHaveBeenCalledWith('courses', expect.objectContaining({ puzzle: '333' }));
    expect(host.textContent).not.toContain(publicCourse.title);
    await act(async () => profile.resolve({ ...emptySkillProfile('333'), dismissed: [publicCourse.id] }));
    expect(host.textContent).not.toContain(publicCourse.title);
  } finally { await act(async () => root.unmount()); }
});

it('uses the shell learner result without a second institution lookup or progress reload', async () => {
  mocks.sessionToken.mockReturnValue('session');
  const host = document.createElement('div'), root = createRoot(host);
  const render = (checking: boolean) => act(async () => root.render(createElement(PlatformNavigationContext.Provider, {
    value: true, children: createElement(PlatformEntryRolesContext.Provider, {
      value: { instructor: 'none', organization: false, learner: !checking, learnerSelf: false, checking, failed: false, retry() {} },
      children: landingWithQueryState(),
    }),
  })));
  try {
    await render(true);
    expect(host.querySelector('.study-agenda a[href="/learn"]')).toBeNull();
    await render(false);
    expect(host.querySelector('.study-agenda a[href="/learn"] .study-resource-facts')?.textContent).toBe('查看课表与反馈');
    expect(mocks.learningContexts).not.toHaveBeenCalled();
    expect(mocks.load.mock.calls.filter(([resource]) => resource === 'account-progress')).toHaveLength(1);
  } finally { await act(async () => root.unmount()); }
});

it('expires events and advances the day without rescoring the catalog on idle ticks', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 19, 23, 59, 0));
  const readTitle = vi.fn(() => '三阶入门');
  const courses = Array.from({ length: 60 }, (_, i) => ({ id: String(i), get title() { return readTitle(); } }));
  const upcoming = { id: 'soon', title: '近期活动', data: { startsAt: new Date(Date.now() + 30000).toISOString() } };
  mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? courses : resource === 'events' ? [upcoming] : [] }));
  try {
    await withHome(async host => {
      expect(host.querySelector('.study-explore')).not.toBeNull();
      expect(host.querySelector('.study-courses .platform-course-card-link')?.textContent).toBe('三阶入门');
      readTitle.mockClear();
      await act(() => { vi.advanceTimersByTime(15000); });
      expect(readTitle).not.toHaveBeenCalled();
      await act(() => { vi.advanceTimersByTime(15000); });
      expect(host.querySelector('.study-explore')).toBeNull();
      await act(() => { vi.advanceTimersByTime(30000); });
      expect(host.querySelector('.study-focus time')?.getAttribute('datetime')).toBe('2026-12-20');
    });
  } finally { vi.useRealTimers(); }
});

it('shows an inline recovery state when progress fails', async () => {
  mocks.load.mockImplementation(async resource => {
    if (resource === 'account-progress') throw new Error('unavailable');
    return { items: [] };
  });
  await withHome(host => {
    expect(host.querySelector('.study-agenda [role="status"]')?.textContent).toContain('学习进度暂时无法读取');
    expect(openAssessment(host).querySelector('.study-test-options a')?.textContent).toBe('测 5 把');
  });
});


it('keeps only tasks for the saved puzzle even within a mixed lesson', async () => {
  const four = { ...publicCourse, id: 'four', title: '四阶降阶', data: {
    ...publicCourse.data, firstTrialLessonId: 'trial-4', presentation: { tags: skillCourseTags('444', 'reduction') },
  } };
  mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? [publicCourse, four] : [] }));
  const task = { lessonId: 'cross', courseId: 'course-1', titleZh: '底层十字', titleEn: 'Cross', taskVersion: 'first',
    timerTask: { eventId: '333', maxMs: 20000, targetCount: 5 }, qualifiedCount: 2, attemptCount: 4, completed: false };
  mocks.learning.mockImplementation(async path => path === '/me/practice-event' ? { eventId: '444' }
    : path === '/me/skills?eventId=444&v=2' ? { ...emptySkillProfile('444'), skills: { solve: 'mastered', centers: 'mastered', pairing: 'fluent', reduction: 'learning' } }
    : path === '/me/lesson-tasks' ? { items: [task, {
      ...task, timerTask: { ...task.timerTask, eventId: '444' }, taskIndex: 1, taskCount: 2, taskVersion: 'second',
    }] } : {});
  await withHome(host => {
    expect(host.querySelector('.study-home > .study-greeting + .study-agenda')).not.toBeNull();
    expect([...host.querySelectorAll('.study-courses .platform-course-card-link')].map(a => a.textContent))
      .toEqual(['四阶降阶']);
    expect(host.querySelector('.study-courses .study-heading a')?.getAttribute('href')).toBe('/platform/courses');
    expect(openAssessment(host).querySelector('.study-test-options a[href^="/timer?event=444&assess=practice&return="]')).not.toBeNull();
    expect(host.querySelector('a[href*="assess=stage"]')).toBeNull();
    const homework = host.querySelector('.platform-home-tasks')!;
    expect(homework.textContent).toContain('已达标 2 / 5');
    expect(homework.querySelector('a[href="/timer?event=444&lessonTask=cross&taskVersion=second"]')).not.toBeNull();
    expect(homework.querySelector('a[href*="event=333"]')).toBeNull();
    expect(homework.querySelector('.platform-task-puzzle')?.textContent).toBe('02');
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
    expect(host.querySelector('.study-stage-test')?.textContent).toBe('水平测评');
    expect(openAssessment(host).querySelector('.study-test-options a:not([href*="quick"])')?.getAttribute('href')).toBe('/timer?event=' + timerId + '&assess=practice&return=' + encodeURIComponent('/zh/platform?puzzle=' + event));
    closeAssessment();
    expect(host.querySelector('.study-stage-edit')?.textContent).toBe('设置水平');
    expect([...host.querySelectorAll('.study-shortcuts a')].map(link => link.getAttribute('href')))
      .toEqual(['/platform/skills', '/platform/courses?puzzle=' + event]);
    await stageAction(host, '设置水平');
    expect(document.querySelector('.study-level-stages h3')?.textContent).toBe('手动选择阶段');
    expect(document.querySelectorAll('.study-level-grid button')).toHaveLength(32);
    expect(host.querySelector('.study-ladder, .study-preview, .study-agenda, a[href*="assess=stage"]')).toBeNull();
  }, '?stage=sub20');
});

it('keeps legacy course recommendations by event without restoring daily checks', async () => {
  mocks.user = null;
  const courses = ['三阶单手基础手法', '二阶入门', '三阶入门'].map((title, i) => ({
    id: 'c' + i, title, status: 'published', data: { firstTrialLessonId: 'trial-' + i },
  }));
  mocks.load.mockImplementation(async resource => ({
    items: resource === 'courses' ? courses : [],
  }));
  localStorage.setItem('cuberoot:platform:guest-stage:v1', JSON.stringify({ stage: 'first-solve' }));
  for (const [event, index] of [['222', 1], ['333oh', 0], ['333', 2]] as const) {
    localStorage.setItem('cuberoot:platform:practice-event:v1:guest', event);
    localStorage.setItem('cuberoot:platform:guest-skills:v1:' + event, JSON.stringify({
      ...emptySkillProfile(event), skills: event === '333oh' ? { solve: 'mastered', 'oh-turns': 'learning' } : { solve: 'unlearned' },
    }));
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
    expect(openAssessment(host).querySelector('.study-test-options a[href^="/timer?event=pyra&assess=practice&return="]')).not.toBeNull();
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
    expect(area.querySelector('h2')?.textContent).toBe('待完成作业');
    expect(area.textContent).toContain('已完成 1 / 3 项');
    expect(area.textContent).not.toMatch(/其他课程|免费试看|测 5 把|三阶入门|今日训练/);
    expect(area.querySelectorAll('.platform-home-lesson')).toHaveLength(1);
    expect(area.querySelectorAll('.platform-lesson-task')).toHaveLength(3);
    expect(area.querySelector('li')?.textContent).toContain('作业 2');
    expect(area.querySelector('li:last-child')?.textContent).toContain('已完成');
    expect([...area.querySelectorAll('.platform-lesson-task a')].map(link => link.getAttribute('href'))).toEqual([
      '/timer?event=333&lessonTask=lesson&taskVersion=second', '/timer?event=333&lessonTask=lesson&taskVersion=third',
      '/timer?event=333&lessonTask=lesson&taskVersion=first',
    ]);
    expect(host.querySelectorAll('a[href*=taskVersion]')).toHaveLength(3);
    expect(host.querySelector('a[href*=fourth]')).toBeNull();
    await act(async () => area.querySelector<HTMLButtonElement>('button[aria-label="切换课时"]')!.click());
    await act(async () => [...document.querySelectorAll<HTMLElement>('.platform-home-lesson-menu > button')].find(node => node.textContent?.includes('顶层专项'))!.click());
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
  mocks.learning.mockImplementation(async path => path === '/me/lesson-tasks' ? { items: rows }
    : path.startsWith('/me/checkins?') ? { today: toLocalIsoDate(new Date()), current: checkpoint ? 4 : 0, checkedToday: false } : {});
  mocks.load.mockImplementation(async resource => ({ items: resource === 'account-courses' ? [course]
    : resource === 'account-progress' && checkpoint ? [{ id: 'record', data: { lessonId: lessons[6].id,
      courseId: course.id, status: 'in_progress', progressBps: 6000 } }] : [] }));
  await withHome(async host => {
    expect(host.querySelectorAll('.platform-lesson-task')).toHaveLength(1);
    const link = () => host.querySelector('.platform-lesson-task a')?.getAttribute('href');
    expect(link()).toContain('lessonTask=' + lessons[checkpoint ? 6 : 5].id);
    const agenda = host.querySelector('.study-agenda')!;
    const resumeHref = '/platform/courses/course-1/learn/' + lessons[checkpoint ? 6 : 5].id;
    expect(agenda.querySelectorAll('.platform-home-lesson')).toHaveLength(1);
    expect(host.querySelector('.study-home > .study-greeting + .study-agenda')).toBe(agenda);
    expect(agenda.querySelector('.study-current + .study-homework')).not.toBeNull();
    expect(agenda.querySelector('.study-stage, .study-test-options')).toBeNull();
    const merged = agenda.querySelector('.study-current .platform-home-lesson')!;
    expect(merged.getAttribute('href')).toBe(resumeHref);
    expect(merged.textContent).toContain(checkpoint ? '继续学习' : '开始学习');
    expect(agenda.querySelector('.platform-home-tasks .platform-home-lesson')).toBeNull();
    expect(agenda.querySelector('.study-source')?.textContent).toBe(checkpoint ? '连续打卡 4 天' : undefined);
    if (checkpoint) expect(merged.querySelector('progress')?.value).toBe(6000);
    await act(async () => host.querySelector<HTMLButtonElement>('button[aria-label="切换课时"]')!.click());
    const options = [...document.querySelectorAll<HTMLElement>('.platform-home-lesson-menu > button')];
    expect(options).toHaveLength(16);
    await act(async () => options.find(option => option.textContent?.includes('课时 16'))!.click());
    expect(link()).toContain('lessonTask=lesson-15');
    expect(host.querySelectorAll('.platform-lesson-task')).toHaveLength(1);
    expect(agenda.querySelectorAll('.platform-home-lesson')).toHaveLength(2);
    expect(agenda.querySelector('.platform-home-tasks .platform-home-lesson')?.textContent).toContain('查看课时');
    expect(agenda.querySelector('.study-current .platform-home-lesson')?.getAttribute('href')).toBe(resumeHref);
    expect(agenda.textContent).toContain('当前课程');
  });
});

it('shows completed homework without a sample plan when the main event is 5×5', async () => {
  const completed = { lessonId: 'lesson', courseId: 'course', titleZh: '测试作业功能', taskVersion: 'v1',
    timerTask: { eventId: '555', maxMs: 20000, targetCount: 5 }, qualifiedCount: 5, attemptCount: 5,
    completed: true, completedAt: measuredAt };
  mocks.learning.mockImplementation(async path => path === '/me/practice-event' ? { eventId: '555' }
    : path === '/me/lesson-tasks' ? { items: [completed] } : {});
  await withHome(host => {
    expect(openAssessment(host).querySelector('.study-test-options a:not([href*="quick"])')?.getAttribute('href')).toBe('/timer?event=555&assess=practice&return=' + encodeURIComponent('/zh/platform?puzzle=555'));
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
    expect(host.querySelector('.study-agenda h2')?.textContent).toBe('当前课程');
    expect(host.querySelector('.platform-home-tasks h2')?.textContent).toBe('课时作业');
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

async function editSkills(verify: (host: HTMLDivElement, choose: (name: string, value: string) => Promise<void>) => Promise<void>) {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(NuqsTestingAdapter, { children: createElement(PlatformSkills) })));
    await verify(host, async (name, value) => {
      await act(async () => host.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)!.click());
      await act(async () => [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')]
        .find(button => button.textContent === value)!.click());
    });
  } finally {
    await act(async () => root.unmount());
    host.remove();
  }
}

it('keeps layer-by-layer distinct from F2L and uses saved skills even without a timed assessment', async () => {
  mocks.user = null;
  await editSkills(async (host, choose) => {
    await choose('复原方法', '层先法');
    expect(host.querySelector('[data-skill="solve"]')?.textContent).toContain('已掌握');
    expect(host.querySelector('[data-skill="f2l"]')?.textContent).toContain('未标记');
    expect(host.querySelector('.study-event-picker')?.hasAttribute('disabled')).toBe(true);
    await choose('基础 F2L', '学习中');
    await act(async () => host.querySelector<HTMLButtonElement>('.platform-button-primary')!.click());
    expect(host.querySelector('.study-event-picker')?.hasAttribute('disabled')).toBe(false);
  });
  const focus = { id: 'pair', title: '配对与入槽', data: { presentation: { tags: skillCourseTags('333', 'f2l') } } };
  mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? [
    publicCourse, focus, { id: 'unknown', title: '完整 OLL' },
    { id: 'other', title: 'SQ1', data: { presentation: { tags: skillCourseTags('sq1', 'shape') } } },
  ] : [] }));
  await withHome(async host => {
    expect(host.querySelector('.study-skill-link')?.getAttribute('href')).toBe('/platform/skills');
    expect(host.querySelector('.study-skill-link')?.textContent).toContain('层先法');
    expect(host.textContent).not.toContain('还不会复原？');
    expect([...host.querySelectorAll('.study-courses .platform-course-card-link')].map(node => node.textContent)).toEqual(['配对与入槽']);
    await act(async () => host.querySelector<HTMLButtonElement>('.study-feedback-trigger')!.click());
    await act(async () => [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')]
      .find(button => button.textContent?.includes('已掌握'))!.click());
    expect(host.querySelector('.study-courses')).toBeNull();
  });
  await withHome(host => expect(host.querySelector('.study-courses')).toBeNull());
  expect(mocks.learning).not.toHaveBeenCalled();
});

it('keeps a guest draft if another tab saves before it', async () => {
  mocks.user = null;
  await editSkills(async (host, choose) => {
    await choose('独立复原', '还不会');
    const key = 'cuberoot:platform:guest-skills:v1:333';
    const latest = JSON.stringify({ ...emptySkillProfile('333'), version: 1, skills: { solve: 'mastered' } });
    localStorage.setItem(key, latest);
    await act(async () => window.dispatchEvent(new StorageEvent('storage', { key })));
    await act(async () => host.querySelector<HTMLButtonElement>('.platform-button-primary')!.click());
    expect(host.textContent).toContain('档案已在其他页面更新');
    expect(host.querySelector('[data-skill="solve"]')?.textContent).toContain('还不会');
    expect(localStorage.getItem(key)).toBe(latest);
  });
});

it('shows learning evidence without upgrading skills and blocks writes after a session change', async () => {
  mocks.sessionToken.mockReturnValue('first-session');
  mocks.learning.mockImplementation(async path => path.includes('/me/skills') ? {
    ...emptySkillProfile('333'), version: 2, evidence: [
      { courseId: 'x', tags: skillCourseTags('333', 'f2l'), progressBps: 10000, quizPassed: true, homeworkCompleted: true },
    ],
  } : {});
  await editSkills(async (host, choose) => {
    const row = host.querySelector('[data-skill="f2l"]');
    expect(row?.textContent).toContain('已通过相关测验');
    expect(row?.textContent).toContain('完成过相关作业');
    expect(row?.getAttribute('data-rating')).toBe('unknown');
    await choose('基础 F2L', '学习中');
    expect(row?.textContent).toContain('独立复原');
    mocks.sessionToken.mockReturnValue('second-session');
    await act(async () => host.querySelector<HTMLButtonElement>('.platform-button-primary')!.click());
    expect(mocks.learning.mock.calls.some(([, , method]) => method === 'PUT')).toBe(false);
    expect(host.textContent).toContain('重新加载');
  });
});

it('keeps skills and filters when a non-WCA puzzle supports timed tests', async () => {
  mocks.user = null;
  localStorage.setItem('cuberoot:platform:practice-event:v1:guest', 'fto');
  localStorage.setItem('cuberoot:platform:guest-skills:v1:fto', JSON.stringify({
    ...emptySkillProfile('fto'), skills: { solve: 'mastered', centers: 'learning' },
  }));
  mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? [
    { id: 'fto', title: 'FTO 中心块', data: { presentation: { tags: skillCourseTags('fto', 'centers') } } },
    { id: '444', title: '四阶中心块', data: { presentation: { tags: skillCourseTags('444', 'centers') } } },
  ] : [] }));
  await withHome(host => {
    expect(openAssessment(host).querySelector('.study-test-options a:not([href*="quick"])')?.getAttribute('href')).toBe('/timer?event=fto&assess=practice&return=' + encodeURIComponent('/zh/platform?puzzle=fto'));
    expect([...host.querySelectorAll('.study-courses .platform-course-card-link')].map(node => node.textContent)).toEqual(['FTO 中心块']);
  }, '?stage=sub20');
});

it('saves only editable fields and keeps account evidence after a successful write', async () => {
  const original = { ...emptySkillProfile('333'), version: 4, evidence: [{
    courseId: 'first', tags: skillCourseTags('333', 'solve'), progressBps: 10000, homeworkCompleted: false, quizPassed: true,
  }] };
  mocks.learning.mockImplementation(async (path, data, method) => {
    if (method === 'PUT') return { ...data, version: 5 };
    return path.includes('/me/skills') ? original : {};
  });
  await editSkills(async (host, choose) => {
    await choose('复原方法', '层先法');
    await choose('基础 F2L', '还不会');
    await act(async () => host.querySelector<HTMLButtonElement>('.platform-button-primary')!.click());
    expect(mocks.learning.mock.calls.find(([, , method]) => method === 'PUT')?.slice(0, 3)).toEqual([
      '/me/skills', { eventId: '333', version: 4, method: 'lbl', skills: { solve: 'mastered', f2l: 'unlearned' }, dismissed: [] }, 'PUT',
    ]);
    expect(host.textContent).toContain('已保存到账号');
    expect(host.querySelector('[data-skill="solve"]')?.textContent).toContain('已通过相关测验');
  });
});

it.each(['333fm', '333mbf', 'dino'])('keeps the same learning shortcuts without issuing an unrelated scramble for %s', async event => {
  mocks.user = null;
  localStorage.setItem('cuberoot:platform:practice-event:v1:guest', event);
  await withHome(host => {
    expect(host.querySelector('a[href*="assess="]')).toBeNull();
    expect([...host.querySelectorAll('.study-shortcuts a')].map(link => link.getAttribute('href')))
      .toEqual(['/platform/skills', '/platform/courses?puzzle=' + event]);
  });
});

it('restores an independent time milestone and keeps the latest score after a manual adjustment', async () => {
  mocks.user = null;
  measurement();
  const three = localStorage.getItem('cuberoot-platform-stage-assessment:v1:guest');
  localStorage.setItem('cuberoot:platform:practice-event:v1:guest', '444');
  localStorage.setItem('cuberoot:platform:practice-result:v1:guest:444', JSON.stringify({
    measurement: { solves: Array.from({ length: 5 }, () => ({ ms: 84230, penalty: 'ok' })), measuredAt },
  }));
  await withHome(async host => {
    expect(openAssessment(host).querySelector('.study-stage-score')?.textContent).toContain('84.23');
    expect(openAssessment(host).querySelector('[aria-current=step]')?.getAttribute('aria-label')).toBe('90 秒以内');
    expect(openAssessment(host).querySelector('.study-test-options a:not([href*="quick"])')?.getAttribute('href')).toBe('/timer?event=444&assess=practice&return=' + encodeURIComponent('/zh/platform?puzzle=444'));
    await act(async () => document.querySelector<HTMLButtonElement>('.study-ladder button[aria-label="75 秒以内"]')!.click());
    await act(async () => host.querySelector<HTMLButtonElement>('.study-stage-confirm')!.click());
    expect(openAssessment(host).querySelector('.study-stage-score')?.textContent).toContain('84.23');
  });
  await withHome(host => expect(openAssessment(host).querySelector('[aria-current=step]')?.getAttribute('aria-label')).toBe('75 秒以内'));
  localStorage.setItem('cuberoot:platform:practice-event:v1:guest', '555');
  await withHome(host => expect(openAssessment(host).querySelector('.study-stage-score')).toBeNull());
  expect(localStorage.getItem('cuberoot-platform-stage-assessment:v1:guest')).toBe(three);
  expect(mocks.selectStage).not.toHaveBeenCalled();
});

it.each([...PLATFORM_TIMER_EVENTS, '333fm', '333mbf'])('wires %s results, ratings and current course evidence into home together', async eventId => {
  const skill = eventId === '333fm' ? 'niss' : 'practice';
  const rows = ['beginner', 'advanced'].map((level, i) => ({
    id: 'course-' + i, title: level, status: 'published', data: { lessonCount: 2,
      presentation: { tags: ['puzzle:' + eventId, 'skill:' + skill, 'level:' + level] } },
  }));
  const profile = { ...emptySkillProfile(eventId), skills: { solve: 'mastered', [skill]: 'learning' } } as const;
  let reviewed = false;
  mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? rows : [] }));
  mocks.learning.mockImplementation(async path => path === '/me/practice-event' ? { eventId }
    : path.startsWith('/me/skills?') ? { ...profile, evidence: reviewed ? [{
      courseId: 'course-1', progressBps: 10000, tags: rows[1].data.presentation.tags,
      quizNeedsReview: true, quizPassed: false, homeworkCompleted: false,
    }] : [] } : { items: [] });
  const setResult = (fast: boolean) => {
    if (eventId === '333fm' || eventId === '333mbf') {
      localStorage.setItem('cuberoot:platform:special-result:v1:u1:' + eventId, JSON.stringify(eventId === '333fm'
        ? { eventId, moves: fast ? 24 : 53, measuredAt }
        : { eventId, attempted: 14, solved: fast ? 14 : 7, seconds: 3300, measuredAt }));
      return;
    }
    const timer = fromWcaSpelling(eventId);
    const ms = fast ? 2500 : 3600000;
    const count = ['444bf', '555bf'].includes(eventId) ? 3 : 5;
    const solves = Array.from({ length: count }, () => ({ ms, penalty: 'ok' }));
    if (eventId === '333') mocks.stage.mockResolvedValue({ stage: fast ? 'sub10' : 'first-solve', assessment: { measuredAt, solves, ao5Ms: ms } });
    else localStorage.setItem('cuberoot:platform:practice-result:v1:u1:' + timer, JSON.stringify({ measurement: { measuredAt, solves } }));
  };
  const first = (host: HTMLDivElement) => host.querySelector('.study-courses .platform-course-card-link')?.textContent;
  setResult(false);
  await withHome(host => expect(first(host)).toBe('beginner'));
  setResult(true);
  await withHome(host => {
    expect(first(host)).toBe('advanced');
    expect(host.querySelector('.study-course-reason')?.textContent).toContain('正在学习');
  });
  reviewed = true;
  await withHome(host => {
    expect(first(host)).toBe('beginner');
    expect(host.querySelector('.study-course-reason')?.textContent).toContain('测验');
    expect(host.querySelectorAll('.study-courses .platform-course-card-link')).toHaveLength(1);
  });
  expect(mocks.learning.mock.calls.some(([, , method]) => method === 'PUT')).toBe(false);
});

it('reaches older matching courses beyond the first page and leaves hidden courses excluded', async () => {
  mocks.user = null;
  localStorage.setItem('cuberoot:platform:guest-skills:v1:333', JSON.stringify({
    ...emptySkillProfile('333'), skills: { solve: 'mastered', cross: 'learning' }, dismissed: ['hidden'],
  }));
  const tagged = (id: string) => ({ id, title: id, data: { presentation: { tags: skillCourseTags('333', 'cross') } } });
  mocks.load.mockImplementation(async (resource, options) => resource === 'courses' ? {
    items: options.page === 1 ? Array.from({ length: 60 }, (_, index) => ({ ...publicCourse, id: String(index) }))
      : [tagged('older'), tagged('hidden')], total: 62, pageSize: 60,
  } : { items: [] });
  await withHome(host => {
    expect([...host.querySelectorAll('.study-courses .platform-course-card-link')].map(a => a.textContent)).toEqual(['older']);
    expect(mocks.load).toHaveBeenCalledWith('courses', expect.objectContaining({ puzzle: '333', page: 2 }));
  });
});

it('never treats a failed profile read as an empty profile or bypasses hidden-course preferences', async () => {
  mocks.learning.mockImplementation(async path => {
    if (path.startsWith('/me/skills?')) throw new Error('offline');
    return { items: [] };
  });
  mocks.stage.mockResolvedValue({ stage: 'first-solve' });
  mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? [publicCourse] : [] }));
  await withHome(host => {
    expect(host.querySelector('.study-skill-summary [role=status]')?.textContent).toContain('无法读取技术档案');
    expect(host.querySelector('.study-no-course')).toBeNull();
    expect(host.querySelector('.study-courses')).toBeNull();
  });
});

it.each(['', '?view=student', '?view=learn', '?view=faster', '?view=browse&filter=222'])(
  'always opens the same learning center for new visitors and old URLs (%s)', async searchParams => {
    mocks.user = null;
    localStorage.setItem('cuberoot:platform:entry:v4:guest', JSON.stringify({ space: 'student', intent: 'browse' }));
    mocks.load.mockImplementation(async resource => ({ items: resource === 'courses' ? [publicCourse] : [] }));
    const host = document.createElement('div'), root = createRoot(host);
    try {
      await act(async () => root.render(createElement(NuqsTestingAdapter, { searchParams, children: createElement(PlatformPage) })));
      expect(host.querySelector('h1')?.textContent).toBe('学习中心');
      expect(host.querySelector('.study-stage-edit')).not.toBeNull();
      expect(host.querySelector('.study-courses')?.textContent).toContain(publicCourse.title);
      expect(host.textContent).not.toMatch(/我是学生|我是讲师|随便看看|切换方向|想从哪里开始|先逛逛|从零入门/);
      expect(host.querySelector('[data-intent], [data-direction], a[href*="view="]')).toBeNull();
      expect(mocks.learning).not.toHaveBeenCalled();
      expect(mocks.replace).not.toHaveBeenCalled();
    } finally { await act(async () => root.unmount()); }
  });

it.each(['active', 'pending', 'failed', 'checking'] as const)('keeps the learning center for instructors (%s) and school staff', async instructor => {
  const host = document.createElement('div'), root = createRoot(host);
  try {
    await act(async () => root.render(createElement(NuqsTestingAdapter, { children:
      createElement(PlatformEntryRolesContext.Provider, { value: { instructor, organization: true, learner: false, failed: false, checking: false, retry() {} }, children: createElement(PlatformPage) }),
    })));
    expect(host.querySelector('.study-home')).not.toBeNull();
    expect(host.querySelector('[data-role]')).toBeNull();
    expect(mocks.learning.mock.calls.filter(([,body]) => body)).toEqual([]);
    expect(mocks.replace).not.toHaveBeenCalled();
  } finally { await act(async () => root.unmount()); }
});

it('uses the selected puzzle and never leaks the query to a different learner', async () => {
  const host = document.createElement('div'), root = createRoot(host);
  const render = () => act(async () => root.render(createElement(NuqsTestingAdapter, {
    hasMemory: true, searchParams: '?puzzle=pyram', children: createElement(PlatformPage),
  })));
  try {
    await render();
    expect(openAssessment(host).querySelector('.study-test-options a')?.getAttribute('href')).toContain('event=pyra');
    closeAssessment();
    expect(host.querySelector('.study-shortcuts > a')?.getAttribute('href')).toBe('/platform/courses?puzzle=pyram');
    mocks.user = null;
    await render();
    expect(openAssessment(host).querySelector('.study-test-options a')?.getAttribute('href')).toContain('event=333');
    expect(host.querySelector('.study-home')).not.toBeNull();
  } finally { await act(async () => root.unmount()); }
});

it('waits for the active puzzle before exposing level controls, without blocking the header', async () => {
  const pending = Promise.withResolvers<unknown>();
  mocks.learning.mockImplementation(async path => path === '/me/entry?v=2' ? pending.promise
    : path.startsWith('/me/skills?') ? emptySkillProfile('444') : { items: [] });
  const host = document.createElement('div'), root = createRoot(host);
  try {
    await act(async () => root.render(createElement(NuqsTestingAdapter, { children: createElement(PlatformPage) })));
    expect(host.querySelector('.study-event-picker')).not.toBeNull();
    expect(host.querySelector('.study-stage-edit, .study-test-options, .study-shortcuts a')).toBeNull();
    await act(async () => pending.resolve({ homeworkEvent: '444' }));
    expect(openAssessment(host).querySelector('.study-test-options a')?.getAttribute('href')).toContain('event=444');
    expect(mocks.stage).not.toHaveBeenCalled();
  } finally { await act(async () => root.unmount()); }
});

it('does not block a stage link on a slow summary or allow a late role redirect', async () => {
  const pending = Promise.withResolvers<unknown>();
  mocks.learning.mockImplementation(async path => path === '/me/entry?v=2' ? pending.promise
    : path.startsWith('/me/skills?') ? emptySkillProfile('333') : { items: [] });
  const host = document.createElement('div'), root = createRoot(host);
  try {
    await act(async () => root.render(createElement(NuqsTestingAdapter, { searchParams: '?stage=sub20', children:
      createElement(PlatformEntryRolesContext.Provider, { value: { instructor: 'active', organization: false, learner: false, failed: false, checking: false, retry() {} }, children: createElement(PlatformPage) }),
    })));
    expect(host.querySelector('.study-preview')).not.toBeNull();
    await act(async () => pending.resolve({ homeworkEvent: '444' }));
    expect(host.querySelector('.study-preview')).not.toBeNull();
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(mocks.selectStage).not.toHaveBeenCalled();
  } finally { await act(async () => root.unmount()); }
});

it('keeps offline scores read-only even when saving a manual stage', async () => {
  measurement('u1');
  await withHome(async host => {
    const dialog = openAssessment(host);
    await act(async () => dialog.querySelector<HTMLButtonElement>('button[aria-label="稳定 20 秒"]')!.click());
    expect(mocks.selectStage).not.toHaveBeenCalled();
    await act(async () => host.querySelector<HTMLButtonElement>('.study-stage-confirm')!.click());
  });
  await withHome(host => {
    expect(openAssessment(host).querySelector('[aria-current="step"]')?.getAttribute('aria-label')).toBe('稳定 20 秒');
    expect(openAssessment(host).querySelector('.study-stage-score')?.textContent).toContain('34.28');
  });
  expect(mocks.stage.mock.calls.every(args => args.length === 1)).toBe(true);
  expect(mocks.selectStage).toHaveBeenCalledOnce();
});
