import { RECONSTRUCTION_TIMEOUT_MESSAGE, type MoveSearchResult } from './move-search-types';
import { SEARCH_MEMORY_ERROR } from '../pose-fitter/runtime/search-memory.mjs';
import type { SavedVideoResult } from './video-result-cache';

export type FrameIssue = {
  index: number;
  timestamp: number;
  reason: 'skipped' | 'gap' | 'missing' | 'uncertain';
};

export function reviewIssues(rows: readonly SavedVideoResult[], result: MoveSearchResult | undefined, clockFps: number) {
  const spans = result?.problem_spans ?? result?.opening_diagnostic?.rejections ?? [];
  const flagged = new Set(result?.flagged_frames?.map(f => f.frame));
  const issues: FrameIssue[] = [];
  rows.forEach(({ timestamp, result: frame }, index) => {
    const ms = Math.round(timestamp * 1000);
    // Both endpoints are confirmed. Use the actual sample timeline even at variable frame rates.
    const inside = (s: { from_ms?: number | null; at_ms?: number | null }) =>
      s.from_ms != null && s.at_ms != null && s.from_ms < ms && ms < s.at_ms;
    const pose = frame.fittedPose;
    const reason = result?.skipped_spans?.some(inside) ? 'skipped'
      : spans.some(inside) ? 'gap'
      : frame.trackingLost || frame.fittingError || !pose?.bank.length ? 'missing'
      : pose.pose_geometry_flag_reason || pose.pose_flag_reason || flagged.has(Math.round(timestamp * clockFps)) ? 'uncertain'
      : undefined;
    if (reason) issues.push({ index, timestamp, reason });
  });
  return issues;
}

// These are cumulative durations. Decoding, inference and fitting can overlap.
// A retry can reuse earlier observations, which should not count as new work.
export function reviewProfile(rows: readonly SavedVideoResult[], startedAt: number) {
  let graphRuns = 0;
  let frames = 0, bboxRuns = 0, poseRuns = 0, bbox = 0, pose = 0, acquire = 0, pacing = 0, detector = 0;
  let provider: string | undefined;
  for (const { result } of rows) {
    const p = result.pipeline;
    if (!p || p.detectorStartedAtMs < startedAt) continue;
    frames++;
    if (result.bboxMs != null) { bboxRuns++; bbox += result.bboxMs; }
    if (result.poseMs != null) { poseRuns++; pose += result.poseMs; }
    if (result.profile?.pose?.graphCapture) graphRuns++;
    provider ??= result.profile?.pose?.executionProvider;
    acquire += p.acquireMs ?? 0;
    pacing += p.pacingMs ?? 0;
    detector += p.detectorCompletedAtMs - p.detectorStartedAtMs;
  }
  return { frames, provider, bboxRuns, poseRuns, ...(graphRuns && { graphRuns }), bboxMs: Math.round(bbox), poseMs: Math.round(pose),
    acquireMs: Math.round(acquire), pacingMs: Math.round(pacing), detectorMs: Math.round(detector) };
}

export type ReviewTiming = { totalMs: number; processingMs: number; complete: boolean };

type Review = {
  sourceFps: number;
  solveStart: number;
  solveEnd: number;
  searchError: string;
  searchResult?: MoveSearchResult;
  initialScramble: string;
  skipFailedSpans?: boolean;
  frameIssues?: FrameIssue[];
  analysisProfile?: ReturnType<typeof reviewProfile>;
  videoSize?: { width: number; height: number };
};

export function failureReason(result?: MoveSearchResult, error = '') {
  if (error === SEARCH_MEMORY_ERROR) return 'memory_limit';
  if (error === RECONSTRUCTION_TIMEOUT_MESSAGE) return 'timeout';
  if (error) return 'search_error';
  if (result?.status === 'state_limit' || result?.status === 'solved' || result?.status === 'already_solved') return result.status;
  if (result?.inference_failure === 'no_solved_end' ||
    result?.bidirectional_fallback === 'No corroborated flat solved end frame') return 'no_solved_end';
  // The retained report describes the dense pass. The final retry may
  // have stopped on budget before the candidate could be checked.
  if (result?.search_attempts?.at(-1)?.status === 'state_limit') return 'state_limit';
  const details = result?.opening_diagnostic;
  if (details?.verifications_failed) return 'verification_failed';
  if (details && result?.inference_failure === 'no_supported_opening') {
    const [first] = details.rejections;
    if (!first) return 'reverse_stopped';
    if (details.rejections.every(row => row.reason === first.reason)) return first.reason;
    return 'mixed_rejections';
  }
  return result?.inference_failure ?? result?.status ?? 'unknown';
}

// An explicit allowlist keeps video, filenames, raw exceptions, scramble and solution local to the player.
export function reviewDiagnostic(view: Review, elapsed?: ReviewTiming) {
  const result = view.searchResult;
  return {
    event: 'video_recon_result', version: 1,
    outcome: failureReason(result, view.searchError),
    status: result?.status, direction: result?.search_direction,
    hasScramble: !!view.initialScramble.trim(),
    skipFailedSpans: !!view.skipFailedSpans && !view.initialScramble.trim(),
    skippedSpans: result?.skipped_spans,
    openingResample: result?.opening_resample,
    problemSpans: result?.problem_spans,
    issueCount: view.frameIssues?.length,
    analysisProfile: view.analysisProfile,
    elapsed,
    sourceFps: view.sourceFps, width: view.videoSize?.width, height: view.videoSize?.height,
    startSeconds: view.solveStart, endSeconds: view.solveEnd,
    received: result?.frames_received, prepared: result?.frames_prepared,
    evaluatedStates: result?.stats.evaluated_states,
    attempts: result?.search_attempts, opening: result?.opening_diagnostic, initialOpening: result?.initial_opening,
    timings: result?.timings, pipeline: result?.pipelineVersion,
  };
}
