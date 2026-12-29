// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import RecognizeTrainer from '@cuberoot/timer-ui/practice/RecognizeTrainer';
import { resetRecognitionProfile, sessionStoreFor } from '@cuberoot/timer-ui/practice/session-store';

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
