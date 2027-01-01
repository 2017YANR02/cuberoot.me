// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { useTimer, type TimerHandle } from '@/app/[lang]/timer/_shared/useTimer';
import { checkReconCompletion } from '@cuberoot/shared/recon-completion';
import { decodeTimerSolve } from '@cuberoot/shared/timer/persistence';
import { decodeGyroTrack } from '@cuberoot/shared/smart-cube/gyro-track';
import { cameraTimerSolvePatch, cameraTimerMoves, useCameraTimerCapture, type CameraTimerResult } from '@/app/[lang]/timer/_shared/useCameraTimerCapture';
import type { TimerReconstructionResult } from '@/lib/video-recon/engine/cube-timer';
import type { MoveSearchResult } from '@/lib/video-recon/engine/move-search-types';
import { TIMER_CAMERA_END_VIEW_SECONDS } from '@/lib/video-recon/engine/cube-timer';
import { startCameraRecording } from '@/lib/video-recon/engine/camera-recording';
import { reviewTimedCameraFile } from '@/lib/video-recon/engine/review-timed-camera-file';
import { createVideoWorkspace, type VideoWorkspace } from '@/lib/video-recon/workspace';

vi.mock('@/app/[lang]/timer/_lib/sound', () => ({ timerSound: {} }));
vi.mock('@cuberoot/timer-ui', () => ({ useTimerSoundFeedback: () => () => {} }));
vi.mock('@/lib/video-recon/engine/camera-recording', () => ({ startCameraRecording: vi.fn() }));
vi.mock('@/lib/video-recon/workspace', () => ({ createVideoWorkspace: vi.fn() }));

function observeCompletion() {
  const { promise, resolve } = Promise.withResolvers<void>();
  const completed = vi.fn((_capture: CameraTimerResult) => resolve());
  return { completed, ready: promise };
}

it.each([false, true])('recovers a bounded movie (timer-owned: %s) and returns the decoded reconstruction', async timed => {
  const result = { status: 'solved' } as const;
  const file = new File(['sample'], 'sample.mp4', { type: 'video/mp4' });
  let notify!: () => void;
  let snapshot: Partial<ReturnType<VideoWorkspace['getSnapshot']>> = { cameraRecordingPhase: 'error', recordingReview: 'opening' };
  const unsubscribe = vi.fn();
  const workspace = {
    subscribe(listener: () => void) { notify = listener; return unsubscribe; },
    getSnapshot: () => snapshot,
    reviewRecordedFile: vi.fn(() => notify()),
    beginReconstruction: vi.fn(),
    loadModel: vi.fn(),
    cleanup: vi.fn(),
  };
  vi.mocked(createVideoWorkspace).mockReturnValueOnce(workspace as unknown as VideoWorkspace);
  const pending = reviewTimedCameraFile('simulated', file, new AbortController().signal, () => {}, timed);
  await vi.waitFor(() => expect(workspace.loadModel).toHaveBeenCalledOnce());
  expect(workspace.reviewRecordedFile).toHaveBeenCalledWith('simulated', file);
  expect(unsubscribe).not.toHaveBeenCalled();
  if (timed) {
    snapshot = { cameraRecordingPhase: 'error', recordingReview: 'range' };
    notify();
    expect(workspace.beginReconstruction).toHaveBeenCalledOnce();
    expect(unsubscribe).not.toHaveBeenCalled();
  }
  snapshot = { cameraRecordingPhase: 'complete', cameraRecordingResult: result };
  notify();
  await expect(pending).resolves.toBe(result);
  expect(unsubscribe).toHaveBeenCalledOnce();
  expect(workspace.cleanup).toHaveBeenCalledOnce();
});

it('uses the extended ending as evidence without crediting turns made after the clock stopped', async () => {
  const result: TimerReconstructionResult = {
    status: 'solved',
    config: { scramble: 'R', fps: 1000, source_fps: 30, requested_start_seconds: 4,
      requested_stop_seconds: 5, source_origin_seconds: 3.5, source_end_seconds: 7 },
    result: { status: 'solved', steps: [{ frame_index: 6200, state_moves: ["R'"], geometry_option_index: null }] } as MoveSearchResult,
  };
  await expect(cameraTimerMoves(result, 1000)).resolves.toBeNull();
});

it('requests camera access on click before the preview loads and releases an abandoned stream', async () => {
  const stop = vi.fn();
  const stream = { getTracks: () => [{ stop }] } as unknown as MediaStream;
  const getUserMedia = vi.fn(() => Promise.resolve(stream));
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
  const workspace = {
    camera: vi.fn(async (request: Promise<MediaStream>) => { expect(await request).toBe(stream); }),
    getSnapshot: () => ({ timerReconstructions: {} }),
    subscribe: () => () => {},
  } as unknown as VideoWorkspace;
  let camera!: ReturnType<typeof useCameraTimerCapture>;
  function Harness() {
    camera = useCameraTimerCapture(() => {});
    return createElement('button', { onClick: () => camera.connect() }, 'Connect camera');
  }

  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    act(() => root.render(createElement(Harness)));
    act(() => host.querySelector('button')!.click());
    expect(getUserMedia).toHaveBeenCalledExactlyOnceWith({ video: expect.any(Object), audio: false });
    expect(workspace.camera).not.toHaveBeenCalled();
    await act(async () => camera.cancelConnect());
    expect(stop).toHaveBeenCalledTimes(1);

    act(() => host.querySelector('button')!.click());
    await act(async () => camera.attach(workspace));
    expect(workspace.camera).toHaveBeenCalledExactlyOnceWith(expect.any(Promise));
    expect(getUserMedia).toHaveBeenCalledTimes(2);
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});

it.each([
  { scramble: "U' R' F2 B", raw: ["B'", 'F', 'F', 'R', 'U'], ticks: [367, 400, 433, 800, 933], motion: [0, 367], kind: "slice" },
  { scramble: 'R L', raw: ["L'", "R'"], ticks: [367, 800], motion: [0, 333, 367, 400], kind: "wide" },
])('persists $kind notation with camera orientation and ordinary timer timestamps once', async ({scramble, raw, ticks, motion, kind}) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] });
  // Start U/F toward the camera, then rotate the core during the layer turn.
  const a = 2 * Math.PI / (3 * Math.sqrt(3));
  const startTimerSolve = vi.fn(() => Array.from({ length: 35 }, (_, frame) => {
    const progress = Math.min(1, Math.max(0, (frame - 9) / 3));
    const params = kind === "wide" ? [(1 + progress) * Math.PI / 2, 0, 0]
      : frame < 11 ? [Math.PI / 2, 0, 0] : [a, -a, -a];
    const angles = [kind === "wide" && progress < 1 ? -90 * progress : 0, 0, 0];
    return {
      timestamp: 4 + frame / 30,
      result: { fittedPose: {
        sourceFrame: 4000 + Math.round(frame * 1000 / 30), pose: { rvec: params, tvec: [0, 0, 10] },
        bank: [{ axis: 0, params, angles }],
      } },
    };
  }));
  const stopTimerSolve = vi.fn();
  const recorded = vi.fn();
  const { completed, ready } = observeCompletion();
  const listeners = new Set<() => void>();
  const results: Record<string, TimerReconstructionResult> = {};
  const workspace = {
    getSnapshot: () => ({ timerReady: true, timerReconstructions: results }),
    startTimerSolve, stopTimerSolve,
    subscribe(listener: () => void) { listeners.add(listener); return () => listeners.delete(listener); },
  } as unknown as VideoWorkspace;
  let timer!: TimerHandle;
  function Harness() {
    const camera = useCameraTimerCapture(completed);
    timer = useTimer(({ timeMs }) => recorded(camera.stop('333', timeMs), timeMs),
      startedAt => camera.start(scramble, startedAt));
    return createElement('button', { onClick: () => camera.attach(workspace) }, 'Attach camera');
  }

  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(Harness)));
    act(() => host.querySelector('button')!.click());
    act(() => { timer.onPressDown(); timer.onPressUp(); });
    expect(startTimerSolve).not.toHaveBeenCalled();
    act(() => timer.onPressDown());
    act(() => vi.advanceTimersByTime(1500));
    act(() => timer.onPressUp());
    expect(startTimerSolve).toHaveBeenCalledExactlyOnceWith(expect.any(String), scramble, performance.timeOrigin + performance.now());
    const [id, , start] = vi.mocked(workspace.startTimerSolve).mock.calls[0];
    act(() => vi.advanceTimersByTime(2750));
    act(() => timer.onPressDown());
    expect(recorded).toHaveBeenCalledExactlyOnceWith(id, 2750);
    expect(stopTimerSolve).toHaveBeenCalledExactlyOnceWith(id, start + 2750);
    expect(completed).not.toHaveBeenCalled();

    results[id] = {
      status: 'solved',
      config: { scramble, fps: 1000, source_fps: 30, requested_start_seconds: 4, source_origin_seconds: 3.7, source_end_seconds: 7 },
      result: { status: 'solved', steps: raw.map((m, index) => ({
        frame_index: 4000 + ticks[index], state_moves: [m], geometry_option_index: 0,
      })) } as MoveSearchResult,
    };
    await act(async () => {
      listeners.forEach(listener => listener());
      listeners.forEach(listener => listener());
      await ready;
      expect(completed).toHaveBeenCalledOnce();
      const [capture] = completed.mock.calls[0];
      expect(capture).toMatchObject({ id, event: '333', elapsedMs: 2750 });
      const persisted = decodeTimerSolve(JSON.parse(JSON.stringify({
        id, event: '333', timeMs: 2750, ts: Date.now(), scramble, penalty: 'ok',
        ...cameraTimerSolvePatch(capture),
      })), '333');
      expect(persisted?.moves).toEqual(raw.map((m, i) => ({ m, ts: ticks[i] })));
      expect(decodeGyroTrack(persisted?.gyro)).toMatchObject(motion.map(tMs => ({ frame: 'scramble', tMs })));
      const result = persisted!.videoNotation!.result;
      expect(result).toMatchObject({ seconds: 2.75, solveStartMs: 0, cameraNotation: true });
      // Automatic grip selection can rename axes. Verify the physical turn
      // type and replay the saved notation from its actual opening.
      expect(result.lines.flatMap(line => line.moves).join(' ')).toMatch(kind === 'wide' ? /\b[urfdlb]'/ : /[MES]'/);
      await expect(checkReconCompletion({ event: '3x3', scramble: result.scramble, solution: result.text }))
        .resolves.toMatchObject({ status: 'solved' });
    });
  } finally {
    act(() => root.unmount());
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it('ends each original movie after the tail, cuts overlapping tails, and discards a reset attempt', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  const movies: ReturnType<typeof startCameraRecording>[] = [];
  vi.mocked(startCameraRecording).mockImplementation(() => {
    const { promise, resolve, reject } = Promise.withResolvers<File>();
    const file = new File(['video'], 'solve.webm');
    const recorder = { result: promise, frames: undefined,
      stop: vi.fn(() => { resolve(file); return promise; }), cancel: vi.fn(() => reject(new Error('cancelled'))) };
    movies.push(recorder);
    return recorder;
  });
  const view = { timerReady: true, stream: { active: true }, timerReconstructions: {} };
  const workspace = {
    getSnapshot: () => view, subscribe: () => () => {}, startTimerSolve: vi.fn(),
    stopTimerSolve: vi.fn(), deleteTimerSolve: vi.fn(),
  } as unknown as VideoWorkspace;
  let camera!: ReturnType<typeof useCameraTimerCapture>;
  function Harness() {
    camera = useCameraTimerCapture(() => {});
    return null;
  }
  const root = createRoot(document.createElement('div'));
  const tail = TIMER_CAMERA_END_VIEW_SECONDS * 1000;
  try {
    act(() => root.render(createElement(Harness)));
    act(() => camera.attach(workspace));
    const start = () => act(() => camera.start('R', performance.now()));
    const stop = () => { let id: string | undefined; act(() => { id = camera.stop('333', 500); }); return id; };
    start();
    stop();
    act(() => vi.advanceTimersByTime(tail - 1));
    expect(movies[0].stop).not.toHaveBeenCalled();
    start();
    expect(movies[0].stop).toHaveBeenCalledOnce();
    const secondId = stop();
    await act(async () => vi.advanceTimersByTime(tail));
    expect(movies[1].stop).toHaveBeenCalledOnce();
    expect(camera.latestMovie).toEqual({ id: secondId, file: await movies[1].result });
    start();
    act(() => camera.cancel());
    expect(movies[2].cancel).toHaveBeenCalledOnce();
    expect(workspace.deleteTimerSolve).toHaveBeenCalledOnce();
    expect(stop()).toBeUndefined();
  } finally {
    act(() => root.unmount());
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it.each([false, true])('recovers measured poses after a terminal source error (disconnected before stop: %s)', async disconnected => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const file = new File(['movie'], 'take.mp4');
  const { completed, ready } = observeCompletion();
  const order: string[] = [];
  let notify!: () => void;
  const stream = { active: true };
  const recorder = { result: Promise.resolve(file), stop: vi.fn(() => Promise.resolve(file)), cancel: vi.fn(), frames: undefined };
  if (disconnected) vi.mocked(startCameraRecording).mockReturnValueOnce(recorder);
  let failure = '';
  const workspace = {
    getSnapshot: () => ({ timerReady: true, stream: disconnected ? stream : undefined, timerReconstructions: {}, poseError: 'one bad fit', mediaError: failure }),
    startTimerSolve: vi.fn(), stopTimerSolve: vi.fn(), cancelTimerSearch: () => order.push('cancel'),
    subscribe(listener: () => void) { notify = listener; return () => {}; },
  } as unknown as VideoWorkspace;
  const fit = {
    sourceFrame: 501, pose: { rvec: [0, 0, 0], tvec: [0, 0, 10] },
    bank: [{ axis: 0, params: [0, 0, 0], angles: [0, 0, 0] }],
  };
  const review = {
    subscribe: (listener: () => void) => { notify = listener; return () => {}; },
    getSnapshot: () => ({
      cameraRecordingPhase: 'complete',
      cameraRecordingReplay: { frames: [{ timestamp: 0.5006, result: { fittedPose: fit } }] },
      cameraRecordingResult: { status: 'solved',
        config: { scramble: 'R', fps: 1000, source_fps: 30, requested_start_seconds: 0 },
        result: { status: 'solved', inferred_scramble: 'R', steps: [
          { frame_index: 501, geometry_option_index: 0, state_moves: ["R'"] },
          // A bump in the ending footage, inside or beyond the late-fit allowance.
          { frame_index: disconnected ? 1100 : 2500, geometry_option_index: 0, state_moves: ['U'] },
        ] } },
    }),
    setScramble: (s: string) => order.push(s),
    reviewRecordedFile: (_: string, movie: File) => { expect(movie).toBe(file); order.push('review'); },
    loadModel: () => notify(),
    cleanup: vi.fn(),
  };
  const create = vi.mocked(createVideoWorkspace).mockClear();
  create.mockReturnValueOnce(review as unknown as VideoWorkspace);
  const observe = vi.spyOn(await import('@/lib/video-recon/solve-analysis'), 'observeVideoSolve');
  let camera!: ReturnType<typeof useCameraTimerCapture>;
  function Harness() {
    camera = useCameraTimerCapture(completed);
    return null;
  }
  const root = createRoot(document.createElement('div'));
  try {
    act(() => root.render(createElement(Harness)));
    act(() => camera.attach(workspace));
    act(() => camera.start('R', 10, disconnected ? undefined : file));
    stream.active = false;
    await act(async () => {
      camera.stop('333', 1000);
      await Promise.resolve();
      if (disconnected) {
        expect(recorder.stop).toHaveBeenCalledOnce();
        expect(recorder.cancel).not.toHaveBeenCalled();
      } else {
        expect(create).not.toHaveBeenCalled();
        expect(completed).not.toHaveBeenCalled();
        failure = 'camera ended';
        notify();
      }
      await ready;
      expect(completed).toHaveBeenCalledOnce();
    });
    expect(order).toEqual(['cancel', 'R', 'review']);
    expect(observe.mock.calls[0][2]).toMatchObject([{ frame: 501, timestamp: 0.5006, pose: { axis: 0 } }]);
    expect(completed.mock.calls[0][0]).toMatchObject({ fileRecovery: true, moves: [{m:"R'", ts:501}] });
    expect(decodeGyroTrack(completed.mock.calls[0][0].gyro)).toMatchObject([{ frame: 'scramble', tMs: 501 }]);
    expect(completed.mock.calls[0][0].videoNotation!.result.text).toContain("R'");
    expect(review.cleanup).toHaveBeenCalledOnce();
  } finally {
    observe.mockRestore();
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});

it.each([true, false])('stores an inferred opening in one replay and submission frame (simulation: %s)', async simulated => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const movie = new File(['take'], 'take.mp4');
  const { completed, ready } = observeCompletion();
  const scramble = "y r U";
  const result = {
    status: 'solved',
    config: { scramble, fps: 1000, source_fps: 30, requested_start_seconds: 0 },
    result: { status: 'solved', inferred_scramble: scramble, steps: ["U'", "L'"].map((m, i) => ({
      frame_index: 300 + i * 500, geometry_option_index: 0, state_moves: [m],
    })) },
  };
  const params = [Math.PI / 2, 0, 0];
  const poses = [{ timestamp: 0, result: { fittedPose: {
    sourceFrame: 0, pose: { rvec: params, tvec: [0, 0, 10] },
    bank: [{ axis: 0, params, angles: [0, 0, 0] }],
  } } }];
  const results: Record<string, typeof result> = {};
  const workspace = {
    getSnapshot: () => ({ timerReady: true, timerReconstructions: results, stream: simulated ? undefined : { active: true } }),
    startTimerSolve: (id: string) => { results[id] = result; return poses; },
    stopTimerSolve: vi.fn(), subscribe: () => () => {},
  } as unknown as VideoWorkspace;
  if (!simulated) {
    vi.mocked(startCameraRecording).mockReturnValueOnce({
      result: Promise.resolve(movie), stop: vi.fn(), cancel: vi.fn(), frames: undefined,
    });
    let notify!: () => void;
    vi.mocked(createVideoWorkspace).mockReturnValueOnce({
      subscribe: (listener: () => void) => { notify = listener; return () => {}; },
      getSnapshot: () => ({ cameraRecordingPhase: 'complete', cameraRecordingResult: result, cameraRecordingReplay: { frames: poses } }),
      reviewRecordedFile: vi.fn(), loadModel: () => notify(), cleanup: vi.fn(),
    } as unknown as VideoWorkspace);
  }
  let camera!: ReturnType<typeof useCameraTimerCapture>;
  function Harness() {
    camera = useCameraTimerCapture(completed);
    return null;
  }
  const root = createRoot(document.createElement('div'));
  try {
    act(() => root.render(createElement(Harness)));
    act(() => camera.attach(workspace));
    await act(async () => {
      camera.start('', 0, simulated ? movie : undefined);
      camera.stop('333', 1000);
      await ready;
      expect(completed).toHaveBeenCalledOnce();
    });
    const [capture] = completed.mock.calls[0];
    const saved = decodeTimerSolve(JSON.parse(JSON.stringify({
      id: capture.id, event: '333', timeMs: 1000, ts: Date.now(), scramble: '', penalty: 'ok',
      ...cameraTimerSolvePatch(capture),
    })), '333')!;
    const notation = saved.videoNotation!.result;
    const turns = saved.moves!.map(move => move.m).join(' ');
    const { getCube3 } = await import('@cuberoot/shared/recon/cube3');
    const solved = (await getCube3()).defaultPattern();
    const { initialPoseRotation, facePermFor } = await import('@cuberoot/shared/timer/reconstruct/gyro-orient');
    const initial = initialPoseRotation(decodeGyroTrack(saved.gyro));
    const submit = await checkReconCompletion({ event: '3x3', scramble: saved.scramble, solution: notation.text });
    expect(saved.scramble).toBe(notation.scramble);
    expect(saved.scramble).toMatch(/^(?:[URFDLB]2?'?\s*)+$/);
    expect(saved.moves!.map(move => move.ts)).toEqual([300, 800]);
    expect(solved.applyAlg(saved.scramble).applyAlg(turns).isIdentical(solved)).toBe(true);
    expect(initial).not.toBeNull();    expect(facePermFor(initial!)).toEqual(facePermFor(saved.videoNotation!.grip));
    expect(submit.status).toBe('solved');
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});
