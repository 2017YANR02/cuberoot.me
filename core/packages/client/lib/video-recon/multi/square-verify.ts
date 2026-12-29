import type { SquareProjector } from './square-camera';
import type { SquareMotion } from './square-motion';
import { rangeOf, type SquarePath } from './square-path';
import { expand, shift, solved } from './square-state';

const { min, max, abs } = Math;

/** A speed solve may finish with a ring one 30-degree unit off. Never
 * silently add that turn to close the mathematical path. Compare the
 * visible ending under neighbouring offsets while keeping the inferred
 * physical opening and all earlier observations unchanged. */
export function checkSquareOffset(motion: SquareMotion, path: SquarePath, projector: SquareProjector) {
  const { samples, end } = motion;
  const begin = max(path.cuts[path.cuts.length - 1] + 2, end - 8);
  const finish = min(end + 4, samples.length);
  if (finish - begin < 5) return false;
  const candidates = [];
  for (const a of [0, 1, 11]) for (const b of [0, 1, 11]) {
    const state = shift(solved, a, b), stickers = expand(state);
    // An unobserved ring must not acquire a second offset merely because
    // its edge is hidden behind a hand in the final view.
    let score = -(Number(!!a) + Number(!!b)) * .15 * (finish - begin), visible = 0;
    for (let i = begin; i < finish; i++) {
      const { frame, pose } = samples[i];
      const fit = projector.fit(frame, pose, stickers, false, true);
      score += fit.score;
      if (fit.mass >= 6 && fit.agreement >= .87) visible++;
    }
    candidates.push({ a, b, score, visible, state });
  }
  const exact = candidates[0];
  candidates.sort((a, b) => b.score - a.score);
  const best = candidates[0];
  if (best === exact || best.visible < 3 || best.score - exact.score < max(3, .4 * (finish - begin)) ||
    best.score - candidates[1].score < max(2, .24 * (finish - begin))) return false;
  const step = path.steps[path.steps.length - 1];
  step.a = (step.a + best.a) % 12;
  step.b = (step.b + best.b) % 12;
  step.after = best.state;
  return true;
}

/** A replayable sequence is not itself evidence. Recheck visibility,
 * agreement, timing and opening and ending anchors on the actual frames. */
export function verifySquare(motion: SquareMotion, path: SquarePath, projector: SquareProjector, dense = false) {
  const { samples, start, end } = motion;
  const { cuts, steps } = path;
  const fits = new Float32Array(samples.length);
  let seen = 0, matches = 0, sum = 0;
  const support = steps.map((step, j) => {
    const { begin, finish } = rangeOf(motion, cuts, j);
    const before = expand(step.before), after = expand(step.after);
    const scores = [];
    let gain = 0, best = -Infinity, at = begin;
    for (let i = begin; i < finish; i++) {
      const { frame, pose } = samples[i];
      const a = projector.fit(frame, pose, before, false, true);
      const b = projector.fit(frame, pose, after, false, true);
      scores.push({ a, b });
      const prior = .085 * min(6, abs(i - step.at));
      if (gain - prior > best) { best = gain - prior; at = i; }
      gain += max(-1, a.score) - max(-1, b.score);
    }
    if (gain - .085 * min(6, abs(finish - step.at)) > best) at = finish;
    let peak = 0, mass = 0, portion = 0;
    // Vote once per 30 Hz observation window, even on a dense stream.
    // Pick by visible sticker area only, independently of colour match.
    let strongest = 0, witness = 0;
    for (let k = 0; k < scores.length; k++) {
      const i = begin + k;
      const value = i < at ? scores[k].a : scores[k].b;
      const usable = value.coverage >= .32 && value.mass >= 4;
      fits[i] = value.agreement;
      // Samples within half a normal frame of a cut show two tilted
      // slabs. They inform timing above, but neither static projection
      // is a valid colour reference there.
      const turning = dense && scores.length >= 4 && (
        (j > 0 && samples[i].time - samples[cuts[j - 1]].time < .024) ||
        (j < cuts.length && samples[cuts[j]].time - samples[i].time < .024));
      if (turning && k === 0) continue;
      if (usable && !turning) {
        const w = min(1, value.mass / 9);
        mass += w;
        portion += w * value.agreement;
        peak = max(peak, value.agreement);
        if (strongest < value.mass) {
          strongest = value.mass;
          witness = value.agreement;
        }
      }
      if (!dense || k % 2 || k === scores.length - 1) {
        if (turning && !(k % 2)) continue;
        seen++;
        sum += witness;
        if (witness >= .67) matches++;
        strongest = witness = 0;
      }
    }
    return { at, peak, agreement: portion / max(1, mass) };
  });

  const opening = samples[0].focused ? samples[0] : samples.slice(0, start).find(row => row.table);
  const table = opening?.table && projector.direct(opening.frame, opening.table, steps[0].before);
  const matchingTable = !!table && table.mass >= 6 && table.agreement >= .88;
  const still = !table && start > 3 &&
    projector.fit(samples[0].frame, samples[0].pose, expand(steps[0].before));
  const starting = matchingTable || (!table && support[0].peak >= .84 && support[0].agreement >= .65 &&
    (!still || (still.mass >= 6 && still.agreement >= .85)));
  let anchor = end, finishScore = 0, finished = 0;
  const final = expand(steps[steps.length - 1].after);
  for (let i = cuts[cuts.length - 1] + 1; i <= min(end + 4, samples.length - 1); i++) {
    const sample = samples[i];
    const fit = projector.fit(sample.frame, sample.pose, final);
    if (fit.mass < 6 || fit.coverage < .44) continue;
    if (fit.score > finishScore) { anchor = i; finishScore = fit.score; }
    if (fit.agreement >= .82 && fit.score > 1.65) finished++;
  }
  const ending = finished >= 2 && finishScore >= 2.7;
  const count = max(1, seen);
  const matchFraction = matches / count, agreement = sum / count;
  // Require distinct observations in chronological order. Otherwise two
  // neighbouring path cuts can both claim the very same feature peak.
  let observation = 0;
  const supported = cuts.map(cut => {
    while (observation < motion.likely.length && motion.likely[observation] < cut - 2) observation++;
    if (observation === motion.likely.length || motion.likely[observation] > cut + 2) return false;
    observation++;
    return true;
  });
  const temporal = supported.filter(Boolean).length / max(1, cuts.length, motion.likely.length);
  const margin = min(...steps.map(step => step.margin));
  const strong = support.filter(s => s.peak >= .74 && s.agreement > .57).length / steps.length;
  const coverage = samples.filter(s => s.present > .7 && s.x > 0 && s.y > 0).length / samples.length;
  const clear = starting && ending && agreement >= .75 && matchFraction >= .74 &&
    temporal === 1 && margin >= 2.5 && strong >= .90 && coverage >= .8;
  return {
    clear, starting, ending, table, anchor, finishScore, fits, support, supported,
    coverage, matchFraction, agreement, temporal, strong, margin,
  };
}
