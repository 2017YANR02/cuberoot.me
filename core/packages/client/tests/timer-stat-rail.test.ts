// @vitest-environment jsdom
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TimerStatRail } from '@cuberoot/timer-ui';
import { timerSessionSummary } from '@cuberoot/shared/timer';

describe('shared timer statistics entry copy', () => {
  const summary = { count: 6, solved: 5, mean: '12.34', best: '9.87', mo3: '11.23', ao5: '12.00', ao12: '—' };
  it.each(['en', 'zh'] as const)('owns the same compact row labels and values in %s', (language) => {
    const host = document.createElement('div');
    host.innerHTML = renderToStaticMarkup(createElement(TimerStatRail, { language, summary }));
    expect([...host.querySelectorAll('.shell-stat')].map(row => [
      row.querySelector('.shell-stat-lbl')?.textContent ?? '',
      row.querySelector('.shell-stat-val')?.textContent,
    ])).toEqual([
      ['', '5/6'], ['best', '9.87'], ['ao5', '12.00'], ['ao12', '-'],
    ]);
    expect(host.querySelector('button')?.title).toBe(
      { en: 'Open times and statistics', zh: '打开成绩与统计' }[language],
    );
  });

  it.each(['en', 'zh'] as const)('keeps all four rows in an empty session in %s', (language) => {
    const host = document.createElement('div');
    host.innerHTML = renderToStaticMarkup(createElement(TimerStatRail, {
      language, summary: { ...summary, count: 0, solved: 0 },
    }));
    expect([...host.querySelectorAll('.shell-stat')].map(row => [
      row.querySelector('.shell-stat-lbl')?.textContent ?? '',
      row.querySelector('.shell-stat-val')?.textContent,
    ])).toEqual([
      ['', '0/0'], ['best', '-'], ['ao5', '-'], ['ao12', '-'],
    ]);
  });

  it('shows only the count and points-ranked best result for multi-blind', () => {
    const summary = timerSessionSummary(Array.from({ length: 12 }, (_, i) => ({
      id: String(i), ts: i, event: '333mbld', scramble: '', penalty: 'ok',
      timeMs: i ? 300000 : 360000, mbld: i ? { solved: 4, attempted: 4 } : { solved: 8, attempted: 10 },
    })), '333mbld');
    const host = document.createElement('div');
    host.innerHTML = renderToStaticMarkup(createElement(TimerStatRail, { language: 'en', summary }));
    expect([...host.querySelectorAll('.shell-stat-val')].map(n => n.textContent))
      .toEqual(['12/12', '8/10 6:00']);
  });

  it('retains the statistics entry when every solve is DNF', () => {
    const host = document.createElement('div');
    host.innerHTML = renderToStaticMarkup(createElement(TimerStatRail, {
      language: 'zh', summary: { ...summary, solved: 0, mean: 'DNF', best: 'DNF' },
    }));
    expect(host.querySelector('.shell-stat-val')?.textContent).toBe('0/6');
    expect(host.querySelectorAll('.shell-stat')).toHaveLength(4);
  });

  it.each(['en', 'zh'] as const)('uses the same four columns for training summaries in %s', language => {
    const host = document.createElement('div');
    host.innerHTML = renderToStaticMarkup(createElement(TimerStatRail, {
      language, summary, trainingSummaries: [summary, { ...summary, count: 4 }, { ...summary, count: 3 }],
    }));
    expect([...host.querySelectorAll('.shell-stat-training > .shell-stat-lbl')].map(node => node.textContent))
      .toEqual([{ en: 'Count', zh: '次数' }[language], 'best', 'ao5', 'ao12']);
    expect([...host.querySelectorAll('.shell-stat-training-row')].map(row =>
      [...row.querySelectorAll('.shell-stat-val')].map(node => node.textContent)))
      .toEqual([['6', '9.87', '12.00', '—'], ['4', '9.87', '12.00', '—'], ['3', '9.87', '12.00', '—']]);
  });
});
