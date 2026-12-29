// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import PlaybackPanel from '@cuberoot/timer-ui/reconstruct/PlaybackPanel';

vi.mock('@cuberoot/timer-ui/SimCubeView', () => ({ default: () => null }));

it('scrubs continuously between moves, clamps across the twelve o’clock seam, and releases the drag', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(PlaybackPanel, {
      event: '333', scramble: 'R U', isZh: false, totalMs: 1000,
      moves: [{ m: "U'", ts: 300 }, { m: "R'", ts: 1000 }],
    })));
    const track = host.querySelector<SVGSVGElement>('.stl-track')!;
    track.getBoundingClientRect = () => ({ left: 100, top: 100, width: 200, height: 200 }) as DOMRect;
    track.setPointerCapture = vi.fn();
    track.releasePointerCapture = vi.fn();
    const pointer = async (type: string, fraction: number, id = 1) => act(async () => {
      const angle = (3 + fraction * 354) * Math.PI / 180;
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0,
        clientX: 200 + 90 * Math.sin(angle), clientY: 200 - 90 * Math.cos(angle) });
      Object.defineProperty(event, 'pointerId', { value: id });
      track.dispatchEvent(event);
    });
    const counter = () => host.querySelector('.reconstruct-playback-counter')?.textContent;
    await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Play"]')!.click());
    await pointer('pointerdown', .5);
    expect(host.querySelector('[aria-label="Play"]')).not.toBeNull();
    expect(counter()).toBe('0.50 / 1.00');
    await pointer('pointermove', .7);
    expect(counter()).toBe('0.70 / 1.00');
    expect(host.querySelector('.stl-cursor')!.getAttribute('transform')).toMatch(/^rotate\(25[01]/);
    await pointer('pointermove', .1, 2);
    expect(counter()).toBe('0.70 / 1.00');
    await pointer('pointermove', .04);
    await pointer('pointermove', .98);
    expect(counter()).toBe('0.00 / 1.00');
    await pointer('pointermove', .5);
    await pointer('pointermove', .97);
    await pointer('pointerup', .02);
    expect(counter()).toBe('1.00 / 1.00');
    await pointer('pointermove', .25);
    expect(counter()).toBe('1.00 / 1.00');
    await pointer('pointerdown', .5);
    await pointer('pointercancel', .5);
    await pointer('pointermove', .25);
    expect(counter()).toBe('0.50 / 1.00');
    await act(async () => track.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true })));
    expect(counter()).toBe('0.00 / 1.00');
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
