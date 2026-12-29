// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { useSkewbTrainer } from '@/app/[lang]/alg/skewb-trainer/_lib/useSkewbTrainer';

const recorded = vi.hoisted(() => vi.fn());
vi.mock('@/hooks/useTrainingStats', () => ({
  useTrainingStats: (group: string) => ({ record: (...args: unknown[]) => recorded(group, ...args) }),
}));

it('abandons a running attempt on a mode change and keeps the next result in its own group', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  let trainer!: ReturnType<typeof useSkewbTrainer>;
  let renders = 0;
  function Probe() {
    renders++;
    trainer = useSkewbTrainer();
    return null;
  }
  const root = createRoot(document.createElement('div'));
  try {
    act(() => root.render(React.createElement(Probe)));
    act(() => trainer.toggleTimer());
    const rendersAtStart = renders;
    act(() => { vi.advanceTimersByTime(250); });
    expect(trainer.readTime()).toBe('0:00.25');
    expect(renders).toBe(rendersAtStart);
    act(() => trainer.setMode('alg'));
    act(() => { vi.advanceTimersByTime(500); });
    expect(trainer.timerState).toBe('idle');
    expect(trainer.readTime()).toBe('0:00.00');
    expect(recorded).not.toHaveBeenCalled();
    act(() => trainer.generate());
    act(() => trainer.toggleTimer());
    act(() => { vi.advanceTimersByTime(310); });
    act(() => trainer.toggleTimer());
    expect(recorded.mock.calls).toEqual([['skewb:alg', null, 310]]);
    expect(trainer.isPB).toBe(true);
    expect(trainer.readTime()).toBe('0:00.31');
    act(() => trainer.setMode('ol'));
    expect(trainer.pbText).toBeNull();
    expect(trainer.isPB).toBe(false);
    expect(trainer.readTime()).toBe('0:00.00');
  } finally {
    act(() => root.unmount());
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it('compares L2L solves across rotations of one case and keeps other cases independent', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  const random = vi.spyOn(Math, 'random');
  let trainer!: ReturnType<typeof useSkewbTrainer>;
  function Probe() {
    trainer = useSkewbTrainer();
    return null;
  }
  const root = createRoot(document.createElement('div'));
  function attempt(rotation: number, ms: number) {
    random.mockReturnValue(rotation);
    act(() => trainer.generate());
    act(() => trainer.toggleTimer());
    act(() => { vi.advanceTimersByTime(ms); });
    act(() => trainer.toggleTimer());
    return trainer.algScramble;
  }
  try {
    act(() => root.render(React.createElement(Probe)));
    act(() => {
      trainer.setMode('alg');
      trainer.toggleAll();
      trainer.toggleId('1a');
    });
    const first = attempt(0, 1000);
    expect(trainer.currentCase?.id).toBe('1a');
    expect(trainer.isPB).toBe(true);
    expect(attempt(0.4, 1500)).not.toBe(first);
    expect(trainer.currentCase?.id).toBe('1a');
    expect(trainer.isPB).toBe(false);
    expect(trainer.pbText).toBe('0:01.00');
    attempt(0.8, 750);
    expect(trainer.isPB).toBe(true);
    expect(trainer.pbText).toBe('0:00.75');
    attempt(0, 900);
    expect(trainer.isPB).toBe(false);
    expect(trainer.pbText).toBe('0:00.75');
    act(() => {
      trainer.toggleId('1a');
      trainer.toggleId('1b');
    });
    attempt(0, 2000);
    expect(trainer.currentCase?.id).toBe('1b');
    expect(trainer.isPB).toBe(true);
  } finally {
    act(() => root.unmount());
    random.mockRestore();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
