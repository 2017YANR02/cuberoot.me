'use client';

import type { WCA_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import { useState } from 'react';
import { useT } from '@/hooks/useT';
import { VideoReconWorkspace, VideoToolsWorkspace, type VideoToolMode } from '../../frame-count/VideoToolsPage';
import { PAGE_META } from '@cuberoot/shared/page-catalog';
import { tr } from '@/i18n/tr';
import { ReviewRecoveryOptions } from '../../video-recon/SolveRange';
import { VIDEO_EVENTS, videoPuzzle } from '@/lib/video-recon/multi/types';
import { VideoReviewCaptions } from '../../video-recon/VideoReviewCaptions';
import '../../video-recon/video-recon.css';
import type { VideoReconHandoff, VideoReviewSurface } from '../../video-recon/VideoReconClient';
import type { VerifiedVideoDraft } from '../../video-recon/VideoSolveAnalysis';

interface Props {
  file: File;
  onReplace: (file: File) => void;
  onClose: () => void;
  event?: string;
  solution: string;
  scramble: string;
  solveSeconds?: number;
  captionScramble: string;
  reviewEvent?: typeof WCA_EVENT_ORDER[number];
  recognition?: VerifiedVideoDraft;
  onReady: (result?: VerifiedVideoDraft) => void;
  onApply?: (result: VerifiedVideoDraft) => void;
  onUse?: (file: File, draft?: VerifiedVideoDraft) => void;
}

export default function SubmitVideoReview({ file, onReplace, onClose, event, solution, scramble, solveSeconds, captionScramble, reviewEvent,
  recognition, onReady, onApply, onUse }: Props) {
  const t = useT();
  const [mode, setMode] = useState<VideoToolMode>('detector');
  const [skipFailedSpans, setSkipFailedSpans] = useState(true);
  const [selection, setSelection] = useState<VideoReconHandoff>();
  const input = selection?.file === file ? selection : undefined;
  const editRange = () => setSelection(undefined);
  function captions(review?: VideoReviewSurface) {
    return <VideoReviewCaptions file={file} review={review} selection={review ? undefined : input} event={event} solution={solution}
      recognition={recognition} scramble={captionScramble} onApply={onApply} onUse={onUse} />;
  }
  if (!reviewEvent) return captions();
  const detectorEvent = VIDEO_EVENTS.find(id => id === reviewEvent);
  const options = detectorEvent
    ? videoPuzzle(detectorEvent) === '333' &&
      <ReviewRecoveryOptions scramble={scramble} enabled={skipFailedSpans} onChange={setSkipFailedSpans} />
    : <p className="video-recon-muted" role="status">{t(
      '当前项目暂不支持自动识别，可以播放视频并手动填写解法。',
      'Automatic recognition is not available for this event yet. You can watch the video and enter the solution manually.',
    )}</p>;
  return <VideoToolsWorkspace title={tr(PAGE_META['frame-count'].title)} mode={mode} setMode={setMode}
    reviewEvent={detectorEvent} submission={{
      file, onReplace, onClose, onEditRange: editRange, manual: !detectorEvent, scramble: scramble.trim(), solveSeconds, options,
      picker: { event: reviewEvent, locked: true, hint: true },
      onBegin: next => {
        if (detectorEvent) onReady(undefined);
        setSelection(next);
      },
    }}>
    {input && (detectorEvent
      ? <VideoReconWorkspace mode={mode === 'detector' ? mode : null} reviewEvent={detectorEvent}
          submission={{ ...input, scramble, captions, skipFailedSpans, onReady, onApply, onEditRange: editRange }} />
      : <>
          <button type="button" className="btn-secondary" onClick={editRange}>{t('调整区间', 'Adjust range')}</button>
          {captions()}
        </>)}
  </VideoToolsWorkspace>;
}
