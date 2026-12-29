// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { applyScramble } from '@cuberoot/shared/timer/reconstruct/state';
import CrossTrainingClient from '@/app/[lang]/alg/3x3/cross/CrossTrainingClient';
import { getTrainingStatsSnapshot } from '@/lib/training-stats';

const smart = vi.hoisted(() => ({
  onMove: (_move: string, _timestamp: number) => {},
  hijackTo: vi.fn(() => true),
  clearHijack: vi.fn(),
  cancel: vi.fn(),
  schedule: vi.fn(),
}));
vi.mock('@/lib/bluetooth', () => ({
  useBluetoothCube: ({ onMove }: Pick<typeof smart, 'onMove'>) => {
    smart.onMove = onMove;
    return { ...smart, status: { connected: true }, getFaces: () => applyScramble(3, '') };
  },
}));
vi.mock('@/app/[lang]/alg/3x3/cross/_lib/stage-training-engine', () => ({
  generateStageQuestion: async () => ({
    scramble: 'R', scrambleLength: 1, optimal: 1, solution: "R'", face: 1, combo: '',
  }),
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'en' } }) }));
vi.mock('@/i18n/tr', () => ({ tr: ({ en }: { en: string }) => en }));
vi.mock('@/lib/training-host', () => ({ useTrainingQueryState: () => React.useState('cross') }));
vi.mock('@/components/PageHeading', () => ({ default: () => null }));
vi.mock('@/components/AppLink', () => ({ default: () => null }));
vi.mock('@/components/BoolToggle', () => ({ default: () => null }));
vi.mock('@/components/MoreToggle', () => ({ default: () => null }));
vi.mock('@/components/CuberReconPlayer', () => ({
  default: ({ alg }: { alg: string }) => React.createElement("div", { "data-alg": alg }),
}));
vi.mock('@/components/SubsetColorPicker/SubsetColorPicker', () => ({
  SubsetColorPicker: () => null,
  COLOR_NAME: Object.fromEntries([...('YWORGB')].map(en => [en, { en }])),
  useSubsetSelection: () => ({ subsetKey: 'W', selectedColors: ['W'] }),
}));
vi.mock('@/components/TrainingSettings', () => ({
  default: () => null, useTrainingAutoAdvance: () => smart,
}));

let root: Root;
let host: HTMLDivElement;
beforeEach(async () => {
  vi.stubGlobal('React', React);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  localStorage.clear();
  vi.clearAllMocks();
  host = document.createElement('div');
  root = createRoot(host);
  await act(async () => root.render(React.createElement(CrossTrainingClient)));
});
afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
});

const button = (label: string) => Array.from(host.querySelectorAll('button')).find(b => b.textContent === label)!;
const click = (label: string) => act(async () => button(label).click());
const choose = (value: string, index = 0) => act(async () => {
  const select = host.querySelectorAll('select')[index]!;
  select.value = value;
  select.dispatchEvent(new Event('change', { bubbles: true }));
});
const solve = () => act(() => smart.onMove("R'", 100));

it.each(['cross', 'xcross', 'xxcross', 'xxxcross'])('grades %s attempts independently when switching modes', async stage => {
  await choose(stage, 1);
  await click('Got it right');
  await choose('smart');
  expect(host.querySelector('.stage-training-feedback')).toBeNull();
  solve();
  solve();
  expect(host.querySelector('.stage-training-feedback')?.textContent).toContain('Optimal');
  await choose('plan');
  expect(button('Got it right').disabled).toBe(false);
  expect(host.querySelector('[data-alg]')?.getAttribute('data-alg')).toBe('');
  await click('Needs practice');
  expect(getTrainingStatsSnapshot()[`plan:${stage}`]).toMatchObject({ total: 2, correct: 1, wrong: 1 });
  expect(getTrainingStatsSnapshot()[`smart-virtual:${stage}`]).toMatchObject({ total: 1, correct: 1 });
});

it('can skip, review and re-arm a revealed question without grading the preview or dropping the retry', async () => {
  await choose('smart');
  await click('Reveal optimal answer');
  expect(host.querySelector('[data-alg]')?.getAttribute('data-alg')).toBeTruthy();
  solve();
  await click('Next question');
  await click('Previous question');
  solve();
  expect(getTrainingStatsSnapshot()['smart-virtual:cross']).toBeUndefined();
  smart.hijackTo.mockClear();
  await click('Reset attempt');
  expect(smart.hijackTo).toHaveBeenCalledOnce();
  solve();
  expect(getTrainingStatsSnapshot()['smart-virtual:cross']?.total).toBe(1);
  await click('Next question');
  await click('Next question');
  expect(getTrainingStatsSnapshot()['smart-virtual:cross']?.total).toBe(1);
});
