import { afterEach, describe, expect, it, vi } from 'vitest';
import { finishFrameHold, requestPausedPreview } from '@/app/[lang]/frame-count/seek-preview';

function preview() {
  const video = { paused: true };
  const fallback = vi.fn();
  const draw = vi.fn(() => false);
  let next: FrameRequestCallback | null = null;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    next = callback;
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => { next = null; });
  const cancel = requestPausedPreview(video, () => true, draw, fallback);
  const tick = () => {
    const callback = next;
    next = null;
    callback?.(0);
  };
  return { video, fallback, draw, cancel, tick };
}

describe('paused frame preview', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('hands a permanent decoder miss back to native video and stops polling', () => {
    const { tick, draw, fallback } = preview();
    for (let i = 0; i < 300; i++) tick();
    expect(draw).toHaveBeenCalledTimes(120);
    expect(fallback).toHaveBeenCalledOnce();
  });
  it('never paints over playback even if the exact frame arrives', () => {
    const { video, tick, draw, fallback } = preview();
    draw.mockReturnValue(true);
    video.paused = false;
    tick();
    tick();
    expect(draw).toHaveBeenCalledOnce();
    expect(fallback).toHaveBeenCalledOnce();
  });
  it('cancels pending work on source change or unmount', () => {
    const { tick, cancel, draw, fallback } = preview();
    cancel();
    tick();
    expect(draw).toHaveBeenCalledOnce();
    expect(fallback).not.toHaveBeenCalled();
  });
});

describe('releasing a held frame key', () => {
  afterEach(() => { vi.useRealTimers(); });
  it('reveals frame zero even when no seeked event is dispatched', () => {
    const video = Object.assign(new EventTarget(), { currentTime: 0, seeking: false });
    const reveal = vi.fn();
    finishFrameHold(video, 0, reveal);
    expect(reveal).toHaveBeenCalledOnce();
  });
  it('waits for a real seek but does not strand the overlay on a missing event', () => {
    vi.useFakeTimers();
    const video = Object.assign(new EventTarget(), { currentTime: 1, seeking: true });
    const reveal = vi.fn();
    finishFrameHold(video, 0, reveal);
    expect(video.currentTime).toBe(0);
    expect(reveal).not.toHaveBeenCalled();
    vi.advanceTimersByTime(500);
    video.dispatchEvent(new Event('seeked'));
    expect(reveal).toHaveBeenCalledOnce();
  });
  it('a stale seek must not clear the next preview', () => {
    vi.useFakeTimers();
    const video = Object.assign(new EventTarget(), { currentTime: 2, seeking: true });
    const reveal = vi.fn();
    const cancel = finishFrameHold(video, 0, reveal);
    cancel();
    video.dispatchEvent(new Event('seeked'));
    vi.runAllTimers();
    expect(reveal).not.toHaveBeenCalled();
  });
});
