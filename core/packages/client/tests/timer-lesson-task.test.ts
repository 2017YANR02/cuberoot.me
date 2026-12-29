// @vitest-environment jsdom
import { act, createElement, Fragment, type ComponentProps, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { PlatformTimerAssignment } from '@cuberoot/shared/platform';
import type { Penalty, TimerPhase } from '@cuberoot/shared/timer';
import type SoloView from '@/app/[lang]/timer/_shell/SoloView';
import LessonTaskView from '@/app/[lang]/timer/_shell/LessonTaskView';

const api = vi.hoisted(() => ({ owner: '', load: vi.fn(), submit: vi.fn() }));
const school = vi.hoisted(() => ({ getSmartCubeTask: vi.fn(), submitSmartCubeAttempt: vi.fn() }));
vi.mock('@/lib/teaching/smart-cube', () => school);
type SoloProps = ComponentProps<typeof SoloView>;

// Exercise the assignment boundary. SoloView owns devices, previews, and timing input.
let session: NonNullable<SoloProps['assessment']> | undefined;
const pad = { phase: 'idle' as TimerPhase, cancel: vi.fn() };
vi.mock('@/app/[lang]/timer/_shell/SoloView', () => ({
  default: ({ assessment }: SoloProps) => {
    if (!assessment?.lesson) throw new Error('Expected a lesson session on the main Solo timer');
    session = assessment;
    return createElement(Fragment, null, assessment.progress, assessment.statistics, assessment.devices,
      !assessment.blocked && assessment.lesson.guide(pad.phase, pad.cancel),
      assessment.lesson.feedback, assessment.actions);
  },
}));

function solo() {
  if (!session?.lesson) throw new Error('Lesson session missing');
  return { ...session, lesson: session.lesson };
}

vi.mock('@/lib/auth-store', () => ({ getOwnerKey: () => api.owner, useOwnerKey: () => api.owner, loginHref: () => '/account' }));
vi.mock('@/lib/platform-learning', () => ({
  platformLearningRequest: (path: string, body: unknown, method: string, signal: AbortSignal, key?: string) =>
    method === 'GET' ? api.load(path, signal) : api.submit(path, body, signal, key),
}));
vi.mock('@/components/AppLink', () => ({ default: ({ href, children }: { href: string; children: ReactNode }) =>
  createElement('a', { href }, children) }));
vi.mock('@/components/StartupStatus', () => ({ ClientLoadStatus: () => null }));
vi.mock('@/hooks/useDocumentTitle', () => ({ useDocumentTitle: vi.fn() }));
vi.mock('@/i18n/tr', () => ({ useLang: () => 'en', tr: (message: { en: string }) => message.en }));

const task: PlatformTimerAssignment = {
  lessonId: 'lesson', courseId: 'course', taskVersion: 'first', titleZh: '', titleEn: 'Homework',
  timerTask: { eventId: 'pyram', targetCount: 5, maxMs: 20000 },
  qualifiedCount: 4, attemptCount: 6, completed: false,
};
let root: Root;
let container: HTMLDivElement;
const show = async () => act(async () => root.render(createElement(LessonTaskView, { lessonId: task.lessonId })));
const button = (text: string) => [...container.querySelectorAll('button')].find(node => node.textContent === text)!;
const click = async (text: string) => act(async () => button(text).click());

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  vi.clearAllMocks();
  api.submit.mockReset();
  api.load.mockReset();
  api.owner = 'u1';
  pad.phase = 'idle';
  session = undefined;
  api.load.mockResolvedValue(task);
  sessionStorage.clear();
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function solve(timeMs: number, penalty: Penalty = 'ok') {
  expect(solo().blocked).toBe(false);
  const { event, scramble = 'R U' } = solo().lesson;
  await act(async () => solo().onSolve({ id: 'solo-result', ts: 1000, event, scramble, timeMs, penalty }));
  expect(solo().blocked).toBe(true);
  expect(solo().solves).toMatchObject([{ timeMs, penalty, scramble, event }]);
}

it('describes the active input phase without relying on colour and routes cancel to the timer', async () => {
  await show();
  const guide = container.querySelector('.lesson-timer-guide')!;
  const status = guide.querySelector('[role=status]')!;
  expect(guide.textContent).toBe('');
  expect(guide.querySelector('button')).toBeNull();
  for (const [phase, hint] of [
    ['inspecting', 'Inspecting'], ['holding', 'Keep holding'], ['ready', 'Release'], ['running', 'stop'],
  ] as const) {
    pad.phase = phase;
    await show();
    expect(status.textContent).toContain(hint);
  }
  await act(async () => guide.querySelector('button')!.click());
  expect(pad.cancel).toHaveBeenCalledOnce();
  pad.phase = 'idle';
  await show();
  expect(guide.textContent).toBe('');
  expect(api.submit).not.toHaveBeenCalled();
  expect(container.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow')).toBe('4');
});

it('pins the project on Solo, retains progress on a +2 miss, and advances the round on confirmation', async () => {
  await show();
  expect(api.load.mock.calls[0][0]).toBe('/learning/lessons/lesson/timer-task');
  expect(solo().lesson).toMatchObject({ event: 'pyra', round: 6, rule: task.timerTask });
  expect(solo().solves).toEqual([]);
  await solve(18001, '+2');
  expect(api.submit).not.toHaveBeenCalled();
  expect(container.textContent).toContain('won\'t count');
  api.submit.mockResolvedValueOnce({ ...task, attemptCount: 7 });
  await click('Confirm result');
  expect(api.submit.mock.calls[0][1]).toMatchObject({ taskVersion: 'first', eventId: 'pyram', ms: 18001, penalty: '+2' });
  expect(container.textContent).toContain('4 of 5');
  expect(solo().lesson.round).toBe(7);
  await solve(20000);
  expect(container.textContent).toContain('Qualifies. Confirm to count this solve.');
  expect(container.querySelector('.lesson-timer-guide')).toBeNull();
  expect(container.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow')).toBe('4');
  api.submit.mockResolvedValueOnce({ ...task, qualifiedCount: 5, attemptCount: 8, completed: true });
  await click('Confirm result');
  expect(container.textContent).toContain('Task complete');
  expect([...container.querySelectorAll('a')].map(node => node.getAttribute('href'))).toEqual(['/platform', '/platform/courses/course/learn/lesson']);
  expect(api.submit.mock.calls[1][1].solveId).not.toBe(api.submit.mock.calls[0][1].solveId);
});

it('keeps one immutable attempt across retry, refresh and account or revision changes', async () => {
  await show();
  await solve(11000);
  await click('DNF');
  expect(solo().solves[0].penalty).toBe('DNF');
  api.submit.mockRejectedValueOnce(new Error('offline'));
  await click('Confirm result');
  expect(button('OK').disabled).toBe(true);
  const attempt = api.submit.mock.calls[0][1];
  expect(attempt).toMatchObject({ penalty: 'dnf', ms: 11000 });
  expect(api.submit.mock.calls[0][3]).toBe(attempt.solveId);
  api.owner = 'u2';
  await show();
  expect(solo().blocked).toBe(false);
  api.owner = 'u1';
  await show();
  expect(button('Retry')).toBeTruthy();
  expect(solo().solves).toMatchObject([{ scramble: 'R U', timeMs: 11000, penalty: 'DNF' }]);
  api.submit.mockRejectedValueOnce({ status: 409 });
  await click('Retry');
  expect(api.submit.mock.calls[1][1]).toEqual(attempt);
  expect(api.submit.mock.calls[1][3]).toBe(attempt.solveId);
  api.load.mockResolvedValueOnce({ ...task, taskVersion: 'second', qualifiedCount: 0, attemptCount: 0 });
  await click('Reload');
  expect(container.textContent).toContain('0 of 5');
  expect(solo().blocked).toBe(false);
});

it('does not attach the timer for guests or completed tasks', async () => {
  api.owner = '';
  await show();
  expect(api.load).not.toHaveBeenCalled();
  api.owner = 'u1';
  api.load.mockResolvedValueOnce({ ...task, completed: true, qualifiedCount: 5 });
  await show();
  expect(session).toBeUndefined();
});

it.each([0, 1])('offers just resume or exit to the learning home at %i/2 without changing progress', async qualifiedCount => {
  api.load.mockResolvedValueOnce({ ...task, timerTask: { ...task.timerTask, targetCount: 2 },
    qualifiedCount, attemptCount: qualifiedCount });
  await show();
  const progress = () => container.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow');
  const dialog = () => document.querySelector<HTMLElement>('[role=dialog]');
  await act(async () => solo().onExit());
  expect(solo().blocked).toBe(true);
  expect(dialog()?.getAttribute('aria-label')).toBe('Exit homework?');
  expect(dialog()?.querySelector('p')).toBeNull();
  expect([...dialog()!.querySelectorAll('a, button')].map(node => node.textContent))
    .toEqual(['Continue homework', 'Confirm exit']);
  await act(async () => dialog()!.querySelector('button')!.click());
  expect(dialog()).toBeNull();
  expect(solo().blocked).toBe(false);
  expect(progress()).toBe(String(qualifiedCount));

  await act(async () => solo().onExit());
  expect(dialog()?.querySelector('a')?.getAttribute('href')).toBe('/platform');
  expect(progress()).toBe(String(qualifiedCount));
  expect(api.submit).not.toHaveBeenCalled();
});

it('keeps an unconfirmed solve available when continuing the homework', async () => {
  await show();
  await solve(18500);
  await act(async () => solo().onExit());
  await act(async () => document.querySelector<HTMLButtonElement>('[role=dialog] button')!.click());
  expect(solo().solves).toMatchObject([{ timeMs: 18500 }]);
  expect(button('Confirm result')).toBeTruthy();
  expect(api.submit).not.toHaveBeenCalled();
});

it('aborts a pending submission on a lesson switch and preserves the original retry', async () => {
  await show();
  await solve(18000);
  let finish!: (data: PlatformTimerAssignment) => void;
  api.submit.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  await click('Confirm result');
  const [,, signal, key] = api.submit.mock.calls[0];
  expect(signal.aborted).toBe(false);
  api.load.mockResolvedValueOnce({ ...task, lessonId: 'other' });
  await act(async () => root.render(createElement(LessonTaskView, { lessonId: 'other' })));
  expect(signal.aborted).toBe(true);
  expect(solo().blocked).toBe(false);
  await act(async () => finish({ ...task, completed: true, qualifiedCount: 5 }));
  await show();
  api.submit.mockResolvedValueOnce({ ...task, completed: true, qualifiedCount: 5 });
  await click('Retry');
  expect(api.submit.mock.calls[1][3]).toBe(key);
  expect(container.textContent).toContain('Task complete');
});

it('auto-submits the verified smart cube trace against the assigned scramble and round', async () => {
  const step = { ...task, continuityScramble: "F R U R' U' F' L U L'", timerTask: { eventId: '333', drill: 'f2l', targetCount: 5, maxMs: 12000 } };
  api.load.mockResolvedValueOnce(step);
  await show();
  expect(solo().lesson).toMatchObject({ event: '333', rule: step.timerTask, scramble: step.continuityScramble });
  expect(solo().lesson.sensor).toBeDefined();
  const trace = { moves: ['L', "U'", "L'"], moveTimesMs: [0, 6000, 12000], estimatedTime: true };
  api.submit.mockResolvedValueOnce({ ...step, completed: true, qualifiedCount: 5, attemptCount: 7 });
  await act(async () => solo().lesson.onFinish({ ms: 12000, ...trace }));
  expect(api.submit).toHaveBeenCalledTimes(1);
  expect(api.submit.mock.calls[0][1]).toMatchObject({
    drill: 'f2l', eventId: '333', ms: 12000, penalty: 'ok',
    trace: { ...trace, scramble: step.continuityScramble, attemptIndex: step.attemptCount },
  });
  expect(api.submit.mock.calls[0][1]).not.toHaveProperty('selfQualified');
  expect(container.textContent).toContain('Task complete');
});

it.each([
  { eventId: '333', drill: 'slow', maxMs: null, maxTps: 2, maxGapMs: 1000 },
  { eventId: '333', drill: 'f2l', maxMs: 10000, minTps: 5 },
  { eventId: '444', drill: 'centers', maxMs: null, maxGapMs: 500 },
])('times $drill on a regular cube and preserves the learner\'s choice on retry', async rule => {
  const { platformDrillScramble } = await import('@cuberoot/shared/platform-drill-state');
  const { rngFor } = await import('@cuberoot/shared/timer/seeded/seeded_rng');
  const slow = { ...task, timerTask: { ...rule, targetCount: 5 },
    continuityScramble: platformDrillScramble(rule.eventId, rule.drill, rngFor('self-assess', 0)) };
  api.load.mockResolvedValue(slow);
  await show();
  expect(solo().lesson).toMatchObject({ scramble: slow.continuityScramble, rule: slow.timerTask });
  expect(Boolean(solo().lesson.sensor)).toBe(rule.eventId === '333');
  await solve(9000);
  expect(container.querySelector('.lesson-verdict')?.textContent).toBe(rule.maxGapMs == null
    ? 'Did you meet the average TPS target?' : rule.maxTps == null
      ? 'Did you stay within the pause limit?' : 'Did you meet both the TPS and pause targets?');
  await click('DNF');
  expect(button('Confirm pass')).toBeUndefined();
  await click('+2');
  if (rule.maxMs) expect(button('Confirm pass')).toBeUndefined();
  await click('OK');
  api.submit.mockResolvedValueOnce({ ...slow, attemptCount: 7 });
  await click('Missed target');
  expect(api.submit.mock.calls[0][1]).toMatchObject({ selfQualified: false, ms: 9000, drill: rule.drill });
  expect(api.submit.mock.calls[0][1]).not.toHaveProperty('trace');
  expect(container.textContent).toContain('4 of 5');
  await solve(5000);
  api.submit.mockRejectedValueOnce(new Error('offline'));
  await click('Confirm pass');
  expect(api.submit.mock.calls[1][1]).toMatchObject({ selfQualified: true, ms: 5000 });
  expect(api.submit.mock.calls[1][1]).not.toHaveProperty('trace');
  api.submit.mockResolvedValueOnce({ ...slow, attemptCount: 8, qualifiedCount: 5, selfReportedCount: 1, completed: true });
  await click('Retry');
  expect(api.submit.mock.calls[2][1]).toEqual(api.submit.mock.calls[1][1]);
  expect(container.textContent).toContain('Self-assessed passes: 1');
  await click('Practise again');
  await solve(4000);
  await click('Confirm pass');
  expect(container.textContent).toContain('1 of 5');
  expect(api.submit).toHaveBeenCalledTimes(3);
});

it('keeps the active and unconfirmed round across refreshes and closes on external completion', async () => {
  const row = { ...task, timerTask: { eventId: '333', drill: 'slow', maxMs: null, targetCount: 5, minTps: 3 },
    continuityScramble: 'R U F' };
  api.load.mockResolvedValue(row);
  await show();
  solo().lesson.onActiveChange(true);
  api.load.mockResolvedValue({ ...row, attemptCount: 7, continuityScramble: 'B L F' });
  await act(async () => { window.dispatchEvent(new Event('focus')); });
  expect(solo().lesson).toMatchObject({ round: 6, scramble: 'R U F' });
  await solve(9000);
  solo().lesson.onActiveChange(false);
  await act(async () => { window.dispatchEvent(new Event('focus')); });
  expect(solo().lesson).toMatchObject({ round: 6, scramble: 'R U F' });
  expect(button('Confirm pass')).toBeTruthy();
  api.load.mockResolvedValue({ ...row, completed: true, completionMethod: 'manual' });
  await act(async () => { window.dispatchEvent(new Event('focus')); });
  expect(container.textContent).toContain('Completed manually');
  expect(api.submit).not.toHaveBeenCalled();
});

it('loads and submits only the chosen task version and offers the next unfinished task in this lesson', async () => {
  const selected = { ...task, taskIndex: 1, taskCount: 3, taskVersion: 'two' };
  const finished = { ...selected, completed: true, qualifiedCount: 5 };
  const next = { ...task, taskVersion: 'three', taskIndex: 2, taskCount: 3 };
  api.load.mockResolvedValueOnce(selected).mockResolvedValueOnce({ items: [task, finished, next] });
  await act(async () => root.render(createElement(LessonTaskView, { lessonId: task.lessonId, version: 'two' })));
  expect(api.load.mock.calls[0][0]).toBe('/learning/lessons/lesson/timer-task?taskVersion=two');
  await solve(15000);
  api.submit.mockResolvedValueOnce(finished);
  await click('Confirm result');
  expect(api.submit.mock.calls[0][1].taskVersion).toBe('two');
  expect(container.querySelector('a')?.getAttribute('href')).toBe('/timer?event=pyram&lessonTask=lesson&taskVersion=three');
  await act(async () => root.render(createElement(LessonTaskView, { lessonId: task.lessonId, version: 'gone' })));
  expect(button('Mark complete manually')).toBeUndefined();
  expect(container.querySelector('[role=alert]')).toBeTruthy();
});

it('uses a fresh local set after manual completion and never overwrites official results', async () => {
  const single = { ...task, timerTask: { ...task.timerTask, targetCount: 1 }, qualifiedCount: 0 };
  api.load.mockResolvedValueOnce(single);
  await show();
  await click('Mark complete manually');
  expect(api.submit).not.toHaveBeenCalled();
  expect(solo().blocked).toBe(true);
  api.submit.mockResolvedValueOnce({ ...single, completed: true, completionMethod: 'manual' });
  const confirm = document.querySelector<HTMLButtonElement>('[role=dialog] button[data-primary]')!;
  await act(async () => confirm.click());
  expect(api.submit.mock.calls[0][1]).toEqual({ taskVersion: single.taskVersion, completionMethod: 'manual' });
  expect(container.textContent).toContain('Completed manually');
  await click('Practise again');
  await solve(1200);
  await click('Confirm result');
  expect(container.textContent).toContain('Practice set complete');
  expect(api.submit).toHaveBeenCalledTimes(1);
  expect(sessionStorage.length).toBe(0);
});

it.each([['333', 'cross'], ['333', 'f2l'], ['444', 'edges'], ['pyram', 'v']])(
  'passes the assigned %s/%s scramble to Solo and accepts both penalty actions', async (eventId, drill) => {
    const { platformDrillScramble } = await import('@cuberoot/shared/platform-drill-state');
    const { rngFor } = await import('@cuberoot/shared/timer/seeded/seeded_rng');
    const continuityScramble = platformDrillScramble(eventId, drill, rngFor('ordinary', 0));
    const step = { ...task, continuityScramble, timerTask: { eventId, drill, targetCount: 5, maxMs: 10000 } };
    api.load.mockResolvedValueOnce(step);
    await show();
    expect(solo().lesson.scramble).toBe(continuityScramble);
    await solve(8000);
    await click('DNF');
    expect(container.textContent).toContain('won\'t count');
    await click('+2');
    expect(container.textContent).toContain('Qualifies');
    api.submit.mockResolvedValueOnce({ ...step, qualifiedCount: 5, attemptCount: 7, completed: true });
    await click('Confirm result');
    expect(api.submit.mock.calls[0][1]).toMatchObject({ eventId, drill, ms: 8000, penalty: '+2' });
    expect(api.submit.mock.calls[0][1]).not.toHaveProperty('trace');
    expect(container.textContent).toContain('Task complete');
    await click('Practise again');
    expect(container.textContent).toContain('0 of 5');
    expect(solo().blocked).toBe(false);
  },
);

it('separates the assignment index from qualifying solves and groups all turn targets', async () => {
  api.load.mockResolvedValueOnce({ ...task, taskCount: 12, taskIndex: 3, timerTask: {
    eventId: '333', targetCount: 5, maxMs: 10000, minTps: 3, maxTps: 5, maxGapMs: 500,
  } });
  await show();
  const header = container.querySelector('.lesson-timer-goal')!;
  expect(header.querySelector('small')?.textContent).toBe('4/12');
  expect(header.querySelector('[role=status]')?.textContent).toBe('4 of 5 qualified');
  expect(header.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow')).toBe('4');
  expect(header.querySelectorAll('[data-filled]')).toHaveLength(4);
  expect([...header.querySelectorAll('.lesson-targets span')].map(item => item.textContent))
    .toEqual(['≤ 10s per solve', 'Avg 3–5 TPS', 'Pause ≤ 0.5s']);
});

it('keeps a single proportional progress track for long assignments', async () => {
  api.load.mockResolvedValueOnce({ ...task, timerTask: { ...task.timerTask, targetCount: 1000 }, qualifiedCount: 250, attemptCount: 300 });
  await show();
  const track = container.querySelector('[role=progressbar]')!;
  expect(track.children).toHaveLength(1);
  expect(track.querySelector('i')?.style.width).toBe('25%');
});

it('shows the missed smart-cube target alongside its value after advancing the round', async () => {
  const rule = { eventId: '333', targetCount: 5, maxMs: 10000, minTps: 4, maxGapMs: 1000 };
  const current = { ...task, timerTask: rule, continuityScramble: 'R U F' };
  api.load.mockResolvedValueOnce(current);
  api.submit.mockResolvedValueOnce({ ...current, attemptCount: 7, continuityScramble: 'U R B' });
  await show();
  await act(async () => solo().lesson.onFinish({ ms: 1000, moves: ["F'", "U'", "R'"], moveTimesMs: [0, 500, 1000] }));
  expect(container.querySelector('.lesson-last strong')?.textContent).toContain('TPS too low');
  expect(container.querySelector('.lesson-last span[data-qualified=false]')?.textContent).toBe('2.00 TPS');
  expect(container.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow')).toBe('4');
});

it('accepts only smart cube traces in school tasks and isolates retries by account and version', async () => {
  const assignment = { ...task, courseId: 'school', continuityScramble: 'R U F',
    timerTask: { eventId: '333', maxMs: 12000, targetCount: 5 } };
  const renderTask = () => act(async () => root.render(createElement(LessonTaskView, {
    lessonId: task.lessonId, trainingOrg: 'school',
  })));
  school.getSmartCubeTask.mockResolvedValue(assignment);
  await renderTask();
  expect(solo().lesson.smartCubeOnly).toBe(true);
  expect(solo().lesson.sensor).toBeDefined();
  expect(button('Mark complete manually')).toBeUndefined();
  await act(async () => solo().onSolve({ id: 'manual', ts: 1000, event: '333', scramble: 'R U F', timeMs: 9999, penalty: 'ok' }));
  expect(solo().blocked).toBe(false);
  expect(button('Confirm result')).toBeUndefined();
  expect(school.submitSmartCubeAttempt).not.toHaveBeenCalled();
  const trace = { moves: ["F'", "U'", "R'"], moveTimesMs: [0, 6000, 12000] };
  school.submitSmartCubeAttempt.mockRejectedValueOnce(new Error('offline'));
  await act(async () => solo().lesson.onFinish({ ms: 12000, ...trace }));
  const first = school.submitSmartCubeAttempt.mock.calls[0][2];
  expect(first).toEqual({
    taskVersion: 'first', solveId: expect.any(String), ms: 12000,
    trace: { ...trace, scramble: 'R U F', attemptIndex: 6 },
  });
  api.owner = 'u2';
  await renderTask();
  expect(solo().blocked).toBe(false);
  api.owner = 'u1';
  school.getSmartCubeTask.mockResolvedValueOnce({ ...assignment, taskVersion: 'next' });
  await renderTask();
  expect(solo().blocked).toBe(false);
  await act(async () => root.render(null));
  await renderTask();
  expect(solo().blocked).toBe(true);
  school.submitSmartCubeAttempt.mockResolvedValueOnce({ ...assignment, completed: true, qualifiedCount: 5, attemptCount: 7 });
  await click('Retry');
  expect(school.submitSmartCubeAttempt).toHaveBeenLastCalledWith('school', task.lessonId, first, expect.any(AbortSignal));
  expect(container.textContent).toContain('Task complete');
  expect(container.querySelector('a')?.getAttribute('href')).toBe('/training/school');
  expect(api.load).not.toHaveBeenCalled();
  expect(api.submit).not.toHaveBeenCalled();
});
