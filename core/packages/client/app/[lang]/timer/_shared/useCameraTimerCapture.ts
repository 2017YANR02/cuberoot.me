import { useCallback, useEffect, useRef, useState } from 'react';
import type { EventId, Solve, SolveMove } from '@cuberoot/shared/timer';
import { closeVideoCamera, requestVideoCamera, type VideoCameraInput } from '@/lib/video-recon/engine/camera-source';
import { startCameraRecording } from '@/lib/video-recon/engine/camera-recording';
import { TIMER_CAMERA_END_VIEW_SECONDS, timerLastMoveFrame, type TimerReconstructionResult } from '@/lib/video-recon/engine/cube-timer';
import type { MeasuredCubeFrame } from '@/lib/video-recon/engine/projected-cube';
import type { TimerReplayFrame } from '@/lib/video-recon/engine/timer-replay';
import type { VideoWorkspace } from '@/lib/video-recon/workspace';

type Attempt = {
  id: string; startClockMs: number; workspace: VideoWorkspace; scramble: string;
  live: boolean; poses?: readonly TimerReplayFrame[]; simulatedFile?: File; recorder?: ReturnType<typeof startCameraRecording>;
};
type CameraTracks = Pick<Solve, 'gyro' | 'videoNotation'> & { inferredScramble?: string };
export type CameraTimerResult = CameraTracks & { id: string; event: EventId; elapsedMs: number; moves: SolveMove[] | null;
  fileRecovery?: boolean; liveMessage?: string; simulated?: boolean };
export function cameraTimerSolvePatch({ moves, gyro, videoNotation, inferredScramble }: CameraTimerResult): Partial<Solve> {
  return moves
    ? { moves, gyro, videoNotation, videoReconstruction: 'solved', device: undefined, stageSegments: undefined,
      ...(inferredScramble && { scramble: inferredScramble }) }
    : { videoReconstruction: 'failed' };
}

type Pending = Pick<CameraTimerResult, 'id' | 'event' | 'elapsedMs'> & Pick<Attempt, 'live' | 'simulatedFile' | 'scramble' | 'poses'> & { movie?: Promise<File> };

export async function cameraTimerMoves(result: TimerReconstructionResult, elapsedMs: number, poses: readonly TimerReplayFrame[] = []): Promise<SolveMove[] | null> {
  return (await cameraTimerReview(result, elapsedMs, poses, 'en'))?.moves ?? null;
}

async function cameraTimerReview(result: TimerReconstructionResult, elapsedMs: number,
  poses: readonly TimerReplayFrame[] = [], language: 'zh' | 'en'): Promise<(CameraTracks & { moves: SolveMove[] }) | null> {
  const { config, result: search } = result;
  if (result.status !== 'solved' || !config || !search) return null;
  const stop = config.requested_start_seconds + elapsedMs / 1000;
  // Extra camera frames can confirm the ending, but turns made after the timed
  // solve (allowing for a frame arriving late) do not belong to the score.
  const lastMoveFrame = timerLastMoveFrame(stop, config.fps);
  const timedSteps = search.steps.filter(step => step.frame_index <= lastMoveFrame);
  const { observeVideoSolve, analyzeVideoSolve } = await import('@/lib/video-recon/solve-analysis');
  const { buildColorTimeline } = await import('@/lib/video-recon/engine/cube-colors');
  const { measuredCubeFrame } = await import('@/lib/video-recon/engine/projected-cube');
  const colors = buildColorTimeline(config.scramble, timedSteps.filter(step => step.state_moves.length));
  const steps = new Map(timedSteps.map(step => [step.frame_index, step]));
  const measured: MeasuredCubeFrame[] = [];
  for (const row of poses) {
    const tick = row.result.fittedPose?.sourceFrame ?? Math.round(row.timestamp * config.fps);
    if (tick > lastMoveFrame || tick <= (measured.at(-1)?.frame ?? -1)) continue;
    const sample = measuredCubeFrame(row, colors, {
      fps: config.fps, solved: true, turningStartFrame: config.turning_start_frame,
    }, steps.get(tick));
    if (sample) measured.push(sample);
  }
  const observation = observeVideoSolve(config.scramble, timedSteps, measured,
    config.source_fps ?? config.fps, config.requested_start_seconds, stop, config.fps);
  if (!observation.moves.length) return null;
  // The same verified formatter as file review consumes the measured layer
  // motion. The raw face turns alone cannot reconstruct wide or slice turns.
  // File review normally rebases text to the first gesture. Here the timer
  // owns the clock, including pickup, so timestamps must match moves and gyro.
  const moves = observation.moves.map(move => ({ ...move, ts: Math.min(elapsedMs, move.ts) }));
  const analysis = await analyzeVideoSolve({ ...observation, moves, solveStartMs: 0, timeMs: elapsedMs },
    undefined, language, !!search.inferred_scramble, undefined, () => {});
  if (!analysis?.solved || !analysis.result.text) return null;

  // The recognizer's inferred setup includes the camera basis. The formatter
  // has factored it out of both the setup and the verified solution.
  const { videoOpeningFrame, compactVideoScramble, movesInVideoOpeningFrame } = await import('@cuberoot/timer-ui/video/solve-notation');
  const { notationQuaternion } = await import('@cuberoot/shared/timer/reconstruct/gyro-orient');
  const rotation = search.inferred_scramble ? videoOpeningFrame(config.scramble).rotation : '';
  const basis = notationQuaternion(rotation);
  const scramble = search.inferred_scramble
    ? await compactVideoScramble(analysis.result.scramble).catch(() => analysis.result.scramble)
    : analysis.result.scramble;
  const { GyroRecorder, encodeGyroTrack } = await import('@cuberoot/shared/smart-cube/gyro-track');
  const { openingGripView } = await import('@/lib/video-recon/engine/cube-orientation');
  const { identity, multiply, videoRenderRotation } = await import('@cuberoot/timer-ui/video/cube-replay-motion');
  const view = observation.opening ? openingGripView(observation.opening.pose.rotation, analysis.cameraOpeningRotation) : identity;
  const track = new GyroRecorder();
  // A timed solve keeps the timer's origin. Only the final pre-roll sample
  // may set its initial grip. Post-stop footage is evidence, not clock time.
  const initial = measured.findLastIndex(row => row.timestamp <= config.requested_start_seconds);
  for (let i = Math.max(initial, 0); i < measured.length; i++) {
    const { timestamp, pose } = measured[i];
    if (timestamp > stop) break;
    // Rebase the cube's local axes, keeping the camera view fixed.
    const recorded = videoRenderRotation(multiply(view, pose.rotation));
    const [x, y, z, w] = rotation ? multiply(recorded, [basis.x, basis.y, basis.z, basis.w]) : recorded;
    track.push({ w, x, y, z }, Math.max(0, Math.round((timestamp - config.requested_start_seconds) * 1000)));
  }
  const gyro = encodeGyroTrack(track.take(), 'scramble');
  return {
    moves: movesInVideoOpeningFrame(moves, rotation),
    ...(search.inferred_scramble && { inferredScramble: scramble }),
    videoNotation: { method: analysis.method, grip: analysis.result.openingRotation,
      result: { ...analysis.result, scramble, cameraNotation: true } },
    ...(gyro && { gyro }),
  };
}

/** The ordinary timer owns the clock and solve record; the camera owns the timed capture. */
export function useCameraTimerCapture(onResult: (result: CameraTimerResult) => void, language: 'zh' | 'en' = 'en') {
  const languageRef = useRef(language);
  languageRef.current = language;
  const [workspace, setWorkspace] = useState<VideoWorkspace>();
  const workspaceRef = useRef<VideoWorkspace>(undefined);
  const cameraRequest = useRef<Promise<VideoCameraInput>>(undefined);
  const simulationRequest = useRef<AbortController>(undefined);
  const tail = useRef<{ finish(): void }>(undefined);
  const latestId = useRef<string>(undefined);
  const [latestMovie, setLatestMovie] = useState<{ id: string; file: File }>();
  const [recovery, setRecovery] = useState<{ id: string; workspace: VideoWorkspace }>();
  const activeAttempt = useRef<Attempt>(undefined);
  const pending = useRef(new Map<string, Pending>());
  const refresh = useRef<() => void>(undefined);
  const resultCallback = useRef(onResult);
  resultCallback.current = onResult;
  const [waiting, setWaiting] = useState(false);

  const cancelConnect = useCallback(() => {
    simulationRequest.current?.abort();
    simulationRequest.current = undefined;
    const request = cameraRequest.current;
    cameraRequest.current = undefined;
    void request?.then(closeVideoCamera, () => {});
  }, []);
  useEffect(() => () => {
    cancelConnect();
    activeAttempt.current?.recorder?.cancel();
    tail.current?.finish();
    latestId.current = undefined;
  }, [cancelConnect]);

  const requestCamera = useCallback((request: Promise<VideoCameraInput>) => {
    if (workspaceRef.current) void workspaceRef.current.camera(request);
    else {
      cameraRequest.current = request;
      // Permission can be denied before the preview component is downloaded.
      void request.catch(() => {});
    }
  }, []);

  const connect = useCallback((deviceId?: string) => {
    cancelConnect();
    requestCamera(requestVideoCamera(deviceId));
  }, [cancelConnect, requestCamera]);

  const simulate = useCallback((file: File, onEnded: () => void) => {
    cancelConnect();
    const controller = new AbortController();
    simulationRequest.current = controller;
    requestCamera(import('@/lib/video-recon/engine/simulated-camera')
      .then(({ openSimulatedVideoCamera }) => openSimulatedVideoCamera(file, onEnded, controller.signal)));
  }, [cancelConnect, requestCamera]);

  const attach = useCallback((next?: VideoWorkspace) => {
    workspaceRef.current = next;
    setWorkspace(next);
    if (next && cameraRequest.current) {
      const request = cameraRequest.current;
      cameraRequest.current = undefined;
      void next.camera(request);
    }
  }, []);

  useEffect(() => {
    if (!workspace) return;
    let active = true;
    const resolved = new Set<string>();
    const controller = new AbortController();
    // One file decoder/fitter at a time. A new solve can still capture live.
    let fileReviews = Promise.resolve();
    async function analyze(attempt: Pending, live?: TimerReconstructionResult): Promise<CameraTimerResult> {
      const { id, event, elapsedMs, scramble, simulatedFile } = attempt;
      const outcome = { id, event, elapsedMs, ...(simulatedFile && { simulated: true }) };
      const tracks = live && await cameraTimerReview(live, elapsedMs, attempt.poses, languageRef.current).catch(() => null);
      if (tracks) return { ...outcome, ...tracks };
      const file = simulatedFile ?? await attempt.movie;
      if (!file || !active) return { ...outcome, moves: null };
      const review = fileReviews.then(async () => {
        controller.signal.throwIfAborted();
        const { reviewTimedCameraFile } = await import('@/lib/video-recon/engine/review-timed-camera-file');
        let result = await reviewTimedCameraFile(id, file, controller.signal, workspace => setRecovery({ id, workspace }), !simulatedFile, scramble);
        if (result?.config && !simulatedFile) {
          // The recorded file starts at timer start. Ignore the file analyzer's
          // inferred start when assigning turns to the ordinary timer's clock.
          result = { ...result, config: { ...result.config, requested_start_seconds: 0 } };
        }
        if (scramble.trim() && result?.config && result.result?.inferred_scramble) {
          const { alignKnownOpening } = await import('@/lib/video-recon/engine/known-opening');
          const stop = result.config.requested_start_seconds + elapsedMs / 1000;
          const checked = await alignKnownOpening(scramble, result.result, timerLastMoveFrame(stop, result.config.fps));
          result = checked ? { ...result, config: { ...result.config, scramble }, result: checked } : undefined;
        }
        const recovered = result && await cameraTimerReview(result, elapsedMs, result.poses, languageRef.current);
        return { ...outcome, ...(recovered ?? { moves: null }),
          fileRecovery: !!recovered, liveMessage: live?.message };
      });
      fileReviews = review.then(() => {}, () => {});
      try { return await review; }
      finally { if (active) setRecovery(current => current?.id === id ? undefined : current); }
    }
    const publish = () => {
      const results = workspace.getSnapshot().timerReconstructions;
      for (const attempt of pending.current.values()) {
        const result = results[attempt.id];
        if (resolved.has(attempt.id)) continue;
        if (attempt.live && result?.status !== 'solved' && result?.status !== 'failed') {
          const view = workspace.getSnapshot();
          // A single bad fit is recoverable. Only a terminal source failure
          // transfers ownership, after the live worker has been cancelled.
          if (view.status !== 'error' && !view.mediaError) continue;
          workspace.cancelTimerSearch(attempt.id, view.mediaError || view.error);
        }
        resolved.add(attempt.id);
        void analyze(attempt, attempt.live ? result : undefined).catch((): CameraTimerResult => ({
          id: attempt.id, event: attempt.event, elapsedMs: attempt.elapsedMs, moves: null,
          ...(attempt.simulatedFile && { simulated: true }), liveMessage: result?.message,
        })).then(result => {
          if (!active) return;
          pending.current.delete(attempt.id);
          resolved.delete(attempt.id);
          setWaiting(pending.current.size > 0);
          resultCallback.current(result);
        });
      }
    };
    refresh.current = publish;
    const unsubscribe = workspace.subscribe(publish);
    publish();
    return () => { active = false; controller.abort(); refresh.current = undefined; unsubscribe(); };
  }, [workspace]);

  const start = useCallback((scramble: string, startedAtMs: number, file?: File) => {
    const workspace = workspaceRef.current;
    tail.current?.finish();
    if (!workspace) return;
    const view = workspace.getSnapshot();
    const live = view.timerReady && (!!file || !!scramble.trim());
    const id = crypto.randomUUID();
    latestId.current = id;
    setLatestMovie(undefined);
    let recorder: Attempt['recorder'];
    if (!file && view.stream) {
      try {
        recorder = startCameraRecording(view.stream);
        void recorder.result.then(movie => {
          if (latestId.current === id) setLatestMovie({ id, file: movie });
        }, () => {});
      } catch { /* The live fitter can still reconstruct when MediaRecorder is unavailable. */ }
    }
    const startClockMs = performance.timeOrigin + startedAtMs;
    const poses = live ? workspace.startTimerSolve(id, scramble, startClockMs) : undefined;
    activeAttempt.current = { id, startClockMs, workspace, scramble, simulatedFile: file, recorder, live, poses };
  }, []);

  const stop = useCallback((event: EventId, elapsedMs: number) => {
    const attempt = activeAttempt.current;
    activeAttempt.current = undefined;
    if (!attempt) return;
    const { id, live, recorder, simulatedFile, scramble } = attempt;
    const disconnected = !!recorder && !attempt.workspace.getSnapshot().stream?.active;
    if (disconnected) {
      // MediaRecorder may already have finalized a usable file when its
      // source ended. There are no more live frames to wait for.
      void recorder.stop();
    } else if (recorder) {
      const finish = () => {
        clearTimeout(timeout);
        tail.current = undefined;
        void recorder.stop();
      };
      const timeout = setTimeout(finish, TIMER_CAMERA_END_VIEW_SECONDS * 1000);
      tail.current = { finish };
    }
    pending.current.set(id, { id, event, elapsedMs, scramble, simulatedFile, poses: attempt.poses, live: live && !disconnected,
      movie: recorder?.result });
    setWaiting(true);
    if (live && disconnected) {
      attempt.workspace.stopTimerSolve(id, attempt.startClockMs + elapsedMs, 0);
      attempt.workspace.cancelTimerSearch(id, attempt.workspace.getSnapshot().mediaError || 'Camera disconnected');
    } else if (live) attempt.workspace.stopTimerSolve(id, attempt.startClockMs + elapsedMs);
    queueMicrotask(() => refresh.current?.());
    return attempt.id;
  }, []);

  const cancel = useCallback(() => {
    const attempt = activeAttempt.current;
    activeAttempt.current = undefined;
    if (!attempt) return;
    latestId.current = undefined;
    attempt.recorder?.cancel();
    if (!attempt.live) return;
    attempt.workspace.stopTimerSolve(attempt.id, performance.timeOrigin + performance.now(), 0);
    attempt.workspace.deleteTimerSolve(attempt.id);
  }, []);

  return { attach, connect, simulate, cancelConnect, start, stop, cancel, waiting, workspace, recovery, latestMovie,
    capturing: !!activeAttempt.current, isPending: (id: string) => pending.current.has(id) };
}
