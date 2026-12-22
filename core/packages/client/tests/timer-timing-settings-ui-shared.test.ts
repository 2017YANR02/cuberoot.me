// @vitest-environment jsdom

import BoolToggle from '@/components/BoolToggle';
import SharedBoolToggle from '@cuberoot/timer-ui/BoolToggle';
import {
  DEFAULT_TIMER_TIMING_SETTINGS,
  TIMER_SETTING_FIELD_CONTRACTS,
  type TimerSettingCopy,
  type TimerTimingSettings,
} from '@cuberoot/shared/timer';
import {
  TIMER_TIMING_SETTING_FIELD_IDS,
  TimerTimingSettingsSections,
  type TimerBooleanControlProps,
} from '@cuberoot/timer-ui';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const localizeEn = (copy: TimerSettingCopy) => copy.en;
const localizeZh = (copy: TimerSettingCopy) => copy.zh;

function renderWebBooleanControl({
  disabled,
  label,
  onChange,
  value,
}: TimerBooleanControlProps) {
  return createElement(BoolToggle, { disabled, label, onChange, value });
}

describe('shared Timer Timing settings UI', () => {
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
    vi.restoreAllMocks();
  });

  async function render({
    active = true,
    timingRequired = false,
    localize = localizeEn,
    onChange = vi.fn<(patch: Partial<TimerTimingSettings>) => void>(),
    value = DEFAULT_TIMER_TIMING_SETTINGS,
  }: {
    active?: boolean;
    timingRequired?: boolean;
    localize?: (copy: TimerSettingCopy) => string;
    onChange?: (patch: Partial<TimerTimingSettings>) => void;
    value?: TimerTimingSettings;
  } = {}) {
    await act(async () => root.render(createElement(TimerTimingSettingsSections, {
      active,
      timingRequired,
      localize,
      onChange,
      renderBooleanControl: renderWebBooleanControl,
      value,
    })));
    return onChange;
  }

  it('omits the timing switch for mandatory-timing hosts while retaining inspection and display controls', async () => {
    await render({ timingRequired: true });
    expect(host.querySelector('[data-setting-id="settings.timer.enabled"]')).toBeNull();
    expect([...host.querySelectorAll<HTMLElement>('[data-setting-id]')].map(row => row.dataset.settingId))
      .toEqual(TIMER_TIMING_SETTING_FIELD_IDS.filter(id => id !== 'settings.timer.enabled'));
  });

  it.each([
    ['Web', BoolToggle],
    ['shared App', SharedBoolToggle],
  ] as const)('%s puts the label before the switch and preserves click/disabled behavior', async (_name, Toggle) => {
    const onChange = vi.fn();
    await act(async () => root.render(createElement(Toggle, { label: 'Algorithms', value: false, onChange })));
    const label = host.querySelector<HTMLButtonElement>('.bool-toggle-label')!;
    const control = host.querySelector<HTMLButtonElement>('[role="switch"]')!;
    expect(label.nextElementSibling).toBe(control);
    expect(control.getAttribute('aria-label')).toBe('Algorithms');
    expect(control.getAttribute('aria-checked')).toBe('false');
    await act(async () => { label.click(); control.click(); });
    expect(onChange.mock.calls).toEqual([[true], [true]]);
    onChange.mockClear();
    await act(async () => root.render(createElement(Toggle, { label: 'Algorithms', value: true, onChange, disabled: true })));
    expect(control.getAttribute('aria-checked')).toBe('true');
    await act(async () => { label.click(); control.click(); });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('renders the exact timing contract fields, Web DOM classes, labels, and value policies', async () => {
    await render();

    expect(TIMER_TIMING_SETTING_FIELD_IDS).toEqual([
      'settings.timer.enabled',
      'settings.timer.inspection',
      'settings.timer.hold-threshold',
      'settings.timer.hide-running-time',
      'settings.timer.running-precision',
      'settings.timer.result-precision',
      'settings.timer.auto-session-for-event',
      'settings.timer.auto-event-for-session',
    ]);
    expect([...host.querySelectorAll<HTMLElement>('[data-setting-id]')]
      .map((element) => element.dataset.settingId)).toEqual(TIMER_TIMING_SETTING_FIELD_IDS);
    expect(host.querySelectorAll('.settings-section')).toHaveLength(3);
    expect([...host.querySelectorAll<HTMLElement>('.settings-section-head h4')]
      .map((heading) => heading.textContent)).toEqual([
        'Timing',
        'Display',
        'Events and sessions',
      ]);

    const enabled = host.querySelector<HTMLElement>('[data-setting-id="settings.timer.enabled"]')!;
    const enabledTrigger = enabled.querySelector<HTMLButtonElement>('.compact-select-trigger')!;
    expect(enabledTrigger.textContent).toBe('Timed');
    await act(async () => enabledTrigger.click());
    expect([...document.querySelectorAll<HTMLButtonElement>('[role="option"]')].map(option => option.textContent))
      .toEqual(['Timed', 'Untimed', 'Manual']);
    expect(document.querySelector('[role="option"][aria-selected="true"]')?.textContent).toBe('Timed');
    await act(async () => enabledTrigger.click());
    expect(host.querySelector('.settings-section-note')).toBeNull();
    expect(enabled.parentElement?.className).toBe('settings-section');
    expect(enabled.querySelector('[role="switch"]')).toBeNull();

    const expectedBooleanRows = [
      'settings.timer.inspection',
      'settings.timer.hide-running-time',
      'settings.timer.auto-session-for-event',
      'settings.timer.auto-event-for-session',
    ];
    expect([...host.querySelectorAll<HTMLElement>('.settings-row-boolean')]
      .map((row) => row.dataset.settingId)).toEqual(expectedBooleanRows);

    for (const field of TIMER_SETTING_FIELD_CONTRACTS.filter((entry) => TIMER_TIMING_SETTING_FIELD_IDS.includes(entry.id))) {
      const setting = host.querySelector<HTMLElement>(`[data-setting-id="${field.id}"]`)!;
      expect(setting.textContent).toContain(field.copy.en);
      expect(setting.querySelector<HTMLElement>('[role="switch"]')?.getAttribute('aria-label')
        ?? setting.querySelector<HTMLElement>('.settings-row-control')?.getAttribute('aria-labelledby'))
        .toBeTruthy();
    }

    const hold = host.querySelector<HTMLInputElement>(
      '[data-setting-id="settings.timer.hold-threshold"] input[type="number"]',
    )!;
    expect({ max: hold.max, min: hold.min, step: hold.step, value: hold.value }).toEqual({
      max: '2000', min: '0', step: '50', value: '300',
    });
    const holdGroup = hold.closest<HTMLElement>('.settings-row-control')!;
    expect(holdGroup.getAttribute('role')).toBe('group');
    expect(document.getElementById(holdGroup.getAttribute('aria-labelledby')!)).not.toBeNull();

    const runningTrigger = host.querySelector<HTMLButtonElement>(
      '[data-setting-id="settings.timer.running-precision"] .compact-select-trigger',
    )!;
    const resultTrigger = host.querySelector<HTMLButtonElement>(
      '[data-setting-id="settings.timer.result-precision"] .compact-select-trigger',
    )!;
    expect(runningTrigger.textContent).toBe('x.xxx');
    await act(async () => runningTrigger.click());
    expect([...document.querySelectorAll<HTMLButtonElement>('[role="option"]')].map((button) => button.textContent))
      .toEqual(['x', 'x.x', 'x.xx', 'x.xxx']);
    await act(async () => runningTrigger.click());

    expect(resultTrigger.textContent).toBe('x.xxx');
    await act(async () => resultTrigger.click());
    expect([...document.querySelectorAll<HTMLButtonElement>('[role="option"]')].map((button) => button.textContent))
      .toEqual(['x.xx', 'x.xxx']);
    await act(async () => resultTrigger.click());
  });

  it('localizes every shared field and section without a host-owned copy list', async () => {
    await render({ localize: localizeZh });
    expect([...host.querySelectorAll<HTMLElement>('.settings-section-head h4')]
      .map((heading) => heading.textContent)).toEqual(['计时', '显示', '项目与分组']);
    for (const field of TIMER_SETTING_FIELD_CONTRACTS.filter((entry) => TIMER_TIMING_SETTING_FIELD_IDS.includes(entry.id))) {
      expect(host.querySelector(`[data-setting-id="${field.id}"]`)?.textContent)
        .toContain(field.copy.zh);
    }
  });

  it('routes every interaction through shared normalization and exact field patches', async () => {
    const onChange = vi.fn<(patch: Partial<TimerTimingSettings>) => void>();
    await render({ onChange });

    const clickSwitch = async (id: string) => {
      await act(async () => host.querySelector<HTMLButtonElement>(
        `[data-setting-id="${id}"] [role="switch"]`,
      )!.click());
    };
    const pickCompactOption = async (id: string, text: string) => {
      const trigger = host.querySelector<HTMLButtonElement>(`[data-setting-id="${id}"] .compact-select-trigger`)!;
      await act(async () => trigger.click());
      const option = [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')]
        .find(button => button.textContent === text)!;
      await act(async () => option.click());
    };
    await pickCompactOption('settings.timer.enabled', 'Untimed');
    await pickCompactOption('settings.timer.enabled', 'Manual');
    await clickSwitch('settings.timer.inspection');
    await clickSwitch('settings.timer.auto-session-for-event');
    await clickSwitch('settings.timer.auto-event-for-session');
    await clickSwitch('settings.timer.hide-running-time');

    const hold = host.querySelector<HTMLInputElement>(
      '[data-setting-id="settings.timer.hold-threshold"] input',
    )!;
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
      setter.call(hold, '50');
      hold.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(hold.value).toBe('50');
    expect(onChange).not.toHaveBeenCalledWith({ holdMs: 50 });
    await act(async () => hold.dispatchEvent(new FocusEvent('focusout', { bubbles: true })));

    await pickCompactOption('settings.timer.running-precision', 'x');
    await pickCompactOption('settings.timer.result-precision', 'x.xx');

    expect(onChange.mock.calls.map(([patch]) => patch)).toEqual([
      { timingEnabled: false, manualInput: false },
      { manualInput: true, timingEnabled: false },
      { inspectionSec: 15 },
      { autoSessionForEvent: true },
      { autoEventForSession: true },
      { hideTime: true },
      { holdMs: 50 },
      { runningPrecision: 0 },
      { precision: 2 },
    ]);
  });

  it('keeps the Timing category absent instead of leaving hidden duplicate controls', async () => {
    await render({ active: false });
    expect(host.childElementCount).toBe(0);
    expect(host.querySelector('[data-setting-id]')).toBeNull();
  });

  it.each([[false, '不计时'], [true, '手动']] as const)('restores manualInput=%s and can switch back to timed', async (manualInput, selected) => {
    const onChange = await render({ localize: localizeZh, value: { ...DEFAULT_TIMER_TIMING_SETTINGS, timingEnabled: false, manualInput } });
    const trigger = host.querySelector<HTMLButtonElement>('[data-setting-id="settings.timer.enabled"] .compact-select-trigger')!;
    expect(trigger.textContent).toBe(selected);
    await act(async () => trigger.click());
    const timedOption = [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')]
      .find(option => option.textContent === '计时')!;
    await act(async () => timedOption.click());
    expect(onChange).toHaveBeenCalledWith({ timingEnabled: true, manualInput: false });
  });
});
