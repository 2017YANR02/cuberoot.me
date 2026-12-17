// @vitest-environment jsdom
// guard-registry: tracked at /dev/guards (app/[lang]/dev/guards/_guards.ts)
import { readFileSync } from 'node:fs';
import { dirname, join as joinPath } from 'node:path';
import { fileURLToPath } from 'node:url';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MeetPreJoin } from '@/app/[lang]/meet/MeetDevices';

const media = vi.hoisted(() => ({ mic: vi.fn(), camera: vi.fn(), supported: vi.fn() }));
vi.mock('livekit-client', () => ({
  createLocalAudioTrack: media.mic, createLocalVideoTrack: media.camera,
  isBrowserSupported: media.supported, TrackEvent: { Ended: 'ended' },
}));
vi.mock('@livekit/components-react', () => ({ useTrackVolume: () => 0 }));
vi.mock('@/hooks/useT', () => ({ useT: () => (_zh: string, en: string) => en }));
vi.mock('@/i18n/tr', () => ({ tr: ({ en }: { en: string }) => en }));
vi.mock('@/lib/bluetooth/env', () => ({
  detectClientEnvironment: () => ({ os: 'macos' }),
  clientEnvironmentLabel: () => ({ en: 'macOS' }),
}));

const join = vi.fn();
let host: HTMLElement;
let root: Root;
const button = () => host.querySelector<HTMLButtonElement>('.meet-check-actions .meet-go')!;
const toggle = (name: string) => host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="' + name + '"]')!;
beforeEach(async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: vi.fn() } });
  media.supported.mockReturnValue(true);
  host = document.createElement('main');
  host.className = 'meet-page is-prejoin';
  host.dataset.lkTheme = 'default';
  document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => root.render(createElement(MeetPreJoin, {
    name: 'Test', busy: false, error: null, speaker: true, onSpeaker: vi.fn(), onJoin: join, onCancel: vi.fn(),
  })));
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

it('keeps the join path visible at every breakpoint and joins without capturing by default', async () => {
  const css = readFileSync(joinPath(dirname(fileURLToPath(import.meta.url)), '../app/[lang]/meet/meet.css'), 'utf8');
  // Previously a hidden parent removed the only join button, including on mobile.
  for (const [, selector, body] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (/display\s*:\s*none|visibility\s*:\s*hidden/i.test(body!)) {
      expect(button().closest(selector!.trim()), selector).toBeNull();
    }
  }
  expect(button().textContent).toBe('Join meeting');
  await act(async () => button().click());
  expect(join).toHaveBeenCalledWith({ cameraMode: 'motion', screenMode: 'detail', audioEnabled: false, videoEnabled: false, audioDeviceId: '', videoDeviceId: '' });
  expect(media.mic).not.toHaveBeenCalled();
  expect(media.camera).not.toHaveBeenCalled();
});

it('keeps a working mic after camera denial and releases it on exit', async () => {
  const stop = vi.fn();
  media.mic.mockResolvedValue({ stop, once: vi.fn(), mediaStreamTrack: { getSettings: () => ({ deviceId: 'usb' }) } });
  media.camera.mockRejectedValue(new DOMException('Denied', 'NotAllowedError'));
  await act(async () => toggle('Microphone').click());
  await act(async () => toggle('Camera').click());
  expect(host.querySelector('[role="alert"]')?.textContent).toContain('Allow access');
  await act(async () => button().click());
  expect(join).toHaveBeenCalledWith({ cameraMode: 'motion', screenMode: 'detail', audioEnabled: true, audioDeviceId: 'usb', videoEnabled: false, videoDeviceId: '' });
  expect(stop).not.toHaveBeenCalled();
  await act(async () => root.render(null));
  expect(stop).toHaveBeenCalledOnce();
});

it('stops the camera if permission arrives after cancelling', async () => {
  const stop = vi.fn();
  let grant!: () => void;
  media.camera.mockImplementation(() => new Promise(done => { grant = () => done({ stop }); }));
  await act(async () => toggle('Camera').click());
  expect(button().disabled).toBe(true);
  await act(async () => root.render(null));
  await act(async () => grant());
  expect(stop).toHaveBeenCalledOnce();
});
