// @vitest-environment jsdom

import {
  DEFAULT_TIMER_RANDOM_DIFFICULTY_SETTINGS,
  type TimerRandomDifficultySettings,
} from '@cuberoot/shared/timer';
import {
  TimerRandomDifficultyCaseBar,
  TimerRandomDifficultyConfig,
} from '@cuberoot/timer-ui';
import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

function ConfigHarness() {
  const [settings, setSettings] = useState<TimerRandomDifficultySettings>({
    ...DEFAULT_TIMER_RANDOM_DIFFICULTY_SETTINGS,
    genDiffOn: true,
  });
  return createElement('div', null,
    createElement(TimerRandomDifficultyConfig, {
      language: 'en', onWca: vi.fn(),
      onChange: (patch: Partial<TimerRandomDifficultySettings>) => (
        setSettings((current) => ({ ...current, ...patch }))
      ),
      settings,
    }),
    createElement('output', null, JSON.stringify(settings)),
  );
}

describe('shared random-difficulty timer UI', () => {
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

  it('drops the random draft and releases the timer when switching is disabled or the source unmounts', async () => {
    const onOpenChange = vi.fn();
    const props = { language: 'en' as const, onWca: vi.fn(), onChange: vi.fn(), settings: DEFAULT_TIMER_RANDOM_DIFFICULTY_SETTINGS, onOpenChange };
    await act(async () => root.render(createElement(TimerRandomDifficultyConfig, props)));
    await open();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    await act(async () => root.render(createElement(TimerRandomDifficultyConfig, { ...props, disabled: true })));
    expect(document.querySelector('.timer-difficulty-actions')).toBeNull();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    await act(async () => root.render(createElement(TimerRandomDifficultyConfig, props)));
    await open();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    await act(async () => root.render(null));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it('opens controls in a dialog and only persists them when applied', async () => {
    await act(async () => root.render(createElement(ConfigHarness)));
    expect(host.querySelector('select')).toBeNull();
    await open();
    expect(document.querySelector('.timer-room-overlay')).toBeNull();
    expect(document.body.style.overflow).not.toBe('hidden');
    expect(document.querySelector<HTMLElement>('[role="dialog"]')!.style.visibility).toBe('visible');
    expect(document.querySelector('select[aria-label="Generate by difficulty"]')).toBeNull();
    expect(document.querySelectorAll('.timer-difficulty-levels button')).toHaveLength(3);
    expect(document.querySelectorAll('input[type="range"]')).toHaveLength(0);
    await act(async () => document.querySelector<HTMLButtonElement>('.subset-picker-mode')!.click());
    const white = [...document.querySelectorAll<HTMLButtonElement>('.subset-swatch')]
      .find(button => button.getAttribute('aria-label') === 'White')!;
    await act(async () => white.click());
    await choose('XC');
    expect(document.querySelector('button[aria-label="F2L slot"]')).toBeNull();
    expect(JSON.parse(host.querySelector('output')!.textContent!).genDiffColors).toBe('WY');
    await apply();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(JSON.parse(host.querySelector('output')!.textContent!)).toMatchObject({ genDiffColors: 'W', genDiffStage: 'xcross', genDiffSteps: [7] });
  });

  it('disables the entry while a solve is running', async () => {
    const onChange = vi.fn();
    await act(async () => root.render(createElement(TimerRandomDifficultyConfig, {
      disabled: true, language: 'en', onChange, onWca: vi.fn(),
      settings: { ...DEFAULT_TIMER_RANDOM_DIFFICULTY_SETTINGS, genDiffOn: true, genDiffSteps: [4, 5, 6] },
    })));
    expect(host.querySelector<HTMLButtonElement>('.timer-difficulty-trigger')!.disabled).toBe(true);
    await open();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it('switches to indexed WCA scrambles only when the deep stage is confirmed', async () => {
    const onWca = vi.fn(), onChange = vi.fn();
    await act(async () => root.render(createElement(TimerRandomDifficultyConfig, {
      language: 'en', onWca, onChange, settings: DEFAULT_TIMER_RANDOM_DIFFICULTY_SETTINGS,
    })));
    await open();
    await choose('XXXXC');
    expect(onWca).not.toHaveBeenCalled();
    await apply();
    expect(onWca).toHaveBeenCalledWith(expect.objectContaining({
      wcaDiffColors: 'WY', wcaDiffStage: 'xxxxcross', wcaDiffSteps: [13],
    }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('cancels edits on Escape and can explicitly remove the difficulty filter', async () => {
    await act(async () => root.render(createElement(ConfigHarness)));
    const before = host.querySelector('output')!.textContent;
    await open();
    await choose('XC');
    await act(async () => document.querySelector('[role="dialog"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    expect(host.querySelector('output')!.textContent).toBe(before);
    await open();
    expect(document.querySelector('.timer-difficulty-dialog .compact-select-trigger')?.textContent).toBe('Cross');
    await act(async () => document.querySelector<HTMLButtonElement>('.timer-difficulty-actions button')!.click());
    expect(JSON.parse(host.querySelector('output')!.textContent!).genDiffOn).toBe(false);
  });

  it('drops a late answer when the displayed history occurrence changes', async () => {
    let resolveOld!: (value: { frame: string; notation: string }) => void;
    let oldSignal!: AbortSignal;
    const oldSolve = vi.fn((signal: AbortSignal) => new Promise<{ frame: string; notation: string }>((resolve) => {
      oldSignal = signal;
      resolveOld = resolve;
    }));
    const spec = { variant: 'std', stage: 'cross', colors: 'W', slot: 0, lo: 4, hi: 6 };
    await act(async () => root.render(createElement(TimerRandomDifficultyCaseBar, {
      depth: 5,
      language: 'en',
      occurrenceKey: 1,
      solve: oldSolve,
      spec,
    })));
    await act(async () => host.querySelector<HTMLButtonElement>('.trainer-case-reveal')!.click());
    expect(host.textContent).toContain('Solving');

    const currentSolve = vi.fn(async () => ({ frame: 'white', notation: "R U R'" }));
    await act(async () => root.render(createElement(TimerRandomDifficultyCaseBar, {
      depth: 6,
      language: 'en',
      occurrenceKey: 2,
      solve: currentSolve,
      spec,
    })));
    expect(oldSignal.aborted).toBe(true);
    await act(async () => resolveOld({ frame: 'old', notation: 'OLD' }));
    expect(host.textContent).not.toContain('OLD');

    await act(async () => host.querySelector<HTMLButtonElement>('.trainer-case-reveal')!.click());
    await vi.waitFor(() => expect(host.textContent).toContain("R U R'"));
    expect(currentSolve).toHaveBeenCalledTimes(1);
  });

  it('does not reveal an answer while the timer is running', async () => {
    const solve = vi.fn(async () => ({ frame: 'white', notation: "R U R'" }));
    await act(async () => root.render(createElement(TimerRandomDifficultyCaseBar, {
      depth: 5,
      disabled: true,
      language: 'en',
      occurrenceKey: 1,
      solve,
      spec: { variant: 'std', stage: 'cross', colors: 'W', slot: 0, lo: 4, hi: 6 },
    })));
    const answer = host.querySelector<HTMLButtonElement>('.trainer-case-reveal')!;
    expect(answer.disabled).toBe(true);
    await act(async () => answer.click());
    expect(solve).not.toHaveBeenCalled();
  });

  it('drops a late answer when the language changes', async () => {
    let resolveOld!: (value: { frame: string; notation: string }) => void;
    let oldSignal!: AbortSignal;
    const solve = vi.fn((signal: AbortSignal) => new Promise<{ frame: string; notation: string }>((resolve) => {
      oldSignal = signal;
      resolveOld = resolve;
    }));
    const spec = { variant: 'std', stage: 'cross', colors: 'W', slot: 0, lo: 4, hi: 6 };
    await act(async () => root.render(createElement(TimerRandomDifficultyCaseBar, {
      depth: 5,
      language: 'en',
      occurrenceKey: 1,
      solve,
      spec,
    })));
    await act(async () => host.querySelector<HTMLButtonElement>('.trainer-case-reveal')!.click());
    await act(async () => root.render(createElement(TimerRandomDifficultyCaseBar, {
      depth: 5,
      language: 'zh',
      occurrenceKey: 1,
      solve,
      spec,
    })));
    expect(oldSignal.aborted).toBe(true);
    await act(async () => resolveOld({ frame: 'white', notation: 'OLD' }));
    expect(host.textContent).not.toContain('OLD');
    expect(host.textContent).toContain('答案');
  });
});
