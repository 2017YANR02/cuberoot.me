import { outerActions, type GridEvidence } from './grid-readout';
import { beforeTurn, layerPlan } from './last-layer-plans';
import { support, type LayerSampler } from './last-layer-pose';
import type { LayerAlignment, PoseCache } from './last-layer-refine';

/** A pre-AUF is not implied by the algorithm. Require repeated observations
 * before it, a winning alternative to all three other alignments, and an
 * actual change of the visible side strip at entry. */
export function withInitialTurn(
  best: LayerAlignment, rows: GridEvidence[], sampler: LayerSampler, cache: PoseCache,
): LayerAlignment {
  const { plan, intervals } = best;
  const stop = intervals[0].from;
  if (stop < 4) return best;
  const post = plan.states[0], readPost = cache(post);
  const ends = outerActions.filter(t => !t.setupOnly && t.token[0] === plan.top);
  const variants = [post, ...ends.map(t => beforeTurn(post, t))];
  const after = sampler.probe(rows[stop], readPost(stop).pose);
  const fits = variants.map(cache);
  const begin = Math.max(0, stop - 7);
  const choices = ends.map((turn, k) => {
    const state = variants[k + 1], read = fits[k + 1];
    let margin = 0, count = 0, goodness = 0, last = -1;
    for (let i = begin; i < stop; i++) {
      const target = read(i);
      const probe = sampler.probe(rows[i], target.pose);
      const hit = support(probe, state);
      const runner = Math.max(...variants.map(s => s === state ? -Infinity : support(probe, s)));
      const alternate = Math.max(...fits.map(other => other === read ? -Infinity : other(i).score));
      const benefit = target.score - alternate;
      goodness += benefit;
      margin += hit - runner;
      if (benefit > .025 && hit > runner + .3 && hit > .72 * probe.mass) {
        count++;
        last = i;
      }
    }
    const change = support(after, post) - support(after, state);
    return { turn, margin, count, goodness, last, change };
  }).sort((a, b) => b.goodness - a.goodness);
  const a = choices[0];
  if (a.count < 3 || a.margin < 2 || a.goodness < .19 || a.last < stop - 3 || a.change < .55) return best;
  const half = a.turn.token.endsWith('2');
  const from = Math.min(a.last, stop - (half ? 3 : 2));
  if (from < 0 || rows[stop].frame.time - rows[from].frame.time > .25) return best;
  return {
    ...best, plan: layerPlan(plan.name, plan.top, plan.body, [a.turn, ...plan.turns]),
    intervals: [{ from, to: stop }, ...intervals], middle: [undefined, ...best.middle],
  };
}
