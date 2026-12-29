import { fixedReadout, samplingCaps } from './evidence';
import type { PuzzleGeometry } from './geometry';
import type { GridPoint } from './grid-continuation';
import type { GridFrame } from './grid-observation';
import { openTrack } from './grid-open-locate';
import { gridBoundaries } from './grid-open-verify';
import { openingModel } from './grid-open-votes';

function quality(point: GridPoint) {
  const crop = Math.min(1, point.coverage / .35);
  return crop * point.agreement - .32 * Math.max(0, point.shift - .45);
}

/** A single bad view is common during a flick. A sustained loss of colour
 * agreement, or an excursion onto the shirt behind the puzzle, calls for
 * another camera pass. Restart on a sharp stationary picture, not mid-turn. */
export function gridRelock(points: GridPoint[]) {
  const q = points.map(quality);
  for (let end = points.length - 1; end >= 10; end--) {
    let good = 0, value = 0;
    for (let k = end - 10; k <= end; k++) {
      value += q[k];
      if (q[k] > .77) good++;
    }
    if (good > 2 || value > 11 * .66) continue;
    for (let k = end - 2; k < points.length - 4; k++) {
      if (q[k] < .78 || points[k].action || points[k - 1].action) continue;
      if (q[k] + q[k + 1] + q[k + 2] + q[k + 3] <= 3.3) continue;
      let best = k;
      for (let i = k + 1; i <= k + 3 && !points[i].action; i++) if (q[i] > q[best]) best = i;
      return best;
    }
    return points.length - 1;
  }
  return 0;
}

export interface GridStroke {
  from: number;
  to: number;
  token: string;
  fit: number;
  margin: number;
  historyGain: number;
  gain: number;
  inferredTiming?: true;
}

/** For each action compare the preceding and following observations
 * transported through the exact NxN permutations. A turn needs positive
 * evidence on both sides, even if the recovered setup is a legal state. */
export function supportedGridPath(puzzle: PuzzleGeometry, frames: GridFrame[], points: GridPoint[]) {
  if (points.length < 4) return;
  const model = openingModel(puzzle), caps = samplingCaps(puzzle);
  const actions = new Map(model.actions.map(a => [a.turn.token, a]));
  const reads = points.map(p => fixedReadout(puzzle, caps, openTrack(frames[p.index], p.pose)));
  const path = points.map(({ index, pose, state, gain }, k) => {
    const turn = points[k - 1]?.action;
    return { index, pose, state, gain, score: 0, action: turn && actions.get(turn.token.replace("2'", '2')) };
  });
  const events = gridBoundaries({ path, reads, candidates: 0 }, model);
  let longRange: typeof events | undefined;
  if (events.length !== points.filter(p => p.action).length) return;
  const strokes: GridStroke[] = [];
  let first = gridRelock(points);
  let next = points.length;
  const n = model.n;
  for (let j = events.length - 1; j >= 0; j--) {
    const { index: k, margin, historyMargin, gain, historyGain } = events[j];
    const p = points[k - 1];
    if (k <= first || !p.action) break;
    const weak = historyMargin < .38 * n || margin < .38 * n;
    if (historyMargin <= 0 || margin <= 0 || margin + historyMargin < 2 * n ||
        historyGain < 1.05 * n || gain < 1.05 * n) {
      first = k;
      break;
    }
    if (weak) {
      // An occluded edge may remain hidden for the next several flicks.
      // Only accept if it comes back into view on a longer time scale.
      longRange ??= gridBoundaries({ path, reads, candidates: 0 }, model, .94);
      const check = longRange[j];
      if (!check || Math.min(check.margin, check.historyMargin) < n ||
          Math.min(check.gain, check.historyGain) < 2 * n) {
        first = k;
        break;
      }
    }
    let peak = 0;
    for (let i = k; i < next; i++) peak = Math.max(peak, quality(points[i]));
    if (peak < .44 && (historyMargin + margin < 3 * n || Math.min(historyGain, gain) < 3 * n)) {
      first = k;
      break;
    }
    const fit = Math.min(1, Math.max(peak, quality(p)));
    const reversal = points[k].action?.token === p.action.inverse || points[k - 2]?.action?.inverse === p.action.token;
    strokes.push({
      from: p.index, to: p.to, token: p.action.token, margin: Math.min(margin, historyMargin), fit, gain, historyGain,
      ...((weak || reversal || peak < .55) && { inferredTiming: true as const }),
    });
    next = k;
  }
  if (strokes.length < 3) return;
  const retained = points.slice(first);
  const value = retained.reduce((s, t) => s + quality(t), 0) / retained.length;
  if (value < .76) return;
  const head = retained.slice(0, 12).map(quality);
  const clear = Math.max(...head) > .82 && head.reduce((a, b) => a + b, 0) >= head.length * .69;
  const complete = first === 0 && points[0].index === 0 && clear && strokes.at(-1)!.from > 0;
  return { points: retained, value, steps: strokes.reverse(), complete };
}
