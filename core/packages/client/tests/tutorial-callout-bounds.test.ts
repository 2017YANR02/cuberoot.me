// @vitest-environment jsdom
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import TutorialCubeCallout from '@/app/[lang]/tutorial/components/TutorialCubeCallout';
import { calloutTipOffset } from '@/app/[lang]/tutorial/components/tutorial-callout-position';

it.each([[474, 416], [320, 210], [410, 128]])('keeps fallback and dragged callouts inside a %i × %i canvas', async (width, height) => {
  vi.stubGlobal('React', React);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  const canvas = document.createElement('div');
  canvas.className = 'sim-stage';
  document.body.append(canvas);
  const frame = new DOMRect(0, 0, width, height);
  vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(width);
  vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(height);
  vi.spyOn(window.HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(canvas);
  let bubbleSize = { width: 176, height: 44 };
  vi.spyOn(window.HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return this === canvas ? frame : new DOMRect(0, 0, bubbleSize.width, bubbleSize.height);
  });
  const root = createRoot(canvas);

  try {
    for (const point of [undefined, { x: .99, y: .99 }]) {
      await React.act(async () => {
        root.render(React.createElement(TutorialCubeCallout, {
          children: '这次组合在了斜对角', keepInsideCanvas: true, fixedPosition: point, paneRef: { current: canvas },
        }));
      });
      const overlay = canvas.querySelector<HTMLDivElement>('.tutorial-cube-callout')!;
      expect(overlay.dataset.placement).toBe(point ? 'below' : 'above');
      expect(parseFloat(overlay.style.left)).toBeGreaterThanOrEqual(8);
      expect(parseFloat(overlay.style.left) + 176).toBeLessThanOrEqual(width - 8);
      expect(parseFloat(overlay.style.top)).toBeGreaterThanOrEqual(8);
      expect(parseFloat(overlay.style.top) + 44).toBeLessThanOrEqual(height - 8);
    }
    for (const tail of ['top', 'bottom', 'left', 'right'] as const) {
      for (const size of [{ width: 72, height: 26 }, { width: 120, height: 44 }]) {
        bubbleSize = size;
        await React.act(async () => root.render(React.createElement(TutorialCubeCallout, {
          children: '气泡尖角定位', keepInsideCanvas: true, fixedPosition: { x: .5, y: .5, tail }, paneRef: { current: canvas },
        })));
        const overlay = canvas.querySelector<HTMLDivElement>('.tutorial-cube-callout')!;
        const offset = calloutTipOffset(tail, size.width, size.height);
        expect(overlay.querySelector('.chat-bubble')?.getAttribute('data-tail')).toBe(tail);
        expect(parseFloat(overlay.style.left) + offset.x).toBeCloseTo(width / 2);
        expect(parseFloat(overlay.style.top) + offset.y).toBeCloseTo(height / 2);
      }
    }
  } finally {
    await React.act(async () => root.unmount());
    canvas.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});

