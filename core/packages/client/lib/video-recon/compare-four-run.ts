import { cleanReconAlgText, spaceReconCubeMoves } from '@cuberoot/shared/recon-completion';
import type { VideoRunDraft } from '@cuberoot/shared/recon-video-run';
import { scoreFourReplay } from './score-four-replay';
import type { MultiResult } from './multi/types';

/** Score only after detection. No reference text is passed to the worker.
 * Without source FPS the trace reports the frame within the selected clip. */
export async function compareFourRun(draft: VideoRunDraft, play: MultiResult, solution: string,
  fps?: number, differences?: { step: number; time: number }[]) {
  if (draft.event !== '4x4' || !solution.trim()) return;
  const ref = spaceReconCubeMoves(cleanReconAlgText(solution)).trim().split(/\s+/)
    .map(word => word.replace(/^([23]?[RLUDFBrludfb]w?|[xyz])3('?)$/, (_, base, prime) => base + (prime ? '' : "'")))
    .join(' ');
  if (draft.outcome === 'failed' && draft.issue && draft.scramble === play.scramble && play.failure?.tracks?.length) {
    try {
      const { compareFourFailure } = await import('./compare-four-failure');
      const gap = compareFourFailure(play, ref);
      if (gap && gap.time >= draft.start && gap.endTime <= draft.end) draft.issue.gap = gap;
    } catch {
      // An incomplete reference or trace must not prevent saving the original failure.
    }
    return;
  }
  if (draft.outcome !== 'matched') return;
  const check = await scoreFourReplay(play, draft.scramble, ref).catch(() => undefined);
  if (!check) {
    draft.issue = { code: 'reference-unavailable', stage: 'comparison' };
    return;
  }
  if (!check.solved || !check.timeline || !check.initial || check.referenceSource) throw Error('Unverified replay');
  draft.comparison = { hits: check.hits, expected: check.expected };
  const first = check.detail.find(d => !d.matched);
  if (!first) return;
  const i = first.turn - 1;
  const time = differences?.find(d => d.step === first.turn)?.time ?? first.at;
  const through = check.detail[i + 1]?.matched ? i + 2 : i + 1;
  const part = check.detail.slice(i, through);
  const frame = play.frameTimes?.findIndex(t => t >= time - 1e-6);
  draft.issue = {
    code: 'step-difference', stage: 'comparison', step: first.turn, through, time,
    frame: fps ? Math.round(time * fps) : frame != null && frame >= 0 ? frame : undefined,
    ...(!fps && frame != null && frame >= 0 ? { clipFrame: true as const } : {}),
    actual: part.map(d => d.actual).join(' '), expected: part.map(d => d.expected || '').join(' '),
  };
}

