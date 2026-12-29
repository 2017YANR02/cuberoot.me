import { SEARCH_MEMORY_ERROR } from '../pose-fitter/runtime/search-memory.mjs';
import { RECONSTRUCTION_TIMEOUT_MS, type MoveSearchResult } from './move-search-types';
import type { FrameIssue } from './review-diagnostic';

export type OpeningResample = NonNullable<MoveSearchResult['opening_resample']>;

/** One more sampling phase can separate a fast pickup from the first turns.
 * Only admit short high-rate clips with a weak early view. A later search
 * failure or an unrelated decode error should not repeat video inference. */
export function openingResample(
  source: { videoEvent: string; sourceFps: number; solveStart: number; solveEnd: number;
    initialScramble: string; openingHoldSeconds: number },
  firstMs: number, result: MoveSearchResult | undefined, error: string, issues: () => FrameIssue[],
): OpeningResample | undefined {
  if (source.videoEvent !== '333' && source.videoEvent !== '333oh') return;
  if (source.sourceFps < 60 || source.solveEnd - source.solveStart > 15 || source.openingHoldSeconds ||
      firstMs > RECONSTRUCTION_TIMEOUT_MS - 8000) return;
  const known = !!source.initialScramble.trim();
  const rejections = result?.opening_diagnostic?.rejections;
  const early = (time: number) => time >= source.solveStart && time <= source.solveStart + 1;
  if (known) {
    if (error !== SEARCH_MEMORY_ERROR) return;
  } else if (error || !rejections?.length ||
    !rejections.every(row => row.reason === 'opening_support' && row.at_ms != null && early(row.at_ms / 1000))) return;
  if (!issues().some(issue => early(issue.timestamp) && (issue.reason === 'uncertain' || issue.reason === 'missing'))) return;
  return {
    reason: known ? 'memory_limit' : 'opening_support', offset_ms: 1000 / source.sourceFps,
    first_frames: result?.frames_received ?? 0, first_ms: Math.round(firstMs),
  };
}
