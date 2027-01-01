import type { SquareMotion } from './square-motion';

const { min, max, abs } = Math;
const clamp = (x: number, low = 0) => min(1, max(low, x));
export const MAX_CUTS = 26;

export interface SquareStages {
  shape: number;
  oriented: number;
  /** A second permutation algorithm may start from re-oriented caps. */
  next?: number;
  /** Two phase-shifted observations per 30 Hz interval. */
  dense?: boolean;
}

type Schedule = SquareStages & { score: number; cuts: number[] };

/** A whole-puzzle look at the underside can produce two strong tilt
 * peaks. Discount the pair if it is accompanied by an unusually wide
 * yaw and a loss of the waist, without a strong relative slice angle. */
function inspectPair({ samples, peaks }: SquareMotion, cuts: number[]) {
  const cost = (i: number) => peaks[i].weight + .5 * abs(peaks[i].direction) - .48 * samples[i].alignment;
  let lowest = Infinity, remove = -1;
  for (let j = 0; j + 1 < cuts.length; j++) {
    const a = cuts[j], b = cuts[j + 1];
    if (b - a > 14) continue;
    let wide = 0, visible = 0;
    for (let i = a + 1; i < b; i++) {
      wide += max(0, abs(samples[i].pose.yaw) - .32);
      if (samples[i].alignment > .5 && abs(samples[i].waist) > .4) visible++;
    }
    const score = cost(a) + cost(b) - wide;
    if (score >= lowest) continue;
    lowest = score;
    remove = wide > .8 && score < 2.3 && visible <= 1 ? j : -1;
  }
  if (remove >= 0) cuts.splice(remove, 2);
}

function multipleStages(motion: SquareMotion, cuts: number[], dense: boolean): Schedule | undefined {
  if (!dense) inspectPair(motion, cuts);
  const { samples } = motion, count = cuts.length;
  const pause = (i: number) => Math.log(1 + max(0, samples[cuts[i]].time - samples[cuts[i - 1]].time - .12) * 5);
  let best: Schedule | undefined;
  for (let shape = 2; shape <= min(count, 7); shape++) {
    for (let oriented = shape; oriented <= min(count - 1, shape + 6); oriented++) {
      for (let next = oriented; next <= count - 2; next++) {
        if (count - next > 8 || next - oriented > 8 || next === oriented + 1) continue;
        const score = 1.4 * pause(shape) + (oriented > shape ? 1.3 * pause(oriented) : 0) +
          (next > oriented ? pause(next) - .12 : 0) - .1 * max(0, oriented - shape - 4);
        const rank = dense ? score - .27 * max(0, count - next - 6) - .1 * max(0, next - oriented - 6) : score;
        if (!best || rank > best.score) best = { cuts, shape, oriented, next, score: rank, dense };
      }
    }
  }
  return best;
}

/**
 * Use the two physical orientations of the moving slab as hidden states.
 * A slice changes the orientation exactly once. A long uninterrupted
 * observation of the same waist is evidence against an extra slice.
 * This pass does not inspect any initial-state stickers or solve records.
 */
export function squareCadence(
  motion: SquareMotion, dense = false, even = false,
): (Schedule & { alternative?: Schedule }) | undefined {
  const { samples, start, end, peaks, movement, likely } = motion;
  const n = samples.length;
  const multiple = dense || likely.length >= 15;
  const limit = multiple ? MAX_CUTS : 19;
  const supportWeight = dense ? .05 : multiple ? .24 : .44;
  const penalty = dense ? 1.30 : multiple ? 1.28 : 1.42;
  const prefix = [0];
  for (const row of samples) {
    const signed = clamp(row.parity + .55 * row.waist, -1);
    const visible = (.36 + .64 * clamp(row.alignment)) * (.3 + .7 * clamp(abs(row.tiltCosine)));
    prefix.push(prefix[prefix.length - 1] + signed * visible);
  }
  const positions = [start];
  const strength = peaks.map(({ weight, direction }, i) => {
    if (!multiple || dense) return weight;
    // Dense bursts favour relative rotation. For a weak peak require
    // local pixel change as well as a plausible pair of slab poses.
    const energy = (movement[i].motion + movement[min(i + 1, n - 1)].motion) * .5;
    const boost = .22 * clamp(energy - 3.5, -1) * clamp((1.15 - weight) * 2.5);
    const side = max(0, abs(samples[i].pose.yaw) - .24);
    return weight + boost - .18 * clamp(samples[i].alignment, -1) - 1.8 * side * max(.2, .95 - abs(direction));
  });
  for (let i = start + 3; i <= end - 2; i++) if (strength[i] >= .57) positions.push(i);
  if (positions.length < 4 || positions.length > 240) return;
  let best: Schedule | undefined;
  let longest: { score: number; cuts: number[] } | undefined;
  let runnerUp: typeof longest;
  for (const initial of even ? [1] : [1, -1]) {
    const stride = limit + 1;
    const scores = new Float64Array(n * stride).fill(-Infinity);
    const prev = new Uint16Array(scores.length);
    scores[start * stride] = 0;
    for (const i of positions) {
      for (const j of positions) {
        if (j > i - 3) break;
        const dt = samples[i].time - samples[j].time;
        const support = (prefix[i] - prefix[j + 1]) * supportWeight;
        const reversal = peaks[i].direction * peaks[j].direction * clamp(1.75 - dt * 5);
        const local = strength[i] - penalty - max(0, .11 - dt) * 3 - .5 * reversal;
        for (let k = 0; k < limit; k++) {
          const value = scores[j * stride + k] + local + (k % 2 ? -initial : initial) * support;
          const slot = i * stride + k + 1;
          if (value > scores[slot]) {
            scores[slot] = value;
            prev[slot] = j;
          }
        }
      }
    }
    // A visible solved ending has even parity. Infer the number of
    // slices and weak stage priors independently of their angular turns.
    for (let count = 3; count <= limit; count++) {
      if (count % 2 !== Number(initial < 0)) continue;
      let peak = -Infinity, last = 0;
      for (const j of positions) {
        const value = scores[j * stride + count] + supportWeight * (prefix[end + 1] - prefix[j + 1]);
        if (value > peak) { peak = value; last = j; }
      }
      if (!last) continue;
      const cuts: number[] = [];
      for (let k = count; k > 0; k--) {
        cuts.unshift(last);
        last = prev[last * stride + k];
      }
      if (multiple) {
        if (!longest || peak > longest.score) {
          runnerUp = longest;
          longest = { score: peak, cuts };
        } else if (!runnerUp || peak > runnerUp.score) runnerUp = { score: peak, cuts };
        continue;
      }
      const pause = (index: number) => {
        if (index >= count) return 0;
        const dt = samples[cuts[index]].time - samples[cuts[index - 1]].time;
        // Cap the benefit so dropping a whole burst cannot improve a
        // schedule merely by making one pause look very long.
        return min(1.3, Math.log(1 + max(0, dt - .12) * 5));
      };
      for (let shape = 2; shape <= min(count, 7); shape++) {
        for (let oriented = shape; oriented <= min(count, shape + 6); oriented++) {
          if (count - oriented > 8) continue;
          const score = peak + 1.7 * pause(shape) + (oriented === shape ? 0 : 1.5 * pause(oriented)) -
            .18 * max(0, 2 - (oriented - shape));
          if (!best || score > best.score) best = { cuts, score, shape, oriented };
        }
      }
    }
  }
  if (!longest) return best;
  const schedule = multipleStages(motion, longest.cuts, dense);
  // A rapid triple slice and one broad peak have the same slab parity.
  // Keep at most one competing timing when the gap is less than a tenth
  // of one slice penalty. No opening state is used to select either path.
  if (schedule && dense && runnerUp && Math.abs(longest.cuts.length - runnerUp.cuts.length) === 2 &&
      longest.score - runnerUp.score < penalty / 10) {
    return { ...schedule, alternative: multipleStages(motion, runnerUp.cuts, dense) };
  }
  return schedule;
}
