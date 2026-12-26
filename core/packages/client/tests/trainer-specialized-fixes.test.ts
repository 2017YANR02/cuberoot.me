// @vitest-environment jsdom

import React, { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { parseAsString, useQueryState } from 'nuqs';

vi.mock('next/link', () => ({
  useLinkStatus: () => ({ pending: false }),
  default: ({ children, ...props }: { children?: React.ReactNode; href?: string }) => createElement('a', props, children),
}));
vi.mock('@/hooks/useTrainingStats', () => ({
  useTrainingStats: () => ({ record: vi.fn(), stats: null }),
}));
vi.mock('@/components/TrainingStatsPanel', () => ({
  default: () => null,
  TrainingSelfCheck: () => null,
  TrainingSelfPractice: () => null,
}));
vi.mock('@/components/AlgPuzzlePicker', () => ({ default: () => null }));
vi.mock('@/components/Sq1StateSvg', () => ({ Sq1StateSvg: () => null }));
vi.mock('@/app/[lang]/alg/skewb-trainer/_components/FirstLayerPanel', () => ({ default: () => null }));
vi.mock('@/app/[lang]/alg/skewb-trainer/_components/AlgPanel', () => ({ default: () => null }));
vi.mock('@/app/[lang]/alg/skewb-trainer/_components/OneLookPanel', () => ({ default: () => null }));
vi.mock('@/app/[lang]/alg/_roux/_components/BlockTrainerView', () => ({
  default: ({ state }: { state: { mode: string } }) => createElement('div', { 'data-testid': 'roux-mode' }, state.mode),
}));
vi.mock('@/app/[lang]/alg/_roux/_components/CmllTrainerView', () => ({
  CmllTrainerView: ({ state }: { state: { mode: string } }) => createElement('div', { 'data-testid': 'roux-mode' }, state.mode),
  OllcpTrainerView: ({ state }: { state: { mode: string } }) => createElement('div', { 'data-testid': 'roux-mode' }, state.mode),
}));
vi.mock('@/app/[lang]/alg/_roux/_components/AnalyzerView', () => ({
  default: ({ state }: { state: { mode: string } }) => createElement('div', { 'data-testid': 'roux-mode' }, state.mode),
}));
vi.mock('@/app/[lang]/alg/_roux/_components/TrackerView', () => ({
  default: ({ state }: { state: { mode: string } }) => createElement('div', { 'data-testid': 'roux-mode' }, state.mode),
}));
vi.mock('@/app/[lang]/alg/_roux/_components/FavListView', () => ({ default: () => null }));
vi.mock('@/lib/theme', () => ({ useEffectiveTheme: () => 'dark' }));

import i18n from '@/i18n/i18n-client';
import Sq1AlgorithmTrainer from '@/components/Sq1AlgorithmTrainer';
import SkewbTrainerPage from '@/app/[lang]/alg/skewb-trainer/page';
import { useSkewbTrainer } from '@/app/[lang]/alg/skewb-trainer/_lib/useSkewbTrainer';
import RouxTrainer from '@/app/[lang]/alg/_roux/RouxTrainer';

describe('Specialized trainer bug fixes (SQ1, Skewb, Roux)', () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    localStorage.clear();
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('Sq1AlgorithmTrainer updates middle-layer dropdown labels live when language switches EN <-> ZH', async () => {
    await act(async () => { await i18n.changeLanguage('en'); });
    await act(async () => root.render(createElement(Sq1AlgorithmTrainer)));

    // Open ListSelect menu or check trigger label in English.
    expect(host.textContent).toContain('Random');
    expect(host.textContent).toContain('Middle layer');

    await act(async () => { await i18n.changeLanguage('zh'); });
    expect(host.textContent).toContain('随机');
    expect(host.textContent).toContain('中层');

    // Open dropdown to check every option updated to Chinese.
    const trigger = host.querySelector<HTMLButtonElement>('.list-select-trigger, [aria-haspopup="listbox"]');
    if (trigger) {
      await act(async () => trigger.click());
      expect(document.body.textContent).toContain('从不翻转');
      expect(document.body.textContent).toContain('总是翻转');
    }
    await act(async () => { await i18n.changeLanguage('en'); });
  });

  it('useSkewbTrainer clears prior interval in startTimer when double-triggered in the same render tick', async () => {
    vi.useFakeTimers();
    const clearSpy = vi.spyOn(globalThis, 'clearInterval');
    let api!: ReturnType<typeof useSkewbTrainer>;
    function Harness() {
      api = useSkewbTrainer();
      return null;
    }
    await act(async () => root.render(createElement(Harness)));

    // Calling toggleTimer twice before React re-renders invokes startTimer() twice.
    // The second call must clear the first interval so intervals never stack.
    await act(async () => {
      api.toggleTimer();
      api.toggleTimer();
    });
    expect(clearSpy).toHaveBeenCalledTimes(1);
    await act(async () => { api.resetTimer(); });
  });

  it('SkewbTrainerPage ignores repeat, modifier chords, interactive controls, and does not rebind keydown across timer ticks', async () => {
    vi.useFakeTimers();
    const addSpy = vi.spyOn(window, 'addEventListener');
    await act(async () => root.render(createElement(SkewbTrainerPage)));

    const initialKeydownAdds = addSpy.mock.calls.filter(([type]) => String(type) === 'keydown').length;
    expect(initialKeydownAdds).toBeGreaterThanOrEqual(1);

    // Space starts the timer.
    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    });
    // Advance multiple timer ticks (10ms each) — listener must NOT be re-registered!
    await act(async () => { vi.advanceTimersByTime(120); });
    expect(addSpy.mock.calls.filter(([type]) => String(type) === 'keydown').length).toBe(initialKeydownAdds);

    const timerTextRunning = host.querySelector('.sk-timer-digits, .sk-timer-time')?.textContent ?? host.textContent ?? '';
    expect(timerTextRunning).not.toBe('0.00');

    // Held repeat Space and modifier chords (Ctrl+R / Meta+R) must NOT stop or reset the timer.
    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', repeat: true, bubbles: true, cancelable: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', ctrlKey: true, bubbles: true, cancelable: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', metaKey: true, bubbles: true, cancelable: true }));
    });
    // Space dispatched from a focused <button> must also be ignored.
    const btn = host.querySelector<HTMLButtonElement>('button')!;
    await act(async () => {
      btn.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    });

    // Advance further: timer should STILL be running because none of the above stopped/reset it.
    const before = host.textContent;
    await act(async () => { vi.advanceTimersByTime(100); });
    expect(host.textContent).not.toBe(before);

    // Real non-repeat Space stops the timer cleanly.
    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    });
    const afterStop = host.textContent;
    await act(async () => { vi.advanceTimersByTime(100); });
    expect(host.textContent).toBe(afterStop);
  });

  it('RouxTrainer syncs URL ?m= changes after mount (Browser Back/Forward)', async () => {
    let setUrlMode!: (m: string | null) => Promise<URLSearchParams>;
    function UrlDriver() {
      const [, setM] = useQueryState('m', parseAsString);
      setUrlMode = setM;
      return null;
    }

    await act(async () => {
      root.render(createElement(NuqsTestingAdapter, {
        searchParams: new URLSearchParams({ m: 'fb' }),
        hasMemory: true,
        children: createElement('div', null,
          createElement(UrlDriver),
          createElement(RouxTrainer),
        ),
      }));
    });

    expect(host.querySelector('[data-testid="roux-mode"]')?.textContent).toBe('fb');

    // Simulate Browser Back/Forward updating URL query param ?m=cmll then back to ?m=4c.
    await act(async () => { await setUrlMode('cmll'); });
    expect(host.querySelector('[data-testid="roux-mode"]')?.textContent).toBe('cmll');

    await act(async () => { await setUrlMode('4c'); });
    expect(host.querySelector('[data-testid="roux-mode"]')?.textContent).toBe('4c');
  });
});
