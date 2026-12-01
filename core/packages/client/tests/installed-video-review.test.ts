// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { InstalledTimerVideoReview } from '../../app-ui/src/InstalledTimerVideoReview';
import type { NativeReviewProcessing, ReviewResult } from '@cuberoot/timer-ui/video/review';

it('uses the installed processor with the chosen range and scramble and renders its timed notation locally', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const context = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const playback = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  const loadVideo = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  const root = createRoot(document.createElement('div'));
  let finish!: (value: ReviewResult) => void;
  const reconstruct = vi.fn<NativeReviewProcessing['reconstruct']>((_options, progress) => {
    progress(.5);
    return new Promise(resolve => { finish = resolve; });
  });
  const processing: NativeReviewProcessing = {
    pick: vi.fn(async () => ({ id: 'clip', url: 'capacitor://localhost/clip.mov', duration: 4.7, fps: 30, width: 640, height: 360 })),
    thumbnails: vi.fn(async () => []), reconstruct, release: vi.fn(async () => {}),
  };
  const button = (label: string) => [...document.querySelectorAll('button')].find(el => el.textContent === label)!;
  try {
    await act(async () => root.render(createElement(InstalledTimerVideoReview, {
      language: 'en', origin: 'https://cuberoot.me', scramble: 'F U', appearance: null,
      onClose() {}, onDismissChange() {}, processing,
    })));
    expect(document.querySelector('iframe')).toBeNull();
    await act(async () => button('Use current scramble').click());
    await act(async () => button('Choose video').click());
    const session = vi.mocked(processing.pick).mock.calls[0][0];
    const start = document.querySelector<HTMLInputElement>('input[type=number]')!;
    await act(async () => {
      start.focus();
      start.value = '0.5';
      start.blur();
    });
    await act(async () => button('Reconstruct').click());
    expect(reconstruct).toHaveBeenCalledExactlyOnceWith({ session, id: 'clip', start: .5, end: 4.7, crop: undefined, scramble: '', language: 'en' }, expect.any(Function), expect.any(Function));
    expect(document.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow')).toBe('50');
    await act(async () => finish({ text: 'R U // cross', scramble: "U' R'", timeline: [{ offset: 1, timestampMs: 1000 }], openingMs: 0 }));
    expect(document.querySelector('.timer-live-review pre')?.textContent).toContain('R U');
    const video = document.querySelector('video')!;
    await act(async () => { video.currentTime = 1.6; video.dispatchEvent(new Event('timeupdate')); });
    expect(document.querySelector('.recon-move-current')?.textContent).toBe('R');
    expect(document.querySelector('iframe')).toBeNull();
  } finally {
    await act(async () => root.unmount());
    playback.mockRestore();
    loadVideo.mockRestore();
    context.mockRestore();
    vi.unstubAllGlobals();
  }
  expect(processing.release).toHaveBeenCalledWith(vi.mocked(processing.pick).mock.calls[0][0]);
});
