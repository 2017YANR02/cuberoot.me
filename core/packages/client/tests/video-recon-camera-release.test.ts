import { afterEach, expect, it, vi } from 'vitest';
import { startCameraCapture } from '@/lib/video-recon/engine/camera-source';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('releases the transferred WebKit track in the worker before terminating a pending read', async () => {
  const order: string[] = [];
  const workerTrack = { stop: vi.fn(() => order.push('stopped')) };
  const cancel = vi.fn();
  const scope = {
    MediaStreamTrackProcessor: class { readable = new ReadableStream({ cancel }); },
    onmessage: undefined as unknown as (event: { data: unknown }) => Promise<void>,
    postMessage(data: unknown) { browser.onmessage({ data }); },
  };
  const browser = {
    onmessage: undefined as unknown as (event: { data: unknown }) => void,
    postMessage(data: { type: string }) {
      void scope.onmessage({ data: data.type === 'start' ? { ...data, track: workerTrack } : data });
    },
    terminate() { order.push('terminated'); },
  };
  vi.stubGlobal('self', scope);
  vi.stubGlobal('window', {});
  vi.stubGlobal('Worker', class { constructor() { return browser; } });
  await import('@/lib/video-recon/engine/capture.worker');
  const detached = { stop: vi.fn() };
  const original = { getSettings: () => ({}), clone: () => detached, stop: vi.fn() };
  const stopped = vi.fn();
  const capture = await startCameraCapture(original as unknown as MediaStreamTrack, vi.fn(), stopped);
  capture.stop();
  capture.stop();
  await vi.waitFor(() => expect(order).toEqual(['stopped', 'terminated']));
  expect(cancel).toHaveBeenCalledTimes(1);
  expect(original.stop).not.toHaveBeenCalled();
  expect(detached.stop).not.toHaveBeenCalled();
  expect(stopped).not.toHaveBeenCalled();
});

it('stops the window-owned clone and clears the processor monitor exactly once', async () => {
  vi.useFakeTimers();
  const clone = { stop: vi.fn() };
  const terminate = vi.fn();
  vi.stubGlobal('window', { MediaStreamTrackProcessor: class { readable = {}; } });
  vi.stubGlobal('Worker', class {
    onmessage!: (event: unknown) => void;
    postMessage() { this.onmessage({ data: {type: 'started'} }); }
    terminate = terminate;
  });
  const original = { getSettings: () => ({}), clone: () => clone };
  const capture = await startCameraCapture(original as unknown as MediaStreamTrack, vi.fn(), vi.fn());
  capture.stop();
  capture.stop();
  expect(clone.stop).toHaveBeenCalledTimes(1);
  expect(terminate).toHaveBeenCalledTimes(1);
  expect(vi.getTimerCount()).toBe(0);
});
