'use client';

import { VideoViewSettings } from './VideoViewSettings';
import MoreToggle from '@/components/MoreToggle';
import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { Camera, Film, Maximize, Timer, Upload, Video } from '@app-foundation/icons/lucide';
import { HandSkeletonToggle } from './HandSkeletonToggle';
import { VideoSourceFilmstrip } from '@/components/video/VideoSourceFilmstrip';
import { VideoCropSelection } from '@/components/VideoCropSelection';
import { INITIAL_VIDEO_TRANSFORM, VideoImageTools, type VideoImageTransform } from '@/components/VideoImageTools';
import { mapTransformedCropToSource, transformVideoDimensions } from '@cuberoot/timer-ui/video/image-tools';
import type { ReviewResult } from '@cuberoot/timer-ui/video/review';
import { useVideoViewport } from '@/hooks/useVideoViewport';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { ReviewFailure } from './ReviewFailure';
import { ReviewDetails, saveRecordingLog } from './ReviewDetails';
import { Tooltip } from '@/components/Tooltip';
import BoolToggle from '@/components/BoolToggle';
import { useT } from '@/hooks/useT';
import { createVideoWorkspace, type VideoWorkspace, type WorkspaceTab } from '@/lib/video-recon/workspace';
import { hasCubePreview, reviewCubeEvent, usesCubeReplay, videoPuzzle, type VideoEvent } from '@/lib/video-recon/multi/types';
import { prepareOfflineVideoRecon } from '@/lib/video-recon/offline';
import { reviewDiagnostic, type ReviewTiming } from '@/lib/video-recon/engine/review-diagnostic';
import { type MoveStep } from '@/lib/video-recon/engine/move-search-types';
import { projectedCubeAtFrame } from '@/lib/video-recon/engine/projected-cube';
import { timecode, type SolveRange as TimeRange } from '@/lib/video-recon/engine/solve-range';
import type { SourceCrop } from '@/lib/video-recon/engine/source-crop';
import type { OpeningFrame } from '@/lib/video-recon/engine/frame-presenter';
import { CameraDisconnectButton, CameraRecordingAction, CameraRecordingClock, CameraRecordingControls, CameraSelector, SaveRecordingButton } from './CameraRecordingControls';
import { recordNativeMovie, type NativeRecordingFormat } from '@/lib/video-recon/engine/native-review-camera';
import type { TimerReconstructionResult } from '@/lib/video-recon/engine/cube-timer';
import { requestVideoCamera } from '@/lib/video-recon/engine/camera-source';
import { CameraFocus } from './CameraFocus';
import { CameraRecordingFormat } from './CameraRecordingFormat';
import type { VideoCubeEngine } from '@/lib/video-recon/timed-cubing-cube';
import { ProjectedCube, useVideoCubeEngine } from './ProjectedCube';
import { ReviewCubeResult, type RecordingWindow, type ReviewCubeComparison } from '@cuberoot/timer-ui/video/review-cube';
import { recordingWindows } from '@/lib/video-recon/engine/camera-recording';
import { supportsCaptionCube } from '@/lib/video-tools/recon-captions';
import { cameraZoomRange, drawCameraZoom, supportsDigitalCameraZoom } from '@/lib/video-recon/engine/camera-zoom';
import { ReviewResultPanels, ReviewWorkspaceLayout } from '@cuberoot/timer-ui/video/review';
import { ReviewRecoveryOptions, SolveRange } from './SolveRange';
import { VideoStatsStage } from './VideoStatsStage';
import { TpsGraph } from './TpsGraph';
import { LiveVideoNotation } from './LiveVideoNotation';
import { replayTimelines, TimerReplay } from './TimerReplay';
import dynamic from 'next/dynamic';
import { TimerMoviePlayer } from './TimerMoviePlayer';
import { useReviewProgress } from '@cuberoot/timer-ui/video/review-progress';
import { CubeProgressPreview, PuzzleProgress, ReviewCompletion, VideoFrameProgressRing, VideoReconProgress,
  isPuzzleComplete, puzzleProgressPercent, reviewRunnerSrc, videoFileFrameProgress } from './VideoReconProgress';
import { VideoReconResultPet, videoReconReaction } from './VideoReconResultPet';
import { VideoEventPicker } from './VideoEventPicker';
import { PuzzleReviewPanel, PuzzleReviewStats, puzzleDiagnostic, saveReviewLog } from './PuzzleReview';
import { useMultiBlindReview } from './MultiBlindReview';
import type { VerifiedNotation, VerifiedVideoDraft, VideoSolveAnalysisProps } from './VideoSolveAnalysis';
import './video-recon.css';

const PuzzlePlayback = dynamic(() => import('./PuzzlePlayback'), { ssr: false });
const AdminRunCapture = dynamic(() => import('./AdminRunCapture'), { ssr: false });
const LocalReviewSet = process.env.NODE_ENV === 'development'
  ? dynamic(() => import('./LocalReviewSet'), { ssr: false }) : undefined;
const TimerSolution = dynamic(() => import('./VideoSolveAnalysis').then(module => module.VideoSolveAnalysis), {
  // Keep the recording session mounted while the notation chunk loads.
  loading: () => <LoadingIndicator />,
});

const NO_MOVES: readonly MoveStep[] = [];
const ignoreReplayPosition = () => {};
const noWorkspace = () => null;
const noSubscription = () => () => {};
const usesThreeDetector = (event: VideoEvent): event is NonNullable<VideoSolveAnalysisProps['reviewEvent']> =>
  videoPuzzle(event) === '333';

export interface VideoReconHandoff {
  file: File;
  openingFrame?: OpeningFrame;
  range: TimeRange & { autoTrimmed?: boolean };
  crop?: SourceCrop;
  exclusions?: SourceCrop[];
  transform: VideoImageTransform;
}

export interface VideoReviewSurface {
  cubeEngine: VideoCubeEngine;
  solidFoundation: boolean;
  setSolidFoundation: (solid: boolean) => void;
  workspace: Pick<VideoWorkspace, 'setPreviewFraming' | 'readReviewPlaybackTime' | 'previewSelection' | 'requestReview'>
    & Partial<Pick<VideoWorkspace, 'setShowWireframe' | 'drawExportWireframe' | 'setShowHands' | 'drawExportHands'>>;
  previewDraft?: VerifiedVideoDraft;
  verifiedDraft?: VerifiedVideoDraft;
  settings: HTMLDivElement | null;
  playerMenu?: HTMLDivElement | null;
  overlay: HTMLDivElement | null;
  view: Pick<ReturnType<VideoWorkspace['getSnapshot']>, 'videoSize' | 'duration' | 'sourceCrop' | 'trimming' | 'position' |
    'presentedTimestamp' | 'running' | 'solveEnd' | 'solveStart' | 'sourceFps' | 'thumbnails'> & {
      showWireframe?: boolean;
      handStatus?: ReturnType<VideoWorkspace['getSnapshot']>['handStatus'];
      sourceTransform?: VideoImageTransform;
    };
}

export function VideoReconWorkspace({ mode, trial, handoff, fileSetup: FileSetup, submission: submitReview, onModeChange, onTimerBusyChange, onWorkspace, simulatedCamera, timedCameraControls, timerSource, reviewEvent, onEventChange }: {
  mode: WorkspaceTab | null;
  // null while the linked solve is loading, undefined for a normal import.
  trial?: { origin: ReactNode; seconds?: number; scramble: string } | null;
  handoff?: VideoReconHandoff;
  fileSetup?: typeof import('../frame-count/FrameReviewSetup').default;
  submission?: NonNullable<VideoSolveAnalysisProps['draftTarget']> & { skipFailedSpans?: boolean } & (
    | { file: File; transform?: VideoImageTransform; range?: TimeRange; crop?: never; exclusions?: never; captions?: never; onEditRange?: never }
    | (VideoReconHandoff & { captions: (surface: VideoReviewSurface) => ReactNode; onEditRange: () => void })
  );
  onModeChange?: (mode: Exclude<WorkspaceTab, 'timer'>) => void | Promise<unknown>;
  reviewEvent?: VideoEvent;
  onEventChange?: (event: VideoEvent) => void;
  onWorkspace?: (workspace: VideoWorkspace | undefined) => void;
  onTimerBusyChange?: (busy: boolean) => void;
  timerSource?: {
    cubeComparison?: ReviewCubeComparison;
    comparisonScramble?: string;
    onComparisonWindow?(window?: RecordingWindow): void;
    onReviewComplete?(review: ReviewResult, id: string, start: number): void;
    shareHost?: VideoSolveAnalysisProps['shareHost'];
    scramble: string;
    availableScramble?: string;
    file?: File;
    recorded?: { live?: TimerReconstructionResult };
    onSelectFile?: (file: File) => void;
    onReviewFile?: (file: File, scramble: string, live?: TimerReconstructionResult) => void;
    takeCamera?: () => Promise<MediaStream> | undefined;
    recordOnly?: boolean;
    onViewfinderChange?: (active: boolean) => void;
    onTimedCapture?: (deviceId?: string) => void;
    switchSourceAction?: ReactNode;
    captureOptions?: ReactNode;
  };
  timedCameraControls?: { close(): void; locked: boolean };
  simulatedCamera?: { pick: () => void; disconnect: () => void };
}) {
  const t = useT();
  const stage = useRef<HTMLCanvasElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const nativeRecorder = useRef<HTMLInputElement>(null);
  const cameraPreview = useRef<HTMLVideoElement>(null);
  const cameraZoomPreview = useRef<HTMLCanvasElement>(null);
  const fourPreview = useRef<HTMLCanvasElement>(null);
  const [cameraZoom, setCameraZoom] = useState<{ track: MediaStreamTrack; value: number }>();
  const lensCover = useRef<HTMLCanvasElement>(null);
  const [switchingLens, setSwitchingLens] = useState(false);
  const switchingRef = useRef(false);
  async function changeLens(change: () => Promise<void>) {
    const video = cameraPreview.current, cover = lensCover.current;
    if (switchingRef.current) return;
    if (!video || !cover || !video.videoWidth || !video.videoHeight) { await change(); return; }
    switchingRef.current = true;
    cover.width = Math.min(360, video.videoWidth);
    cover.height = Math.round(cover.width * video.videoHeight / video.videoWidth);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {
      const zoomedPreview = cameraZoomPreview.current;
      cover.getContext('2d')?.drawImage(zoomedPreview?.hasAttribute('data-visible') ? zoomedPreview : video, 0, 0, cover.width, cover.height);
      setSwitchingLens(true);
      // Keep the previous frame visible even if the browser tears down the old stream.
      if (!reduce) await new Promise(resolve => setTimeout(resolve, 120));
      if (!cover.isConnected) return;
      await change();
      if (!cover.isConnected) return;
      await new Promise<void>(resolve => {
        const timeout = window.setTimeout(resolve, 900);
        if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(() => { clearTimeout(timeout); resolve(); });
      });
    } finally { switchingRef.current = false; setSwitchingLens(false); }
  }

  const recordedStream = useRef<MediaStream | undefined>(undefined);
  const [changingQuality, setChangingQuality] = useState(false);
  const [cameraSize, setCameraSize] = useState<{ stream: MediaStream; aspect: number }>();
  const [workspace, setWorkspace] = useState<VideoWorkspace>();
  const [dragOver, setDragOver] = useState(false);
  const [waitingForPreview, setWaitingForPreview] = useState(false);
  const view = useSyncExternalStore(workspace?.subscribe ?? noSubscription, workspace?.getSnapshot ?? noWorkspace, noWorkspace);
  // Embedded hosts supply the event and scramble, so the picker stays in the host.
  const standalone = !!(reviewEvent && onEventChange && onModeChange && !timerSource && !submitReview);
  const selectedEvent = standalone || submitReview || timerSource ? reviewEvent : undefined;
  const videoEvent = view?.videoEvent ?? selectedEvent ?? '333';
  const multi = !usesThreeDetector(videoEvent);
  const threeEvent = selectedEvent && !multi ? videoEvent : undefined;
  const speedsolve = videoEvent === '333' || videoEvent === '333oh';
  const multiBlind = useMultiBlindReview(workspace, view);
  const activeMode = view?.activeTab ?? mode;
  const detector = activeMode === 'detector';
  const filming = activeMode === 'record';
  const timerBusy = !!view?.timerBusy;
  const imageTransform = view?.sourceTransform ?? INITIAL_VIDEO_TRANSFORM;
  const fileSelected = detector && (view?.sourceKind === 'image' || view?.sourceKind === 'video');
  const toolReview = standalone || !!submitReview?.onEditRange;
  const embeddedClip = !!submitReview && !toolReview;
  const viewport = useVideoViewport(viewportRef, !!mode && fileSelected, !!view?.cropPreview, submitReview || (standalone && detector) ? 'always' : 'modified');
  const resetViewport = viewport.reset;
  const initialMode = useRef(mode ?? 'detector');
  const appliedHandoff = useRef<VideoReconHandoff>(undefined);
  const starting = useRef<VideoWorkspace>(undefined);
  const timerScramble = timerSource?.scramble;
  const timerFile = timerSource?.file;
  const liveMovie = timerSource && mode === 'record' ? view?.cameraRecordingFile : undefined;
  // 本地选区期间只有共用播放器读原片。点开始后才交给识别器。
  const [localVideo, setLocalVideo] = useState<{ file: File; initial?: VideoReconHandoff; started: boolean }>();
  const reviewingExisting = trial !== undefined;
  const trialScramble = trial?.scramble;
  useEffect(() => {
    if (trialScramble && workspace) workspace.setScramble(trialScramble);
  }, [trialScramble, workspace]);
  const selectingVideo = !!localVideo && !localVideo.started && mode === 'detector';
  const selectLocalVideo = useCallback((file: File, initial?: VideoReconHandoff) => {
    resetViewport();
    workspace?.stopSource();
    setLocalVideo({ file, initial, started: false });
  }, [workspace, resetViewport]);
  const onEditRange = submitReview?.onEditRange ?? (localVideo?.started
    ? () => selectLocalVideo(localVideo.file, localVideo.initial) : undefined);
  const autoStart = !!timerSource?.recorded || !!submitReview?.onEditRange;
  const submissionCrop = submitReview?.crop;
  const submissionFrame = submitReview?.onEditRange ? submitReview.openingFrame : undefined;
  const submissionExclusions = submitReview?.exclusions;
  const timerFileStarted = !!timerFile && view?.sourceFile === timerFile && !view.trimming && view.fileReviewId !== undefined;
  const processingFile = timerFileStarted && !view.reconstructionComplete && !view.mediaError && !view.poseError && view.status !== 'error';
  const finishedTake = processingFile ? undefined : timerFileStarted ? timerFile : liveMovie;
  const takeCamera = timerSource?.takeCamera;
  const recordOnly = !!timerSource?.recordOnly;
  const submissionRange = submitReview?.range;
  const submissionTransform = submitReview?.transform;
  const submissionFile = submitReview?.file ?? timerFile;
  const submissionScramble = submitReview?.scramble ?? timerScramble;
  const [captionSettings, setCaptionSettings] = useState<HTMLDivElement | null>(null);
  const [previewDraft, setPreviewDraft] = useState<VerifiedVideoDraft>();
  const [verifiedDraft, setVerifiedDraft] = useState<VerifiedVideoDraft>();
  const fileReviewId = view?.fileReviewId;
  const analysisId = standalone && filming ? view?.cameraRecordingAttempt : fileReviewId;
  const [notationVerdict, setNotationVerdict] = useState<{ id: number | string; verified: boolean; inferredScramble?: string; notation?: VerifiedNotation }>();
  const onAnalysisResolved = useCallback((verified: boolean, inferredScramble?: string, notation?: VerifiedNotation) => {
    if (analysisId === undefined) return;
    const local = standalone ? notation : undefined;
    setNotationVerdict(previous => previous?.id === analysisId && previous.verified === verified &&
      previous.inferredScramble === inferredScramble && previous.notation === local
      ? previous : { id: analysisId, verified, inferredScramble, notation: local });
  }, [analysisId, standalone]);
  const [eventActions, setEventActions] = useState<HTMLDivElement | null>(null);
  const [playerMenu, setPlayerMenu] = useState<HTMLDivElement | null>(null);
  const captions = submitReview?.captions;
  const [cubeEngine, setCubeEngine] = useVideoCubeEngine();
  const [solidFoundation, setSolidFoundation] = useState(false);
  const notifyDraftReady = submitReview?.onReady;
  const onDraftReady = useCallback((draft?: VerifiedVideoDraft) => {
    setVerifiedDraft(draft);
    notifyDraftReady?.(draft);
  }, [notifyDraftReady]);

  const onReviewFile = timerSource?.onReviewFile;
  const recoverHiddenFrames = submitReview?.skipFailedSpans ?? (!!timerSource || !!submitReview);
  const initialEvent = useRef(selectedEvent);
  const acceptRecording = useEffectEvent(() => onModeChange?.('detector'));
  useEffect(() => {
    const canvas = stage.current;
    if (!canvas) return;
    const session = createVideoWorkspace(canvas, initialMode.current, onReviewFile, standalone ? () => acceptRecording() : undefined,
      recoverHiddenFrames, recordOnly);
    if (initialEvent.current) session.setVideoEvent(initialEvent.current);
    setWorkspace(session);
    let mounted = true;
    if (!recordOnly) void prepareOfflineVideoRecon().then(() => { if (mounted) void session.loadModel(); });
    const pagehide = (event: PageTransitionEvent) => { if (!event.persisted) session.cleanup(); };
    window.addEventListener('pagehide', pagehide);
    return () => {
      mounted = false;
      window.removeEventListener('pagehide', pagehide);
      session.cleanup();
    };
  }, [onReviewFile, standalone, recoverHiddenFrames, recordOnly]);

  useEffect(() => {
    if (selectedEvent && !timerBusy && !view?.recordingReview) workspace?.setVideoEvent(selectedEvent);
  }, [selectedEvent, timerBusy, view?.recordingReview, workspace]);

  useEffect(() => {
    if (!workspace || !onWorkspace) return;
    onWorkspace(workspace);
    return () => onWorkspace(undefined);
  }, [workspace, onWorkspace]);

  useEffect(() => {
    if (!workspace) return;
    const current = workspace.getSnapshot();
    if (!mode || current.activeTab === 'record' && mode !== 'record' && (current.timerBusy || current.recordingReview) ||
      mode === 'detector' && current.activeTab === 'timer' && current.timerBusy) {
      if (current.activeTab !== 'detector') workspace.stopSource();
      else void workspace.suspendDetector();
      workspace.closeCrop();
    }
  }, [mode, workspace]);

  useEffect(() => {
    if (mode === 'record') setLocalVideo(undefined);
    if (!mode && workspace && !workspace.getSnapshot().reconstructionComplete) {
      if (localVideo?.started) selectLocalVideo(localVideo.file, localVideo.initial);
      else submitReview?.onEditRange?.();
    }
  }, [mode, localVideo, workspace, selectLocalVideo, submitReview?.onEditRange]);

  useEffect(() => {
    if (mode && !timerBusy) workspace?.selectTab(mode);
  }, [mode, timerBusy, workspace]);

  useEffect(() => {
    if (mode !== 'detector' || !workspace || submissionFile || selectingVideo) return;
    window.addEventListener('keydown', workspace.reviewKeydown);
    return () => window.removeEventListener('keydown', workspace.reviewKeydown);
  }, [mode, workspace, submissionFile, selectingVideo]);

  useEffect(() => {
    if (!workspace || mode !== 'record' || timerScramble === undefined) return;
    workspace.setScramble(timerScramble);
    if (recordOnly) {
      void workspace.camera();
      return;
    }
    const request = takeCamera?.();
    if (request) void workspace.camera(request);
  }, [workspace, mode, timerScramble, takeCamera, recordOnly]);

  const fileAnalysisBusy = !!timerSource && detector && view?.sourceKind === 'video' && !view.trimming &&
    !view.reconstructionComplete && !view.mediaError && view.status !== 'error';
  useEffect(() => {
    onTimerBusyChange?.(!!mode && (timerBusy || !!view?.recordingReview || fileAnalysisBusy));
  }, [mode, timerBusy, view?.recordingReview, fileAnalysisBusy, onTimerBusyChange]);

  useEffect(() => {
    if (mode !== 'detector' || !detector || !FileSetup || !handoff || !workspace || appliedHandoff.current === handoff) return;
    appliedHandoff.current = handoff;
    selectLocalVideo(handoff.file, handoff);
  }, [mode, detector, handoff, workspace, selectLocalVideo, FileSetup]);

  useEffect(() => {
    if (!workspace || !submissionFile || submissionScramble === undefined) return;
    void workspace.openLocalReview({ file: submissionFile, scramble: submissionScramble, autoStart,
      range: submissionRange, crop: submissionCrop, exclusions: submissionExclusions, transform: submissionTransform, openingFrame: submissionFrame });
  }, [workspace, submissionFile, submissionScramble, autoStart, submissionRange, submissionCrop, submissionExclusions, submissionTransform, submissionFrame]);

  const beginReconstruction = useCallback(() => {
    if (!workspace || starting.current === workspace) return;
    starting.current = workspace;
    onDraftReady?.(undefined);
    resetViewport();
    void workspace.beginReconstruction().finally(() => {
      if (starting.current === workspace) starting.current = undefined;
    });
  }, [workspace, resetViewport, onDraftReady]);

  useEffect(() => {
    if (mode === 'record' && view?.activeTab === 'record' && view.cameraRecordingPhase === 'error' &&
      view.cameraRecordingNeedsFileReview) workspace?.reviewCameraRecording();
  }, [mode, view?.activeTab, view?.cameraRecordingPhase, view?.cameraRecordingNeedsFileReview, workspace]);

  const stream = view?.stream;
  const [selectedNativeFormat, setNativeFormat] = useState<NativeRecordingFormat>();
  const [nativeError, setNativeError] = useState('');
  const nativeFormat = selectedNativeFormat?.trackId === stream?.getVideoTracks()[0]?.id ? selectedNativeFormat : undefined;
  const [nativeCapturing, setNativeCapturing] = useState(false);
  async function startNativeRecording() {
    if (!nativeFormat || !timerSource || !workspace || changingQuality) return;
    const cameraId = stream?.getVideoTracks()[0]?.getSettings().deviceId;
    setChangingQuality(true);
    setNativeError('');
    setNativeCapturing(true);
    const take = workspace.beginNativeTake(crypto.randomUUID(), nativeFormat.rate);
    try {
      const { file, duration } = await recordNativeMovie(nativeFormat, take);
      take.finish(file, duration);
    } catch (error) {
      take.cancel();
      setNativeError(t('录像失败', 'Recording failed') + (error instanceof Error ? ' ' + error.message : ''));
      await workspace.camera(requestVideoCamera(cameraId, true));
    } finally {
      setNativeCapturing(false);
      setChangingQuality(false);
    }
  }
  const liveRecordingCamera = filming && view?.sourceKind === 'camera' && !!stream;
  const showCamera = liveRecordingCamera || view?.showCameraPreview;
  useEffect(() => {
    const video = cameraPreview.current;
    if (!video || !stream || !showCamera) return;
    const measure = () => {
      if (!video.videoWidth || !video.videoHeight) return;
      const aspect = video.videoWidth / video.videoHeight;
      setCameraSize(previous => previous?.stream === stream && previous.aspect === aspect ? previous : { stream, aspect });
    };
    video.addEventListener('resize', measure);
    video.addEventListener('loadedmetadata', measure);
    video.srcObject = stream;
    measure();
    void video.play().catch(() => {});
    return () => {
      video.removeEventListener('resize', measure);
      video.removeEventListener('loadedmetadata', measure);
      video.srcObject = null;
    };
  }, [stream, showCamera]);

  const detectorLabel = t('视频检测', 'Video detector');
  const fitFrameLabel = t('适应画面', 'Fit frame');
  const timerLabel = t('摄像头计时', 'Camera timer');
  const filmingLabel = recordOnly || multi || videoEvent === '333mbf' || videoEvent === '333bf'
    ? t('录制视频', 'Record video') : t('边拍边复盘', 'Live reconstruction');
  const reviewing = detector && view?.sourceKind === 'video' && view.reconstructionComplete && !view.trimming;
  const reconstructing = detector && view?.sourceKind === 'video' && !view.trimming && !view.reconstructionComplete;
  const pendingResult = reconstructing && !view.mediaError && view.status !== 'error';
  const showResults = reviewing || pendingResult;
  // Selecting another cube must keep the current multi-blind session and its saved segments.
  const editingSegment = videoEvent === '333mbf' && view?.trimming && !!view.reviewStartedAt && view.fileReviewId === undefined;
  const pageProgress = detector && (standalone || !!submitReview);
  const progressAbove = pageProgress && multi && !waitingForPreview;
  const puzzleProgress = progressAbove ? view?.multiProgress : undefined;
  const trackingPreview = hasCubePreview(videoEvent) && puzzleProgress?.preview;
  const completedPuzzle = progressAbove && reviewing && !puzzleProgress && view.multiResult &&
    view.initialScramble.trim() === view.multiResult.scramble.trim() && isPuzzleComplete(view.multiResult)
    ? view.multiResult : undefined;
  const liveResult = pendingResult ? view.liveReconstruction : undefined;
  const resultTime = liveResult?.timestamp ?? view?.presentedTimestamp ?? 0;
  const searchSteps = view?.searchResult?.steps ?? NO_MOVES;
  const execution = reviewing && videoEvent === '333bf' ? view.searchResult?.blind_execution : undefined;
  const hasMoves = searchSteps.some(step => step.state_moves.length);
  const lastMove = reviewing && !view.cubeSolved && view.sourceFps > 0
    ? searchSteps.findLast(step => step.state_moves.length > 0) : undefined;
  const lastMoveTime = lastMove && view ? timecode(lastMove.frame_index / view.clockFps) : undefined;
  const shownSteps = pendingResult ? liveResult?.steps ?? NO_MOVES : searchSteps;
  const measured = view?.measuredCubeTimeline;
  const modelDownload = view?.modelDownload;
  const downloadProgress = modelDownload && modelDownload.totalBytes > 0
    ? Math.floor(modelDownload.receivedBytes / modelDownload.totalBytes * 100) : undefined;
  const cameraConnected = !detector && view?.sourceKind === 'camera' && !!view.stream;
  const mediaError = view?.mediaError || view?.poseError;
  const recordingPhase = view?.cameraRecordingPhase;
  useEffect(() => {
    if (recordingPhase === 'recording' && stream) recordedStream.current = stream;
  }, [recordingPhase, stream]);
  // The timer opens the camera automatically. Keep the same viewfinder while
  // the workspace mounts, the permission prompt is open and capture connects.
  const openingCamera = !!timerSource && mode === 'record' && !mediaError && view?.status !== 'error' &&
    (!view || view.cameraConnecting || (view.sourceKind === 'none' && !view.cameraRecordingFile && !view.cameraRecordingError));
  const viewfinder = openingCamera || (!!timerSource && filming && !!view && (switchingLens || nativeCapturing ||
    recordingPhase === 'recording' || recordingPhase === 'finalizing' || cameraConnected && !mediaError &&
    view.status !== 'error' && !view.recordingReview &&
    (!view.cameraRecordingFile || recordedStream.current !== stream)));
  const liveCapture = viewfinder && (recordingPhase === 'recording' || recordingPhase === 'finalizing');
  const cameraTrack = stream?.getVideoTracks()[0];
  const hardwareZoom = cameraTrack && cameraZoomRange(cameraTrack);
  const canZoomCamera = liveRecordingCamera && !!cameraTrack && !nativeFormat && !simulatedCamera;
  // At 1x the 4x4 recorder must consume the sensor track. A canvas stream
  // is sampled at display paint times and can silently skip fast turns.
  // Decide at shutter time. A take started with an explicit digital zoom
  // keeps its canvas even if the user zooms back out during that same take.
  const [recordingZoomCanvas, setRecordingZoomCanvas] = useState(false);
  const rawFourTake = videoEvent === '444' && recordingPhase === 'recording' && !recordingZoomCanvas;
  const digitalZoomAvailable = canZoomCamera && !hardwareZoom && !rawFourTake && supportsDigitalCameraZoom();
  const requestedZoom = cameraZoom?.track === cameraTrack ? cameraZoom?.value ?? 1 : 1;
  const digitalZoom = digitalZoomAvailable ? requestedZoom : undefined;
  const showDigitalZoom = digitalZoom !== undefined && digitalZoom > 1;
  // This guide follows the puzzle without writing an overlay or a moving
  // crop into the saved camera track. A manual zoom takes precedence.
  const followCube = !!showCamera && hasCubePreview(videoEvent) && !showDigitalZoom && !switchingLens;
  useEffect(() => {
    const video = cameraPreview.current, canvas = fourPreview.current;
    if (!followCube || !video || !canvas || !cameraTrack) return;
    let disposed = false, stop: (() => void) | undefined;
    void import('@/lib/video-recon/engine/four-preview').then(({startFourPreview}) => {
      if (!disposed) stop = startFourPreview(video, canvas);
    }).catch(() => { /* The recording does not depend on this optional preview. */ });
    return () => { disposed = true; stop?.(); };
  }, [followCube, cameraTrack]);
  const paintZoom = useEffectEvent((video: HTMLVideoElement, canvas: HTMLCanvasElement) => drawCameraZoom(video, canvas, digitalZoom ?? 1));
  const paintingZoom = showDigitalZoom || (digitalZoom !== undefined && recordingPhase === 'recording');
  useEffect(() => {
    if (!paintingZoom || !cameraPreview.current || !cameraZoomPreview.current) return;
    const video = cameraPreview.current, canvas = cameraZoomPreview.current;
    let frame: number;
    const useVideoFrames = typeof video.requestVideoFrameCallback === 'function';
    let lastTime = -1;
    const paint = () => {
      if (useVideoFrames || video.currentTime !== lastTime) {
        if (paintZoom(video, canvas)) lastTime = video.currentTime;
      }
      frame = useVideoFrames ? video.requestVideoFrameCallback(paint) : requestAnimationFrame(paint);
    };
    paint();
    return () => {
      if (useVideoFrames) video.cancelVideoFrameCallback(frame);
      else cancelAnimationFrame(frame);
    };
  }, [paintingZoom, cameraTrack]);
  function recordCamera() {
    const video = cameraPreview.current, canvas = cameraZoomPreview.current;
    const needCanvas = videoEvent !== '444' || showDigitalZoom;
    const input = needCanvas && digitalZoom !== undefined && video && canvas && drawCameraZoom(video, canvas, digitalZoom)
      ? canvas : undefined;
    setRecordingZoomCanvas(!!input);
    workspace?.recordCamera(input);
    if (input && video) drawCameraZoom(video, input, digitalZoom ?? 1);
  }
  const liveTake = view?.cameraRecordingResult;
  const hasReplay = !multi && !view?.recordingReview && view?.cameraRecordingReplay?.complete && view.cameraRecordingResult &&
    (recordingPhase === 'complete' || recordingPhase === 'error');
  const finishedCamera = !!(timerSource && hasReplay && recordingPhase === 'complete' && view?.sourceKind === 'camera');
  useEffect(() => {
    if (finishedCamera) workspace?.stopSource();
  }, [workspace, finishedCamera]);
  const splitRecording = viewfinder || !!finishedTake;
  const originalFile = finishedTake ?? (filming && timerSource && !processingFile && !viewfinder && !hasReplay && view?.recordingReview !== 'range'
    ? view?.cameraRecordingFile : undefined);
  const originalPlayer = useRef<HTMLVideoElement>(null);
  const readMovieTime = useCallback(() => originalPlayer.current?.currentTime ?? 0, []);
  const [moviePlaying, setMoviePlaying] = useState(false);
  const [playbackTime, setPlaybackTime] = useState(0);
  const notifyViewfinder = timerSource?.onViewfinderChange;
  useEffect(() => {
    notifyViewfinder?.(splitRecording || processingFile);
    return () => { if (splitRecording || processingFile) notifyViewfinder?.(false); };
  }, [notifyViewfinder, splitRecording, processingFile]);
  const switchSourceActions = timerSource?.switchSourceAction ?? (standalone && detector && !reviewingExisting && !showResults
    ? <button type="button" className="btn-secondary" disabled={!workspace} onClick={() => onModeChange('record')}>
        <Video size={16} aria-hidden />
        {view?.sourceFile && recordingWindows.has(view.sourceFile) ? t('再次录制', 'Record again') : t('录制视频', 'Record video')}
      </button>
    : filming && onModeChange &&
    <button type="button" className="btn-secondary" disabled={timerBusy || !!view?.recordingReview}
      onClick={() => onModeChange('detector')}>
      <Upload size={16} aria-hidden />{t('导入文件', 'Import file')}
    </button>);
  const replaceButton = <button type="button" className="btn-secondary" onClick={() => fileInput.current?.click()}>
    <Upload size={16} aria-hidden />{t('更换', 'Replace')}
  </button>;
  const restartButton = workspace && showResults && !(multi && pendingResult) && <button type="button" className="btn-secondary"
    style={pendingResult ? { visibility: 'hidden' } : undefined} onClick={() => {
      onDraftReady(undefined);
      if (onEditRange && !multiBlind.summary) onEditRange();
      else void workspace.editSolveRange();
    }}>
    {t('重试', 'Retry')}
  </button>;
  const showImageTools = (!onEditRange || editingSegment) && fileSelected && (view?.sourceKind === 'image' || view?.trimming);
  const captionActions = reviewing && captions && <div className="video-recon-actions video-recon-caption-actions">
    <div ref={setCaptionSettings} />
    {restartButton}
  </div>;
  function openMedia(file?: File) {
    if (!file) return;
    if (FileSetup && !file.type.startsWith('image/')) return selectLocalVideo(file);
    viewport.reset();
    if (timerSource?.onSelectFile) timerSource.onSelectFile(file);
    else {
      setLocalVideo(undefined);
      void workspace?.openFile(file);
    }
  }
  const modelLoadingProgress = downloadProgress !== undefined && downloadProgress < 100 ? downloadProgress : undefined;
  const modelLoadingLabel = view?.status !== 'loading' ? undefined
    : modelLoadingProgress !== undefined
      ? t('正在下载识别模型', 'Downloading detector models')
      : t('正在初始化识别模型', 'Initializing detector models');
  const analyzing = !!view && !mediaError && view.status !== 'error' &&
    ((pendingResult && fileReviewId !== undefined) || view.recordingReview === 'running');
  const analysis = !multi && reviewing && workspace && view.reconstructedScramble && measured && hasMoves && (!submissionFile || view.cubeSolved)
    ? { reviewEvent: threeEvent, scramble: view.reconstructedScramble, steps: searchSteps, measured,
      fps: view.sourceFps, clockFps: view.clockFps, start: view.solveStart, end: view.solveEnd, position: view.presentedTimestamp,
      onSeek: (timestamp: number) => void workspace.requestReview(timestamp), onAnalysisResolved,
      creation: supportsCaptionCube(videoEvent) && !submitReview && !timerSource && !finishedTake && view.sourceFile && view.cubeSolved ? {
        file: view.sourceFile, thumbnails: view.thumbnails, crop: view.sourceCrop, transform: view.sourceTransform,
        pause: () => { if (view.running) void workspace.togglePlayback(); },
      } : undefined,
      draftTarget: submitReview && { scramble: submitReview.scramble, openEditor: submitReview.openEditor, onPreview: setPreviewDraft, onReady: onDraftReady,
        onApply: captions ? undefined : submitReview.onApply },
      inferredScramble: !!view.searchResult?.inferred_scramble }
    : undefined;
  const verified = notationVerdict?.id === fileReviewId ? notationVerdict?.verified : undefined;
  const awaitingNotation = !!(fileReviewId !== undefined && reviewing && view.cubeSolved && analysis && verified === undefined);
  const loggedReview = useRef<number | undefined>(undefined);
  const [elapsed, setElapsed] = useState<ReviewTiming & { id: number }>();
  useEffect(() => {
    if (!reviewing || !view || fileReviewId === undefined || loggedReview.current === fileReviewId) return;
    // The search can finish well before the notation and stage breakdown render.
    if (awaitingNotation) return;
    const shownAt = performance.now();
    const timing = {
      totalMs: Math.round(shownAt - view.fileSelectedAt),
      processingMs: Math.round(shownAt - view.reviewStartedAt),
      complete: view.cubeSolved && verified === true,
    };
    loggedReview.current = fileReviewId;
    setElapsed({ ...timing, id: fileReviewId });
    const detail = view.multiResult
      ? puzzleDiagnostic(view.multiResult, timing, !!view.initialScramble.trim())
      : { ...reviewDiagnostic(view, timing), eventId: view.videoEvent, blindExecution: view.searchResult?.blind_execution };
    console.info('[video-recon]', JSON.stringify(detail));
    window.dispatchEvent(new CustomEvent('cuberoot:video-recon-result', { detail }));
  }, [reviewing, view, fileReviewId, awaitingNotation, verified]);
  const reaction = videoReconReaction(view, hasMoves, analysis ? verified : !submissionFile);
  const threeProgressAbove = pageProgress && !multi;
  const reviewRunning = multi ? !!puzzleProgress : analyzing || awaitingNotation;
  const cancelRunning = puzzleProgress && workspace
    ? onEditRange ?? (() => void workspace.editSolveRange())
    : threeProgressAbove && pendingResult && reviewRunning && !editingSegment ? onEditRange : undefined;
  const reviewSolved = multi ? !!completedPuzzle : !!(reviewing && verified && view.cubeSolved);
  const showCompletion = pageProgress && reviewSolved && !reviewRunning && !modelLoadingLabel;
  const analysisLabel = view?.videoInputComplete ? t('生成复盘...', 'Generating reconstruction...') : t('分析视频...', 'Analyzing video...');
  const filePercent = view?.videoInputComplete ? 99 : videoFileFrameProgress(view ?? undefined) ?? 0;
  const framePercent = puzzleProgress ? puzzleProgressPercent(puzzleProgress)
    : threeProgressAbove && reviewRunning ? filePercent : undefined;
  const frameProgress = useReviewProgress({
    reviewId: fileReviewId, running: reviewRunning, complete: reviewSolved, measuredPercent: framePercent,
    duration: view ? view.solveEnd - view.solveStart : 0,
    label: analysisLabel,
    runnerSrc: reviewRunnerSrc,
    readFrameFraction: () => view?.videoInputComplete ? 1 : filePercent / 100,
  });
  // Only the visible movie owns the ring. Tracking temporarily replaces the player with a cropped frame.
  const frameDecoration = trackingPreview ? undefined : frameProgress ??
    (!pageProgress && !multi && modelLoadingLabel && !submissionFile &&
      <VideoFrameProgressRing progress={downloadProgress ?? 0} label={modelLoadingLabel} />);
  const previewSize = view?.videoSize;
  const displayPreviewSize = previewSize && fileSelected ? transformVideoDimensions(previewSize.width, previewSize.height, imageTransform) : previewSize;
  const liveAspect = cameraSize?.stream === stream ? cameraSize?.aspect : undefined;
  // Recording hands the picture from <video> to the detector canvas. During
  // the first frame's inference, retain the dimensions measured on this stream.
  const cameraAspect = view?.sourceKind === 'camera' ? liveAspect : undefined;
  const sourceAspect = view?.cropPreview ? view.cropPreview.width / view.cropPreview.height
    : (showCamera ? cameraAspect : view?.presentedAspect) ?? cameraAspect ?? (displayPreviewSize && displayPreviewSize.width / displayPreviewSize.height);
  const frameAspect = sourceAspect ?? (!detector ? 4 / 3 : undefined);
  const liveClip = liveMovie && recordingPhase === 'complete' ? view?.cameraRecordingReplay : undefined;
  const liveTimelines = useMemo(() => liveClip && liveTake && replayTimelines(liveClip, liveTake),
    [liveClip, liveTake]);
  const [liveOpening, setLiveOpening] = useState<{file: File; inferredScramble?: string}>();
  const resolveLiveOpening = useCallback((verified: boolean, inferredScramble?: string) => {
    if (!liveMovie || !verified || !inferredScramble) { setLiveOpening(undefined); return; }
    setLiveOpening(previous => previous?.file === liveMovie && previous.inferredScramble === inferredScramble
      ? previous : {file: liveMovie, inferredScramble});
  }, [liveMovie]);
  let recordingNotation: ReactNode;
  if (finishedTake) {
    if (liveClip && liveTimelines && liveTake?.result && liveTake.config) {
      const config = liveTake.config;
      recordingNotation = <TimerSolution solutionOnly reviewEvent={threeEvent} onAnalysisResolved={resolveLiveOpening} onReviewComplete={timerSource?.onReviewComplete} shareHost={timerSource?.shareHost} scramble={config.scramble} steps={liveTake.result.steps}
        inferredScramble={!!liveTake.result.inferred_scramble} measured={liveTimelines.measured} shareMovie={{ file: finishedTake, transform: finishedTake === view?.sourceFile ? view?.sourceTransform : undefined, wireframes: () => workspace?.shareWireframes(finishedTake), origin: liveClip.start, frames: liveTimelines.projected }} fps={config.source_fps ?? 30} clockFps={liveClip.clockFps}
        start={liveClip.start} end={liveClip.end} position={liveClip.start + playbackTime}
        onSeek={time => { if (originalPlayer.current) originalPlayer.current.currentTime = time - liveClip.start; }} />;
    } else if (analysis) {
      // The projected cube owns the full frame-count notation and editing tools.
      recordingNotation = null;
    } else if (reviewing || mediaError || view?.searchError || view?.status === 'error' || recordingPhase === 'error') {
      const canRetry = workspace && (reviewing && timerFile || liveMovie && timerSource?.onSelectFile);
      const hasScramble = !!view?.initialScramble.trim();
      recordingNotation = <>
        {view && (reviewing || recordingPhase === 'error') ? <ReviewFailure key={fileReviewId}
          view={reviewing ? view : { ...view, searchResult: liveTake?.result, searchError: view.cameraRecordingError ?? '' }}
          lastMoveTime={lastMoveTime} playback={{ movie: originalPlayer, origin: reviewing ? 0 : liveTake?.config?.source_origin_seconds }}
          position={playbackTime} playing={moviePlaying} />
          : <span role="status">{t('未能完成复盘', 'Reconstruction incomplete')}</span>}
        {canRetry && <div className="video-recon-actions">
          {hasScramble && <span>{t('请确认当前打乱与视频一致。', 'Check that the current scramble matches the video.')}</span>}
          <button type="button" className="btn-secondary" onClick={() => {
            if (liveMovie && timerSource?.onSelectFile) { timerSource.onSelectFile(liveMovie); return; }
            workspace.setScramble('');
            void workspace.editSolveRange();
          }}>{hasScramble && !liveMovie ? t('清除打乱并调整区间', 'Clear scramble and adjust range')
            : t('调整区间', 'Adjust range')}</button>
        </div>}
      </>;
    } else {
      const saved = liveTake ?? timerSource?.recorded?.live;
      // Keep the live take visible while the file pass verifies it from frame zero.
      const keepLiveTake = saved?.result?.steps.some(step => step.state_moves.length);
      recordingNotation = <>
        <LoadingIndicator>{t('生成复盘...', 'Generating reconstruction...')}</LoadingIndicator>
        <LiveVideoNotation scramble={(keepLiveTake ? saved?.config?.scramble : liveResult?.scramble) ?? timerScramble ?? ''}
          steps={(keepLiveTake ? saved?.result?.steps : liveResult?.steps) ?? NO_MOVES} frame={Infinity}
          fps={(keepLiveTake ? saved?.config?.fps : view?.clockFps) ?? 30}
          start={(keepLiveTake ? saved?.config?.requested_start_seconds : view?.solveStart) ?? 0} />
      </>;
    }
  } else if (viewfinder && view && (liveCapture || view.timerReady || nativeFormat)) {
    recordingNotation = <LiveVideoNotation key={view.cameraRecordingAttempt} scramble={liveTake?.config?.scramble ?? timerScramble ?? ''}
      recording={{ fileOnly: view.cameraRecordFileOnly, error: view.cameraRecordingError }} steps={liveTake?.result?.steps ?? NO_MOVES}
      frame={Infinity} fps={liveTake?.config?.fps ?? view.clockFps} start={liveTake?.config?.requested_start_seconds ?? 0} />;
  }
  const handFile = originalFile ?? (view?.sourceKind === 'video' ? view.sourceFile : undefined);
  const handToggle = !multi && workspace && view && handFile && !view.cropPreview &&
    <HandSkeletonToggle status={view.handStatus} onChange={enabled => workspace.setShowHands(handFile, enabled)} />;
  const movieTransform = originalFile && originalFile === view?.sourceFile ? view?.sourceTransform : undefined;
  const moviePlayer = originalFile && <TimerMoviePlayer file={originalFile} workspace={workspace} playerRef={originalPlayer}
          transform={movieTransform} videoAspect={previewSize ? previewSize.width / previewSize.height : undefined}
          onPosition={setPlaybackTime} onPlayingChange={setMoviePlaying} start={timerSource?.recorded || liveMovie ? 0 : view?.solveStart ?? 0}
          end={timerSource?.recorded || liveMovie ? undefined : view?.solveEnd} />;
  const comparisonFile = timerFile ?? finishedTake;
  const takeWindow = comparisonFile && recordingWindows.get(comparisonFile);
  const compareStart = takeWindow ? takeWindow.start + (timerFileStarted ? view.solveStart * 1000 : 0) : undefined;
  const compareEnd = takeWindow ? Math.min(takeWindow.end, timerFileStarted && view.solveEnd > 0
    ? takeWindow.start + view.solveEnd * 1000 : takeWindow.end) : undefined;
  const inferredScramble = timerFileStarted
    ? notationVerdict?.id === fileReviewId && notationVerdict?.verified ? notationVerdict.inferredScramble : undefined
    : liveOpening?.file === comparisonFile ? liveOpening?.inferredScramble : undefined;
  const notifyWindow = timerSource?.onComparisonWindow;
  useEffect(() => {
    notifyWindow?.(compareStart !== undefined && compareEnd !== undefined ? { start: compareStart, end: compareEnd, inferredScramble } : undefined);
    return () => notifyWindow?.(undefined);
  }, [compareStart, compareEnd, inferredScramble, notifyWindow]);
  const movieTimeline = view?.projectedTimeline.length ? view.projectedTimeline : measured ?? [];
  const movieFrame = Math.round(playbackTime * (view?.clockFps ?? 30));
  const picker = {
    event: videoEvent, locked: !!reviewingExisting || !!submitReview || timerBusy || !!view?.recordingReview || !workspace,
    onSelect: (event: VideoEvent) => {
      if (localVideo?.started && event !== videoEvent) onEditRange?.();
      onEventChange?.(event);
    },
    ftoNotation: view?.ftoNotation,
    onFtoNotation: fileReviewId === undefined ? workspace?.setFtoNotation : undefined,
    hint: !showResults && !view?.cropPreview && !timerBusy,
  };
  const sourceSettings = reviewing && workspace && <>
    {(!multi || !!view.activeMultiResult?.diagnostics?.track.length) &&
      <BoolToggle label={t('显示网格', 'Show grid')} value={view.showWireframe} onChange={workspace.setShowWireframe} />}
    {usesCubeReplay(view.multiResult) && !!view.multiResult?.diagnostics?.followCrops?.length &&
      <BoolToggle label={t('显示原画', 'Show full frame')} value={!view.followFour} onChange={original => {
        viewport.reset();
        workspace.setFourFollow(!original);
      }} />}
  </>;
  const eventPicker = toolReview && <VideoEventPicker {...picker} actionsRef={reviewing ? setEventActions : undefined} />;
  const actionsByEvent = standalone && reviewing && !finishedTake && !processingFile;
  const eventTools = actionsByEvent ? <div className="video-recon-actions">
    {eventPicker}
    {restartButton}
  </div> : eventPicker;
  const reviewSummary = showCompletion && <div className="video-review-summary">
    {eventTools}
    <ReviewCompletion result={completedPuzzle} />
  </div>;
  const showEmptyStage = !localVideo && !waitingForPreview && !viewfinder && !submitReview && (!timerFile || mediaError)
    && (!view || view.sourceKind === 'none' || view.sourceKind === 'camera' && !cameraConnected);
  const chooseFromStage = reviewingExisting && detector && showEmptyStage && !!workspace;
  const recordedFile = standalone && detector && view?.sourceFile && recordingWindows.has(view.sourceFile) ? view.sourceFile : undefined;
  const recovery = !multi && !timerSource && !submitReview && !filming && view && workspace &&
    <ReviewRecoveryOptions scramble={view.initialScramble} enabled={view.skipFailedSpans} onChange={workspace.setSkipFailedSpans} />;
  return <>
    {FileSetup && localVideo && workspace && view &&
      <FileSetup active={selectingVideo} file={localVideo.file} initial={localVideo.initial} onReplace={openMedia}
        reviewingExisting={reviewingExisting} solveSeconds={trial?.seconds} picker={picker} scramble={view.initialScramble} onScrambleChange={reviewingExisting ? undefined : workspace.setScramble}
        onRecord={reviewingExisting ? undefined : () => onModeChange?.('record')} onClose={() => setLocalVideo(undefined)}
        onBegin={input => {
          setLocalVideo({ ...localVideo, started: true });
          void workspace.openLocalReview({ ...input, scramble: view.initialScramble, autoStart: true });
        }}>
        {recovery}
      </FileSetup>}
  <section className="video-recon-page" hidden={!mode || selectingVideo || (reviewingExisting && (!trial || !workspace || !view?.initialScramble))}
    data-review-results={finishedTake || processingFile ? '' : undefined} data-viewfinder={viewfinder ? '' : undefined}
    data-video-event={standalone || submitReview ? videoEvent : undefined}
    data-puzzle-running={puzzleProgress ? '' : undefined}
    data-live-review={viewfinder ? '' : undefined}
    style={viewfinder ? { '--camera-aspect': frameAspect } as CSSProperties : undefined}
    onKeyDown={submissionFile && !finishedTake ? event => workspace?.reviewKeydown(event.nativeEvent) : undefined}>
    <div className="video-review-header" data-running={cancelRunning ? '' : undefined}>
      {standalone && detector && workspace && (reviewingExisting ? trial?.origin : <AdminRunCapture workspace={workspace} />)}
      {threeProgressAbove && (modelLoadingLabel || reviewRunning) && <div className="video-review-running">
        <VideoReconProgress label={modelLoadingLabel ?? analysisLabel} onFrame
          value={modelLoadingLabel ? modelLoadingProgress : framePercent} />
      </div>}
      {puzzleProgress && <div className="video-review-running">
        <PuzzleProgress event={videoEvent} progress={puzzleProgress} startedAt={view?.reviewStartedAt} showPreview={false} />
      </div>}
      {cancelRunning && <button type="button" className="btn-secondary" onClick={cancelRunning}>
        {t('取消', 'Cancel')}
      </button>}
      {reviewingExisting && reviewSummary}
    </div>
    {LocalReviewSet && standalone && !localVideo && reviewCubeEvent(videoEvent) && workspace &&
      <LocalReviewSet key={videoEvent} event={videoEvent} workspace={workspace} active={mode === 'detector'}
        source={view?.sourceFile} result={view?.multiResult} onWaiting={setWaitingForPreview} />}
    {!reviewingExisting && reviewSummary}
    {finishedTake && takeWindow && (timerSource?.cubeComparison || notifyWindow) && <h3>{t('视频复盘结果', 'Video reconstruction')}</h3>}
    {finishedTake && <ReviewResultPanels movie={moviePlayer} frameProgress={frameProgress} movieAspect={frameAspect} actions={<>
      {handToggle}
      {(timerSource?.recorded || liveMovie) && <SaveRecordingButton file={finishedTake} />}
      {reviewing && <>
      {replaceButton}
      {restartButton}
      </>}
    </>}>
      {view && analysis ? <ProjectedCube engine={cubeEngine} onEngineChange={setCubeEngine}
        pose={projectedCubeAtFrame(movieTimeline, movieFrame)} sourceTimestamp={playbackTime}
        reviewPlayback={{ playing: moviePlaying, readTime: readMovieTime }}
        solved={view.cubeSolved} steps={searchSteps} timeline={movieTimeline} sourceFrame={movieFrame}
        sourceFps={view.sourceFps} clockFps={view.clockFps} playbackSpeed={originalPlayer.current?.playbackRate ?? 1}
        analysis={{ ...analysis, onReviewComplete: timerSource?.onReviewComplete, shareHost: timerSource?.shareHost, shareMovie: { file: finishedTake, transform: movieTransform, wireframes: () => workspace?.shareWireframes(finishedTake), origin: 0, frames: movieTimeline }, position: playbackTime, onSeek: timestamp => {
          if (originalPlayer.current) originalPlayer.current.currentTime = timestamp;
        } }} /> : <aside className="video-recon-result-notation" aria-label={t('复盘结果', 'Reconstruction')}>{recordingNotation}</aside>}
    </ReviewResultPanels>}
    <ReviewWorkspaceLayout hidden={waitingForPreview || !!finishedTake || !!(timerSource && hasReplay && !viewfinder)} results={!splitRecording && showResults}
      className={splitRecording ? 'video-recon-camera-layout' : !detector ? onWorkspace || timerSource ? 'video-recon-camera-layout' : 'video-recon-columns video-recon-camera-layout' : embeddedClip ? 'video-recon-columns' : undefined}>
      <section className={filming && !timerSource ? 'video-recon-source-panel video-recon-panel' : 'video-recon-source-panel'}
        data-site-surface={filming && !timerSource ? 'panel' : undefined}
        data-timer-trimming={timerSource && detector && view?.trimming ? '' : undefined} data-timer-camera-connected={activeMode === 'timer' && cameraConnected ? '' : undefined}
        aria-label={detector ? detectorLabel : filming ? filmingLabel : timerLabel}>
        {!showCompletion && !cancelRunning && (fileSelected || filming) && eventTools}
        {!multi && eventActions && sourceSettings && <VideoViewSettings host={eventActions}>{sourceSettings}</VideoViewSettings>}
        {detector && view?.sourceKind === 'image' && <span className="video-recon-file-name" dir="auto">{view.sourceName}</span>}
        {!finishedTake && moviePlayer}
        <VideoStatsStage hidden={!!originalFile || !!timerSource && filming && view?.sourceKind === 'none' && !!(mediaError || view.cameraRecordingFile)}
          reviewRunning={!!frameProgress && !trackingPreview && !finishedTake} frameDecoration={viewfinder || finishedTake ? undefined : frameDecoration}
          frameAspect={embeddedClip && !frameProgress && !view?.cropPreview ? undefined : frameAspect}
          className="video-recon-stage" settingsAvailable={reviewing} settingsSlotRef={captions ? setPlayerMenu : undefined}
          fileName={detector ? submissionFile?.name ?? (view?.sourceKind === 'video' ? view.sourceName : undefined) : undefined}
          playback={!finishedTake && reviewing && workspace && (!multi || view.reviewLength > 0) ? {
            filmstrip: <VideoSourceFilmstrip source={view.sourceFile} start={view.solveStart} end={view.solveEnd}
              thumbnails={view.solveStart === 0 && view.solveEnd === view.duration ? view.thumbnails : undefined} />,
            playing: view.running, speed: view.playbackSpeed, end: view.solveEnd, position: view.presentedTimestamp,
            index: view.currentReviewIndex, length: view.reviewLength, onPlay: () => void workspace.togglePlayback(),
            onSpeed: workspace.changePlaybackSpeed, onSeekIndex: workspace.seekReviewIndex, onStep: workspace.stepReview,
          } : undefined}
          stats={view?.multiResult ? <PuzzleReviewStats result={view.multiResult} /> :
            speedsolve && !finishedTake && workspace && reviewing && <TpsGraph compact steps={searchSteps}
            fps={view.clockFps} start={view.solveStart} end={view.solveEnd} cursor={resultTime} complete={view.cubeSolved}
            onSeek={timestamp => void workspace.requestReview(timestamp)} />}
          data-file-picker={chooseFromStage || undefined}
          onClick={chooseFromStage ? event => {
            if ((event.target as Element).closest('button, a, input, select, label, [role="button"]')) return;
            fileInput.current?.click();
          } : undefined}
          data-dragging={dragOver} onDragOver={event => {
            if (!detector || submitReview) return;
            event.preventDefault();
            setDragOver(true);
          }} onDragLeave={() => setDragOver(false)} onDrop={event => {
            if (!detector) return;
            event.preventDefault();
            if (submitReview) return;
            setDragOver(false);
            openMedia(event.dataTransfer.files[0]);
          }}>
          <div ref={viewportRef} className="video-recon-source-viewport"
            hidden={!!timerSource && filming || !view || !!view.cropPreview || (view.sourceKind === 'none' && !view.presentedAspect) || view.showCameraPreview} data-camera-overlay={liveRecordingCamera || undefined} data-zoomed={viewport.zoomed}
            style={viewport.style} {...viewport.interaction}>
            <canvas ref={stage} hidden={!!view?.cropPreview}
              aria-label={t('检测后的源画面', 'Processed source frame')} />

          </div>
          {workspace && view?.cropPreview && <div className="video-recon-crop-frame">
            {/* eslint-disable-next-line @next/next/no-img-element -- Browser-generated frame. */}
            <img src={view.cropPreview.url} alt={t('待裁切的画面', 'Frame to crop')} draggable={false} />
            <VideoCropSelection onCancel={workspace.closeCrop} onSelect={bounds => void workspace.applyCrop(mapTransformedCropToSource(bounds, imageTransform))} />
          </div>}
          <video ref={cameraPreview} hidden={!showCamera} data-camera-zoom={canZoomCamera && (digitalZoomAvailable || hardwareZoom) ? '' : undefined}
            muted autoPlay playsInline aria-label={t('摄像头预览', 'Camera preview')} />
          <canvas ref={cameraZoomPreview} className="camera-zoom-preview" data-camera-zoom="" data-visible={showDigitalZoom || undefined} aria-hidden />
          {followCube && <canvas ref={fourPreview} className="four-camera-guide" aria-hidden />}
          {showCamera && cameraTrack && !simulatedCamera && !nativeCapturing &&
            <CameraFocus key={cameraTrack.id} track={cameraTrack} preview={cameraPreview} canvas={cameraZoomPreview} zoom={digitalZoom ?? 1} />}
          <canvas ref={lensCover} className="camera-lens-cover" data-visible={switchingLens || undefined} aria-hidden />
          {!multi && !splitRecording && <VideoReconResultPet result={reaction} />}
          {(submissionFile || localVideo?.started) && !fileSelected && !mediaError && <div role="status">
            <LoadingIndicator>{t('正在读取视频', 'Reading video')}</LoadingIndicator>
          </div>}
          {showEmptyStage && <div className="video-recon-empty">
            {detector ? <>
              {eventPicker || <Film size={34} strokeWidth={1.5} aria-hidden />}
              <div className="video-recon-actions">
                <button type="button" className="btn-primary" disabled={!workspace} onClick={() => fileInput.current?.click()}>
                  <Upload size={17} aria-hidden />{t('上传视频', 'Upload video')}
                </button>
                {switchSourceActions}
                {recordedFile && <SaveRecordingButton file={recordedFile} />}
              </div>
            </> : filming ? <Camera size={34} strokeWidth={1.5} aria-hidden />
            : <button type="button" className="btn-primary" disabled={!workspace || view?.cameraConnecting || timerBusy || !!view?.recordingReview}
              onClick={simulatedCamera?.pick ?? (() => void workspace?.camera())}>
              <Camera size={18} aria-hidden />{view?.cameraConnecting ? t('正在连接…', 'Connecting…')
                : simulatedCamera ? t('重新选择视频', 'Choose another video') : t('连接摄像头', 'Connect camera')}
            </button>}
          </div>}
        </VideoStatsStage>
        {!finishedTake && !nativeCapturing && !detector && (filming || cameraConnected || onModeChange) && <div className="video-recon-actions">
          {filming ? <CameraRecordingAction onRecord={nativeFormat ? startNativeRecording : recordCamera} nativeRecording={!!nativeFormat}
            modelLoadingLabel={modelLoadingLabel} changingQuality={changingQuality} viewfinder={viewfinder} connected={cameraConnected} view={view} workspace={workspace} />
            : cameraConnected && workspace && <CameraDisconnectButton
              textOnly={activeMode === 'timer'} disabled={timerBusy || view.cameraSwitchLocked || timedCameraControls?.locked || !!view.recordingReview}
              onDisconnect={simulatedCamera?.disconnect ?? timedCameraControls?.close ?? workspace.stopSource} />}
          {filming && cameraConnected && !simulatedCamera && cameraTrack && <CameraRecordingFormat
            key={cameraTrack.id} track={cameraTrack} preview={cameraPreview} digitalZoom={digitalZoom} onDigitalZoom={value => setCameraZoom({ track: cameraTrack, value })}
            changeLens={changeLens} zoomOnly={liveCapture} disabled={switchingLens || changingQuality || recordingPhase === 'finalizing' || (!liveCapture && (timerBusy || view.cameraSwitchLocked))}
            nativeFormat={nativeFormat} onNativeFormat={timerSource ? setNativeFormat : undefined}
            onChanging={setChangingQuality} />}
          {!liveCapture && cameraConnected && !simulatedCamera && workspace && view?.stream && <CameraSelector changeLens={changeLens} viewfinder={viewfinder} stream={view.stream}
            onSystemCamera={filming && (timerSource || standalone) && /iPhone|iPad|Macintosh.*Mobile/.test(navigator.userAgent) ? () => nativeRecorder.current?.click() : undefined}
            workspace={workspace} disabled={changingQuality || view.cameraConnecting || timerBusy || view.cameraSwitchLocked || !!timedCameraControls?.locked} />}
          {!liveCapture && filming && !nativeFormat && timerSource?.onTimedCapture && cameraConnected && view?.timerReady && !view.cameraRecordFileOnly &&
            <button type="button" className="btn-secondary camera-timed-capture" disabled={timerBusy || view.cameraSwitchLocked}
              onClick={() => {
                const id = view.stream?.getVideoTracks()[0]?.getSettings().deviceId;
                workspace?.stopSource();
                timerSource.onTimedCapture?.(id);
              }}><Timer size={16} aria-hidden />{t('同步计时', 'Sync with timer')}</button>}
          {filming && (timerSource || standalone) && mediaError && !cameraConnected &&
            <button type="button" className="btn-secondary video-recon-system-camera" onClick={() => nativeRecorder.current?.click()}>
              <Video size={16} aria-hidden />{t('用系统相机录制', 'Record with device camera')}
            </button>}
          {viewfinder && view?.cameraRecordingFile && recordingPhase !== 'recording' && workspace &&
            <CameraDisconnectButton disabled={timerBusy} onDisconnect={workspace.stopSource} />}
          {!liveCapture && timerSource?.captureOptions}
          {!viewfinder && switchSourceActions}
          {viewfinder && recordingPhase === 'recording' && <CameraRecordingClock />}
        </div>}
        {!cancelRunning && !finishedTake && !processingFile && detector && workspace && view && view.sourceKind !== 'none' &&
          (!submitReview || showImageTools || viewport.zoomed || (!captions && restartButton) || switchSourceActions) && <div className="video-recon-actions">
          {!actionsByEvent && !submitReview && replaceButton}
          {recordedFile && <SaveRecordingButton file={recordedFile} />}
          {showImageTools && <VideoImageTools showCropLabels={view.trimming} transform={imageTransform} onTransform={workspace.setTransform} cropping={!!view.cropPreview}
            cropDisabled={view.cropLocked || view.cropLoading} onCrop={() => {
              if (view.cropPreview) workspace.closeCrop();
              else {
                viewport.reset();
                void workspace.editCrop();
              }
            }} onResetCrop={view.sourceCrop && (view.trimming || view.cropPreview) ? () => void workspace.applyCrop(undefined) : undefined} />}
          {viewport.zoomed && <Tooltip content={fitFrameLabel}>{tip =>
            <button {...tip} type="button" className="video-image-tool" aria-label={fitFrameLabel} onClick={resetViewport}>
              <Maximize size={16} aria-hidden />
            </button>}</Tooltip>}
          {(!captions || !reviewing) && handToggle}
          {!multi && showResults && !submitReview && !timerSource && <ReviewDetails key={fileReviewId} view={view}
            notation={notationVerdict?.id === fileReviewId ? notationVerdict?.notation : undefined}
            elapsed={elapsed?.id === fileReviewId ? elapsed : undefined} onSeek={workspace.requestReview} />}
          {!actionsByEvent && !captions && restartButton}
          {switchSourceActions}
        </div>}
        {detector && view?.trimming && !view.cropPreview && !onEditRange && recovery}
        {(!onEditRange || editingSegment) && !finishedTake && workspace && view?.trimming && (!filming || view.recordingReview === 'range') && <SolveRange view={view} workspace={workspace}
          showScramble={(!submitReview || editingSegment) && !timerSource} timerScramble={detector && !timerSource?.recorded ? timerSource?.availableScramble ?? timerScramble : undefined} onBegin={beginReconstruction} />}
        {execution && workspace && <div className="video-blind-execution">
          <div className="video-recon-actions">
            <button type="button" className="btn-secondary" onClick={() => void workspace.requestReview(execution.start_ms / 1000)}>
              {t('自动选取的起点', 'Detected start')} {timecode(execution.start_ms / 1000)}
            </button>
            <button type="button" className="btn-secondary" onClick={() => void workspace.requestReview(execution.onset_ms / 1000)}>
              {t('开始连续转动', 'Continuous turns')} {timecode(execution.onset_ms / 1000)}
            </button>
          </div>
          <p className="video-recon-muted">
            {execution.inferred_from_memory && t('已根据记忆阶段的画面推测初始状态。', 'The opening state was inferred from the memorization phase. ')}
            {t('点击时间可查看原片。起点不准时，选择“重试”手动调整区间。', 'Select a time to check the video. Use Retry to adjust the range manually.')}
          </p>
        </div>}
        {detector && multiBlind.summary}
        {nativeError && <p role="alert">{nativeError}</p>}
        {!finishedTake && mediaError && !(reviewing && view.searchError === mediaError) && <div className="video-recon-error" role="alert">
          <strong>{!detector && !cameraConnected
            ? t('无法使用摄像头。请检查相机权限，或选择已有视频。', 'Camera unavailable. Check camera permission or choose an existing video.')
            : multi && view?.sourceFile?.type.startsWith('image/')
              ? t('此项目需要一段视频。', 'Choose a video for this event.')
              : t('无法处理当前画面。', 'Could not process the current source.')}</strong>
          <details><MoreToggle as="summary">{t('技术详情', 'Technical details')}</MoreToggle>{mediaError}</details>
          {standalone && view?.sourceKind === 'none' && view.sourceFile && !view.sourceFile.type.startsWith('image/') && <button type="button" className="btn-secondary"
            onClick={() => saveReviewLog(videoEvent, {
              status: 'failed', issue: 'decode', puzzle: videoPuzzle(videoEvent), inputScramble: view.initialScramble.trim(),
              ...(videoEvent === 'fto' && { inputNotation: view.ftoNotation }),
              frames: 0, moves: [], transform: view.sourceTransform, crop: view.sourceCrop,
            })}>
            {t('保存复盘日志', 'Save reconstruction log')}
          </button>}
        </div>}
        {!finishedTake && workspace && view?.status === 'error' && <div className="video-recon-error" role="alert">
          <strong>{t('无法初始化检测器。', 'Could not initialize the detector.')}</strong>
          <p>{t('请检查模型资源是否可以加载，然后重试。', 'Check that the model files can be loaded, then try again.')}</p>
          <details><MoreToggle as="summary">{t('技术详情', 'Technical details')}</MoreToggle>{view.error}</details>
          <button type="button" className="btn-secondary" onClick={() => void workspace.loadModel()}>{t('重新加载检测器', 'Reload detector')}</button>
        </div>}
      </section>
      {trackingPreview &&
        <CubeProgressPreview order={Number(videoEvent[0])} sample={trackingPreview} frameDecoration={frameProgress} />}
      {!finishedTake && splitRecording && <aside className="timer-live-review" aria-label={t('实时复盘', 'Live reconstruction')}>
        {recordingNotation}
      </aside>}
      {multi && showResults && view && workspace && <PuzzleReviewPanel key={`review-${fileReviewId}`} view={view} workspace={workspace}
        statusAbove={puzzleProgress ? 'running' : showCompletion ? 'solved' : undefined}
        onDraftReady={submitReview ? onDraftReady : undefined} onEditRange={onEditRange} actions={captionActions} />}
      {multi && reviewing && workspace && view.activeMultiResult &&
        (view.activeMultiResult.status === 'matched' || view.activeMultiResult.status === 'inferred' ||
          view.activeMultiResult.status === 'partial' && view.activeMultiResult.segment) &&
        <PuzzlePlayback key={`playback-${fileReviewId}-${view.multiSegmentIndex}`} result={view.activeMultiResult} position={view.presentedTimestamp} replayIndex={view.replayMoveIndex}
          settingsHost={eventActions} sourceSettings={sourceSettings} setGrid={workspace.setReplayGrid}
          playing={view.running} readTime={workspace.readReviewPlaybackTime} />}
      {!multi && !finishedTake && showResults && view && <ProjectedCube engine={cubeEngine} onEngineChange={setCubeEngine} solidFoundation={solidFoundation} live={pendingResult} liveScramble={liveResult?.scramble} solveStart={view.solveStart}
        pose={pendingResult ? liveResult?.cube?.pose : view.coloredProjection} sourceTimestamp={resultTime}
        reviewPlayback={reviewing && workspace ? { playing: view.running, readTime: workspace.readReviewPlaybackTime } : undefined}
        solved={view.cubeSolved} steps={shownSteps}
        timeline={view.projectedTimeline}
        sourceFrame={liveResult?.cube?.frame ?? Math.round(resultTime * view.clockFps)}
        sourceFps={view.sourceFps} clockFps={view.clockFps} playbackSpeed={view.running ? view.playbackSpeed : 1}
        analysis={analysis && { ...analysis, onReviewComplete: multiBlind.onReviewComplete, shareMovie: view.sourceFile ? { file: view.sourceFile, transform: view.sourceTransform, wireframes: () => workspace?.shareWireframes(view.sourceFile!), origin: 0, frames: view.projectedTimeline } : undefined }}>
        {reviewing && workspace && (!view.cubeSolved || submissionFile && !hasMoves) &&
          <ReviewFailure key={fileReviewId} view={view} lastMoveTime={lastMoveTime} playback={{ workspace }}
            position={view.presentedTimestamp} playing={view.running} />}
        {captionActions}
      </ProjectedCube>}
      {!finishedTake && filming && !viewfinder && workspace && view && <CameraRecordingControls
        phase={view.cameraRecordingPhase} fileOnly={view.cameraRecordFileOnly} scramble={view.initialScramble}
        onScrambleChange={timerSource ? undefined : workspace.setScramble}
        review={view.recordingReview} onReview={workspace.reviewCameraRecording}
        onEditRecordedFile={standalone ? workspace.editRecordedFile : undefined}
        preparingReviewLog={standalone && recordingPhase === 'complete' && hasReplay && !!liveTake?.config?.scramble &&
          !!liveTake.result?.steps.some(step => step.state_moves.length) && notationVerdict?.id !== view.cameraRecordingAttempt}
        onSaveReviewLog={standalone && !multi ? () => saveRecordingLog(view,
          notationVerdict && notationVerdict.id === view.cameraRecordingAttempt ? notationVerdict.notation : undefined) : undefined}
        recordedFile={view.cameraRecordingFile} searchError={view.cameraRecordingError}
        inferenceFailure={view.cameraRecordingResult?.result?.inference_failure}
        recognizedMoves={view.cameraRecordingResult?.moves?.length} trackedFrames={view.cameraRecordingResult?.frames} />}
    </ReviewWorkspaceLayout>
    {!cancelRunning && onEditRange && !editingSegment && !reviewing && !view?.multiProgress && <div className="video-recon-actions">
      <button type="button" className="btn-secondary" onClick={onEditRange}>
        {mediaError || view?.status === 'error' ? t('调整区间', 'Adjust range') : t('取消复盘', 'Cancel reconstruction')}
      </button>
    </div>}
    {!finishedTake && captions && workspace && view && captions({ workspace, view, cubeEngine, solidFoundation, setSolidFoundation, previewDraft: reviewing ? previewDraft : undefined, verifiedDraft: reviewing ? verifiedDraft : undefined, settings: captionSettings, playerMenu,
      overlay: fileSelected && !view.cropPreview && (reviewing || view.trimming) ? viewportRef.current : null })}
    {!finishedTake && filming && !viewfinder && hasReplay && view?.cameraRecordingReplay && view.cameraRecordingResult
      && <TimerReplay key={view.cameraRecordingReplay.id} clip={view.cameraRecordingReplay} reviewEvent={threeEvent}
        onAnalysisResolved={standalone ? onAnalysisResolved : undefined}
        reconstruction={view.cameraRecordingResult} onPosition={ignoreReplayPosition} tailSeconds={0}
        sourceFile={timerSource || view.cameraRecordingRecovered || view.cameraRecordingHasMovieFrames ? view.cameraRecordingFile : undefined}
        fileOrigin={timerSource && !view.cameraRecordingRecovered ? view.cameraRecordingReplay.start : 0}
        timerReview={timerSource && { scramble: timerSource.scramble, onRetry: () => workspace?.reviewRecordedFile(crypto.randomUUID(), view.cameraRecordingFile!) }} />}
    {timerSource?.cubeComparison && compareStart !== undefined && compareEnd !== undefined &&
      <ReviewCubeResult comparison={timerSource.cubeComparison} start={compareStart} end={compareEnd} inferredScramble={inferredScramble} scramble={timerSource.comparisonScramble ?? timerSource.scramble} t={t} />}
    {filming && (timerSource || standalone) && <input ref={nativeRecorder} type="file" accept="video/*" capture="environment" hidden
      onChange={event => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (file) workspace?.reviewRecordedFile(crypto.randomUUID(), file);
      }} />}
    {!submitReview && <input ref={fileInput} type="file" accept={multi ? 'video/*' : 'image/*,video/*'} aria-label={multi ? t('视频', 'Video') : t('视频或图片', 'Video or image')} hidden
      onChange={event => {
        openMedia(event.currentTarget.files?.[0]);
        event.currentTarget.value = '';
      }} />}
  </section>
  </>;
}
