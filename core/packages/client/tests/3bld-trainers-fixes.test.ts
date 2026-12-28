// @vitest-environment jsdom

import React, { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  m2pSolve: vi.fn(),
  loadMarkOverview: vi.fn(),
  loadSrsDashboard: vi.fn(),
  resetSrsDaily: vi.fn(),
  sessionFetch: vi.fn(),
}));

vi.mock('next/link', () => ({
  useLinkStatus: () => ({ pending: false }),
  default: ({ children, ...props }: { children?: React.ReactNode; href?: string }) => createElement('a', props, children),
}));
vi.mock('@/hooks/useTrainingStats', () => ({
  useTrainingStats: () => ({ record: vi.fn(), stats: null }),
}));
vi.mock('@/components/TrainingStatsPanel', () => ({ default: () => null }));
vi.mock('@/app/[lang]/alg/3bld/_lib/m2p-bridge', () => ({
  m2pSolve: mocks.m2pSolve,
  prewarm: vi.fn(),
}));
vi.mock('@/app/[lang]/alg/3bld/_store/bld-config-store', () => ({
  useBldConfigHydrated: () => true,
  useBldConfigStore: (sel: (s: { config: { eBuf: string; cBuf: string; scheme: string; keepHueE: boolean; keepHueC: boolean; skipE: 0 | 1; skipC: 0 | 1 } }) => unknown) => sel({
    config: { eBuf: 'A', cBuf: 'A', scheme: 'chichu', keepHueE: false, keepHueC: false, skipE: 0, skipC: 0 },
  }),
}));
vi.mock('@/app/[lang]/alg/3bld/_components/BldConfigBar', () => ({ BldConfigBar: () => null }));
vi.mock('@/app/[lang]/alg/3bld/_components/ScrambleOutput', () => ({
  ScrambleOutput: ({ info, busy, scrambles }: { info?: string; busy?: boolean; scrambles: string[] }) =>
    createElement('div', { 'data-testid': 'code-out', 'data-busy': String(!!busy), 'data-count': String(scrambles.length) }, info ?? ''),
}));
vi.mock('@/lib/trainer-marks', () => ({
  loadMarkOverview: (...args: unknown[]) => mocks.loadMarkOverview(...args),
  resetSetMarks: vi.fn(),
  MARK_STATUS_LABEL: { learning: () => 'Learning', mastered: () => 'Mastered' },
}));
vi.mock('@/lib/alg-srs-store', () => ({
  loadSrsDashboard: (...args: unknown[]) => mocks.loadSrsDashboard(...args),
  resetSetSrs: vi.fn(),
  resetSrsDaily: mocks.resetSrsDaily,
}));
vi.mock('@/lib/session-fetch', () => ({
  sessionFetch: (...args: unknown[]) => mocks.sessionFetch(...args),
}));
vi.mock('@/lib/alg-sweep-store', () => ({
  flushSweep: vi.fn(async () => {}),
  readSweep: vi.fn(async () => null),
}));

import { CodeTrainer } from '@/app/[lang]/alg/3bld/_components/CodeTrainer';
import ParityPage from '@/app/[lang]/alg/3bld/parity/page';
import LtctPage from '@/app/[lang]/alg/3bld/ltct/page';
import { parseTrainingCodes, trainingLetters } from '@/app/[lang]/alg/3bld/_lib/training-codes';
import { fromChichu } from '@/app/[lang]/alg/3bld/_lib/blddb';
import BldTimerPage from '@/app/[lang]/alg/3bld/timer/page';
import AlgProgressPage from '@/app/[lang]/alg/progress/page';
import { dayKey } from '@/lib/alg-srs';

describe('3BLD CodeTrainer, BldTimerPage & AlgProgressPage fixes', () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    localStorage.clear();
    mocks.m2pSolve.mockReset();
    mocks.loadMarkOverview.mockReset().mockResolvedValue({});
    mocks.loadSrsDashboard.mockReset().mockResolvedValue({
      overview: {},
      recs: {},
      daily: { [dayKey(Date.now())]: [5, 1] },
    });
    mocks.sessionFetch.mockReset().mockResolvedValue(new Response(JSON.stringify([]), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }));
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    vi.restoreAllMocks();
  });

  async function enterTrainingPairs(text: string) {
    const enterBtn = Array.from(host.querySelectorAll<HTMLButtonElement>('button')).find(
      (b) => b.textContent?.includes('输入训练编码') || b.textContent?.includes('Enter letter pairs'),
    )!;
    await act(async () => enterBtn.click());

    const textarea = document.querySelector<HTMLTextAreaElement>('textarea')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(
        textarea,
        text,
      );
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
      textarea.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const confirmBtn = Array.from(document.querySelectorAll<HTMLButtonElement>('.bld-modal-actions button')).find(
      (b) => b.classList.contains('bld-btn-primary'),
    )!;
    await act(async () => confirmBtn.click());
  }

  it.each(['unmount', 'mode change'])('interrupts warm targeted solves on %s', async action => {
    await act(async () => root.render(createElement(CodeTrainer, { pieceType: 'edge' })));
    await enterTrainingPairs('ce\n'.repeat(120));
    mocks.m2pSolve.mockResolvedValue('R U');
    vi.useFakeTimers();
    try {
      const generate = host.querySelector<HTMLButtonElement>('.bld-btn-primary')!;
      await act(async () => generate.click());
      const completed = mocks.m2pSolve.mock.calls.length;
      expect(completed).toBeGreaterThan(0);
      expect(completed).toBeLessThan(120);
      if (action === 'unmount') {
        act(() => root.render(null));
      } else {
        const select = host.querySelector<HTMLSelectElement>('#bld-mode')!;
        act(() => {
          select.value = '1';
          select.dispatchEvent(new Event('change', { bubbles: true }));
        });
        expect(generate.disabled).toBe(false);
      }
      await act(async () => { await vi.runAllTimersAsync(); });
      expect(mocks.m2pSolve).toHaveBeenCalledTimes(completed);
    } finally {
      vi.useRealTimers();
    }
  });

  it('CodeTrainer guards empty newCodes in Random mode and resets busy in try/finally when m2pSolve rejects', async () => {
    await act(async () => root.render(createElement(CodeTrainer, { pieceType: 'edge' })));

    // Switch to Random mode (mode = 1) with empty newCodes and click Generate.
    const modeSelect = host.querySelector<HTMLSelectElement>('#bld-mode')!;
    await act(async () => {
      modeSelect.value = '1';
      modeSelect.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const genBtn = host.querySelector<HTMLButtonElement>('.bld-btn-primary')!;
    await act(async () => genBtn.click());
    const out = host.querySelector('[data-testid="code-out"]')!;
    expect(out.getAttribute('data-busy')).toBe('false');
    expect(out.getAttribute('data-count')).toBe('0');
    expect(out.textContent?.length).toBeGreaterThan(0);

    // Switch back to Targeted mode (0), enter 5 valid edge pairs, and force m2pSolve to reject.
    await act(async () => {
      modeSelect.value = '0';
      modeSelect.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await enterTrainingPairs('ce\neg\ngi\nik\nkm');
    mocks.m2pSolve.mockRejectedValueOnce(new Error('worker crashed'));
    await act(async () => genBtn.click());
    await vi.waitFor(() => {
      expect(host.querySelector('[data-testid="code-out"]')?.getAttribute('data-busy')).toBe('false');
    });
    expect(mocks.m2pSolve).toHaveBeenCalledOnce();
    expect(genBtn.disabled).toBe(false);
  });

  it.each([ParityPage, LtctPage])('allows retry after generation fails in %s', async Page => {
    await act(async () => root.render(createElement(Page)));
    const open = host.querySelector<HTMLButtonElement>('button.bld-btn:not(.bld-btn-primary)')!;
    await act(async () => open.click());
    const textarea = document.querySelector<HTMLTextAreaElement>('textarea')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(textarea, 'dg\ngj\njm\nmp\nps');
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => document.querySelector<HTMLButtonElement>('.bld-modal-actions .bld-btn-primary')!.click());
    const generate = host.querySelector<HTMLButtonElement>('.bld-btn-primary')!;
    mocks.m2pSolve.mockRejectedValueOnce(new Error('offline'));
    await act(async () => { generate.click(); await new Promise(r => setTimeout(r, 10)); });
    expect(mocks.m2pSolve).toHaveBeenCalledOnce();
    expect(generate.disabled).toBe(false);
    expect(host.querySelector('[data-testid="code-out"]')?.textContent).toMatch(/try again|重试/);
    mocks.m2pSolve.mockResolvedValue('R U');
    await act(async () => { generate.click(); await new Promise(r => setTimeout(r, 10)); });
    expect(host.querySelector('[data-testid="code-out"]')?.getAttribute('data-count')).toBe('5');
  });

  it('BldTimerPage disables spacebar timer when scramble list is empty', async () => {
    await act(async () => root.render(createElement(BldTimerPage)));
    const display = () => host.querySelector('.bld-timer-display');
    expect(display()).toBeNull();

    // Pressing Space while scrambles is empty must not throw or activate any timer state.
    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true, cancelable: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', code: 'Space', bubbles: true, cancelable: true }));
    });
    expect(display()).toBeNull();
  });

  it('AlgProgressPage can cancel a destructive reset and reports a failed confirmation', async () => {
    mocks.resetSrsDaily.mockRejectedValueOnce(new Error('offline'));
    await act(async () => root.render(createElement(AlgProgressPage)));
    const click = async (selector: string) => {
      const button = document.querySelector<HTMLButtonElement>(selector);
      expect(button).not.toBeNull();
      await act(async () => button!.click());
    };
    await click('.alg-prog-reset-all');
    await click('[data-confirm-cancel]');
    expect(mocks.resetSrsDaily).not.toHaveBeenCalled();
    await click('.alg-prog-reset-all');
    await click('.timer-confirm-btn--danger');
    expect(mocks.resetSrsDaily).toHaveBeenCalledTimes(1);
    expect(document.querySelector('.timer-confirm-message')?.textContent).toMatch(/重置未完成|Reset did not finish/);
    await click('[data-confirm-accept]');
  });

  it('AlgProgressPage keeps Heatmap scrollLeft stable across same-day re-renders', async () => {
    await act(async () => root.render(createElement(AlgProgressPage)));
    await vi.waitFor(() => {
      expect(host.querySelector('.alg-prog-heat')).not.toBeNull();
    });

    const heat = host.querySelector<HTMLDivElement>('.alg-prog-heat')!;
    Object.defineProperty(heat, 'scrollWidth', { configurable: true, value: 900 });
    heat.scrollLeft = 123;

    // Trigger a parent re-render on the same calendar day (same props/dayKey).
    await act(async () => root.render(createElement(AlgProgressPage)));
    expect(heat.scrollLeft).toBe(123);
  });
});

describe('training targets in the configured sticker alphabet', () => {
  const config = { eBuf: 'A', cBuf: 'J', scheme: 'chichu' } as const;
  it.each(['parity', 'ltct', 'edge', 'corner'] as const)('validates %s before sticker mapping', kind => {
    for (const pair of ['uD', 'Dv']) {
      expect(parseTrainingCodes(pair, kind, config)).toMatchObject({ error: expect.stringMatching(/U.*V/) });
    }
  });
  it('normalizes parity to edge then corner and accepts bracketed LTCT codes', () => {
    expect(parseTrainingCodes('cd\nef\ngg\nih\nki', 'parity', config)).toMatchObject({ codes: ['cD','eF','gG','iH','kI'] });
    expect(parseTrainingCodes('a[d]\ndg\ngm\nmp\nps', 'ltct', config)).toMatchObject({ codes: ['AD','DG','GM','MP','PS'] });
  });
  it.each(['corner', 'edge'] as const)('round trips all 24 Speffz %s stickers and rejects Y/Z', piece => {
    const raw = 'ABCDEFGHIJKLMNOPQRSTUVWX';
    const canonical = trainingLetters(raw, piece, 'speffz')!;
    expect(canonical).not.toEqual(raw);
    expect(fromChichu(canonical.toUpperCase(), piece, 'speffz')).toEqual(raw);
    expect(trainingLetters('YZ', piece, 'speffz')).toBeNull();
  });
});
