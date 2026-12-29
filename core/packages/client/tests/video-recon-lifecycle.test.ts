// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { openVideoFile, type VideoFileSource } from '@/lib/video-recon/engine/frame-stream';
import { VideoResultCache } from '@/lib/video-recon/engine/video-result-cache';
import { DetectionRecording } from '@/lib/video-recon/engine/detection-recording';
import { createVideoWorkspace } from '@/lib/video-recon/workspace';

vi.mock('@/lib/video-recon/engine/frame-stream', async original => ({
  ...await original<typeof import('@/lib/video-recon/engine/frame-stream')>(),
  openVideoFile: vi.fn(),
}));
vi.mock('@/lib/video-recon/engine/frame-presenter', () => ({
  FramePresenter: class {
    captureFrame() {}
    releaseFrame() {}
    clear() {}
  },
}));
vi.mock('@/lib/video-recon/engine/pose-fitter', () => ({
  PoseFitter: class {
    async fit() { return { sourceFrame: 0, bank: [], wireframes: [[[1, 2]]] }; }
    async flush() {}
    dispose() {}
  },
}));
let failSearch: (reason: string) => void;
vi.mock('@/lib/video-recon/engine/move-search', () => ({
  MoveSearch: class {
    config: unknown;
    constructor(_base: string, config: unknown, _done: unknown, fail: typeof failSearch) {
      this.config = config;
      failSearch = fail;
    }
    submit() {}
    startDeadline() {}
    dispose() {}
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
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({
    version: 3, bbox: {}, tracking: {}, layout: 'NCHW-xywh-classes-keypoint',
    classes: Array(9), keypointShape: [1, 3], classThresholds: [], variants: [],
  })));
  vi.stubGlobal('Worker', class {
    onmessage?: (event: { data: object }) => void;
    postMessage({type}: {type: string}) {
      const data = type === 'init' ? { type: 'ready' } : { type: 'result', result: {} };
      queueMicrotask(() => this.onmessage?.({ data }));
    }
    terminate() {}
  });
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
