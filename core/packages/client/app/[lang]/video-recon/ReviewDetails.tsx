import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import SettingsDialog from '@/components/SettingsDialog';
import { useT } from '@/hooks/useT';
import { downloadBlob } from '@/lib/scramble-dist/download';
import { reviewDiagnostic, type FrameIssue, type ReviewTiming } from '@/lib/video-recon/engine/review-diagnostic';
import type { VideoWorkspace } from '@/lib/video-recon/workspace';
import { videoSampleClock } from '@/lib/video-tools/video-timeline';
import { ReviewFailure } from './ReviewFailure';

type View = ReturnType<VideoWorkspace['getSnapshot']>;
const seconds = (ms: number) => (Math.round(ms / 10) / 100).toFixed(2);

function IssueFrames({ file, issues, onPick }: {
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
      const sink = new CanvasSink(track, { width: 240, height: 135, fit: 'contain', poolSize: 1 });
      const times = issues.slice(page * size, (page + 1) * size).map(row => sampleTime(row.timestamp));
      let i = 0;
      for await (const frame of sink.canvasesAtTimestamps(times)) {
        if (cancelled) break;
        const tile = tiles[i++];
        if (frame && tile) tile.getContext('2d')?.drawImage(frame.canvas, 0, 0);
      }
    }
    // Time links remain usable when this browser cannot decode thumbnails.
    void load().catch(() => {}).finally(() => { dispose?.(); dispose = undefined; });
    return () => { cancelled = true; dispose?.(); dispose = undefined; };
  }, [file, issues, page]);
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
          <canvas width={240} height={135} aria-hidden />
          <span>#{row.index + 1} {row.timestamp.toFixed(3)} s</span>
        </button>)}
      </div>
    </section>)}
  </div>;
}

export function ReviewDetails({ view, elapsed, onSeek, lastMoveTime }: {
  view: View; elapsed?: ReviewTiming; onSeek: (time: number) => void; lastMoveTime?: string;
}) {
  const t = useT();
  const { t: translate } = useTranslation();
  const [open, setOpen] = useState(false);
  const issues = view.frameIssues ?? [];
  const count = issues.length;
  const label = t('问题帧', 'Problem frames');
  const title = t('复盘详情', 'Reconstruction details');
  // Reserve the result button while the detector runs so wrapped controls stay put.
  const duration = (value: string) => !elapsed || elapsed.complete ? t(`复盘用时 ${value} 秒`, `Reconstruction time ${value} s`)
    : t(`分析用时 ${value} 秒`, `Analysis time ${value} s`);
  const elapsedLabel = elapsed && duration(seconds(elapsed.totalMs));
  const skipped = view.searchResult?.skipped_spans;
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
        {!view.cubeSolved && <ReviewFailure view={view} lastMoveTime={lastMoveTime} onSeek={time => { close(); onSeek(time); }} />}
        {!!skipped?.length && <p>{translate('frameCount.review.skipped', {
          count: skipped.reduce((n, s) => n + s.count, 0),
          segments: translate('frameCount.review.segments', { count: skipped.length }),
        })}</p>}
        <h2>{label} {count}</h2>
        {count && view.sourceFile ? <IssueFrames file={view.sourceFile} issues={issues} onPick={time => { close(); onSeek(time); }} />
          : <p className="video-recon-muted">{t('本次分析没有标记出具体问题帧。', 'No individual problem frames were flagged.')}</p>}
        <div><button data-review-button type="button" className="btn-secondary" onClick={() => downloadBlob('video-recon-diagnostic.json',
          new Blob([JSON.stringify({ ...reviewDiagnostic(view, elapsed), issues }, null, 2)], { type: 'application/json' }))}>
          {t('下载诊断日志', 'Download diagnostic log')}
        </button></div>
      </div>}
    </SettingsDialog>}
  </>;
}
