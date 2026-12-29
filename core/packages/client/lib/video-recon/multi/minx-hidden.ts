import type { SpanEvidence } from './evidence';
import { percentile, type Interval, type Track } from './motion';
import { imageChange, type Observation } from './pixels';

/** A regular succession of short flicks with pauses is a good candidate
 * for full motion search, even when a shorter suffix can be read first. */
export function separatedFlicks(frames: Observation[]) {
  if (frames.length < 90) return false;
  const { width, height } = frames[0];
  const area = { x: width / 2, y: height / 2, size: Math.min(width, height) * .86, confidence: 1 };
  const values: number[] = [];
  const step = Math.max(1, Math.floor(frames.length / 380));
  for (let i = 1; i < frames.length; i += step) values.push(imageChange(frames[i - 1], frames[i], area));
  const quiet = percentile(values, .12);
  return quiet < .028 && percentile(values, .77) > Math.max(.03, quiet * 3);
}

/** At a face-on angle one back layer of the dodecahedron can have zero
 * visible stickers. A gap offers the search a hold or a hidden turn.
 * The latter costs evidence until a subsequent turn exposes the stickers.
 * Never fill the opening, ending, or a long rest from tempo alone. */
export function backIntervals(intervals: Interval[], track: Track[]) {
  if (intervals.length < 15) return intervals;
  const width = percentile(intervals.map(step => step.to - step.from), .5);
  const gaps = intervals.slice(1).map((step, i) => step.from - intervals[i].to);
  const rest = percentile(gaps, .5);
  const periods = intervals.slice(1).map((step, i) => step.from - intervals[i].from)
    .filter(n => n <= Math.ceil(width * 1.8));
  const period = periods.reduce((sum, x) => sum + x, 0) / Math.max(1, periods.length);
  if (periods.length < .8 * intervals.length || period < 3 || width < 3) return intervals;
  const result: Interval[] = [];
  for (let i = 0; i < intervals.length; i++) {
    const left = intervals[i];
    result.push(left);
    const gap = gaps[i];
    if (!gap || gap < .88 * period || gap > 2.5 * period + rest) continue;
    const count = Math.max(1, Math.round((gap - rest) / period));
    const hop = (gap - rest) / count;
    for (let j = 0; j < count; j++) {
      const from = Math.round(left.to + rest + j * hop);
      const to = Math.round(left.to + (j + 1) * hop);
      if (to - from < 2 || track[to].frame.time - track[from].frame.time > .4) continue;
      result.push({ from, to, peak: Math.round((from + to) / 2), hidden: true });
    }
  }
  return result;
}

export function restrictHidden(span: SpanEvidence) {
  // Do not add any visible turn without corresponding pixel motion.
  span.choices = span.choices.filter(action =>
    action.slots.every(i => span.start.visible[i] < .1 && span.end.visible[i] < .1));
  for (const choice of span.choices) {
    // A regular single-turn gap favours 72 over 144 degrees. Record
    // the timing uncertainty even when the net permutation is unique.
    if (choice.turn.token.includes('2')) choice.penalty += .8;
  }
}
