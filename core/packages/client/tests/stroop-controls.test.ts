// @vitest-environment jsdom
import React, { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { expect, it, vi } from 'vitest';
import Page from '@/app/[lang]/stroop/page';

vi.mock('@/components/PageBackLink', () => ({ default: () => null }));
vi.mock('@/components/StartupStatus', () => ({ ClientLoadStatus: () => null }));
vi.mock('@/i18n/tr', () => ({ tr: ({ en }: { en: string }) => en }));
vi.mock('@/app/[lang]/timer/_shared/useTimer', () => ({
  useTimer(onSolve: (result: { timeMs: number }) => void) {
    const [phase, setPhase] = React.useState('idle');
    return {
      phase, displayMs: 0, startNow: () => setPhase('running'),
      onPressDown: () => { setPhase('stopped'); onSolve({ timeMs: 4000 }); },
    };
  },
}));

it('locks card kind, cell count and redeal for the entire timed card', async () => {
  vi.stubGlobal('React', React);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  const host = document.createElement('div');
  const root = createRoot(host);
  const onUrlUpdate = vi.fn();
  try {
    await act(async () => root.render(createElement(NuqsTestingAdapter, { children: createElement(Page), onUrlUpdate })));
    const stage = host.querySelector<HTMLElement>('.stroop-stage')!;
    const buttons = () => [...host.querySelectorAll<HTMLButtonElement>('.stroop-controls button')];
    expect(buttons().length).toBeGreaterThan(3);
    act(() => stage.click());
    const grid = host.querySelector('.stroop-grid')!.innerHTML;
    for (const button of buttons()) {
      expect(button.disabled).toBe(true);
      act(() => button.click());
    }
    expect(onUrlUpdate).not.toHaveBeenCalled();
    expect(host.querySelector('.stroop-grid')!.innerHTML).toBe(grid);
    act(() => stage.click());
    expect(buttons().every(button => !button.disabled)).toBe(true);
    expect(host.querySelector('.stroop-history-cfg')?.textContent).toBe('20 cells');
    expect(host.querySelector('.stroop-history-kind')?.textContent).toBe('Conflict');
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});
