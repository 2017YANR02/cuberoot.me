// @vitest-environment jsdom
import { act, createElement, Fragment } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { useTimer, useCancelSoloPressOnBlur, type TimerHandle } from '@/app/[lang]/timer/_shared/useTimer';
import { createRunningClock } from '@/app/[lang]/timer/_shared/runningClock';
import { SoloDigits, SoloTarget } from '@/app/[lang]/timer/_components/TimerReadout';

vi.mock('@/app/[lang]/timer/_lib/sound', () => ({ timerSound: { play: vi.fn(), cancelVoice: vi.fn() } }));
vi.mock('@/app/[lang]/timer/_lib/settings', () => ({
  getSettings: () => ({ inspectionSec: 0 }),
  useSettings: () => ({ timerDisplayMode: 'digits' }),
}));
vi.mock('@cuberoot/timer-ui/timer-readout', () => ({ TimerReadout: ({ text }: { text: string }) => text }));
vi.mock('@cuberoot/timer-ui', async (original) => ({
  ...await original<typeof import('@cuberoot/timer-ui')>(),
  TimerTargetTime: ({ displayMs }: { displayMs: number }) => ' / ' + displayMs,
}));

it('updates the solo digits and target locally while the host only handles phase changes', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  const host = document.createElement('div');
  const root = createRoot(host);
  const clock = createRunningClock();
  const onSolve = vi.fn();
  const onCancel = vi.fn();
  let timer!: TimerHandle;
  let renders = 0;
  function Shell() {
    renders++;
    timer = useTimer(onSolve, undefined, undefined, undefined, clock.update, onCancel);
    return createElement(Fragment, {},
      createElement(SoloDigits, { clock, format: () => String(timer.phase === 'running' ? clock.read() : timer.displayMs) }),
      timer.phase === 'running' && createElement(SoloTarget, { clock, targetMs: 1000 }),
    );
  }
  try {
    await act(async () => root.render(createElement(Shell)));
    act(() => timer.startNow());
    const runningRenders = renders;
    for (let i = 1; i <= 100; i++) {
      act(() => { vi.advanceTimersByTime(30); });
      expect(host.textContent).toBe(i * 30 + ' / ' + i * 30);
    }
    expect(renders).toBe(runningRenders);
    act(() => timer.stopExternal(3021));
    expect(host.textContent).toBe('3021');
    expect(onSolve).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
    act(() => timer.reset());
    expect(host.textContent).toBe('0');
    expect(onCancel).toHaveBeenCalledOnce();
    act(() => timer.startNow());
    act(() => timer.reset());
    expect(onCancel).toHaveBeenCalledTimes(2);
    expect(onSolve).toHaveBeenCalledOnce();
    act(() => timer.startNow());
    act(() => { timer.abortRun(); });
    expect(onSolve).toHaveBeenLastCalledWith(expect.objectContaining({ autoPenalty: 'DNF' }));
    expect(onCancel).toHaveBeenCalledTimes(3);
    expect(onSolve.mock.invocationCallOrder[1]).toBeLessThan(onCancel.mock.invocationCallOrder[2]);
  } finally {
    await act(async () => root.unmount());
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it.each([0, 300])('arms at the %ims threshold and emits the start cue once on release', async holdMs => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  const root = createRoot(document.createElement('div'));
  const sound = { play: vi.fn(), cancelVoice: vi.fn() };
  let timer!: TimerHandle;
  function Shell() {
    timer = useTimer(undefined, undefined, () => ({ holdMs }), sound);
    return null;
  }
  try {
    await act(async () => root.render(createElement(Shell)));
    act(() => {
      timer.onPressDown();
      if (holdMs > 0) {
        vi.advanceTimersByTime(holdMs - 1);
        expect(timer.snapshot().phase).toBe('holding');
        vi.advanceTimersByTime(1);
      }
      expect(timer.snapshot().phase).toBe('ready');
      timer.onPressUp();
    });
    expect(timer.phase).toBe('running');
    expect(sound.play.mock.calls).toEqual([['start']]);
  } finally {
    await act(async () => root.unmount());
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it.each(['blur', 'visibilitychange'])('cancels solo holds on %s without interrupting a run', async trigger => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  const root = createRoot(document.createElement('div'));
  let timer!: TimerHandle;
  function Shell() {
    timer = useTimer(undefined, undefined, () => ({ holdMs: 200 }));
    useCancelSoloPressOnBlur(timer.cancelPress);
    return null;
  }
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  const loseFocus = () => {
    hidden.mockReturnValue(true);
    (trigger === 'blur' ? window : document).dispatchEvent(new Event(trigger));
  };
  try {
    await act(async () => root.render(createElement(Shell)));
    act(() => {
      timer.onPressDown();
      document.dispatchEvent(new Event('visibilitychange'));
      expect(timer.snapshot().phase).toBe('holding');
      loseFocus();
      vi.advanceTimersByTime(200);
      expect(timer.snapshot().phase).toBe('idle');
      timer.onPressDown();
      vi.advanceTimersByTime(200);
      expect(timer.snapshot().phase).toBe('ready');
      loseFocus();
      timer.onPressUp();
      expect(timer.snapshot().phase).toBe('idle');
      timer.startNow();
      loseFocus();
      expect(timer.snapshot().phase).toBe('running');
    });
  } finally {
    await act(async () => root.unmount());
    hidden.mockRestore();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
