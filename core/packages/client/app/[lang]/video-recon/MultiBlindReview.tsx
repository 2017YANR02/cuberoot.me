'use client';

import { useCallback, useEffect, useState } from 'react';
import { Download } from '@app-foundation/icons/lucide';
import type { ReviewResult } from '@cuberoot/timer-ui/video/review';
import { useT } from '@/hooks/useT';
import { timecode } from '@/lib/video-recon/engine/solve-range';
import type { VideoWorkspace } from '@/lib/video-recon/workspace';
import { saveReviewLog } from './PuzzleReview';

type View = ReturnType<VideoWorkspace['getSnapshot']>;
interface Segment {
  start: number;
  end: number;
  inputScramble: string;
  scramble: string;
  inferred: boolean;
  solution: string;
  timeline: ReviewResult['timeline'];
}

// Keep only notation and offsets. Video frames and the full analysis can be
// released on each retry. A second video always starts a new set of segments.
export function useMultiBlindReview(workspace: VideoWorkspace | undefined, view: View | null) {
  const t = useT();
  const [saved, setSaved] = useState<{ file: File; segments: Segment[] }>();
  const file = view?.sourceFile;
  const start = view?.solveStart ?? 0;
  const end = view?.solveEnd ?? 0;
  const inputScramble = view?.initialScramble.trim() ?? '';
  const enabled = view?.videoEvent === '333mbf' && view.sourceKind === 'video';
  useEffect(() => {
    setSaved(previous => previous?.file === file ? previous : undefined);
  }, [file]);

  // VideoSolveAnalysis emits this callback only after replaying the notation.
  const remember = useCallback((review: ReviewResult) => {
    if (!file || !enabled) return;
    const next: Segment = {
      start, end, inputScramble, inferred: !!review.notation?.inferred,
      scramble: review.scramble, solution: review.text, timeline: review.timeline,
    };
    setSaved(previous => {
      const others = previous?.file === file
        ? previous.segments.filter(segment => segment.start !== start || segment.end !== end) : [];
      return { file, segments: [...others, next].sort((a, b) => a.start - b.start || a.end - b.end) };
    });
  }, [enabled, file, start, end, inputScramble]);

  if (!enabled || !workspace || !file) return {};
  const segments = saved?.file === file ? saved.segments : [];
  const duration = view.duration;
  async function select(segment?: Segment) {
    if (!workspace) return;
    await workspace.editSolveRange();
    const current = workspace.getSnapshot();
    if (current.sourceFile !== file || current.videoEvent !== '333mbf') return;
    // Widen the right edge first so a later segment cannot be clamped to the
    // old range. Keep the existing video decoder, crop and orientation.
    workspace.setScramble(segment?.inputScramble ?? '');
    workspace.changeTrim('end', duration);
    workspace.changeTrim('start', segment?.start ?? end);
    if (segment) {
      workspace.changeTrim('end', segment.end);
      workspace.previewSelection(segment.start);
    }
  }
  const summary = segments.length > 0 && !view.cropPreview && (view.trimming || view.reconstructionComplete) &&
    <section className="video-multiblind-review" aria-label={t('多盲分段复盘', 'Multi-Blind segments')}>
      <div className="video-recon-section-heading">
        <h3>{t(`多盲分段（${segments.length}）`, `Multi-Blind segments (${segments.length})`)}</h3>
        {!view.trimming && end < duration - 1 / (view.sourceFps || 30) &&
          <button type="button" className="btn-primary" onClick={() => void select()}>{t('下一颗', 'Next cube')}</button>}
      </div>
      <p className="video-recon-muted">
        {t('分段只保留到更换视频或关闭页面，不计算比赛成绩。', 'Segments are kept until you replace the video or close the page. No competition score is calculated.')}
      </p>
      <ol>
        {segments.map((segment, index) => <li key={`${segment.start}-${segment.end}`}>
          <div className="video-recon-actions">
            <button type="button" className="btn-secondary" onClick={() => void select(segment)}>
              {timecode(segment.start)} – {timecode(segment.end)}
            </button>
            <span className="video-recon-muted">{segment.inferred ? t('等效打乱', 'Equivalent scramble') : t('输入的打乱', 'Supplied scramble')}</span>
            <button type="button" className="video-multiblind-delete"
              aria-label={t(`移除第 ${index + 1} 段`, `Remove segment ${index + 1}`)}
              onClick={() => setSaved({ file, segments: segments.filter(other => other !== segment) })}>
              {t('移除', 'Remove')}
            </button>
          </div>
          <code dir="ltr">{segment.scramble}</code>
          <pre dir="ltr">{segment.solution}</pre>
        </li>)}
      </ol>
      <div className="video-recon-actions">
        <button type="button" className="btn-secondary" onClick={() => saveReviewLog('333mbf', { segments })}>
          <Download size={16} aria-hidden />{t('保存分段复盘', 'Save segments as JSON')}
        </button>
      </div>
    </section>;
  return { summary, onReviewComplete: remember };
}
