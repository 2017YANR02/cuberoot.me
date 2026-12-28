import { ReviewFailurePanel, reviewFailureMessage } from '@cuberoot/timer-ui/video/review';
import { useT } from '@/hooks/useT';
import { failureReason, reviewDiagnostic } from '@/lib/video-recon/engine/review-diagnostic';
import { RECONSTRUCTION_TIMEOUT_MS, type MoveSearchResult } from '@/lib/video-recon/engine/move-search-types';

export function reconstructionFailure(result: MoveSearchResult | undefined, error: string, t: ReturnType<typeof useT>) {
  return reviewFailureMessage({ outcome: failureReason(result, error), sourceFps: 0,
    status: result?.status, opening: result?.opening_diagnostic }, t, RECONSTRUCTION_TIMEOUT_MS);
}

export function ReviewFailure({ view, lastMoveTime, onSeek }: {
  onSeek?(seconds: number): void;
  view: Parameters<typeof reviewDiagnostic>[0];
  lastMoveTime?: string;
}) {
  return <ReviewFailurePanel report={{ ...reviewDiagnostic(view), partial: view.searchResult?.partial_review }} t={useT()} error={view.searchError}
    onSeek={onSeek} lastMoveTime={lastMoveTime} timeoutMs={RECONSTRUCTION_TIMEOUT_MS} />;
}
