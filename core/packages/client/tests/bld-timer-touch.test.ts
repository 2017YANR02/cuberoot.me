// @vitest-environment jsdom
import { TrainingHostProvider } from '@/lib/training-host';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import BldTimerPage from '@/app/[lang]/alg/3bld/timer/page';

vi.mock('@/app/[lang]/alg/3bld/_components/FloatTrainer', () => ({ BLD_TIMER_SCRAMBLES_KEY: 'bld-timer-scrambles' }));
vi.mock('@/app/[lang]/alg/_trainer/trainer-components', () => ({ formatMs: String }));
vi.mock('@/components/PageHeading', () => ({ default: () => null }));
vi.mock('@/components/AppLink', () => ({ default: () => null }));
const renderStats = vi.hoisted(() => vi.fn(() => null));
vi.mock('@/components/TrainingStatsPanel', () => ({ default: renderStats }));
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

it.each(['keyboard', 'touch'])('cancels interrupted %s holds without stopping a live solve', (source) => {
  vi.stubGlobal('React', React);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  localStorage.setItem('bld-timer-scrambles', JSON.stringify(['R', 'U']));
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    act(() => root.render(React.createElement(BldTimerPage)));
    const display = host.querySelector('.bld-timer-display')!;
    const dispatch = (key: string, touch: string) => act(() => {
      if (source === 'keyboard') window.dispatchEvent(new KeyboardEvent(key, { code: 'Space' }));
      else display.dispatchEvent(new Event(touch, { bubbles: true }));
    });
    const press = () => dispatch('keydown', 'touchstart');
    const release = () => dispatch('keyup', 'touchend');
    const interrupt = () => dispatch('blur', 'touchcancel');
    for (const ms of [100, 500]) {
      press();
      act(() => { vi.advanceTimersByTime(ms); });
      expect(display.classList.contains(ms < 400 ? 'is-awaiting' : 'is-ready')).toBe(true);
      interrupt();
      act(() => { vi.advanceTimersByTime(500); });
      expect(display.classList.contains('is-idle')).toBe(true);
      release();
      expect(display.classList.contains('is-idle')).toBe(true);
    }
    press();
    act(() => { vi.advanceTimersByTime(500); });
    release();
    interrupt();
    expect(display.classList.contains('is-running')).toBe(true);
    const statsRenders = renderStats.mock.calls.length;
    act(() => { vi.advanceTimersByTime(250); });
    expect(Number(display.textContent)).toBeGreaterThan(200);
    expect(renderStats).toHaveBeenCalledTimes(statsRenders);
    press();
    interrupt();
    expect(display.classList.contains('is-idle')).toBe(true);
    expect(host.querySelector('.bld-timer-scramble')?.textContent).toBe('U');
  } finally {
    act(() => root.unmount());
    localStorage.removeItem('bld-timer-scrambles');
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it('disarms a held press when a host menu opens and protects an active solve', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  localStorage.setItem('bld-timer-scrambles', JSON.stringify(['R', 'U']));
  const host = document.createElement('div');
  const root = createRoot(host);
  const render = (inputBlocked: boolean) => act(() => root.render(React.createElement(TrainingHostProvider, {
    value: { path: '/alg/3bld/timer', params: {}, mapHref: href => href, inputBlocked },
    children: React.createElement(BldTimerPage),
  })));
  const space = (type: string) => act(() => {
    window.dispatchEvent(new KeyboardEvent(type, { code: 'Space', key: ' ' }));
  });
  const hold = () => { space('keydown'); act(() => { vi.advanceTimersByTime(450); }); };
  try {
    render(false);
    hold();
    expect(host.querySelector('.bld-timer-display.is-ready')).toBeTruthy();
    render(true);
    space('keyup');
    hold();
    expect(host.querySelector('.bld-timer-display.is-idle')).toBeTruthy();
    render(false);
    space('keyup');
    expect(host.querySelector('.bld-timer-display.is-idle')).toBeTruthy();
    hold();
    space('keyup');
    render(true);
    space('keydown');
    space('keyup');
    expect(host.querySelector('.bld-timer-display.is-running')).toBeTruthy();
    render(false);
    space('keydown');
    space('keyup');
    expect(host.querySelector('.bld-timer-scramble')?.textContent).toBe('U');
  } finally {
    act(() => root.unmount());
    localStorage.removeItem('bld-timer-scrambles');
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it.each(['keyboard', 'touch'])('releases a same-frame %s tap from idle and when stopping', source => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  localStorage.setItem('bld-timer-scrambles', JSON.stringify(['R', 'U']));
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    act(() => root.render(React.createElement(BldTimerPage)));
    const display = host.querySelector('.bld-timer-display')!;
    const dispatch = (down: boolean) => {
      if (source === 'keyboard') window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code: 'Space' }));
      else display.dispatchEvent(new Event(down ? 'touchstart' : 'touchend', { bubbles: true }));
    };
    const tap = () => act(() => { dispatch(true); dispatch(false); });
    tap();
    act(() => { vi.advanceTimersByTime(500); });
    expect(display.classList.contains('is-idle')).toBe(true);
    for (const next of ['U', 'R']) {
      act(() => { dispatch(true); });
      act(() => { vi.advanceTimersByTime(450); });
      act(() => { dispatch(false); });
      expect(display.classList.contains('is-running')).toBe(true);
      tap();
      expect(display.classList.contains('is-idle')).toBe(true);
      expect(host.querySelector('.bld-timer-scramble')?.textContent).toBe(next);
    }
  } finally {
    act(() => root.unmount());
    localStorage.removeItem('bld-timer-scrambles');
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
