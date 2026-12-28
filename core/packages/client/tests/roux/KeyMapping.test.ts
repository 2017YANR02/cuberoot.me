// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { DefaultKeyMapping, LSEKeyMapping } from '@/lib/roux/KeyMapping';

it.each([new DefaultKeyMapping(), new LSEKeyMapping()])('only consumes mapped shortcuts outside controls and dialogs', mapping => {
  const dispatch = vi.fn();
  const press = (target: Element, key: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key, cancelable: true, ...init });
    target.dispatchEvent(event);
    mapping.handle(event, dispatch);
    return event.defaultPrevented;
  };
  const dialog = document.createElement('div');
  dialog.setAttribute('aria-modal', 'true');
  document.body.append(dialog);
  try {
    expect(press(document.body, ' ')).toBe(false);
    expect(press(document.body, '/')).toBe(false);
  } finally { dialog.remove(); }
  for (const tag of ['button', 'select', 'input', 'textarea']) {
    expect(press(document.createElement(tag), ' ')).toBe(false);
  }
  expect(press(document.body, 'ArrowLeft', { altKey: true })).toBe(false);
  expect(press(document.body, ' ', { repeat: true })).toBe(true);
  expect(dispatch).not.toHaveBeenCalled();
  for (const key of [' ', 'ArrowLeft', 'ArrowRight']) expect(press(document.body, key)).toBe(true);
  expect(dispatch.mock.calls.map(([action]) => action.content)).toEqual(['#space', '#left', '#right']);
});
