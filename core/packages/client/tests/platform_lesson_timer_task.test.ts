// @vitest-environment jsdom
import { PLATFORM_MAX_LESSON_TASKS, platformDrills, type PlatformTimerTask } from '@cuberoot/shared/platform';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { RunAction } from '@/components/platform/PlatformActionTypes';
import { PlatformLessonPreview } from '@/components/platform/PlatformLessonPreview';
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
const activeTask = '.platform-lesson-task-editor [data-open="true"] .platform-lesson-task-fields';
const active = () => host.querySelector<HTMLElement>(activeTask)!;
const field = (key: string) => active().querySelector<HTMLInputElement>(`[data-field="${key}"]`);
const toggle = (name: 'time' | 'tps' | 'gap') => {
  const label = { time: '限制单把用时', tps: '要求平均转速（TPS）', gap: '限制单步最长停顿（连贯性）' }[name];
  return click(`${activeTask} [role="switch"][aria-label="${label}"]`);
};
const segment = (label: string) => act(async () => {
  const button = [...active().querySelectorAll('button')].find(node => node.textContent === label);
  expect(button, label).toBeTruthy();
  button!.click();
});
async function chooseDrill(eventId: string, id: string) {
  const steps = platformDrills(eventId).filter(row => !['full', 'slow'].includes(row.id));
  const drill = steps.find(row => row.id === id)!;
  if (!active().querySelector('.compact-select-trigger')) await segment('分步练习');
  if (drill.method) await segment(drill.method === 'Roux' ? '桥式' : drill.method);
  await click(`${activeTask} .compact-select-trigger`);
  const options = [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')];
  expect(options.map(button => button.textContent)).toEqual(steps.filter(row => row.method === drill.method).map(row => row.zh));
  await act(async () => options.find(button => button.textContent === drill.zh)!.click());
  expect(active().textContent).toContain(drill.hintZh);
  expect(active().querySelector('.compact-select-trigger')?.getAttribute('aria-expanded')).toBe('false');
}
let host: HTMLDivElement, root: Root;
const click = async (selector: string) => act(async () => host.querySelector<HTMLButtonElement>(selector)!.click());
const add = () => click('.platform-lesson-task-add');
const remove = (index: number) => click(`button[aria-label="移除作业 ${index}"]`);
const expand = async (index: number) => act(async () => host.querySelectorAll<HTMLButtonElement>('.platform-lesson-task-editor .more-toggle')[index - 1].click());
const input = async (key: string, value: string) => act(async () => {
  const control = key === 'title' ? host.querySelector<HTMLInputElement>('input[type="text"]')! : field(key)!;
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
  const runAction = vi.fn().mockResolvedValue({ lesson: { id: 'new', status: 'published' } });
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
  await input('targetCount', '10');
  await input('maxSeconds', '');
  await render(2);
  expect(submit().disabled).toBe(true);
  await input('maxSeconds', '12.345');
  expect(submit().disabled).toBe(true);
  await input('maxSeconds', '12.34');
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
  if (target?.maxMs === null) await input('maxGapSeconds', '0.810');
  else if (target) await input('maxSeconds', '20.00');
  await input('title', '新标题');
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
  const runAction = vi.fn().mockResolvedValue({ lesson: { id: 'lesson', status: 'published' } });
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
  await input('maxSeconds', '20.00');
  expect(host.querySelector(publish)).toBeNull();
  await toggle('time');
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

it.each([true, false])('previews the current single-task lesson without approval controls (admin %s)', async admin => {
  await act(async () => root.render(createElement(PlatformLessonPreview, {
    admin, courseId: 'course', lesson: { id: 'lesson', title: '课时', data: { timerTask: slowTask } },
  })));
  expect(host.textContent).toContain('0.81');
  expect(host.textContent).toContain('2.3');
  expect(host.querySelector('button')).toBeNull();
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

it('restores unfinished limits and rejects impossible or over-precise targets', async () => {
  const { runAction, render, submit } = lessonDraft('text');
  await render(1);
  await add();
  await toggle('time');
  await toggle('tps');
  await toggle('gap');
  await input('maxGapSeconds', '0.81');
  await input('minTps', '');
  await render(2);
  expect(submit().disabled).toBe(true);
  expect(field('maxGapSeconds')?.value).toBe('0.81');
  expect(active().querySelector('[role="alert"]')?.textContent).toContain('下限或上限');
  await input('maxTps', '2');
  await input('maxGapSeconds', '0.5');
  expect(submit().disabled).toBe(false);
  for (const gap of ['0.49', '0.8101', '60.01']) {
    await input('maxGapSeconds', gap);
    if (Number(gap) < 0.5) expect(active().querySelector('[role="alert"]')?.textContent).toContain('0.5 秒');
    expect(submit().disabled).toBe(true);
  }
  await input('maxGapSeconds', '0.81');
  await input('maxTps', '2.31');
  expect(submit().disabled).toBe(true);
  await input('maxTps', '2.3');
  await act(async () => submit().click());
  expect(runAction.mock.calls[0][2].timerTasks).toEqual([{ eventId: '333', targetCount: 5, maxMs: null, maxGapMs: 810, maxTps: 2.3 }]);
});

it('keeps compatible goals across methods and clears unsupported steps and metrics on event change', async () => {
  const runAction = vi.fn().mockResolvedValue({});
  await renderEditor(runAction, slowTask);
  await chooseDrill('333', 'cross');
  await toggle('time');
  await input('maxSeconds', '4.56');
  await click('button[type="submit"]:not([value])');
  expect(runAction.mock.calls[0][2].timerTasks).toEqual([{ ...slowTask, drill: 'cross', maxMs: 4560 }]);
  await click('.platform-lesson-task-editor .pp-trigger');
  await act(async () => [...document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')]
    .find(button => button.textContent?.includes('魔表'))!.click());
  expect(active().textContent).not.toMatch(/练习范围|练习步骤|转速（TPS）|最长停顿/);
  expect(active().querySelectorAll('[role=switch]')).toHaveLength(1);
  await input('maxSeconds', '60');
  await click('button[value="publish"]');
  expect(runAction.mock.calls[1][2].timerTasks).toEqual([{ ...timerTask, eventId: 'clock', maxMs: 60_000 }]);
});

it.each(['text', 'video'])('recovers all %s tasks and validates a collapsed incomplete rule before submission', async mode => {
  const { runAction, render, submit } = lessonDraft(mode);
  await render(1);
  await add();
  await add();
  await toggle('time');
  await toggle('tps');
  await toggle('gap');
  await input('maxGapSeconds', '0.81');
  await input('minTps', '');
  await add();
  await chooseDrill('333', 'cross');
  await input('maxSeconds', '4.56');
  expect(submit().disabled).toBe(true);
  await render(2);
  expect(submit().disabled).toBe(true);
  await input('maxTps', '2.3');
  await act(async () => submit().click());
  expect(runAction.mock.calls[0][2].timerTasks).toEqual([timerTask,
    { ...timerTask, maxMs: null, maxGapMs: 810, maxTps: 2.3 }, { ...timerTask, drill: 'cross', maxMs: 4560 }]);
});

it('edits one of two identical rules and removes the middle task without changing its neighbors', async () => {
  const runAction = vi.fn().mockResolvedValue({});
  await renderEditor(runAction, [timerTask, slowTask, timerTask]);
  await expand(3);
  await input('targetCount', '8');
  await remove(2);
  await input('maxSeconds', '18');
  await click('button[value="publish"]');
  expect(runAction.mock.calls[0][2].timerTasks).toEqual([timerTask, { ...timerTask, targetCount: 8, maxMs: 18_000 }]);
});

it('keeps source keys attached to the correct duplicate when changing a drill or replacing the first task', async () => {
  const runAction = vi.fn().mockResolvedValue({});
  const first = { ...timerTask, taskKey: crypto.randomUUID() };
  const second = { ...timerTask, taskKey: crypto.randomUUID() };
  await renderEditor(runAction, [first, second], 'revision-a');
  await chooseDrill('333', 'cross');
  await input('targetCount', '8');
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

it('previews all current tasks and respects removal even when a legacy goal is present', async () => {
  const preview = async (timerTasks: PlatformTimerTask[]) => act(async () => root.render(createElement(PlatformLessonPreview, {
    courseId: 'course', lesson: { id: 'lesson', title: '课时', data: { timerTask, timerTasks } },
  })));
  await preview([timerTask, { ...slowTask, maxTps: 3.5 }]);
  expect(host.querySelectorAll('li')).toHaveLength(2);
  expect(host.textContent).toContain('20');
  expect(host.textContent).toContain('3.5 TPS');
  await preview([]);
  expect(host.textContent).toBe('');
});

it('saves time only, TPS only, combined limits and an unrestricted step in one lesson', async () => {
  const { runAction, render, submit } = lessonDraft('text');
  await render(1);
  await add();
  expect(active().textContent).toContain('基础设置');
  expect(active().textContent).toContain('单把达标条件');
  expect(active().querySelector('.compact-select-trigger')).toBeNull();
  expect(active().querySelectorAll('[role=switch]')).toHaveLength(3);
  await input('maxSeconds', '10');
  await add();
  await toggle('time');
  await toggle('tps');
  expect(field('minTps')?.value).toBe('3');
  expect(field('maxTps')?.value).toBe('');
  await add();
  await input('maxSeconds', '10');
  await toggle('tps');
  await input('minTps', '5');
  await toggle('gap');
  expect(field('maxGapSeconds')?.value).toBe('1');
  expect(active().textContent).toContain('每把须同时满足已开启的条件');
  const limits = host.querySelectorAll('.platform-lesson-task-heading [aria-expanded="true"] .platform-task-target small > span');
  expect(Array.from(limits, item => item.textContent)).toEqual(['每把 ≤ 10 秒', '停顿 ≤ 1 秒', '平均 ≥ 5 TPS']);
  await add();
  await toggle('time');
  await chooseDrill('333', 'f2l');
  await chooseDrill('333', 'fb');
  const summary = host.querySelector('.platform-lesson-task-heading [aria-expanded="true"]')!;
  expect(summary.querySelector('.platform-task-number')?.textContent).toBe('作业 4');
  expect(summary.querySelector('.platform-task-subject')?.textContent).toContain('桥式 左桥 FB');
  expect(summary.textContent).not.toMatch(/[·•]/);
  await chooseDrill('333', 'zzleft');
  await segment('整把复原');
  expect(active().querySelector('.compact-select-trigger')).toBeNull();
  expect(active().textContent).not.toContain('解法分类');
  await chooseDrill('333', 'cross');
  expect(active().textContent).toContain('不限时间与转速');
  await act(async () => submit().click());
  expect(runAction.mock.calls[0][2].timerTasks).toStrictEqual([
    { ...timerTask, maxMs: 10000 },
    { ...timerTask, maxMs: null, minTps: 3 },
    { ...timerTask, maxMs: 10000, minTps: 5, maxGapMs: 1000 },
    { ...timerTask, maxMs: null, drill: 'cross' },
  ]);
});

it.each([['333oh', 'cmll', true], ['222', 'cll', true], ['222', 'eg1', true],
  ['444', 'edges', false], ['pyram', 'v', false]] as const)('filters methods for %s / %s', async (eventId, drill, grouped) => {
  const save = vi.fn().mockResolvedValue({});
  await renderEditor(save, { ...timerTask, eventId });
  if (eventId === 'pyram') expect(active().querySelectorAll('[role=switch]')).toHaveLength(1);
  await chooseDrill(eventId, drill);
  expect(active().textContent?.includes('解法分类')).toBe(grouped);
  expect(active().querySelectorAll('[role=switch]')).toHaveLength(3);
  await click('button[value="publish"]');
  expect(save.mock.calls[0][2].timerTasks).toStrictEqual([{ ...timerTask, eventId, drill }]);
});

it('keeps the original slow rule and task key while editing an optional range', async () => {
  const save = vi.fn().mockResolvedValue({});
  const initial = { ...slowTask, taskKey: 'original' };
  await renderEditor(save, initial);
  expect(active().querySelector('.compact-select-trigger')).toBeNull();
  expect([...active().querySelectorAll('[role=switch]')].map(el => el.getAttribute('aria-checked')))
    .toEqual(['false', 'true', 'true']);
  expect(field('minTps')?.value).toBe('');
  expect(field('maxTps')?.value).toBe('2.3');
  await input('minTps', '3');
  expect(active().querySelector('[role="alert"]')?.textContent).toContain('下限不能高于上限');
  await input('maxTps', '4');
  await toggle('time');
  await click('button[value="publish"]');
  expect(save.mock.calls[0][2].timerTasks).toStrictEqual([{ ...initial, minTps: 3, maxTps: 4, maxMs: 20000 }]);
});

it('removes disabled restrictions and saves the legacy slow rule as full when its last metric is off', async () => {
  const save = vi.fn().mockResolvedValue({});
  await renderEditor(save, slowTask);
  await toggle('tps');
  expect(field('minTps')).toBeNull();
  expect(field('maxTps')).toBeNull();
  await click('button[type="submit"]:not([value])');
  expect(save.mock.calls[0][2].timerTasks).toStrictEqual([{ ...timerTask, drill: 'slow', maxMs: null, maxGapMs: 810 }]);
  await toggle('gap');
  expect(field('maxGapSeconds')).toBeNull();
  await click('button[value="publish"]');
  expect(save.mock.calls[1][2].timerTasks).toStrictEqual([{ ...timerTask, maxMs: null }]);
});

it('keeps a single bound valid and never compares a temporarily empty input as zero', async () => {
  const save = vi.fn().mockResolvedValue({});
  await renderEditor(save, { ...timerTask, drill: 'slow', minTps: 2, maxTps: 3, maxGapMs: 500 });
  const invalid = () => [...active().querySelectorAll<HTMLInputElement>('input[aria-invalid=true]')].map(el => el.dataset.field);
  for (const key of ['targetCount', 'maxSeconds', 'maxGapSeconds', 'minTps', 'maxTps']) {
    const original = field(key)!.value;
    await input(key, '');
    expect(invalid()).toEqual(key.endsWith('Tps') ? [] : [key]);
    await input(key, original);
    expect(invalid()).toEqual([]);
  }
  await input('maxTps', '1.5');
  expect(invalid()).toEqual(['minTps', 'maxTps', 'maxGapSeconds']);
  await input('maxTps', '');
  expect(invalid()).toEqual([]);
  await click('button[value="publish"]');
  expect(save.mock.calls[0][2].timerTasks).toStrictEqual([{ ...timerTask, drill: 'slow', minTps: 2, maxGapMs: 500 }]);
});
