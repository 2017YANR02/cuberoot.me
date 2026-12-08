// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { DateInput, type DateInputLabels } from '@cuberoot/timer-ui/date-input';

const labels: DateInputLabels = {
  chooseDate: 'Choose date', clearDate: 'Clear', previousMonth: 'Previous', nextMonth: 'Next',
  year: 'Year', month: 'Month', monthOption: String, weekdays: ['M', 'Tu', 'W', 'Th', 'F', 'Sa', 'Su'],
  today: 'Today', calendarDate: (year, month, day) => `${year}-${month}-${day}`,
};

it('opens one calendar on activation and retains the date field’s form validation', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const calendar = () => [...document.querySelectorAll('.date-input__calendar')];
  try {
    await act(async () => root.render(createElement('form', null,
      createElement('label', { htmlFor: 'birthday' }, 'Birth date'),
      createElement(DateInput, { id: 'birthday', name: 'birthday', labels, required: true, min: '2024-02-01', max: '2024-02-29' }),
    )));
    const trigger = host.querySelector<HTMLButtonElement>('#birthday')!;
    const form = host.querySelector('form')!;
    await act(async () => trigger.focus());
    await act(async () => trigger.dispatchEvent(new Event('pointerdown', { bubbles: true })));
    expect(calendar()).toHaveLength(0);
    expect(host.querySelector('input[type=date]')).toBeNull();

    await act(async () => trigger.click());
    expect(calendar()).toHaveLength(1);
    await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    expect(calendar()).toHaveLength(0);
    expect(document.activeElement).toBe(trigger);

    await act(async () => { expect(form.checkValidity()).toBe(false); });
    expect(calendar()).toHaveLength(1);
    await act(async () => calendar()[0].querySelector<HTMLButtonElement>('[aria-label="2024-2-29"]')!.click());
    expect(calendar()).toHaveLength(0);
    expect(form.checkValidity()).toBe(true);
    expect(new FormData(form).get('birthday')).toBe('2024-02-29');
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
