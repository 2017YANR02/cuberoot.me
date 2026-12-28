// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Sq1AlgorithmTrainer from '@/components/Sq1AlgorithmTrainer';
import { Sq1ParityGame, Sq1ShapeTrainer } from '@/components/Sq1PracticeTools';

const { generate, record } = vi.hoisted(() => ({
  generate: vi.fn(async () => ({ top: 'Square', bottom: 'Square', parity: 'odd', scramble: '(1,0)/' })),
  record: vi.fn(),
}));
vi.mock('@cuberoot/shared/alg', () => ({
  loadAlg: async () => ({ cases: [{ name: 'Square / Square (Odd)', algs: [] }] }),
}));
vi.mock('@/lib/sq1-tools', async original => ({
  ...await original<typeof import('@/lib/sq1-tools')>(), generateSq1ShapeScramble: generate,
}));
vi.mock('@/hooks/useTrainingStats', () => ({ useTrainingStats: () => ({ record }) }));
vi.mock('@/components/TrainingStatsPanel', () => ({ default: () => null, TrainingSelfPractice: () => null, TrainingSelfCheck: () => null }));
vi.mock('@/components/TrainingSettings', () => ({ SettingsPopover: () => null }));
vi.mock('@/components/CaseThumb', () => ({ CaseThumb: () => null }));
vi.mock('@/components/BoolToggle', () => ({ default: () => null }));
vi.mock('@/components/StartupStatus', () => ({ ClientLoadStatus: () => null }));
vi.mock('@/components/AppLink', () => ({ default: 'a' }));
vi.mock('@/components/ListSelect', () => ({ ListSelect: () => null }));
vi.mock('@/components/Sq1StateSvg', () => ({ Sq1StateSvg: () => null }));
vi.mock('@/components/MoreToggle', () => ({ default: 'summary' }));
vi.mock('@/i18n/tr', () => ({ useLang: () => 'en', tr: ({ en }: { en: string }) => en }));

let root: ReturnType<typeof createRoot>;
let host: HTMLDivElement;
beforeEach(() => {
  vi.stubGlobal('React', React);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  localStorage.removeItem('sq1:algorithm-trainer:v1');
  localStorage.removeItem('sq1:shape-trainer');
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

async function press(key: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent('keydown', { key, code: key === ' ' ? 'Space' : key, cancelable: true, ...init });
  await act(async () => { window.dispatchEvent(event); });
  return event.defaultPrevented;
}

it('leaves browser history chords alone and scores each arrow press once', async () => {
  act(() => root.render(React.createElement(Sq1ParityGame)));
  for (const modifier of ['altKey', 'metaKey', 'ctrlKey', 'shiftKey']) {
    expect(await press('ArrowLeft', { [modifier]: true })).toBe(false);
  }
  expect(record).not.toHaveBeenCalled();
  expect(await press('ArrowRight')).toBe(true);
  await press('ArrowRight', { repeat: true });
  expect(record).toHaveBeenCalledTimes(1);
});

it('ignores held exclusions and reveals the current case by Space or button during inspection', async () => {
  localStorage.setItem('sq1:shape-trainer', JSON.stringify({ inspection: true }));
  await act(async () => root.render(React.createElement(React.StrictMode, null, React.createElement(Sq1ShapeTrainer))));
  await press(' ');
  await press(' ', { repeat: true, shiftKey: true });
  await press(' ', { repeat: true });
  expect(host.textContent).toContain('Show answer now');
  await press(' ');
  expect(host.querySelector('h2')?.textContent).toContain('Square / Square');
  expect(generate).toHaveBeenCalledTimes(1);
  await press(' ');
  const reveal = [...host.querySelectorAll('button')].find(b => b.textContent === 'Show answer now');
  act(() => reveal!.click());
  expect(host.querySelector('h2')?.textContent).toContain('Square / Square');
  expect(generate).toHaveBeenCalledTimes(2);
  await press(' ', { shiftKey: true });
  expect(host.textContent).toContain('No shape pairs match');
});

it('keeps the SQ1 algorithm round when Space belongs to a summary, link or shortcut', () => {
  document.body.append(host);
  localStorage.setItem('sq1:algorithm-trainer:v1', JSON.stringify({ selectedIds: ['permute-last-layer:even:3'] }));
  act(() => root.render(React.createElement(Sq1AlgorithmTrainer)));
  const link = host.querySelector('a')!;
  const initial = link.href;
  expect(initial).toContain('?alg=');
  // Clear the pool so an unintended new round deterministically removes the current scramble.
  act(() => [...host.querySelectorAll('button')].find(button => button.textContent === 'None')!.click());
  function space(target: HTMLElement, options: KeyboardEventInit = {}) {
    target.focus();
    const event = new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true, cancelable: true, ...options });
    act(() => { target.dispatchEvent(event); });
    return event.defaultPrevented;
  }
  expect(space(host.querySelector('summary')!)).toBe(false);
  expect(space(link)).toBe(false);
  link.blur();
  for (const key of ['ctrlKey', 'altKey', 'shiftKey', 'metaKey', 'repeat', 'isComposing']) {
    expect(space(document.body, { [key]: true })).toBe(false);
  }
  expect(link.href).toBe(initial);
  expect(space(document.body)).toBe(true);
  expect(link.href).not.toContain('?alg=');
});
