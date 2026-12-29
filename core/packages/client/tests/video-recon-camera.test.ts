import { describe, expect, it, vi } from 'vitest';
import { TIMER_CAMERA_END_VIEW_SECONDS, TIMER_SEARCH_LIMIT_MS } from '@/lib/video-recon/engine/cube-timer';
import type { FrameResult } from '@/lib/video-recon/engine/detector';
import type { FittedPose } from '@/lib/video-recon/engine/pose-types';
import type { MoveSearchResult } from '@/lib/video-recon/engine/move-search-types';
import { TimerReconstruction, type TimerSearchFactory } from '@/lib/video-recon/engine/timer-reconstruction';
import { CameraPreRoll, TimerCaptureGate } from '@/lib/video-recon/engine/timer-capture';
import { recordedFileReplay, timerReplayFrameId, TimerReplayStore } from '@/lib/video-recon/engine/timer-replay';
import { ParallelSearch } from '@/lib/video-recon/pose-fitter/runtime/parallel-search.mjs';

describe('camera reconstruction search', () => {
  it.each([
    { scramble: 'R', frame: 1400, retry: false },
    { scramble: 'U', frame: 1400, retry: true },
    { scramble: 'R', frame: 2500, retry: true },
  ])('verifies the full opening and the timed endpoint before accepting a live reverse result ($scramble at $frame)',
    async ({ scramble, frame, retry }) => {
      const update = vi.fn();
      const createSearch = vi.fn((_config: Parameters<TimerSearchFactory>[0], _publish: Parameters<TimerSearchFactory>[1]) => ({
        submit: vi.fn(), end: vi.fn(async () => {}), dispose: vi.fn(),
      }));
      const reconstruction = new TimerReconstruction(createSearch, update);
      const pose = {} as FittedPose;
      const captured = { fittedPose: pose } as FrameResult;
      const fitting = Promise.resolve(pose);
      reconstruction.start('solve', scramble, 1, 30, false, 0.5, false, true, true);
      reconstruction.submit(0.8, captured, fitting);
      reconstruction.stop('solve', 2, 1);
      reconstruction.finishThrough(3);
      const [config, publish] = createSearch.mock.calls[0];
      expect(config).toMatchObject({ scramble: '', infer_scramble: true, turning_start_frame: null });
      expect(config.skip_failed_spans).toBeUndefined();
      publish({ status: 'solved', inferred_scramble: 'R y', steps: [
        { frame_index: 800, geometry_option_index: 1, state_moves: [] },
        { frame_index: frame, geometry_option_index: 0, state_moves: ["y'", "R'"] },
        { frame_index: frame + 800, geometry_option_index: 0, state_moves: ['U'] },
      ] } as MoveSearchResult, true);
      if (retry) {
        await vi.waitFor(() => expect(createSearch).toHaveBeenCalledTimes(2));
        expect(update.mock.calls.some(([, value]) => value.status === 'solved')).toBe(false);
        expect(createSearch.mock.calls[1][0]).toMatchObject({ scramble, bidirectional: true, turning_start_frame: 1000 });
        expect(createSearch.mock.calls[1][0].skip_failed_spans).toBeUndefined();
        expect(createSearch.mock.results[1].value.submit).toHaveBeenCalledWith(0.8, captured, expect.any(Promise));
        expect(createSearch.mock.results[1].value.end).toHaveBeenCalledOnce();
      } else {
        await vi.waitFor(() => expect(update.mock.lastCall?.[1]).toMatchObject({
          status: 'solved', config: { scramble }, moves: ['y', "y'", "R'"],
          result: { inferred_scramble: undefined, steps: [{ frame_index: 800, geometry_option_index: 1, state_moves: ['y'] }, expect.anything()] },
        }));
        expect(createSearch).toHaveBeenCalledOnce();
      }
    });

  it.each(['init failure', 'live worker', 'memory limit', 'end rejection', 'submit exception'])(
    'replays every cached frame once and closes the known search only after capture ends on %s',
    async failure => {
      const update = vi.fn(), finished = vi.fn();
      const createSearch = vi.fn((config: Parameters<TimerSearchFactory>[0], _publish: Parameters<TimerSearchFactory>[1],
        error: Parameters<TimerSearchFactory>[2]) => {
        if (config.infer_scramble && failure === 'init failure') error('worker initialization failed');
        return {
          submit: vi.fn((timestamp: number) => {
            if (config.infer_scramble && failure === 'submit exception' && timestamp === 1.2) throw Error('worker stopped');
          }),
          end: vi.fn(async () => {
            if (config.infer_scramble && failure === 'end rejection') throw Error('worker stopped');
          }),
          dispose: vi.fn(),
        };
      });
      const reconstruction = new TimerReconstruction(createSearch, update, finished);
      reconstruction.start('solve', 'R', 1, 30, false, 0.5, false, true, true);
      const pose = {} as FittedPose;
      const captured = { fittedPose: pose } as FrameResult;
      const submit = (time: number) => reconstruction.submit(time, captured, Promise.resolve(pose));
      submit(0.8);
      submit(1.2);
      const [, , failReverse] = createSearch.mock.calls[0];
      if (failure === 'live worker') failReverse('The Rust move-search worker stopped');
      reconstruction.stop('solve', 2, 1);
      submit(2.2);
      if (failure !== 'memory limit' && failure !== 'end rejection') {
        expect(createSearch.mock.results[1].value.end).not.toHaveBeenCalled();
      }
      reconstruction.finishThrough(3);
      if (failure === 'memory limit') failReverse('review_memory_budget');
      await Promise.resolve();
      expect(createSearch).toHaveBeenCalledTimes(2);
      failReverse('delayed worker failure');
      expect(createSearch).toHaveBeenCalledTimes(2);
      expect(createSearch.mock.results[0].value.dispose).toHaveBeenCalledOnce();
      const [config, publish] = createSearch.mock.calls[1];
      expect(config).toMatchObject({ scramble: 'R', bidirectional: true, turning_start_frame: 1000, source_end_seconds: 3 });
      expect(config.infer_scramble).toBeUndefined();
      const retry: ReturnType<typeof createSearch> = createSearch.mock.results[1].value;
      expect(retry.submit.mock.calls.map(([time]) => time)).toEqual([0.8, 1.2, 2.2]);
      expect(retry.end).toHaveBeenCalledOnce();
      publish({ status: 'solved', steps: [{ frame_index: 1200, geometry_option_index: 0, state_moves: ["R'"] }] } as MoveSearchResult, true);
      expect(update.mock.lastCall?.[1]).toMatchObject({ status: 'solved', moves: ["R'"], frames: 3 });
      expect(update.mock.calls.some(([, value]) => value.status === 'failed')).toBe(false);
      expect(finished).toHaveBeenCalledOnce();
    });

  it('reports progress from completed frames for the stopped solve', () => {
    const search = { submit: vi.fn(), end: vi.fn(async () => {}), dispose: vi.fn() };
    const reconstruction = new TimerReconstruction(() => search, vi.fn());
    const pose = {} as FittedPose;
    const frame = { fittedPose: pose } as FrameResult;
    reconstruction.start('first', 'R', 2, 30, true, 1.5);
    reconstruction.accept(2, frame);
    expect(reconstruction.frameProgress('first')).toBeUndefined();
    reconstruction.stop('first', 5, 0.5);
    expect(reconstruction.frameProgress('first')).toBe(12);

    reconstruction.submit(3.5, frame, Promise.resolve(pose));
    expect(reconstruction.frameProgress('first')).toBe(12);
    reconstruction.accept(3.5, frame);
    expect(reconstruction.frameProgress('first')).toBe(50);
    reconstruction.start('second', 'U', 6, 30);
    expect(reconstruction.frameProgress('second')).toBeUndefined();
    expect(reconstruction.frameProgress('first')).toBe(50);
    reconstruction.finishThrough(5.5);
    expect(reconstruction.frameProgress('first')).toBeUndefined();
  });

  it('replays recovered file moves on its decoded timestamps with only playback data retained', () => {
    const step = { frame_index: 15, geometry_option_index: 0, state_moves: ["R'"] };
    const result = { status: 'solved', steps: [step], unprocessed_steps: [step] } as MoveSearchResult;
    const clip = recordedFileReplay('take', [{ timestamp: 0.5, result: {}, image: new Blob(['live preview']) }], result,
      { fps: 30, scramble: 'R', requested_start_seconds: 0.4, source_origin_seconds: 0.4, source_end_seconds: 1 });
    expect(timerReplayFrameId(clip.frames[0], clip.clockFps)).toBe(15);
    expect([clip.start, clip.end]).toEqual([0.4, 1]);
    expect(clip.frames[0].image).toBeUndefined();
    expect(clip.reconstruction.moves).toEqual(["R'"]);
    expect(clip.reconstruction.result?.unprocessed_steps).toBeUndefined();
    expect(clip.reconstruction.config?.scramble).toBe('R');
  });

  it('counts only the time spent searching after frame preparation', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    try {
      const update = vi.fn();
      const search = { submit: vi.fn(), end: vi.fn(async () => {}), dispose: vi.fn(), pause: vi.fn(), resume: vi.fn() };
      let publish!: Parameters<TimerSearchFactory>[1];
      const reconstruction = new TimerReconstruction((config, result) => {
        expect(config.bidirectional).toBe(true);
        publish = result;
        return search;
      }, update);
      reconstruction.start('first', 'R', 1, 30);
      reconstruction.submit(1.1, {} as FrameResult, Promise.resolve({} as FittedPose));
      reconstruction.stop('first', 2);
      vi.advanceTimersByTime(TIMER_SEARCH_LIMIT_MS * 2);
      expect(update.mock.lastCall?.[1].status).toBe('waiting');
      reconstruction.finishThrough(2.4);
      expect(search.end).toHaveBeenCalledOnce();
      publish({ status: 'waiting_for_frames', steps: [] } as unknown as MoveSearchResult, true);
      vi.advanceTimersByTime(TIMER_SEARCH_LIMIT_MS * 2);
      expect(update.mock.lastCall?.[1].status).toBe('waiting');
      publish({ status: 'running', steps: [] } as unknown as MoveSearchResult, true);
      vi.advanceTimersByTime(10_000);
      reconstruction.start('second', 'U', 3, 30);
      expect(search.pause).toHaveBeenCalledOnce();
      vi.advanceTimersByTime(TIMER_SEARCH_LIMIT_MS * 2);
      expect(search.dispose).not.toHaveBeenCalled();
      reconstruction.cancelSolve('second');
      expect(search.resume).toHaveBeenCalledOnce();
      vi.advanceTimersByTime(TIMER_SEARCH_LIMIT_MS - 10_001);
      expect(update.mock.lastCall?.[1].status).toBe('searching');
      vi.advanceTimersByTime(1);
      expect(update.mock.lastCall?.[1]).toMatchObject({ status: 'failed', message: expect.stringContaining('timed out') });
    } finally { vi.useRealTimers(); }
  });

  it('prepares both search sides while paused and only expands after resuming', async () => {
    const expand = vi.fn(() => new Promise(() => {}));
    const error = vi.fn();
    const report = vi.fn();
    const driver = new ParallelSearch({
      report, error,
      spawn: () => ({
        dispose() {},
        async request(message) {
          if (message.type === 'advance_side') return expand();
          return { stats: { evaluated_states: 0 } };
        },
      }),
    });
    driver.request({ type: 'init', config: { state_limit: 1000 } });
    driver.request({ type: 'pause' });
    driver.request({ type: 'end' });
    await vi.waitFor(() => expect(report.mock.lastCall?.[0].result.status).toBe('running'));
    expect(expand).not.toHaveBeenCalled();
    driver.request({ type: 'resume' });
    expect(expand).toHaveBeenCalledTimes(2);
    expect(error).not.toHaveBeenCalled();
    driver.dispose();
  });
});

describe('camera solve capture windows', () => {
  it('releases only recent buffered frames and preserves source order', () => {
    const buffer = new CameraPreRoll<{ timestamp: number; close: () => void }>();
    const frames = [1, 1.3, 1.5, 1.6].map(timestamp => ({ timestamp, close: vi.fn() }));
    frames.forEach(frame => buffer.push(frame));
    expect(frames[0].close).toHaveBeenCalledOnce();
    expect(buffer.take(1.5)).toEqual(frames.slice(2));
    expect(frames[1].close).toHaveBeenCalledOnce();
    expect(frames[2].close).not.toHaveBeenCalled();
    expect(buffer.take(1.5)).toEqual([]);
  });

  it('closes the previous tail before admitting the first frame of the next solve', () => {
    const gate = new TimerCaptureGate();
    expect(gate.start('first', 2)).toBe(1.5);
    expect(gate.admit(1.6).frame).toEqual({ id: 'first', reset: true });
    gate.stop('first', 10);
    expect(gate.start('second', 10.5)).toBe(10.3);
    expect(gate.admit(10.2).frame).toEqual({ id: 'first', reset: false });
    expect(gate.admit(10.4)).toEqual({
      ends: [{ id: 'first', timestamp: 10.3, latest: false }],
      frame: { id: 'second', reset: true },
    });
    expect(gate.finish('first')).toBe(false);
    expect(gate.admit(10.5).frame).toEqual({ id: 'second', reset: false });
  });

  it('gives the player time to show the solved cube without swallowing the next solve', () => {
    const gate = new TimerCaptureGate();
    gate.start('first', 2);
    gate.stop('first', 10, TIMER_CAMERA_END_VIEW_SECONDS);
    expect(gate.capturingTail('first')).toBe(true);
    expect(gate.admit(10.6).frame?.id).toBe('first');
    const shortened = gate.shortenTailBefore(11);
    expect(shortened).toEqual({ id: 'first', stop: 10, tail: 1 });
    expect(gate.start('second', 11)).toBe(11);
    expect(gate.admit(11)).toEqual({
      ends: [{ id: 'first', timestamp: 11, latest: false }],
      frame: { id: 'second', reset: true },
    });
    expect(gate.capturingTail('first')).toBe(false);
  });

  it.each(['R', ''])('uses the exact filming window with scramble %j', async scramble => {
    const id = 'recording';
    const gate = new TimerCaptureGate();
    const update = vi.fn();
    const search = { submit: vi.fn(), end: vi.fn(async () => {}), dispose: vi.fn() };
    const reconstruction = new TimerReconstruction(() => search, update);
    const publish = vi.fn();
    const replay = new TimerReplayStore(publish);
    const start = gate.start(id, 2, 0);
    expect(start).toBe(2);
    const config = reconstruction.start(id, scramble, 2, 30, false, start, !scramble);
    expect(config.turning_start_frame).toBeNull();
    expect(!!config.infer_scramble).toBe(!scramble);
    expect(!!config.skip_failed_spans).toBe(!scramble);
    replay.start(id, 2, config.fps, start);

    const frame = {} as FrameResult;
    const pose = Promise.resolve({} as FittedPose);
    for (const time of [1.99, 2, 2.5]) {
      reconstruction.submit(time, frame, pose);
      replay.capture(time, frame, async () => new Blob());
    }
    expect(gate.admit(1.99)).toEqual({ ends: [] });
    expect(gate.admit(2).frame).toEqual({ id, reset: true });

    gate.stop(id, 3, 0);
    reconstruction.stop(id, 3, 0);
    replay.stop(id, 3, 0);
    expect(gate.admit(3)).toEqual({ ends: [{ id, timestamp: 3, latest: true }] });
    reconstruction.submit(3, frame, pose);
    replay.capture(3, frame, async () => new Blob());
    reconstruction.finishThrough(3);
    replay.finishThrough(3);

    expect(search.submit.mock.calls.map(([time]) => time)).toEqual([2, 2.5]);
    expect(search.end).toHaveBeenCalledOnce();
    expect(update.mock.lastCall?.[1].config).toMatchObject({ requested_start_seconds: 2, source_end_seconds: 3 });
    await vi.waitFor(() => expect(publish.mock.lastCall?.[0]).toMatchObject({ complete: true, start: 2, end: 3 }));
    expect(publish.mock.lastCall?.[0].frames.map((row: { timestamp: number }) => row.timestamp)).toEqual([2, 2.5]);
    reconstruction.cancel();
  });

  it('keeps the timeline without encoding a second video when the original movie is available', async () => {
    const publish = vi.fn();
    const replay = new TimerReplayStore(publish);
    const encode = vi.fn(async () => new Blob());
    replay.start('movie', 0, 1000, 0, false);
    for (const time of [0, 0.04, 0.08]) replay.capture(time, {} as FrameResult, encode);
    replay.stop('movie', 0.1, 0);
    replay.finishThrough(0.1);
    await vi.waitFor(() => expect(publish.mock.lastCall?.[0].complete).toBe(true));
    expect(encode).not.toHaveBeenCalled();
    expect(publish.mock.lastCall?.[0].frames.map((row: { timestamp: number }) => row.timestamp)).toEqual([0, 0.04, 0.08]);
  });

  it('finishes publishing a retained camera frame when the search times out', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    try {
      const update = vi.fn();
      const search = { submit: vi.fn(), end: vi.fn(async () => {}), dispose: vi.fn() };
      let report!: Parameters<TimerSearchFactory>[1];
      const reconstruction = new TimerReconstruction((_config, result) => {
        report = result;
        return search;
      }, update);
      const publish = vi.fn();
      const replay = new TimerReplayStore(publish);
      const frame = {} as FrameResult;
      const id = 'recording';
      const image = new Blob(['camera frame']);
      let encode!: (blob: Blob) => void;
      const encoding = new Promise<Blob>(resolve => { encode = resolve; });

      reconstruction.start(id, 'R', 2, 30);
      replay.start(id, 2, 1000);
      reconstruction.submit(2.5, frame, Promise.resolve({} as FittedPose));
      replay.capture(2.5, frame, () => encoding);
      reconstruction.stop(id, 3, 0);
      replay.stop(id, 3, 0);
      reconstruction.finishThrough(3);
      replay.finishThrough(3);
      report({ status: 'running', steps: [] } as unknown as MoveSearchResult, true);
      vi.advanceTimersByTime(TIMER_SEARCH_LIMIT_MS);
      expect(update.mock.lastCall?.[1]).toMatchObject({ status: 'failed', message: expect.stringContaining('timed out') });
      expect(publish).not.toHaveBeenCalled();

      encode(image);
      await vi.advanceTimersByTimeAsync(0);
      expect(publish.mock.lastCall?.[0]).toMatchObject({
        complete: true, end: 3, frames: [{ timestamp: 2.5, image }],
      });
    } finally { vi.useRealTimers(); }
  });

  it('includes pre-roll in search and replay while keeping the stopwatch origin', async () => {
    const update = vi.fn();
    const search = { submit: vi.fn(), end: vi.fn(async () => {}), dispose: vi.fn() };
    const reconstruction = new TimerReconstruction(() => search, update);
    const config = reconstruction.start('solve', 'R', 2, 30, true, 1.5);
    expect(config.turning_start_frame).toBe(2000);
    reconstruction.submit(1.6, {} as FrameResult, Promise.resolve({} as FittedPose));
    expect(search.submit).toHaveBeenCalledOnce();
    expect(update.mock.lastCall?.[1].config).toMatchObject({ requested_start_seconds: 2, source_origin_seconds: 1.6 });
    const publish = vi.fn();
    const replay = new TimerReplayStore(publish);
    replay.start('solve', 2, 1000, 1.5);
    const encode = async () => new Blob();
    for (const timestamp of [1.4, 1.6, 2.1]) replay.capture(timestamp, {} as FrameResult, encode);
    replay.stop('solve', 3);
    replay.finishThrough(3.3);
    await vi.waitFor(() => expect(publish.mock.lastCall?.[0].complete).toBe(true));
    expect(publish.mock.lastCall?.[0].start).toBe(2);
    expect(publish.mock.lastCall?.[0].frames.map((frame: { timestamp: number }) => frame.timestamp)).toEqual([1.6, 2.1]);
    reconstruction.cancel();
  });
});

it('continues a live attempt after a single missing pose without opening another search', async () => {
  const update = vi.fn();
  const search = { submit: vi.fn(), end: vi.fn(async () => {}), dispose: vi.fn() };
  const createSearch = vi.fn(() => search);
  const reconstruction = new TimerReconstruction(createSearch, update);
  reconstruction.start('solve', 'R', 1, 30);
  const fit = { fittedPose: {} as FittedPose } as FrameResult;
  reconstruction.accept(1, fit);
  reconstruction.accept(1.0002, fit);
  reconstruction.accept(1.03, { fittingError: 'blurred' } as FrameResult);
  reconstruction.accept(1.07, fit);
  reconstruction.stop('solve', 1.1, 0);
  reconstruction.finishThrough(1.1);
  expect(createSearch).toHaveBeenCalledOnce();
  expect(search.submit.mock.calls.map(call => call[0])).toEqual([1, 1.07]);
  expect(search.dispose).not.toHaveBeenCalled();
  expect(search.end).toHaveBeenCalledOnce();
  expect(update.mock.calls.some(([, value]) => value.status === 'failed')).toBe(false);
  reconstruction.cancel();
});
