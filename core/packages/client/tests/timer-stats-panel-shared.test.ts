// @vitest-environment jsdom

import type { RollingStatKey, Solve } from '@cuberoot/shared/timer';
import { CompactSelect } from '@cuberoot/timer-ui/compact-select';
import {
  TimerRollingStatsPicker,
  TimerStatsPanel,
  type TimerRollingStatsPickerLabels,
  type TimerStatsPanelLabels,
} from '@cuberoot/timer-ui';
import { readFileSync } from 'node:fs';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const pickerLabels: TimerRollingStatsPickerLabels = {
  changeColumn: current => `Change stats column, currently ${current}`,
  clear: 'Clear',
  customPlaceholder: 'Custom ao',
  customSize: 'Custom ao size',
  replace: 'Replace',
};

const labels: TimerStatsPanelLabels = {
  best: 'best',
  bestBo3: 'best bo3',
  bestMo3: 'best mo3',
  count: 'count',
  current: 'current',
  hideExtras: 'Hide extras',
  mean: 'mean',
  rollingPicker: pickerLabels,
  showAllStats: 'Show all stats',
  single: 'time',
  subX: 'Sub-X',
  worst: 'worst',
};

function solve(id: string, timeMs: number, overrides: Partial<Solve> = {}): Solve {
  return {
    id,
    timeMs,
    penalty: 'ok',
    scramble: `R U ${id}`,
    event: '333',
    ts: Number(id),
    ...overrides,
  };
}

describe('shared compact TimerStatsPanel', () => {
  let container: HTMLDivElement;
  let root: Root;

  it('shows fixed current/best rows through ao100 without extra controls', async () => {
    await act(async () => root.render(createElement(TimerStatsPanel, {
      summaryOnly: true, event: '333', solves: [], labels,
      rollingColumns: ['ao5', 'ao25'], onRollingColumnsChange: vi.fn(),
    })));
    expect([...container.querySelectorAll<HTMLElement>('[data-stat-row]')].map(row => row.dataset.statRow))
      .toEqual(['time', 'mo3', 'ao5', 'ao12', 'ao25', 'ao50', 'ao100']);
    expect(container.querySelector('button')).toBeNull();
    expect(container.querySelector('.stats-foot')).toBeNull();
    expect(container.querySelector('.subx-section')).toBeNull();
  });

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    document.querySelectorAll('.compact-select-popup').forEach(panel => panel.remove());
    vi.restoreAllMocks();
  });

  it('keeps the Web rows, exact values, PR slot, extras, and Sub-X', async () => {
    const solves = [
      solve('1', 10_000),
      solve('2', 11_000),
      solve('3', 9_000),
      solve('4', 12_000),
      solve('5', 8_000),
    ];
    await act(async () => root.render(createElement(TimerStatsPanel, {
      event: '333',
      labels,
      onRollingColumnsChange: vi.fn(),
      renderPrBadge: ({ rowKey }) => createElement('span', { 'data-pr-row': rowKey }, 'PR'),
      rollingColumns: ['ao5', 'ao12'],
      solves,
    })));

    expect(Array.from(container.querySelectorAll('[data-stat-row]')).map(row => ({
      best: row.querySelector('.st-best')?.textContent,
      current: row.querySelector('.st-cur')?.textContent,
      key: row.getAttribute('data-stat-row'),
    }))).toEqual([
      { key: 'time', current: '8.00', best: '8.00PR' },
      { key: 'ao5', current: '10.00', best: '10.00PR' },
      { key: 'ao12', current: '-', best: '-' },
    ]);
    expect(Array.from(container.querySelectorAll('[data-pr-row]')).map(node => node.getAttribute('data-pr-row')))
      .toEqual(['time', 'ao5']);
    expect(container.querySelector('.stats-foot')?.textContent).toContain('count 5');
    expect(container.querySelector('.subx-section h3')?.textContent).toBe('Sub-X');

    const toggle = container.querySelector<HTMLButtonElement>('.stats-expand-toggle')!;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    await act(async () => toggle.click());
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(Array.from(container.querySelectorAll('.stats-grid .row')).map(row => row.textContent)).toEqual([
      'mean10.00',
      'worst12.00',
      'mo39.67',
      'best mo39.67',
      'bo38.00',
      'best bo38.00',
    ]);
    await act(async () => toggle.click());
    expect(container.querySelector('.stats-grid')).toBeNull();
  });

  it('ranks and formats the MBLD best attempt by points before time', async () => {
    const solves = [
      solve('1', 600_000, { event: '333mbld', mbld: { solved: 8, attempted: 10 } }),
      solve('2', 700_000, { event: '333mbld', mbld: { solved: 10, attempted: 14 } }),
    ];
    await act(async () => root.render(createElement(TimerStatsPanel, {
      event: '333mbld',
      labels,
      onRollingColumnsChange: vi.fn(),
      rollingColumns: ['ao5', 'ao12'],
      solves,
    })));
    const row = container.querySelector('[data-stat-row="time"]')!;
    expect(row.querySelector('.st-cur')?.textContent).toBe('10/14 11:40');
    expect(row.querySelector('.st-best')?.textContent).toBe('8/10 10:00');
    expect(Array.from(container.querySelectorAll('[data-stat-row]')).map(node => (
      node.getAttribute('data-stat-row')
    ))).toEqual(['time']);
    expect(container.querySelector('.rolling-stats-column-pickers')).toBeNull();
    await act(async () => container.querySelector<HTMLButtonElement>('.stats-expand-toggle')!.click());
    expect(container.querySelector('.stats-grid')?.textContent).toBe('best6 pts');
    expect(container.querySelector('.stats-foot')?.textContent).not.toContain('σ');
  });

  it('renders move thresholds and single values in FMC', async () => {
    const solves = [30, 40, 50, 55, 60].map(n => solve(String(n), n * 1000, { event: '333fm' }));
    await act(async () => root.render(createElement(TimerStatsPanel, {
      event: '333fm', labels, onRollingColumnsChange: vi.fn(), rollingColumns: [], solves,
    })));
    const row = container.querySelector('[data-stat-row="time"]')!;
    expect(row.querySelector('.st-label')?.textContent).toBe('Moves');
    expect(row.querySelector('.st-cur')?.textContent).toBe('60');
    expect(row.querySelector('.st-best')?.textContent).toBe('30');
    expect(container.querySelector('.subx-lbl')?.textContent).toMatch(/^sub-\d+$/);
  });
});

describe('shared TimerRollingStatsPicker interaction and viewport contract', () => {
  let container: HTMLDivElement;
  let root: Root;
  let originalVisualViewport: PropertyDescriptor | undefined;
  let originalScrollWidth: PropertyDescriptor | undefined;
  let originalScrollHeight: PropertyDescriptor | undefined;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: 320 });
    Object.defineProperty(document.documentElement, 'clientHeight', { configurable: true, value: 500 });
    originalVisualViewport = Object.getOwnPropertyDescriptor(window, 'visualViewport');
    const viewport = Object.assign(new EventTarget(), {
      height: 500, offsetLeft: 0, offsetTop: 0, width: 320,
    });
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
    originalScrollWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollWidth');
    originalScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollHeight');
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
      configurable: true,
      get() { return (this as HTMLElement).classList?.contains('compact-select-popup') ? 500 : 0; },
    });
    Object.defineProperty(HTMLElement.prototype, 'scrollHeight', {
      configurable: true,
      get() { return (this as HTMLElement).classList?.contains('compact-select-popup') ? 600 : 0; },
    });
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.classList.contains('compact-select-trigger')) {
        return {
          x: 270, y: 30, left: 270, top: 30, right: 310, bottom: 62,
          width: 40, height: 32, toJSON: () => ({}),
        } as DOMRect;
      }
      return {
        x: 0, y: 0, left: 0, top: 0, right: 500, bottom: 600,
        width: 500, height: 600, toJSON: () => ({}),
      } as DOMRect;
    });
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    document.querySelectorAll('.compact-select-popup').forEach(panel => panel.remove());
    if (originalVisualViewport) Object.defineProperty(window, 'visualViewport', originalVisualViewport);
    else Reflect.deleteProperty(window, 'visualViewport');
    if (originalScrollWidth) Object.defineProperty(HTMLElement.prototype, 'scrollWidth', originalScrollWidth);
    if (originalScrollHeight) Object.defineProperty(HTMLElement.prototype, 'scrollHeight', originalScrollHeight);
    vi.restoreAllMocks();
  });

  async function render(onColumnsChange: (columns: RollingStatKey[]) => void, triggerColumns = ['ao5', 'ao12'] as RollingStatKey[]) {
    await act(async () => root.render(createElement(TimerRollingStatsPicker, {
      columns: ['ao5', 'ao12'], labels: pickerLabels, onColumnsChange, triggerColumns,
      variant: 'header', viewportBottomInset: 64,
    })));
  }

  async function openFirst() {
    const trigger = container.querySelector<HTMLButtonElement>('.compact-select-trigger')!;
    await act(async () => trigger.click());
    await act(async () => { await new Promise(resolve => requestAnimationFrame(resolve)); });
    return { panel: document.querySelector<HTMLDivElement>('.compact-select-popup')!, trigger };
  }

  it('portals/clamps the menu and replaces a preset without duplicates', async () => {
    const onColumnsChange = vi.fn();
    await render(onColumnsChange);
    const { panel } = await openFirst();
    expect(container.contains(panel)).toBe(false);
    expect(panel.style.visibility).toBe('visible');
    expect(Number.parseFloat(panel.style.left)).toBeGreaterThanOrEqual(8);
    expect(Number.parseFloat(panel.style.left) + Number.parseFloat(panel.style.maxWidth)).toBeLessThanOrEqual(312);
    expect(Number.parseFloat(panel.style.top) + Number.parseFloat(panel.style.maxHeight)).toBeLessThanOrEqual(428);
    const ao25 = Array.from(panel.querySelectorAll<HTMLButtonElement>('[role="option"]'))
      .find(option => option.textContent === 'ao25')!;
    await act(async () => ao25.click());
    expect(onColumnsChange).toHaveBeenCalledWith(['ao12', 'ao25']);
    expect(document.querySelector('.compact-select-popup')).toBeNull();
  });

  it('includes popup borders when all options fit without scrolling', async () => {
    Object.defineProperty(HTMLElement.prototype, 'scrollHeight', {
      configurable: true,
      get() { return (this as HTMLElement).classList?.contains('compact-select-popup') ? 164 : 0; },
    });
    const css = document.createElement('style');
    css.textContent = '.compact-select-popup { box-sizing: border-box; border-top-width: 1px; border-bottom-width: 1px; border-style: solid; }';
    document.head.appendChild(css);
    try {
      await render(vi.fn());
      const { panel } = await openFirst();
      expect(panel.style.maxHeight).toBe('166px');
    } finally { css.remove(); }
  });

  it('keeps a sidebar menu to the right on a narrow viewport across reopen and remount', async () => {
    const measure = vi.mocked(HTMLElement.prototype.getBoundingClientRect);
    measure.mockImplementation(function (this: HTMLElement) {
      const trigger = this.classList.contains('compact-select-trigger');
      return { x: trigger ? 12 : 62, y: 8, left: trigger ? 12 : 62, top: 8,
        right: trigger ? 56 : 312, bottom: trigger ? 62 : 492,
        width: trigger ? 44 : 250, height: trigger ? 54 : 484, toJSON: () => ({}) } as DOMRect;
    });
    const mount = () => act(async () => root.render(createElement(CompactSelect<string>, {
      side: 'right', label: 'Pet', ariaLabel: 'Pet', items: [{ value: 'pet', label: 'Pet' }], onChange: vi.fn(),
    })));
    for (let cycle = 0; cycle < 2; cycle++) {
      await mount();
      for (let reopen = 0; reopen < 2; reopen++) {
        const { panel, trigger } = await openFirst();
        expect(panel.style.left).toBe('62px');
        expect(panel.style.maxWidth).toBe('250px');
        expect(panel.style.top).toBe('8px');
        expect(panel.style.maxHeight).toBe('484px');
        await act(async () => window.dispatchEvent(new Event('resize')));
        await act(async () => trigger.click());
        expect(document.querySelector('.compact-select-popup')).toBeNull();
      }
      await act(async () => root.render(null));
    }
    expect(measure.mock.calls.length).toBeLessThan(40);
  });

  it('validates custom aoN, supports Enter, and restores Escape focus', async () => {
    const onColumnsChange = vi.fn();
    await render(onColumnsChange, ['ao5']);
    const first = await openFirst();
    const input = first.panel.querySelector<HTMLInputElement>('.rolling-stats-custom-input')!;
    const replace = first.panel.querySelector<HTMLButtonElement>('.rolling-stats-custom-add')!;
    expect(replace.disabled).toBe(true);
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, '37');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(replace.disabled).toBe(false);
    expect(first.panel.querySelector('button[aria-label="Clear"]')).not.toBeNull();
    await act(async () => input.dispatchEvent(new KeyboardEvent('keydown', {
      bubbles: true, cancelable: true, key: 'Enter',
    })));
    expect(onColumnsChange).toHaveBeenCalledWith(['ao12', 'ao37']);
    const second = await openFirst();
    await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' })));
    expect(document.querySelector('.compact-select-popup')).toBeNull();
    expect(document.activeElement).toBe(second.trigger);
  });
});

describe('Web statistics adapters', () => {
  it('injects data and settings into the shared statistics workspace without duplicated controls or CSS', () => {
    const solo = readFileSync('app/[lang]/timer/_shell/SoloView.tsx', 'utf8');
    const timerUiEntry = import.meta.resolve('@cuberoot/timer-ui');
    const workspace = readFileSync(new URL('./TimerStatisticsWorkspace.tsx', timerUiEntry), 'utf8');
    const stats = readFileSync(new URL('./TimerStatsPanel.tsx', timerUiEntry), 'utf8');
    const compactWrapper = readFileSync('components/CompactSelect.tsx', 'utf8');
    const timerCss = readFileSync('app/[lang]/timer/timer.css', 'utf8');
    expect(solo).toContain("import { timerStatsPanelLabels } from '@cuberoot/timer-ui'");
    expect(solo).toContain("const loadStatistics = () => import('@cuberoot/timer-ui/statistics-workspace').then(m => m.TimerStatisticsWorkspace)");
    expect(solo).toContain('dynamic(loadStatistics)');
    expect(solo).toMatch(/function preloadTimerDataTools[^{]*\{[^}]*loadStatistics\(\)/);
    expect(solo).not.toContain("import('@cuberoot/timer-ui').then(m => m.TimerStatisticsWorkspace)");
    expect(solo).not.toMatch(/import\s*\{[^}]*\bTimerStatisticsWorkspace\b[^}]*\}\s*from/);
    expect(solo).toContain('<TimerStatisticsWorkspace');
    expect(solo).toContain('rollingColumns={settings.statsRollingColumns}');
    expect(solo).toContain('onRollingColumnsChange={statsRollingColumns => updateSettings({statsRollingColumns})}');
    expect(solo).not.toContain('<TimerStatsPanel');
    expect(solo).not.toContain('<TimerRollingStatsPicker');
    expect(workspace).toContain('summaryOnly={compact}');
    expect(workspace).toContain('<RecordBadge record="PR" variant="inline" />');
    expect(workspace).not.toContain('bestSingle(');
    expect(stats).toContain("from './TimerRollingStatsPicker'");
    expect(stats).toContain('<TimerRollingStatsPicker');
    expect(stats).not.toContain('<CompactSelect');
    expect(compactWrapper).toContain("from '@cuberoot/timer-ui/compact-select'");
    expect(compactWrapper).not.toContain('useLayoutEffect');
    expect(timerCss).not.toContain('.stats-table {');
    expect(timerCss).not.toContain('.rolling-stats-custom {');
  });
});
