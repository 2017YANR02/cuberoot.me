// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { TimerReplay } from '@/app/[lang]/video-recon/TimerReplay';

vi.mock('@/hooks/useT', () => ({ useT: () => (_zh: string, en: string) => en }));
vi.mock('@/app/[lang]/video-recon/ProjectedCube', () => ({ useVideoCubeEngine: () => [] }));
vi.mock('@/app/[lang]/video-recon/VideoReviewCaptions', () => ({}));
vi.mock('@/app/[lang]/video-recon/VideoStatsStage', () => ({}));
vi.mock('@/app/[lang]/video-recon/ReviewControls', () => ({
  ReviewControls: ({ onPlay, playing }: { onPlay: () => void; playing: boolean }) =>
    createElement('button', { onClick: onPlay }, playing ? 'Pause' : 'Play'),
}));

it('waits for the recording to leave its stale end position when replaying a finished clip', async () => {
  const host = document.createElement('div');
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const root = createRoot(host);
  const onPosition = vi.fn();
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL() { return 'blob:recording'; }
    static revokeObjectURL() {}
  });
  vi.useFakeTimers();
  try {
    await act(async () => root.render(createElement(TimerReplay, {
      clip: { id: 'test', start: 3, end: 5, clockFps: 30, complete: true, missingImages: 0,
        frames: [3, 4, 5].map(timestamp => ({ timestamp, result: {} })) },
      reconstruction: { status: 'failed' }, onPosition, sourceOnly: true,
      sourceFile: new File([], 'test.mp4'), fileOrigin: 2,
    })));
    const video = host.querySelector('video')!;
    const button = host.querySelector('button')!;
    const tick = () => act(() => vi.advanceTimersToNextFrame());
    let time = 3;
    let seeking = false;
    const seek = vi.fn();
    Object.defineProperties(video, {
      currentTime: { get: () => time, set: seek },
      seeking: { get: () => seeking },
      ended: { get: () => time === 3 },
    });
    await act(async () => button.click());
    tick();
    expect(onPosition).toHaveBeenLastCalledWith(5);
    expect(button.textContent).toBe('Play');
    seeking = true;
    await act(async () => button.click());
    expect(play).toHaveBeenCalledTimes(2);
    expect(seek).toHaveBeenLastCalledWith(1);
    tick();
    expect(button.textContent).toBe('Pause');
    expect(onPosition).toHaveBeenLastCalledWith(3);
    time = 1.3;
    seeking = false;
    video.dispatchEvent(new Event('seeked'));
    tick();
    expect(onPosition).toHaveBeenLastCalledWith(3.3);
    time = 3;
    tick();
    expect(button.textContent).toBe('Play');
  } finally {
    act(() => root.unmount());
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  }
});
