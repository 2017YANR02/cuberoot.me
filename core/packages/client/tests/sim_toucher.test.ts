// @vitest-environment jsdom

import { describe, expect, it, vi } from 'vitest';
import Toucher from '@/app/[lang]/sim/Toucher';

describe('sim touch completion', () => {
  it('keeps canvas focus in DOM order and only cancels touches on the canvas', () => {
    const canvas = document.createElement('canvas');
    const toucher = new Toucher();
    const call = vi.fn();
    const touch = () => new TouchEvent('touchstart', {
      bubbles: true, cancelable: true, changedTouches: [{ identifier: 1, clientX: 0, clientY: 0 } as Touch],
    });
    toucher.init(canvas, call);
    try {
      expect(document.body.dispatchEvent(touch())).toBe(true);
      expect(canvas.dispatchEvent(touch())).toBe(false);
      expect(canvas.tabIndex).toBe(0);
      expect(call).toHaveBeenCalledTimes(1);
    } finally { toucher.destroy(); }
    expect(canvas.dispatchEvent(touch())).toBe(true);
  });

  it.each([true, false])('releases a touch with cancelable=%s without rejecting the gesture', cancelable => {
    const toucher = new Toucher();
    const dom = { focus: vi.fn(), getBoundingClientRect: () => ({ left: 10, top: 20 }) };
    toucher.dom = dom as unknown as HTMLElement;
    toucher.callback = vi.fn();
    const touch = { identifier: 1, clientX: 30, clientY: 50 };
    toucher.target = toucher.dom;
    toucher.last = touch as Touch;
    const preventDefault = vi.fn();
    toucher.touch({ type: 'touchend', changedTouches: [touch], cancelable, preventDefault } as unknown as TouchEvent);
    expect(toucher.callback).toHaveBeenCalledWith(expect.objectContaining({ type: 'touchend', x: 20, y: 30 }));
    expect(toucher.target).toBeNull();
    expect(preventDefault).toHaveBeenCalledTimes(cancelable ? 1 : 0);
  });
});
