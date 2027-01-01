import { squareCadence } from './square-cadence';
import { squareMotion, type SquareMotion } from './square-motion';
import type { SquareSample } from './square-observation';

const { min, max, abs } = Math;
const clamp = (x: number) => min(1, max(0, x));

/** Compare two independently trained motion models. The burst model
 * also saw glossy black caps, overlapping ring actions and non-slicing
 * wrist inspections. A wide tilt by itself is weak evidence of a cut. */
function combine(m: SquareMotion, patches: Uint8ClampedArray[]) {
  const fast = squareMotion(m.samples, patches, m.movement);
  const { movement, samples } = m;
  return m.peaks.map((peak, i) => {
    const other = fast.peaks[i];
    const direction = abs(peak.direction) > abs(other.direction) ? peak.direction : other.direction;
    const base = peak.weight * .55 + other.weight * .45;
    const energy = .5 * (movement[i].motion + movement[min(i + 1, movement.length - 1)].motion);
    const rotation = .37 * abs(direction) + .17 * min(abs(peak.direction), abs(other.direction));
    const mismatch = .6 * max(0, abs(peak.weight - other.weight) - .34) * clamp(1.4 - abs(other.direction) * 2);
    const high = energy > 4.5 ? .34 * clamp((energy - 4.25) * .68) * clamp((1.22 - base) * 4) : 0;
    const low = .38 * clamp((3.8 - energy) * .52) * clamp(1.5 - abs(direction) * 2);
    const slow = .3 * clamp((.35 - abs(direction)) * 3) * clamp(1.6 - base);
    let steep = 0;
    for (let k = max(0, i - 7); k < min(i + 8, samples.length); k++) {
      if (abs(samples[k].pose.tilt) > 1.43) steep++;
    }
    const inspect = steep >= 2 ? 1.12 * clamp((.47 - abs(other.direction)) * 3.5) * clamp(1.65 - other.weight) : 0;
    return { weight: base + rotation + high - mismatch - low - slow - inspect, direction };
  });
}

/** Under very bright lighting a neutral grey reflection on the black
 * face can easily exceed the global white threshold. Estimate the white
 * point from the observed highlight distribution before projection. */
function whitePoint(samples: SquareSample[]) {
  const buckets = new Uint32Array(256);
  let count = 0;
  for (const { frame } of samples) {
    const { ink, light } = frame;
    for (let j = 0; j < ink.length; j += 7) {
      if ((ink[j] & 15) !== 3) continue;
      buckets[light[j]]++;
      count++;
    }
  }
  if (count < 512) return 0;
  let n = 0;
  for (let k = 255; k >= 180; k--) {
    n += buckets[k];
    if (n >= count * .06) return min(210, Math.round(k * .84));
  }
  return 0;
}

/** Align neighbouring motion votes in seconds, then decode individual
 * ring colours and poses on both streams at their exact timestamps. */
export function denseSquareMotion(
  main: SquareMotion, patches: Uint8ClampedArray[], extra: SquareSample[], extraPatches: Uint8ClampedArray[], even: boolean,
) {
  if (extra.length < .75 * main.samples.length || extra.length > main.samples.length + 1) return;
  const second = squareMotion(extra, extraPatches);
  const a = combine(main, patches), b = combine(second, extraPatches);
  let at = 0;
  const peaks = main.samples.map(({ time }, i) => {
    while (at < extra.length && extra[at].time <= time - .034) at++;
    let k = -1;
    for (let j = at; j < extra.length && extra[j].time < time + .034; j++) {
      if (k < 0 || b[j].weight > b[k].weight) k = j;
    }
    const left = a[i], right = b[k] ?? left;
    const direction = left.direction * .7 + right.direction * .3;
    const energy = .5 * (main.movement[i].motion + (second.movement[k]?.motion ?? 0));
    return { weight: left.weight * .7 + right.weight * .3 + .12 * max(0, min(1.7, energy - 4)), direction };
  });
  const schedule = squareCadence({ ...main, peaks }, true, even);
  if (!schedule) return;
  const merged = [main, second].flatMap((m, index) => m.samples.map((sample, i) => ({
    sample, index, emission: m.rows[i], peak: index ? m.peaks[i] : peaks[i], flow: m.movement[i],
  }))).sort((x, y) => x.sample.time - y.sample.time);
  const map = merged.flatMap(({ index }, i) => index ? [] : [i]);
  const remap = (cuts: number[]) => cuts.map(i => map[i]);
  const likely = remap(schedule.cuts);
  const alternative = schedule.alternative && { ...schedule.alternative, cuts: remap(schedule.alternative.cuts) };
  const samples = merged.map(r => r.sample);
  const threshold = whitePoint(samples);
  // This is the final approach on these crops. Reuse their byte arrays
  // instead of retaining a second copy of the two observation streams.
  for (const { frame: { ink, light } } of samples) {
    for (let k = 0; k < ink.length; k++) {
      if ((ink[k] & 15) === 3 && light[k] < threshold) ink[k] = 0xa0;
    }
  }
  const motion: SquareMotion = {
    start: map[main.start], end: map[main.end], likely, samples, possible: likely,
    rows: merged.map(r => r.emission), movement: merged.map(r => r.flow), peaks: merged.map(r => r.peak),
    prefix: Array(samples.length + 1).fill(0),
  };
  return { motion, schedule: { ...schedule, cuts: likely }, alternative };
}
