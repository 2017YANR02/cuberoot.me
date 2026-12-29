// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { allowsVideoShortcut, frameShortcutKey } from '@/app/[lang]/frame-count/frame-shortcuts';

function key(value: string, init: KeyboardEventInit = {}, target = document.body) {
  const event = new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

afterEach(() => { document.body.replaceChildren(); });

it.each(['c', '+', '=', 'l', 'ArrowLeft', 'ArrowRight', 'm', 'd', ' '])('leaves browser modifiers and composition untouched for %s', value => {
  for (const init of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }, { isComposing: true }]) {
    const event = key(value, init);
    expect(frameShortcutKey(event, false)).toBeUndefined();
    expect(allowsVideoShortcut(event, true)).toBe(false);
  }
  const used = key(value);
  used.preventDefault();
  expect(frameShortcutKey(used, false)).toBeUndefined();
});

it.each(['<dialog open>', '<div role="menu">', '<div role="dialog">', '<div class="fc-export-menu">'])(
  'blocks shortcuts even with focus outside %s', html => {
    document.body.innerHTML = html;
    expect(frameShortcutKey(key('m'), false)).toBeUndefined();
    expect(frameShortcutKey(key('d'), true)).toBeUndefined();
    expect(allowsVideoShortcut(key('z', { metaKey: true }), true)).toBe(false);
    expect(allowsVideoShortcut(new WheelEvent('wheel', { shiftKey: true }))).toBe(false);
    document.body.firstElementChild!.setAttribute('hidden', '');
    expect(frameShortcutKey(key('m'), false)).toBe('m');
  }
);

it('shares only playback and stepping with cuts and reserves undo for cut history', () => {
  for (const value of ['m', '+', '=', 'c', 'l', 'ArrowLeft', 'ArrowDown', 'i', 's']) {
    expect(frameShortcutKey(key(value), true)).toBeUndefined();
  }
  expect(frameShortcutKey(key('K'), true)).toBe('k');
  expect(frameShortcutKey(key('。'), true)).toBe('.');
  expect(allowsVideoShortcut(key('z', { ctrlKey: true }))).toBe(false);
  expect(allowsVideoShortcut(key('z', { ctrlKey: true, shiftKey: true }), true)).toBe(true);
  expect(allowsVideoShortcut(new WheelEvent('wheel', { shiftKey: true, ctrlKey: true }))).toBe(false);
});

it('respects editable controls, slider navigation and focused buttons', () => {
  const input = document.createElement('input');
  expect(frameShortcutKey(key('m', {}, input), false)).toBeUndefined();
  input.type = 'range';
  expect(frameShortcutKey(key('ArrowLeft', {}, input), false)).toBeUndefined();
  expect(frameShortcutKey(key('m', {}, input), false)).toBe('m');
  expect(frameShortcutKey(key(' ', {}, document.createElement('button')), false)).toBeUndefined();
  expect(frameShortcutKey(key('ArrowRight', { shiftKey: true }), false)).toBe('arrowright');
});
