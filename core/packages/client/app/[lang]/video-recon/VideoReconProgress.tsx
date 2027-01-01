import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { CircleCheck } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';
import { reviewTimeLimitMs } from '@/lib/video-recon/multi/time-budget';
import { hasCubePreview, isReplayRotation, referenceSource, reviewCubeEvent, type MultiProgress, type MultiResult, type VideoEvent } from '@/lib/video-recon/multi/types';
import { VideoFrameProgressRing } from '@cuberoot/timer-ui/video/review-progress';

export const CubeProgressPreview = dynamic(() => import('./CubeProgressPreview'), { ssr: false });
export const reviewRunnerSrc = '/deskpet/rootbeast-3d/motion/run.webp?v=1';

export { VideoFrameProgressRing };

export function videoFileFrameProgress(view?: { videoInputComplete: boolean; solveStart: number; solveEnd: number; position: number }) {
  if (!view || view.videoInputComplete || view.solveEnd <= view.solveStart) return;
  return Math.max(0, Math.min(99, Math.floor(100 * (view.position - view.solveStart) / (view.solveEnd - view.solveStart))));
}

export function VideoReconProgress({ label, value, detail, onFrame = false, showPercentage = true }: {
  label: string; value?: number; detail?: string; onFrame?: boolean; showPercentage?: boolean;
}) {
  return <div className="video-recon-progress">
    <div className="video-recon-progress-heading">
      <span role="status">{label}</span>
      {showPercentage && value !== undefined && <strong aria-hidden={!onFrame}>{detail ? `${detail} ` : ''}{Math.floor(value)}%</strong>}
    </div>
    {!onFrame && <progress aria-label={label} aria-valuetext={value !== undefined && detail ? `${detail} ${value}%` : undefined} max={100} value={value} />}
  </div>;
}

export function VideoReconAnalysisProgress({ value }: {
  value?: number;
}) {
  const t = useT();
  const label = value === undefined ? t('生成复盘...', 'Generating reconstruction...') : t('分析视频...', 'Analyzing video...');
  return <VideoReconProgress label={label} value={value} showPercentage={false} />;
}

function ReviewElapsed({ elapsedMs, running, title }: { elapsedMs: number; running?: boolean; title?: string }) {
  const t = useT();
  const seconds = running ? Math.floor(elapsedMs / 1000) : Math.round(elapsedMs / 1000);
  return <span title={title}>{t(`用时 ${seconds} 秒`, `${seconds} s elapsed`)}</span>;
}

/** A time limit is not a measure of how much of the video has been processed. */
export function ReviewTimingText({ event, elapsedMs, running = false, compact = false }: {
  event: VideoEvent; elapsedMs: number; running?: boolean; compact?: boolean;
}) {
  const t = useT();
  const limit = reviewCubeEvent(event) && reviewTimeLimitMs(Number(event[0])) / 1000;
  const limitText = limit ? t(`上限 ${limit} 秒`, `${limit} s limit`) : undefined;
  return <>
    <ReviewElapsed elapsedMs={elapsedMs} running={running} title={compact ? limitText : undefined} />
    {!compact && limitText && <span>{limitText}</span>}
  </>;
}

export function puzzleProgressPercent(progress: MultiProgress) {
  return Math.max(0, Math.min(99, Math.round(10000 * progress.fraction) / 100));
}

export function PuzzleProgress({ event, progress, startedAt, elapsedMs, showPreview = true }: {
  event: VideoEvent; progress: MultiProgress; startedAt?: number; elapsedMs?: number; showPreview?: boolean;
}) {
  const t = useT();
  const [elapsed, setElapsed] = useState(0);
  const timed = hasCubePreview(event);
  useEffect(() => {
    if (!timed || startedAt == null) return;
    const tick = () => setElapsed(Math.max(0, performance.now() - startedAt));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [timed, startedAt]);
  const labels = {
    decoding: t('读取视频', 'Reading video'),
    tracking: timed && !progress.preview ? t('定位魔方', 'Locating puzzle') : t('跟踪魔方', 'Tracking puzzle'),
    searching: t('识别动作', 'Finding moves'),
    verifying: t('核对还原结果', 'Verifying the solve'),
  };
  const value = puzzleProgressPercent(progress);
  const preview = showPreview && timed && progress.preview;
  const frames = progress.frames ? t(`${progress.frames} 帧`, `${progress.frames} frames`) : undefined;
  return <>
    <VideoReconProgress label={labels[progress.phase]} onFrame={!showPreview || !!preview} value={value}
      detail={showPreview ? frames : undefined} />
    {(timed || (!showPreview && frames)) && <div className={showPreview ? 'video-review-metrics video-recon-muted' : 'video-review-info'}>
      {!showPreview && frames && <span>{frames}</span>}
      {timed && <ReviewTimingText event={event} elapsedMs={elapsedMs ?? elapsed} running compact={!showPreview} />}
    </div>}
    {preview && <CubeProgressPreview order={Number(event[0])} sample={preview}
      frameDecoration={<VideoFrameProgressRing label={labels[progress.phase]} progress={value} runnerSrc={reviewRunnerSrc} />} />}
  </>;
}

/** Reserve both the full ring and the checkmark for a complete camera read with a supplied scramble.
 * A finished worker, a reference playback or a single verified segment is insufficient. */
export function isPuzzleComplete(result: MultiResult) {
  if (!hasCubePreview(result.event) || result.status !== 'matched' || !result.scramble.trim() ||
    referenceSource(result) || result.segment || result.additionalSegments?.length ||
    (result.savedReview && !result.localNxN && !result.localFour) || result.frames < 1) return false;
  return result.moves.some(move => !isReplayRotation(move.token));
}

export function ReviewCompletion({ result }: { result?: MultiResult }) {
  const t = useT();
  return <div className="video-review-complete video-review-metrics video-recon-muted" role="status">
    <CircleCheck size={18} aria-hidden />
    <span className="sr-only">{t('已还原', 'Solved')}</span>
    {result && <>
      <span>{result.frames} {t('帧', 'frames')}</span>
      {result.elapsedMs > 0 && <ReviewElapsed elapsedMs={result.elapsedMs} />}
    </>}
  </div>;
}
