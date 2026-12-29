// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import AverageMode from '@/app/[lang]/calc/_components/average_mode/AverageMode';

vi.mock('@/hooks/useT', () => ({ useT: () => (_zh: string, en: string) => en }));

let host: HTMLElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

function show(event: string) {
  act(() => root.render(createElement(AverageMode, { event })));
}

function input(text: string, caret = text.length) {
  const ta = host.querySelector('textarea')!;
  const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;
  set.call(ta, text);
  ta.setSelectionRange(caret, caret);
  act(() => { ta.dispatchEvent(new InputEvent('input', { bubbles: true })); });
  return ta;
}

it('keeps failed attempts intact alongside scaled Fewest Moves singles and in the demo', () => {
  show('333fm');
  input('28\nDNF\nDNS');
  const singles = () => Array.from(host.querySelectorAll('tbody td:nth-child(2)'), td => td.textContent);
  expect(singles()).toEqual(['DNS', 'DNF', '28']);
  act(() => host.querySelector<HTMLButtonElement>('button[title="Load demo"]')!.click());
  expect(singles()).toEqual(['26', 'DNF', '29', '30', '27', '31', 'DNF', '28']);
});

it.each(['333mbf', '333mbo'])('never decodes ordinary times as %s scores', event => {
  show('333');
  input('12.34');
  show(event);
  expect(host.querySelector('[role=status]')?.textContent).toContain('Multi-Blind');
  expect(host.querySelector('textarea, table')).toBeNull();
  show('333');
  expect(host.querySelector('textarea')?.value).toBe('12.34\n');
});

it('advances on append but preserves backspace, edits on previous lines and explicit separators', () => {
  show('333');
  const ta = input('12.34');
  expect(ta.value).toBe('12.34\n');
  input('12.34');
  expect(ta.value).toBe('12.34');
  input('12.34\n11.22');
  expect(ta.value).toBe('12.34\n11.22\n');
  input('12.34\n11.22'); // Backspace before editing the first line.
  input('102.34\n11.22', 2);
  expect(ta.value).toBe('102.34\n11.22');
  expect(ta.selectionStart).toBe(2);
  act(() => { ta.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })); });
  expect(ta.value).toBe('10\n2.34\n11.22');
  expect(ta.selectionStart).toBe(3);
});
