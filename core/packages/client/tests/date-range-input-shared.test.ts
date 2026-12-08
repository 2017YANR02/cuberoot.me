// @vitest-environment jsdom

import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  DateRangeInput,
  type DateRangeInputLabels,
} from '@cuberoot/timer-ui';

const LABELS: DateRangeInputLabels = {
  dateInput: {
    clearDate: 'Clear date',
    chooseDate: 'Choose date',
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    year: 'Year',
    month: 'Month',
    monthOption: (month) => `Month ${month}`,
    weekdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    today: 'Today',
    calendarDate: (year, month, day) => `${year}-${month}-${day}`,
  },
  dateRange: 'Date range',
  startDate: 'Start date',
  endDate: 'End date',
  clearDateRange: 'Clear date range',
};

function calendarDay(label: string): HTMLButtonElement {
  return document.querySelector<HTMLButtonElement>(`[role="gridcell"][aria-label="${label}"]`)!;
}

describe('shared DateRangeInput', () => {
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

  it('couples bounds, rejects reversed edits, and clears both ends in one action', async () => {
    const changes = vi.fn();
    function Harness() {
      const [range, setRange] = useState<[string, string]>(['2026-08-10', '2026-08-20']);
      return createElement(DateRangeInput, {
        labels: LABELS,
        from: range[0],
        to: range[1],
        min: '2026-08-05',
        max: '2026-08-30',
        onChange: (from, to) => {
          changes(from, to);
          setRange([from, to]);
        },
      });
    }

    await act(async () => root.render(createElement(Harness)));
    const group = host.querySelector<HTMLElement>('[role="group"]');
    const start = host.querySelector<HTMLButtonElement>('button[aria-label="Start date"]')!;
    const end = host.querySelector<HTMLButtonElement>('button[aria-label="End date"]')!;
    expect(group?.getAttribute('aria-label')).toBe('Date range');
    expect(group?.textContent).toContain('~');
    await act(async () => start.click());
    expect(calendarDay('2026-8-4').disabled).toBe(true);
    expect(calendarDay('2026-8-20').disabled).toBe(false);
    expect(calendarDay('2026-8-21').disabled).toBe(true);
    await act(async () => calendarDay('2026-8-21').click());
    expect(changes).not.toHaveBeenCalled();
    await act(async () => calendarDay('2026-8-12').click());
    expect(changes).toHaveBeenLastCalledWith('2026-08-12', '2026-08-20');

    changes.mockClear();
    await act(async () => end.click());
    expect(calendarDay('2026-8-11').disabled).toBe(true);
    expect(calendarDay('2026-8-12').disabled).toBe(false);
    expect(calendarDay('2026-8-31').disabled).toBe(true);
    await act(async () => calendarDay('2026-8-11').click());
    expect(changes).not.toHaveBeenCalled();
    await act(async () => calendarDay('2026-8-30').click());
    expect(changes).toHaveBeenLastCalledWith('2026-08-12', '2026-08-30');

    const clear = host.querySelector<HTMLButtonElement>('button[aria-label="Clear date range"]');
    await act(async () => clear?.click());
    expect(changes).toHaveBeenLastCalledWith('', '');
    expect(start.textContent).toBe('Choose date');
    expect(end.textContent).toBe('Choose date');
  });

  it('disables both date controls and withholds the clear action', async () => {
    await act(async () => root.render(createElement(DateRangeInput, {
      labels: LABELS,
      from: '2026-08-10',
      to: '2026-08-20',
      disabled: true,
      onChange: vi.fn(),
    })));
    const inputs = Array.from(host.querySelectorAll<HTMLButtonElement>('button[aria-haspopup="dialog"]'));
    expect(inputs.map(input => input.disabled)).toEqual([true, true]);
    expect(host.querySelector('button[aria-label="Clear date range"]')).toBeNull();
  });
});
