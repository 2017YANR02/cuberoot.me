// @vitest-environment jsdom

import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  DEFAULT_TIMER_WCA_SOURCE_SETTINGS,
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
  const choose = async (stage: string) => {
    await act(async () => document.querySelector<HTMLButtonElement>('.timer-difficulty-dialog .compact-select-trigger')!.click());
    const options = [...document.querySelectorAll<HTMLButtonElement>('button[role="option"]')];
    expect(options.map(button => button.textContent)).toEqual(['Cross', 'XC', 'XXC', 'XXXC', 'XXXXC']);
    await act(async () => options.find(button => button.textContent === stage)!.click());
  };
  const apply = async () => {
    await act(async () => document.querySelector<HTMLButtonElement>('.timer-difficulty-actions [data-primary]')!.click());
  };

  it('sends flat stages and the same levels to UIKit', async () => {
    const expected = ['cross', 'xcross', 'xxcross', 'xxxcross', 'xxxxcross'].map((id, index) =>
      ({ id, label: ['Cross', 'XC', 'XXC', 'XXXC', 'XXXXC'][index] }));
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
      expect(payload.rows[0].fields.find(field => field.id === 'stage')?.options).toEqual(expected);
      expect(payload.rows[1]).toMatchObject({ kind: 'levels', value: 'medium',
        options: [{ id: 'easy' }, { id: 'medium' }, { id: 'hard' }] });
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

  const hard = async () => {
    await act(async () => [...document.querySelectorAll<HTMLButtonElement>('.timer-difficulty-levels button')].at(-1)!.click());
  };

  it('previews and applies the same tier even without indexed bounds for the stage', async () => {
    const prepareRandom = vi.fn(() => vi.fn());
    await act(async () => root.render(createElement(Harness, { sourceAdapter: { ...adapter(), prepareRandom } })));
    await open();
    await choose('XXXC');
    await hard();
    expect(host.querySelector('output')!.textContent).toContain('"wcaDiffStage":"cross"');
    expect(prepareRandom).toHaveBeenLastCalledWith(expect.stringContaining('stage=xxxcross'));
    await apply();
    expect(JSON.parse(host.querySelector('output')!.textContent!)).toMatchObject({
      wcaDiffVariant: 'std', wcaDiffStage: 'xxxcross', wcaDiffColors: 'WY', wcaDiffSteps: [12,13,14,15,16,17,18,19,20],
    });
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
    expect(document.querySelector('.timer-difficulty-levels')).toBeNull();
    await apply();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('discards pending edits on close and unmount; applies only an explicit clear', async () => {
    await act(async () => root.render(createElement(Harness, { sourceAdapter: adapter() })));
    const before = host.querySelector('output')!.textContent;
    await open();
    await hard();
    await act(async () => document.querySelector<HTMLButtonElement>('button[aria-label="Close"]')!.click());
    expect(host.querySelector('output')!.textContent).toBe(before);
    await open();
    expect(document.querySelector('.timer-difficulty-levels')).not.toBeNull();
    await act(async () => document.querySelector<HTMLButtonElement>('.timer-difficulty-actions button')!.click());
    expect(JSON.parse(host.querySelector('output')!.textContent!).wcaDifficultyOn).toBe(false);
    const onChange = vi.fn();
    await act(async () => root.render(createElement(TimerWcaDifficultyConfig, {
      adapter: adapter(), language: 'en', labels, onChange,
      settings: { ...DEFAULT_TIMER_WCA_SOURCE_SETTINGS, wcaScrambleMode: 'date', wcaDifficultyOn: true, wcaDiffSteps: [4, 5, 6] }, wcaEventId: '333',
    })));
    onChange.mockClear();
    await open();
    await hard();
    await act(async () => root.unmount());
    expect(onChange).not.toHaveBeenCalled();
    root = createRoot(host);
  });
});
