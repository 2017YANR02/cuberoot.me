// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { TimerTrendChart, TimerHourChart, TimerHistogramChart, TimerScatterChart } from '@cuberoot/timer-ui/workspace';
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

function renderCharts(solves: Solve[], isZh = false) {
  const el = document.createElement('div');
  const props = { solves, isZh };
  el.innerHTML = [
    createElement(TimerTrendChart, props),
    createElement(TimerScatterChart, props),
    createElement(TimerHistogramChart, props),
    createElement(TimerHourChart, props),
  ].map(chart => renderToStaticMarkup(chart)).join('');
  return el;
}

const fmc: Solve[] = Array.from({ length: 12 }, (_, i) => ({
  id: String(i), event: '333fm', ts: i * 3600000, timeMs: i % 2 ? 60000 : 30000, penalty: 'ok', scramble: '',
}));
const multi: Solve[] = fmc.map((s, i) => ({
  ...s, event: '333mbld', timeMs: i % 2 ? 360000 : 240000,
  mbld: i % 2 ? { solved: 8, attempted: 10 } : { solved: 4, attempted: 4 },
}));

it('plots 30 and 60 moves as FMC results even across the minute boundary', () => {
  const charts = renderCharts(fmc);
  expect(charts.querySelector('.tc-trend .axis-tick')?.textContent).toBe('62 moves');
  expect(charts.querySelector('.scatter-pb-label')?.textContent).toBe('PB 30 moves');
  expect(charts.querySelector('.tc-hist')?.textContent).toContain('60 moves');
  expect(charts.querySelector('.tc-hour')?.textContent).toContain('median 60 moves');
  expect(charts.textContent).not.toContain('1:00');
  expect(renderCharts(fmc, true).querySelector('.scatter-pb-label')?.textContent).toBe('PB 30 步');
});

it('uses points for every multi-blind plot and PB, not elapsed time or timed averages', () => {
  const charts = renderCharts(multi);
  expect(charts.querySelector('.tc-trend .axis-tick')?.textContent).toBe('7 pts');
  expect(charts.querySelector('.curve-ao5,.curve-ao12,.scatter-ao12')).toBeNull();
  expect(charts.querySelector('.scatter-pb-label')?.textContent).toBe('PB 6 pts');
  const [low, high] = charts.querySelectorAll('.scatter-dot');
  expect(Number(high.getAttribute('cy'))).toBeLessThan(Number(low.getAttribute('cy')));
  expect(Number(charts.querySelector('.scatter-pb')?.getAttribute('y1'))).toBe(Number(high.getAttribute('cy')) + 0.5);
  expect(charts.querySelector('.tc-hour')?.textContent).toContain('median 6 pts');
  expect(charts.querySelector('.tc-hist')?.textContent).toContain('6 pts: 6');
  expect(renderCharts(multi, true).querySelector('.scatter-pb-label')?.textContent).toBe('PB 6 分');
});

it('keeps valid zero points and excludes DNS and one-solved attempts from score buckets', () => {
  const charts = renderCharts(multi.map((s, i) => ({
    ...s, penalty: i === 0 ? 'DNS' : 'ok', mbld: i === 1 ? { solved: 1, attempted: 2 } : { solved: 2, attempted: 4 },
  })));
  expect(charts.querySelector('.tc-hist title')?.textContent).toBe('0 pts: 10');
  expect(charts.querySelectorAll('.scatter-dot-dnf')).toHaveLength(2);
  expect(charts.querySelector('.scatter-pb-label')?.textContent).toBe('PB 0 pts');
  expect(charts.innerHTML).not.toMatch(/NaN|Infinity/);
});
