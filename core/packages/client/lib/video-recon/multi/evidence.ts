import { EMPTY, type PuzzleGeometry, type Spin, type Turn, type Vec3 } from './geometry';
import type { Interval, Track } from './motion';
import { facing, rotate, type CameraPose } from './projection';
import { SEAM } from './pixels';

/** Likelihood contributions for each possible colour at each physical
 * sticker location. At most 12 colours. Empty Square-1 slots never vote. */
export interface Readout {
  values: Float32Array;
  counts: Float32Array;
  visible: Float32Array;
  colors: number;
}
interface Cap {
  center: Vec3;
  normal: Vec3;
  sample: Float32Array;
}
export function samplingCaps(puzzle: PuzzleGeometry): Cap[] {
  return puzzle.slots.map(({ center, normal, vertices }) => {
    const samples = [...center, ...center];
    const step = Math.max(1, Math.ceil(vertices.length / 6));
    for (let j = 0; j < vertices.length; j += step) {
      const vertex = vertices[j];
      for (let k = 0; k < 3; k++) samples.push(.47 * vertex[k] + .53 * center[k]);
    }
    return { center, normal, sample: new Float32Array(samples) };
  });
}

function readAt(
  out: Readout, caps: Cap[], row: Track, pose: CameraPose, weight: number, indices?: readonly number[],
) {
  const { width: w, height: h, ink } = row.frame;
  const { right: r, up: u, toward: z, perspective: p, x, y, scale } = pose;
  const { colors, values, counts, visible } = out;
  const length = indices?.length ?? caps.length;
  for (let k = 0; k < length; k++) {
    const i = indices ? indices[k] : k, cap = caps[i];
    const inclination = facing(pose, cap.center, cap.normal);
    if (inclination <= .035) continue;
    const sample = cap.sample;
    const gain = weight * Math.min(1, inclination * 2 + .15);
    visible[i] += gain;
    const unit = 3 * gain / (255 * sample.length);
    const offset = i * colors;
    let mass = 0, edge = 0;
    for (let j = 0; j < sample.length; j += 3) {
      const a = sample[j], b = sample[j + 1], c = sample[j + 2];
      const f = scale / (1 - p * (z[0] * a + z[1] * b + z[2] * c));
      const px = Math.floor(x + f * (r[0] * a + r[1] * b + r[2] * c));
      const py = Math.floor(y - f * (u[0] * a + u[1] * b + u[2] * c));
      if (px < 0 || py < 0 || px >= w || py >= h) continue;
      const code = ink[py * w + px], label = code & 15;
      const amount = ((code & 240) + 15) * unit;
      if (label < colors) {
        values[offset + label] += amount;
        mass += amount;
      } else if (label === SEAM) edge += amount;
    }
    counts[i] += mass;
    // Positive evidence for a match, larger negative evidence for a
    // contradiction. Skin and background are missing data, not wrong colours.
    const cost = .62 * mass + .095 * edge;
    for (let c = 0; c < colors; c++) values[offset + c] -= cost;
  }
}

export function emptyReadout(puzzle: PuzzleGeometry): Readout {
  const n = puzzle.slots.length, colors = puzzle.palette.length;
  return { colors, values: new Float32Array(n * colors), counts: new Float32Array(n), visible: new Float32Array(n) };
}

export function fixedReadout(puzzle: PuzzleGeometry, caps: Cap[], row: Track): Readout {
  const out = emptyReadout(puzzle);
  readAt(out, caps, row, row.pose, 1);
  return out;
}

export function evidenceOf(state: Uint8Array, readout: Readout) {
  const { values, colors, counts, visible } = readout;
  let score = 0, mass = 0, total = 0, correct = 0;
  for (let i = 0; i < state.length; i++) {
    const color = state[i];
    if (color === EMPTY) continue;
    const value = values[i * colors + color];
    score += value;
    mass += counts[i];
    total += visible[i];
    correct += Math.max(0, value + .62 * counts[i]);
  }
  return { score, mass, total, agreement: correct / Math.max(1e-6, mass), coverage: mass / Math.max(1, total) };
}

function rotateCamera(pose: CameraPose, spin: Spin, t: number): CameraPose {
  const a = spin.axis, angle = -spin.radians * t;
  return {
    ...pose, right: rotate(pose.right, a, angle), up: rotate(pose.up, a, angle), toward: rotate(pose.toward, a, angle),
  };
}

export interface Transition {
  turn: Turn;
  /** Source sticker slots for this movement. */
  slots: number[];
  /** Score relative to holding the source or destination unchanged.
   * Both arrays use the colour at the *source* before the turn. */
  forward: Float32Array;
  reverse: Float32Array;
  penalty: number;
}
export interface SpanEvidence {
  interval: Interval;
  start: Readout;
  end: Readout;
  hold: Float32Array;
  choices: Transition[];
  colors: number;
}

function samples(interval: Interval, track: Track[], perFrame: boolean) {
  const { from, to } = interval;
  const start = track[from].frame.time, end = track[to].frame.time;
  const steps: { row: Track; t: number; weight: number }[] = [];
  const stride = perFrame ? 1 : Math.max(1, Math.ceil((to - from - 1) / 5));
  for (let j = from + Math.ceil(stride / 2); j < to; j += stride) {
    const t = (track[j].frame.time - start) / (end - start);
    if (!(t > .035 && t < .965)) continue;
    // A hand accelerates and decelerates during a turn. Near the endpoints,
    // nearby frames contribute little beyond the independent static reads.
    steps.push({ row: track[j], t: t * t * (3 - 2 * t), weight: perFrame ? 1 : .6 + 1.6 * t * (1 - t) });
  }
  if (perFrame) return steps;
  const weight = steps.reduce((n, s) => n + s.weight, 0);
  for (const s of steps) s.weight *= Math.min(1, 1.45 / weight);
  return steps;
}

function addReadouts(a: Float32Array, b: Float32Array, gain: number) {
  for (let k = 0; k < a.length; k++) a[k] += b[k] * gain;
}

/** Project the moving caps into the actual intermediate images. A held
 * state, a quarter-turn, and a half-turn are distinct hypotheses even if
 * two of them happen to agree on the visible end face. */
export function spanEvidence(
  puzzle: PuzzleGeometry, caps: Cap[], track: Track[], interval: Interval, actions: readonly Turn[],
  perFrame = false, previousEnd = interval.from, nextStart = interval.to,
): SpanEvidence {
  const colors = puzzle.palette.length;
  const { from, to } = interval;
  const start = fixedReadout(puzzle, caps, track[from]);
  const end = fixedReadout(puzzle, caps, track[to]);
  // A just-uncovered sticker before the first flick (or after the last
  // one) can be the only evidence that a turn took place. Use samples
  // in a bounded quiet gap, never across a neighbouring action.
  function context(at: number, limit: number, step: 1 | -1, sample: Readout) {
    if ((limit - at) * step <= 0) return sample.values;
    const values = sample.values.slice();
    for (let n = 1; n <= 6 && n <= Math.abs(limit - at); n++) {
      const row = track[at + n * step];
      if (Math.abs(row.frame.time - track[at].frame.time) > .21) break;
      if (row.fit > .34) addReadouts(values, fixedReadout(puzzle, caps, row).values, .9 / Math.sqrt(n));
    }
    return values;
  }
  const before = context(from, previousEnd, -1, start);
  const after = context(to, nextStart, 1, end);
  const steps = samples(interval, track, perFrame);
  const edgeWeight = perFrame ? .5 : .95;
  const still = emptyReadout(puzzle);
  for (const { row, weight } of steps) readAt(still, caps, row, row.pose, weight);
  const hold = still.values.slice();
  addReadouts(hold, before, edgeWeight);
  addReadouts(hold, after, edgeWeight);

  // Inner, outer and wide turns about the same axis share the same camera
  // rotation. Reuse projections across all widths, including both half arcs.
  const byAngle = new Map<string, Float32Array>();
  const choices: Transition[] = [];
  for (const turn of actions) {
    const slots: number[] = [];
    const forward = new Float32Array(perFrame ? 0 : hold.length);
    const reverse = new Float32Array(hold.length);
    for (const spin of turn.spins) {
      const key = spin.axis.join(',') + ':' + spin.radians;
      let moving = byAngle.get(key);
      if (!moving) {
        const partial = emptyReadout(puzzle);
        for (const { row, weight, t } of steps) readAt(partial, caps, row, rotateCamera(row.pose, spin, t), weight);
        moving = partial.values;
        byAngle.set(key, moving);
      }
      for (const src of spin.slots) {
        const dst = turn.to[src];
        slots.push(src);
        for (let k = src * colors, m = dst * colors, last = k + colors; k < last; k++, m++) {
          const cost = edgeWeight * (before[k] + after[m]) + moving[k];
          if (!perFrame) forward[k] = cost - hold[k];
          reverse[k] = cost - hold[m];
        }
      }
    }
    const affected = turn.spins.reduce((count, spin) => count + spin.slots.length, 0);
    // The time lattice has more degrees of freedom than a segmented
    // search. Moving many stickers for an instant can otherwise explain a
    // small, coherent camera error as several extra inner-slice turns.
    const impulse = perFrame && /^\d/.test(puzzle.id)
      ? .019 * affected + .016 * puzzle.slots.length * Math.max(0, 4 - (to - from)) : 0;
    // On Square-1 a hidden lower layer has twelve possible offsets.
    // Require positive evidence for a second simultaneous rotation, so a
    // noisy edge under the fingers cannot add a hidden half-turn for free.
    const simultaneous = puzzle.id === 'sq1' && turn.spins.length > 1 ? 1.2 : 0;
    const penalty = .27 + .035 * Math.sqrt(affected) + (turn.rotation ? .46 : 0) + impulse + simultaneous;
    choices.push({ turn, slots, forward, reverse, penalty });
  }
  return { interval, start, end, hold, choices, colors };
}

export function turnGain(transition: Transition, state: Uint8Array, colors: number, backwards: boolean) {
  const { turn, slots, forward, reverse } = transition;
  const delta = backwards ? reverse : forward;
  let score = -transition.penalty;
  for (let k = 0; k < slots.length; k++) {
    const i = slots[k];
    const color = state[backwards ? turn.to[i] : i];
    if (color !== EMPTY) score += delta[i * colors + color];
  }
  return score;
}

export function holdScore(span: SpanEvidence, state: Uint8Array) {
  let score = 0;
  for (let i = 0; i < state.length; i++) if (state[i] !== EMPTY) score += span.hold[i * span.colors + state[i]];
  return score;
}
