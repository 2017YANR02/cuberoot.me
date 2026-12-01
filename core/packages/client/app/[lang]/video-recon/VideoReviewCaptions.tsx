import type { ComponentProps } from 'react';
import CaptionEditor from '../recon/submit/ReconCaptionDialog';
import type { VideoReviewSurface } from './VideoReconClient';

type Props = Omit<ComponentProps<typeof CaptionEditor>, 'solution' | 'onApply' | 'onUse'> & {
  solution?: string;
  onApply?: (draft: NonNullable<VideoReviewSurface['verifiedDraft']>) => void;
  onUse?: (file: File, draft?: VideoReviewSurface['verifiedDraft']) => void;
};

export function VideoReviewCaptions({ review, solution = '', recognition, scramble, onApply, onUse, ...source }: Props) {
  const draft = review?.verifiedDraft;
  const preview = review?.previewDraft;
  const timed = preview ?? draft ?? recognition;
  return <CaptionEditor {...source} review={review} solution={preview?.solution ?? draft?.solution ?? solution} recognition={timed}
    scramble={scramble || timed?.inferredScramble || ''} onApply={!preview && draft && onApply ? () => onApply(draft) : undefined}
    onUse={!preview && onUse ? video => onUse(video, draft) : undefined} />;
}
