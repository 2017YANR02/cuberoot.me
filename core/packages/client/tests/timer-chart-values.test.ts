// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { TimerTrendChart } from '@cuberoot/timer-ui/workspace';
import type { Solve } from '@cuberoot/shared/timer';

it('reuses trend data on timer ticks and resizes but reacts to a new session list', async () => {
  const root = createRoot(document.createElement('div'));
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  let reads = 0;
  const solves: Solve[] = Array.from({ length: 1500 }, (_, i) => ({
    id: String(i), event: '333', penalty: 'ok', ts: i, scramble: '',
    get timeMs() { reads++; return 15000 + i; },
  }));
  const draw = (rows: Solve[], width = 300) => act(async () => {
    root.render(createElement(TimerTrendChart, { solves: rows, width, isZh: false }));
  });
  try {
    await draw(solves);
    expect(reads).toBeGreaterThan(0);
    reads = 0;
    for (let i = 0; i < 10; i++) await draw(solves);
    await draw(solves, 360);
    expect(reads).toBe(0);
    await draw(solves.slice(1));
    expect(reads).toBeGreaterThan(0);
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
