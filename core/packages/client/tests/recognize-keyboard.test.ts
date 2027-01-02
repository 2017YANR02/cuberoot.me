// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import * as roomApi from '@cuberoot/timer-ui/practice/trainer-room-api';
import RecognizeTrainer from '@cuberoot/timer-ui/practice/RecognizeTrainer';
import { resetRecognitionProfile, sessionStoreFor } from '@cuberoot/timer-ui/practice/session-store';

vi.mock('@cuberoot/timer-ui/practice/trainer-room-api', () => ({
  createRoom: vi.fn(), getRoom: vi.fn(), claimRoomBatch: vi.fn(), nextRoundRoom: vi.fn(),
}));

vi.mock('@cuberoot/timer-ui/practice/PracticeHost', () => ({
  useTrainingHost: () => null, usePracticeActive: () => true,
  default: () => null, ClientLoadStatus: () => null, VisualCube: () => null,
}));

let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  localStorage.clear();
  resetRecognitionProfile();
  root = createRoot(document.body.appendChild(document.createElement('div')));
});
afterEach(() => {
  act(() => root.unmount());
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

function mount(algSetId: 'oll' | 'pll') {
  act(() => root.render(createElement(RecognizeTrainer, { algSetId })));
  return sessionStoreFor(algSetId).getState;
}

function press(key: string, modifiers: KeyboardEventInit = {}) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...modifiers });
  act(() => { document.activeElement!.dispatchEvent(event); });
  return event.defaultPrevented;
}

it.each(['?', 'S'])('accepts shifted help key %s only during play', key => {
  const state = mount('pll');
  expect(press(key, { shiftKey: true })).toBe(false);
  press(' ');
  expect(press(key, { shiftKey: true })).toBe(true);
  expect(state().mistake).toBe('-');
});

it('accepts uppercase PLL prefix and suffix without stealing browser shortcuts', () => {
  const state = mount('pll');
  press(' ');
  expect(press('G', { ctrlKey: true, shiftKey: true })).toBe(false);
  expect(press('G', { shiftKey: true })).toBe(true);
  expect(press('A', { shiftKey: true })).toBe(true);
  expect(state().results[0].mistake || state().results[0].pllCase.name).toBe('Ga');
});

it.each(['pll', 'oll'] as const)('ignores prefixes while paused and resumes %s with Space', set => {
  const state = mount(set);
  press(' ');
  press('Escape');
  expect(press(set === 'pll' ? 'g' : '1')).toBe(false);
  press(' ');
  expect(state().gameState).toBe('playing');
  expect(state().results).toHaveLength(0);
});

it('uses Enter on the focused key only until the player types an OLL number', () => {
  const state = mount('oll');
  press(' ');
  const n = Number(state().currentCase()!.name.slice(4));
  const button = document.querySelectorAll<HTMLButtonElement>('.kbd-btn')[n - 1];
  button.focus();
  expect(press('Enter')).toBe(false);
  act(() => button.click());
  expect(document.activeElement).toBe(button);
  const next = n === 1 ? '2' : '1';
  press(next);
  expect(document.activeElement).not.toBe(button);
  expect(press('Enter')).toBe(true);
  expect(state().results).toHaveLength(2);
  expect(state().results[0].mistake || state().results[0].pllCase.name).toBe('OLL ' + next);
});

it('keeps claiming recognition questions until the room finishes and preserves the solo queue', async () => {
  const state = mount('oll');
  act(() => { state().setSelectedKeys(['OLL 1/', 'OLL 2/']); });
  const solo = state().queue;
  const info = { code: '0456', puzzle: 'recognition', set: 'oll', order: 'shuffle' as const, round: 1, total: 2 };
  vi.mocked(roomApi.createRoom).mockResolvedValueOnce(info);
  vi.mocked(roomApi.claimRoomBatch)
    .mockResolvedValueOnce({ kind: 'cases', round: 1, total: 2, cases: [{ index: 0, caseKey: 'OLL 1/' }] })
    .mockResolvedValueOnce({ kind: 'cases', round: 1, total: 2, cases: [{ index: 1, caseKey: 'OLL 2/' }] })
    .mockResolvedValueOnce({ kind: 'done', round: 1, total: 2 });
  await act(async () => document.querySelector<HTMLButtonElement>('.trainer-room-row button')!.click());
  expect(roomApi.createRoom).toHaveBeenCalledWith('recognition', 'oll', 'shuffle', expect.arrayContaining(['OLL 1/', 'OLL 2/']));
  expect(document.querySelector('.trainer-room-badge-code')?.textContent).toContain('0456');
  press(' ');
  for (const n of [1, 2]) {
    await act(async () => document.querySelectorAll<HTMLButtonElement>('.kbd-btn')[n - 1].click());
  }
  expect(roomApi.claimRoomBatch).toHaveBeenCalledTimes(3);
  expect(document.querySelector('.training-page h2')?.textContent).toMatch(/训练完成|Training complete/);
  await act(async () => document.querySelector<HTMLButtonElement>('.trainer-room-row .is-ghost')!.click());
  expect(state().queue).toBe(solo);
  expect(state().results).toHaveLength(0);
});

it('rejects a different recognition bank before claiming, then joins the matching room by code', async () => {
  mount('pll');
  const input = document.querySelector<HTMLInputElement>('.trainer-room-row input')!;
  const enter = (code: string) => act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, code);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const info = { puzzle: 'recognition', order: 'shuffle' as const, round: 1, total: 1, done: false, claimed: 0 };
  vi.mocked(roomApi.getRoom)
    .mockResolvedValueOnce({ ...info, code: '0001', set: 'oll' })
    .mockResolvedValueOnce({ ...info, code: '0002', set: 'pll' });
  vi.mocked(roomApi.claimRoomBatch).mockClear().mockResolvedValueOnce({
    kind: 'cases', round: 1, total: 1, cases: [{ index: 0, caseKey: 'Aa/' }],
  });
  await enter('0001');
  expect(roomApi.claimRoomBatch).not.toHaveBeenCalled();
  expect(document.querySelector('.trainer-room-err')).toBeTruthy();
  await enter('0002');
  expect(roomApi.claimRoomBatch).toHaveBeenCalledWith('0002', 1, 3);
  expect(document.querySelector('.trainer-room-badge-code')?.textContent).toContain('0002');
});
