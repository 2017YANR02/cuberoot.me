// @vitest-environment jsdom

import React, { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import { isSpaceShortcut, useSpaceShortcut } from '@/hooks/useSpaceShortcut';
import { TrainingHostProvider } from '@/lib/training-host';

function keydown(target: Element, init: KeyboardEventInit): KeyboardEvent {
  const event = new KeyboardEvent('keydown', init);
  Object.defineProperty(event, 'target', { value: target });
  return event;
}

describe('space shortcut', () => {
  it('pauses next-question actions behind hosted menus without overriding answer gating', () => {
    vi.stubGlobal('React', React);
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const root = createRoot(document.createElement('div'));
    const next = vi.fn();
    function Trainer({ enabled }: { enabled?: boolean }) {
      useSpaceShortcut(next, enabled);
      return null;
    }
    const press = (inputBlocked: boolean, enabled?: boolean) => {
      act(() => root.render(createElement(TrainingHostProvider, {
        value: { inputBlocked, path: '/timer', params: {}, mapHref: href => href },
        children: createElement(Trainer, { enabled }),
      })));
      const event = new KeyboardEvent('keydown', { code: 'Space', cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    try {
      expect(press(true)).toBe(false);
      expect(press(false)).toBe(true);
      expect(press(true, true)).toBe(false);
      expect(press(false, false)).toBe(false);
      expect(press(false, true)).toBe(true);
      expect(next).toHaveBeenCalledTimes(2);
    } finally {
      act(() => root.unmount());
      vi.unstubAllGlobals();
    }
  });

  it('accepts one plain Space press outside controls only', () => {
    expect(isSpaceShortcut(keydown(document.body, { code: 'Space' }))).toBe(true);
    expect(isSpaceShortcut(keydown(document.body, { code: 'Space', repeat: true }))).toBe(false);
    expect(isSpaceShortcut(keydown(document.body, { code: 'Space', ctrlKey: true }))).toBe(false);
    expect(isSpaceShortcut(keydown(document.createElement('textarea'), { code: 'Space' }))).toBe(false);
    expect(isSpaceShortcut(keydown(document.createElement('button'), { code: 'Space' }))).toBe(false);
  });
});
