import { videoScramble, type VideoRunDraft, type VideoRunIssue, type VideoRunSource } from '@cuberoot/shared/recon-video-run';
import { referenceSource, type MultiResult } from './multi/types';

export function videoRunIssue(result: MultiResult): VideoRunIssue {
  const failure = result.failure;
  const code = failure?.stage || result.issue || (result.segment ? 'segment' : 'inconsistent');
  const stage = code === 'invalid-scramble' ? 'input'
    : ['decode', 'engine', 'limit'].includes(code) || code.startsWith('local-') ? 'decoding'
    : ['no-puzzle', 'no-opening', 'no-motion', 'ambiguous-initial-state', 'insufficient'].includes(code) ? 'tracking'
    : code === 'no-finish' ? 'verifying' : 'searching';
  if (failure) {
    const { frame, lastFrame, stickerErrors, forward, reverse, candidates, paths } = failure;
    return { stage, code, frame, lastFrame, stickerErrors, forward, reverse, candidates, paths,
      clipFrame: frame == null ? undefined : true, time: frame == null ? undefined : result.frameTimes?.[frame],
      endTime: result.event === '444' && lastFrame != null ? result.frameTimes?.[lastFrame] : undefined };
  }
  const layers = result.moves.filter(move => !/^[xyz]/.test(move.token));
  const bad = layers.findIndex(move => move.uncertain);
  if (bad >= 0 && !result.segment) {
    const time = layers[bad].start;
    const frame = result.frameTimes?.findIndex(t => t >= time - 1e-6);
    return { stage, code, step: bad + 1, actual: layers[bad].token, time,
      ...(frame != null && frame >= 0 && { frame, clipFrame: true }) };
  }
  // A suffix has no known global step number. Report the edge of the gap.
  const segment = result.segment;
  return { stage, code, time: segment && (segment.kind === 'prefix' ? segment.end : segment.start) };
}

/** The caller must opt in from a specific admin review. A replay, a partial
 * segment, and an independent full read are different evidence. */
export function recognitionReceipt(solve: VideoRunSource, result: MultiResult,
  range: { start: number; end: number }, id: string): VideoRunDraft | undefined {
  if (result.savedReview || referenceSource(result) || result.status === 'inferred' ||
    !result.scramble.trim() || result.scramble.trim().replace(/\s+/g, ' ') !== videoScramble(solve) ||
    result.event !== solve.event[0].repeat(3) || !/^([2-7])x\1$/.test(solve.event)) return;
  const partial = !!result.segment || !!result.additionalSegments?.length || result.status === 'partial' ||
    result.moves.some(m => m.uncertain);
  const outcome = partial ? 'partial' : result.status;
  const algorithm = [result.initialGrip, ...result.moves.map(m => m.token)].filter(Boolean).join(' ');
  return {
    version: 1, mode: 'given', source: 'pixels', id, reconId: solve.id, event: solve.event, scramble: result.scramble,
    algorithm, outcome, engine: result.diagnostics?.version || (result.localFour ? 'four-local' : 'web'),
    elapsedMs: result.elapsedMs, frames: result.frames, start: range.start, end: range.end,
    issue: outcome === 'matched' ? undefined : videoRunIssue(result),
  };
}

