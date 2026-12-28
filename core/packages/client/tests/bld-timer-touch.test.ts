// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import BldTimerPage from '@/app/[lang]/alg/3bld/timer/page';

vi.mock('@/app/[lang]/alg/3bld/_components/FloatTrainer', () => ({ BLD_TIMER_SCRAMBLES_KEY: 'bld-timer-scrambles' }));
vi.mock('@/app/[lang]/alg/_trainer/trainer-components', () => ({ formatMs: String }));
vi.mock('@/components/PageHeading', () => ({ default: () => null }));
vi.mock('@/components/AppLink', () => ({ default: () => null }));
vi.mock('@/components/TrainingStatsPanel', () => ({ default: () => null }));
vi.mock('@/hooks/useTrainingStats', () => ({ useTrainingStats: () => ({ record: vi.fn() }) }));
vi.mock('@/i18n/tr', () => ({ tr: ({ en }: { en: string }) => en }));

it('keeps both navigation buttons usable during a long touch without arming the BLD timer', () => {
  vi.stubGlobal('React', React);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  localStorage.setItem('bld-timer-scrambles', JSON.stringify(['R', 'U']));
  const host = document.createElement('div');
  const root = createRoot(host);
  const touch = (target: Element, type: string) => {
    act(() => { target.dispatchEvent(new Event(type, { bubbles: true })); });
  };
  try {
    act(() => root.render(React.createElement(BldTimerPage)));
    for (const [label, scramble] of [['Next', 'U'], ['Previous', 'R']]) {
      const button = host.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!;
      const icon = button.querySelector('svg')!;
      touch(icon, 'touchstart');
      act(() => vi.advanceTimersByTime(500));
      expect(button.disabled).toBe(false);
      touch(icon, 'touchend');
      act(() => button.click());
      expect(host.querySelector('.bld-timer-scramble')?.textContent).toBe(scramble);
      expect(host.querySelector('.bld-timer-display.is-idle')).toBeTruthy();
    }
    touch(host.querySelector('.bld-timer-display')!, 'touchstart');
    act(() => vi.advanceTimersByTime(500));
    expect(host.querySelector('.bld-timer-display.is-ready')).toBeTruthy();
  } finally {
    act(() => root.unmount());
    localStorage.removeItem('bld-timer-scrambles');
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
