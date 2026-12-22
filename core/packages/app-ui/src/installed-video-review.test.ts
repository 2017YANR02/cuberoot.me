// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { InstalledTimerVideoReview } from './InstalledTimerVideoReview';
import { ReviewCubeCapture } from '@cuberoot/timer-ui/video/review-cube';
import { smartCubeTargetFacelets, SOLVED_SMART_CUBE_FACELETS } from '@cuberoot/shared/smart-cube/cubie';
import type { NativeReviewProcessing, ReviewResult } from '@cuberoot/timer-ui/video/review';

it.each(['Choose video', 'Record'])('smooths native progress from %s and renders its timed notation locally', async source => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance'] });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const context = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const playback = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  const loadVideo = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  const root = createRoot(document.createElement('div'));
  const save = vi.fn(async () => {});
  const close = vi.fn();
  let dismiss: (() => boolean) | null = null;
  if (source === 'Record') vi.doMock('@cuberoot/timer-ui/video/result', () => { throw new Error('Viewer unavailable'); });
  let finish!: (value: ReviewResult) => void;
  const reconstruct = vi.fn<NativeReviewProcessing['reconstruct']>((_options, progress) => {
    if (source === 'Choose video') progress(.60);
    return new Promise(resolve => { finish = resolve; });
  });
  const capture = new ReviewCubeCapture({ model: 'gan', name: 'Test cube' }, '333');
  capture.move("U'", 500, smartCubeTargetFacelets('F')!);
  capture.move("F'", 1500, SOLVED_SMART_CUBE_FACELETS);
  const solveOpening = vi.fn(async () => 'F U');
  const reserve = vi.fn(async () => new Response(JSON.stringify({ id: 'v_123456789abc' }), { status: 201 }));
  const copyLink = vi.fn(async () => {});
  const upload = vi.fn(async () => 204);
  const poster = source === 'Record' ? 'data:image/jpeg;base64,Zmlyc3Q=' : undefined;
  const processing: NativeReviewProcessing = {
    pick: vi.fn<NativeReviewProcessing['pick']>(async (_session, entry, _formats, labels, selection) => {
      expect(entry).toBe('camera');
      expect(labels?.library).toBe('Choose video');
      const enabled = source === 'Record';
      selection?.remember(enabled);
      return { poster, stopAnchor: enabled ? { x: .9, y: .5 } : undefined, recordingStartedAt: enabled ? performance.timeOrigin : undefined, source: enabled ? 'camera' : 'library', useScramble: enabled, id: 'clip', url: 'capacitor://localhost/clip.mov', duration: 4.7, fps: 30, width: 640, height: 360 }; }),
    thumbnails: vi.fn(async () => []), uploadMovie: upload, reconstruct, release: vi.fn(async () => {}),
  };
  const button = (label: string) => [...document.querySelectorAll('button')].find(el => el.textContent === label || el.getAttribute('aria-label') === label)!;
  const open = (key: number) => act(async () => root.render(createElement(InstalledTimerVideoReview, {
      shareTransport: { origin: 'https://cuberoot.me', apiUrl: path => 'https://api.cuberoot.me' + path, fetcher: reserve, token: () => 'test-token', copy: copyLink },
      key, language: 'en', origin: 'https://cuberoot.me', scramble: "L L' F U", appearance: null,
      cubeComparison: { capture, solveOpening, render: solve => [solve.scramble, solve.moves?.map(move => move.m).join(' ')].join(' | ') },
      onClose: close, onDismissChange: next => { dismiss = next; }, onSave: save, processing,
    })));
  try {
    await open(1);
    expect(document.querySelector('iframe')).toBeNull();
    await act(async () => { await new Promise(resolve => window.setTimeout(resolve, 10)); });
    expect(processing.pick).toHaveBeenCalledTimes(1);
    expect(document.querySelector('.timer-video-source-actions')).toBeNull();
    expect(document.querySelector('video')?.getAttribute('poster')).toBe(poster ?? null);
    const slot = button('Reconstruct').closest<HTMLElement>('.review-stop-slot');
    if (source === 'Record') {
      expect(slot?.style.getPropertyValue('--review-stop-y')).toBe('0.5');
      expect(button('Reconstruct').classList.contains('primary-action')).toBe(true);
    } else expect(slot).toBeNull();
    const session = vi.mocked(processing.pick).mock.calls[0][0];
    expect(document.querySelector('.review-workspace-overlay [data-timer-trimming]')).not.toBeNull();
    expect(document.querySelector('input[type=number]')).toBeNull();
    expect(!!document.querySelector('[role=switch][aria-label="Use the current timer scramble"]')).toBe(source === 'Choose video');
    const start = document.querySelector('[role=slider][aria-label="Start"]')!;
    await act(async () => { start.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); });
    await act(async () => button('Reconstruct').click());
    expect(reconstruct).toHaveBeenCalledExactlyOnceWith({ session, id: 'clip', start: 1 / 30, end: 4.7, crop: undefined, scramble: source === 'Record' ? "L L' F U" : '', language: 'en' }, expect.any(Function), expect.any(Function));
    expect(document.querySelector('video')?.hasAttribute('poster')).toBe(false);
    const ring = document.querySelector('.review-result-running [role=progressbar]')!;
    const percent = () => Number(ring.getAttribute('aria-valuenow'));
    expect(ring.querySelector('.video-analysis-runner img')).not.toBeNull();
    expect(document.querySelector('.review-result-running progress')).toBeNull();
    const advance = async (ms: number) => { await act(async () => vi.advanceTimersByTime(ms)); };
    expect(percent()).toBe(0);
    const report = reconstruct.mock.calls[0][1];
    const steps: number[] = [];
    // Reused frames, sparse reports, a late callback, then a long search.
    for (const fraction of [0, .08, .25, .6, .94, .6, 1]) {
      const before = percent();
      report(fraction);
      expect(percent()).toBe(before);
      await advance(1000);
      steps.push(percent() - before);
    }
    expect(steps[0]).toBeGreaterThan(0);
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i]).toBeGreaterThan(steps[i - 1] * .88);
      expect(steps[i]).toBeLessThan(steps[i - 1] * 1.12);
    }
    expect(steps.at(-1)).toBeCloseTo(steps.at(-2)!, 1);
    expect(ring.textContent).toBe('');
    await advance(60000);
    expect(percent()).toBe(90);
    // The simulated clock advances analysis but does not settle the viewer import.
    await act(async () => { await vi.dynamicImportSettled(); });
    await act(async () => finish({ text: 'R U // cross', scramble: "U' R'", timeline: [{ offset: 1, timestampMs: 1000 }], openingMs: 0 }));
    expect(document.querySelector('.video-recon-result-notation pre')?.textContent).toContain('R U');
    expect(save).toHaveBeenCalledOnce();
    if (source === 'Record') {
      // The host can close a finished review even if the viewer failed.
      await act(async () => { dismiss?.(); });
      expect(close).toHaveBeenCalledOnce();
      vi.doUnmock('@cuberoot/timer-ui/video/result');
      await act(async () => { button('Reload review tools').click(); await vi.dynamicImportSettled(); });
      expect(save).toHaveBeenCalledOnce();
      expect(reconstruct).toHaveBeenCalledOnce();
    }
    await advance(100);
    expect(percent()).toBeGreaterThan(90);
    expect(percent()).toBeLessThan(100);
    await advance(150);
    expect(percent()).toBe(100);
    await advance(500);
    expect(document.querySelector('.review-result-running')).toBeNull();
    expect(upload).not.toHaveBeenCalled();
    await act(async () => button('Share review and original video').click());
    expect(upload).toHaveBeenCalledWith(session, 'clip', 'https://api.cuberoot.me/v1/timer/video-shares/v_123456789abc/movie', 'test-token');
    expect(copyLink).toHaveBeenCalledWith('https://cuberoot.me/timer?video=v_123456789abc');
    await act(async () => button('Share link copied').click());
    expect(reserve).toHaveBeenCalledTimes(1);
    expect(upload).toHaveBeenCalledTimes(1);
    const bluetooth = document.querySelector('[aria-label="Smart cube reconstruction"]');
    if (source === 'Record') {
      expect(solveOpening).toHaveBeenCalled();
      expect(bluetooth?.textContent).toContain("F U | U' F'");
      expect(bluetooth?.textContent).not.toContain("L L'");
    }
    else expect(bluetooth).toBeNull();
    const video = document.querySelector('video')!;
    await act(async () => { video.currentTime = 1.6; video.dispatchEvent(new Event('timeupdate')); });
    expect(document.querySelector('.recon-move-current')?.textContent).toBe('R');
    expect(document.querySelector('iframe')).toBeNull();
  } finally {
    vi.doUnmock('@cuberoot/timer-ui/video/result');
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

it('keeps a failed local review editable, seeks to diagnostic times and clears stale details', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  const context = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const playback = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  const load = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  const root = createRoot(document.createElement('div'));
  const onSave = vi.fn();
  const processing: NativeReviewProcessing = {
    pick: async () => ({ source: 'camera', id: 'failed', url: 'capacitor://localhost/f.mov', duration: 14.39,
      fps: 59.94, width: 1080, height: 1920, stopAnchor: { x: .5, y: .85 } }),
    thumbnails: async () => [], release: async () => {},
    reconstruct: async () => {
      throw Object.assign(new Error('no_supported_opening'), { data: {
        outcome: 'reverse_stopped', sourceFps: 59.94, prepared: 432, evaluatedStates: 52454,
        opening: { anchor_ms: 13976, last_reverse_ms: 17, rejections: [] },
      } });
    },
  };
  try {
    for (const language of ['zh', 'en'] as const) {
      await act(async () => root.render(createElement(InstalledTimerVideoReview, {
        key: language, language, origin: 'https://cuberoot.me', scramble: '', appearance: null,
        processing, onSave, onClose() {}, onDismissChange() {},
      })));
      await act(async () => { await new Promise(resolve => window.setTimeout(resolve, 10)); });
      await act(async () => document.querySelector<HTMLButtonElement>('.review-stop-slot button')!.click());
      const alert = document.querySelector('[role=alert]')!;
      expect(alert.textContent).toContain('0.017');
      expect(alert.textContent).not.toContain('no_supported_opening');
      const details = document.querySelector<HTMLDetailsElement>('.installed-video-review details')!;
      await act(async () => details.querySelector('summary')!.click());
      expect(details.open).toBe(true);
      expect(details.textContent).toContain('52454');
      expect(details.textContent).toContain('432');
      await act(async () => details.querySelector('button')!.click());
      expect(document.querySelector('video')?.currentTime).toBeCloseTo(13.976);
      const start = document.querySelector('[role=slider]')!;
      await act(async () => { start.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); });
      expect(document.querySelector('.installed-video-review details')).toBeNull();
      expect(onSave).not.toHaveBeenCalled();
    }
  } finally {
    await act(async () => root.unmount());
    pause.mockRestore();
    playback.mockRestore();
    context.mockRestore();
    load.mockRestore();
    vi.unstubAllGlobals();
  }
});
