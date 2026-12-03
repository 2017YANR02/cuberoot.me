// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { CameraRecordingFormat } from '@/app/[lang]/video-recon/CameraRecordingFormat';

vi.mock('@/hooks/useT', () => ({ useT: () => (_zh: string, en: string) => en }));

afterEach(() => vi.unstubAllGlobals());

it('keeps 4K selectable after the lens rejects 4K at 60 fps', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  let settings = { width: 3840, height: 2160, frameRate: 30 };
  const track = {
    getSettings: () => settings,
    getConstraints: () => ({}),
    getCapabilities: () => ({ frameRate: { min: 24, max: 60 } }),
    async applyConstraints(c: { height?: { exact: number }; width?: { exact: number }; frameRate?: { ideal?: number; exact?: number } }) {
      if (!c.height || !c.width) return;
      const height = c.height.exact;
      const rate = c.frameRate?.exact ?? c.frameRate?.ideal ?? 30;
      settings = { width: c.width.exact, height, frameRate: height === 2160 ? Math.min(30, rate) : rate };
    },
  } as unknown as MediaStreamTrack;
  const host = document.createElement('div');
  const root = createRoot(host);
  const button = (text: string) => [...host.querySelectorAll('button')].find(b => b.textContent === text)!;
  try {
    await act(async () => root.render(createElement(CameraRecordingFormat, { track, disabled: false, onChanging: () => {} })));
    await act(async () => host.querySelector<HTMLButtonElement>('button[aria-label="Format"]')!.click());
    await act(async () => button('60').click());
    expect(button('60')).toBeUndefined();
    await act(async () => button('HD').click());
    await act(async () => button('60').click());
    expect(settings.frameRate).toBe(60);
    expect(button('4K').disabled).toBe(false);
    await act(async () => button('4K').click());
    expect(settings).toEqual({ width: 3840, height: 2160, frameRate: 30 });
  } finally { await act(async () => root.unmount()); }
});

it('shows separate resolution and frame rate rows on Apple and keeps the sheet open when a rate changes', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  const platform = vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel');
  let settings = { width: 1920, height: 1080, frameRate: 30 };
  const track = {
    getSettings: () => settings,
    getConstraints: () => ({}),
    getCapabilities: () => ({ width: { max: 1920 }, height: { max: 1080 }, frameRate: { min: 24, max: 30 } }),
    async applyConstraints(c: { height: { exact: number }; width: { exact: number }; frameRate: { exact: number } }) {
      settings = { width: c.width.exact, height: c.height.exact, frameRate: c.frameRate.exact };
    },
  } as unknown as MediaStreamTrack;
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(CameraRecordingFormat, { track, disabled: false, onChanging: () => {} })));
    await act(async () => host.querySelector<HTMLButtonElement>('button[aria-label="Format"]')!.click());
    const dialog = host.querySelector('[role="dialog"]')!;
    const options = (name: string) => [...dialog.querySelectorAll<HTMLButtonElement>(`[role="group"][aria-label="${name}"] button`)];
    expect(options('Resolution').map(b => b.textContent)).toEqual(['HD']);
    expect(options('Frame rate').map(b => b.textContent)).toEqual(['24', '30']);
    await act(async () => options('Frame rate')[0].click());
    expect(settings).toEqual({ width: 1920, height: 1080, frameRate: 24 });
    expect(host.querySelector('[role="dialog"]')).toBe(dialog);
    expect(options('Frame rate')[0].getAttribute('aria-pressed')).toBe('true');
    await act(async () => host.querySelector<HTMLButtonElement>('button[aria-label="Close format"]')!.click());
    expect(host.querySelector('[role="dialog"]')).toBeNull();
  } finally {
    platform.mockRestore();
    await act(async () => root.unmount());
  }
});
