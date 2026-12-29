import type { EvenFrame } from './even-readout';
import type { EvenAlignment } from './even-refine';
import { phaseScores } from './even-search';
import { imageChange } from './pixels';

/** Track the local colour distribution independently of the path model.
 * A simultaneous jump of the cube and the palette, or an isolated very
 * large transition in a slow movie, can be a camera cut. Do not infer the
 * unseen turns across it. */
function profile(row: EvenFrame, side: number) {
  const { frame: { ink, width, height }, pose } = row;
  const colors = new Float32Array(6);
  for (let i = -20; i <= 20; i++) for (let j = -20; j <= 20; j++) {
    const x = (pose.x + side * i / 36) | 0, y = (pose.y + side * j / 36) | 0;
    if (x < 0 || x >= width || y < 0 || y >= height) continue;
    const code = ink[y * width + x], c = code & 15;
    if (c < 6) colors[c] += ((code >> 4) + 4) / 19;
  }
  const sum = colors.reduce((s, v) => s + v, 0);
  return colors.map(v => v / (sum + 20));
}

export function continuous(rows: EvenFrame[], side: number) {
  const motions = [0];
  let last = profile(rows[0], side);
  let distance = 0, variation = 0, motion = 0;
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i], prev = rows[i - 1], { x, y } = row.pose;
    const distribution = profile(row, side);
    const shift = Math.hypot(x - prev.pose.x, y - prev.pose.y) / side;
    const color = .5 * distribution.reduce((s, v, k) => s + Math.abs(v - last[k]), 0);
    const amount = imageChange(row.frame, prev.frame, {
      x: .5 * (x + prev.pose.x), y: .5 * (y + prev.pose.y), size: side * 1.15, confidence: 1,
    });
    if (shift > .55 && color > .36) return;
    distance += shift;
    variation += color;
    motion += amount;
    motions.push(amount);
    last = distribution;
  }
  const n = rows.length - 1;
  if (distance > .31 * n || variation > .28 * n || motion < .008 * n) return;
  // Repeated video frames in a slow-motion edit should not change the
  // mean transition size used for identifying a single large jump.
  const active = motions.filter(t => t > .01).length;
  if (motion < .33 * active && Math.max(...motions) > .57) return;
  return motions;
}

/** Compare each move against both adjacent stationary states. A middle
 * view only counts when it improves on both of them. A single occluded
 * transition between supported states is allowed, but not an unseen end
 * or a move with no time slot in the footage. */
export function verifyEven(best: EvenAlignment, rows: EvenFrame[], motions: number[]) {
  const { candidate: { plan, option }, fits, path } = best;
  const scores = phaseScores(rows, { ...option, reverse: false })(plan);
  let fit = 0, coverage = 0, changed = 0, mean = 0, raw = 0, ceiling = 0, finishScore = 0, anchor = 0;
  let terminal = 0, strongest = 0;
  const n = rows.length;
  for (let i = 0; i < n; i++) {
    const v = fits[i];
    fit += v.fit / n;
    if (v.fit > .62 && v.mass > 5) coverage += 1 / n;
    changed += Math.max(0, v.stationary) / n;
    mean += v.value / n;
    raw += scores[path[i]][i] / n;
    ceiling += Math.max(...scores.map(s => s[i])) / n;
    // A single substantial terminal view or several consistent glimpses
    // can support the anchor when fingers partly occlude the final face.
    if (path[i] === (option.reverse ? 0 : scores.length - 1) && v.mass > 2.75 && v.fit >= .855) {
      terminal += v.mass;
      strongest = Math.max(strongest, v.mass);
      if (v.fit > finishScore) { anchor = i; finishScore = v.fit; }
    }
  }
  if (fit < .81 || coverage < .76 || changed < .14 || mean < .21 || (strongest < 4.5 && terminal < 10) ||
    raw < Math.max(.055, .665 * ceiling)) return;
  const intervals = [];
  let weak = 0, halves = 0, sweeps = 0, last = 0;
  for (let j = 0; j < plan.moves.length; j++) {
    const a = plan.boundaries[j], b = plan.boundaries[j + 1];
    const from = path.findLastIndex(k => k <= a), to = path.findIndex(k => k >= b);
    if (from < last || to <= from) return;
    last = to;
    const amount = motions.slice(from + 1, to + 1).reduce((sum, x) => sum + x, 0);
    // An initial or final turn forced into frozen footage is evidence
    // that the endpoints of this path do not describe the film.
    if (amount <= .0005 || (!j || j === plan.moves.length - 1) && amount < .018) return;
    let before = 0, after = 0, middle = 0;
    let peak = Math.round(.5 * (from + to));
    for (let i = 0; i < n; i++) {
      if (path[i] === a) before = Math.max(before, fits[i].after);
      if (path[i] === b) after = Math.max(after, fits[i].before);
      if (path[i] > a && path[i] < b) {
        const gain = Math.min(fits[i].before, fits[i].after);
        if (gain > middle) { middle = gain; peak = i; }
      }
    }
    if (b - a === 2) {
      halves++;
      if (middle > .05) sweeps++;
    }
    if (before + after + middle < .11 && (!j || j === plan.moves.length - 1 || ++weak > 1)) return;
    intervals.push({ from, to, peak, fit: fits[peak].fit, margin: middle, gain: after, historyGain: before });
  }
  if (sweeps < halves / 2) return;
  if (raw < .10) {
    // In lower contrast, require a visible intermediate in every half
    // turn as well as clear improvement over every static explanation.
    const stationary = Math.max(...scores.map(s => s.reduce((sum, v) => sum + v, 0) / n));
    if (weak || sweeps < halves || changed < .22 || raw < .76 * ceiling || raw - stationary < .04) return;
  }
  return { fit, coverage: Math.min(coverage, 1), intervals, anchor, finishScore };
}
