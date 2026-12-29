'use client';

import dynamic from 'next/dynamic';
import { VideoReviewCaptions } from '../../video-recon/VideoReviewCaptions';
import '../../video-recon/video-recon.css';
import type { VideoReviewSurface } from '../../video-recon/VideoReconClient';
import type { VerifiedVideoDraft } from '../../video-recon/VideoSolveAnalysis';

const VideoReconWorkspace = dynamic(() => import('../../video-recon/VideoReconClient').then(m => m.VideoReconWorkspace));

interface Props {
  file: File;
  event?: string;
  solution: string;
  scramble: string;
  captionScramble: string;
  reviewEvent?: '333' | '333oh';
  recognition?: VerifiedVideoDraft;
  onReady: (result?: VerifiedVideoDraft) => void;
  onApply?: (result: VerifiedVideoDraft) => void;
  onUse?: (file: File, draft?: VerifiedVideoDraft) => void;
}

export default function SubmitVideoReview({ file, event, solution, scramble, captionScramble, reviewEvent,
  recognition, onReady, onApply, onUse }: Props) {
  function captions(review?: VideoReviewSurface) {
    return <VideoReviewCaptions file={file} review={review} event={event} solution={solution}
      recognition={recognition} scramble={captionScramble} onApply={onApply} onUse={onUse} />;
  }
  if (!reviewEvent) return captions();
  return <VideoReconWorkspace mode="detector" reviewEvent={reviewEvent} submission={{ file, scramble, captions, onReady, onApply }} />;
}
