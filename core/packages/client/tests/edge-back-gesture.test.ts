// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { installEdgeBackGesture } from '@/lib/edge-back-gesture';
import { readEntryNavigationBack } from '@/lib/entry-navigation';

vi.mock('@/lib/entry-navigation', () => ({ readEntryNavigationBack: vi.fn() }));

let dispose: () => void;
beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  vi.stubGlobal('CSS', { supports: () => true });
  vi.mocked(readEntryNavigationBack).mockReturnValue('/tutorial');
  vi.spyOn(history, 'back').mockImplementation(() => {});
  dispose = installEdgeBackGesture();
});
afterEach(() => { dispose(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

function touch(type: string, x: number, y = 100, cancelable = true) {
  const point = { clientX: x, clientY: y };
  const event = new Event(type, { bubbles: true, cancelable });
  Object.defineProperties(event, {
    touches: { value: type === 'touchstart' || type === 'touchmove' ? [point] : [] },
    changedTouches: { value: [point] },
  });
  document.body.dispatchEvent(event);
  return event;
}

it('returns once after claiming a complete horizontal drag', () => {
  touch('touchstart', 3);
  expect(touch('touchmove', 40).defaultPrevented).toBe(true);
  touch('touchend', 200);
  touch('touchend', 200);
  expect(history.back).toHaveBeenCalledTimes(1);
});

it('leaves cancelled, retracted, vertical and browser-owned gestures alone', () => {
  touch('touchstart', 3); touch('touchmove', 40); touch('touchcancel', 50); touch('touchend', 180);
  touch('touchstart', 3); touch('touchmove', 180); touch('touchend', 110);
  touch('touchstart', 3); touch('touchmove', 12, 200); touch('touchend', 180);
  touch('touchstart', 3); touch('touchmove', 40, 100, false); touch('touchend', 180);
  expect(history.back).not.toHaveBeenCalled();
});

it('leaves content swipes and direct entries to the browser', () => {
  touch('touchstart', 80); touch('touchmove', 180); touch('touchend', 220);
  vi.mocked(readEntryNavigationBack).mockReturnValue(null);
  touch('touchstart', 3); touch('touchmove', 180); touch('touchend', 220);
  expect(history.back).not.toHaveBeenCalled();
});
