import { useEffect, useMemo, useRef, useState } from 'react';
import { transformVideoDimensions } from '@cuberoot/timer-ui/video/image-tools';
import { useTranslation } from 'react-i18next';
import SettingsDialog from '@/components/SettingsDialog';
import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { downloadBlob } from '@/lib/scramble-dist/download';
import { reviewDiagnostic, type FrameIssue, type ReviewTiming } from '@/lib/video-recon/engine/review-diagnostic';
import type { VideoWorkspace } from '@/lib/video-recon/workspace';
import { videoSampleClock } from '@/lib/video-tools/video-timeline';
import { saveReviewLog } from './PuzzleReview';
import type { VerifiedNotation } from './VideoSolveAnalysis';

type View = ReturnType<VideoWorkspace['getSnapshot']>;
const seconds = (ms: number) => (Math.round(ms / 10) / 100).toFixed(2);

function reviewContent(inputScramble: string, notation: VerifiedNotation | undefined, search: View['searchResult'],
  clockFps: number, start: number, origin = 0) {
  // The measured sequence stays separate from the displayed or edited
  // notation. Move times refer to the file, timeline offsets to the selection.
  const moves = notation?.rawMoves?.map(move => ({ token: move.m, timestamp: start + move.ts / 1000 })) ??
    search?.steps.flatMap(step => step.state_moves.map(token => ({
      token: token.replaceAll('\u2019', "'"), timestamp: Math.max(0, step.frame_index / clockFps - origin),
    }))) ?? [];
  const status = notation ? inputScramble ? 'matched' : 'inferred' : moves.length ? 'partial' : 'failed';
  return {
    puzzle: '333', status, inputScramble, scramble: notation?.scramble ?? inputScramble,
    scrambleKind: inputScramble ? 'supplied' : notation ? 'equivalent' : 'none',
    solution: notation?.text, timeline: notation?.timeline, openingMs: notation?.openingMs, moves,
  };
}

export function saveRecordingLog(view: View, notation?: VerifiedNotation) {
  const live = view.cameraRecordingResult;
  const clip = view.cameraRecordingReplay;
  const config = live?.config;
  const start = config?.requested_start_seconds ?? clip?.start ?? 0;
  // Live camera timestamps start at connection. A saved movie, including
  // one decoded again after incomplete live tracking, has its own time zero.
  const origin = view.cameraRecordingRecovered || view.cameraRecordingHasMovieFrames ? 0 : start;
  const stop = config?.requested_stop_seconds ?? config?.source_end_seconds ?? clip?.end;
  const clockFps = clip?.clockFps ?? config?.fps ?? 1000;
  saveReviewLog(view.videoEvent, {
    ...reviewContent(view.cameraRecordingScramble ?? '', notation, live?.result, clockFps, start - origin, origin),
    range: { start: start - origin, end: stop === undefined ? undefined : stop - origin },
    sourceFps: config?.source_fps,
    diagnostics: {
      status: live?.status ?? 'failed', received: live?.frames ?? clip?.frames.length ?? 0,
      source: view.cameraRecordingRecovered ? 'recovered' : view.cameraRecordingHasMovieFrames ? 'movie' : 'camera',
      clockFps, inferenceFailure: live?.result?.inference_failure, stats: live?.result?.stats,
    },
  });
}

const tileWidth = 240, tileHeight = 135;

function IssueFrames({ file, issues, transform, onPick }: {
  transform: View['sourceTransform'];
  file: File; issues: FrameIssue[]; onPick: (time: number) => void;
}) {
  const t = useT();
  const grid = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const size = 24;
  const visible = issues.slice(page * size, (page + 1) * size);
  const groups: FrameIssue[][] = [];
  for (const issue of visible) {
    const previous = groups.at(-1)?.at(-1);
    if (!previous || previous.reason !== issue.reason || previous.index + 1 !== issue.index) groups.push([]);
    groups.at(-1)!.push(issue);
  }
  const labels = {
    skipped: t('倒推时已跳过', 'Skipped during inference'),
    gap: t('候选解法未通过画面验证', 'Unconfirmed candidate sequence'),
    missing: t('未定位到魔方', 'Cube pose unavailable'),
    uncertain: t('魔方姿态存疑', 'Uncertain cube pose'),
  };
  useEffect(() => {
    let cancelled = false;
    let dispose: (() => void) | undefined;
    const tiles = grid.current?.querySelectorAll('canvas');
    async function load() {
      const { Input, BlobSource, ALL_FORMATS, CanvasSink } = await import('mediabunny');
      if (cancelled || !tiles) return;
      const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
      dispose = () => input.dispose();
      const track = await input.getPrimaryVideoTrack();
      if (!track || cancelled) return;
      const sampleTime = await videoSampleClock(file, track);
      if (cancelled) return;
      // CanvasSink handles track orientation and centers the frame. Fit it to
      // the pre-rotation box before applying the user's edits about the center.
      const { width, height } = transformVideoDimensions(tileWidth, tileHeight, transform);
      const sink = new CanvasSink(track, { width, height, fit: 'contain', poolSize: 1 });
      const times = issues.slice(page * size, (page + 1) * size).map(row => sampleTime(row.timestamp));
      let i = 0;
      for await (const frame of sink.canvasesAtTimestamps(times)) {
        if (cancelled) break;
        const tile = tiles[i++];
        const ctx = tile?.getContext('2d');
        if (!ctx || !frame) continue;
        ctx.save();
        ctx.translate(tileWidth / 2, tileHeight / 2);
        ctx.rotate(transform.rotation * Math.PI / 180);
        ctx.scale(transform.flipH ? -1 : 1, transform.flipV ? -1 : 1);
        ctx.drawImage(frame.canvas, -width / 2, -height / 2);
        ctx.restore();
      }
    }
    // Time links remain usable when this browser cannot decode thumbnails.
    void load().catch(() => {}).finally(() => { dispose?.(); dispose = undefined; });
    return () => { cancelled = true; dispose?.(); dispose = undefined; };
  }, [file, issues, page, transform]);
  return <div ref={grid} className="review-issue-list">
    <p className="video-recon-muted">{t('按所选区间的分析顺序编号。点击画面可定位到原片。', 'Frames are numbered in analysis order within the selection. Select a frame to seek in the original.')}</p>
    {issues.length > size && <div className="video-recon-actions">
      <button data-review-button type="button" className="btn-secondary" disabled={!page} onClick={() => setPage(page - 1)}>{t('上一页', 'Previous')}</button>
      <span>{page + 1} / {Math.ceil(issues.length / size)}</span>
      <button data-review-button type="button" className="btn-secondary" disabled={(page + 1) * size >= issues.length} onClick={() => setPage(page + 1)}>{t('下一页', 'Next')}</button>
    </div>}
    {groups.map(group => <section key={group[0].index}>
      <h3>{labels[group[0].reason]} {group.length > 1
        ? t(`第 ${group[0].index + 1}–${group.at(-1)!.index + 1} 帧`, `Frames ${group[0].index + 1}–${group.at(-1)!.index + 1}`)
        : t(`第 ${group[0].index + 1} 帧`, `Frame ${group[0].index + 1}`) }</h3>
      <div className="review-issue-frames">
        {group.map(row => <button data-review-button key={row.index} type="button" onClick={() => onPick(row.timestamp)}>
          <canvas width={tileWidth} height={tileHeight} aria-hidden />
          <span>#{row.index + 1} {row.timestamp.toFixed(3)} s</span>
        </button>)}
      </div>
    </section>)}
  </div>;
}

export function ReviewDetails({ view, elapsed, notation, onSeek }: {
  view: View; elapsed?: ReviewTiming; notation?: VerifiedNotation; onSeek: (time: number) => void;
}) {
  const t = useT();
  const { t: translate } = useTranslation();
  const [open, setOpen] = useState(false);
  const execution = view.searchResult?.blind_execution;
  const { issues, earlier } = useMemo(() => {
    const all = view.frameIssues ?? [];
    if (!execution) return { issues: all, earlier: [] };
    // The engine uses integer milliseconds. Keep frames before the detected
    // opening available for inspection without counting them as execution gaps.
    const beforeStart = (row: FrameIssue) => Math.round(row.timestamp * 1000) < execution.start_ms;
    return { issues: all.filter(row => !beforeStart(row)), earlier: all.filter(beforeStart) };
  }, [view.frameIssues, execution]);
  const count = issues.length;
  const label = execution ? t('执行阶段问题帧', 'Execution issues') : t('问题帧', 'Problem frames');
  const title = t('复盘详情', 'Reconstruction details');
  // Reserve the result button while the detector runs so wrapped controls stay put.
  const duration = (value: string) => !elapsed || elapsed.complete ? t(`复盘用时 ${value} 秒`, `Reconstruction time ${value} s`)
    : t(`分析用时 ${value} 秒`, `Analysis time ${value} s`);
  const elapsedLabel = elapsed && duration(seconds(elapsed.totalMs));
  const skipped = view.searchResult?.skipped_spans;
  function diagnostics() {
    return {
      ...reviewDiagnostic(view, elapsed), eventId: view.videoEvent, blindExecution: execution, issues: view.frameIssues ?? [],
      ...(execution && { executionIssueCount: count, preExecutionIssueCount: earlier.length }),
    };
  }
  function saveLocalReview() {
    const inputScramble = view.initialScramble.trim();
    saveReviewLog(view.videoEvent, {
      ...reviewContent(inputScramble, notation, view.searchResult, view.clockFps, view.solveStart),
      range: { start: view.solveStart, end: view.solveEnd }, sourceFps: view.sourceFps, videoSize: view.videoSize,
      crop: view.sourceCrop, transform: view.sourceTransform, diagnostics: diagnostics(),
    });
  }
  return <>
    <button data-review-button className="btn-secondary review-details-trigger" type="button" aria-haspopup="dialog"
      style={elapsed ? undefined : { visibility: 'hidden' }} onClick={() => setOpen(true)}>
      <span aria-hidden="true">{label} 000 {duration('000.00')}</span>
      <span>{label} {count} {elapsedLabel}</span>
    </button>
    {open && <SettingsDialog label={title} heading panelClassName="review-details-panel" onClose={() => setOpen(false)}>
      {close => <div className="video-recon-modal-body review-details">
        {elapsed && <div className="video-recon-actions"><strong>{elapsedLabel}</strong>
          <span className="video-recon-muted">{t(`点击开始后 ${seconds(elapsed.processingMs)} 秒`, `${seconds(elapsed.processingMs)} s after starting`)}</span>
        </div>}
        {!!skipped?.length && <p>{translate('frameCount.review.skipped', {
          count: skipped.reduce((n, s) => n + s.count, 0),
          segments: translate('frameCount.review.segments', { count: skipped.length }),
        })}</p>}
        <h2>{label} {count}</h2>
        {count && view.sourceFile ? <IssueFrames file={view.sourceFile} transform={view.sourceTransform} issues={issues} onPick={time => { close(); onSeek(time); }} />
          : <p className="video-recon-muted">{execution
            ? t('执行阶段未标记问题帧。', 'No problem frames were flagged during execution.')
            : t('本次分析没有标记出具体问题帧。', 'No individual problem frames were flagged.')}</p>}
        {earlier.length > 0 && view.sourceFile && <details>
          <MoreToggle as="summary">{t(`执行前标记了 ${earlier.length} 帧，不计入执行阶段`, `${earlier.length} flagged frames before execution, excluded from the count`)}</MoreToggle>
          <IssueFrames file={view.sourceFile} transform={view.sourceTransform} issues={earlier} onPick={time => { close(); onSeek(time); }} />
        </details>}
        <div className="video-recon-actions">
          <button data-review-button type="button" className="btn-primary" onClick={saveLocalReview}>
            {t('保存复盘日志', 'Save reconstruction log')}
          </button>
          <button data-review-button type="button" className="btn-secondary" onClick={() => downloadBlob('video-recon-diagnostic.json',
            new Blob([JSON.stringify(diagnostics(), null, 2)], { type: 'application/json' }))}>
            {t('下载诊断日志', 'Download diagnostic log')}
          </button>
        </div>
        <p className="video-recon-muted">
          {t('复盘日志可包含打乱、动作和时间。诊断日志不含打乱和解法。两者都不含原视频或文件名。',
            'Reconstruction logs can include scrambles, moves and times. Diagnostic logs omit the scramble and solution. Neither includes the video or filename.')}
        </p>
      </div>}
    </SettingsDialog>}
  </>;
}
