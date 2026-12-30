// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { recordingPresets } from '@cuberoot/timer-ui/video/recording-formats';

const plugin = vi.hoisted(() => ({
  prepare: vi.fn(async () => {}),
  pick: vi.fn(),
  uploadMovie: vi.fn(),
  thumbnails: vi.fn(),
  preview: vi.fn(),
  reconstruct: vi.fn(),
  release: vi.fn(async () => {}),
  addListener: vi.fn(),
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => 'ios' },
  registerPlugin: () => plugin,
}));

import { nativeVideoReview } from './native-video-review';

const presets = recordingPresets((_zh, en) => en);

beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
  plugin.prepare.mockResolvedValue(undefined);
  plugin.release.mockResolvedValue(undefined);
  plugin.addListener.mockResolvedValue({ remove: vi.fn(async () => {}) });
});

afterEach(() => {
  localStorage.clear();
});

it('persists selected recording format across pick() calls via Android changeFormat and iOS recording metadata', async () => {
  const targetIndex = presets.findIndex(preset => preset.height === 2160 && preset.rate === 30);
  expect(targetIndex).toBeGreaterThanOrEqual(0);

  plugin.pick
    .mockResolvedValueOnce({ changeFormat: targetIndex })
    .mockResolvedValueOnce({ id: 'clip-1', url: 'capacitor://localhost/1.mp4', duration: 3, fps: 30, width: 3840, height: 2160 });

  const first = await nativeVideoReview.pick('s1', 'camera', presets);
  expect(first?.id).toBe('clip-1');
  expect(plugin.pick).toHaveBeenNthCalledWith(1, expect.objectContaining({ height: 1080, rate: 30 }));
  expect(plugin.pick).toHaveBeenNthCalledWith(2, expect.objectContaining({ height: 2160, rate: 30 }));

  // Next open reuses the persisted 4K 30fps format instead of resetting to 1080p 30fps
  plugin.pick.mockResolvedValueOnce({
    id: 'clip-2', url: 'capacitor://localhost/2.mov', duration: 2.5, fps: 120, width: 1920, height: 1080,
    recordingHeight: 1080, recordingRate: 120,
  });
  const second = await nativeVideoReview.pick('s2', 'camera', presets);
  expect(second?.id).toBe('clip-2');
  expect(plugin.pick).toHaveBeenNthCalledWith(3, expect.objectContaining({ height: 2160, rate: 30 }));

  // Third open reuses the iOS-reported 1080p 120fps format
  plugin.pick.mockResolvedValueOnce({ cancelled: true });
  await nativeVideoReview.pick('s3', 'camera', presets);
  expect(plugin.pick).toHaveBeenNthCalledWith(4, expect.objectContaining({ height: 1080, rate: 120 }));
});

it('keeps the selected iOS resolution and frame rate when closing the camera without recording', async () => {
  plugin.pick.mockResolvedValueOnce({ cancelled: true, recordingHeight: 2160, recordingRate: 30 });
  expect(await nativeVideoReview.pick('cancel', 'camera', presets)).toBeUndefined();
  plugin.pick.mockResolvedValueOnce({ cancelled: true });
  await nativeVideoReview.pick('reopen', 'camera', presets);
  expect(plugin.pick).toHaveBeenLastCalledWith(expect.objectContaining({ height: 2160, rate: 30 }));
});

it('returns to camera after cancelling library opened from camera and forwards importState', async () => {
  let emitImport: ((update: { session?: string; importing?: boolean }) => void) | undefined;
  const remove = vi.fn(async () => {});
  plugin.addListener.mockImplementation(async (event: string, fn: (update: { session?: string; importing?: boolean }) => void) => {
    if (event === 'importState') emitImport = fn;
    return { remove };
  });

  const importingStates: boolean[] = [];
  let resolveLibrary!: (value: unknown) => void;
  plugin.pick
    .mockResolvedValueOnce({ openLibrary: true, useScramble: true, recordingHeight: 2160, recordingRate: 30 })
    .mockImplementationOnce(() => new Promise(resolve => { resolveLibrary = resolve; }))
    .mockResolvedValueOnce({ id: 'cam-clip', url: 'capacitor://localhost/cam.mov', duration: 4, fps: 60, width: 1920, height: 1080 });

  const remember = vi.fn();
  const pending = nativeVideoReview.pick('s-lib', 'camera', presets, undefined, {
    available: true,
    enabled: false,
    remember,
    onImporting: value => importingStates.push(value),
  });

  await vi.waitFor(() => expect(resolveLibrary).toBeDefined());
  emitImport?.({ session: 's-lib', importing: true });
  expect(importingStates).toEqual([true]);

  // Cancelling library returns to camera
  resolveLibrary({ cancelled: true });
  const movie = await pending;
  expect(movie).toMatchObject({ id: 'cam-clip', source: 'camera', useScramble: true });
  expect(remember).toHaveBeenCalledWith(true);
  expect(plugin.pick.mock.calls.map(call => call[0].source)).toEqual(['camera', 'library', 'camera']);
  expect(plugin.pick).toHaveBeenLastCalledWith(expect.objectContaining({ height: 2160, rate: 30 }));
  expect(importingStates.at(-1)).toBe(false);
  expect(remove).toHaveBeenCalledOnce();
});

it('aborts an in-flight pick when release(session) is called', async () => {
  let resolvePick!: (value: unknown) => void;
  plugin.pick.mockImplementationOnce(() => new Promise(resolve => { resolvePick = resolve; }));

  const pending = nativeVideoReview.pick('s-rel', 'camera', presets);
  await vi.waitFor(() => expect(resolvePick).toBeDefined());
  await nativeVideoReview.release('s-rel');
  expect(plugin.release).toHaveBeenCalledWith({ session: 's-rel', id: undefined });

  resolvePick({ id: 'stale-clip', url: 'capacitor://localhost/stale.mov', duration: 2, fps: 30, width: 640, height: 360 });
  await expect(pending).resolves.toBeUndefined();
});
