import { inlineReviewVideoProps } from '@cuberoot/timer-ui/video/movie-player';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useT } from '@/hooks/useT';
import { buildColorTimeline } from '@/lib/video-recon/engine/cube-colors';
import { TIMER_TAIL_SECONDS, type TimerReconstructionResult } from '@/lib/video-recon/engine/cube-timer';
import { frameArrow, reviewIndex, steppedTimestamp } from '@/lib/video-recon/engine/frame-review';
import type { PlaybackSpeed } from '@/lib/video-recon/engine/playback-timing';
import { buildCubeReplayTimelines, projectedCubeAtFrame } from '@/lib/video-recon/engine/projected-cube';
import { poseIsFlagged, projectedWireframe } from '@/lib/video-recon/engine/reconstruction-view';
import { timerReplayFrameId, type TimerReplay as ReplayClip } from '@/lib/video-recon/engine/timer-replay';
import { timecode } from '@/lib/video-recon/engine/solve-range';
import { ProjectedCube, useVideoCubeEngine } from './ProjectedCube';
import { ReviewControls } from './ReviewControls';

import { VideoStatsStage } from './VideoStatsStage';
import { VideoReviewCaptions } from './VideoReviewCaptions';
import type { VerifiedVideoDraft, VideoSolveAnalysisProps } from './VideoSolveAnalysis';
import type { VideoReviewSurface } from './VideoReconClient';
import type { SourceCrop } from '@/lib/video-recon/engine/source-crop';
import { VideoSourceFilmstrip } from '@/components/video/VideoSourceFilmstrip';

export type ReplaySeek = { timestamp: number; revision: number };

export function replayTimelines(clip: ReplayClip, reconstruction: TimerReconstructionResult) {
  const steps = reconstruction.result?.steps ?? [];
  try {
    const colors = buildColorTimeline(reconstruction.config?.scramble ?? '', steps);
    return buildCubeReplayTimelines(clip.frames, colors, {
      fps: clip.clockFps, solved: reconstruction.status === 'solved', steps,
      turningStartFrame: reconstruction.config?.turning_start_frame,
    });
  } catch { return { measured: [], projected: [] }; }
}

export function TimerReplay({ clip, reconstruction, disabled, seekRequest, onPosition, sourceFile, sourceOnly, timerReview, reviewEvent, onAnalysisResolved, fileOrigin = 0, tailSeconds = TIMER_TAIL_SECONDS }: {
  reviewEvent?: VideoSolveAnalysisProps['reviewEvent'];
  onAnalysisResolved?: VideoSolveAnalysisProps['onAnalysisResolved'];
  clip: ReplayClip;
  reconstruction: TimerReconstructionResult;
  disabled?: boolean;
  seekRequest?: ReplaySeek;
  onPosition: (position: number) => void;
  tailSeconds?: number;
  sourceFile?: File;
  fileOrigin?: number;
  timerReview?: { scramble: string; onRetry: () => void };
  sourceOnly?: boolean;
}) {
  const t = useT();
  const [cubeEngine, setCubeEngine] = useVideoCubeEngine();
  const canvas = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [settings, setSettings] = useState<HTMLDivElement | null>(null);
  const [playerMenu, setPlayerMenu] = useState<HTMLDivElement | null>(null);
  const [overlay, setOverlay] = useState<HTMLDivElement | null>(null);
  const [solidFoundation, setSolidFoundation] = useState(false);
  const [metadata, setMetadata] = useState({ width: 0, height: 0, duration: 0 });
  const [crop, setCrop] = useState<SourceCrop | null>();
  const [preview, setPreview] = useState<VerifiedVideoDraft>();
  const [saved, setDraft] = useState<VerifiedVideoDraft>();
  const start = clip.frames[0]?.timestamp ?? clip.start;
  const end = clip.frames.at(-1)?.timestamp ?? start;
  const [position, setPosition] = useState(start);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [drawError, setDrawError] = useState(false);
  const currentPosition = useRef(position);
  const { steps, solved, measured, timeline, coverage } = useMemo(() => {
    const steps = reconstruction.result?.steps ?? [];
    const solved = ['solved', 'already_solved'].includes(reconstruction.result?.status ?? '');
    const lastStep = steps.at(-1);
    const coverageIndex = !solved && lastStep
      ? clip.frames.findLastIndex(row => timerReplayFrameId(row, clip.clockFps) <= lastStep.frame_index)
      : -1;
    const coverage = coverageIndex >= 0 ? { ordinal: coverageIndex + 1, timestamp: clip.frames[coverageIndex].timestamp } : undefined;
    const timelines = !sourceOnly && replayTimelines(clip, reconstruction);
    return { steps, solved, measured: timelines ? timelines.measured : [], timeline: timelines ? timelines.projected : [], coverage };
  }, [clip, reconstruction, sourceOnly]);
  const hasRecording = useMemo(() => clip.frames.some(frame => !!frame.image), [clip.frames]);
  const index = reviewIndex(clip.frames, position);
  const current = clip.frames[index];
  const frame = current ? timerReplayFrameId(current, clip.clockFps) : Math.round(position * clip.clockFps);
  const step = steps.find(step => step.frame_index === frame);
  // The timeline only contains accepted states. Beyond its end it holds the
  // last state, while the source video can continue into unrecognized frames.
  const pose = projectedCubeAtFrame(timeline, frame);
  const sourceFps = reconstruction.config?.source_fps ?? (clip.clockFps === 1000 ? 30 : clip.clockFps);
  const solveStart = reconstruction.config?.requested_start_seconds ?? clip.start;
  const stop = Math.max(solveStart, reconstruction.config?.requested_stop_seconds ?? (reconstruction.config?.source_end_seconds ?? clip.end) - tailSeconds);
  const scramble = reconstruction.config?.scramble;
  const showAnalysis = clip.complete && scramble && steps.some(move => move.state_moves.length)
    && (reconstruction.status === 'solved' || reconstruction.status === 'failed');

  useEffect(() => { setPlaying(false); setPosition(start); }, [clip.id, sourceFile, start]);
  useEffect(() => {
    const element = video.current;
    if (!sourceFile || !element) return;
    const url = URL.createObjectURL(sourceFile);
    element.src = url;
    return () => { element.pause(); element.removeAttribute('src'); element.load(); URL.revokeObjectURL(url); };
  }, [sourceFile]);
  useEffect(() => {
    const element = video.current;
    if (!sourceFile || !element || playing || Math.abs(element.currentTime + fileOrigin - position) < 0.001) return;
    element.currentTime = Math.max(0, position - fileOrigin);
  }, [sourceFile, playing, position, fileOrigin]);
  useEffect(() => { if (disabled) setPlaying(false); }, [disabled]);
  useEffect(() => {
    if (!seekRequest) return;
    setPlaying(false);
    setPosition(Math.max(start, Math.min(end, seekRequest.timestamp)));
  }, [start, end, seekRequest]);
  useEffect(() => {
    currentPosition.current = position;
    onPosition(position);
  }, [position, onPosition]);

  useEffect(() => {
    if (!playing || disabled) return;
    const origin = currentPosition.current;
    const wall = performance.now();
    const element = sourceFile ? video.current : null;
    let cancelled = false;
    if (element) {
      element.currentTime = Math.max(0, origin - fileOrigin);
      element.playbackRate = speed;
      void element.play().catch(() => { if (!cancelled) setPlaying(false); });
    }
    let animation = requestAnimationFrame(function tick(now) {
      const next = Math.min(end, element ? element.currentTime + fileOrigin : origin + (now - wall) * speed / 1000);
      setPosition(next);
      if (next < end && !element?.ended) animation = requestAnimationFrame(tick);
      else setPlaying(false);
    });
    return () => { cancelled = true; cancelAnimationFrame(animation); element?.pause(); };
  }, [playing, disabled, end, speed, sourceFile, fileOrigin]);

  useEffect(() => {
    const element = canvas.current;
    if (!element || !current) return;
    const context = element.getContext('2d');
    if (!context) return;
    let cancelled = false;
    const frameImage = current.image;
    if (!frameImage) {
      context.clearRect(0, 0, element.width, element.height);
      setDrawError(true);
      return;
    }
    void createImageBitmap(frameImage).then(image => {
      try {
        if (cancelled) return;
        element.width = image.width;
        element.height = image.height;
        context.drawImage(image, 0, 0);
        setDrawError(false);
        const fitted = current.result.fittedPose;
        if (!fitted?.pose || poseIsFlagged(fitted, step?.pose_flagged)) return;
        context.strokeStyle = '#64f6dd'; // Tracking overlay needs contrast against camera pixels.
        context.lineWidth = Math.max(1.5, image.width / 650);
        context.lineJoin = 'round';
        for (const polygon of projectedWireframe(fitted, step?.geometry_option_index)) {
          if (!polygon.length) continue;
          context.beginPath();
          context.moveTo(...polygon[0]);
          for (const point of polygon.slice(1)) context.lineTo(...point);
          context.closePath();
          context.stroke();
        }
      } finally { image.close(); }
    }).catch(() => { if (!cancelled) setDrawError(true); });
    return () => { cancelled = true; };
  }, [current, step]);

  function seek(timestamp: number) {
    setPlaying(false);
    setPosition(Math.max(start, Math.min(end, timestamp)));
  }

  function advance(direction: number) {
    const time = steppedTimestamp(clip.frames, position, direction);
    if (time !== undefined) seek(time);
  }

  // Recognition uses the live camera clock. Caption cues and the movie start at file time zero.
  const draft = preview ?? saved;
  const fileDraft = useMemo(() => !fileOrigin || !draft?.cues ? draft : {
    ...draft, cues: draft.cues.map(cue => ({ ...cue, start: cue.start - fileOrigin, end: cue.end - fileOrigin,
      marks: cue.marks?.map(mark => mark && ({ ...mark, start: mark.start - fileOrigin,
        end: mark.end === undefined ? undefined : mark.end - fileOrigin })) })),
  }, [draft, fileOrigin]);
  const seekFile = useCallback(async (time: number) => {
    setPlaying(false);
    setPosition(Math.max(start, Math.min(end, time + fileOrigin)));
  }, [start, end, fileOrigin]);
  const playback = useMemo<VideoReviewSurface['workspace']>(() => ({
    setPreviewFraming: setCrop, previewSelection: seekFile, requestReview: seekFile,
    readReviewPlaybackTime: () => video.current?.currentTime ?? currentPosition.current - fileOrigin,
  }), [seekFile, fileOrigin]);
  const fullReview = !!timerReview && !!sourceFile;
  const transport = {
    playing, speed, end, origin: start, position, index, length: clip.frames.length, disabled,
    onPlay: () => { if (position >= end) setPosition(start); setPlaying(value => !value); },
    onSpeed: setSpeed, onSeekIndex: (frame: number) => { const row = clip.frames[frame]; if (row) seek(row.timestamp); },
    onStep: advance,
  };
  return <section className="video-recon-replay" aria-label={t('还原回放', 'Solve replay')} onKeyDown={event => {
    if (disabled || event.defaultPrevented) return;
    const direction = frameArrow(event.nativeEvent, event.target instanceof Element ? event.target : null);
    if (direction) { event.preventDefault(); advance(direction); }
  }}>
    {!fullReview && <ReviewControls {...transport} />}
    {coverage && reconstruction.status === 'failed' && <p className="video-recon-muted" role="status">
      {t(`部分复盘 已识别至第 ${coverage.ordinal} 帧（${timecode(coverage.timestamp - start)}）`,
        `Partial reconstruction Recognized through frame ${coverage.ordinal} (${timecode(coverage.timestamp - start)})`)}
      {pose && index >= coverage.ordinal && t('。当前显示最后一个有效状态。', '. Showing the last available cube state.')}
    </p>}
    <div className={fullReview ? 'video-recon-columns video-recon-results' : !sourceOnly && (sourceFile || hasRecording) ? 'video-recon-columns' : undefined}>
      {fullReview && <section className="video-recon-source-panel">
        <VideoStatsStage className="video-recon-stage" fileName={sourceFile.name} settingsSlotRef={setPlayerMenu}
          frameAspect={metadata.height ? metadata.width * (crop?.width ?? 1) / (metadata.height * (crop?.height ?? 1)) : undefined}
          playback={{ ...transport, filmstrip: <VideoSourceFilmstrip source={sourceFile} start={start - fileOrigin} end={end - fileOrigin} /> }}>
          <div className="video-recon-source-viewport timer-replay-picture" ref={setOverlay}>
            <video ref={video} {...inlineReviewVideoProps} playsInline preload="auto" aria-label={t('回放原录像', 'Original recording')}
              onLoadedMetadata={({ currentTarget: player }) => setMetadata({ width: player.videoWidth, height: player.videoHeight, duration: Number.isFinite(player.duration) ? player.duration : end - fileOrigin })}
              style={crop ? { width: (100 / crop.width) + '%', height: (100 / crop.height) + '%',
                left: (-100 * crop.x / crop.width) + '%', top: (-100 * crop.y / crop.height) + '%' } : undefined} />
          </div>
        </VideoStatsStage>
      </section>}
      {!fullReview && sourceFile && <div className="video-recon-stage">
        <video ref={video} {...(!sourceOnly && inlineReviewVideoProps)} muted playsInline preload="auto" aria-label={t('回放原录像', 'Original recording')} />
      </div>}
      {!sourceFile && hasRecording && <div className="video-recon-stage">
        <canvas ref={canvas} aria-label={t('回放相机画面', 'Replay camera frame')} />
        {drawError && <p role="status">{t('无法显示此帧的相机画面。', 'The camera image is unavailable for this frame.')}</p>}
      </div>}
      {!sourceOnly && <ProjectedCube engine={cubeEngine} onEngineChange={setCubeEngine} pose={pose} sourceTimestamp={current?.timestamp ?? position}
        solidFoundation={solidFoundation} solved={solved} steps={steps} timeline={timeline} sourceFrame={frame} sourceFps={sourceFps} clockFps={clip.clockFps} playbackSpeed={playing ? speed : 1}
        analysis={showAnalysis ? { reviewEvent, onAnalysisResolved, scramble, steps, measured, fps:sourceFps, clockFps:clip.clockFps,
          start:solveStart, end:stop, position, onSeek:seek, shareMovie: sourceFile ? { file: sourceFile, origin: fileOrigin, frames: timeline } : undefined, draftTarget: fullReview ? { scramble: timerReview.scramble, onReady: setDraft, onPreview: setPreview, openEditor: true } : undefined, inferredScramble: !!reconstruction.result?.inferred_scramble } : undefined}>
        {fullReview && <div className="video-recon-actions video-recon-caption-actions"><div ref={setSettings} />
          <button type="button" className="btn-secondary" onClick={timerReview.onRetry}>{t('重试', 'Retry')}</button>
        </div>}
      </ProjectedCube>}
    </div>
    {fullReview && <VideoReviewCaptions event="3x3" file={sourceFile} scramble={timerReview.scramble} review={{
      workspace: playback, cubeEngine, solidFoundation, setSolidFoundation, verifiedDraft: preview ? undefined : fileDraft, previewDraft: preview ? fileDraft : undefined, settings, playerMenu, overlay,
      view: { videoSize: metadata, duration: metadata.duration, sourceCrop: undefined, trimming: false,
        position: position - fileOrigin, presentedTimestamp: position - fileOrigin, running: playing, solveStart: solveStart - fileOrigin,
        solveEnd: stop - fileOrigin, sourceFps, thumbnails: [] },
    }} />}
  </section>;
}
