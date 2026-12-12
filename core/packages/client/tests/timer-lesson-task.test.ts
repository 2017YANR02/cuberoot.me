// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { PlatformTimerAssignment } from '@cuberoot/shared/platform';
import LessonTaskView from '@/app/[lang]/timer/_shell/LessonTaskView';

const api = vi.hoisted(() => ({ owner: '', load: vi.fn(), submit: vi.fn(), generate: vi.fn() }));
// jsdom has no adoptedStyleSheets. Keep the real timer dispatcher and stub its WebGL host.
vi.mock('cubing/twisty', () => {
  class LessonPuzzle extends HTMLElement {
    constructor(options: { puzzle: string; visualization: string }) {
      super();
      this.dataset.puzzle = options.puzzle;
      this.dataset.view = options.visualization;
    }
    set experimentalSetupAlg(value: string) { this.dataset.scramble = value; }
  }
  customElements.define('lesson-puzzle', LessonPuzzle);
  return { TwistyPlayer: LessonPuzzle };
});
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
vi.mock('@cuberoot/timer-ui/random-scramble', () => ({ createRandomScrambleClient: () => ({ generate: api.generate }) }));
vi.mock('@/app/[lang]/timer/_lib/settings', () => {
  const settings = { showCubePreview: true, prefer3D: false, soloLayout: { hideCubePreview: false },
    timerFontScale: 1, scrambleFontScale: 1, scrambleFont: 'mono', inspectionSec: 0, holdMs: 300, timerFont: 'mono', timerDisplayMode: 'digits', runningPrecision: 2 };
  return { getSettings: () => settings, useSettings: () => settings, updateSettings: vi.fn() };
});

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
  api.owner = 'u1';
  api.load.mockResolvedValue(task);
  api.generate.mockResolvedValue({ ok: true, scramble: 'R U' });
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

async function solve(ms: number, touch = false) {
  const pad = container.querySelector<HTMLElement>('[data-timer-pad]')!;
  container.querySelector<HTMLElement>('.timer-solo-main')!.setPointerCapture = vi.fn();
  function press(direction: 'down' | 'up') {
    if (!touch) window.dispatchEvent(new KeyboardEvent('key' + direction, { code: 'Space' }));
    else pad.dispatchEvent(Object.assign(new Event('pointer' + direction, { bubbles: true }), { pointerId: 2, button: 0 }));
  }
  await act(async () => {
    press('down');
    vi.advanceTimersByTime(300);
    press('up');
    vi.advanceTimersByTime(ms);
    press('down');
    press('up');
  });
}

it('uses the assigned event and real timer, retains progress on a +2 miss, then finishes by touch', async () => {
  await show();
  expect(api.load.mock.calls[0][0]).toBe('/learning/lessons/lesson/timer-task');
  expect(api.generate.mock.calls[0][0].event).toBe('pyra');
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(container.querySelector('.timer-workspace .timer-solo-main .timing-surface--solo')).toBeTruthy();
  expect(container.querySelector('.timer-solo-topbar')).toBeTruthy();
  expect(container.querySelector('lesson-puzzle')?.getAttribute('data-puzzle')).toBe('pyraminx');
  await solve(18001);
  expect(api.submit).not.toHaveBeenCalled();
  await click('+2');
  expect(container.textContent).toContain('20.001+');
  expect(container.textContent).toContain('won’t count');
  api.submit.mockResolvedValueOnce({ ...task, attemptCount: 7 });
  await click('Confirm result');
  expect(api.submit.mock.calls[0][1]).toMatchObject({ taskVersion: 'first', eventId: 'pyram', ms: 18001, penalty: '+2' });
  expect(container.textContent).toContain('4 of 5');
  expect(api.generate).toHaveBeenCalledTimes(2);
  await solve(20000, true);
  expect(container.textContent).toContain('Qualifies');
  api.submit.mockResolvedValueOnce({ ...task, qualifiedCount: 5, attemptCount: 8, completed: true });
  await click('Confirm result');
  expect(container.textContent).toContain('Task complete');
  expect(container.querySelector('[data-timer-pad]')).toBeNull();
  expect([...container.querySelectorAll('a')].map(node => node.getAttribute('href'))).toEqual(['/platform', '/platform/courses/course/learn/lesson']);
  expect(api.generate).toHaveBeenCalledTimes(2);
  expect(api.submit.mock.calls[1][1].solveId).not.toBe(api.submit.mock.calls[0][1].solveId);
});

it('keeps one immutable attempt across retry, refresh and account or revision changes', async () => {
  await show();
  await solve(11000);
  await click('DNF');
  api.submit.mockRejectedValueOnce(new Error('offline'));
  await click('Confirm result');
  expect(button('OK').disabled).toBe(true);
  const attempt = api.submit.mock.calls[0][1];
  expect(attempt).toMatchObject({ penalty: 'dnf', ms: 11000 });
  expect(api.submit.mock.calls[0][3]).toBe(attempt.solveId);
  api.owner = 'u2';
  await show();
  expect(container.querySelector('[data-timer-pad]')).not.toBeNull();
  api.owner = 'u1';
  await show();
  expect(button('Retry')).toBeTruthy();
  api.submit.mockRejectedValueOnce({ status: 409 });
  await click('Retry');
  expect(api.submit.mock.calls[1][1]).toEqual(attempt);
  expect(api.submit.mock.calls[1][3]).toBe(attempt.solveId);
  api.load.mockResolvedValueOnce({ ...task, taskVersion: 'second', qualifiedCount: 0, attemptCount: 0 });
  await click('Reload');
  expect(container.textContent).toContain('0 of 5');
  expect(container.querySelector('[data-timer-pad]')).not.toBeNull();
});

it('does not attach the timer for guests or completed tasks', async () => {
  api.owner = '';
  await show();
  expect(api.load).not.toHaveBeenCalled();
  api.owner = 'u1';
  api.load.mockResolvedValueOnce({ ...task, completed: true, qualifiedCount: 5 });
  await show();
  expect(api.generate).not.toHaveBeenCalled();
  expect(container.querySelector('[data-timer-pad]')).toBeNull();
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
  expect(container.querySelector('[data-timer-pad]')).not.toBeNull();
  await act(async () => finish({ ...task, completed: true, qualifiedCount: 5 }));
  await show();
  api.submit.mockResolvedValueOnce({ ...task, completed: true, qualifiedCount: 5 });
  await click('Retry');
  expect(api.submit.mock.calls[1][3]).toBe(key);
  expect(container.textContent).toContain('Task complete');
});

it('uses the assigned F2L start instead of the full event and submits its drill identity', async () => {
  const step = { ...task, timerTask: { eventId: '333', drill: 'f2l', targetCount: 5, maxMs: 12000 } };
  api.load.mockResolvedValueOnce(step);
  api.generate.mockResolvedValueOnce({ ok: true, scramble: "R U R'" });
  await show();
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(api.generate.mock.calls[0][0].event).toBe('f2l');
  expect(container.querySelector('lesson-puzzle')?.getAttribute('data-puzzle')).toBe('3x3x3');
  expect(container.textContent).toContain('cross solved');
  await solve(12000);
  api.submit.mockResolvedValueOnce({ ...step, completed: true, qualifiedCount: 5 });
  await click('Confirm result');
  expect(api.submit.mock.calls[0][1]).toMatchObject({ drill: 'f2l', eventId: '333', ms: 12000 });
});

it('requires move timing for slow solves and distinguishes a long pause from excess speed', async () => {
  const slow = { ...task, timerTask: { eventId: '333', drill: 'slow', targetCount: 5, maxMs: null, maxTps: 2, maxGapMs: 1000 },
    continuityScramble: 'R U F' };
  api.load.mockResolvedValueOnce(slow);
  await show();
  await act(async () => { await vi.dynamicImportSettled(); });
  expect(container.querySelector('[data-timer-pad]')).toBeNull();
  expect(api.generate).not.toHaveBeenCalled();
  const turn = async (key: string, ms: number) => act(async () => {
    vi.advanceTimersByTime(ms);
    window.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey: true }));
  });
  expect(container.querySelector('.timer-solo-main lesson-puzzle')?.getAttribute('data-scramble')).toBe('R U F');
  await turn('F', 0);
  expect(container.querySelector('lesson-puzzle')?.getAttribute('data-scramble')).toBe("R U F F'");
  await turn('U', 1100);
  await turn('R', 600);
  expect(container.textContent).toContain('Gap limit exceeded');
  expect(button('+2')).toBeUndefined();
  api.submit.mockResolvedValueOnce({ ...slow, continuityScramble: 'U R', attemptCount: 7 });
  await click('Confirm result');
  expect(api.submit.mock.calls[0][1]).toMatchObject({ drill: 'slow', ms: 1700, penalty: 'ok',
    trace: { moves: ["F'", "U'", "R'"], moveTimesMs: [0, 1100, 1700], scramble: 'R U F' } });
  await turn('R', 0);
  await turn('U', 499);
  expect(container.textContent).toContain('Average speed above limit');
  expect(container.textContent).toContain('4 of 5');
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
  expect(container.querySelector('[data-timer-pad]')).toBeNull();
  expect(container.querySelector('[role=alert]')).toBeTruthy();
});
