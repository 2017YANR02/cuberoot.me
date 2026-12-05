// @vitest-environment jsdom
import { act, createElement, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import StageSolver from '@cuberoot/timer-ui/StageSolver';

const pool = vi.hoisted(() => ({
  isReady: () => true,
  hasXCross: () => false,
  solveFace: vi.fn(async (_scramble: string) => ({ value: 6 })),
  solveMoves: vi.fn(async () => ({ sols: [], len: 6, ms: 1 })),
}));
vi.mock('@cuberoot/timer-ui/stage-solver/rust-cross-pool', () => ({
  getRustCrossPool: () => pool,
  isRustCrossPoolReady: () => true,
  poolSizeForDevice: () => 2,
}));

it('solves once on warm mount and debounces actual scramble edits', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  const root = createRoot(document.createElement('div'));
  const render = (scramble: string) => act(async () => root.render(createElement(StrictMode, null,
    createElement(StageSolver, { scramble, lang: 'zh', compact: true, inlineSolutions: true }))));
  const settle = () => act(async () => { await vi.advanceTimersByTimeAsync(500); });
  try {
    await render('R U');
    await settle();
    expect(pool.solveFace).toHaveBeenCalledTimes(6);
    expect(pool.solveMoves).toHaveBeenCalledTimes(1);
    await render('R F');
    await render('R B');
    await settle();
    expect(pool.solveFace).toHaveBeenCalledTimes(12);
    expect(pool.solveMoves).toHaveBeenCalledTimes(2);
    expect(pool.solveFace.mock.lastCall?.[0]).toBe('R B');
  } finally {
    await act(async () => root.unmount());
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
