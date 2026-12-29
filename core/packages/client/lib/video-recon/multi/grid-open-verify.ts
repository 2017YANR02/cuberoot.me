import { evidenceOf } from './evidence';
import { gridInverse, halfTurnLabel } from './grid-actions';
import { rigidOrientations } from './cube-geometry';
import type { Turn } from './geometry';
import { reorientTurns } from './grid-grip';
import type { GridFrame } from './grid-observation';
import type { OpenSearch } from './grid-open-search';
import type { OpenAction, OpeningModel } from './grid-open-votes';

interface Boundary {
  index: number;
  action: OpenAction;
  gain: number;
  margin: number;
  historyGain: number;
  historyMargin: number;
}

/** Transport later observations back through the exact permutations.
 * Removing or replacing one action then predicts a different colour at
 * every descendant slot. Compare against both holding and all competing
 * layer widths. Discount distant frames where the track may be stale. */
export function gridBoundaries({ path, reads }: OpenSearch, model: OpeningModel, retention = .86) {
  if (!path.length || path.length !== reads.length) return [];
  const size = path[0].state.length;
  const counts = new Float32Array(size).fill(1);
  const deltas = new Float64Array(model.actions.length);
  let future = new Float32Array(6 * size), scratch = future.slice();
  const events: Boundary[] = [];
  for (let i = path.length - 1; i > 0; i--) {
    const { action } = path[i], next = path[i + 1]?.action?.turn.to;
    const read = reads[i];
    for (let s = 0; s < size; s++) {
      const dst = 6 * s, src = 6 * (next ? next[s] : s);
      for (let c = 0; c < 6; c++) scratch[dst + c] = read.values[dst + c] + retention * future[src + c];
    }
    [future, scratch] = [scratch, future];
    if (!action) continue;
    model.observe({ ...read, values: future, counts })(path[i - 1].state, deltas);
    const id = model.actions.findIndex(m => m.turn.token === action.turn.token);
    if (id < 0) return [];
    const gain = deltas[id];
    deltas[id] = 0;
    events.push({ index: i, action, gain, margin: gain - Math.max(...deltas), historyGain: 0, historyMargin: 0 });
  }
  events.reverse();
  // Independently test the source state. A wrong scramble can resemble
  // the table image, then appear to be "fixed" by an extra opening turn.
  // That turn lacks evidence in the frames before the supposed movement.
  future.fill(0);
  let index = 0;
  for (const [i, row] of path.entries()) {
    if (row.action) {
      const e = events[index++];
      const inverse = gridInverse(row.action.turn);
      const id = model.actions.findIndex(m => m.turn.token === inverse);
      if (id < 0) return [];
      model.observe({ ...reads[i], values: future, counts })(row.state, deltas);
      e.historyGain = deltas[id];
      deltas[id] = 0;
      e.historyMargin = e.historyGain - Math.max(...deltas);
    }
    for (let s = 0; s < size; s++) {
      const dst = 6 * (row.action ? row.action.turn.to[s] : s), src = 6 * s;
      for (let c = 0; c < 6; c++) scratch[dst + c] = reads[i].values[dst + c] + retention * future[src + c];
    }
    [future, scratch] = [scratch, future];
  }
  return events;
}

function frameSignals({ reads, path }: OpenSearch, order: number) {
  return path.map((row, k) => {
    const { agreement, mass } = evidenceOf(row.state, reads[k]);
    return { fit: agreement, weight: (agreement - .36) * mass / (order * order) };
  });
}

type Signals = ReturnType<typeof frameSignals>;

function complementary(a: OpenAction, b: OpenAction, n: number) {
  return a.axis === b.axis && a.width + b.width === n && (a.high + 1 === b.low || b.high + 1 === a.low);
}

function consecutive(a: OpenAction, b: OpenAction, n: number) {
  if (a.half || b.half) return;
  const opposite = complementary(a, b, n);
  if (!opposite && (a.axis !== b.axis || a.low !== b.low || a.high !== b.high)) return;
  return (a.turn.spins[0].radians === b.turn.spins[0].radians) !== opposite ? 'double' : 'undo';
}

function stats(rows: Signals) {
  let peak = 0, max = 0, sum = 0, fit = 0;
  for (const row of rows) {
    peak = Math.max(peak, row.weight);
    max = Math.max(max, row.fit);
    sum += row.weight;
    fit += row.fit;
  }
  return { peak, max, weight: sum / rows.length, fit: fit / rows.length };
}

/** Keep only an uninterrupted prefix. A brief occlusion between two clear
 * states can be bridged when the subsequent colours strongly distinguish
 * the layers. A longer invisible interval ends the segment permanently. */
function reliableSteps(events: Boundary[], rows: Signals, times: number[], n: number) {
  const steps = [];
  let bridged = false, lastClear = 0;
  for (const [i, e] of events.entries()) {
    const { index, gain, margin, action, historyGain, historyMargin } = e, next = events[i + 1];
    if (!i && (index < 2 || historyGain < n * .8 || historyMargin < n * .35)) break;
    if (historyGain < n * .30 || historyMargin < 0 || margin + historyMargin < n * .90) break;
    const end = next?.index ?? rows.length;
    for (let j = events[i - 1]?.index ?? 0; j < index; j++) {
      if (times[j] - times[lastClear] > .26) break;
      if (rows[j].weight > .19 && rows[j].fit > .59) lastClear = j;
    }
    if (times[index] - times[lastClear] > .26 || gain < n * .95 || margin < n * .54) break;
    const dwell = stats(rows.slice(index, end));
    const pair = next && consecutive(action, next.action, n);
    const double = pair === 'double' && times[end] - times[index] < .085;
    const clear = dwell.peak > .19 && dwell.max > .62 && dwell.fit > .50 && dwell.weight > .125;
    if (!clear) {
      if (!i || bridged || !next) break;
      const after = stats(rows.slice(end, end + 5));
      if (times[end] - times[index] > .21 || (!double && margin < n * .96) ||
        gain < n * 3 || after.fit < .61 || after.weight < .24 || after.max < .73) break;
    }
    // Never delete real reversals. They need a clear intermediate state
    // because a short pose error can look like a turn followed by its undo.
    if (pair === 'undo' && (dwell.max < .76 || dwell.fit < .63)) break;
    if (action.interior && (margin < n || dwell.max < .7)) break;
    // When an occluded flick is only inferred on the very last frame
    // before the next turn, start it where the prior clear state vanishes.
    const peakFrame = !clear && end - index <= 2 ? Math.max(index - 4, lastClear + 1, events[i - 1].index + 1) : index;
    steps.push({ ...e, end, peakFrame, fit: dwell.fit, clear, double, peak: dwell.peak, max: dwell.max });
    bridged = !clear;
  }
  // Do not end on an inferred bridge, half a double, or a weak last
  // state for which there is no subsequent accepted observation.
  while (steps.length) {
    const last = steps.at(-1)!;
    if (last.clear && !last.double && last.margin >= .7 * n &&
      (last.fit > .65 || (last.margin > 2 * n && last.max > .68 && last.peak > .35))) break;
    steps.pop();
  }
  if (steps.length < 2 || !steps.slice(0, 4).some(s => s.peak > .31 && s.max > .72)) return;
  return steps;
}

type Steps = NonNullable<ReturnType<typeof reliableSteps>>;

/** A fast half-turn can be sampled exactly at its quarter-turn position.
 * Combine equal consecutive quarters only within a single short flick. */
function timeSteps(steps: Steps, model: OpeningModel) {
  const intervals = [];
  const rotations: { index: number; grip: Turn }[] = [];
  for (let i = 0; i < steps.length; i++) {
    const a = steps[i], double = a.double && !!steps[i + 1];
    const token = a.action.turn.token;
    const last = double ? steps[++i] : a;
    const label = double ? halfTurnLabel(a.action.turn) : token;
    if (double && last.action.turn.token !== token) {
      // Opposite widths can describe the two halves of one flick after a
      // regrip. Require equality on every labelled sticker, including the
      // unseen ones, then carry the frame change through later actions.
      const half = model.puzzle.turns.find(t => t.token === label);
      if (!half) return;
      const grip = rigidOrientations(model.puzzle).find(r => a.action.turn.to.every((s, j) =>
        r.to[last.action.turn.to[s]] === half.to[j]));
      if (!grip) return;
      rotations.unshift({ index: last.index, grip });
    }
    const floor = intervals.at(-1)?.to ?? 0;
    const next = steps[i + 1]?.peakFrame ?? last.end;
    const ceiling = Math.floor((last.peakFrame + next - 1) / 2);
    const half = double || a.action.half;
    const from = Math.max(floor, a.peakFrame - (half ? 2 : 1));
    const to = Math.min(ceiling, last.peakFrame + 1);
    if (to <= from) return;
    intervals.push({
      from, to, peak: a.peakFrame, fit: last.fit, gain: a.gain, historyGain: a.historyGain, margin: a.margin,
      token: label,
    });
  }
  for (const { index, grip } of rotations) {
    const rewrite = reorientTurns(model.puzzle, grip);
    for (const row of intervals) {
      if (row.peak <= index) continue;
      const turn = rewrite(row.token);
      if (!turn) return;
      row.token = turn.token;
    }
  }
  return { intervals, rotations };
}

export function verifyOpening(frames: Pick<GridFrame, 'time'>[], model: OpeningModel, result: OpenSearch) {
  const signals = frameSignals(result, model.n);
  const times = result.path.map(t => frames[t.index].time);
  const steps = reliableSteps(gridBoundaries(result, model), signals, times, model.n);
  if (!steps) return;
  const timed = timeSteps(steps, model);
  if (!timed) return;
  const { intervals, rotations } = timed;
  const last = intervals.at(-1)!.to;
  const support = signals.slice(0, last + 1);
  const usable = support.filter(s => s.fit > .54 && s.weight > .14).length;
  const fit = stats(support).fit;
  if (usable < .54 * support.length || fit < .58) return;
  return { intervals, rotations, support, fit, usable, state: result.path[last].state };
}

