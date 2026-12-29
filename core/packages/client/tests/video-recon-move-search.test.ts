import { expect, it, vi } from 'vitest';
import { FrameSelector } from '@/lib/video-recon/engine/frame-stream';
import { PoseFitter } from '@/lib/video-recon/engine/pose-fitter';
import { MoveSearch } from '@/lib/video-recon/engine/move-search';
import type { Detection, FrameResult } from '@/lib/video-recon/engine/detector';
import type { FittedPose } from '@/lib/video-recon/engine/pose-types';
import { createSearchConfig } from '@/lib/video-recon/pose-fitter/runtime/reconstruction-policy.mjs';

it('recovers unsupported spans for native and timer inference without changing supplied scrambles or manual opt-out', async () => {
  const { configuration } = await import('@/lib/video-recon/native-review-runtime');
  const native = (scramble: string) => JSON.parse(configuration(scramble, 30, 0, 4)).config;
  expect(native('').skip_failed_spans).toBe(true);
  expect(native('R U').skip_failed_spans).toBeUndefined();
  const input = { scramble: '', inferScramble: true, camera: true };
  expect(createSearchConfig(input).skip_failed_spans).toBe(true);
  expect(createSearchConfig({ ...input, skipFailedSpans: false }).skip_failed_spans).toBeUndefined();
  expect(createSearchConfig({ ...input, scramble: 'R' }).skip_failed_spans).toBeUndefined();
});

it('closes blind video search when the decoded frames skip clock buckets', async () => {
  const postMessage = vi.fn();
  vi.stubGlobal('Worker', class {
    postMessage = postMessage;
    terminate() {}
  });
  const error = vi.fn();
  const config = createSearchConfig({ scramble: '', inferScramble: true, fps: 60, originSeconds: 4 });
  const search = new MoveSearch('http://localhost/vendor/video-recon/', config, vi.fn(), error, true);
  try {
    const first = Promise.withResolvers<FittedPose>();
    const fit: FittedPose = {
      bank: [], wireframe: [], pose: null, bootstrap: false, message: '', elapsedMs: 0,
      pose_flag_reason: null, pose_geometry_flag_reason: 'uncertain',
    };
    const detections = [0, 3, 8].map((classId): Detection => ({
      classId, score: 1, presence: 1, x: 0, y: 0, box: [0, 0, 1, 1],
    }));
    const result = { detections } as FrameResult;
    search.submit(4, result, first.promise);
    search.submit(4.01, result, Promise.resolve(fit));
    search.submit(4.1037, result, Promise.resolve(fit));
    const ended = search.end();
    await Promise.resolve();
    expect(postMessage.mock.calls.map(([request]) => request.type)).toEqual(['init', 'frame']);
    first.resolve(fit);
    await ended;

    const [, second, initial, end] = postMessage.mock.calls.map(([request]) => request);
    expect(second.frame).toEqual({
      sequence: 1, frame: 246, timestamp_ms: 4104, bank: [], landmark_count: 1,
      colors: ['white', 'green'], flagged: false, geometry_flagged: true,
    });
    expect(initial.frame).toMatchObject({ sequence: 0, frame: 240, timestamp_ms: 4000 });
    expect(end).toEqual({ type: 'end' });
    expect(error).not.toHaveBeenCalled();
  } finally {
    search.dispose();
    vi.unstubAllGlobals();
  }
});

it.each(['', 'R U'])('uses decoded time for fitting and dense search ordinals with scramble %j', async scramble => {
  const fps = 29.445727482678983;
  const config = createSearchConfig({ scramble, inferScramble: !scramble, fps, video: true, originSeconds: 2.055 });
  const postMessage = vi.fn();
  vi.stubGlobal('Worker', class { postMessage = postMessage; terminate() {} });
  const fitter = new PoseFitter('', {
    dispose() {},
    async execute(job) {
      if (job.type === 'prepare') return { candidates: [] };
      return { bank: [], wireframe: [], pose: null };
    },
  });
  const search = new MoveSearch('http://localhost/', config, vi.fn(), vi.fn(), true);
  const result = { transform: { sourceWidth: 640, sourceHeight: 480, cropWidth: 640, cropHeight: 480 }, detections: [] } as unknown as FrameResult;
  try {
    const selector = new FrameSelector(30);
    const timestamps = [2.055, 2.0551, 2.088333333333334, 2.119, 2.22].filter(time => selector.accept(time));
    expect(timestamps).toEqual([2.055, 2.088333333333334, 2.119, 2.22]);
    const fits = timestamps.map((time, i) => {
      const fit = fitter.fit(result, i === 0, time, fps, { scramble, turningStartFrame: null, video: true });
      search.submit(time, result, fit);
      return fit;
    });
    await fitter.flush();
    fitter.dispose(); // The timer releases CPU workers before its final move search.
    await search.end();
    const ticks = [2055, 2088, 2119, 2220];
    expect((await Promise.all(fits)).map(fit => fit.sourceFrame)).toEqual(ticks);
    const admitted = postMessage.mock.calls.map(([message]) => message).filter(message => message.type === 'frame');
    expect(admitted.map(({ frame }) => [frame.sequence, frame.frame, frame.timestamp_ms]).sort((a, b) => a[0] - b[0]))
      .toEqual(ticks.map((tick, i) => [i, tick, tick]));
    expect(config.fps).toBe(1000);
    expect(config.source_fps).toBe(fps);
    expect(postMessage).toHaveBeenLastCalledWith({ type: 'end' });
  } finally {
    search.dispose();
    fitter.dispose();
    vi.unstubAllGlobals();
  }
});

it('checks WASM memory before and after a batch and preserves other engine errors', async () => {
  const { runSearchRequest, SEARCH_MEMORY_ERROR } = await import('@/lib/video-recon/pose-fitter/runtime/search-memory.mjs');
  const engine = { memoryBytes: 10, call: vi.fn(() => ({ Ok: 'ready' })) };
  expect(() => runSearchRequest(engine, {}, 10)).toThrow(SEARCH_MEMORY_ERROR);
  expect(engine.call).not.toHaveBeenCalled();
  expect(runSearchRequest(engine, {}, 20)).toBe('ready');
  engine.call.mockImplementationOnce(() => { engine.memoryBytes = 20; return { Ok: 'running' }; });
  expect(() => runSearchRequest(engine, {}, 20)).toThrow(SEARCH_MEMORY_ERROR);
  engine.memoryBytes = 10;
  engine.call.mockImplementationOnce(() => { throw Error('Invalid opening move'); });
  expect(() => runSearchRequest(engine, {}, 20)).toThrow('Invalid opening move');
});

it.each(['worker', 'meeting keys'])('stops both search directions on a reverse %s limit', async kind => {
  const { ParallelSearch } = await import('@/lib/video-recon/pose-fitter/runtime/parallel-search.mjs');
  const { SEARCH_MEMORY_ERROR } = await import('@/lib/video-recon/pose-fitter/runtime/search-memory.mjs');
  const errors = vi.fn(), disposals = [vi.fn(), vi.fn()];
  const driver = new ParallelSearch({ maxMeetingKeys: 1, report() {}, error: errors, spawn(direction) {
    return { dispose: disposals[direction], async request(request) {
      if (request.type !== 'advance_side') return { stats: { evaluated_states: 0 } };
      if (!direction) return new Promise(() => {});
      if (kind === 'worker') throw Error(SEARCH_MEMORY_ERROR);
      return { stats: { evaluated_states: 1 }, meeting_states: [[1, 0, null, [1]], [2, 0, null, [2]]] };
    } };
  } });
  driver.request({ type: 'init', config: { state_limit: 100 } });
  driver.request({ type: 'end' });
  await vi.waitFor(() => expect(errors).toHaveBeenCalledWith(Error(SEARCH_MEMORY_ERROR)));
  disposals.forEach(dispose => expect(dispose).toHaveBeenCalledOnce());
});

it('terminates an unresponsive file search at its original deadline', async () => {
  const { RECONSTRUCTION_TIMEOUT_MS, RECONSTRUCTION_TIMEOUT_MESSAGE } = await import('@/lib/video-recon/engine/move-search-types');
  vi.useFakeTimers();
  const terminate = vi.fn(), error = vi.fn();
  vi.stubGlobal('Worker', class { postMessage() {} terminate = terminate; });
  try {
    const config = createSearchConfig({ scramble: '', inferScramble: true, fps: 30, video: true });
    const job = new MoveSearch('http://localhost/', config, vi.fn(), error, true);
    job.startDeadline();
    vi.advanceTimersByTime(RECONSTRUCTION_TIMEOUT_MS - 1);
    await job.end();
    expect(error).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(terminate).toHaveBeenCalledOnce();
    expect(error).toHaveBeenCalledWith(RECONSTRUCTION_TIMEOUT_MESSAGE);
  } finally { vi.unstubAllGlobals(); vi.useRealTimers(); }
});

it.each(['exhausted', 'state_limit', 'solved'])('retains the forward %s status when the reverse search fails later', async status => {
  const { ParallelSearch } = await import('@/lib/video-recon/pose-fitter/runtime/parallel-search.mjs');
  const results: string[] = [];
  const errors = vi.fn();
  let rejectBackward!: (reason: Error) => void;
  const reverse = new Promise<never>((_, reject) => { rejectBackward = reject; });
  const driver = new ParallelSearch({
    report: ({ result }) => results.push(result.status),
    error: errors,
    spawn: direction => ({
      dispose() {},
      async request(request) {
        if (request.type !== 'advance_side') return { stats: { evaluated_states: 0 } };
        if (direction === 1) return reverse;
        return { status, stats: { evaluated_states: 3 }, steps: [] };
      },
    }),
  });
  driver.request({ type: 'init', config: { state_limit: 100 } });
  driver.request({ type: 'end' });
  await new Promise(resolve => setTimeout(resolve, 0));
  rejectBackward(Error('Worker unavailable'));
  await vi.waitFor(() => expect(results.at(-1)).toBe(status));
  expect(errors).not.toHaveBeenCalled();
});

it.each(['solved', 'already_solved'])('publishes a complete forward %s path while the reverse batch is still running', async status => {
  const { ParallelSearch } = await import('@/lib/video-recon/pose-fitter/runtime/parallel-search.mjs');
  const reverse = Promise.withResolvers<never>();
  const report = vi.fn(), error = vi.fn(), disposed = [vi.fn(), vi.fn()];
  const driver = new ParallelSearch({
    report, error,
    spawn: direction => ({
      dispose() {
        disposed[direction]();
        if (direction) reverse.reject(Error('Search disposed'));
      },
      async request(request) {
        if (request.type !== 'advance_side') return { stats: { evaluated_states: 0 } };
        if (direction) return reverse.promise;
        return { status, stats: { evaluated_states: 7 }, steps: [] };
      },
    }),
  });
  driver.request({ type: 'init', config: { state_limit: 100 } });
  driver.request({ type: 'end' });
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(report.mock.calls.at(-1)?.[0].result).toMatchObject({
    status, join_frame_index: null, stats: { forward_expanded: 7, backward_expanded: 0 },
  });
  disposed.forEach(dispose => expect(dispose).toHaveBeenCalledOnce());
  expect(error).not.toHaveBeenCalled();
});

it('keeps live recovery ticks ordered and dense across duplicate milliseconds and failed fits', async () => {
  const postMessage = vi.fn();
  vi.stubGlobal('Worker', class { postMessage = postMessage; terminate() {} });
  const error = vi.fn();
  const config = createSearchConfig({ camera: true, scramble: '', inferScramble: true, fps: 30 });
  const search = new MoveSearch('http://localhost/', config, vi.fn(), error);
  const fit = { bank: [] } as unknown as FittedPose;
  const first = Promise.withResolvers<FittedPose>();
  const frame = { detections: [] } as unknown as FrameResult;
  try {
    search.submit(4, frame, first.promise);
    search.submit(4.0003, frame, Promise.resolve(fit));
    search.submit(4.038, frame, Promise.reject(new Error('one bad frame')));
    search.submit(4.076, frame, Promise.resolve(fit));
    search.submit(4.101, frame, Promise.resolve(fit));
    const ended = search.end();
    first.resolve(fit);
    await ended;
    expect(error).not.toHaveBeenCalled();
    const frames = postMessage.mock.calls.map(([m]) => m).filter(m => m.type === 'frame');
    expect(frames.map(({frame}) => [frame.sequence, frame.frame, frame.timestamp_ms])).toEqual([
      [0, 4000, 4000], [1, 4076, 4076], [2, 4101, 4101],
    ]);
    expect(postMessage).toHaveBeenLastCalledWith({ type: 'end' });
  } finally {
    search.dispose();
    vi.unstubAllGlobals();
  }
});
