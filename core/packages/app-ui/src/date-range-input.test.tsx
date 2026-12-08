// @vitest-environment jsdom

import { DateRangeInput } from '@cuberoot/timer-ui';
import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { dateRangeInputLabels } from './copy';

describe('mobile WCA DateRangeInput integration', () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
  });

  it('uses the bilingual app labels, coupled limits, rejection, and range clear action', async () => {
    const changes = vi.fn();
    function Harness() {
      const [range, setRange] = useState<[string, string]>(['2025-01-02', '2025-01-10']);
      return createElement(DateRangeInput, {
        labels: dateRangeInputLabels('zh'),
        from: range[0],
        to: range[1],
        min: '1982-06-05',
        max: '2026-08-30',
        onChange: (from, to) => {
          changes(from, to);
          setRange([from, to]);
        },
      });
    }

    await act(async () => root.render(createElement(Harness)));
    const group = host.querySelector<HTMLElement>('[role="group"]');
    const start = host.querySelector<HTMLButtonElement>('button[aria-label="开始日期"]')!;
    const end = host.querySelector<HTMLButtonElement>('button[aria-label="结束日期"]')!;
    const calendarDay = (day: number) => {
      const label = dateRangeInputLabels('zh').dateInput.calendarDate(2025, 1, day);
      return document.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
    };
    expect(group?.getAttribute('aria-label')).toBe('日期范围');
    expect(group?.textContent).toContain('~');
    await act(async () => start.click());
    expect(calendarDay(11).disabled).toBe(true);
    await act(async () => calendarDay(11).click());
    expect(changes).not.toHaveBeenCalled();

    await act(async () => calendarDay(3).click());
    expect(changes).toHaveBeenLastCalledWith('2025-01-03', '2025-01-10');
    await act(async () => end.click());
    expect(calendarDay(2).disabled).toBe(true);
    expect(calendarDay(3).disabled).toBe(false);

    const clear = host.querySelector<HTMLButtonElement>('button[aria-label="清除日期范围"]');
    await act(async () => clear?.click());
    expect(changes).toHaveBeenLastCalledWith('', '');
  });

  it('keeps English calendar aria labels available to the same component', () => {
    const labels = dateRangeInputLabels('en');
    expect(labels.dateRange).toBe('Date range');
    expect(labels.dateInput.chooseDate).toBe('Choose date');
    expect(labels.dateInput.calendarDate(2026, 8, 30)).toBe('Aug 30, 2026');
  });
});
