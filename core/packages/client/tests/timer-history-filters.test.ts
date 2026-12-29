// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import type { Solve } from '@cuberoot/shared/timer';
import HistoryPanel from '../app/[lang]/timer/_components/HistoryPanel';

it.each([
  { isZh: true, min: '最短 (秒)', max: '最长 (秒)', oll: 'OLL 公式', pll: 'PLL 公式', movesMin: '最少步数', movesMax: '最多步数' },
  { isZh: false, min: 'Min (s)', max: 'Max (s)', oll: 'OLL case', pll: 'PLL case', movesMin: 'Min moves', movesMax: 'Max moves' },
])('labels history controls and excludes hidden case filters after switching events (zh=$isZh)', async labels => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const render = async (event: Solve['event']) => {
    const solves: Solve[] = [27, 31].map(n => ({
      id: String(n), event, timeMs: n * 1000, penalty: 'ok', ts: Date.now(), scramble: 'R',
    }));
    await act(async () => root.render(createElement(HistoryPanel, {
      solves, isZh: labels.isZh, onRowClick: vi.fn(), historyContextKey: event,
    })));
  };
  const input = (label: string) => {
    const control = Array.from(host.querySelectorAll('label')).find(l => l.textContent === label)?.control;
    expect(control, label).toBeInstanceOf(HTMLInputElement);
    return control as HTMLInputElement;
  };
  const type = async (el: HTMLInputElement, value: string) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value);
    await act(async () => { el.dispatchEvent(new Event('input', { bubbles: true })); });
  };
  try {
    await render('333');
    await act(async () => Array.from(host.querySelectorAll('button')).find(b => /筛选|Filters/.test(b.textContent ?? ''))!.click());
    input(labels.min);
    input(labels.max);
    input(labels.pll);
    await type(input(labels.oll), '21');
    expect(host.querySelector('.history-search-count')?.textContent).toMatch(/^0 /);
    await render('333fm');
    expect(host.querySelector('.history-search-count')).toBeNull();
    expect(host.querySelector('input[placeholder*="OLL"]')).toBeNull();
    input(labels.movesMax);
    await type(input(labels.movesMin), '30');
    expect(host.querySelector('.history-search-count')?.textContent).toMatch(/^1 /);
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
