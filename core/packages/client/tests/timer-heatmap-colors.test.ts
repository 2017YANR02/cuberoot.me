// @vitest-environment jsdom
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { Solve } from '@cuberoot/shared/timer';
import { TimerPracticeHeatmap } from '@cuberoot/timer-ui/workspace';

it('keeps inactive dates transparent and maps activity to four contribution levels', () => {
  const solves: Solve[] = [1, 6, 16, 51].flatMap((count, day) =>
    Array.from({ length: count }, (_, index) => ({
      id: `${day}-${index}`, event: '333', penalty: 'ok',
      timeMs: 10000, scramble: 'R U', ts: new Date(2026, 0, day + 1, 12).getTime(),
    })));
  const host = document.createElement('div');
  host.innerHTML = renderToStaticMarkup(createElement(TimerPracticeHeatmap, { solves, year: 2026, isZh: false }));
  const cells = [...host.querySelectorAll('.tc-heatmap-cell:not(.tc-heatmap-cell-out)')];
  expect(cells).toHaveLength(365);
  expect(cells.filter(cell => cell.getAttribute('fill') === 'transparent')).toHaveLength(361);
  for (let level = 1; level <= 4; level++) {
    expect(cells.filter(cell => cell.getAttribute('fill') === `var(--heatmap-level-${level})`)).toHaveLength(1);
  }
  expect(host.querySelectorAll('.tc-heatmap-swatch')).toHaveLength(5);
  expect(host.querySelector('.tc-heatmap-grid svg')).not.toBeNull();
});

function titles(event: Solve['event'], rows: Partial<Solve>[], isZh = false) {
  const solves = [...rows, ...Array.from({ length: 7 }, () => ({ penalty: 'DNF' as const, ts: new Date(2026, 4, 1).getTime() }))].map((row, i): Solve => ({
    id: String(i), event, penalty: 'ok', timeMs: 0, scramble: '', ts: new Date(2026, 0, 1, 12).getTime(), ...row,
  }));
  const host = document.createElement('div');
  host.innerHTML = renderToStaticMarkup(createElement(TimerPracticeHeatmap, { solves, year: 2026, isZh }));
  return Array.from(host.querySelectorAll('svg title'), el => el.textContent);
}

it('excludes DNS from activity and both invalid penalties from day, week and month results', () => {
  const tips = titles('333', [{ penalty: 'DNS' }, { penalty: 'DNF' }, { timeMs: 10000 }, { timeMs: 10000, penalty: '+2' }]);
  expect(tips).toContain('2026-01-01 3 solves best 10.00');
  expect(tips).toContain('2026-05-01 7 solves all DNF');
  expect(tips.filter(t => t?.endsWith('3 solves best 10.00 avg 11.00'))).toHaveLength(2);
});

it('labels FMC moves and ranks multi-blind by points before elapsed time', () => {
  const fmc = titles('333fm', [{ timeMs: 30000 }, { timeMs: 31000 }], true);
  expect(fmc).toContain('2026-01-01 2 次 最佳 30 步');
  expect(fmc.filter(t => t?.endsWith('平均 30.50 步'))).toHaveLength(2);
  const multi = titles('333mbld', [
    { mbld: { solved: 1, attempted: 2 }, timeMs: 1000 },
    { mbld: { solved: 3, attempted: 4 }, timeMs: 60000 },
    { mbld: { solved: 5, attempted: 6 }, timeMs: 118000, penalty: '+2' },
  ]);
  expect(multi).toContain('2026-01-01 3 solves best 5/6 2:00 (4 pts)');
  expect(multi.filter(t => t?.endsWith('avg 3 pts 1:30'))).toHaveLength(2);
});
