// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import * as exportImage from '@cuberoot/timer-ui/recon/export-image';
import { InstalledTimerVideoReview } from './InstalledTimerVideoReview';
import { ReviewCubeCapture } from '@cuberoot/timer-ui/video/review-cube';
import { smartCubeTargetFacelets, SOLVED_SMART_CUBE_FACELETS } from '@cuberoot/shared/smart-cube/cubie';
import type { NativeReviewProcessing, ReviewResult } from '@cuberoot/timer-ui/video/review';

// jsdom has no WebGL. The editor, seek timeline and notation renderer remain real.
vi.mock('@cuberoot/timer-ui/CuberReconPlayer', () => ({ default: () => null }));

function solvedReview(): ReviewResult {
  const text = 'R U // cross';
  const scramble = "U' R'";
  const moves = [{ m: 'R', ts: 1000 }, { m: 'U', ts: 2000 }];
  return {
    text, scramble, rawScramble: scramble, rawMoves: moves, openingMs: 0,
    timeline: [{ offset: 1, timestampMs: 1000 }, { offset: 3, timestampMs: 2000 }],
    notation: {
      observation: { scramble, moves, timeMs: 2000, frameMs: 33, core: { frame: 'scramble', events: [] }, uncertain: [] },
      options: [], inferred: false,
      analysis: {
        solved: true, method: 'cfop', fallback: false, crossNotation: undefined, cameraOpeningRotation: '',
        result: { text, scramble, openingRotation: '', inspection: '', turns: 2, stm: 2, seconds: 2, tps: 1, rotations: [], blindPairs: 0,
          lines: [{ kind: 'cross', key: 'cross', moves: ['R', 'U'], label: 'cross', fromIdx: 0, toIdx: 1,
            recognitionMs: null, executionMs: null, stepMs: null,
            moveRanges: moves.map(({m, ts}, i) => ({ token: m, ts, endTs: ts, startIdx: i, endIdx: i })) }],
        },
      },
    },
  };
}

it.each(['Choose video', 'Record'])('smooths native progress from %s and renders its timed notation locally', async source => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance'] });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const context = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const playback = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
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
  const observed = vi.spyOn(capture, 'read');
  const solveOpening = vi.fn(async () => 'F U');
  const reserve = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ id: 'v_123456789abc' }), { status: 201 }));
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
    const review = solvedReview();
    review.notation!.inferred = source === 'Record';
    await act(async () => finish(review));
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
    expect(JSON.parse(String(reserve.mock.calls[0][1]?.body))).not.toHaveProperty('transform');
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
    await act(async () => button('Edit reconstruction').click());
    const editor = document.querySelector('textarea[aria-label="Edit reconstruction"]')!;
    const text = "R U F F' // edited";
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(editor, text);
      editor.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(save).toHaveBeenCalledOnce();
    await act(async () => { button('Save').click(); await vi.dynamicImportSettled(); });
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ text, notation: expect.objectContaining({
      analysis: expect.objectContaining({ result: expect.objectContaining({
        text, stm: 4, lines: [expect.objectContaining({ moves: ['R', 'U', 'F', "F'"], moveRanges: expect.arrayContaining([
          expect.objectContaining({ token: "F'", endTs: 2000, endIdx: 1 }),
        ]) })],
      }) }),
    }) }), 'video-clip-33-4700', 1 / 30);
    expect(document.querySelector('iframe')).toBeNull();
    if (source === 'Record') {
      expect(observed.mock.lastCall?.[3]).toBe(review.scramble);
      await act(async () => button('Retry').click());
      expect(document.querySelector('.video-recon-result-notation')).toBeNull();
      vi.mocked(processing.pick).mockRejectedValueOnce(new Error('no file'));
      await act(async () => button('Replace').click());
      expect(document.querySelector('[role=alert]')?.textContent).toContain('Could not open');
      expect(observed.mock.lastCall?.[3]).toBeUndefined();
    }
  } finally {
    vi.doUnmock('@cuberoot/timer-ui/video/result');
    localStorage.removeItem('timer.videoReview.useCurrentScramble');
    await act(async () => root.unmount());
    playback.mockRestore();
    pause.mockRestore();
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
  const exportDiagnostic = vi.fn(async (_text: string) => {});
  const exportReplay = vi.fn(async (_session: string, _id: string) => {});
  const processing: NativeReviewProcessing = {
    exportDiagnostic, exportReplay,
    pick: async () => ({ source: 'camera', id: 'failed', url: 'capacitor://localhost/f.mov', duration: 14.39,
      fps: 59.94, width: 1080, height: 1920, stopAnchor: { x: .5, y: .85 } }),
    thumbnails: async () => [], release: async () => {},
    reconstruct: async () => {
      throw Object.assign(new Error('no_supported_opening'), { data: {
        outcome: 'reverse_stopped', replayAvailable: true, sourceFps: 59.94, prepared: 432, evaluatedStates: 52454,
        opening: { anchor_ms: 13976, last_reverse_ms: 17, rejections: [],
          frames: [{ ms: 10600, check: 'match', exact: 17, confused: 0, conflicts: 0, turn: true }] },
        partial: { from_ms: 10400, to_ms: 13976, candidates: 2, steps: [{ ms: 10600, moves: ["R'"] }] },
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
      const move = document.querySelector<HTMLButtonElement>('.review-partial-moves button')!;
      expect(move.textContent).toContain("R'");
      await act(async () => move.click());
      expect(document.querySelector('video')?.currentTime).toBeCloseTo(10.6);
      expect(move.getAttribute('aria-current')).toBe('step');
      await act(async () => document.querySelector<HTMLButtonElement>('.review-partial > button')!.click());
      expect(document.querySelector('video')?.currentTime).toBeCloseTo(10.4);
      expect(playback).toHaveBeenCalled();
      const details = document.querySelector<HTMLDetailsElement>('.installed-video-review details')!;
      await act(async () => details.querySelector('summary')!.click());
      expect(details.open).toBe(true);
      await act(async () => details.querySelector<HTMLButtonElement>('.review-replay-export button')!.click());
      expect(exportReplay).toHaveBeenLastCalledWith(expect.any(String), 'failed');
      await act(async () => details.querySelector<HTMLButtonElement>(':scope > .btn-secondary')!.click());
      const log = JSON.parse(exportDiagnostic.mock.lastCall![0]);
      expect(log.opening.frames[0].ms).toBe(10600);
      expect(log).not.toHaveProperty('partial');
      expect(log).not.toHaveProperty('replayAvailable');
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

it('bridges EmbeddedReview clipboard allow, onSave, shareTransport, timeout retry, and format dismiss', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  const onSave = vi.fn(async () => {});
  const onClose = vi.fn();
  let dismiss: (() => boolean) | null = null;
  const fetcher = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith('/v1/timer/video-shares')) {
      return new Response(JSON.stringify({ id: 'v_abcdef123456' }), { status: 201 });
    }
    if (url.endsWith('/v1/timer/video-shares/v_abcdef123456/movie')) {
      return new Response(null, { status: 204 });
    }
    return new Response(null, { status: 404 });
  });
  let authToken: string | null = 'secret-host-token';
  const copy = vi.fn(async () => {});
  const origin = 'https://cuberoot.me';
  const visibility = vi.fn();
  const validReview: ReviewResult = {
    text: 'R U // cross',
    scramble: "U' R'",
    timeline: [{ offset: 1, timestampMs: 250 }],
    openingMs: 0,
    rawScramble: "U' R'",
    rawMoves: [{ m: 'R', ts: 100 }, { m: 'U', ts: 250 }],
  };
  const validSnapshot = {
    start: 0,
    end: 4.5,
    scramble: "U' R'",
    text: 'R U',
    captionHeader: '2 STM',
    timeline: [{ offset: 1, timestampMs: 250 }],
    rawScramble: "U' R'",
    rawMoves: [{ m: 'R', ts: 100 }],
    openingMs: 0,
  };
  try {
    await act(async () => root.render(createElement(InstalledTimerVideoReview, {
      language: 'en',
      origin,
      scramble: "U' R'",
      appearance: null,
      onSave,
      onDialogVisibilityChange: visibility,
      onClose,
      onDismissChange: next => { dismiss = next; },
      shareTransport: {
        origin,
        apiUrl: path => 'https://api.cuberoot.me' + path,
        fetcher: fetcher as unknown as typeof fetch,
        token: () => authToken,
        copy,
      },
    })));
    expect(visibility.mock.calls).toEqual([[true]]);
    const iframe = () => document.querySelector('iframe')!;
    expect(iframe().getAttribute('allow')).toContain('clipboard-write');
    expect(iframe().src).toContain('shareHost=1');
    expect(iframe().src).not.toContain('secret-host-token');

    // Load timeout -> retry -> ready
    await act(async () => { vi.advanceTimersByTime(30000); });
    expect(document.body.textContent).toContain('Could not load video review');
    const retryBtn = [...document.querySelectorAll('button')].find(b => b.textContent === 'Retry')!;
    await act(async () => { retryBtn.click(); });
    expect(document.body.textContent).toContain('Loading video review');
    expect(visibility.mock.calls).toEqual([[true]]);

    const fakeWindow = { postMessage: vi.fn() } as unknown as Window;
    Object.defineProperty(iframe(), 'contentWindow', { value: fakeWindow, configurable: true });
    const sendFrom = (data: unknown, msgOrigin = origin, source: MessageEventSource = fakeWindow) =>
      act(async () => { window.dispatchEvent(new MessageEvent('message', { data, origin: msgOrigin, source })); });

    await sendFrom({ type: 'cuberoot:video-review:ready', busy: false });
    expect(iframe().style.visibility).toBe('visible');

    // Foreign origin onSave is rejected; valid origin onSave is accepted and deduplicated
    await sendFrom({ type: 'cuberoot:video-review:save', id: 'solve-1', start: 0.5, review: validReview }, 'https://evil.example');
    expect(onSave).not.toHaveBeenCalled();
    await sendFrom({ type: 'cuberoot:video-review:save', id: 'solve-1', start: 0.5, review: validReview });
    await sendFrom({ type: 'cuberoot:video-review:save', id: 'solve-1', start: 0.5, review: validReview });
    expect(onSave).toHaveBeenCalledExactlyOnceWith(validReview, 'solve-1', 0.5);

    const corrected = solvedReview();
    const resend = () => sendFrom({ type: 'cuberoot:video-review:save', id: 'solve-1', start: 0.5, review: corrected });
    await resend();
    corrected.notation!.analysis.cameraOpeningRotation = 'y';
    corrected.notation!.analysis.result.openingRotation = 'y';
    await resend();
    await resend();
    expect(onSave).toHaveBeenCalledTimes(3);
    expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ notation: expect.objectContaining({
      analysis: expect.objectContaining({ cameraOpeningRotation: 'y' }),
    }) }), 'solve-1', 0.5);

    // share-reserve from foreign origin is ignored
    vi.mocked(fakeWindow.postMessage).mockClear();
    await sendFrom({ type: 'cuberoot:video-review:share-reserve', requestId: 'r-evil', snapshot: validSnapshot }, 'https://evil.example');
    expect(fetcher).not.toHaveBeenCalled();

    // share-reserve with valid origin attaches Bearer token in parent and never sends token to iframe
    await sendFrom({ type: 'cuberoot:video-review:share-reserve', requestId: 'r-1', snapshot: validSnapshot });
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    expect(fetcher).toHaveBeenCalledWith(
      'https://api.cuberoot.me/v1/timer/video-shares',
      expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer secret-host-token' }) }),
    );
    expect(fakeWindow.postMessage).toHaveBeenCalledWith(
      { type: 'cuberoot:video-review:share-response', requestId: 'r-1', status: 201, id: 'v_abcdef123456' },
      origin,
    );
    expect(JSON.stringify(vi.mocked(fakeWindow.postMessage).mock.calls)).not.toContain('secret-host-token');

    // share-upload validates share ID and uploads blob through host shareTransport
    vi.mocked(fakeWindow.postMessage).mockClear();
    await sendFrom({ type: 'cuberoot:video-review:share-upload', requestId: 'u-bad', id: '../evil', file: new Blob(['x']) });
    expect(fakeWindow.postMessage).toHaveBeenCalledWith(
      { type: 'cuberoot:video-review:share-response', requestId: 'u-bad', status: 400 },
      origin,
    );
    await sendFrom({ type: 'cuberoot:video-review:share-upload', requestId: 'u-1', id: 'v_abcdef123456', file: new Blob(['mp4']) });
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    expect(fakeWindow.postMessage).toHaveBeenCalledWith(
      { type: 'cuberoot:video-review:share-response', requestId: 'u-1', status: 204 },
      origin,
    );

    // share-copy validates trusted share URL
    vi.mocked(fakeWindow.postMessage).mockClear();
    await sendFrom({ type: 'cuberoot:video-review:share-copy', requestId: 'c-bad', text: 'https://evil.example/timer?video=v_abcdef123456' });
    expect(copy).not.toHaveBeenCalled();
    expect(fakeWindow.postMessage).toHaveBeenCalledWith(
      { type: 'cuberoot:video-review:share-response', requestId: 'c-bad', ok: false },
      origin,
    );
    await sendFrom({ type: 'cuberoot:video-review:share-copy', requestId: 'c-1', text: 'https://cuberoot.me/timer?video=v_abcdef123456' });
    await act(async () => { await Promise.resolve(); });
    expect(copy).toHaveBeenCalledWith('https://cuberoot.me/timer?video=v_abcdef123456');
    expect(fakeWindow.postMessage).toHaveBeenCalledWith(
      { type: 'cuberoot:video-review:share-response', requestId: 'c-1', ok: true },
      origin,
    );

    // Signed-out host replies 401
    authToken = null;
    vi.mocked(fakeWindow.postMessage).mockClear();
    await sendFrom({ type: 'cuberoot:video-review:share-reserve', requestId: 'r-401', snapshot: validSnapshot });
    expect(fakeWindow.postMessage).toHaveBeenCalledWith(
      { type: 'cuberoot:video-review:share-response', requestId: 'r-401', status: 401 },
      origin,
    );

    // formatOpen dismiss closes format sheet instead of dismissing dialog
    vi.mocked(fakeWindow.postMessage).mockClear();
    await sendFrom({ type: 'cuberoot:video-review:viewfinder', active: true });
    await sendFrom({ type: 'cuberoot:video-review:format', open: true });
    await act(async () => { dismiss?.(); });
    expect(onClose).not.toHaveBeenCalled();
    expect(fakeWindow.postMessage).toHaveBeenCalledWith({ type: 'cuberoot:video-review:close-format' }, origin);
    await sendFrom({ type: 'cuberoot:video-review:format', open: false });
    await act(async () => { dismiss?.(); });
    expect(onClose).toHaveBeenCalledOnce();
  } finally {
    await act(async () => root.unmount());
    container.remove();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
  expect(visibility.mock.calls).toEqual([[true], [false]]);
});

it('shows importing feedback, forwards transform to reconstruct & player, and supports reliable PNG download & copy', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  const exportSpy = vi.spyOn(exportImage, 'exportReconImages').mockResolvedValue([
    { color: 'black', blob: new Blob(['png-bytes'], { type: 'image/png' }) },
  ]);
  const context = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const playback = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  const load = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-png');
  const revokeUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    expect(this.isConnected).toBe(true);
  });
  Object.defineProperty(document, 'fonts', { value: { ready: Promise.resolve(), load: async () => [{}] }, configurable: true });

  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  let resolvePick!: (movie: Awaited<ReturnType<NativeReviewProcessing['pick']>>) => void;
  let notifyImporting: ((importing: boolean) => void) | undefined;
  const reconstruct = vi.fn<NativeReviewProcessing['reconstruct']>(async () => ({
    text: 'R U // cross',
    scramble: "U' R'",
    timeline: [{ offset: 1, timestampMs: 1000 }],
    openingMs: 0,
  }));
  const copy = vi.fn(async () => {});
  const reserve = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ id: 'v_123456789abc' }), { status: 201 }));
  const processing: NativeReviewProcessing = {
    pick: vi.fn<NativeReviewProcessing['pick']>((_session, _source, _formats, _labels, selection) => {
      notifyImporting = selection?.onImporting;
      return new Promise(resolve => { resolvePick = resolve; });
    }),
    thumbnails: vi.fn(async () => []),
    uploadMovie: vi.fn(async () => 204),
    reconstruct,
    release: vi.fn(async () => {}),
  };
  try {
    await act(async () => root.render(createElement(InstalledTimerVideoReview, {
      language: 'en',
      origin: 'https://cuberoot.me',
      scramble: '',
      appearance: null,
      processing,
      shareTransport: { origin: 'https://cuberoot.me', apiUrl: p => p, fetcher: reserve, token: () => 'tok', copy },
      onClose() {},
      onDismissChange() {},
    })));
    await act(async () => { vi.advanceTimersByTime(10); });
    expect(document.querySelector('.installed-video-review')).toBeNull();

    // Native picker reports import in progress (e.g. iCloud / SAF copy)
    await act(async () => { notifyImporting?.(true); });
    const status = document.querySelector('.installed-video-review [role=status][aria-busy="true"]');
    expect(status?.textContent).toContain('Importing video');

    // Import completes -> trim view opens
    await act(async () => {
      resolvePick({ source: 'library', id: 'clip-rot', url: 'capacitor://localhost/rot.mp4', duration: 3, fps: Number.NaN, width: 1280, height: 720 });
    });
    expect(document.querySelector('[aria-busy="true"]')).toBeNull();

    // The picker returned no usable frame rate. Both stepping directions must still work.
    const step = (name: string) => act(async () => document.querySelector<HTMLButtonElement>(`button[aria-label="${name} frame"]`)!.click());
    await step('Next');
    expect(document.querySelector('video')?.currentTime).toBeCloseTo(1 / 30, 6);
    await step('Previous');
    expect(document.querySelector('video')?.currentTime).toBe(0);

    // Rotate 90 degrees and flip horizontally before reconstructing
    const rotateBtn = document.querySelector<HTMLButtonElement>('button[aria-label^="Rotate 90"]')!;
    const flipHBtn = document.querySelector<HTMLButtonElement>('button[aria-label="Flip Horizontal"]')!;
    await act(async () => { rotateBtn.click(); });
    await act(async () => { flipHBtn.click(); });

    const reconstructBtn = [...document.querySelectorAll('button')].find(b => b.textContent === 'Reconstruct')!;
    await act(async () => { reconstructBtn.click(); await vi.dynamicImportSettled(); });
    expect(reconstruct).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'clip-rot',
        transform: { rotation: 90, flipH: true, flipV: false },
      }),
      expect.any(Function),
      expect.any(Function),
    );

    // TimerMoviePlayer applies the transform in result view
    const transformedPlayer = document.querySelector<HTMLElement>('.timer-movie-transformed');
    expect(transformedPlayer?.dataset.transform).toBe('rotate(90deg) scaleX(-1)');

    const share = document.querySelector<HTMLButtonElement>('button[aria-label="Share review and original video"]')!;
    await act(async () => share.click());
    expect(JSON.parse(String(reserve.mock.calls[0][1]?.body)).transform).toEqual({ rotation: 90, flipH: true, flipV: false });

    // Scramble copy routes through shareTransport.copy
    const scrambleBtn = document.querySelector<HTMLButtonElement>('.recon-scramble-copy')!;
    await act(async () => { scrambleBtn.click(); });
    expect(copy).toHaveBeenCalledWith("U' R'");

    // PNG download appends anchor to DOM and delays URL.revokeObjectURL
    const pngTrigger = document.querySelector<HTMLButtonElement>('button[aria-label="Download PNG"]')!;
    await act(async () => { pngTrigger.click(); });
    const blackOption = [...document.querySelectorAll('button, [role=option], [role=menuitem]')].find(el => el.textContent === 'Black text') as HTMLElement | undefined;
    expect(blackOption).toBeDefined();
    await act(async () => {
      blackOption!.click();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(exportSpy).toHaveBeenCalledOnce();
    expect(createUrl).toHaveBeenCalled();
    expect(anchorClick).toHaveBeenCalledOnce();
    expect(revokeUrl).not.toHaveBeenCalled();
    await act(async () => { vi.advanceTimersByTime(10000); });
    expect(revokeUrl).toHaveBeenCalledWith('blob:mock-png');
  } finally {
    exportSpy.mockRestore();
    await act(async () => root.unmount());
    container.remove();
    anchorClick.mockRestore();
    createUrl.mockRestore();
    revokeUrl.mockRestore();
    pause.mockRestore();
    playback.mockRestore();
    context.mockRestore();
    load.mockRestore();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it.each([false, true])('protects a pending picker and discards late imports (copying: %s)', async copying => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const root = createRoot(document.createElement('div'));
  const close = vi.fn();
  let dismiss: (() => boolean) | null = null;
  let finish!: (movie: Awaited<ReturnType<NativeReviewProcessing['pick']>>) => void;
  const pick = vi.fn<NativeReviewProcessing['pick']>((_session, _source, _formats, _labels, selection) => {
    if (copying) selection?.onImporting?.(true);
    return new Promise(resolve => { finish = resolve; });
  });
  const processing: NativeReviewProcessing = {
    pick, thumbnails: vi.fn(), reconstruct: vi.fn(), release: vi.fn(async () => {}),
  };
  try {
    await act(async () => root.render(createElement(InstalledTimerVideoReview, {
      language: 'en', origin: 'https://cuberoot.me', scramble: '', appearance: null,
      processing, onClose: close, onDismissChange: next => { dismiss = next; },
    })));
    await act(async () => { vi.advanceTimersByTime(10); });
    await act(async () => { dismiss?.(); });
    expect(close).not.toHaveBeenCalled();
    if (copying) {
      const prompt = document.querySelector('.timer-video-confirm-exit');
      expect(prompt?.textContent).toContain('Discard and leave');
      await act(async () => { dismiss?.(); });
      expect(document.querySelector('.timer-video-confirm-exit')).toBeNull();
      expect(close).not.toHaveBeenCalled();
    }
    const session = pick.mock.calls[0][0];
    await act(async () => root.render(null));
    expect(processing.release).toHaveBeenCalledWith(session);
    vi.mocked(processing.release).mockClear();
    // Cancellation can suppress the movie ID even though a native file was created.
    await act(async () => finish(copying ? { id: 'late', url: 'blob:late', duration: 3, fps: 30, width: 640, height: 480 } : undefined));
    expect(processing.release).toHaveBeenCalledWith(session);
    expect(processing.thumbnails).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
