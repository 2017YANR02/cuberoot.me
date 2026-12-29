// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { OwnCameraPreview } from '@cuberoot/timer-ui/video/VideoTiles';

it('keeps camera controls usable without popovers and restores focus on close and Escape', async () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const toggleMic = vi.fn();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('CSS', { supports: () => false });
  try {
    await act(async () => root.render(createElement(OwnCameraPreview, {
      label: 'My camera', closeLabel: 'Close', video: createElement('video'),
      settings: createElement('button', { onClick: toggleMic }, 'Mute'),
    })));
    const trigger = host.querySelector('button')!;
    expect(trigger.hasAttribute('popovertarget')).toBe(false);
    const preview = () => document.getElementById(trigger.getAttribute('aria-controls')!);
    await act(async () => trigger.click());
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const close = preview()!.querySelector('button')!;
    expect(document.activeElement).toBe(close);
    await act(async () => preview()!.querySelectorAll('button')[1]!.click());
    expect(toggleMic).toHaveBeenCalledOnce();
    await act(async () => close.click());
    expect(preview()).toBeNull();
    expect(document.activeElement).toBe(trigger);

    await act(async () => trigger.click());
    await act(async () => {
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);

    await act(async () => trigger.click());
    await act(async () => { document.body.dispatchEvent(new Event('pointerdown', { bubbles: true })); });
    expect(preview()).toBeNull();
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
