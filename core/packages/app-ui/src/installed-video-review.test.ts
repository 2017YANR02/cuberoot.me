// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { InstalledTimerVideoReview } from './InstalledTimerVideoReview';
import type { NativeReviewProcessing, ReviewResult } from '@cuberoot/timer-ui/video/review';

it.each(['Choose video', 'Record'])('smooths native progress from %s and renders its timed notation locally', async source => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const context = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const playback = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  const loadVideo = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  const root = createRoot(document.createElement('div'));
  let finish!: (value: ReviewResult) => void;
  const reconstruct = vi.fn<NativeReviewProcessing['reconstruct']>((_options, progress) => {
    if (source === 'Choose video') progress(.60);
    return new Promise(resolve => { finish = resolve; });
  });
  const processing: NativeReviewProcessing = {
    pick: vi.fn(async () => ({ id: 'clip', url: 'capacitor://localhost/clip.mov', duration: 4.7, fps: 30, width: 640, height: 360 })),
    thumbnails: vi.fn(async () => []), reconstruct, release: vi.fn(async () => {}),
  };
  const button = (label: string) => [...document.querySelectorAll('button')].find(el => el.textContent === label)!;
  const open = (key: number) => act(async () => root.render(createElement(InstalledTimerVideoReview, {
      key, language: 'en', origin: 'https://cuberoot.me', scramble: 'F U', appearance: null,
      onClose() {}, onDismissChange() {}, processing,
    })));
  try {
    await open(1);
    expect(document.querySelector('iframe')).toBeNull();
    expect(document.querySelector('[role=switch]')?.getAttribute('aria-checked')).toBe('false');
    await act(async () => button('Use current scramble').click());
    await open(2);
    expect(document.querySelector('[role=switch]')?.getAttribute('aria-checked')).toBe('true');
    if (source === 'Choose video') {
      await act(async () => button('Use current scramble').click());
      await open(3);
      expect(document.querySelector('[role=switch]')?.getAttribute('aria-checked')).toBe('false');
    }
    await act(async () => button(source).click());
    const session = vi.mocked(processing.pick).mock.calls[0][0];
    expect(document.querySelector('.review-workspace-overlay [data-timer-trimming]')).not.toBeNull();
    expect(document.querySelector('input[type=number]')).toBeNull();
    expect(!!document.querySelector('[role=switch][aria-label="Use the current timer scramble"]')).toBe(source === 'Choose video');
    const start = document.querySelector('[role=slider][aria-label="Start"]')!;
    await act(async () => { start.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); });
    await act(async () => button('Reconstruct').click());
    expect(reconstruct).toHaveBeenCalledExactlyOnceWith({ session, id: 'clip', start: 1 / 30, end: 4.7, crop: undefined, scramble: source === 'Record' ? 'F U' : '', language: 'en' }, expect.any(Function), expect.any(Function));
    const bar = document.querySelector<HTMLProgressElement>('.local-review-progress progress')!;
    const number = document.querySelector('.local-review-progress strong')!;
    const advance = async (ms: number) => { await act(async () => vi.advanceTimersByTime(ms)); };
    expect(bar.value).toBe(0);
    await advance(2000);
    expect(bar.value).toBeGreaterThan(0);
    expect(bar.value).toBeLessThan(60);
    const before = bar.value;
    const report = reconstruct.mock.calls[0][1];
    report(.94);
    expect(bar.value).toBe(before);
    await advance(50);
    expect(bar.value - before).toBeCloseTo(1);
    report(.60);
    await advance(5000);
    expect(bar.value).toBeGreaterThan(before + 1);
    expect(number.textContent).toBe(bar.value.toFixed(1) + '%');
    report(1);
    await advance(60000);
    expect(bar.value).toBeLessThan(100);
    await act(async () => finish({ text: 'R U // cross', scramble: "U' R'", timeline: [{ offset: 1, timestampMs: 1000 }], openingMs: 0 }));
    expect(document.querySelector('.local-review-progress')).toBeNull();
    expect(document.querySelector('.video-recon-result-notation pre')?.textContent).toContain('R U');
    const video = document.querySelector('video')!;
    await act(async () => { video.currentTime = 1.6; video.dispatchEvent(new Event('timeupdate')); });
    expect(document.querySelector('.recon-move-current')?.textContent).toBe('R');
    expect(document.querySelector('iframe')).toBeNull();
  } finally {
    localStorage.removeItem('timer.videoReview.useCurrentScramble');
    await act(async () => root.unmount());
    playback.mockRestore();
    loadVideo.mockRestore();
    context.mockRestore();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
  expect(processing.release).toHaveBeenCalledWith(vi.mocked(processing.pick).mock.calls[0][0]);
});
