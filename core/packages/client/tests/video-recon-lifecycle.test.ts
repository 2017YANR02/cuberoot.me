// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { openVideoFile, type VideoFileSource } from '@/lib/video-recon/engine/frame-stream';
import { VideoResultCache } from '@/lib/video-recon/engine/video-result-cache';
import { DetectionRecording } from '@/lib/video-recon/engine/detection-recording';
import * as reviewCache from '@/lib/video-recon/engine/timer-file-review-cache';
import type { MoveSearchResult } from '@/lib/video-recon/engine/move-search-types';
import { createVideoWorkspace } from '@/lib/video-recon/workspace';

vi.mock('@/lib/video-recon/engine/frame-stream', async original => ({
  ...await original<typeof import('@/lib/video-recon/engine/frame-stream')>(),
  openVideoFile: vi.fn(),
}));
vi.mock('@/lib/video-recon/engine/frame-presenter', () => ({
  FramePresenter: class {
    captureFrame() {}
    redraw() {}
    releaseFrame() {}
    clear() {}
  },
}));
vi.mock('@/lib/video-recon/engine/pose-fitter', () => ({
  PoseFitter: class {
    async fit(_result: unknown, _reset: boolean, timestamp: number) {
      const sourceFrame = Math.round(timestamp * 1000);
      return { sourceFrame, pose: {}, bank: [{ axis: 0, params: [timestamp, 0, 0], angles: [0, 0, 0] }],
        wireframes: [[[[sourceFrame, 2], [5, 6], [8, 9]]]] };
    }
    async flush() {}
    dispose() {}
  },
}));
const searchConfig = vi.fn(), disposeSearch = vi.fn();
let finishSearch: (result: MoveSearchResult) => void;
function finishReview(withGap = false) {
  finishSearch({
    status: 'solved', frames_received: 3, frames_prepared: 3, frames_searchable: 3, blocked: 0, pending: 0,
    inferred_scramble: 'R', stats: { evaluated_states: 1, furthest_frames: 3, branch_stage: 0 },
    flagged_frames: withGap ? [{ frame: 33, reason: 'uncertain' }] : [],
    steps: [{ frame_index: withGap ? 33 : 67, pose_flagged: withGap, geometry_option_index: 0, state_moves: ["R'"] }],
    solved_frame_index: 67, ended: true,
  });
}
let failSearch: (reason: string) => void;
vi.mock('@/lib/video-recon/engine/move-search', () => ({
  MoveSearch: class {
    config: unknown;
    constructor(_base: string, config: unknown, done: typeof finishSearch, fail: typeof failSearch) {
      this.config = config;
      searchConfig(config);
      failSearch = fail;
      finishSearch = done;
    }
    submit() {}
    startDeadline() {}
    dispose() { disposeSearch(); }
    async end() {}
  },
}));

function movie() {
  return {
    duration: 4, sourceFps: 30, videoSize: { width: 1280, height: 720 },
    next: vi.fn().mockResolvedValue(null), preview: vi.fn().mockResolvedValue(null), previewAdjacent: vi.fn(),
    async *thumbnails() { /* No thumbnails. */ },
    seek: vi.fn(), close: vi.fn(),
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('drops a late decoder and the last snapshot after the workspace is closed', async () => {
  const workspace = createVideoWorkspace(document.createElement('canvas'), 'detector');
  const decoder = Promise.withResolvers<VideoFileSource>();
  vi.mocked(openVideoFile).mockReturnValueOnce(decoder.promise);
  const file = new File(['x'], 'late.mp4', { type: 'video/mp4' });
  const opening = workspace.openFile(file);
  await Promise.resolve();
  expect(workspace.getSnapshot().sourceFile).toBe(file);
  workspace.cleanup();
  const source = movie();
  decoder.resolve(source);
  await opening;
  expect(source.close).toHaveBeenCalledOnce();
  expect(workspace.getSnapshot().sourceFile).toBeUndefined();
});

it('bounds detector frames to the current attempt without hashing or journaling the movie', async () => {
  stubDetector();
  const file = Object.assign(new File(['x'], 'large.mp4', { type: 'video/mp4' }), { arrayBuffer: vi.fn() });
  Object.defineProperty(file, 'size', { value: 1024 ** 3 });
  const first = movie(), second = movie();
  vi.mocked(openVideoFile).mockResolvedValueOnce(first).mockResolvedValueOnce(second);
  const put = vi.spyOn(VideoResultCache.prototype, 'put');
  const append = vi.spyOn(DetectionRecording.prototype, 'append');
  const workspace = createVideoWorkspace(document.createElement('canvas'), 'detector');
  async function analyze(source: ReturnType<typeof movie>) {
    source.next.mockResolvedValueOnce({ bitmap: { width: 1280, height: 720, close() {} }, timestamp: 0 });
    await workspace.beginReconstruction();
    await vi.waitFor(() => expect(workspace.getSnapshot().result?.fittedPose?.wireframes).toHaveLength(1));
    failSearch('Retry');
    await vi.waitFor(() => expect(workspace.getSnapshot().reviewLength).toBe(1));
    const index = put.mock.calls.length - 1;
    const cache = put.mock.contexts[index], key = put.mock.calls[index][0];
    if (!(cache instanceof VideoResultCache)) throw new Error('Expected the active review cache');
    expect(cache.count(key)).toBe(1);
    return () => expect(cache.count(key)).toBe(0);
  }
  try {
    await workspace.loadModel();
    await workspace.openFile(file);
    const afterRetry = await analyze(first);
    await workspace.editSolveRange();
    afterRetry();
    expect(workspace.getSnapshot().result).toBeUndefined();
    const afterSwitch = await analyze(first);
    await workspace.openFile(new File(['y'], 'next.mp4', { type: 'video/mp4' }));
    afterSwitch();
    expect(first.close).toHaveBeenCalledOnce();
    const afterClose = await analyze(second);
    workspace.cleanup();
    afterClose();
    expect(second.close).toHaveBeenCalledOnce();
    expect(workspace.getSnapshot()).toMatchObject({ sourceFile: undefined, result: undefined, projectedTimeline: [] });
    expect(file.arrayBuffer).not.toHaveBeenCalled();
    expect(append).not.toHaveBeenCalled();
  } finally {
    workspace.cleanup();
  }
});

it.each([0, 1])('keeps the complete file timeline when GPU frame %i is retried on CPU', async failedIndex => {
  vi.stubGlobal('isSecureContext', true);
  Object.defineProperty(navigator, 'gpu', { value: { requestAdapter: async () => ({}) }, configurable: true });
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({
    version: 3, bbox: {}, tracking: {}, layout: 'NCHW-xywh-classes-keypoint',
    classes: Array(9), keypointShape: [1, 3], classThresholds: [], variants: [],
  })));
  const providers: string[] = [];
  const frames: ImageBitmap[] = [];
  const stopped = vi.fn();
  vi.stubGlobal('Worker', class {
    onmessage?: (event: {data: object}) => void;
    postMessage(message: import('@/lib/video-recon/engine/detector').WorkerRequest) {
      if (message.type === 'native-pose-result') return;
      if (message.type === 'init') providers.push(message.backend);
      else frames.push(message.bitmap);
      const data = message.type === 'init' ? { type: 'ready' }
        : providers.at(-1) === 'webgpu' && frames.length === failedIndex + 1 ? { type: 'error', message: 'Device lost', retry: message }
        : { type: 'result', result: { transform: { sourceWidth: 1280, sourceHeight: 720 } } };
      queueMicrotask(() => this.onmessage?.({ data }));
    }
    terminate = stopped;
  });
  const source = movie();
  const timestamps = [0, .033, .067];
  const bitmaps = timestamps.map((timestamp) => {
    const bitmap = { width: 1280, height: 720, close() {} };
    source.next.mockResolvedValueOnce({ bitmap, timestamp });
    return bitmap;
  });
  vi.mocked(openVideoFile).mockResolvedValueOnce(source);
  const workspace = createVideoWorkspace(document.createElement('canvas'), 'detector', vi.fn());
  const file = new File(['x'], 'gpu.mp4', { type: 'video/mp4' });
  try {
    await workspace.loadModel();
    await workspace.openFile(file);
    await workspace.beginReconstruction();
    await vi.waitFor(() => expect(workspace.getSnapshot().videoInputComplete).toBe(true));
    finishReview();
    await vi.waitFor(() => expect(workspace.getSnapshot().reconstructionComplete).toBe(true));
    expect(providers).toEqual(['webgpu', 'wasm']);
    expect(frames).toEqual([...bitmaps.slice(0, failedIndex), bitmaps[failedIndex], ...bitmaps.slice(failedIndex)]);
    expect(stopped).toHaveBeenCalledTimes(2);
    const view = workspace.getSnapshot();
    expect(view.measuredCubeTimeline?.map(row => row.timestamp)).toEqual(timestamps);
    expect(view.projectedTimeline.map(row => row.frame)).toEqual([0, 33, 67]);
    expect(view.projectedTimeline[0].pose.rotation).toEqual([0, 0, 0, 1]);
    expect(workspace.shareWireframes(file)?.map(row => row.timestamp)).toEqual(timestamps);
    expect(workspace.getSnapshot().status).toBe('ready');
  } finally {
    workspace.cleanup();
    Reflect.deleteProperty(navigator, 'gpu');
  }
});

function stubDetector() {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({
    version: 3, bbox: {}, tracking: {}, layout: 'NCHW-xywh-classes-keypoint',
    classes: Array(9), keypointShape: [1, 3], classThresholds: [], variants: [],
  })));
  vi.stubGlobal('Worker', class {
    onmessage?: (event: { data: object }) => void;
    postMessage({type}: {type: string}) {
      const data = type === 'init' ? { type: 'ready', models: ['detector'] } : { type: 'result', result: { transform: { sourceWidth: 1280, sourceHeight: 720 } } };
      queueMicrotask(() => this.onmessage?.({ data }));
    }
    terminate() {}
  });
}

it.each([
  { embedded: false, scramble: '', expected: undefined },
  { embedded: true, scramble: '', expected: true },
  { embedded: true, scramble: 'R', expected: undefined },
])('uses verified gap recovery for embedded blank openings only ($embedded, "$scramble")', async ({ embedded, scramble, expected }) => {
  stubDetector();
  const source = movie();
  source.next.mockResolvedValueOnce({ bitmap: { width: 1280, height: 720, close() {} }, timestamp: 0 });
  vi.mocked(openVideoFile).mockResolvedValueOnce(source);
  const workspace = createVideoWorkspace(document.createElement('canvas'), 'detector', undefined, undefined, embedded);
  try {
    await workspace.loadModel();
    await workspace.openLocalReview({ file: new File(['x'], 'review.mp4', { type: 'video/mp4' }), scramble });
    await workspace.beginReconstruction();
    expect(searchConfig.mock.lastCall?.[0].skip_failed_spans).toBe(expected);
  } finally { workspace.cleanup(); }
});

it.each(['decoding', 'searching'])('cancels a hidden detector while %s without losing the selected file and range', async phase => {
  stubDetector();
  const source = movie();
  const first = Promise.withResolvers<unknown>();
  const bitmap = { width: 1280, height: 720, close: vi.fn() };
  const frame = { bitmap, timestamp: 1 };
  source.next.mockReturnValueOnce(first.promise);
  vi.mocked(openVideoFile).mockResolvedValueOnce(source);
  const file = new File(['x'], 'review.mp4', { type: 'video/mp4' });
  const workspace = createVideoWorkspace(document.createElement('canvas'), 'detector');
  try {
    await workspace.loadModel();
    await workspace.openFile(file, undefined, { start: 1, end: 3 });
    const review = workspace.beginReconstruction();
    const searches = searchConfig.mock.calls.length;
    disposeSearch.mockClear();
    if (phase === 'decoding') {
      const hidden = workspace.suspendDetector();
      first.resolve(frame);
      await hidden;
      expect(bitmap.close).toHaveBeenCalledOnce();
      expect(searchConfig.mock.calls.length).toBe(searches);
    } else {
      first.resolve(frame);
      await review;
      await vi.waitFor(() => expect(workspace.getSnapshot().result).toBeDefined());
      await workspace.suspendDetector();
      expect(disposeSearch).toHaveBeenCalledOnce();
      failSearch('Cancelled search returned late');
    }
    await review;
    await vi.waitFor(() => expect(workspace.getSnapshot()).toMatchObject({
      running: false, sourceFile: file, solveStart: 1, solveEnd: 3, trimming: true,
      fileReviewId: undefined, searchError: '', result: undefined,
    }));
  } finally { workspace.cleanup(); }
});

it('reopens a timer file with smooth commit gaps and diagnostics, and reruns when recovery changes', async () => {
  stubDetector();
  vi.spyOn(reviewCache, 'reviewFileDigest').mockResolvedValue('same-movie');
  const file = new File(['x'], 'review.mp4', { type: 'video/mp4' });
  const analyze = async (skip: boolean) => {
    const source = movie();
    for (const timestamp of [0, .033, .067])
      source.next.mockResolvedValueOnce({ bitmap: { width: 1280, height: 720, close() {} }, timestamp });
    vi.mocked(openVideoFile).mockResolvedValueOnce(source);
    const workspace = createVideoWorkspace(document.createElement('canvas'), 'detector', vi.fn());
    try {
      await workspace.loadModel();
      await workspace.openFile(file);
      // The digest and worker fingerprint resolve independently of decoding.
      await new Promise(resolve => setTimeout(resolve, 0));
      workspace.setSkipFailedSpans(skip);
      await workspace.beginReconstruction();
      await vi.waitFor(() => expect(workspace.getSnapshot().videoInputComplete).toBe(true));
      if (source.next.mock.calls.length) finishReview(true);
      await vi.waitFor(() => expect(workspace.getSnapshot().reconstructionComplete).toBe(true));
      return { view: workspace.getSnapshot(), decoded: !!source.next.mock.calls.length };
    } finally {
      workspace.cleanup();
    }
  };
  try {
    const initial = await analyze(true);
    expect(initial.decoded).toBe(true);
    expect(initial.view.measuredCubeTimeline?.map(row => row.frame)).toEqual([0, 67]);
    expect(initial.view.projectedTimeline.map(row => row.frame)).toEqual([0, 33, 67]);
    expect(initial.view.frameIssues).toEqual([{ index: 1, timestamp: .033, reason: 'uncertain' }]);
    expect(initial.view.analysisProfile?.frames).toBe(3);
    const cached = await analyze(true);
    expect(cached.decoded).toBe(false);
    expect(cached.view.projectedTimeline).toEqual(initial.view.projectedTimeline);
    expect(cached.view.frameIssues).toEqual(initial.view.frameIssues);
    expect(cached.view.analysisProfile).toEqual(initial.view.analysisProfile);
    expect((await analyze(false)).decoded).toBe(true);
  } finally {
    sessionStorage.clear();
  }
});
