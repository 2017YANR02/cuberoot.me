import { packWireframe, strokeWireframe } from '@cuberoot/timer-ui/video/wireframe';
import { translateFtoFaceConvention } from '@cuberoot/puzzle-render-core/engine/fto/ftoEifMoves';
import {
  INITIAL_VIDEO_TRANSFORM,
  isIdentityVideoTransform,
  mapSourceCropToTransformed,
  mapTransformedCropToSource,
  transformVideoDimensions,
  untransformWireframePolygons,
  type VideoImageTransform,
} from '@cuberoot/timer-ui/video/image-tools';
import { HandSkeleton, type HandStatus } from './engine/hand-skeleton';
import { FramePresenter, frameDimensions, type FrameSource, type OpeningFrame, type OverlayPainter } from "./engine/frame-presenter";
import type { RecordingContext } from "./engine/detection-recording";
import type {
  FrameResult,
  InferenceBackend,
  ModelManifest,
  Settings,
  WorkerRequest,
  WorkerResponse,
} from "./engine/detector";
import { FrameQueue, FrameSelector, openVideoFile } from "./engine/frame-stream";
import type { SourceFrame, VideoFileSource } from "./engine/frame-stream";
import { closeVideoCamera, requestVideoCamera, startCameraCapture } from "./engine/camera-source";
import type { CameraCapture, VideoCameraInput } from "./engine/camera-source";
import type { SimulatedVideoCamera } from './engine/simulated-camera';
import { startCameraRecording } from "./engine/camera-recording";
import { createRecordingSounds } from "./engine/recording-sounds";
import { PoseFitter, type PoseFittingOptions } from "./engine/pose-fitter";
import type { FittedPose } from "./engine/pose-types";
import { OrderedStage } from "./engine/ordered-stage";
import { prepareNativeReviewPose } from './engine/native-review-pose';
import type { RecordingCacheRequest } from "./engine/recorded-frame-observations";
import { VideoResultCache, videoResultKey } from "./engine/video-result-cache";
import type { SavedVideoResult } from "./engine/video-result-cache";
import { reviewIssues, reviewProfile } from "./engine/review-diagnostic";
import { readTimerFileReview, reviewFileDigest, saveTimerFileReview, type ReviewWireframe as Wireframe, type TimerFileReview } from './engine/timer-file-review-cache';
import poseManifest from '../../public/vendor/video-recon/pose/pipeline.json';
import { MoveSearch } from "./engine/move-search";
import { RECONSTRUCTION_TIMEOUT_MS, type MoveSearchResult } from "./engine/move-search-types";
import { openingResample, type OpeningResample } from './engine/opening-resample';
import { alignKnownOpening } from './engine/known-opening';
import { AUTO_RECON_MAX_SECONDS, trimRange } from "./engine/solve-range";
import { projectedWireframe, poseIsFlagged } from "./engine/reconstruction-view";
import { buildColorTimeline } from "./engine/cube-colors";
import { buildCubeReplayTimelines, projectMeasuredFrames, measuredCubeFrame, projectedCubeAtFrame } from "./engine/projected-cube";
import { reviewIndex, steppedTimestamp, frameArrow } from "./engine/frame-review";
import { PLAYBACK_SPEEDS, ReviewPlaybackClock } from "./engine/playback-timing";
import type { PlaybackSpeed } from "./engine/playback-timing";
import {createSearchConfig,ADMISSION_CAPACITY,MEDIA_CLOCK_HZ} from "./pose-fitter/runtime/reconstruction-policy.mjs";
import { TimerReconstruction } from './engine/timer-reconstruction';
import { TIMER_CAMERA_END_VIEW_SECONDS, type TimerReconstructionResult } from './engine/cube-timer';
import type {CameraCaptureMetrics} from './engine/camera-metrics';
import {TimerReplayStore,replayReconstruction,recordedFileReplay,type TimerReplay} from './engine/timer-replay';
import {LocalReplayStorage,TimerReplayCache} from './engine/timer-replay-cache';
import {TimerCaptureGate} from './engine/timer-capture';
import {hasWebGpuAdapter} from './engine/runtime-config';
import {cropPixels, detectVideoBars, exclusionPixels, fillExclusions} from './engine/source-crop';
import type {SourceCrop, PixelCrop} from './engine/source-crop';
import { createVideoWorker, VIDEO_RECON_ASSETS } from './engine/worker-assets';
import type { RunMetadata } from './engine/run-provenance';
import { reviewCubeEvent, usesCubeReplay, videoPuzzle, type MultiProgress, type MultiResult, type VideoEvent } from './multi/types';

export type WorkspaceTab = 'detector' | 'timer' | 'record';
type FtoNotation = Parameters<typeof translateFtoFaceConvention>[1];
const RECORDING_LIMIT_MS = 5 * 60 * 1000;
// Long big-cube solves often exceed the 3x3 live detector's automatic range.
const MULTI_AUTO_REVIEW_SECONDS = 180;
const MOVE_REPLAY_RATE = .25 satisfies PlaybackSpeed;

let pendingFingerprints: Promise<NonNullable<RunMetadata['fingerprints']>> | undefined;
function fingerprints(base: string) {
  return pendingFingerprints ??= fetch(new URL('workers/fingerprints.json', base)).then(response => {
    if (!response.ok) throw new Error('Unable to load reconstruction fingerprints');
    return response.json();
  }).catch(error => {
    pendingFingerprints = undefined;
    throw error;
  });
}

function memoizeLast<Args extends unknown[], Result>(calculate: (...args: Args) => Result) {
  let last: { args: Args; result: Result } | undefined;
  const read = (...args: Args) => {
    if (!last || args.some((value, index) => !Object.is(value, last!.args[index]))) {
      last = { args, result: calculate(...args) };
    }
    return last.result;
  };
  return Object.assign(read, { clear() { last = undefined; } });
}

/** Browser-side detector and timer session. The workers and ordered pipeline
 * keep ownership of admitted frames. React observes immutable UI snapshots. */
export function createVideoWorkspace(stage: HTMLCanvasElement, initialTab: WorkspaceTab,
  onReviewFile?: (file: File, scramble: string, live?: TimerReconstructionResult) => void,
  onRecordedClip?: () => void | Promise<unknown>,
  recoverHiddenFrames = !!onReviewFile,
  recordOnly = false,
) {
  let fileIdentity: string | undefined;
  let pendingReviewSettings: string | undefined;
  let cachedReview: TimerFileReview | undefined;
  type TakeObservations = { takeId: string; origin: number; movieClock?: boolean; wireframes: Wireframe[] };
  let liveObservations: TakeObservations | undefined;
  const recordings = new WeakMap<File, TakeObservations>();
  let reusedDetections = 0;
  let autoReviewFile: File | undefined;
  let autoTrimmed = false;
  const listeners = new Set<() => void>();
  let publishPending = false;
  let fileReviewSequence = 0;
  let multiController: AbortController | undefined;
  // The published time belongs to one film and selection. It never goes to
  // the recognizer and must not follow a different clip after re-trimming.
  const singles = new WeakMap<File, { start: number; end: number; seconds: number }>();
  // The lazy replay component owns the puzzle geometry. Keep video presentation
  // on the decoder clock without loading those models into the timer.
  let replayGrid: ((time: number) => Wireframe | undefined) | undefined;
  let multiTimeline: { timestamp: number }[] = [];
  const state = new Proxy({
    activeTab: initialTab,
    videoEvent: '333' as VideoEvent,
    ftoNotation: 'simulator' as FtoNotation,
    detectorScramble: '',
    multiProgress: undefined as MultiProgress | undefined,
    multiResult: undefined as MultiResult | undefined,
    multiSegmentIndex: 0,
    followFour: true,
    replayMoveIndex: undefined as number | undefined,
    timerBusy: false,
    timerCamera: false,
    cameraClockOriginMs: undefined as number | undefined,
    cameraConnecting: false,
    cameraRecording: undefined as {
      id: string; scramble: string; phase: 'recording' | 'finalizing' | 'error'; fileOnly?: boolean; file?: File; error?: string; reviews?: number; recovered?: boolean; movieAnalyzed?: boolean;
    } | undefined,
    cameraRecordingError: '',
    recordingReview: undefined as 'opening' | 'ready' | 'range' | 'running' | undefined,
    cameraRecordingReplay: undefined as TimerReplay | undefined,
    timerReconstructions: {} as Record<string, TimerReconstructionResult>,
    timerReplays: {} as Record<string,TimerReplay>,
    replayLoading: false,
    replayStorageError: '',
    timerCapturePhase: 'idle' as 'idle'|'capturing'|'draining',
    manifest: undefined as ModelManifest | undefined,
    status: (recordOnly ? "ready" : "loading") as "loading" | "ready" | "error",
    modelDownload: undefined as { receivedBytes: number; totalBytes: number } | undefined,
    error: "",
    mediaError: "",
    sourceName: "",
    sourceKind: "none" as "none" | "image" | "video" | "camera",
    running: false,
    playbackSpeed: 1 as PlaybackSpeed,
    processedFrames: 0,
    queuedFrames: 0,
    sourceFps: 0,
    bboxThreshold: 0.25,
    roiPadding: 0.4,
    showRoi: false,
    showWireframe: true,
    handStatus: 'off' as HandStatus,
    searchEnabled: true,
    initialScramble: "",
    skipFailedSpans: recoverHiddenFrames,
    openingHoldSeconds: 0,
    searchDiagnostics: true,
    searchBidirectional: true,
    searchCleanup: true,
    searchCleanupTolerance: 0.08,
    searchResult: undefined as MoveSearchResult | undefined,
    previewSearch: undefined as MoveSearchResult | undefined,
    searchError: "",
    poseError: "",
    fitBufferedFrames: 0,
    presentedTimestamp: 0,
    videoInputComplete: false,
    fileReviewId: undefined as number | undefined,
    fileSelectedAt: 0,
    reviewStartedAt: 0,
    trimming: false,
    solveStart: 0,
    solveEnd: 0,
    uploadedFile: undefined as File | undefined,
    sourceCrop: undefined as SourceCrop | undefined,
    sourceExclusions: undefined as SourceCrop[] | undefined,
    sourceTransform: { ...INITIAL_VIDEO_TRANSFORM } as VideoImageTransform,
    videoSize: undefined as {width: number; height: number} | undefined,
    cropLocked: false,
    cropLoading: false,
    cropPreview: undefined as {url: string; width: number; height: number; kind: 'image' | 'video'} | undefined,
    thumbnails: [] as string[],
    reviewInitialized: false,
    captureFps: 0,
    thresholds: [0.25, 0.4, 0.25, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9],
    presenceThreshold: 0.05,
    result: undefined as FrameResult | undefined,
    fps: 0,
    duration: 0,
    position: 0,
    stream: undefined as MediaStream | undefined,
    captureStopped: false,
  }, {
    set(target, key, value) {
      if (!Object.is(Reflect.get(target, key), value)) {
        Reflect.set(target, key, value);
        if (!publishPending) {
          publishPending = true;
          queueMicrotask(publish);
        }
      }
      return true;
    },
  });


  const timerReplayCache=new TimerReplayCache(new LocalReplayStorage(),(clip,loading=false,error='')=>{
    state.timerReplays=clip?{[clip.id]:clip}:{};state.replayLoading=loading;state.replayStorageError=error;
  });
  const timerReplayStore=new TimerReplayStore(clip=>{
    if (clip.id === state.cameraRecording?.id) state.cameraRecordingReplay = clip;
    else timerReplayCache.publish(clip);
  });
  const timerCaptureGate=new TimerCaptureGate();
  const timerPoseOptions = new Map<string, PoseFittingOptions>();

  const timerReconstruction = new TimerReconstruction(
    (config, onResult, onError) => new MoveSearch(baseUrl, config, onResult, onError, config.frame_clock === 'video_milliseconds'),
    (id, value) => {
      state.timerReconstructions = {
        ...state.timerReconstructions, [id]: value,
      };
    },
    id=>{
      const playback=replayReconstruction(state.timerReconstructions[id]);
      if (id === state.cameraRecording?.id) {
        clearTimeout(recordingDrainDeadline);
        state.timerReconstructions = { ...state.timerReconstructions, [id]: playback };
        return;
      }
      timerReplayCache.finish(id, playback);
      state.timerReconstructions = { ...state.timerReconstructions, [id]: playback };
    });
  let recordingHandoff: number | undefined;
  function selectTab(tab: WorkspaceTab) {
    if (state.timerBusy || tab === state.activeTab) return;
    // The recording URL can briefly reappear while its query update is
    // pending. Only guard the take that just changed ownership.
    if (tab === 'record' && state.activeTab === 'detector' && recordingHandoff === generation) return;
    // Both camera modes share the same capture pipeline, including pending solve tails.
    if (state.activeTab !== 'detector' && tab !== 'detector' &&
      (state.sourceKind === 'camera' || state.cameraConnecting)) {
      state.activeTab = tab;
      return;
    }
    if (state.activeTab === 'record' || tab === 'record') stopSource();
    if (tab !== 'detector') {
      if (state.uploadedFile) stopSource();
      moveSearch?.dispose(); moveSearch = undefined; state.searchResult = undefined; state.searchError = '';
      if (state.sourceKind === 'camera') state.timerCamera = true;
    }
    if (tab === 'detector' && (state.timerCamera || state.sourceKind === 'camera')) stopSource();
    state.activeTab = tab;
  }
  const cameraReady = () => state.sourceKind === 'camera' && state.running && !state.captureStopped &&
    state.status === 'ready' && state.cameraClockOriginMs !== undefined;
  const isMulti = () => videoPuzzle(state.videoEvent) !== '333';
  // A multi-blind recording contains independent solves with different scrambles.
  const reviewAfterCapture = () => recordOnly || (!!onRecordedClip && (isMulti() || state.videoEvent === '333mbf' || state.videoEvent === '333bf'));
  let timerPreviewStart = 0;
  function recordingPhase(): 'idle' | 'recording' | 'finalizing' | 'complete' | 'error' {
    const attempt = state.cameraRecording;
    if (!attempt) return state.cameraRecordingError ? 'error' : 'idle';
    if (attempt.phase !== 'finalizing') return attempt.phase;
    if ((!attempt.file && !attempt.error) || (movieInput?.id === attempt.id && !movieInput.done)) return 'finalizing';
    const reconstruction = state.timerReconstructions[attempt.id];
    if (reconstruction?.status === 'failed') return 'error';
    if (reconstruction?.status !== 'solved' || !state.cameraRecordingReplay?.complete) return 'finalizing';
    return attempt.error || !reconstruction.moves?.length ? 'error' : 'complete';
  }
  const recordingBusy = () => ['recording', 'finalizing'].includes(recordingPhase());
  function startTimerSolve(id: string, scramble: string, clockMs: number) {
    if (state.cameraClockOriginMs === undefined) return;
    const encoded = movieInput?.id === id;
    const start = encoded ? 0 : (clockMs - state.cameraClockOriginMs) / 1000;
    const filming = id === state.cameraRecording?.id;
    const precedingTail = encoded ? undefined : timerCaptureGate.shortenTailBefore(start);
    if (precedingTail) {
      timerReconstruction.stop(precedingTail.id, precedingTail.stop, precedingTail.tail);
      timerReplayStore.stop(precedingTail.id, precedingTail.stop, precedingTail.tail);
    }
    const captureStart = encoded ? 0 : timerCaptureGate.start(id, start, filming ? 0 : undefined);
    if (filming && onReviewFile) liveObservations = { takeId: id, origin: captureStart, movieClock: encoded, wireframes: [] };
    const config = timerReconstruction.start(
      id, scramble, start, state.sourceFps || 30, false,
      captureStart, filming, filming || !!simulatedCamera, !filming, encoded || filming && !!onReviewFile,
    );
    timerPoseOptions.set(id, { scramble: config.scramble, turningStartFrame: config.turning_start_frame, camera: !encoded && !(filming && onReviewFile), video: encoded || filming && !!onReviewFile });
    if (!filming) timerReplayCache.begin(id, !simulatedCamera);
    const poses = timerReplayStore.start(id,start,config.fps,captureStart, !encoded && !(filming && onReviewFile));
    timerPreviewStart = captureStart;
    state.timerCapturePhase='capturing';
    if (encoded) capture?.pause();
    else capture?.resume(captureStart);
    const simulation = simulatedCamera;
    if (simulation) void simulation.play().catch(error => {
      if (simulation === simulatedCamera) state.mediaError = error instanceof Error ? error.message : String(error);
    });
    if (filming) return;
    state.timerReconstructions = { ...state.timerReconstructions, [id]: { status: 'collecting' } };
    return poses;
  }
  function stopTimerSolve(id: string, clockMs: number, tail = id === state.cameraRecording?.id ? 0 : TIMER_CAMERA_END_VIEW_SECONDS) {
    if (state.cameraClockOriginMs !== undefined) {
      const timestamp = (clockMs - state.cameraClockOriginMs) / 1000;
      timerReconstruction.stop(id, timestamp, tail);
      timerReplayStore.stop(id, timestamp, tail);
      timerCaptureGate.stop(id, timestamp, tail);
    }
  }
  type MovieFrames = NonNullable<ReturnType<typeof startCameraRecording>['frames']>;
  let cameraRecorder: Omit<ReturnType<typeof startCameraRecording>, 'frames'> | undefined;
  let recordingSounds: ReturnType<typeof createRecordingSounds> | undefined;
  let movieInput: { id: string; frames: MovieFrames; done: boolean; count: number } | undefined;
  function releaseMovieInput() {
    movieInput?.frames.close();
    movieInput = undefined;
  }
  let sparseTake: { id: string; file: File } | undefined;
  let recordingDeadline: ReturnType<typeof setTimeout> | undefined;
  let recordingDrainDeadline: ReturnType<typeof setTimeout> | undefined;
  let recordingFinishDeadline: ReturnType<typeof setTimeout> | undefined;

  // A streaming decoder can fail even when MediaRecorder can finish writing
  // the file. Keep the original take and transfer it to ordinary file review.
  function fallBackToMovie() {
    const input = movieInput;
    const attempt = state.cameraRecording;
    if (!input || attempt?.id !== input.id) return false;
    releaseMovieInput();
    timerReconstruction.cancelSolve(input.id);
    timerReplayStore.remove(input.id);
    timerPoseOptions.delete(input.id);
    state.timerCapturePhase = 'idle';
    state.cameraRecording = { ...attempt, fileOnly: true };
    if (attempt.phase === 'finalizing' && attempt.file) reviewSavedCameraFile(attempt.file);
    return true;
  }

  function clearCameraRecording() {
    sparseTake = undefined;
    releaseMovieInput();
    liveObservations = undefined;
    clearTimeout(recordingDeadline);
    clearTimeout(recordingDrainDeadline);
    clearTimeout(recordingFinishDeadline);
    cameraRecorder?.cancel();
    cameraRecorder = undefined;
    const id = state.cameraRecording?.id;
    if (id) {
      timerReconstruction.cancelSolve(id);
      timerReplayStore.remove(id);
      const remaining = { ...state.timerReconstructions };
      delete remaining[id];
      state.timerReconstructions = remaining;
    }
    state.cameraRecording = undefined;
    state.cameraRecordingReplay = undefined;
    state.cameraRecordingError = '';
  }

  function finishCameraRecording(clockMs = performance.timeOrigin + performance.now(), shutterSettled?: Promise<void>) {
    const attempt = state.cameraRecording;
    const recorder = cameraRecorder;
    if (!attempt || attempt.phase !== 'recording' || !recorder) return;
    clearTimeout(recordingDeadline);
    state.cameraRecording = { ...attempt, phase: 'finalizing' };
    // Stop the encoder immediately. Keep the viewfinder until its visible stop transition ends.
    const fileReady = Promise.all([recorder.stop(), shutterSettled]).then(([file]) => file);
    if (attempt.fileOnly) {
      void fileReady.then(file => {
        if (disposed || state.cameraRecording?.id !== attempt.id) return;
        reviewSavedCameraFile(file);
      }, cause => {
        if (!disposed && state.cameraRecording?.id === attempt.id) {
          state.cameraRecording = { ...attempt, phase: 'error', error: String(cause) };
        }
      }).finally(() => { if (cameraRecorder === recorder) cameraRecorder = undefined; });
      return;
    }
    const encoded = movieInput?.id === attempt.id;
    if (!encoded) stopTimerSolve(attempt.id, clockMs);
    if (!encoded) recordingDrainDeadline = setTimeout(() => {
      if (attempt.id !== state.cameraRecording?.id || state.timerCapturePhase !== 'capturing') return;
      closeTimerInput('The camera stopped delivering frames.');
      capture?.idle();
      state.timerCapturePhase = 'idle';
    }, 2500);
    recordingFinishDeadline = setTimeout(() => {
      const current = state.cameraRecording;
      if (current?.id !== attempt.id || !recordingBusy()) return;
      if (encoded && current.file) {
        reviewSavedCameraFile(current.file);
        return;
      }
      timerReconstruction.cancelSolve(current.id, 'Live reconstruction timed out.');
      timerReplayStore.closeInput();
      state.cameraRecording = { ...current, phase: 'error', error: current.error || 'Live reconstruction timed out.' };
      recorder.cancel();
      stopSource();
    }, 45_000);
    void fileReady.then(file => {
      if (attempt.id === state.cameraRecording?.id && state.cameraRecording.phase === 'finalizing' && !disposed) {
        if (state.cameraRecording.fileOnly) { reviewSavedCameraFile(file); return; }
        state.cameraRecording = { ...state.cameraRecording, file };
        if (encoded && onReviewFile) {
          capture?.stop();
          capture = undefined;
          releaseCameraInput();
        }
      }
    }, cause => {
      if (attempt.id !== state.cameraRecording?.id || disposed) return;
      releaseMovieInput();
      timerReconstruction.cancelSolve(attempt.id);
      timerReplayStore.remove(attempt.id);
      timerPoseOptions.delete(attempt.id);
      state.timerCapturePhase = 'idle';
      state.cameraRecording = { ...state.cameraRecording, phase: 'error', error: cause instanceof Error ? cause.message : String(cause) };
    }).finally(() => { if (cameraRecorder === recorder) cameraRecorder = undefined; });
  }

  // A recorded file owns its own timeline (starting at zero), independent of
  // the live camera clock and the subset of frames admitted during capture.
  let recordingReviewDeadline: ReturnType<typeof setTimeout> | undefined;
  function armRecordingReviewTimeout() {
    clearTimeout(recordingReviewDeadline);
    const token = generation;
    recordingReviewDeadline = setTimeout(() => {
      if (token === generation && state.recordingReview) finishRecordingReview('Reading the recorded video timed out.');
    }, 120_000);
  }
  function reviewCameraRecording() {
    const attempt = state.cameraRecording;
    if (disposed || state.activeTab !== 'record' || !attempt?.file || recordingPhase() !== 'error' || state.recordingReview) return;
    if (onReviewFile) {
      reviewSavedCameraFile(attempt.file);
      return;
    }
    clearTimeout(recordingDrainDeadline);
    clearTimeout(recordingFinishDeadline);
    timerReplayStore.remove(attempt.id);
    state.cameraRecording = { ...attempt, reviews: (attempt.reviews ?? 0) + 1, recovered: undefined };
    state.initialScramble = attempt.scramble;
    const opening = openFile(attempt.file);
    const token = generation;
    state.recordingReview = 'opening';
    armRecordingReviewTimeout();
    void opening.then(() => {
      if (token === generation && !disposed && state.recordingReview === 'opening') state.recordingReview = 'ready';
    }).catch(cause => {
      if (token === generation && !disposed) finishRecordingReview(String(cause));
    });
  }
  function reviewSavedCameraFile(file: File) {
    const attempt = state.cameraRecording;
    if (!attempt) return;
    releaseMovieInput();
    if (onRecordedClip && reviewAfterCapture()) {
      // Transfer the saved movie before changing the URL. The next tab effect
      // must see the file as its own input, otherwise it closes its decoder.
      clearCameraRecording();
      const opening = openLocalReview({ file, scramble: attempt.scramble });
      const token = generation;
      recordingHandoff = token;
      const settled = () => { if (recordingHandoff === token) recordingHandoff = undefined; };
      void Promise.resolve(onRecordedClip()).then(settled, settled);
      void opening.then(() => {
        if (token !== generation || disposed || !state.trimming) return;
        if (isMulti() && state.duration <= MULTI_AUTO_REVIEW_SECONDS) void beginReconstruction();
        else if (state.videoEvent === '333bf' && state.duration <= AUTO_RECON_MAX_SECONDS) autoReviewFile = file;
      });
      return;
    }
    if (onReviewFile) {
      const live = state.timerReconstructions[attempt.id];
      if (liveObservations) recordings.set(file, liveObservations);
      clearCameraRecording();
      stopSource();
      onReviewFile(file, attempt.scramble, live);
      return;
    }
    state.cameraRecording = { ...attempt, phase: 'error', file };
    reviewCameraRecording();
  }
  function reviewRecordedFile(id: string, file: File) {
    if (disposed || state.activeTab !== 'record' || recordingBusy() || state.recordingReview) return;
    clearCameraRecording();
    state.cameraRecording = { id, scramble: state.initialScramble.trim(), phase: 'finalizing' };
    reviewSavedCameraFile(file);
  }
  async function editRecordedFile() {
    const file = state.cameraRecording?.file;
    if (!file || !onRecordedClip || disposed || state.activeTab !== 'record' || recordingBusy() || state.recordingReview) return;
    // A user-initiated query change can briefly publish the previous tab.
    // Let navigation settle before opening the retained movie for trimming.
    await onRecordedClip();
    if (disposed || file !== state.cameraRecording?.file || recordingBusy()) return;
    clearCameraRecording();
    void openLocalReview({ file, scramble: state.initialScramble });
  }
  function updateRecordingReview() {
    const error = state.mediaError || state.poseError || state.searchError || (state.status === 'error' && state.error);
    if (error) {
      finishRecordingReview(error);
    } else if (state.recordingReview === 'ready' && state.trimming && state.status === 'ready') {
      if (state.duration <= AUTO_RECON_MAX_SECONDS) void beginReconstruction();
      else {
        clearTimeout(recordingReviewDeadline);
        state.recordingReview = 'range';
      }
    } else if (state.recordingReview === 'running' && derived.reconstructionComplete) {
      finishRecordingReview();
    }
  }
  function finishRecordingReview(error?: string) {
    const attempt = state.cameraRecording;
    if (!attempt?.file || !state.recordingReview) return;
    const result = state.searchResult;
    const rows = derived.reviewRows;
    if (!error && derived.cubeSolved && result && rows.length && result.steps.some(step => step.state_moves.length)) {
      const clip = recordedFileReplay(attempt.id, rows, result, {
        scramble: reconstructedScramble(), fps: clockFps(), source_fps: state.sourceFps, frame_clock: moveSearch?.config.frame_clock,
        turning_start_frame: moveSearch?.config.turning_start_frame, requested_start_seconds: state.solveStart,
        source_origin_seconds: searchOriginTimestamp, source_end_seconds: state.solveEnd,
      });
      state.timerReconstructions = { ...state.timerReconstructions, [attempt.id]: clip.reconstruction };
      state.cameraRecordingReplay = clip;
      state.cameraRecording = { ...attempt, phase: 'finalizing', error: undefined, recovered: true };
    } else {
      const reason = result?.inference_failure;
      const live = state.timerReconstructions[attempt.id];
      if (reason && live?.result) {
        state.timerReconstructions = { ...state.timerReconstructions, [attempt.id]: { ...live,
          result: { ...live.result, inference_failure: reason } } };
      }
      state.cameraRecording = { ...attempt, phase: 'error', recovered: false, error: error || 'The full recording could not be reconstructed.' };
    }
    stopSource();
    readReview('none', '', 0, 0, videoResults.revision);
  }
  // A browser may support camera recording but not transferable camera frames.
  // Keep the original recording and pass it to the same file review pipeline.
  const canRecordFileOnly = () => state.activeTab === 'record' && state.sourceKind === 'camera' &&
    !!state.stream?.active && typeof MediaRecorder !== 'undefined' && (reviewAfterCapture() || !capture || state.status === 'error');
  function recordCamera(zoomCanvas?: HTMLCanvasElement) {
    if (state.activeTab !== 'record' || !state.stream || (!cameraReady() && !canRecordFileOnly()) || recordingBusy()) return;
    let recorder: ReturnType<typeof startCameraRecording>;
    try {
      state.sourceFps = state.stream.getVideoTracks()[0]?.getSettings().frameRate || state.sourceFps;
      recorder = startCameraRecording(state.stream, !reviewAfterCapture() && state.status !== 'error', recordingSounds?.stop, zoomCanvas);
    } catch (cause) {
      state.cameraRecordingError = cause instanceof Error ? cause.message : String(cause);
      return;
    }
    clearCameraRecording();
    cameraRecorder = recorder;
    try {
      const id = crypto.randomUUID();
      if (recorder.frames) movieInput = { id, frames: recorder.frames, done: false, count: 0 };
      const fileOnly = !movieInput && canRecordFileOnly();
      if (movieInput) {
        state.cameraClockOriginMs = performance.timeOrigin + performance.now();
        state.running = true;
        resetTracking = true;
        resetPose = true;
      }
      state.cameraRecording = { id, scramble: state.initialScramble.trim(), phase: 'recording', fileOnly };
      if (!fileOnly) startTimerSolve(id, state.initialScramble.trim(), performance.timeOrigin + performance.now());
      scheduleNext();
      const ended = () => { if (cameraRecorder === recorder) finishCameraRecording(); };
      void recorder.result.then(ended, ended);
      recordingDeadline = setTimeout(finishCameraRecording, RECORDING_LIMIT_MS);
      recordingSounds?.start();
    } catch (cause) {
      clearCameraRecording();
      state.cameraRecordingError = cause instanceof Error ? cause.message : String(cause);
    }
  }
  function closeTimerInput(message?: string) {
    if (!state.timerCamera) return;
    finishCameraRecording();
    timerCaptureGate.clear();
    timerPoseOptions.clear();
    timerReplayStore.closeInput();
    timerReconstruction.closeInput(message);
  }
  function deleteTimerSolve(id:string){
    timerReconstruction.cancelSolve(id);timerReplayStore.remove(id);timerReplayCache.remove(id);
    const remaining={...state.timerReconstructions};delete remaining[id];state.timerReconstructions=remaining;
  }
  function clearTimerSession(ids:string[]){
    timerReconstruction.cancel('Session cleared');timerReplayStore.clear();timerReplayCache.clear();
    for (const id of ids) timerReplayCache.remove(id);
    state.timerReconstructions={};
  }


  const size = 256;
  let backend: InferenceBackend = "webgpu";
  // A detector fallback changes the provider, not the file timeline. Pin its
  // key so earlier frames, pending fits and the retried frame stay together.
  let frameCacheBackend: InferenceBackend = backend;
  let detectorRuntime: { backend: InferenceBackend; threads: number; isolated: boolean; fallbackReason?: string } | undefined;
  let poseExecutionProvider: InferenceBackend | 'coreml' | undefined;
  let detectorIdentity:Extract<WorkerResponse,{type:'ready'}>['models'],detectorPreprocessing='gpu';


  let busy = false,
    refreshPending = false,
    resetTracking = true;


  const showPose = true;


  let moveSearch: MoveSearch | undefined;


  let poseFitter: PoseFitter | undefined;
  let resetPose = true;

  const videoResults = new VideoResultCache();


  let requestedReviewTimestamp:number|undefined,reviewInProgress=false;


  let previewVersion = 0, searchOriginTimestamp = 0;




  let acquireMs = 0,
    pacingMs = 0,
    scheduledAt = 0;
  let previousFrameStart = 0;


  let still: HTMLImageElement | undefined;
  let worker: Worker | undefined;
  let detectorReleasedAfterReview = false;
  function prepareNextReviewInput() {
    if (detectorReleasedAfterReview && !disposed) void loadModel();
  }

  function setVideoEvent(event: VideoEvent) {
    if (disposed || state.videoEvent === event || state.timerBusy || recordingBusy() || state.recordingReview) return;
    const previous = videoPuzzle(state.videoEvent);
    state.videoEvent = event;
    state.ftoNotation = 'simulator';
    if (previous !== videoPuzzle(event)) state.initialScramble = '';
    if (isMulti() && previous === '333') {
      // An in-flight detector download, pose or failure belongs to the 3x3
      // session. It must not block or stop a recording for another puzzle.
      modelGeneration++;
      releaseTimerFileWorkers();
      hands.reset();
      state.handStatus = 'off';
      state.status = 'ready';
      state.modelDownload = undefined;
      state.error = '';
    } else if (!recordOnly && !isMulti() && previous !== '333') {
      void loadModel();
    }
    if (state.activeTab === 'record' && state.cameraRecording?.file && onRecordedClip) {
      void editRecordedFile();
      return;
    }
    if (state.uploadedFile?.type.startsWith('image/') && isMulti()) {
      stopSource();
    } else if (state.uploadedFile?.type.startsWith('image/') && previous !== '333') {
      void openFile(state.uploadedFile);
    } else if (state.sourceKind === 'video' && state.uploadedFile && (!state.trimming || state.fileReviewId !== undefined)) {
      // A 3×3 session can still be trimming while awaiting its first decoded
      // frame. Invalidate that session too, retaining the user's selection.
      void openFile(state.uploadedFile, state.sourceCrop, { start: state.solveStart, end: state.solveEnd },
        true, state.fileSelectedAt, state.sourceTransform, state.sourceExclusions);
    }
  }

  let fileSource: VideoFileSource | undefined;
  let capture: CameraCapture | undefined;
  let simulatedCamera: SimulatedVideoCamera | undefined;
  function releaseCameraInput() {
    const input = simulatedCamera ?? state.stream;
    simulatedCamera = undefined;
    state.stream = undefined;
    if (input) closeVideoCamera(input);
  }
  let seekVersion = 0;
  let seekResume = false,
    seeking = false;


  let fileEnded = false;
  let playingDuringSearch = false;
  let reviewFrame: SourceFrame | undefined;
  let reviewEof = false;
  const reviewClock = new ReviewPlaybackClock();
  let decodedRange: { key: string; timestamps: number[]; complete: boolean } | undefined;
  type CameraEnd={timerEnd:true;id:string;timestamp:number;close():void};
  type CameraFrame=SourceFrame&{close():void;timerReset?:boolean;timerPose?:PoseFittingOptions};
  const cameraQueue = new FrameQueue<CameraFrame|CameraEnd>();
  const presenter = new FramePresenter();
  const hands = new HandSkeleton(status => {
    state.handStatus = status;
    // A running review already paints the latest landmarks on each frame.
    // Keep immediate feedback for toggles, completion and paused previews.
    if (!state.running || typeof status !== 'number' || status === 0) redrawOverlay();
  });
  let timer = 0,
    generation = 0,
    lastResultTime = 0,
    lastStarted = -Infinity;
  let disposed = false;
  let presentationTimes: number[] = [];
  let modelGeneration = 0;
  let currentFrame:
    | {
        snapshot?: OffscreenCanvas;
        retry?: Extract<WorkerRequest, { type: "frame" }>;
        generation: number;
        fitPose: boolean;
        fittingOptions: PoseFittingOptions;
        resetPose: boolean;
        timestamp: number;
        counted: boolean;
        camera: boolean;
        captureMetrics?:CameraCaptureMetrics;
        sentAt: number;
        drawMs: number;
        acquireMs: number;
        pacingMs: number;
        intervalMs: number;
        recording: RecordingContext;
        cacheKey: string;
      }
    | undefined;
  type FrameContext = NonNullable<typeof currentFrame>;
  type DetectedFrame = { context: FrameContext; result: FrameResult; detectorCompletedAt: number;
    fitting?: Promise<FittedPose>; fitter?: PoseFitter; fitStartedAtMs?: number; fitCompletedAtMs?: number };
  type CachedFrame = { saved: SavedVideoResult; context: Pick<FrameContext, "snapshot" | "generation" | "timestamp"> };
  type TimerEnd={timerEnd:true;id:string;timestamp:number;generation:number};
  // Recovery needs 180ms of future source context, plus the adjacent initial fit.
  const completionQueue = new OrderedStage<DetectedFrame | CachedFrame | TimerEnd>(ADMISSION_CAPACITY, completeFrame,
    (packet) => {if('context' in packet)presenter.releaseFrame(packet.context.snapshot);},
    (size) => { state.fitBufferedFrames = size; continuePipeline(); },
    (cause) => {
      state.mediaError = cause instanceof Error ? cause.message : String(cause);
      state.running = false;
      capture?.pause();
    });
  const idleWaiters: (() => void)[] = [];
  const baseUrl = new URL(VIDEO_RECON_ASSETS, location.origin).href;
  const runtimeFingerprints = () => fingerprints(baseUrl);
  const settings = (): Settings => ({
    thresholds: state.thresholds.map((value, id) =>
      Number.isFinite(value)
        ? Math.max(0, Math.min(1, value))
        : (state.manifest?.classThresholds[id] ?? 1),
    ),
    presenceThreshold: Number.isFinite(state.presenceThreshold)
      ? Math.max(0, Math.min(1, state.presenceThreshold))
      : 0.05,
    bboxThreshold: Number.isFinite(state.bboxThreshold)
      ? Math.max(0, Math.min(1, state.bboxThreshold))
      : 0.25,
    roiPadding: Number.isFinite(state.roiPadding)
      ? Math.max(0, Math.min(2, state.roiPadding))
      : 0.4,
  });
  const needsPose = () => state.timerCamera || state.activeTab === 'timer' || showPose || state.searchEnabled;
  const inferenceAllowed = () => (state.timerCamera || !moveSearch?.solved) && !(state.sourceKind === "video" && state.videoInputComplete);
  const displayPose = (): boolean => state.sourceKind === 'video'
    ? !state.trimming && (state.showWireframe || state.fileReviewId !== undefined && !derived.reconstructionComplete)
    : state.showWireframe;
  const clockFps = () => state.sourceKind === 'video' || state.sourceKind === 'camera' ? MEDIA_CLOCK_HZ : state.sourceFps || 30;
  const poseFittingOptions = () => state.timerCamera ? {scramble:'',turningStartFrame:null,originSeconds:0,camera:true} : ({scramble:moveSearch?.config.scramble ?? state.initialScramble.trim(),
    camera:state.sourceKind==='camera',video:state.sourceKind==='video',
    turningStartFrame:moveSearch ? moveSearch.config.turning_start_frame : state.openingHoldSeconds>0 ? Math.floor((searchOriginTimestamp+state.openingHoldSeconds)*clockFps()) : null,
    originSeconds:moveSearch?.config.source_origin_seconds??searchOriginTimestamp,
    endSeconds:state.sourceKind==="video"?(moveSearch?.config.source_end_seconds??state.solveEnd):undefined});
  const currentCacheKey = (fitPose = needsPose()) => videoResultKey(size, frameCacheBackend, settings(), fitPose, poseFittingOptions(), state.sourceTransform);
  function findSavedResult(timestamp: number, tolerance = 0.00001) {
    return videoResults.get(currentCacheKey(), timestamp, tolerance) ??
      (!needsPose() ? videoResults.get(currentCacheKey(true), timestamp, tolerance) : undefined);
  }
  function startMoveSearch(retry?: OpeningResample) {
    moveSearch?.dispose(); moveSearch = undefined; state.searchResult = undefined; state.searchError = "";
    state.previewSearch = undefined;
    if (state.timerCamera || (state.activeTab !== 'detector' && !state.recordingReview) || !state.searchEnabled || state.sourceKind === "none") return;
    const inferScramble = state.sourceKind === "video" && (!!retry || !state.initialScramble.trim());
    if (!inferScramble && !state.initialScramble.trim()) return;
    if(state.searchCleanup&&(!Number.isFinite(state.searchCleanupTolerance)||state.searchCleanupTolerance<0||state.searchCleanupTolerance>1)){
      state.searchError="Cleanup color tolerance must be between 0 and 1.";return;
    }
    const token = generation, review = state.fileReviewId;
    const activeReview = () => token === generation && review === state.fileReviewId && !disposed;
    // The timer displays the result against the original movie; it does not export detector diagnostics.
    const omitDiagnostics = !!state.recordingReview || !!onReviewFile && state.sourceKind === 'video';
    // A retry without a supplied scramble must not silently relax a known opening.
    const config = createSearchConfig({skipFailedSpans: !state.initialScramble.trim() && (state.skipFailedSpans || !!state.recordingReview),
      scramble:retry ? '' : state.initialScramble,fps:state.sourceFps||30,camera:state.sourceKind==='camera',video:state.sourceKind==='video',
      openingHoldSeconds: state.openingHoldSeconds,diagnostics:!omitDiagnostics && state.searchDiagnostics,bidirectional:state.searchBidirectional&&state.sourceKind==="video",originSeconds:state.sourceKind==="video"?searchOriginTimestamp:0,
      postprocessIdentityLoops:state.searchCleanup,postprocessColorTolerance:state.searchCleanup?state.searchCleanupTolerance:0.08,inferScramble,
      startSeconds:state.sourceKind==="video"?state.solveStart:undefined,endSeconds:state.sourceKind==="video"?state.solveEnd:undefined});
    const tryResampling = (result?: MoveSearchResult, error = '') => {
      if (retry || !state.videoInputComplete || state.fileReviewId === undefined || state.sourceKind !== 'video' ||
          onReviewFile || state.recordingReview || !fileSource) return false;
      const next = openingResample(state, performance.now() - state.reviewStartedAt, result, error,
        () => reviewIssues(derived.reviewRows, result, clockFps()));
      if (!next) return false;
      void retryVideoOpening(next);
      return true;
    };
    moveSearch = new MoveSearch(baseUrl, config, async (value) => {
      if (!activeReview()) return;
      if (value.opening_diagnostic && value.status !== 'solved' && value.status !== 'already_solved' && tryResampling(value)) return;
      if (retry) {
        // The second pass gets no scramble. Do not show its solution for a
        // known scramble unless all 54 stickers match in one orientation.
        if (state.initialScramble.trim() && (value.status === 'solved' || value.status === 'already_solved')) {
          const active = moveSearch;
          const aligned = await alignKnownOpening(state.initialScramble, value).catch(() => undefined);
          if (!activeReview() || active !== moveSearch) return;
          value = aligned ?? { ...value, status: 'exhausted', steps: [], solved_frame_index: null,
            inferred_scramble: undefined, unprocessed_steps: undefined, inference_failure: 'no_supported_opening' };
        }
        value.opening_resample = retry;
      }
      const wasSolved=state.searchResult?.status==="solved"||state.searchResult?.status==="already_solved";
      state.searchResult = value;
      if (derived.reconstructionComplete) stopSearchPlayback();
      if(!wasSolved&&(value.status==="solved"||value.status==="already_solved")){
        state.running=false;seekResume=false;refreshPending=false;cancelScheduled();
        if(state.sourceKind==="video")fileEnded=true;
        if(state.sourceKind==="camera"){
          state.captureStopped=true;capture?.stop();capture=undefined;
          releaseCameraInput();
          cameraQueue.clear();state.queuedFrames=0;
        }
        void finishMoveSearch();
      }
    }, message => { if (activeReview()) {
      if (tryResampling(state.searchResult, message)) return;
      state.searchError = message;
      stopSearchPlayback();
      if(state.sourceKind === 'video'){
        state.running=false;seekResume=false;state.videoInputComplete=true;fileEnded=true;cancelScheduled();
      }
    } }, state.sourceKind === "video", value => {
      if (activeReview() && (value.steps.length || state.previewSearch?.steps.length))
        state.previewSearch = value;
    }, state.sourceKind === 'video' && state.videoEvent === '333bf');
    if (retry) moveSearch.startDeadline(RECONSTRUCTION_TIMEOUT_MS - (performance.now() - state.reviewStartedAt));
  }
  function releaseTimerFileWorkers() {
    if (worker) {
      worker.terminate();
      worker = undefined;
      detectorReleasedAfterReview = true;
    }
    poseFitter?.dispose();
    poseFitter = undefined;
    resetPose = true;
  }
  async function finishMoveSearch() {
    const token = generation, activeSearch = moveSearch;
    activeSearch?.startDeadline();
    await waitForPipelineIdle();
    if (token !== generation || disposed || activeSearch !== moveSearch) return;
    if (state.captureStopped) closeTimerInput();
    if (state.sourceKind === "video") {
      state.videoInputComplete = true;
      // All admitted fits and ordered presentations are settled. The search now
      // owns its input; file playback uses saved poses. Release the timer's
      // WASM fitting workers before the final search grows its frontier.
      if (onReviewFile) releaseTimerFileWorkers();
      if (activeSearch && !derived.reconstructionComplete && !playingDuringSearch && fileSource) {
        playingDuringSearch = true;
        restartFittedPlayback();
      }
    }
    try { await activeSearch?.end(); } catch (cause) {
      if (token !== generation || activeSearch !== moveSearch) return;
      stopSearchPlayback();
      state.searchError = cause instanceof Error ? cause.message : String(cause);
    }
  }
  function submitCachedFrame(row: SavedVideoResult) {
    if (!row.result.fittedPose || !moveSearch || state.videoInputComplete) return;
    moveSearch.submit(row.timestamp, row.result, Promise.resolve(row.result.fittedPose));
  }
  // Only a completed decode establishes which timestamps a variable-rate range contains.
  function seedCachedSearch() {
    const key = currentCacheKey(true);
    if (decodedRange?.key === key && decodedRange.complete) {
      const rows = decodedRange.timestamps.map(time => videoResults.get(key, time));
      if (rows.length && rows.every((row): row is SavedVideoResult => !!row?.result.fittedPose)) {
        for (const row of rows) submitCachedFrame(row);
        return true;
      }
    }
    decodedRange = { key, timestamps: [], complete: false };
    return false;
  }
  function inputCrop(source: FrameSource) {
    if (!state.sourceCrop || state.sourceKind === 'camera') return;
    const { width, height } = frameDimensions(source);
    return cropPixels(state.sourceCrop, width, height);
  }
  let cropRequest = 0;
  function closeCrop() {
    cropRequest++;
    if (state.cropPreview) URL.revokeObjectURL(state.cropPreview.url);
    state.cropPreview = undefined;
    state.cropLoading = false;
  }
  function activeTransform(): VideoImageTransform | undefined {
    return state.sourceKind === 'camera' || isIdentityVideoTransform(state.sourceTransform) ? undefined : state.sourceTransform;
  }
  // Only the detector's copy is masked. A redispatched display snapshot has
  // its crop and orientation baked in, but still needs the same exclusions.
  function transformToBitmap(source: ImageBitmap | OffscreenCanvas, crop?: PixelCrop, fromSnapshot = false) {
    const transform = state.sourceTransform;
    const {width: srcW, height: srcH} = fromSnapshot && state.videoSize ? state.videoSize : source;
    if (fromSnapshot) crop = cropPixels(state.sourceCrop, srcW, srcH);
    const sx = crop?.x ?? 0, sy = crop?.y ?? 0;
    const sw = crop?.width ?? srcW, sh = crop?.height ?? srcH;
    const quarter = transform.rotation % 180 !== 0;
    const width = quarter ? sh : sw, height = quarter ? sw : sh;
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d')!;
    if (fromSnapshot) ctx.drawImage(source, 0, 0);
    ctx.translate(width / 2, height / 2);
    if (transform.rotation) ctx.rotate(transform.rotation * Math.PI / 180);
    if (transform.flipH || transform.flipV) ctx.scale(transform.flipH ? -1 : 1, transform.flipV ? -1 : 1);
    if (!fromSnapshot) ctx.drawImage(source, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
    if (state.sourceExclusions) {
      fillExclusions(ctx, exclusionPixels(state.sourceExclusions, srcW, srcH), -sx - sw / 2, -sy - sh / 2);
    }
    return canvas.transferToImageBitmap();
  }
  function setTransform(next: VideoImageTransform) {
    if (disposed || state.cropLocked) return;
    if (state.sourceTransform.rotation === next.rotation && state.sourceTransform.flipH === next.flipH && state.sourceTransform.flipV === next.flipV) return;
    state.sourceTransform = { rotation: next.rotation, flipH: next.flipH, flipV: next.flipV };
    clearReviewData();
    checkedVideoBars = false;
    presenter.previewCrop = undefined;
    if (state.cropPreview) {
      closeCrop();
      void editCrop();
      return;
    }
    if (state.sourceKind === 'image' && still) {
      presenter.presentFrame(stage, presenter.captureFrame(still, inputCrop(still), activeTransform()));
      void inferFrame();
    } else if (state.sourceKind === 'video' && state.trimming) {
      void previewTrim(state.position);
    }
  }
  async function editCrop() {
    if (!state.uploadedFile || state.cropLocked || state.cropLoading || state.cropPreview || (state.sourceKind === 'video' && !state.trimming)) return;
    const token = generation;
    const request = ++cropRequest;
    state.running = false; seekResume = false; cancelScheduled(); state.cropLoading = true;
    let frame: SourceFrame | null | undefined;
    try {
      await waitForPipelineIdle();
      if (token !== generation || request !== cropRequest || disposed) return;
      const kind = state.sourceKind;
      if (kind !== 'image' && kind !== 'video') return;
      const source = kind === 'image' ? still : (frame = await fileSource?.preview(state.position))?.bitmap;
      if (token !== generation || request !== cropRequest || disposed) return;
      if (!source) throw new Error('A source frame could not be loaded for cropping.');
      const srcWidth = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
      const srcHeight = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
      const transform = state.sourceTransform;
      const dims = transformVideoDimensions(srcWidth, srcHeight, transform);
      const scale = Math.min(1, 1280 / Math.max(dims.width, dims.height));
      const outW = Math.max(1, Math.round(dims.width * scale));
      const outH = Math.max(1, Math.round(dims.height * scale));
      const canvas = new OffscreenCanvas(outW, outH);
      const ctx = canvas.getContext('2d')!;
      if (isIdentityVideoTransform(transform)) {
        ctx.drawImage(source, 0, 0, outW, outH);
      } else {
        const quarter = transform.rotation % 180 !== 0;
        const drawW = quarter ? outH : outW;
        const drawH = quarter ? outW : outH;
        ctx.translate(outW / 2, outH / 2);
        if (transform.rotation) ctx.rotate(transform.rotation * Math.PI / 180);
        if (transform.flipH || transform.flipV) ctx.scale(transform.flipH ? -1 : 1, transform.flipV ? -1 : 1);
        ctx.drawImage(source, -drawW / 2, -drawH / 2, drawW, drawH);
      }
      const blob = await canvas.convertToBlob({type: 'image/png'});
      if (token !== generation || request !== cropRequest || disposed) return;
      state.cropPreview = {url: URL.createObjectURL(blob), width: dims.width, height: dims.height, kind};
    } catch (cause) {
      if (token === generation && request === cropRequest) state.mediaError = cause instanceof Error ? cause.message : String(cause);
    } finally {frame?.bitmap.close(); if (request === cropRequest) state.cropLoading = false;}
  }
  async function applyCrop(crop: SourceCrop | undefined) {
    if (!state.uploadedFile || state.cropLocked) return;
    const file = state.uploadedFile;
    const transform = state.sourceTransform;
    const range = state.sourceKind === 'video' ? {start: state.solveStart, end: state.solveEnd, position: state.position} : undefined;
    closeCrop();
    // Reopen as a new input generation: discard tracking, fitting and cached
    // results from the old crop before any new cropped frame can be admitted.
    await openFile(file, crop, range, true, state.fileSelectedAt, transform, state.sourceExclusions);
  }
  let pendingPreview: { timestamp: number; direction?: -1 | 1 } | undefined;
  let previewing = false;
  let checkedVideoBars = false;

  // Copy the visible setup frame before yielding to the file decoder. Neither
  // the player element nor this display copy is sent to the tracking worker.
  function presentOpeningFrame(source: OpeningFrame) {
    if ('readyState' in source && source.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
    const { width, height } = frameDimensions(source);
    if (!width || !height) return;
    try {
      const frame = presenter.captureFrame(source, cropPixels(state.sourceCrop, width, height), activeTransform());
      presenter.presentFrame(stage, frame);
    } catch { /* The setup player may have unloaded. previewTrim will render from the file. */ }
  }

  async function previewTrim(timestamp: number, direction?: -1 | 1) {
    const source = fileSource;
    if (!source || !state.trimming || !Number.isFinite(timestamp)) return;
    const job = { timestamp, direction };
    pendingPreview = job;
    const request = ++previewVersion, token = generation;
    if (previewing) return;
    previewing = true;
    try {
      const frame = direction ? await source.previewAdjacent(timestamp, direction) : await source.preview(timestamp);
      if (!frame) return;
      try {
        if (request !== previewVersion || token !== generation) return;
        // Auto-start can run before the selected frame finishes decoding.
        // Show the selected start until the first tracking sample takes over.
        if (!state.trimming && (!state.multiProgress || state.multiProgress.preview)) return;
        if (direction && (frame.timestamp >= state.solveEnd || frame.timestamp < state.solveStart)) return;
        if (!checkedVideoBars && !state.sourceCrop) {
          checkedVideoBars = true;
          const bars = detectVideoBars(frame.bitmap);
          presenter.previewCrop = bars ? mapSourceCropToTransformed(bars, state.sourceTransform) : undefined;
        }
        presenter.presentFrame(stage, presenter.captureFrame(frame.bitmap, inputCrop(frame.bitmap), activeTransform()), overlays(frame.timestamp));
        if (state.trimming) {
          state.position = frame.timestamp;
          state.result = undefined;
        }
      } finally { frame.bitmap.close(); }
    } catch (cause) {
      if (token === generation && request === previewVersion && state.trimming)
        state.mediaError = cause instanceof Error ? cause.message : String(cause);
    } finally {
      previewing = false;
      const next = pendingPreview;
      pendingPreview = undefined;
      if (next && next !== job) {
        void previewTrim(next.timestamp, next.direction);
      }
    }
  }
  function previewSelection(timestamp: number) {
    void previewTrim(Math.max(state.solveStart, Math.min(timestamp, state.solveEnd - 1 / 1_000_000)));
  }
  function stepPreview(direction: -1 | 1) {
    void previewTrim(state.position, direction);
  }
  function changeTrim(edge: "start" | "end", value: number) {
    autoTrimmed = false;
    const range = trimRange({ start: state.solveStart, end: state.solveEnd }, edge, value, state.duration, state.sourceFps);
    state.solveStart = range.start; state.solveEnd = range.end;
    hands.trim(range.start, range.end);
    void previewTrim(edge === "start" ? state.solveStart : Math.max(state.solveStart, state.solveEnd - 1 / 1_000_000));
  }
  async function makeThumbnails(token: number) {
    const source = fileSource; if (!source) return;
    const visible = () => token === generation && (!onReviewFile || state.trimming && state.fileReviewId === undefined);
    if (!visible()) return;
    for await (const { index, canvas } of source.thumbnails(10)) {
      if (!visible()) return;
      try {
        const image = new OffscreenCanvas(canvas.width, canvas.height);
        image.getContext("2d")!.drawImage(canvas, 0, 0);
        const blob = await image.convertToBlob({ type: "image/jpeg", quality: 0.75 });
        if (!visible()) return;
        const url = URL.createObjectURL(blob);
        state.thumbnails = Object.assign(state.thumbnails.slice(), { [index]: url });
      } catch { /* The range remains usable if an optional thumbnail cannot decode. */ }
    }
  }
  // Keep the worker packet intact for export. A second reliable segment
  // has its own setup, moves, initial grip and camera fit. Never carry the
  // first segment's pose or moves over a gap in the source video.
  const segmentView = memoizeLast((result: MultiResult | undefined, index: number): MultiResult | undefined => {
    if (!index || result?.status !== 'partial' || !result.segment) return result;
    const next = result.additionalSegments?.[index - 1];
    return next ? {
      ...result, segment: next.segment, moves: next.moves, initialGrip: next.initialGrip,
      diagnostics: next.diagnostics, additionalSegments: undefined,
    } : result;
  });
  const activeMultiResult = () => segmentView(state.multiResult, state.multiSegmentIndex);

  function applyFourFraming(timestamp: number) {
    const crops = state.multiResult?.diagnostics?.followCrops;
    if (!usesCubeReplay(state.multiResult) || !crops?.length) return;
    presenter.displayCropOverride = state.followFour ? crops[reviewIndex(multiTimeline, timestamp)] : null;
  }

  function resetMultiReview() {
    if (state.multiResult?.diagnostics?.followCrops) presenter.displayCropOverride = undefined;
    state.followFour = true;
    multiController?.abort();
    multiController = undefined;
    replayGrid = undefined;
    multiTimeline = [];
    state.multiProgress = undefined;
    state.multiResult = undefined;
    state.multiSegmentIndex = 0;
    segmentView.clear();
    state.detectorScramble = '';
    state.replayMoveIndex = undefined;
  }

  async function beginMultiReview(file: File) {
    // The detector, geometry and editor bridge use /sim face names. Keep
    // the user's unmodified field for retries and local diagnostics.
    const input = state.initialScramble.trim();
    state.detectorScramble = state.videoEvent === 'fto' && state.ftoNotation === 'lowcubes'
      ? translateFtoFaceConvention(input, 'simulator') : input;
    const single = singles.get(file);
    const officialSeconds = single && state.solveStart === single.start && state.solveEnd === single.end
      ? single.seconds : undefined;
    const request = {
      file, event: state.videoEvent, scramble: state.detectorScramble,
      officialSeconds,
      autoTrimmed,
      start: state.solveStart, end: state.solveEnd, crop: state.sourceCrop, sourceSize: state.videoSize, transform: state.sourceTransform,
      ...(state.sourceExclusions && { exclusions: state.sourceExclusions }),
    };
    multiController = new AbortController();
    const { signal } = multiController;
    state.multiProgress = { phase: 'decoding', fraction: 0, frames: 0 };
    state.trimming = false;
    state.mediaError = '';
    state.reviewInitialized = false;
    state.videoInputComplete = false;
    state.running = false;
    try {
      const { reviewMultiVideo } = await import('./multi/client');
      if (signal.aborted) return;
      const result = await reviewMultiVideo(request, ({ trackingFrame, ...progress }) => {
        if (signal.aborted) return;
        // Progress ticks between samples carry no image. Keep the last complete
        // image + pose pair from this run until the next observation arrives.
        const preview = progress.preview ?? state.multiProgress?.preview;
        if (trackingFrame && !preview) {
          try {
            presenter.presentPixels(stage, trackingFrame);
            // A slow setup seek must not overwrite a newer tracking frame.
            previewVersion++;
          } catch { /* Keep the last picture if this sample cannot be drawn. */ }
        }
        state.multiProgress = preview ? { ...progress, preview } : progress;
      }, signal);
      if (signal.aborted) return;
      multiTimeline = result.frameTimes?.map(timestamp => ({ timestamp })) ?? [];
      state.multiResult = officialSeconds ? { ...result, officialSeconds } : result;
    } catch {
      if (signal.aborted) return;
      state.multiResult = {
        event: request.event, puzzle: videoPuzzle(request.event), status: 'failed', issue: 'engine',
        scramble: request.scramble, moves: [], frames: 0, coverage: 0, elapsedMs: performance.now() - state.reviewStartedAt,
      };
    }
    multiController = undefined;
    state.multiProgress = undefined;
    state.videoInputComplete = true;
  }

  // Reopen an already analysed movie in exactly the same review pipeline.
  // An imported result is never supplied to the detector on a new analysis.
  async function openSavedCubeReview(file: File, range: { start: number; end: number }, result: MultiResult) {
    const event = state.videoEvent;
    if (disposed || !reviewCubeEvent(event) || state.activeTab !== 'detector' || recordingBusy()) return;
    const times = result.frameTimes;
    if (result.event !== event || result.puzzle !== event || !times?.length || times.length !== result.frames ||
      times.some((time, i) => !Number.isFinite(time) || time < range.start - .001 || time > range.end + .001 ||
        i > 0 && time <= times[i - 1])) throw new Error('Invalid cube replay');
    const input = result.status === 'matched' ? result.scramble : '';
    state.initialScramble = input;
    const opening = openFile(file, undefined, range, false);
    const token = generation;
    await opening;
    if (disposed || token !== generation || file !== state.uploadedFile || state.videoEvent !== event) return;
    if (!fileSource || state.mediaError || !state.trimming || Math.abs(range.end - state.solveEnd) > .01)
      throw new Error('Replay movie does not cover this solve');
    if (result.officialSeconds && Number.isFinite(result.officialSeconds) && result.officialSeconds > 0)
      singles.set(file, { start: state.solveStart, end: state.solveEnd, seconds: result.officialSeconds });
    else singles.delete(file);
    state.fileReviewId = ++fileReviewSequence;
    state.reviewStartedAt = performance.now();
    releaseReviewFrame();
    state.cropLocked = true;
    state.trimming = false;
    state.running = false;
    previewVersion++;
    state.detectorScramble = input;
    multiTimeline = times.map(timestamp => ({ timestamp }));
    state.multiResult = { ...result, savedReview: true };
    state.videoInputComplete = true;
    state.reviewInitialized = true;
    await (seekMove(event === '444' ? 0 : -1) ?? requestReview(times[0]));
  }

  async function beginReconstruction() {
    if (state.fileReviewId !== undefined || !fileSource || !state.trimming || state.status !== "ready" || state.cropPreview || state.cropLoading) return;
    state.fileReviewId = ++fileReviewSequence;
    state.reviewStartedAt = performance.now();
    releaseReviewFrame();
    state.cropLocked = true;
    if (isMulti() && state.uploadedFile) return beginMultiReview(state.uploadedFile);
    if (state.recordingReview) {
      if (state.recordingReview === 'range') armRecordingReviewTimeout();
      state.recordingReview = 'running';
    }
    await runFileReview();
  }
  async function retryVideoOpening(retry: OpeningResample) {
    const token = generation;
    stopSearchPlayback();
    moveSearch?.dispose(); moveSearch = undefined;
    state.videoInputComplete = false;
    state.previewSearch = state.searchResult = undefined;
    seekVersion++;
    await waitForPipelineIdle();
    if (disposed || token !== generation || !fileSource || state.fileReviewId === undefined) return;
    releaseReviewFrame();
    clearReviewData();
    poseFitter?.dispose(); poseFitter = undefined;
    // Preserve the selected range, elapsed-time origin and review id.
    await runFileReview(retry);
  }
  async function runFileReview(retry?: OpeningResample) {
    if (!fileSource) return;
    const token = generation; state.mediaError = ""; previewVersion++; busy = true;
    try {
      if (onReviewFile && state.searchEnabled && detectorIdentity && state.solveEnd - state.solveStart <= AUTO_RECON_MAX_SECONDS) {
        pendingReviewSettings = JSON.stringify([poseManifest, detectorIdentity, detectorPreprocessing, poseExecutionProvider, size, backend, settings(),
          state.solveStart, state.solveEnd, state.sourceCrop, state.sourceTransform, state.initialScramble.trim(), state.openingHoldSeconds,
          state.searchBidirectional, state.searchCleanup, state.searchCleanupTolerance, state.skipFailedSpans, state.videoEvent,
          ...(state.sourceExclusions ? [state.sourceExclusions] : [])]);
        cachedReview = fileIdentity ? readTimerFileReview(fileIdentity + pendingReviewSettings) : undefined;
        if (cachedReview) {
          pendingReviewSettings = undefined;
          state.searchResult = cachedReview.result;
          state.trimming = false;
          state.videoInputComplete = true;
          state.running = false;
          fileEnded = true;
          releaseTimerFileWorkers();
          markIdle();
          return;
        }
      }
      fileSource.seek(state.solveStart, { phaseSeconds: (retry?.offset_ms ?? 0) / 1000 });
      const frame = await fileSource.next();
      if (token !== generation || disposed) { frame?.bitmap.close(); return; }
      if (state.fileReviewId === undefined) { frame?.bitmap.close(); markIdle(); return; }
      if (!frame) throw new Error("There are no video frames in this solve range.");
      if (frame.timestamp >= state.solveEnd) { frame.bitmap.close(); throw new Error("There are no video frames in this solve range."); }
      searchOriginTimestamp = frame.timestamp; startMoveSearch(retry);
      state.trimming = false; state.videoInputComplete = false; fileEnded = false; state.running = true;
      state.reviewInitialized = false;
      resetTracking = true; resetPose = true; seekVersion++; state.processedFrames = 0; state.fps = 0;
      lastResultTime = 0; previousFrameStart = 0; lastStarted = performance.now(); acquireMs = 0; pacingMs = 0;
      const firstSaved = findSavedResult(frame.timestamp);
      if (seedCachedSearch() && firstSaved?.result.fittedPose) {
        presentSavedFrame(frame.bitmap, firstSaved); markIdle(); state.running = false; fileEnded = true;
        void finishMoveSearch(); return;
      }
      admitFrame(frame);
    } catch (cause) {
      if (token !== generation) return;
      markIdle();
      if (state.fileReviewId === undefined) return;
      if (retry) { state.videoInputComplete = true; state.searchError = 'Video resampling failed'; }
      if (state.trimming) { state.cropLocked = false; state.fileReviewId = undefined; }
      state.mediaError = cause instanceof Error ? cause.message : String(cause);
    }
  }
  async function suspendDetector() {
    autoReviewFile = undefined;
    if (state.fileReviewId !== undefined && !derived.reconstructionComplete) {
      hands.reset();
      state.handStatus = 'off';
      return editSolveRange();
    }
    if (state.running && derived.reconstructionComplete) await togglePlayback();
  }
  async function editSolveRange() {
    if (!derived.reconstructionComplete && !state.multiProgress && state.fileReviewId === undefined) return;
    // Invalidate the search before draining in-flight fits. Keep the decoder
    // and the selected trim range for when the detector tab becomes visible.
    stopSearchPlayback();
    moveSearch?.dispose(); moveSearch = undefined;
    resetMultiReview();
    state.fileReviewId = undefined; cachedReview = undefined; pendingReviewSettings = undefined;
    const token = generation;
    requestedReviewTimestamp = undefined;
    seekVersion++;
    seeking = false;
    state.running = false; cancelScheduled(); await waitForPipelineIdle();
    if (disposed || token !== generation) return;
    releaseReviewFrame();
    if (!onReviewFile) {
      clearReviewData();
      poseFitter?.dispose();
      poseFitter = undefined;
      resetPose = true;
    }
    state.searchResult = undefined; state.searchError = "";
    state.previewSearch = undefined;
    prepareNextReviewInput();
    state.trimming = true; state.cropLocked = false; state.videoInputComplete = false; await previewTrim(state.solveStart);
  }
  function send(message: WorkerRequest, transfer: Transferable[] = []) {
    worker?.postMessage(message, transfer);
  }
  function markIdle() {
    busy = false;
    for (const resolve of idleWaiters.splice(0)) resolve();
  }
  async function waitForPipelineIdle() {
    if (busy) await new Promise<void>((resolve) => idleWaiters.push(resolve));
    await flushPose();
    await completionQueue.whenIdle();
  }
  async function flushPose() {
    try { await poseFitter?.flush(); }
    catch { /* The ordered frame promise reports the fitting error. */ }
  }
  function continuePipeline() {
    if (disposed) return;
    if(!inferenceAllowed())refreshPending=false;
    if (!busy && (refreshPending || !state.running || state.status !== "ready")) void flushPose();
    if (refreshPending && !busy && !completionQueue.size && !seeking && state.status === "ready") {
      refreshPending = false;
      void inferFrame();
    } else scheduleNext();
  }
  async function completeFrame(packet: DetectedFrame | CachedFrame | TimerEnd) {
    if('timerEnd' in packet){
      if(packet.generation===generation&&!disposed){
        if (sparseTake?.id === packet.id && state.cameraRecording?.id === packet.id) {
          // All admitted frames have now been observed. Continue on the saved
          // movie without first searching a sequence missing most of its input.
          reviewSavedCameraFile(sparseTake.file);
          return;
        }
        if (movieInput?.id === packet.id) {
          movieInput.done = true;
          state.running = !!state.stream?.active;
          if (state.cameraRecording?.id === packet.id)
            state.cameraRecording = { ...state.cameraRecording, movieAnalyzed: true };
          state.timerCapturePhase = 'idle';
        }
        timerReplayStore.finishThrough(packet.timestamp);timerReconstruction.finishThrough(packet.timestamp);
        timerPoseOptions.delete(packet.id);
        if(timerCaptureGate.finish(packet.id)){
          state.timerCapturePhase='idle';presentationTimes=[];lastResultTime=0;state.fps=0;previousFrameStart=0;
        }
      }
      return;
    }
    if ("saved" in packet) {
      if (packet.context.generation === generation && !disposed)
        presentSavedSnapshot(packet.context.snapshot, packet.saved);
      return;
    }
    const completed = packet.context;
    const token = completed.generation;
    if (token !== generation || disposed) return;
    if (packet.fitting) {
      try {
        packet.result.fittedPose = await packet.fitting;
        if (token === generation) state.poseError = "";
      } catch (cause) {
        if (token === generation) {
          state.poseError = cause instanceof Error ? cause.message : String(cause);
          packet.result.fittingError = state.poseError;
          // Old queued rejections must not dispose a newly recovered fitter.
          if (poseFitter === packet.fitter) {
            poseFitter?.dispose(cause instanceof Error ? cause : new Error(state.poseError));
            poseFitter = undefined;
            resetPose = true;
          }
        }
      }
    }
    if (token !== generation || disposed) return;
    if (completed.camera && liveObservations) {
      liveObservations.wireframes.push({
        timestamp: completed.timestamp - liveObservations.origin,
        width: packet.result.transform.sourceWidth, height: packet.result.transform.sourceHeight,
        polygons: projectionForFrame(packet.result),
      });
    }
    const overlayStart = performance.now();
    if (completed.snapshot) presenter.presentFrame(stage, completed.snapshot, overlays(completed.timestamp, packet.result), state.sourceKind === 'camera' && state.activeTab === 'record');
    const presentedAtMs = performance.now();
    packet.result.pipeline = {
      acquireMs: completed.acquireMs, pacingMs: completed.pacingMs,
      detectorStartedAtMs: completed.sentAt,
      detectorCompletedAtMs: packet.detectorCompletedAt,
      fitStartedAtMs: packet.fitStartedAtMs, fitCompletedAtMs: packet.fitCompletedAtMs, presentedAtMs,
      presentationMs: presentedAtMs - overlayStart,
      ...(completed.camera&&state.cameraClockOriginMs!==undefined?{camera:{captureFps:completed.captureMetrics?.captureFps??state.captureFps,
        copyMs:completed.captureMetrics?.copyMs,deliveryMs:completed.captureMetrics?.deliveryMs,
        skippedFrames:completed.captureMetrics?.skippedFrames??0,browserSkippedFrames:completed.captureMetrics?.browserSkippedFrames??0,
        queuedFrames: state.queuedFrames,bufferedFits:state.fitBufferedFrames,
        sourceAgeMs:Math.max(0,performance.timeOrigin+presentedAtMs-state.cameraClockOriginMs-completed.timestamp*1000)}}:{}),
    };
    state.result = packet.result;
    state.presentedTimestamp=completed.timestamp;
    if (completed.recording.sourceKind === "video" && (!completed.fitPose || packet.result.fittedPose))
      videoResults.put(completed.cacheKey, completed.timestamp, packet.result);
    if (completed.camera && state.timerCamera) {
      const snapshot = completed.snapshot;
      timerReplayStore.capture(completed.timestamp, packet.result, snapshot
        ? () => snapshot.convertToBlob({type:'image/jpeg',quality:.8}) : undefined);
      timerReconstruction.accept(completed.timestamp, packet.result);
    }
    if (completed.counted) {
      if (!state.processedFrames || !lastResultTime) presentationTimes = [];
      state.processedFrames++;
      state.position = completed.timestamp;
      // Buffered fits may finish together. Measure a window instead of the
      // instantaneous dispatch rate of two adjacent ready frames.
      presentationTimes.push(presentedAtMs);
      while (presentationTimes.length > 2 && presentationTimes[1] < presentedAtMs - 1000) presentationTimes.shift();
      if (presentationTimes.length > 1) state.fps = (presentationTimes.length - 1) * 1000 / (presentedAtMs - presentationTimes[0]);
      lastResultTime = presentedAtMs;
      if (completed.camera) capture?.acknowledge();
    }
  }
  function cancelScheduled() {
    clearTimeout(timer);
    timer = 0;
    scheduledAt = 0;
  }

  async function loadModel(gpuFailure?: string) {
    if (disposed || isMulti()) return;
    detectorReleasedAfterReview = false;
    const request = ++modelGeneration;
    detectorRuntime = undefined;
    state.status = "loading";
    cancelScheduled();
    // A GPU fault already owns the admitted frame. Waiting for it to finish
    // here would deadlock, and discarding the active search would lose its prefix.
    if (!gpuFailure) {
      // Finish an admitted frame before restarting the model; keep the file cursor
      // and camera FIFO intact while the new sessions initialize.
      await waitForPipelineIdle();
      if (disposed || request !== modelGeneration) return;
      if (moveSearch) { moveSearch.dispose(); moveSearch = undefined; state.searchError = "Model changed. Restart move search to use the new results."; }
      state.error = "";
      state.result = undefined;
      refreshPending = false;
      state.fps = 0;
      resetTracking = true;
      resetPose = true;
    }
    worker?.terminate();
    worker = undefined;
    state.modelDownload = undefined;
    try {
      const gpuAvailable = gpuFailure === undefined && window.isSecureContext && await hasWebGpuAdapter(navigator.gpu);
      if (disposed || request !== modelGeneration) return;
      backend = gpuAvailable ? 'webgpu' : 'wasm';
      if (!gpuFailure) frameCacheBackend = backend;
      const fallbackReason = gpuAvailable ? undefined : gpuFailure ??
        (window.isSecureContext ? 'No WebGPU adapter available' : 'WebGPU requires a secure context');
      if (!state.manifest) {
        const response = await fetch(new URL("models/detector.json", baseUrl));
        if (
          !response.ok ||
          !response.headers.get("content-type")?.includes("json")
        )
          throw new Error(
            "The detector manifest could not be loaded.",
          );
        const manifest: ModelManifest = await response.json();
        if (disposed || request !== modelGeneration) return;
        state.manifest = manifest;
        if (
          !state.manifest ||
          state.manifest.version !== 3 ||
          !state.manifest.bbox ||
          !state.manifest.tracking ||
          state.manifest.layout !== "NCHW-xywh-classes-keypoint" ||
          state.manifest.classes.length !== 9 ||
          state.manifest.keypointShape.join(",") !== "1,3"
        )
          throw new Error(
            "The deployed detector manifest is incompatible with this engine.",
          );
        state.thresholds = [...state.manifest.classThresholds];
        state.presenceThreshold = state.manifest.presenceThreshold;
        state.bboxThreshold = state.manifest.bbox.threshold;
        state.roiPadding = state.manifest.tracking.roiPadding;
      }
      if (disposed || request !== modelGeneration) return;
      const poseModel = state.manifest.variants.find(item => item.size === size);
      const nativePose = onReviewFile && poseModel ? await prepareNativeReviewPose(poseModel.file) : undefined;
      if (disposed || request !== modelGeneration) return;
      const currentWorker = createVideoWorker("inference");
      worker = currentWorker;
      const retryGpuOnCpu = (reason: string, retry?: Extract<WorkerRequest, { type: 'frame' }>) => {
        if (backend !== 'webgpu' || disposed || request !== modelGeneration) {
          retry?.bitmap.close();
          return false;
        }
        pendingReviewSettings = undefined;
        if (currentFrame) {
          currentFrame.retry = retry;
          currentFrame.recording.backend = 'wasm';
        } else retry?.bitmap.close();
        void loadModel(reason || 'WebGPU inference failed');
        return true;
      };
      currentWorker.onmessage = async ({ data }: MessageEvent<WorkerResponse>) => {
        if (currentWorker !== worker) {
          if (data.type === 'error') data.retry?.bitmap.close();
          return;
        }
        if (data.type === 'native-pose') {
          const output = await nativePose?.predict(data.rgba).catch(() => undefined);
          if (currentWorker === worker)
            currentWorker.postMessage({ type: 'native-pose-result', requestId: data.requestId, output }, output ? [output.buffer] : []);
          return;
        }
        if (data.type === "progress") {
          state.modelDownload = { receivedBytes: data.receivedBytes, totalBytes: data.totalBytes };
        }
        if (data.type === "ready") {
          detectorRuntime = { backend, threads: data.threads, isolated: data.isolated, fallbackReason };
          if (fallbackReason) console.warn('[video-recon] Using WASM for inference', detectorRuntime);
          poseExecutionProvider = nativePose ? 'coreml' : backend;
          detectorIdentity=data.models;detectorPreprocessing=data.preprocessing;
          state.status = "ready";
          lastResultTime = 0;
          if (gpuFailure && currentFrame) {
            const failed = currentFrame;
            const retry = failed.retry;
            failed.retry = undefined;
            if (retry) {
              send({ ...retry, resetTracking: true }, [retry.bitmap]);
              return;
            }
            // An uncaught worker crash cannot transfer its bitmap back. Use
            // the already cropped display snapshot when one is available.
            const bitmap = failed.snapshot && (state.sourceExclusions
              ? transformToBitmap(failed.snapshot, undefined, true)
              : await createImageBitmap(failed.snapshot).catch(() => undefined));
            if (currentWorker !== worker || failed !== currentFrame) { bitmap?.close(); return; }
            if (bitmap) {
              send({ type: 'frame', bitmap, settings: failed.recording.settings, resetTracking: true,
                preserveAlpha: failed.recording.sourceKind === 'image' }, [bitmap]);
              return;
            }
            currentFrame = undefined;
            markIdle();
          }
          if (state.sourceKind === "image") void inferFrame();
          else if (state.running) scheduleNext();
          else if (presenter.snapshot) void inferFrame();
        }
        if (data.type === "error") {
          if (retryGpuOnCpu(data.message, data.retry)) return;
          state.status = "error";
          state.error = data.message;
          capture?.pause();
          if (!fallBackToMovie()) closeTimerInput(data.message);
          if (currentFrame) { currentFrame.retry?.bitmap.close(); presenter.releaseFrame(currentFrame.snapshot); }
          currentFrame = undefined;
          markIdle();
          void flushPose();
        }
        if (data.type === "result") {
          const completed = currentFrame;
          currentFrame = undefined;
          if (completed && completed.generation !== generation) {
            presenter.releaseFrame(completed.snapshot);
          } else if (completed) {
            const provider = data.result.profile?.pose?.executionProvider;
            if (!data.reused && provider && provider !== poseExecutionProvider) {
              // A native failure retries the same frame on ONNX. A mixed run
              // cannot be reused as a complete run of either predictor.
              pendingReviewSettings = undefined;
              poseExecutionProvider = provider;
            }
            if (data.reused) reusedDetections++;
            queueDetection(completed, data.result);
          }
          // GPU admission is released at detector completion, independently of
          // the ordered fitting/presentation stage.
          markIdle();
          continuePipeline();
        }

      };
      currentWorker.onerror = event => {
        if (currentWorker !== worker || retryGpuOnCpu(event.message || 'WebGPU worker failed to start')) return;
        state.status = "error";
        state.error = "The detector worker could not start. Reload the detector.";
        capture?.pause();
        if (!fallBackToMovie()) closeTimerInput(state.error);
        if (currentFrame) { currentFrame.retry?.bitmap.close(); presenter.releaseFrame(currentFrame.snapshot); }
        currentFrame = undefined;
        markIdle();
        void flushPose();
      };
      send({
        type: "init",
        baseUrl,
        manifest: state.manifest,
        nativePose: nativePose?.hash,
        size,
        backend,
      });
    } catch (cause) {
      if (disposed || request !== modelGeneration) return;
      state.status = "error";
      state.error = cause instanceof Error ? cause.message : String(cause);
      if (currentFrame) {
        currentFrame.retry?.bitmap.close();
        presenter.releaseFrame(currentFrame.snapshot);
        currentFrame = undefined;
        markIdle();
      }
    }
  }

  function stopSource() {
    resetSource(false);
  }

  function resetSource(keepPendingDetection: boolean) {
    resetMultiReview();
    hands.reset();
    state.handStatus = 'off';
    autoReviewFile = undefined;
    playingDuringSearch = false;
    fileIdentity = undefined; cachedReview = undefined; pendingReviewSettings = undefined;
    reusedDetections = 0;
    state.fileReviewId = undefined;
    clearTimeout(recordingReviewDeadline);
    state.recordingReview = undefined;
    if (recordingBusy()) clearCameraRecording();
    else releaseMovieInput();
    state.cameraConnecting = false;
    closeCrop(); state.uploadedFile = undefined; state.sourceCrop = undefined; state.sourceExclusions = undefined;
    state.sourceTransform = { ...INITIAL_VIDEO_TRANSFORM }; state.cropLocked = false; state.cropLoading = false;
    closeTimerInput('Camera disconnected before the complete solve window was processed');
    state.timerCapturePhase='idle';
    state.captureFps=0;
    state.timerCamera = false; state.cameraClockOriginMs = undefined;
    generation++;
    seekVersion++;
    seeking = false;
    state.running = false;
    refreshPending = false;
    cancelScheduled();
    resetTracking = true;
    resetPose = true;
    poseFitter?.dispose();
    poseFitter = undefined;
    moveSearch?.dispose(); moveSearch = undefined; state.searchResult = undefined; state.searchError = "";
    state.previewSearch = undefined;
    completionQueue.clear();
    state.poseError = "";
    capture?.stop();
    capture = undefined;
    releaseCameraInput();
    releaseReviewFrame();
    fileSource?.close();
    fileSource = undefined;
    clearReviewData();
    state.presentedTimestamp=0;requestedReviewTimestamp=undefined;reviewInProgress=false;
    state.videoInputComplete = false;
    state.reviewInitialized = false;
    state.trimming = false; state.solveStart = 0; state.solveEnd = 0; previewVersion++; searchOriginTimestamp = 0;
    state.thumbnails.forEach(url => URL.revokeObjectURL(url)); state.thumbnails = [];
    cameraQueue.clear();
    state.queuedFrames = 0;
    state.captureStopped = false;
    fileEnded = false;
    still = undefined;
    presenter.clear(stage);
    checkedVideoBars = false;
    state.videoSize = undefined;
    state.sourceKind = "none";
    state.sourceName = "";
    state.processedFrames = 0;
    state.sourceFps = 0;
    state.position = 0;
    state.duration = 0;
    lastResultTime = 0;
    lastStarted = -Infinity;
    previousFrameStart = 0;
    state.fps = 0;
    // Let the outstanding detector request release its slot. The next take
    // can then use the loaded model, including on its opening frame.
    if (busy && !(keepPendingDetection && currentFrame)) {
      worker?.terminate();
      worker = undefined;
      if (currentFrame) { currentFrame.retry?.bitmap.close(); presenter.releaseFrame(currentFrame.snapshot); }
      currentFrame = undefined;
      markIdle();
      if (!disposed) void loadModel();
    }
  }

  function enqueueCameraFrame(frame: SourceFrame) {
    const admission = state.timerCamera ? timerCaptureGate.admit(frame.timestamp) : undefined;
    for (const end of admission?.ends ?? []) {
      cameraQueue.push({timerEnd:true,id:end.id,timestamp:end.timestamp,close(){}});
      if (end.latest) {
        capture?.idle();
        simulatedCamera?.rewind();
        state.timerCapturePhase='draining';
      }
    }
    if (admission && !admission.frame) {
      frame.bitmap.close();
      capture?.acknowledge();
      if (state.timerCapturePhase==='idle') capture?.idle();
    } else {
      const attempt = admission?.frame;
      cameraQueue.push({ ...frame, timerReset:attempt?.reset,
        timerPose:attempt ? timerPoseOptions.get(attempt.id) : undefined, close:() => frame.bitmap.close() });
    }
    state.queuedFrames = cameraQueue.length;
    scheduleNext();
  }

  // AVFoundation timestamps are relative to the original movie, even when
  // its full-resolution track cannot be exposed through getUserMedia.
  function beginNativeTake(id: string, rate: number) {
    resetSource(true);
    prepareNextReviewInput();
    clearCameraRecording();
    state.cameraRecording = { id, scramble: state.initialScramble.trim(), phase: 'recording' };
    state.sourceKind = 'camera';
    state.timerCamera = true;
    state.running = true;
    state.sourceFps = rate;
    state.cameraClockOriginMs = performance.timeOrigin + performance.now();
    startTimerSolve(id, state.initialScramble.trim(), state.cameraClockOriginMs);
    let lastTimestamp = -1;
    let admitted = 0;
    let queueLimit = 2;
    const selector = new FrameSelector(rate);
    const current = () => !disposed && state.cameraRecording?.id === id && state.cameraRecording.phase === 'recording';
    return {
      accepts: () => current() && state.status === 'ready' && state.running && cameraQueue.length < queueLimit,
      frame(bitmap: ImageBitmap, timestamp: number, movieClock = true) {
        if (!current() || !selector.accept(timestamp) || cameraQueue.length >= queueLimit) { bitmap.close(); return; }
        // Bound full-resolution buffered images by bytes as well as frames.
        queueLimit = Math.max(2, Math.min(30, Math.floor(64 * 1024 ** 2 / (4 * bitmap.width * bitmap.height))));
        if (liveObservations) liveObservations.movieClock = movieClock;
        lastTimestamp = timestamp;
        admitted++;
        enqueueCameraFrame({ bitmap, timestamp });
      },
      finish(file: File, duration: number) {
        if (!current()) return;
        if (lastTimestamp < 0 || state.cameraClockOriginMs === undefined) {
          reviewSavedCameraFile(file);
          return;
        }
        const result = Promise.resolve(file);
        cameraRecorder = { result, stop: () => result, cancel() {} };
        const end = Math.max(lastTimestamp + .001, duration);
        const expected = end * Math.min(rate, selector.targetFps);
        if (onReviewFile && !state.initialScramble.trim() && expected >= 30 && admitted * 2 < expected)
          sparseTake = { id, file };
        finishCameraRecording(state.cameraClockOriginMs + end * 1000);
        for (const closed of timerCaptureGate.admit(end + .001).ends) {
          cameraQueue.push({ timerEnd: true, id: closed.id, timestamp: closed.timestamp, close() {} });
        }
        state.timerCapturePhase = 'draining';
        scheduleNext();
      },
      cancel() {
        if (!current()) return;
        stopSource();
        clearCameraRecording();
      },
    };
  }

  async function camera(request?: Promise<VideoCameraInput>) {
    stopSource();
    prepareNextReviewInput();
    state.timerCamera = state.activeTab !== 'detector';
    state.cameraConnecting = true;
    state.mediaError = "";
    const token = generation;
    try {
      const input = await (request ?? requestVideoCamera(undefined, state.activeTab === 'record'));
      if (token !== generation || disposed) {
        closeVideoCamera(input);
        return;
      }
      const simulation = 'stream' in input ? input : undefined;
      if (simulation && state.activeTab !== 'timer') {
        closeVideoCamera(input);
        return;
      }
      simulatedCamera = simulation;
      const acquired = 'stream' in input ? input.stream : input;
      state.stream = acquired;
      if (state.activeTab === 'record') {
        recordingSounds ??= createRecordingSounds();
      }
      state.sourceFps = acquired.getVideoTracks()[0].getSettings().frameRate || 30;
      // The submission form selects the interval and crop before any recognition.
      if (recordOnly && state.activeTab === 'record') {
        state.sourceKind = 'camera';
        state.sourceName = 'Camera';
        return;
      }
      const activeCapture = await startCameraCapture(
        acquired.getVideoTracks()[0],
        (frame) => {
          if (token !== generation || disposed) {
            frame.bitmap.close();
            return;
          }
          if (movieInput) {
            frame.bitmap.close();
            capture?.acknowledge();
            return;
          }
          state.cameraClockOriginMs = frame.clockOriginMs;
          enqueueCameraFrame(frame);
        },
        (message) => {
          if (token !== generation || disposed) return;
          state.captureStopped = true;
          finishCameraRecording();
          releaseCameraInput();
          if (message) state.mediaError = message;
          scheduleNext();
        },
        metrics=>{if(token===generation&&!disposed){state.captureFps=metrics.captureFps;}},
        state.activeTab === 'record' && !onReviewFile && !simulation ? 640 : undefined,
      );
      if (token !== generation || disposed) {
        activeCapture.stop();
        return;
      }
      capture = activeCapture;
      state.sourceKind = "camera";
      state.sourceName = simulation?.name ?? "Camera";
      startMoveSearch();
      state.running = true;
      scheduleNext();
    } catch (cause) {
      if (token !== generation) return;
      capture?.stop();
      if ((state.activeTab === 'record' || state.activeTab === 'timer' && !simulatedCamera) &&
          state.stream?.active && typeof MediaRecorder !== 'undefined') {
        state.sourceKind = 'camera';
        state.sourceName = 'Camera';
        return;
      }
      releaseCameraInput();
      state.mediaError =
        cause instanceof Error ? cause.message : "Unable to open the camera.";
    } finally {
      if (token === generation) state.cameraConnecting = false;
    }
  }

  function openLocalReview({ file, scramble, autoStart = false, range, crop, transform, exclusions, openingFrame }: {
    file: File; scramble: string; autoStart?: boolean; crop?: SourceCrop; transform?: VideoImageTransform; range?: { start: number; end: number; autoTrimmed?: boolean }; exclusions?: SourceCrop[];
    openingFrame?: OpeningFrame;
  }) {
    // A stopped take may still be reported as busy by the last React snapshot.
    // Switch ownership synchronously: a later selectTab('detector') must not
    // stop the file while its decoder is opening.
    state.activeTab = 'detector';
    state.initialScramble = scramble;
    const opening = openFile(file, crop, range, !autoStart, performance.now(), transform, exclusions);
    if (autoStart && !disposed) {
      autoReviewFile = file;
      if (openingFrame && isMulti()) presentOpeningFrame(openingFrame);
    }
    return opening;
  }

  async function openFile(file?: File, crop?: SourceCrop, range?: {start: number; end: number; position?: number; autoTrimmed?: boolean}, thumbnails = true,
    selectedAt = performance.now(), transform: VideoImageTransform = INITIAL_VIDEO_TRANSFORM, exclusions?: SourceCrop[]) {
    if (!file || disposed) return;
    stopSource();
    prepareNextReviewInput();
    state.uploadedFile = file; state.sourceCrop = crop;
    autoTrimmed = !!range?.autoTrimmed;
    state.sourceExclusions = exclusions?.length ? exclusions.map(rect => ({ ...rect })) : undefined;
    state.sourceTransform = { rotation: transform.rotation, flipH: transform.flipH, flipV: transform.flipV };
    state.fileSelectedAt = selectedAt;
    state.mediaError = "";
    const token = generation;
    try {
      if (file.type.startsWith("image/")) {
        if (isMulti()) throw new Error('Video required for this puzzle.');
        const url = URL.createObjectURL(file);
        const image = new Image();
        try {
          image.src = url;
          await image.decode();
        } finally {
          URL.revokeObjectURL(url);
        }
        if (token !== generation || disposed || isMulti()) return;
        still = image;
        state.sourceKind = "image";
        state.sourceName = file.name;
        presenter.presentFrame(stage, presenter.captureFrame(image, inputCrop(image), activeTransform()));
        startMoveSearch();
        await inferFrame();
      } else if (range || file.type.startsWith("video/") || !file.type || /\.(mp4|webm|mov)$/i.test(file.name)) {
        const decoded = await openVideoFile(file);
        if (token !== generation || disposed) {
          decoded.close();
          return;
        }
        if (onReviewFile && !recordings.has(file)) {
          // Identity is optional: slow hashing or an unavailable fingerprint
          // must never hold up starting the detector.
          void reviewFileDigest(file).then(async digest => {
            if (!digest) return;
            const identity = JSON.stringify([digest, await runtimeFingerprints()]);
            if (token === generation && !disposed) fileIdentity = identity;
          }).catch(() => {});
        }
        fileSource = decoded;
        state.duration = decoded.duration;
        state.videoSize = decoded.videoSize;
        state.sourceFps = decoded.sourceFps;
        state.sourceKind = "video";
        state.sourceName = file.name;
        state.solveStart = Math.max(0, Math.min(range?.start ?? 0, state.duration));
        state.solveEnd = Math.max(state.solveStart, Math.min(range?.end ?? state.duration, state.duration)); state.trimming = true;
        await previewTrim(range?.position ?? state.solveStart);
        if (thumbnails && (state.activeTab !== 'record' || state.duration > AUTO_RECON_MAX_SECONDS)) void makeThumbnails(token);
      } else throw new Error("Choose an image or a video file.");
    } catch (cause) {
      if (token === generation)
        state.mediaError =
          cause instanceof Error ? cause.message : "Unable to read this file.";
    }
  }

  function queueDetection(completed: FrameContext, result: FrameResult) {
    const packet: DetectedFrame = { context: completed, result: result,
      detectorCompletedAt: performance.now() };
    if (completed.fitPose) {
      poseFitter ??= new PoseFitter(baseUrl);
      packet.fitter = poseFitter;
      packet.fitStartedAtMs = performance.now();
      try {
        packet.fitting = poseFitter.fit(result, completed.resetPose,
          completed.timestamp, completed.recording.sourceFps, completed.fittingOptions).finally(() => {
            packet.fitCompletedAtMs = performance.now();
          });
      } catch (cause) { packet.fitting = Promise.reject(cause); }
      // Admission continues while the ordered presenter awaits an earlier fit.
      void packet.fitting.catch(() => {});
      moveSearch?.submit(completed.timestamp, result, packet.fitting);
      if(completed.camera&&state.timerCamera&&completed.generation===generation)
        timerReconstruction.submit(completed.timestamp,result,packet.fitting);
    }
    completionQueue.enqueue(packet);
  }

  function analysisSnapshot(bitmap: ImageBitmap, crop?: PixelCrop, alreadyTransformed = false) {
    // The live camera already presents its original stream. File analysis draws
    // each fitted frame and its wireframe together on the single main canvas.
    if (onReviewFile && state.sourceKind === 'camera' && state.activeTab === 'record')
      return undefined;
    return presenter.captureFrame(bitmap, crop, alreadyTransformed ? undefined : activeTransform());
  }

  function dispatch(bitmap: ImageBitmap, timestamp: number, counted: boolean,captureMetrics?:CameraCaptureMetrics, crop?:PixelCrop, timerPose?:PoseFittingOptions, alreadyTransformed = false) {
    // Recheck after asynchronous decoding/bitmap creation: search can finish
    // while a frame is being acquired, before it reaches the neural worker.
    if(!inferenceAllowed()){
      bitmap.close();markIdle();continuePipeline();return;
    }
    const drawStart = performance.now();
    const transform = alreadyTransformed ? undefined : activeTransform();
    const snapshot = analysisSnapshot(bitmap, crop, alreadyTransformed);
    const sentAt = performance.now();
    const appliedSettings = settings();
    const fittingOptions = timerPose ?? poseFittingOptions();
    currentFrame = {
      snapshot,
      generation,
      fitPose: needsPose(),
      fittingOptions,
      resetPose,
      timestamp,
      counted,
      camera: state.sourceKind === "camera" && counted,
      captureMetrics,
      recording: {
        sourceId: generation,
        sourceName: state.sourceName,
        sourceKind: state.sourceKind as "image" | "video" | "camera",
        sourceFps: state.sourceFps,
        segment: seekVersion,
        timestampSeconds: timestamp,
        backend,
        settings: appliedSettings,
      },
      cacheKey: videoResultKey(size, frameCacheBackend, appliedSettings, needsPose(), fittingOptions, state.sourceTransform),
      sentAt,
      drawMs: sentAt - drawStart,
      acquireMs: counted ? acquireMs : 0,
      pacingMs: counted ? pacingMs : 0,
      intervalMs:
        counted && previousFrameStart ? lastStarted - previousFrameStart : 0,
    };
    let recordingCache: RecordingCacheRequest | undefined;
    if (counted && !crop && !transform && !state.sourceExclusions) {
      if (currentFrame.camera && liveObservations) {
        recordingCache = { mode: 'capture', takeId: liveObservations.takeId, timestamp: timestamp - liveObservations.origin, movieClock: liveObservations.movieClock };
      } else if (state.sourceKind === 'video' && state.uploadedFile) {
        const take = recordings.get(state.uploadedFile);
        if (take) recordingCache = { mode: 'review', takeId: take.takeId, timestamp, movieClock: take.movieClock };
      }
    }
    let frameBitmap = bitmap;
    let frameCrop = crop;
    if (transform || state.sourceExclusions) {
      frameBitmap = transformToBitmap(bitmap, crop, alreadyTransformed);
      bitmap.close();
      frameCrop = undefined;
    }
    send(
      {
        type: "frame",
        bitmap: frameBitmap,
        crop: frameCrop,
        settings: appliedSettings,
        recordingCache,
        resetTracking: resetTracking || state.sourceKind === "image",
        preserveAlpha: state.sourceKind === "image",
      },
      [frameBitmap],
    );
    resetTracking = false;
    if (needsPose()) resetPose = false;
    if (counted) previousFrameStart = lastStarted;
  }

  async function inferFrame() {
    if(state.timerCamera)return;
    if (state.trimming || !inferenceAllowed()) { refreshPending=false;return; }
    if (busy || completionQueue.size || disposed || state.sourceKind === "none") {
      if (!disposed && state.sourceKind !== "none") refreshPending = true;
      return;
    }
    const source = state.sourceKind === "image" ? still : presenter.snapshot;
    if (!source) {
      scheduleNext();
      return;
    }
    if (state.status !== "ready") return;
    busy = true;
    const token = generation;
    const activeWorker = worker;
    try {
      const bitmap = await createImageBitmap(source);
      if (token !== generation || activeWorker !== worker || disposed) {
        bitmap.close();
        return;
      }
      const isImage = state.sourceKind === 'image';
      dispatch(bitmap, state.position, false, undefined, isImage ? inputCrop(bitmap) : undefined, undefined, !isImage);
    } catch (cause) {
      if (token !== generation) return;
      markIdle();
      state.mediaError = cause instanceof Error ? cause.message : String(cause);
    }
  }

  async function processNext() {
    timer = 0;
    if (busy || !completionQueue.canAdmit || !state.running || state.status !== "ready" || disposed) return;
    busy = true;
    // Measure frame admission independently of the source timestamp.
    lastStarted = performance.now();
    pacingMs = scheduledAt ? lastStarted - scheduledAt : 0;
    scheduledAt = 0;
    const acquireStart = lastStarted;
    const token = generation;
    const activeWorker = worker;
    const input = movieInput?.done ? undefined : movieInput;
    try {
      const frame = input ? await input.frames.next() :
        state.sourceKind === "video" ? await fileSource?.next() : cameraQueue.shift();
      if (input && (input !== movieInput || token !== generation || disposed)) {
        if (frame && 'bitmap' in frame) frame.bitmap.close();
        if (token === generation && !disposed) markIdle();
        return;
      }
      if (input && !frame) {
        if (!input.count || !state.cameraRecording || state.cameraRecording.phase === 'recording')
          throw new Error('The recorded frame stream ended early.');
        // MediaRecorder has emitted the last bytes. Close the search on the
        // encoded end time, after the last ordered fit has been delivered.
        const end = input.frames.end;
        timerReconstruction.stop(input.id, end, 0);
        timerReplayStore.stop(input.id, end, 0);
        state.timerCapturePhase = 'draining';
        state.running = false;
        void flushPose();
        completionQueue.enqueue({ timerEnd: true, id: input.id, timestamp: end, generation: token });
        markIdle();
        return;
      }
      acquireMs = performance.now() - acquireStart;
      state.queuedFrames = cameraQueue.length;
      if(frame&&'timerEnd' in frame){
        if(token===generation&&activeWorker===worker&&!disposed){
          // No later idle-camera work enters the fitter. Flush its remaining
          // lookahead and close the solve after ordered presentation drains.
          void flushPose();completionQueue.enqueue({timerEnd:true,id:frame.id,timestamp:frame.timestamp,generation:token});
        }
        markIdle();continuePipeline();return;
      }
      if (token !== generation || activeWorker !== worker || disposed) {
        frame?.bitmap.close();
        return;
      }
      if(!state.running&&!inferenceAllowed()){
        frame?.bitmap.close();markIdle();return;
      }
      if (state.sourceKind === "video" && !state.videoInputComplete && decodedRange && (!frame || frame.timestamp >= state.solveEnd))
        decodedRange.complete = true;
      if (frame && state.sourceKind === "video" && frame.timestamp >= state.solveEnd) {
        frame.bitmap.close(); markIdle(); fileEnded = true; state.running = false; void finishMoveSearch(); return;
      }
      if (!frame) {
        markIdle();
        if (state.sourceKind === "video") {
          fileEnded = true;
          state.running = false;
        } else if (state.captureStopped) state.running = false;
        if (!state.running) void finishMoveSearch();
        return;
      }
      if('timerReset' in frame&&frame.timerReset){resetPose=true;resetTracking=true;}
      if (input) {
        input.count++;
        admitFrame({ ...frame, timerPose: timerPoseOptions.get(input.id) });
      } else admitFrame(frame);
    } catch (cause) {
      if (token !== generation) return;
      markIdle();
      if (input && (movieInput !== input || fallBackToMovie())) return;
      state.running = false;
      capture?.pause();
      state.mediaError = cause instanceof Error ? cause.message : String(cause);
      closeTimerInput(state.mediaError);
    }
  }
  function admitFrame(frame: SourceFrame & Pick<CameraFrame,'timerPose'>) {
      if (state.sourceKind === 'video' && !state.videoInputComplete && decodedRange)
        decodedRange.timestamps.push(frame.timestamp);
      const crop = inputCrop(frame.bitmap);
      const saved = state.sourceKind === "video" ? findSavedResult(frame.timestamp) : undefined;
      if (saved) {
        submitCachedFrame(saved);
        // A cached island closes the preceding numerical segment. Present it
        // through the same queue so it cannot overtake an earlier pending fit.
        void flushPose(); resetTracking = true; resetPose = true;
        const snapshot = analysisSnapshot(frame.bitmap, crop);
        frame.bitmap.close();
        completionQueue.enqueue({ saved, context: { snapshot, generation, timestamp: frame.timestamp } });
        markIdle();
        continuePipeline();
      } else if(!inferenceAllowed()){
        // Completed-video playback is decoding only. An uncached frame (for
        // example after an early solution) must never restart neural inference.
        try {
          presenter.presentFrame(stage, presenter.captureFrame(frame.bitmap, crop, activeTransform()), overlays(frame.timestamp));
          state.result=undefined;state.position=frame.timestamp;state.presentedTimestamp=frame.timestamp;
        } finally {frame.bitmap.close();markIdle();}
        continuePipeline();
      } else dispatch(frame.bitmap, frame.timestamp, true,frame.captureMetrics, crop, frame.timerPose);
  }

  function presentSavedFrame(bitmap: ImageBitmap, saved: SavedVideoResult) {
    try {
      const snapshot = analysisSnapshot(bitmap, inputCrop(bitmap));
      presentSavedSnapshot(snapshot, saved);
    } finally { bitmap.close(); }
  }
  function presentSavedSnapshot(snapshot: OffscreenCanvas | undefined, saved: SavedVideoResult) {
    if (snapshot) presenter.presentFrame(stage, snapshot, overlays(saved.timestamp, saved.result));
    state.result = saved.result; state.position = saved.timestamp;
    state.presentedTimestamp=saved.timestamp;

  }

  function releaseReviewFrame() {
    reviewFrame?.bitmap.close();
    reviewFrame = undefined;
    reviewEof = false;
  }

  function presentReviewFrame(frame: SourceFrame) {
    try {
      // The full-rate video has frames that were never sent to the detector.
      // Use a nearby cached result for the wireframe and keep the video timestamp.
      const saved = findSavedResult(frame.timestamp, 1 / 30 + 0.001);
      const snapshot = presenter.captureFrame(frame.bitmap, inputCrop(frame.bitmap), activeTransform());
      // Follow the actual presented frame, including jumps, pauses, and slow
      // playback. Framing never mutates the decoder's source or its timestamps.
      applyFourFraming(frame.timestamp);
      presenter.presentFrame(stage, snapshot, overlays(frame.timestamp, saved?.result));
      state.result = saved?.result;
      state.position = state.presentedTimestamp = frame.timestamp;
    } finally {
      frame.bitmap.close();
    }
  }

  function readReviewPlaybackTime(now = performance.now()) {
    if (!state.running || seeking) return state.presentedTimestamp;
    // Keep animations aligned even if decoding falls behind the wall clock.
    const readyThrough = reviewFrame?.timestamp ?? (reviewEof ? state.solveEnd
      : state.presentedTimestamp + 1 / (state.sourceFps || 30));
    return Math.max(state.presentedTimestamp, Math.min(reviewClock.time(now), readyThrough, state.solveEnd));
  }

  async function loadNextReviewFrame() {
    const source = fileSource;
    if (!source) return;
    busy = true;
    const token = generation;
    const request = seekVersion;
    try {
      const frame = await source.next();
      if (token !== generation || request !== seekVersion || disposed) {
        frame?.bitmap.close();
        return;
      }
      if (frame && frame.timestamp < state.solveEnd) reviewFrame = frame;
      else {
        frame?.bitmap.close();
        reviewEof = true;
      }
    } catch (cause) {
      if (token !== generation || request !== seekVersion || disposed) return;
      state.running = false;
      state.mediaError = cause instanceof Error ? cause.message : String(cause);
    } finally {
      if (token === generation && !disposed) {
        markIdle();
        scheduleNext();
      }
    }
  }

  function stopSearchPlayback() {
    if (!playingDuringSearch) return;
    playingDuringSearch = false;
    fileEnded = true;
    state.running = false;
    cancelScheduled();
  }

  function restartFittedPlayback() {
    if (!fileSource) return;
    releaseReviewFrame();
    fileSource.seek(state.solveStart, { fullRate: true });
    reviewClock.start(state.solveStart, 1, performance.now());
    fileEnded = false;
    state.running = true;
    scheduleNext();
  }

  function scheduleReview() {
    if (seeking) return;
    if (!reviewFrame && !reviewEof) {
      void loadNextReviewFrame();
      return;
    }
    const delay = reviewClock.delayUntil(reviewFrame?.timestamp ?? state.solveEnd, performance.now());
    if (delay > 0) {
      timer = window.setTimeout(() => { timer = 0; scheduleNext(); }, Math.ceil(delay));
      return;
    }
    if (!reviewFrame) {
      if (playingDuringSearch) { restartFittedPlayback(); return; }
      fileEnded = true;
      state.running = false;
      return;
    }
    const frame = reviewFrame;
    reviewFrame = undefined;
    try {
      presentReviewFrame(frame);
      const turn = state.replayMoveIndex === undefined ? undefined : activeMultiResult()?.moves[state.replayMoveIndex];
      // Pause on the first source frame showing the end of this turn. Checking
      // in the decoder loop avoids overshooting short moves between React paints.
      if (turn && frame.timestamp + 1e-6 >= turn.end) state.running = false;
      void loadNextReviewFrame();
    } catch (cause) {
      state.running = false;
      state.mediaError = cause instanceof Error ? cause.message : String(cause);
    }
  }

  function scheduleNext() {
    if (
      timer ||
      busy ||
      !completionQueue.canAdmit ||
      refreshPending ||
      !state.running ||
      state.status !== "ready" ||
      disposed ||
      state.trimming ||
      state.sourceKind === "none" ||
      state.sourceKind === "image"
    )
      return;
    if (state.sourceKind === "camera" && !cameraQueue.length && (!movieInput || movieInput.done)) {
      if (state.captureStopped) { state.running = false; void finishMoveSearch(); }
      return;
    }
    if (state.sourceKind === "video" && (playingDuringSearch || derived.reconstructionComplete)) {
      scheduleReview();
      return;
    }
    // During analysis the decoder and the bounded fitting queue provide
    // backpressure. Only playback above waits for the original media clock.
    scheduledAt = performance.now();
    void processNext();
  }

  function projectionForFrame(frame?: FrameResult): [number, number][][] {
    if (!frame?.fittedPose?.pose) return [];
    const sourceFrame = frame.fittedPose.sourceFrame ?? Math.round(state.position * clockFps());
    if (poseIsFlagged(frame.fittedPose,derived.reconstructionFlags.get(sourceFrame))) return [];
    const staticEnd = moveSearch?.config.turning_start_frame;
    return projectedWireframe(frame.fittedPose, derived.reconstructionChoices.get(sourceFrame),
      staticEnd != null && sourceFrame <= staticEnd);
  }
  function reviewGrid(time: number) {
    if (state.multiResult) return replayGrid?.(time);
    const rows = cachedReview?.wireframes;
    const row = rows?.[reviewIndex(rows, time)];
    return row?.polygons.length && Math.abs(row.timestamp - time) <= 1 / 30 + .001 ? row : undefined;
  }

  function overlays(time: number, frame?: FrameResult): OverlayPainter | undefined {
    const grid = displayPose() && reviewGrid(time);
    const cube = frame && (state.showRoi || displayPose());
    const showHands = state.sourceKind === 'video' && (state.handStatus === 'ready' || typeof state.handStatus === 'number');
    if (!grid && !cube && !showHands) return;
    return (ctx, width, height) => {
      if (grid) strokeWireframe(ctx, grid.polygons, width / grid.width, height / grid.height,
        width * (presenter.framing?.width ?? 1));
      else if (cube) drawOverlay(ctx, width, height, frame);
      if (showHands) hands.paint(ctx, state.uploadedFile, time, state.sourceCrop, activeTransform());
    };
  }

  function drawOverlay(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    width: number,
    height: number,
    frame = state.result,
  ) {
    if (!frame) return;
    const sx = width / frame.transform.sourceWidth,
      sy = height / frame.transform.sourceHeight;
    const radius = Math.max(3.5, width / 230);
    if (state.showRoi && frame.roi) {
      const t = frame.transform;
      ctx.strokeStyle = "#c6f69bcc";
      ctx.lineWidth = (1.5 * radius) / 3.5;
      ctx.setLineDash([radius * 2, radius * 2]);
      ctx.strokeRect(
        t.cropX * sx,
        t.cropY * sy,
        t.cropWidth * sx,
        t.cropHeight * sy,
      );
      ctx.setLineDash([]);
    }
    if (displayPose()) drawWireframe(ctx, width, height, frame);
  }

  function drawWireframe(ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    width: number, height: number, frame: FrameResult) {
    strokeWireframe(ctx, projectionForFrame(frame), width / frame.transform.sourceWidth, height / frame.transform.sourceHeight, width);
  }



  function reviewWireframes() {
    return derived.reviewRows.map(({ timestamp, result }) => ({ timestamp, width: result.transform.sourceWidth,
      height: result.transform.sourceHeight, polygons: projectionForFrame(result) }));
  }

  function shareWireframes(file: File) {
    if (file === state.uploadedFile && state.sourceKind === 'video') {
      const rows = cachedReview?.wireframes ?? reviewWireframes();
      if (rows.length) return rows.map(row => {
        const mapped = untransformWireframePolygons(row.polygons, row.width, row.height, state.sourceTransform);
        return packWireframe({ timestamp: row.timestamp, polygons: mapped.polygons }, mapped.width, mapped.height, state.sourceCrop);
      });
    }
    const take = recordings.get(file) ?? (state.cameraRecording?.file === file ? liveObservations : undefined);
    return take?.wireframes.map(row => packWireframe(row, row.width, row.height));
  }

  function drawExportWireframe(ctx: CanvasRenderingContext2D, timestamp: number, exportCrop?: PixelCrop) {
    const size = state.videoSize;
    if (!size || timestamp < state.solveStart || timestamp > state.solveEnd) return false;
    const frame = findSavedResult(timestamp, 1 / 30 + .001)?.result;
    const overlay = reviewGrid(timestamp) ?? (frame && { polygons: projectionForFrame(frame),
      width: frame.transform.sourceWidth, height: frame.transform.sourceHeight });
    if (!overlay?.polygons.length) return false;
    // Detection coordinates start at the analysis crop in transformed space; the encoder canvas starts at the export crop.
    const fullSize = transformVideoDimensions(size.width, size.height, state.sourceTransform);
    const analysisCrop = state.sourceCrop ? mapSourceCropToTransformed(state.sourceCrop, state.sourceTransform) : undefined;
    const analysis = cropPixels(analysisCrop, fullSize.width, fullSize.height);
    ctx.save();
    ctx.scale(ctx.canvas.width / (exportCrop?.width ?? fullSize.width), ctx.canvas.height / (exportCrop?.height ?? fullSize.height));
    ctx.translate((analysis?.x ?? 0) - (exportCrop?.x ?? 0), (analysis?.y ?? 0) - (exportCrop?.y ?? 0));
    const width = analysis?.width ?? fullSize.width, height = analysis?.height ?? fullSize.height;
    strokeWireframe(ctx, overlay.polygons, width / overlay.width, height / overlay.height, width);
    ctx.restore();
    return true;
  }

  function drawExportHands(ctx: CanvasRenderingContext2D, timestamp: number, crop?: PixelCrop) {
    const size = state.videoSize;
    if (!size) return;
    const fullSize = transformVideoDimensions(size.width, size.height, state.sourceTransform);
    const transformedCrop = crop && {
      x: crop.x / fullSize.width, y: crop.y / fullSize.height,
      width: crop.width / fullSize.width, height: crop.height / fullSize.height,
    };
    const sourceCrop = transformedCrop ? mapTransformedCropToSource({
      left: transformedCrop.x,
      top: transformedCrop.y,
      right: transformedCrop.x + transformedCrop.width,
      bottom: transformedCrop.y + transformedCrop.height,
    }, state.sourceTransform) : undefined;
    hands.paint(ctx, state.uploadedFile, timestamp, sourceCrop, state.sourceTransform);
  }

  function drawTimerMovieWireframe(ctx: CanvasRenderingContext2D, file: File, timestamp: number) {
    drawMovieCube(ctx, file, timestamp);
    hands.paint(ctx, file, timestamp, undefined, state.uploadedFile === file ? state.sourceTransform : undefined);
  }

  function drawMovieCube(ctx: CanvasRenderingContext2D, file: File, timestamp: number) {
    if (state.uploadedFile === file && state.sourceKind === 'video') {
      if (timestamp < state.solveStart || timestamp > state.solveEnd) return;
      if (drawExportWireframe(ctx, timestamp)) return;
    }
    const take = recordings.get(file) ?? (state.cameraRecording?.file === file ? liveObservations : undefined);
    if (!take) return;
    const row = take.wireframes[reviewIndex(take.wireframes, timestamp)];
    if (row && Math.abs(row.timestamp - timestamp) <= 1 / 15)
      strokeWireframe(ctx, row.polygons, ctx.canvas.width / row.width, ctx.canvas.height / row.height, ctx.canvas.width);
  }

  function redrawOverlay() {
    presenter.redraw(stage, overlays(state.trimming ? state.position : state.presentedTimestamp, state.result));
  }
  function requestReview(timestamp: number) {
    return positionReview(timestamp);
  }
  function selectMultiSegment(index: number) {
    const result = state.multiResult;
    if (disposed || state.trimming || result?.status !== 'partial' || !result.segment ||
      !Number.isInteger(index) || index < 0 || index > (result.additionalSegments?.length ?? 0)) return;
    const segment = index ? result.additionalSegments?.[index - 1]?.segment : result.segment;
    if (!segment) return;
    state.multiSegmentIndex = index;
    return positionReview(segment.start);
  }
  // More than one turn can share a frame, including whole-cube rotations.
  // Pin explicit seeks to the requested turn, even at a shared boundary.
  function seekMove(index: number) {
    if (disposed || state.mediaError || !Number.isInteger(index) || index < -1) return;
    const result = activeMultiResult();
    // A grip rotation may end on the very first picture. Keep the zero
    // position distinct from seeking that picture after the rotation.
    if (index === -1 && result && usesCubeReplay(result) && result.moves.length) {
      const first = result.frameTimes?.[0] ?? result.moves[0].start;
      return positionReview(result.event === '444' ? first : Math.max(first, result.moves[0].start - .1), -1);
    }
    const move = result?.moves[index];
    if (move && Number.isFinite(move.start) && Number.isFinite(move.end) && move.end >= move.start)
      return positionReview(move.end, index);
  }
  function replayMove(index: number) {
    const move = activeMultiResult()?.moves[index];
    if (move && move.end > move.start) return positionReview(move.start, index);
  }
  async function positionReview(timestamp:number, replayIndex?: number) {
    if(!derived.reconstructionComplete||state.trimming)return;
    state.replayMoveIndex = replayIndex;
    requestedReviewTimestamp=timestamp;
    state.running=false;seekResume=false;cancelScheduled();
    if(reviewInProgress)return;
    reviewInProgress=true;const token=generation;
    try {
      while(requestedReviewTimestamp!=null&&token===generation){
        const target:number=requestedReviewTimestamp;
        await seekFile(target);
        if (requestedReviewTimestamp !== target || token !== generation) continue;
        requestedReviewTimestamp = undefined;
        if (state.mediaError || fileEnded) {
          state.replayMoveIndex = undefined;
          continue;
        }
        // Read the latest selection after the await. A second request can
        // target this same frame but select a different turn or pause it.
        const turn = state.replayMoveIndex === undefined ? undefined : activeMultiResult()?.moves[state.replayMoveIndex];
        if (turn && target === turn.start && target < turn.end && !seeking && !disposed) {
          reviewClock.start(state.presentedTimestamp, MOVE_REPLAY_RATE, performance.now());
          state.running = true;
          scheduleNext();
        }
      }
    } finally { if(token===generation)reviewInProgress=false; }
  }
  function seekReviewIndex(index: number) {
    const row = derived.playbackRows[index];
    if (row) void requestReview(row.timestamp);
  }
  function stepReview(delta: number) {
    if(state.sourceKind!=="video"||!derived.reconstructionComplete||state.trimming)return;
    const timestamp=steppedTimestamp(derived.playbackRows,requestedReviewTimestamp??state.presentedTimestamp,delta);
    if(timestamp!=null)void requestReview(timestamp);
  }
  function reviewKeydown(event:KeyboardEvent) {
    if(state.sourceKind!=="video"||!derived.reconstructionComplete||state.trimming||event.defaultPrevented)return;
    const direction=frameArrow(event,event.target instanceof Element?event.target:null);
    if(direction){event.preventDefault();stepReview(direction);}
  }
  async function seekFile(timestamp: number) {
    if (!fileSource) return;
    timestamp = Math.max(state.solveStart, Math.min(timestamp, derived.playbackRows.at(-1)?.timestamp ?? state.solveEnd));
    const request = ++seekVersion;
    if (!seeking) {
      seekResume = state.running;
      seeking = true;
    }
    state.running = false;
    cancelScheduled();
    const token = generation;
    await waitForPipelineIdle();
    if (token !== generation || request !== seekVersion || !fileSource) return;
    refreshPending = false;
    releaseReviewFrame();
    fileSource.seek(timestamp, { fullRate: true });
    state.processedFrames = 0;
    lastResultTime = 0;
    lastStarted = -Infinity;
    previousFrameStart = 0;
    state.fps = 0;
    fileEnded = false;
    busy = true;
    try {
      const frame = await fileSource.next();
      if (token !== generation || request !== seekVersion || disposed) {
        frame?.bitmap.close();
        return;
      }
      if (frame && frame.timestamp < state.solveEnd) presentReviewFrame(frame);
      else {
        frame?.bitmap.close();
        fileEnded = true;
      }
    } catch (cause) {
      if (token === generation && request === seekVersion)
        state.mediaError = cause instanceof Error ? cause.message : String(cause);
    } finally {
      if (token === generation) markIdle();
    }
    if (token !== generation || request !== seekVersion || disposed) return;
    seeking = false;
    state.running = seekResume && !fileEnded;
    if (state.running) reviewClock.start(state.presentedTimestamp, state.playbackSpeed, performance.now());
    scheduleNext();
  }
  async function togglePlayback() {
    state.replayMoveIndex = undefined;
    if (state.sourceKind === "video" && !derived.reconstructionComplete) return;
    if (state.running) {
      state.running = false;
      cancelScheduled();
      capture?.pause();
      if (!busy) void flushPose();
      return;
    }
    if (state.sourceKind === "camera" && state.captureStopped) {
      await camera();
      return;
    }
    if (state.sourceKind === "video") {
      if (seeking) return;
      if (fileEnded) await seekFile(state.solveStart);
      if (disposed || state.sourceKind !== "video" || seeking || fileEnded) return;
      reviewClock.start(state.presentedTimestamp, state.playbackSpeed, performance.now());
    }
    state.running = true;
    lastResultTime = 0;
    capture?.resume();
    scheduleNext();
  }
  function changePlaybackSpeed(speed: number) {
    if(!PLAYBACK_SPEEDS.includes(speed as PlaybackSpeed))return;
    // Selecting a speed while paused must not skip turns on the same frame.
    if (state.running || !usesCubeReplay(state.multiResult)) state.replayMoveIndex = undefined;
    const now = performance.now();
    const time = readReviewPlaybackTime(now);
    state.playbackSpeed = speed as PlaybackSpeed;
    reviewClock.start(time, state.playbackSpeed, now);
    cancelScheduled();
    scheduleNext();
  }
  function cleanup() {
    if (disposed) return;
    disposed = true;
    clearCameraRecording();
    timerReconstruction.cancel('Page closed before reconstruction finished');
    resetSource(false);
    timerReplayStore.clear();timerReplayCache.clear();
    timerCaptureGate.clear();
    timerPoseOptions.clear();
    state.timerReconstructions = {};
    state.timerReplays = {};
    worker?.terminate();
    worker = undefined;
    listeners.clear();
    // Queued publishes are skipped once disposed. Drop the last file-bearing
    // snapshot synchronously for any callbacks still holding the workspace.
    view = getView();
    markIdle();
  }

  // The live pipeline can update several times per frame. Build the review
  // timeline only when its inputs change, and only once review is available.
  const searchMetadata = memoizeLast((search: MoveSearchResult | undefined, scramble: string) => {
    const steps = search?.steps ?? [];
    let colors: ReturnType<typeof buildColorTimeline> | undefined;
    if (search) {
      try { colors = buildColorTimeline(scramble, steps); } catch { /* Partial result can lack a valid state. */ }
    }
    return {
      choices: new Map(steps.map(step => [step.frame_index, step.geometry_option_index])),
      flags: new Map(steps.map(step => [step.frame_index, step.pose_flagged === true])),
      colors,
    };
  });
  const readIssues = memoizeLast(reviewIssues);
  const readProfile = memoizeLast(reviewProfile);
  const readReview = memoizeLast((kind: typeof state.sourceKind, key: string, start: number, end: number, _revision: number) =>
    kind === 'video' ? videoResults.entries(key).filter(row => row.timestamp >= start - 0.00001 && row.timestamp < end) : []);
  const projection = memoizeLast((
    rows: readonly SavedVideoResult[],
    colors: ReturnType<typeof buildColorTimeline> | undefined,
    fps: number,
    solved: boolean,
    search: MoveSearchResult | undefined,
    turningStartFrame: number | null | undefined,
  ) => colors ? buildCubeReplayTimelines(rows, colors, {
    fps, solved, steps: search?.steps ?? [], turningStartFrame,
  }) : undefined);
  const cachedProjection = memoizeLast((review: TimerFileReview, scramble: string, fps: number) => {
    const { colors } = searchMetadata(review.result, scramble);
    return colors ? projectMeasuredFrames(review.measured, colors, { fps, solved: true, steps: review.result.steps }) : [];
  });
  const moveSteps = memoizeLast((search: MoveSearchResult | undefined) => (search?.steps ?? []).filter(step => step.state_moves.length > 0));
  const previewMetadata = memoizeLast((search: MoveSearchResult | undefined, scramble: string) => {
    const steps = moveSteps(search);
    try { return { steps, colors: buildColorTimeline(scramble, steps) }; }
    catch { return { steps, colors: undefined }; }
  });
  const previewFrame = memoizeLast((
    timestamp: number, result: FrameResult, colors: NonNullable<ReturnType<typeof previewMetadata>['colors']>,
    fps: number, turningStartFrame: number | null, step: MoveSearchResult['steps'][number] | undefined,
  ) => measuredCubeFrame({ timestamp, result }, colors, { fps, solved: true, turningStartFrame }, step));
  function clearReviewData() {
    videoResults.clear();
    frameCacheBackend = backend;
    decodedRange = undefined;
    state.result = undefined;
    // The memoized arguments also own the frame rows and projected geometry.
    for (const read of [readReview, projection, cachedProjection, readIssues, readProfile, searchMetadata, moveSteps, previewMetadata, previewFrame]) read.clear();
  }
  const reconstructedScramble = () => state.searchResult?.inferred_scramble ??
    (state.searchResult?.opening_resample || cachedReview ? state.initialScramble.trim() : moveSearch?.config.scramble ?? '');

  function liveReconstruction() {
    if (state.sourceKind !== 'video' || state.trimming || derived.reconstructionComplete || !moveSearch) return;
    const { fps, scramble, turning_start_frame } = moveSearch.config;
    const search = state.previewSearch ?? state.searchResult;
    const openingScramble = search?.inferred_scramble ?? scramble;
    const { steps, colors } = previewMetadata(search, openingScramble);
    const current = state.result;
    const currentFrame = current?.fittedPose?.sourceFrame ?? Math.round(state.presentedTimestamp * fps);
    // Preview the latest measured pose while the search catches up. A geometry
    // choice belongs only to its own frame. Sticker colors use confirmed moves.
    const step = search?.steps.findLast(candidate => candidate.frame_index === currentFrame);
    const timestamp = state.presentedTimestamp;
    const cube = current && colors ? previewFrame(timestamp, current, colors, fps, turning_start_frame, step) : undefined;
    return { steps, timestamp, cube, scramble: openingScramble };
  }

  const derived = {
    get reconstructionChoices() { return searchMetadata(state.searchResult, reconstructedScramble()).choices; },
    get reconstructionFlags() { return searchMetadata(state.searchResult, reconstructedScramble()).flags; },
    get reconstructionComplete() {
      if (isMulti()) return !!state.multiResult;
      return state.videoInputComplete && (!state.searchEnabled || !!state.searchError ||
        !!state.searchResult && ["solved", "already_solved", "exhausted", "state_limit"].includes(state.searchResult.status));
    },
    get timerBuffering() {
      const latest = Object.values(state.timerReconstructions).at(-1);
      return state.timerCamera && state.timerCapturePhase !== 'capturing' &&
        !!latest && ['waiting', 'queued', 'searching'].includes(latest.status);
    },
    get displayedPoseFlagged() {
      return poseIsFlagged(state.result?.fittedPose, derived.reconstructionFlags.get(
        state.result?.fittedPose?.sourceFrame ?? Math.round(state.presentedTimestamp * clockFps())));
    },
    get cubeSolved() { return state.searchResult?.status === "solved" || state.searchResult?.status === "already_solved"; },
    get reviewRows() {
      const normal = currentCacheKey();
      const key = needsPose() || videoResults.count(normal) ? normal : currentCacheKey(true);
      return readReview(state.sourceKind, key, state.solveStart, state.solveEnd, videoResults.revision);
    },
    get playbackRows() { return state.multiResult ? multiTimeline : cachedReview?.wireframes ?? derived.reviewRows; },
    get currentReviewIndex() { return reviewIndex(derived.playbackRows, state.presentedTimestamp); },
    get cubeReplayTimelines() {
      if (state.multiResult || cachedReview || !derived.reconstructionComplete || state.trimming || state.sourceKind !== 'video') return undefined;
      return projection(derived.reviewRows, searchMetadata(state.searchResult, reconstructedScramble()).colors,
        clockFps(), derived.cubeSolved, state.searchResult, moveSearch?.config.turning_start_frame);
    },
    get projectedTimeline() {
      return cachedReview ? cachedProjection(cachedReview, reconstructedScramble(), clockFps()) : derived.cubeReplayTimelines?.projected ?? [];
    },
    get coloredProjection() {
      return projectedCubeAtFrame(derived.projectedTimeline, Math.round(state.presentedTimestamp * clockFps()));
    },
    get showCameraPreview() {
      return state.sourceKind === 'camera' && state.timerCamera && !state.captureStopped &&
        (state.timerCapturePhase === 'idle' || !state.result || state.presentedTimestamp < timerPreviewStart);
    },
  };
  function getView() {
    const reviewing = derived.reconstructionComplete && !state.trimming;
    const recording = state.cameraRecording;
    const recordingResult = recording && state.timerReconstructions[recording.id];
    return {
      activeTab: state.activeTab,
      videoEvent: state.videoEvent,
      ftoNotation: state.ftoNotation,
      detectorScramble: state.detectorScramble,
      multiProgress: state.multiProgress,
      multiResult: state.multiResult,
      activeMultiResult: activeMultiResult(),
      multiSegmentIndex: state.multiSegmentIndex,
      followFour: state.followFour,
      timerBusy: state.timerBusy || recordingBusy(),
      timerBuffering: derived.timerBuffering,
      timerReconstructions: state.timerReconstructions,
      timerReplays: state.timerReplays,
      replayLoading: state.replayLoading,
      replayStorageError: state.replayStorageError,
      status: state.status,
      modelDownload: state.modelDownload,
      detectorRuntime,
      error: state.error,
      mediaError: state.mediaError,
      sourceName: state.sourceName,
      sourceFile: state.uploadedFile,
      reusedDetections,
      timerReady: cameraReady() || canRecordFileOnly(),
      cameraRecordFileOnly: state.cameraRecording?.fileOnly ?? canRecordFileOnly(),
      cameraSwitchLocked: state.timerCapturePhase !== 'idle' || recordingBusy() || !!state.recordingReview,
      cameraConnecting: state.cameraConnecting,
      cameraRecordingPhase: recordingPhase(),
      cameraRecordingAttempt: recording && `${recording.id}:${recording.reviews ?? 0}`,
      cameraRecordingScramble: recording?.scramble,
      cameraRecordingFile: recording?.file,
      cameraRecordingNeedsFileReview: !!recording?.file && !recording.reviews && !recording.movieAnalyzed,
      cameraRecordingHasMovieFrames: !!recording?.movieAnalyzed,
      cameraRecordingRecovered: recording?.recovered,
      recordingReview: state.recordingReview,
      cameraRecordingError: recording?.error || state.cameraRecordingError || (recordingResult?.status === 'failed' ? recordingResult.message : undefined),
      cameraRecordingResult: recordingResult,
      cameraRecordingReplay: state.cameraRecordingReplay,
      sourceKind: state.sourceKind,
      running: state.running,
      playbackSpeed: state.running && state.replayMoveIndex !== undefined ? MOVE_REPLAY_RATE : state.playbackSpeed,
      replayMoveIndex: state.replayMoveIndex,
      sourceFps: state.sourceFps,
      clockFps: clockFps(),
      searchError: state.searchError,
      searchResult: state.searchResult,
      poseError: state.poseError,
      fps: state.fps,
      captureFps: state.captureFps,
      duration: state.duration,
      position: state.position,
      trimming: state.trimming,
      solveStart: state.solveStart,
      solveEnd: state.solveEnd,
      initialScramble: state.initialScramble,
      skipFailedSpans: state.skipFailedSpans || !!state.recordingReview,
      reconstructedScramble: reconstructedScramble(),
      cropLocked: state.cropLocked,
      cropLoading: state.cropLoading,
      cropPreview: state.cropPreview,
      sourceCrop: state.sourceCrop,
      sourceTransform: state.sourceTransform,
      videoSize: state.videoSize,
      showWireframe: state.showWireframe,
      handStatus: state.handStatus,
      previewFraming: presenter.framing,
      presentedAspect: presenter.snapshot && stage.height ? stage.width / stage.height : undefined,
      thumbnails: state.thumbnails,
      showCameraPreview: derived.showCameraPreview,
      stream: state.stream,
      reconstructionComplete: derived.reconstructionComplete,
      fileReviewId: state.fileReviewId,
      fileSelectedAt: state.fileSelectedAt,
      reviewStartedAt: state.reviewStartedAt,
      analysisProfile: reviewing && !state.multiResult ? cachedReview?.analysisProfile ?? readProfile(derived.reviewRows, state.reviewStartedAt) : undefined,
      frameIssues: reviewing && !state.multiResult ? cachedReview?.frameIssues ?? readIssues(derived.reviewRows, state.searchResult, clockFps()) : undefined,
      videoInputComplete: state.videoInputComplete,
      liveReconstruction: liveReconstruction(),
      cubeSolved: derived.cubeSolved,
      coloredProjection: derived.coloredProjection,
      projectedTimeline: derived.projectedTimeline,
      measuredCubeTimeline: cachedReview?.measured ?? derived.cubeReplayTimelines?.measured,
      currentReviewIndex: reviewing ? derived.currentReviewIndex : -1,
      reviewLength: reviewing ? derived.playbackRows.length : 0,
      presentedTimestamp: state.presentedTimestamp,
      result: state.result,
    };
  }

  let view = getView();
  let displayedPoseFlagged = derived.displayedPoseFlagged;
  let displayedChoice = derived.reconstructionChoices.get(view.result?.fittedPose?.sourceFrame ?? -1);
  function publish() {
    publishPending = false;
    if (disposed) return;
    if (autoReviewFile && autoReviewFile === state.uploadedFile && state.trimming && state.status === 'ready') {
      autoReviewFile = undefined;
      void beginReconstruction();
    }
    if (state.recordingReview) updateRecordingReview();
    const flagged = derived.displayedPoseFlagged;
    const choice = derived.reconstructionChoices.get(state.result?.fittedPose?.sourceFrame ?? -1);
    if (flagged !== displayedPoseFlagged || choice !== displayedChoice) {
      displayedPoseFlagged = flagged;
      displayedChoice = choice;
      redrawOverlay();
    }
    if (!onReviewFile && !state.reviewInitialized && state.sourceKind === 'video' && derived.reconstructionComplete && !state.trimming) {
      state.reviewInitialized = true;
      const execution = state.videoEvent === '333bf' ? state.searchResult?.blind_execution : undefined;
      const segment = state.multiResult?.status === 'partial' ? activeMultiResult()?.segment : undefined;
      void requestReview(execution ? execution.start_ms / 1000 : segment?.start ?? derived.playbackRows[0]?.timestamp ?? state.solveStart);
    }
    view = getView();
    if (pendingReviewSettings && fileIdentity && view.reconstructionComplete && view.searchResult?.status === 'solved' && view.measuredCubeTimeline?.length) {
      const key = fileIdentity + pendingReviewSettings;
      pendingReviewSettings = undefined;
      const rows = derived.reviewRows;
      if (rows.length && rows.length <= 900) {
        const wireframes = reviewWireframes();
        saveTimerFileReview(key, {
          result: view.searchResult, measured: view.measuredCubeTimeline, wireframes,
          frameIssues: readIssues(rows, view.searchResult, clockFps()),
          analysisProfile: readProfile(rows, state.reviewStartedAt),
        });
      }
    }
    listeners.forEach(listener => listener());
  }

  return {
    setVideoEvent,
    openSavedCubeReview,
    setFtoNotation(notation: FtoNotation) {
      if (disposed || state.videoEvent !== 'fto' || state.fileReviewId !== undefined ||
        state.timerBusy || recordingBusy() || state.recordingReview) return;
      state.ftoNotation = notation;
    },
    cancelTimerSearch: (id: string, message: string) => timerReconstruction.cancelSolve(id, message),
    selectTab, suspendDetector, camera, beginNativeTake, startTimerSolve, stopTimerSolve, deleteTimerSolve, clearTimerSession, openLocalReview, openFile, stopSource, editCrop, applyCrop, closeCrop, setTransform, changeTrim, previewSelection, stepPreview, beginReconstruction, editSolveRange, togglePlayback, changePlaybackSpeed, requestReview, seekReviewIndex, stepReview, loadModel, cleanup, reviewKeydown,
    drawExportWireframe, drawExportHands, drawTimerMovieWireframe, shareWireframes,
    setShowHands(file: File, enabled: boolean) {
      if (disposed) return;
      const trimmed = state.uploadedFile === file && state.solveEnd > state.solveStart;
      hands.toggle(file, enabled, trimmed ? state.solveStart : 0, trimmed ? state.solveEnd : Infinity);
    },
    setReplayGrid(project: (time: number) => Wireframe | undefined) {
      replayGrid = project;
      redrawOverlay();
      return () => {
        if (replayGrid !== project) return;
        replayGrid = undefined;
        if (!disposed) redrawOverlay();
      };
    },
    setShowWireframe(value: boolean) {
      state.showWireframe = value;
      redrawOverlay();
    },
    setFourFollow(enabled: boolean) {
      if (disposed || !usesCubeReplay(state.multiResult) || !state.multiResult?.diagnostics?.followCrops?.length) return;
      state.followFour = enabled;
      applyFourFraming(state.presentedTimestamp);
      redrawOverlay();
    },
    setPreviewFraming(crop: SourceCrop | null | undefined) {
      if (disposed) return;
      presenter.displayCropOverride = crop;
      redrawOverlay();
    },
    getTimerFrameProgress: (id: string) => timerReconstruction.frameProgress(id),
    isCapturingTimerTail: (id: string) => timerCaptureGate.capturingTail(id),
    readReviewPlaybackTime, seekMove, replayMove, replayMoveRate: MOVE_REPLAY_RATE, selectMultiSegment,
    getSnapshot: () => view,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    recordCamera, reviewCameraRecording, cancelRecordingReview: () => stopSource(), finishCameraRecording: (shutterSettled?: Promise<void>) => finishCameraRecording(undefined, shutterSettled),
    reviewRecordedFile, editRecordedFile,
    setScramble: (value: string) => { state.initialScramble = value; },
    setSkipFailedSpans: (enabled: boolean) => {
      if (state.trimming || (state.activeTab === 'detector' && state.sourceKind === 'none')) state.skipFailedSpans = enabled;
    },
    setTimerBusy: (value: boolean) => { state.timerBusy = value; },
    selectTimerReplay: (id?: string) => { timerReplayCache.select(id); },
  };
}

export type VideoWorkspace = ReturnType<typeof createVideoWorkspace>;
