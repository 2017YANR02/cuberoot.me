// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { createVideoWorkspace } from '@/lib/video-recon/workspace';
import { openVideoFile } from '@/lib/video-recon/engine/frame-stream';
import { exclusionPixels } from '@/lib/video-recon/engine/source-crop';
import { previewPixels } from '@/lib/video-recon/multi/cube-preview';
import { reviewMultiVideo } from '@/lib/video-recon/multi/client';
import { videoPuzzle, type MultiResult, type VideoEvent } from '@/lib/video-recon/multi/types';

vi.mock('@/lib/video-recon/engine/frame-stream', async original => ({
  ...await original<typeof import('@/lib/video-recon/engine/frame-stream')>(),
  openVideoFile: vi.fn(),
}));
vi.mock('@/lib/video-recon/multi/client', () => ({ reviewMultiVideo: vi.fn() }));
const paint = vi.hoisted(() => vi.fn());
vi.mock('@/lib/video-recon/engine/frame-presenter', async original => ({
  ...await original<typeof import('@/lib/video-recon/engine/frame-presenter')>(),
  FramePresenter: class { clear() {} captureFrame() {} presentFrame = paint; presentPixels = paint; },
}));

function decoder(duration: number) {
  return {
    duration, sourceFps: 60, videoSize: { width: 1280, height: 720 },
    next: vi.fn().mockResolvedValue(null), preview: vi.fn().mockResolvedValue(null), previewAdjacent: vi.fn(),
    async *thumbnails() { /* No previews needed for session tests. */ },
    seek: vi.fn(), close: vi.fn(),
  };
}

function result(event: VideoEvent): MultiResult {
  return {
    event, puzzle: videoPuzzle(event), status: 'partial', issue: 'ambiguous', scramble: '',
    moves: [{ token: 'R', start: 1.3, end: 1.5, uncertain: true }],
    frameTimes: [1.21, 1.37, 1.59], frames: 3, elapsedMs: 25, coverage: .75,
  };
}

const movie = new File(['local video'], 'solve.mp4', { type: 'video/mp4' });

afterEach(() => { vi.resetAllMocks(); vi.unstubAllGlobals(); });

it('covers touched pixels and only clips an exclusion at the original image boundaries', () => {
  expect(exclusionPixels([
    { x: .1, y: .4, width: .2, height: .6 },
    { x: -.03, y: .703, width: .114, height: .32 },
    { x: 0, y: 0, width: 1, height: 1 },
    { x: 1, y: .4, width: .2, height: .6 },
    { x: NaN, y: 0, width: 1, height: 1 },
  ], 100, 50)).toEqual([
    { x: 10, y: 20, width: 20, height: 30 },
    { x: 0, y: 35, width: 9, height: 15 },
    { x: 0, y: 0, width: 100, height: 50 },
  ]);
});

it.each(['locating', 'moving', 'tracked', 'replaced'])('keeps the right preview when auto-start outruns decoding (%s)', async phase => {
  const workspace = createVideoWorkspace(document.createElement('canvas'), 'detector');
  const source = decoder(6);
  const frame = Promise.withResolvers<{ timestamp: number; bitmap: { width: number; height: number; close(): void } }>();
  const review = Promise.withResolvers<MultiResult>();
  source.preview.mockReturnValueOnce(frame.promise);
  vi.mocked(openVideoFile).mockResolvedValueOnce(source).mockResolvedValueOnce(decoder(6));
  vi.mocked(reviewMultiVideo).mockReturnValueOnce(review.promise);
  try {
    workspace.setVideoEvent('444');
    const openingFrame = phase === 'locating' ? undefined : document.createElement('canvas');
    const opening = workspace.openLocalReview({
      file: movie, scramble: 'Rw', range: { start: 1, end: 5 }, autoStart: true, openingFrame,
      crop: { x: .1, y: .1, width: .8, height: .8 },
    });
    expect(paint).toHaveBeenCalledTimes(openingFrame ? 1 : 0);
    paint.mockClear();
    await vi.waitFor(() => expect(reviewMultiVideo).toHaveBeenCalledOnce());
    const [request, progress, signal] = vi.mocked(reviewMultiVideo).mock.calls[0];
    expect(request).not.toHaveProperty('openingFrame');
    if (phase === 'moving') {
      for (const value of [10, 20]) {
        const data = new Uint8ClampedArray(4 * 3 * 4);
        data[4 * (4 + 1)] = value;
        const crop = previewPixels({ width: 4, height: 3, time: 1, data }, 480, { x: 1, y: 1, width: 2, height: 1 });
        const trackingFrame = { ...crop, colorSpace: 'srgb' as const };
        progress({ phase: 'tracking', fraction: value / 100, frames: 500, trackingFrame });
        expect(paint).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({
          data: new Uint8ClampedArray([value, 0, 0, 255, 0, 0, 0, 255]),
        }));
      }
      expect(paint).toHaveBeenCalledTimes(2);
      paint.mockClear();
    }
    progress({ phase: 'tracking', fraction: .3, frames: 500, preview: phase === 'tracked' ? {
      time: 1.1, reverse: false, state: '', rgb: '',
      pose: { x: .5, y: .5, scale: .1, right: [1, 0, 0], up: [0, 1, 0], toward: [0, 0, 1], perspective: 0 },
    } : undefined });
    if (phase === 'replaced') await workspace.openFile(new File(['next'], 'next.mp4', { type: 'video/mp4' }));
    expect(signal.aborted).toBe(phase === 'replaced');
    const close = vi.fn();
    frame.resolve({ timestamp: 1, bitmap: { width: 1280, height: 720, close } });
    await opening;
    expect(paint).toHaveBeenCalledTimes(phase === 'locating' ? 1 : 0);
    expect(close).toHaveBeenCalledOnce();
  } finally {
    workspace.cleanup();
    review.resolve(result('444'));
  }
});

it('discards a pending 3×3 first frame if a different event is selected during decoding', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({
    version: 3, bbox: {}, tracking: {}, layout: 'NCHW-xywh-classes-keypoint',
    classes: Array(9), keypointShape: [1, 3], classThresholds: [], variants: [],
  })));
  vi.stubGlobal('Worker', class {
    onmessage?: (event: { data: object }) => void;
    postMessage() { queueMicrotask(() => this.onmessage?.({ data: { type: 'ready' } })); }
    terminate() {}
  });
  const workspace = createVideoWorkspace(document.createElement('canvas'), 'detector');
  const source = decoder(6);
  const pending = Promise.withResolvers<{ timestamp: number; bitmap: { close(): void } }>();
  const close = vi.fn();
  source.next.mockReturnValueOnce(pending.promise);
  vi.mocked(openVideoFile).mockResolvedValueOnce(source).mockResolvedValueOnce(decoder(6));
  vi.mocked(reviewMultiVideo).mockResolvedValueOnce(result('222'));
  try {
    await workspace.loadModel();
    await workspace.openFile(movie, undefined, { start: 1, end: 5 });
    const first = workspace.beginReconstruction();
    expect(source.next).toHaveBeenCalledOnce();
    workspace.setVideoEvent('222');
    pending.resolve({ timestamp: 1, bitmap: { close } });
    await first;
    await vi.waitFor(() => expect(workspace.getSnapshot()).toMatchObject({
      sourceFile: movie, trimming: true, videoEvent: '222', fileReviewId: undefined, solveStart: 1, solveEnd: 5,
    }));
    expect(source.close).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledOnce();
    await workspace.beginReconstruction();
    expect(vi.mocked(reviewMultiVideo).mock.calls[0][0]).toMatchObject({ event: '222', start: 1, end: 5 });
  } finally { workspace.cleanup(); }
});

it('translates LowCubes FTO axes only once, preserving the original scramble through retries', async () => {
  const workspace = createVideoWorkspace(document.createElement('canvas'), 'detector');
  vi.mocked(openVideoFile).mockResolvedValue(decoder(6));
  vi.mocked(reviewMultiVideo).mockResolvedValue(result('fto'));
  const input = "U R' U' Rs' U R U' Rs";
  const translated = "F BR' F' Ls F BR F' Ls'";
  try {
    workspace.setVideoEvent('fto');
    workspace.setScramble(input);
    await workspace.openFile(movie);
    await workspace.beginReconstruction();
    expect(vi.mocked(reviewMultiVideo).mock.calls[0][0].scramble).toBe(input);
    await workspace.editSolveRange();
    workspace.setFtoNotation('lowcubes');
    await workspace.beginReconstruction();
    expect(vi.mocked(reviewMultiVideo).mock.calls[1][0].scramble).toBe(translated);
    workspace.setFtoNotation('simulator');
    await vi.waitFor(() => expect(workspace.getSnapshot()).toMatchObject({
      ftoNotation: 'lowcubes', initialScramble: input, detectorScramble: translated,
    }));
    await workspace.editSolveRange();
    await workspace.beginReconstruction();
    expect(vi.mocked(reviewMultiVideo).mock.calls[2][0].scramble).toBe(translated);
  } finally { workspace.cleanup(); }
});

it('cancels stale evidence on an event change and preserves the selected pixels and source times', async () => {
  const workspace = createVideoWorkspace(document.createElement('canvas'), 'detector');
  const pending = Promise.withResolvers<MultiResult>();
  vi.mocked(reviewMultiVideo).mockReturnValueOnce(pending.promise).mockResolvedValueOnce(result('fto'));
  vi.mocked(openVideoFile).mockImplementation(async () => decoder(6));
  const crop = { x: .15, y: .07, width: .45, height: .72 };
  const exclusions = [{ x: .18, y: .66, width: .12, height: .08 }];
  const transform = { rotation: 90, flipH: true, flipV: false } as const;
  const range = { start: 1.2, end: 4.8 };
  try {
    // File first: the default 3x3 session must remain usable before changing events.
    await workspace.openLocalReview({ file: movie, scramble: '', crop, range, transform, exclusions });
    workspace.setVideoEvent('444');
    workspace.setScramble(" Rw U' ");
    workspace.setVideoEvent('444bf');
    const running = workspace.beginReconstruction();
    await vi.waitFor(() => expect(reviewMultiVideo).toHaveBeenCalledOnce());
    const [request, progress, signal] = vi.mocked(reviewMultiVideo).mock.calls[0];
    expect(request).toEqual({
      file: movie, event: '444bf', scramble: "Rw U'", crop, transform, autoTrimmed: false, officialSeconds: undefined, exclusions, ...range,
      sourceSize: { width: 1280, height: 720 },
    });
    workspace.setVideoEvent('fto');
    expect(signal.aborted).toBe(true);
    progress({ phase: 'verifying', fraction: .99, frames: 3 });
    pending.resolve(result('444bf'));
    await running;
    await vi.waitFor(() => expect(workspace.getSnapshot()).toMatchObject({
      videoEvent: 'fto', trimming: true, sourceCrop: crop, sourceTransform: transform,
      solveStart: range.start, solveEnd: range.end, initialScramble: '', multiResult: undefined, multiProgress: undefined,
    }));
    await workspace.beginReconstruction();
    expect(vi.mocked(reviewMultiVideo).mock.calls[1][0]).toEqual({ ...request, event: 'fto', scramble: '' });
    expect(workspace.getSnapshot()).toMatchObject({ multiResult: result('fto'), searchResult: undefined, cubeSolved: false });
    await workspace.editSolveRange();
    expect(workspace.getSnapshot()).toMatchObject({ trimming: true, multiResult: undefined, reviewLength: 0 });
    await workspace.openFile(new File(['another video'], 'new.mp4', { type: 'video/mp4' }));
    await workspace.beginReconstruction();
    expect(vi.mocked(reviewMultiVideo).mock.calls[2][0]).not.toHaveProperty('exclusions');
  } finally { workspace.cleanup(); }
});

it('keeps a stopped recording through tab changes and seeks the actual sampled times', async () => {
  const navigation = Promise.withResolvers<void>();
  const accepted = vi.fn(() => navigation.promise);
  const workspace = createVideoWorkspace(document.createElement('canvas'), 'record', undefined, accepted);
  const source = decoder(98);
  vi.mocked(openVideoFile).mockResolvedValue(source);
  vi.mocked(reviewMultiVideo).mockResolvedValue(result('555bf'));
  try {
    workspace.setVideoEvent('555bf');
    workspace.setScramble('Rw U2');
    workspace.reviewRecordedFile('take', movie);
    await vi.waitFor(() => expect(workspace.getSnapshot().multiResult).toEqual(result('555bf')));
    // The URL may publish the previous mode before its update has settled.
    workspace.selectTab('record');
    navigation.resolve();
    await navigation.promise;
    workspace.selectTab('detector');
    expect(accepted).toHaveBeenCalledOnce();
    expect(workspace.getSnapshot()).toMatchObject({ activeTab: 'detector', sourceFile: movie, initialScramble: 'Rw U2', reviewLength: 3 });
    workspace.seekReviewIndex(2);
    await vi.waitFor(() => expect(source.seek).toHaveBeenCalledWith(1.59, { fullRate: true }));
    expect(source.close).not.toHaveBeenCalled();
    workspace.selectTab('record');
    expect(source.close).toHaveBeenCalledOnce();
  } finally { workspace.cleanup(); }
});

it.each(['333mbf', '777'] as const)('keeps %s recordings available for individual range selection', async event => {
  const workspace = createVideoWorkspace(document.createElement('canvas'), 'record', undefined, vi.fn());
  vi.mocked(openVideoFile).mockResolvedValue(decoder(event === '333mbf' ? 10 : 240));
  try {
    workspace.setVideoEvent(event);
    workspace.reviewRecordedFile('take', movie);
    await vi.waitFor(() => expect(workspace.getSnapshot()).toMatchObject({
      activeTab: 'detector', sourceFile: movie, videoEvent: event, trimming: true,
    }));
    expect(reviewMultiVideo).not.toHaveBeenCalled();
  } finally { workspace.cleanup(); }
});

it('waits for the recording tab transition before reopening a take for a corrected scramble', async () => {
  const navigation = Promise.withResolvers<void>();
  const accept = vi.fn(() => navigation.promise);
  const workspace = createVideoWorkspace(document.createElement('canvas'), 'record', undefined, accept);
  const retry = decoder(8);
  vi.mocked(openVideoFile).mockRejectedValueOnce(new Error('First decode failed')).mockResolvedValueOnce(retry);
  try {
    workspace.setScramble('R U');
    workspace.reviewRecordedFile('take', movie);
    await vi.waitFor(() => expect(workspace.getSnapshot()).toMatchObject({
      cameraRecordingPhase: 'error', cameraRecordingFile: movie, cameraRecordingScramble: 'R U', recordingReview: undefined,
    }));
    workspace.setScramble('F U');
    const opening = workspace.editRecordedFile();
    expect(accept).toHaveBeenCalledOnce();
    // The router may briefly publish the previous mode on the way to the detector.
    workspace.selectTab('detector');
    workspace.selectTab('record');
    workspace.selectTab('detector');
    expect(openVideoFile).toHaveBeenCalledOnce();
    navigation.resolve();
    await opening;
    await vi.waitFor(() => expect(workspace.getSnapshot()).toMatchObject({
      activeTab: 'detector', sourceFile: movie, initialScramble: 'F U', trimming: true, cameraRecordingFile: undefined,
    }));
    expect(retry.close).not.toHaveBeenCalled();
  } finally { workspace.cleanup(); }
});

it('keeps partial segments separate and stops each replay at its own boundary without changing playback speed', async () => {
  const workspace = createVideoWorkspace(document.createElement('canvas'), 'detector');
  const source = decoder(4);
  const times = [0, .5, .525, .55, .6, 1, 1.025, 1.05, 1.075, 1.1, 1.2, 2, 3];
  let cursor = 0;
  source.seek.mockImplementation(time => { cursor = times.findIndex(t => t >= time); });
  source.next.mockImplementation(async () => {
    const timestamp = times[cursor++];
    return timestamp === undefined ? null : { timestamp, bitmap: { width: 100, height: 100, close() {} } };
  });
  vi.mocked(openVideoFile).mockResolvedValue(source);
  vi.mocked(reviewMultiVideo).mockResolvedValue({
    ...result('222'), frameTimes: times, frames: times.length,
    segment: { kind: 'suffix', setup: "U' R'", start: 1, end: 1.2 },
    moves: [
      { token: 'R', start: 1, end: 1.05, uncertain: false },
      { token: 'U', start: 1.05, end: 1.1, uncertain: false },
    ],
    additionalSegments: [{
      segment: { kind: 'prefix', setup: 'U2', start: .5, end: .6 },
      initialGrip: 'x', moves: [{ token: 'F', start: .5, end: .55, uncertain: false }],
    }],
  });
  try {
    workspace.setVideoEvent('222');
    await workspace.openFile(movie);
    await workspace.beginReconstruction();
    await vi.waitFor(() => expect(workspace.getSnapshot().presentedTimestamp).toBe(1));
    workspace.changePlaybackSpeed(.5);
    await workspace.replayMove(0);
    await vi.waitFor(() => expect(workspace.getSnapshot()).toMatchObject({
      running: false, replayMoveIndex: 0, presentedTimestamp: 1.05, playbackSpeed: .5,
    }));
    await workspace.requestReview(1.1);
    await vi.waitFor(() => expect(workspace.getSnapshot()).toMatchObject({
      replayMoveIndex: undefined, presentedTimestamp: 1.1,
    }));
    await workspace.selectMultiSegment(1);
    await vi.waitFor(() => expect(workspace.getSnapshot()).toMatchObject({
      multiSegmentIndex: 1, presentedTimestamp: .5,
      activeMultiResult: { segment: { kind: 'prefix' }, initialGrip: 'x' },
      multiResult: { segment: { kind: 'suffix' }, additionalSegments: [{ initialGrip: 'x' }] },
    }));
    await workspace.replayMove(0);
    await vi.waitFor(() => expect(workspace.getSnapshot()).toMatchObject({
      running: false, replayMoveIndex: 0, presentedTimestamp: .55, playbackSpeed: .5,
    }));
    await workspace.selectMultiSegment(0);
    await vi.waitFor(() => expect(workspace.getSnapshot()).toMatchObject({
      replayMoveIndex: undefined, presentedTimestamp: 1, activeMultiResult: { segment: { kind: 'suffix' } },
    }));
    expect(workspace.getSnapshot().activeMultiResult?.initialGrip).toBeUndefined();
    expect(source.close).not.toHaveBeenCalled();
  } finally { workspace.cleanup(); }
});
