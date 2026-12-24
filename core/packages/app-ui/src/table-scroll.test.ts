// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { URL as NodeURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

it('locks one touch axis until release and keeps native scrolling for vertical and multi-touch gestures', () => {
  const script = readFileSync(new NodeURL('./embedded-layout.table-scroll.js', import.meta.url), 'utf8');
  const context = { document, window, TouchEvent, getComputedStyle };
  // A newly installed shell and the website may both load this script.
  for (let i = 0; i < 2; i++) runInNewContext(script, context);
  const host = document.createElement('div');
  host.className = 'sticky-scroll-mobile';
  host.style.overflowX = 'auto';
  Object.defineProperties(host, { clientWidth: { value: 786 }, scrollWidth: { value: 1016 } });
  const table = document.createElement('table');
  host.append(table);
  document.body.append(host);
  const touch = (type: string, x: number, y: number, count = 1) => {
    const event = new Event(type, { bubbles: true, cancelable: true });
    const touches = Array(count).fill({ clientX: x, clientY: y });
    Object.defineProperty(event, 'touches', { value: touches });
    table.dispatchEvent(event);
    return event.defaultPrevented;
  };
  host.scrollLeft = 50;
  touch('touchstart', 668, 842);
  expect(touch('touchmove', 664, 840)).toBe(false);
  expect(touch('touchmove', 594, 516)).toBe(false);
  expect(touch('touchmove', 110, 520)).toBe(false);
  expect(host.scrollLeft).toBe(50);
  touch('touchend', 0, 0, 0);
  touch('touchstart', 450, 300);
  expect(touch('touchmove', 340, 325)).toBe(true);
  expect(host.scrollLeft).toBe(160);
  expect(touch('touchmove', 340, 580)).toBe(true);
  expect(host.scrollLeft).toBe(160);
  touch('touchstart', 340, 580, 2);
  expect(touch('touchmove', 240, 580, 2)).toBe(false);
  expect(host.scrollLeft).toBe(160);
  host.remove();
});
