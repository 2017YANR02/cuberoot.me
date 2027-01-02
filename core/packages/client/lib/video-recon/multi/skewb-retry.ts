import type { InputCrop } from '../engine/source-crop';
import type { playTurns } from './geometry';
import { createAnalyzer, verifiedRetry } from './analysis';
import { reviewFrames } from './decode';
import { supportsExtraFrames, type ReviewSampling } from './review-sampling';
import type { MultiProgress, MultiResult, MultiReviewRequest } from './types';

// The second decoder sees a square region. Return camera coordinates in
// the original view so the replay follows the hands in the source movie.
function restoreView(d: NonNullable<MultiResult['diagnostics']>, crop: InputCrop) {
  const scale = crop.width / d.width;
  for (const { pose } of d.track) {
    pose[0] = crop.x + pose[0] * scale;
    pose[1] = crop.y + pose[1] * crop.height / d.height;
    pose[2] *= scale;
  }
  d.width = crop.sourceWidth;
  d.height = crop.sourceHeight;
}

/** A distant diagonal can be smaller than one sample on the first pass.
 * Read the pixels again from the original movie, retaining only the region
 * estimate. Never overwrite a user selection or a successful primary read. */
export function skewbRetry(request: MultiReviewRequest, update: (progress: MultiProgress) => void, replay?: typeof playTurns) {
  const { event, start, end, scramble, transform } = request;
  const eligible = event === 'skewb' && !!scramble.trim() && supportsExtraFrames(event, end - start) &&
    !request.crop && !transform?.rotation && !transform?.flipH && !transform?.flipV;
  // Decoding accounts for 65%. Reserve half the remainder for refocusing.
  const retryShare = (1 - .65) / 2;
  const progress = (p: MultiProgress) => {
    if (!eligible || p.fraction <= .65) return update(p);
    if (p.phase !== 'verifying') update({ ...p, fraction: .65 + (p.fraction - .65) / 2 });
  };

  async function refocus(window: InputCrop, sampling?: ReviewSampling) {
    const { x, y, width, height, sourceWidth: w, sourceHeight: h } = window;
    const crop = { x: x / w, y: y / h, width: width / w, height: height / h };
    const report = (p: MultiProgress) => {
      if (p.phase !== 'verifying') update({ ...p, fraction: 1 - (1 - p.fraction) * retryShare });
    };
    const second = createAnalyzer(event, scramble, report, end - start, undefined, replay);
    let frames = 0;
    for await (const frame of reviewFrames({ ...request, crop }, sampling)) {
      second.addDense?.(frame);
      if (frame.extra) continue;
      second.add(frame);
      report({ phase: 'decoding', frames: ++frames, fraction: .65 * (frame.time - start) / (end - start) });
    }
    return second.finish();
  }

  async function finish(analyzer: ReturnType<typeof createAnalyzer>, sampling?: ReviewSampling) {
    const first = analyzer.finish();
    if (!eligible) return first;
    const window = analyzer.retryCrop?.();
    let chosen = first;
    if (window && first.status !== 'matched') {
      const began = performance.now();
      const retry = await refocus(window, sampling);
      if (verifiedRetry(retry)) {
        restoreView(retry.diagnostics, window);
        chosen = retry;
      }
      if (chosen.diagnostics) {
        chosen.diagnostics.attempts = [...(first.diagnostics?.attempts ?? []),
          ...(retry.diagnostics?.attempts ?? []).map(a => ({ ...a, method: 'focus-' + a.method }))];
      }
      chosen.elapsedMs = first.elapsedMs + (performance.now() - began);
    }
    update({ phase: 'verifying', frames: chosen.frames, fraction: 1 });
    return chosen;
  }
  return { progress, finish };
}
