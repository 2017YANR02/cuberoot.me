// @vitest-environment jsdom

import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  DEFAULT_TIMER_WCA_SOURCE_SETTINGS,
  timerWcaDifficultyMethods, timerWcaDifficultyStagesOf, variantLabel, stageMenuLabel,
  type TimerWcaDifficultyDataAdapter,
  type TimerWcaDifficultySettings,
  type TimerWcaSourceSettings,
} from '@cuberoot/shared/timer';
import {
  TimerWcaDifficultyConfig,
  type TimerWcaDifficultyLabels,
} from '@cuberoot/timer-ui';

const catalog = {
  distribution: {
    sets: {
      wca: {
        variants: {
          std: { data: { cross: { WY: { min: 4, max: 8 } } } },
        },
      },
    },
  },
  eventLengths: { events: { 333: { counts: { 18: 1, 20: 1 } } } },
  // A 404 steps-layout uses the shared static method/stage catalog.
  layout: null,
};

const labels: TimerWcaDifficultyLabels = {
  colorSubsetAriaLabel: 'Color subset',
  difficulty: 'Difficulty',
  difficultyAriaLabel: 'Difficulty switch',
  merge: 'Merge',
  mergeAriaLabel: 'Merge switch',
  mergeHelp: 'Merge family events',
  methodAriaLabel: 'Method',
  methodLabel: (key) => `method-${key}`,
  rangeAriaLabel: 'Difficulty range',
  scrambleLengthRangeAriaLabel: 'Scramble length range',
  stageAriaLabel: 'Stage',
  stageLabel: (key) => `stage-${key}`,
  unindexedCompetition: 'This competition is not indexed.',
};

function adapter(coverage: boolean | null = null): TimerWcaDifficultyDataAdapter {
  return {
    loadCatalog: vi.fn(async () => catalog),
    loadDistribution: vi.fn(async () => catalog.distribution),
    loadEventLengths: vi.fn(async () => catalog.eventLengths),
    loadLayout: vi.fn(async () => null),
    fetchByDifficulty: vi.fn(async () => null),
    getCompetitionCoverage: vi.fn(() => coverage),
    probeCompetitionCoverage: vi.fn(async () => coverage),
  };
}

function Harness({ sourceAdapter }: { sourceAdapter: TimerWcaDifficultyDataAdapter }) {
  const [settings, setSettings] = useState<TimerWcaSourceSettings>({
    ...DEFAULT_TIMER_WCA_SOURCE_SETTINGS,
    wcaScrambleMode: 'date',
    wcaDifficultyOn: true,
    wcaDiffSteps: [4, 5, 6],
  });
  return createElement('div', null,
    createElement(TimerWcaDifficultyConfig, {
      adapter: sourceAdapter,
      language: 'en',
      labels,
      onChange: (patch: Partial<TimerWcaDifficultySettings>) => (
        setSettings((current) => ({ ...current, ...patch }))
      ),
      settings,
      wcaEventId: '333',
    }),
    createElement('output', { 'data-settings': true }, JSON.stringify(settings)),
  );
}

function setRangeValue(input: HTMLInputElement, value: string): void {
  const valueSetter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value',
  )?.set;
  valueSetter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('shared WCA difficulty UI', () => {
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

  const open = async () => {
    await act(async () => host.querySelector<HTMLButtonElement>('.timer-difficulty-trigger')!.click());
  };
  const choose = async (method: string, stage?: string) => {
    await act(async () => document.querySelector<HTMLButtonElement>('.pp-trigger')!.click());
    const parent = [...document.querySelectorAll<HTMLButtonElement>('.pp-group-items > button')].find(item => item.textContent === method)!;
    await act(async () => parent.click());
    if (stage) {
      const child = [...document.querySelectorAll<HTMLButtonElement>('.pp-cascade-options > button')].find(item => item.textContent === stage)!;
      await act(async () => child.click());
    }
  };
  const apply = async () => {
    await act(async () => document.querySelector<HTMLButtonElement>('.timer-difficulty-actions [data-primary]')!.click());
  };

  it('renders the shared order and arrows and sends the same children to UIKit', async () => {
    const expected = timerWcaDifficultyMethods('333').map(method => ({
      id: JSON.stringify([method, '']), label: variantLabel(method, false),
      children: timerWcaDifficultyStagesOf(method).map(stage => ({
        id: JSON.stringify([method, stage]), label: stageMenuLabel(stage, false), disabled: false,
      })),
    }));
    await act(async () => root.render(createElement(Harness, { sourceAdapter: adapter() })));
    await open();
    await act(async () => document.querySelector<HTMLButtonElement>('.pp-trigger')!.click());
    const buttons = [...document.querySelectorAll<HTMLButtonElement>('.pp-group-items > button')];
    expect(buttons.map(button => button.textContent)).toEqual(expected.map(item => item.label));
    for (const [index, button] of buttons.entries()) {
      const children = expected[index].children;
      expect(!!button.querySelector('.pp-submenu-arrow')).toBe(children.length > 0);
      if (!children.length) continue;
      await act(async () => button.click());
      expect([...document.querySelectorAll('.pp-cascade-options > button')].map(child => child.textContent))
        .toEqual(children.map(child => child.label));
    }

    const canvas = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(vi.fn().mockReturnValue({
      fillRect() {}, getImageData: () => ({ data: [0, 0, 0, 255] }),
    }));
    try {
      const update = vi.fn(async (_config: object) => {});
      const dismiss = vi.fn(async () => {});
      const onOpenChange = vi.fn();
      const props = {
        adapter: adapter(), language: 'en' as const, labels, onChange: vi.fn(), wcaEventId: '333', onOpenChange,
        settings: { ...DEFAULT_TIMER_WCA_SOURCE_SETTINGS, wcaDifficultyOn: true },
        nativeDifficulty: { update, dismiss, listen: async () => ({ remove: async () => {} }) },
      };
      await act(async () => root.render(createElement(TimerWcaDifficultyConfig, props)));
      await open();
      const payload = update.mock.lastCall?.[0] as { rows: { fields: { id: string; options: unknown }[] }[] };
      expect(payload.rows[0].fields.find(field => field.id === 'method')?.options).toEqual(expected);
      expect(onOpenChange).toHaveBeenLastCalledWith(true);
      await act(async () => root.render(createElement(TimerWcaDifficultyConfig, { ...props, disabled: true })));
      expect(dismiss).toHaveBeenCalledOnce();
      expect(onOpenChange).toHaveBeenLastCalledWith(false);
      await act(async () => root.render(createElement(TimerWcaDifficultyConfig, props)));
      expect(host.querySelector('.timer-difficulty-trigger')?.getAttribute('aria-expanded')).toBe('false');
    } finally {
      canvas.mockRestore();
    }
  });

  it('keeps half-slot stages and the final Scramble length action with stale or missing catalogs', async () => {
    const sourceAdapter = adapter();
    sourceAdapter.loadCatalog = async () => ({
      distribution: null, eventLengths: null,
      layout: { variants: { std: { cross: { W: 0 } }, half_xcross: { xc0_5: { W: 1 } } } },
    });
    await act(async () => root.render(createElement(Harness, { sourceAdapter })));
    await open();
    await choose('Half slot', 'XXC');
    await apply();
    expect(JSON.parse(host.querySelector('output')!.textContent!)).toMatchObject({
      wcaDiffVariant: 'half_xcross', wcaDiffStage: 'half_xxcross',
    });
    await open();
    await choose('Scramble length');
    await apply();
    expect(JSON.parse(host.querySelector('output')!.textContent!)).toMatchObject({
      wcaDiffVariant: 'length', wcaDiffStage: 'length', wcaDiffSteps: expect.arrayContaining([18, 20]),
    });
  });

  it('skips a full-range draw and resumes difficulty previews when narrowed', async () => {
    const sourceAdapter = adapter();
    const prepare = vi.fn(() => vi.fn());
    sourceAdapter.prepareRandom = prepare;
    await act(async () => root.render(createElement(Harness, { sourceAdapter })));
    await open();
    const max = () => document.querySelector<HTMLInputElement>('input[aria-label="Difficulty range — max"]')!;
    prepare.mockClear();
    await act(async () => setRangeValue(max(), '8'));
    expect(prepare).not.toHaveBeenCalled();
    await apply();
    expect(JSON.parse(host.querySelector('output')!.textContent!)).toMatchObject({
      wcaDifficultyOn: false, wcaDiffSteps: [4, 5, 6, 7, 8],
    });
    await open();
    expect(max().value).toBe('8');
    expect(prepare).not.toHaveBeenCalled();
    await act(async () => setRangeValue(max(), '7'));
    expect(prepare).toHaveBeenCalledWith(expect.stringContaining('steps=4%2C5%2C6%2C7'));
    await apply();
    expect(JSON.parse(host.querySelector('output')!.textContent!)).toMatchObject({
      wcaDifficultyOn: true, wcaDiffSteps: [4, 5, 6, 7],
    });
    prepare.mockClear();
    await open();
    expect(prepare).not.toHaveBeenCalled();
  });

  it('edits colors, stage and range as a draft, including the last range input', async () => {
    await act(async () => root.render(createElement(Harness, { sourceAdapter: adapter() })));
    expect(host.querySelector('select[aria-label="Difficulty switch"]')).toBeNull();
    expect(document.querySelector('select[aria-label="Method"]')).toBeNull();
    await open();
    const colors = document.querySelector<HTMLButtonElement>('.subset-picker-mode')!;
    await act(async () => colors.click());
    expect(document.querySelector('.subset-picker-panel [aria-pressed="true"]')?.getAttribute('aria-label')).toBe('White+Yellow');
    await act(async () => document.querySelector<HTMLButtonElement>('.subset-picker-panel button[aria-label="White"]')!.click());
    await choose('Standard', 'XC');
    expect(JSON.parse(host.querySelector('output')!.textContent!).wcaDiffStage).toBe('cross');
    await apply();
    expect(JSON.parse(host.querySelector('output')!.textContent!)).toMatchObject({ wcaDiffColors: 'W', wcaDiffStage: 'xcross' });
    await open();
    await choose('Scramble length');
    expect(document.querySelector('select[aria-label="Stage"]')).toBeNull();
    const min = document.querySelector<HTMLInputElement>('input[aria-label="Scramble length range — min"]')!;
    await act(async () => setRangeValue(min, '19'));
    await apply();
    expect(JSON.parse(host.querySelector('output')!.textContent!).wcaDiffSteps).toEqual([19, 20]);
  });

  it('explains an unindexed competition inside the dialog without changing settings', async () => {
    const onChange = vi.fn();
    await act(async () => root.render(createElement(TimerWcaDifficultyConfig, {
      adapter: adapter(false), language: 'en', labels, onChange,
      settings: { ...DEFAULT_TIMER_WCA_SOURCE_SETTINGS, wcaComp: 'Unindexed2026', wcaCompName: 'Unindexed', wcaDifficultyOn: true, wcaDiffSteps: [4, 5, 6] },
      wcaEventId: '333',
    })));
    onChange.mockClear();
    await open();
    expect(document.querySelector('[role="status"]')?.textContent).toBe('This competition is not indexed.');
    expect(document.querySelector<HTMLButtonElement>('[data-primary]')!.disabled).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
    const method = document.querySelector<HTMLButtonElement>('.pp-trigger')!;
    expect(method.disabled).toBe(false);
    await choose('Standard');
    expect(document.querySelector<HTMLButtonElement>('.pp-cascade-options button')!.disabled).toBe(true);
    await act(async () => method.click());
    expect(document.querySelector('input[aria-label="Difficulty range — min"]')).toBeNull();
    await choose('Scramble length');
    expect(document.querySelector('[role="status"]')).toBeNull();
    expect(document.querySelector('input[aria-label="Scramble length range — min"]')).not.toBeNull();
    expect(document.querySelector<HTMLButtonElement>('[data-primary]')!.disabled).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
    await apply();
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ wcaDifficultyOn: true, wcaDiffVariant: 'length' }));
  });

  it('discards pending edits on close and unmount; applies only an explicit clear', async () => {
    await act(async () => root.render(createElement(Harness, { sourceAdapter: adapter() })));
    const before = host.querySelector('output')!.textContent;
    await open();
    await act(async () => setRangeValue(document.querySelector<HTMLInputElement>('input[aria-label="Difficulty range — max"]')!, '7'));
    await act(async () => document.querySelector<HTMLButtonElement>('button[aria-label="Close"]')!.click());
    expect(host.querySelector('output')!.textContent).toBe(before);
    await open();
    expect(document.querySelector<HTMLInputElement>('input[aria-label="Difficulty range — max"]')!.value).toBe('6');
    await act(async () => document.querySelector<HTMLButtonElement>('.timer-difficulty-actions button')!.click());
    expect(JSON.parse(host.querySelector('output')!.textContent!).wcaDifficultyOn).toBe(false);
    const onChange = vi.fn();
    await act(async () => root.render(createElement(TimerWcaDifficultyConfig, {
      adapter: adapter(), language: 'en', labels, onChange,
      settings: { ...DEFAULT_TIMER_WCA_SOURCE_SETTINGS, wcaScrambleMode: 'date', wcaDifficultyOn: true, wcaDiffSteps: [4, 5, 6] }, wcaEventId: '333',
    })));
    onChange.mockClear();
    await open();
    await act(async () => setRangeValue(document.querySelector<HTMLInputElement>('input[aria-label="Difficulty range — max"]')!, '7'));
    await act(async () => root.unmount());
    expect(onChange).not.toHaveBeenCalled();
    root = createRoot(host);
  });
});
