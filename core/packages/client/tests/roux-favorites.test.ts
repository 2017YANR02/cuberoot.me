// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import FavListView from '@/app/[lang]/alg/_roux/_components/FavListView';
import { getInitialState } from '@/lib/roux/reducers/InitialState';

vi.mock('@/app/[lang]/alg/_roux/i18n', () => ({ useRT: () => ({ t: (s: string) => s }) }));

let host: HTMLDivElement;
let root: Root;
const dispatch = vi.fn();
const input = () => host.querySelector('textarea')!;
const click = (selector: string) => act(() => host.querySelector<HTMLButtonElement>(selector)!.click());
const open = () => click('button[aria-label="Add cases"]');
const save = () => click('.roux-modal-actions button:last-child');
const type = (value: string) => act(() => {
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(input(), value);
  input().dispatchEvent(new Event('input', { bubbles: true }));
});

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  dispatch.mockClear();
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  act(() => root.render(createElement(FavListView, { state: getInitialState('fbdr'), dispatch })));
  open();
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

it.each(['cancel', 'escape', 'close', 'backdrop', 'save'])('clears both draft and pending submission after %s', action => {
  type("fb, R U'");
  if (action === 'save') save();
  if (action === 'cancel') click('.roux-modal-actions button');
  if (action === 'close') click('.roux-modal-close');
  if (action === 'backdrop') click('[role=dialog]');
  if (action === 'escape') act(() => {
    input().dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }));
  });
  expect(input()).toBeNull();
  open();
  expect(input().value).toBe('');
  save();
  expect(dispatch).toHaveBeenCalledTimes(action === 'save' ? 1 : 0);
});

it.each(['bad', 'fb, ', 'unknown, R', 'fb, R ?', 'fb, XQ'])('retains the entire batch on an invalid line (%s) until corrected', invalid => {
  const draft = 'fb, R\n' + invalid;
  type(draft);
  save();
  expect(input().value).toBe(draft);
  expect(host.querySelector('[role=alert]')?.textContent).toContain('2');
  expect(dispatch).not.toHaveBeenCalled();
  type("fb, R\n\nss-front|ss-back, R2U'");
  expect(host.querySelector('[role=alert]')).toBeNull();
  save();
  expect(dispatch).toHaveBeenCalledWith({
    action: 'add', type: 'favList', content: [
      { mode: 'fbdr', solver: ['fb'], setup: 'R' },
      { mode: 'fbdr', solver: ['ss-front', 'ss-back'], setup: "R2U'" },
    ],
  });
});
