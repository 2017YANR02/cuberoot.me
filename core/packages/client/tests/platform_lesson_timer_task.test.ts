// @vitest-environment jsdom
import { PLATFORM_MAX_LESSON_TASKS, platformDrills, type PlatformTimerTask } from '@cuberoot/shared/platform';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { RunAction } from '@/components/platform/PlatformActionTypes';
import { PlatformContentReview } from '@/components/platform/PlatformContentReview';
import { DomainForm } from '@/components/platform/PlatformForm';
import { LESSON_EDIT_FIELDS } from '@/components/platform/PlatformFormDefinitions';
import { PlatformInstructorLessonCreate } from '@/components/platform/PlatformInstructorLessonCreate';
import { PLATFORM_ROUTES } from '@/lib/platform-routes';

vi.mock('@/lib/auth-store', async original => ({ ...await original<object>(), useAuthUser: () => ({ uid: 42 }) }));
vi.mock('@/hooks/useEntryRouter', () => ({ useEntryRouter: () => ({ replace: vi.fn() }) }));
vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));

const draftKey = 'cuberoot:platform:lesson-create:v1:42:course';
const timerTask = { eventId: '333', targetCount: 5, maxMs: 20_000 };
const slowTask = { ...timerTask, drill: 'slow', maxMs: null, maxGapMs: 810, maxTps: 2.3 };
const chooseDrill = async (eventId: string, id: string) => {
  const name = platformDrills(eventId).find(item => item.id === id)!.zh;
  await click('.platform-lesson-task-editor [data-open="true"] .compact-select-trigger');
  await act(async () => [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')]
    .find(button => button.textContent === name)!.click());
};
let host: HTMLDivElement, root: Root;
const click = async (selector: string) => act(async () => host.querySelector<HTMLButtonElement>(selector)!.click());
const add = () => click('.platform-lesson-task-add');
const remove = (index: number) => click(`button[aria-label="移除作业 ${index}"]`);
const expand = async (index: number) => act(async () => host.querySelectorAll<HTMLButtonElement>('.platform-lesson-task-editor .more-toggle')[index - 1].click());
const input = async (index: number, value: string, selector = '.platform-lesson-task-editor [data-open="true"] input') => act(async () => {
  const control = host.querySelectorAll<HTMLInputElement>(selector)[index];
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(control, value);
  control.dispatchEvent(new Event('input', { bubbles: true }));
});

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  localStorage.removeItem(draftKey);
});

function lessonDraft(mode: string) {
  localStorage.setItem(draftKey, JSON.stringify({
    slug: 'new', mode, titleZh: '新课时', titleEn: '', bodyZh: '课时正文', bodyEn: '',
    video: mode === 'video' ? { nodeId: 'uploaded-video', name: 'lesson.mp4', storedName: 'lesson.mp4', size: 10, offset: 10, lastModified: 1 } : undefined,
  }));
  const runAction = vi.fn().mockResolvedValue({ lesson: { id: 'new', reviewStatus: 'pending' } });
  const render = async (key: number) => act(async () => root.render(createElement(PlatformInstructorLessonCreate, {
    key, definition: PLATFORM_ROUTES.find(route => route.id === 'instructor-lesson-new')!,
    entity: { id: 'course', title: 'Course' }, params: { id: 'course' }, busy: null, runAction,
  })));
  const submit = () => host.querySelector<HTMLButtonElement>('.platform-lesson-create-footer .platform-button-primary')!;
  return { runAction, render, submit };
}

it.each(['text', 'video'])('restores an incomplete %s lesson task, then publishes the exact per-solve limit', async mode => {
  const { runAction, render, submit } = lessonDraft(mode);
  await render(1);
  await add();
  await click('.platform-lesson-task-editor .pp-trigger');
  await act(async () => [...document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')]
    .find(button => button.textContent?.includes('二阶'))!.click());
  await input(0, '10');
  await input(1, '');
  await render(2);
  expect(submit().disabled).toBe(true);
  await input(1, '12.345');
  expect(submit().disabled).toBe(true);
  await input(1, '12.34');
  await act(async () => submit().click());
  expect(runAction).toHaveBeenCalledWith('save-course-lesson', 'course', expect.objectContaining({
    status: 'published', timerTasks: [{ eventId: '222', targetCount: 10, maxMs: 12_340 }],
  }));
});

it.each([
  { timerTask: null }, { timerTask }, { timerTask: slowTask }, { timerTasks: [timerTask, slowTask] },
])('omits unchanged goals %j when saving only a title', async data => {
  const runAction = vi.fn().mockResolvedValue({});
  await act(async () => root.render(createElement(DomainForm, {
    definition: PLATFORM_ROUTES.find(route => route.id === 'instructor-lesson-edit')!,
    busy: null, runAction, resourceId: 'course',
    entity: { id: 'lesson', status: 'published', title: '原课时', data: { titleZh: '原课时', ...data } },
    spec: { action: 'save-course-lesson', title: { zh: '编辑课时', en: 'Edit lesson' },
      fields: LESSON_EDIT_FIELDS.filter(field => field.key === 'timerTasks' || field.key === 'titleZh'),
      payloadBase: { lessonId: 'lesson' } },
  })));
  if (data.timerTasks) await expand(2);
  const target = data.timerTasks?.[1] ?? data.timerTask;
  if (target) await input(1, target.maxMs === null ? '0.810' : '20.00');
  await input(0, '新标题', 'input[type="text"]');
  await click('button[value="publish"]');
  expect(runAction).toHaveBeenCalledWith('save-course-lesson', 'course', {
    status: 'published', lessonId: 'lesson', titleZh: '新标题',
  });
});

it('does not send a saved video draft goal again when resuming submission', async () => {
  const goal = { eventId: '333', targetCount: '5', maxSeconds: '20' };
  localStorage.setItem(draftKey, JSON.stringify({
    slug: 'new', lessonId: 'lesson', mode: 'video', titleZh: '课时', titleEn: '', bodyZh: '', bodyEn: '',
    video: { nodeId: 'video', name: 'lesson.mp4', storedName: 'lesson.mp4', size: 10, offset: 10, lastModified: 1 },
    timerTask: goal, savedTimerTask: goal, coverSaved: true,
  }));
  const runAction = vi.fn().mockResolvedValue({ lesson: { id: 'lesson', reviewStatus: 'pending' } });
  await act(async () => root.render(createElement(PlatformInstructorLessonCreate, {
    definition: PLATFORM_ROUTES.find(route => route.id === 'instructor-lesson-new')!,
    entity: { id: 'course', title: 'Course' }, params: { id: 'course' }, busy: null, runAction,
  })));
  await click('.platform-lesson-create-footer .platform-button-primary');
  expect(runAction.mock.calls[0][2]).toMatchObject({ lessonId: 'lesson', status: 'published' });
  expect(runAction.mock.calls[0][2]).not.toHaveProperty('timerTask');
  expect(runAction.mock.calls[0][2]).not.toHaveProperty('timerTasks');
});

it('treats a count-only goal, an unchanged published goal and explicit removal as distinct edits', async () => {
  const runAction = vi.fn().mockResolvedValue({});
  await renderEditor(runAction, timerTask);
  const publish = 'button[value="publish"]';
  expect(host.querySelector(publish)).toBeNull();
  await input(1, '20.00');
  expect(host.querySelector(publish)).toBeNull();
  await act(async () => [...host.querySelectorAll('button')].find(button => button.textContent === '只计把数')!.click());
  await click('button[type="submit"]:not([value])');
  expect(runAction).toHaveBeenCalledWith('save-course-lesson', 'course', {
    status: 'working_draft', lessonId: 'lesson', timerTasks: [{ ...timerTask, maxMs: null }],
  });
  await remove(1);
  await click(publish);
  expect(runAction).toHaveBeenLastCalledWith('save-course-lesson', 'course', {
    status: 'published', lessonId: 'lesson', timerTasks: [],
  });
});

function taskComparison() {
  return [...host.querySelectorAll('.platform-content-review-field')]
    .find(field => field.querySelector('h4')?.textContent === '计时作业')
    ?.querySelector('.platform-content-review-comparison')?.textContent;
}

it.each([
  { candidate: null, expected: ['本次移除'] },
  { candidate: slowTask, expected: ['0.81', '2.3'] },
])('compares the live goal with $candidate for review', async ({ candidate, expected }) => {
  await act(async () => root.render(createElement(PlatformContentReview, {
    lesson: true, admin: true, inline: true, busy: null, runAction: vi.fn(), courseId: 'course',
    entity: { id: 'lesson', title: '课时', data: { timerTask: candidate, reviewBase: { timerTask } } },
  })));
  const diff = taskComparison();
  expect(diff).toContain('20 秒');
  for (const detail of expected) expect(diff).toContain(detail);
});

async function renderEditor(runAction: RunAction, initialTask: PlatformTimerTask | PlatformTimerTask[], timerTasksRevision?: string) {
  await act(async () => root.render(createElement(DomainForm, {
    definition: PLATFORM_ROUTES.find(route => route.id === 'instructor-lesson-edit')!,
    busy: null, runAction, resourceId: 'course',
    entity: { id: 'lesson', status: 'published', title: '课时', data: Array.isArray(initialTask) ? { timerTasks: initialTask, timerTasksRevision } : { timerTask: initialTask } },
    spec: { action: 'save-course-lesson', title: { zh: '编辑课时', en: 'Edit lesson' },
      fields: LESSON_EDIT_FIELDS.filter(field => field.key === 'timerTasks'), payloadBase: { lessonId: 'lesson' } },
  })));
}

it('restores unfinished slow turning limits and rejects impossible or over-precise targets', async () => {
  const { runAction, render, submit } = lessonDraft('text');
  await render(1);
  await add();
  await chooseDrill('333', 'slow');
  await input(1, '0.81');
  await input(2, '');
  await render(2);
  expect(submit().disabled).toBe(true);
  expect(host.querySelectorAll<HTMLInputElement>('.platform-lesson-task-editor input')[1].value).toBe('0.81');
  await input(2, '2');
  for (const gap of ['0.5', '0.49', '0.8101', '5.01']) {
    await input(1, gap);
    if (Number(gap) <= 0.5) expect(host.querySelector('.platform-lesson-task-editor [role="alert"]')?.textContent).toContain('0.51');
    expect(submit().disabled).toBe(true);
  }
  await input(1, '0.81');
  await input(2, '2.31');
  expect(submit().disabled).toBe(true);
  await input(2, '2.3');
  await act(async () => submit().click());
  expect(runAction.mock.calls[0][2].timerTasks).toEqual([slowTask]);
});

it('replaces the slow turning constraints with a timed step and clears the step on event change', async () => {
  const runAction = vi.fn().mockResolvedValue({});
  await renderEditor(runAction, slowTask);
  const step = platformDrills('333').find(item => item.id === 'cross')!;
  await chooseDrill('333', step.id);
  expect(host.textContent).toContain(step.hintZh);
  await input(1, '4.56');
  await click('button[type="submit"]:not([value])');
  expect(runAction.mock.calls[0][2].timerTasks).toEqual([{ ...timerTask, drill: step.id, maxMs: 4560 }]);
  await click('.platform-lesson-task-editor .pp-trigger');
  await act(async () => [...document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')]
    .find(button => button.textContent?.includes('四阶'))!.click());
  await input(1, '60');
  await click('button[value="publish"]');
  expect(runAction.mock.calls[1][2].timerTasks).toEqual([{ ...timerTask, eventId: '444', maxMs: 60_000 }]);
});

it.each(['text', 'video'])('recovers all %s tasks and validates a collapsed incomplete rule before submission', async mode => {
  const { runAction, render, submit } = lessonDraft(mode);
  await render(1);
  await add();
  await add();
  await chooseDrill('333', 'slow');
  await input(1, '0.81');
  await input(2, '');
  await add();
  await chooseDrill('333', 'cross');
  await input(1, '4.56');
  expect(submit().disabled).toBe(true);
  await render(2);
  expect(submit().disabled).toBe(true);
  await input(2, '2.3');
  await act(async () => submit().click());
  expect(runAction.mock.calls[0][2].timerTasks).toEqual([timerTask, slowTask, { ...timerTask, drill: 'cross', maxMs: 4560 }]);
});

it('edits one of two identical rules and removes the middle task without changing its neighbors', async () => {
  const runAction = vi.fn().mockResolvedValue({});
  await renderEditor(runAction, [timerTask, slowTask, timerTask]);
  await expand(3);
  await input(0, '8');
  await remove(2);
  await input(1, '18');
  await click('button[value="publish"]');
  expect(runAction.mock.calls[0][2].timerTasks).toEqual([timerTask, { ...timerTask, targetCount: 8, maxMs: 18_000 }]);
});

it('keeps source keys attached to the correct duplicate when changing a drill or replacing the first task', async () => {
  const runAction = vi.fn().mockResolvedValue({});
  const first = { ...timerTask, taskKey: crypto.randomUUID() };
  const second = { ...timerTask, taskKey: crypto.randomUUID() };
  await renderEditor(runAction, [first, second], 'revision-a');
  await chooseDrill('333', 'cross');
  await input(0, '8');
  await click('button[type="submit"]:not([value])');
  expect(runAction.mock.calls[0][2].timerTasksRevision).toBe('revision-a');
  expect(runAction.mock.calls[0][2].timerTasks).toStrictEqual([{ ...first, targetCount: 8, drill: 'cross' }, second]);
  await remove(1);
  await add();
  await click('button[value="publish"]');
  expect(runAction.mock.calls[1][2].timerTasks).toStrictEqual([second, timerTask]);
});

it('resumes a video draft with the remaining source key after removing one identical task', async () => {
  const { runAction, render, submit } = lessonDraft('video');
  const timerTasks = [1, 2].map(() => ({ eventId: '333', targetCount: '5', maxSeconds: '20', taskKey: crypto.randomUUID() }));
  localStorage.setItem(draftKey, JSON.stringify({
    ...JSON.parse(localStorage.getItem(draftKey)!), lessonId: 'lesson', coverSaved: true, timerTasks, savedTimerTasks: timerTasks,
  }));
  await render(1);
  await remove(1);
  await render(2);
  await act(async () => submit().click());
  expect(runAction.mock.calls[0][2].timerTasks).toStrictEqual([{ ...timerTask, taskKey: timerTasks[1].taskKey }]);
});

it('allows another assignment at the limit only after removal', async () => {
  await renderEditor(vi.fn(), Array.from({ length: PLATFORM_MAX_LESSON_TASKS }, () => timerTask));
  const button = host.querySelector<HTMLButtonElement>('.platform-lesson-task-add')!;
  expect(button.disabled).toBe(true);
  await remove(1);
  expect(button.disabled).toBe(false);
  await add();
  expect(button.disabled).toBe(true);
  expect(host.querySelector('button[value="publish"]')).toBeNull();
});

it('shows changes beyond the first rule, including removal when a legacy goal is also present', async () => {
  const review = async (timerTasks: PlatformTimerTask[]) => act(async () => root.render(createElement(PlatformContentReview, {
    lesson: true, admin: true, inline: true, busy: null, runAction: vi.fn(), courseId: 'course',
    entity: { id: 'lesson', title: '课时', data: { timerTask, timerTasks, reviewBase: { timerTasks: [timerTask, slowTask] } } },
  })));
  await review([timerTask, { ...slowTask, maxTps: 3.5 }]);
  const diff = taskComparison();
  expect(diff).toContain('2.3 TPS');
  expect(diff).toContain('3.5 TPS');
  await review([]);
  expect(taskComparison()).toContain('本次移除');
});
