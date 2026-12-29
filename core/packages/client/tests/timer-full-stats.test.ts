// @vitest-environment jsdom
import { TimerBestWindows, dayKeyOf, TIMER_TRAINER_CASE_TRACKED_EVENT_IDS, timerTrainerCases, type Solve } from '@cuberoot/shared/timer';
import { TimerStatsModal } from '@cuberoot/timer-ui/workspace';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 3, 20, 12));
  root = createRoot(document.createElement('div'));
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function solve(day: number, timeMs: number): Solve {
  return { id: String(day), event: '222', timeMs, penalty: 'ok', scramble: '', ts: new Date(2026, 3, day, 10).getTime() };
}

async function open(solves: Solve[], isZh = false) {
  const onCopyText = vi.fn(async (_text: string) => {});
  await act(async () => root.render(createElement(TimerStatsModal, {
    event: solves[0].event, solves, isZh, onClose: vi.fn(), onCopyText,
  })));
  return onCopyText;
}

async function click(label: string) {
  const button = Array.from(document.querySelectorAll('.stats-modal button')).find(b => b.textContent === label);
  expect(button, label).toBeTruthy();
  await act(async () => (button as HTMLButtonElement).click());
}

it('compares full calendar periods after narrowing the overview and shows faster times as decreases in both tables', async () => {
  const old = solve(1, 15000);
  await open([old, solve(19, 12000), solve(20, 10000)]);
  expect(document.querySelectorAll('[data-tab]:not([data-tab="overview"])')).toHaveLength(0);
  await click('7d');
  await click('More metrics');
  expect(document.querySelector('.stats-modal-grid')?.textContent).toContain('Count2');
  await click('By day');
  expect(document.querySelectorAll('[data-tab]:not([data-tab="daily"])')).toHaveLength(0);
  const periods = document.querySelectorAll('.stats-period-table tbody tr');
  expect(periods[2].children[1].textContent).toBe('3');
  expect(periods[0].textContent).toContain('▼ 2.00');
  expect(document.querySelector('.dsp-table')?.textContent).toContain('▼ 2.00');
  const previous = document.querySelector<HTMLButtonElement>('[aria-label="Previous day with solves"]')!;
  await act(async () => previous.click());
  await act(async () => previous.click());
  expect(document.querySelector('.dsp-day')?.textContent).toBe(dayKeyOf(old.ts));
});

it('navigates from the displayed practice day immediately after older days are deleted', async () => {
  const days = [1, 4, 19, 20].map(day => solve(day, 10000));
  await open(days);
  await click('By day');
  const previous = document.querySelector<HTMLButtonElement>('[aria-label="Previous day with solves"]')!;
  for (let index = 0; index < 3; index++) await act(async () => previous.click());
  await open(days.slice(2));
  expect(document.querySelector('.dsp-day')?.textContent).toBe(dayKeyOf(days[2].ts));
  await act(async () => document.querySelector<HTMLButtonElement>('[aria-label="Next day with solves"]')!.click());
  expect(document.querySelector('.dsp-day')?.textContent).toBe(dayKeyOf(days[3].ts));
});

it('explains why a small non-3x3 session has no case breakdown', async () => {
  await open([solve(20, 10000)]);
  await click('Cases');
  expect(document.querySelector('.stats-tab-cases .case-stats-empty')?.textContent).toContain('5 valid solves');
});

it('shows and copies the highest-scoring multi-blind solve, even if the other attempt was faster', async () => {
  const copy = await open([
    { ...solve(19, 300000), event: '333mbld', mbld: { solved: 4, attempted: 4 } },
    { ...solve(20, 360000), event: '333mbld', mbld: { solved: 8, attempted: 10 } },
  ]);
  await click('More metrics');
  expect(document.querySelector('.stats-modal-grid')?.textContent).toContain('8/10 6:00 (6 pts)');
  expect(document.querySelector('.stats-modal-grid')?.textContent).not.toMatch(/ao\d+|Mean|σ/);
  await click('Copy text');
  expect(copy.mock.calls[0][0]).not.toMatch(/ao\d+|Mean|mean=|σ/);
  expect(copy.mock.calls[0][0]).toContain('Best single: 8/10 6:00 (6 pts)');
  expect(copy.mock.calls[0][0]).toContain('Month: n=2  best=8/10 6:00 (6 pts)');
  await click('By day');
  expect(document.querySelector('.stats-period-table')?.textContent).toContain('▲ 2 pts');
  expect(document.querySelector('.stats-tab-daily')?.textContent).not.toMatch(/ao\d+|Mean/);
  expect(document.querySelector('.dsp-table')?.textContent).toContain('8/10 6:00 (6 pts)▲ 2 pts');
});

it('keeps FMC values in moves across the overview, copy and case breakdown', async () => {
  const copy = await open([30, 45, 50, 60, 65].map((n, i) => ({
    ...solve(10 + i, n * 1000), event: '333fm' as const,
  })));
  await click('More metrics');
  expect(document.querySelector('.stats-modal-grid')?.textContent).toContain('Best single30');
  await click('Copy text');
  expect(copy.mock.calls[0][0]).toContain('Best single: 30\n');
  await click('Cases');
  expect(document.querySelector('.subx-lbl')?.textContent).toMatch(/^sub-\d+$/);
  expect(document.querySelectorAll('[data-tab]:not([data-tab="cases"])')).toHaveLength(0);
});

it.each(TIMER_TRAINER_CASE_TRACKED_EVENT_IDS)('shows actual %s cases before five attempts', async event => {
  const [a, b] = timerTrainerCases(event);
  await open([
    { ...solve(18, 12000), event, caseId: a.id },
    { ...solve(19, 9000), event, caseId: b.id },
    { ...solve(20, 8000), event, caseId: a.id },
  ]);
  await click('Cases');
  const rows = document.querySelectorAll('.stats-tab-cases .case-stats-table tbody tr');
  expect(rows).toHaveLength(2);
  expect(rows[0].children[0].getAttribute('title')).toBe(a.id);
  expect(Array.from(rows[0].children).slice(1).map(c => c.textContent)).toEqual(['2', '8.00', '10.00']);
  expect(document.querySelector('.stats-tab-cases .case-stats-empty')).toBeNull();
});

it('localizes period comparisons and their copied labels', async () => {
  const copy = await open([solve(19, 10000), solve(20, 8000)], true);
  await click('按天');
  expect(document.querySelector('.stats-period-table')?.textContent).toContain('对比昨日：最佳');
  await click('复制文本');
  expect(copy.mock.calls[0][0]).toContain('今日: n=1  最佳=8.00');
  expect(copy.mock.calls[0][0]).not.toMatch(/best=|mean=/);
});

it('defers the long window until requested and reuses the same report after switching tabs', async () => {
  const average = vi.spyOn(TimerBestWindows.prototype, 'average');
  try {
    const history = Array.from({ length: 3000 }, (_, i) => ({
      ...solve(20, 8400 + i), id: String(i),
    }));
    const copy = await open(history);
    expect(average).not.toHaveBeenCalledWith(1000);
    const firstWindow = average.mock.results[0].value;
    expect(firstWindow).toBeTruthy();
    await click('Cases');
    await click('Overview');
    expect(average).not.toHaveBeenCalledWith(1000);
    expect(average.mock.results.filter((_, i) => average.mock.calls[i][0] === 5)
      .every(result => result.value === firstWindow)).toBe(true);
    await click('Copy text');
    expect(average).toHaveBeenCalledWith(1000);
    expect(copy.mock.calls[0][0]).toContain('Best ao1000:');
    expect(document.querySelector('.stats-modal-grid')).toBeNull();
  } finally {
    average.mockRestore();
  }
});

it('requires ten scored multi-blind results before offering the hourly chart', async () => {
  const valid: Solve[] = Array.from({ length: 10 }, (_, i) => ({
    ...solve(i + 1, 300000), event: '333mbld', mbld: { solved: 2, attempted: 4 },
  }));
  await open([...valid.slice(0, 9), { ...valid[9], mbld: { solved: 1, attempted: 2 } },
    { ...valid[9], id: 'dns', penalty: 'DNS' }, { ...valid[9], id: 'unknown', mbld: undefined }]);
  await click('Charts');
  expect(document.body.textContent).not.toContain('When do you perform best?');
  await open(valid);
  expect(document.body.textContent).toContain('When do you perform best?');
  expect(document.querySelector('.tc-hour-wrap')).not.toBeNull();
});
