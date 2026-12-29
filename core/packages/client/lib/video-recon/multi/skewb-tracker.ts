import { playTurns } from './geometry';
import type { Observation } from './pixels';
import type { MultiResult, PixelFrame } from './types';
import { activeFrames, skewbColors, skewbMotion, skewbSpots } from './skewb-observation';
import { puzzle, skewbPoses } from './skewb-pose';
import { canonical, searchSkewb, type SkewbFrame } from './skewb-search';
import { searchDistant } from './skewb-distant';
import { readSkewb } from './skewb-readout';

const SAMPLES = 161;
const BUDGET = 32 * 1024 * 1024;

function recognize(
  raw: SkewbFrame[],
  small: boolean,
  opening: Uint8Array | undefined,
  progress: (f: number) => void,
) {
  // Do not discard smooth pose continuity on a small but clear subject.
  const distant = small && raw.filter((f) => f.poses[0].score < 1.65).length > raw.length / 2;
  const rapid = raw.filter((f) => f.motion > 0.22 && f.poses[0].score > 1.1).length > raw.length / 2;
  function attempt(state: Uint8Array | undefined, fast: boolean) {
    const trace = distant ? searchDistant(raw, state, fast) : searchSkewb(raw, state, fast);
    if (!trace) return;
    const r = readSkewb(raw, trace);
    if (r) return { r, first: trace.states[0].state, candidates: trace.candidates };
  }
  // A supplied setup one turn before or after the real opening can
  // explain a cropped view by adding or dropping the first turn.
  // A complete visual path takes precedence. The caller verifies that
  // its opening agrees with the supplied setup, allowing a rigid grip.
  let match = attempt(undefined, false);
  if (!match && rapid) {
    progress(0.84);
    match = attempt(undefined, true);
  }
  if (match || !opening) return match;
  // Otherwise constrain the opening, retaining every colour, timing
  // and terminal check applied in the independent pass.
  progress(0.9);
  match = attempt(opening, false);
  if (!match && rapid) {
    progress(0.94);
    match = attempt(opening, true);
  }
  return match;
}

/** A fallback for hand-held Skewb solves. Consume RGBA synchronously
 * while the decoder owns the surface. Retain a luminance and a palette
 * byte per sampled pixel, plus the original presentation clock. */
export function createSkewbTracker(duration: number) {
  const start = performance.now();
  const frames: Observation[] = [],
    indices: number[] = [],
    times: number[] = [];
  const period = duration * 30 > SAMPLES ? duration / SAMPLES : 0;
  let disabled = !(duration > 0 && duration <= 45);
  let bytes = 0,
    next = 0;
  function disable() {
    disabled = true;
    frames.length = 0;
  }
  function add(frame: PixelFrame) {
    if (disabled) return;
    if (
      !(frame.time >= 0 && Number.isFinite(frame.time)) ||
      times.length >= 9002 ||
      (times.length && frame.time <= times[times.length - 1]) ||
      frame.width < 2 ||
      frame.height < 2 ||
      frame.data.length !== frame.width * frame.height * 4
    )
      return disable();
    const index = times.length;
    times.push(frame.time);
    if (frame.time + 1e-7 < next) return;
    const obs = skewbColors(frame);
    bytes += obs.ink.byteLength + obs.light.byteLength;
    if (
      bytes > BUDGET ||
      frames.length >= SAMPLES + 2 ||
      Math.min(obs.width, obs.height) < 16 ||
      (frames.length && (obs.width !== frames[0].width || obs.height !== frames[0].height))
    )
      return disable();
    if (period) next = frames.length ? next + period : frame.time + period;
    indices.push(index);
    frames.push(obs);
  }
  function analyze(scramble: string, progress: (fraction: number) => void): MultiResult | undefined {
    if (frames.length < 5) return;
    let opening: Uint8Array | undefined;
    if (scramble) {
      if (scramble.length > 12000) return;
      try {
        const tokens = puzzle.parse(scramble);
        if (!tokens.length || tokens.length > 2048) return;
        opening = playTurns(puzzle, tokens);
      } catch {
        return;
      }
    }
    const { side, spots, small } = skewbSpots(frames);
    if (side < 14 || spots.filter((s) => s.score > 0.08).length < 0.42 * frames.length) return;
    const movement = skewbMotion(frames, spots, side);
    if (!movement.some((m) => m > 0.08)) return;
    const active = activeFrames(
      movement,
      frames.map((o) => o.time),
      small,
    );
    if (active.length < 4) return;
    const raw = active.map((i, j) => {
      if (j % 4 === 0) progress(0.07 + (0.69 * j) / active.length);
      return {
        time: frames[i].time,
        index: indices[i],
        motion: movement[i],
        poses: skewbPoses(frames[i], spots[i], side, small),
      };
    });
    const { width, height } = frames[0];
    frames.length = 0;
    progress(0.78);
    const match = recognize(raw, small, opening, progress);
    if (!match) return;
    progress(0.97);
    const { r, first, candidates } = match;
    const { steps } = r;
    // In blind mode the measured turns determine an equivalent setup.
    // An entered scramble is used only to seed and verify the opening.
    const initialGrip = opening ? canonical(opening).grip : undefined;
    const setup = opening
      ? scramble
      : steps
          .slice()
          .reverse()
          .map((s) => s.turn.inverse)
          .join(' ');
    const moves: MultiResult['moves'] = steps.map(({ turn, from, to, inferredTiming }, i) => {
      const before = steps[i - 1]?.to ?? 0,
        after = steps[i + 1]?.from ?? times.length - 1;
      const start = Math.max((times[before] + times[from]) / 2, times[Math.max(0, from - 1)]);
      const end = Math.min((times[after] + times[to]) / 2, times[Math.min(times.length - 1, to + 1)]);
      return {
        token: turn.token,
        start,
        end,
        uncertain: false,
        inferredTiming: inferredTiming ? true : undefined,
      };
    });
    // Round-trip the actual notation, including any initial reorientation.
    try {
      const before = playTurns(puzzle, puzzle.parse([setup, initialGrip].filter(Boolean).join(' ')));
      if (!before.every((v, i) => v === first[i])) return;
      const after = playTurns(puzzle, puzzle.parse(moves.map((m) => m.token).join(' ')), before);
      if (!after.every((v, i) => v === puzzle.solved[i])) return;
    } catch {
      return;
    }
    const motion = new Float32Array(times.length);
    for (const [j, i] of indices.entries()) motion[i] = movement[j];
    let current = 0;
    const diagnostics: NonNullable<MultiResult['diagnostics']> = {
      version: 'skewb-diagonal-11',
      width,
      height,
      anchor: r.anchor,
      finishScore: r.finishScore,
      candidates,
      matchFraction: r.fit,
      intervals: steps.map(({ turn, from, to, fit, gain, historyGain }) => {
        let peak = from + 1;
        for (let i = peak + 1; i <= to; i++) if (motion[i] > motion[peak]) peak = i;
        return { from, to, token: turn.token, peak, fit, gain, historyGain, margin: gain + historyGain };
      }),
      track: times.map((time, i) => {
        // Keep diagnostic indices on the source clock. For an unsampled
        // timestamp show the nearest outline, with no measured fit.
        while (current + 1 < raw.length && time > (raw[current].time + raw[current + 1].time) / 2) current++;
        const {
          view: { x, y, scale, yaw, pitch, roll },
          fit,
        } = r.views[current];
        return {
          time,
          pose: [x, y, scale, yaw, pitch, roll, 0],
          fit: i === raw[current].index ? fit : 0,
          motion: motion[i],
        };
      }),
    };
    progress(1);
    return {
      event: 'skewb',
      puzzle: 'skewb',
      status: opening ? 'matched' : 'inferred',
      scramble: setup,
      initialGrip: initialGrip || undefined,
      moves,
      frames: times.length,
      frameTimes: times,
      elapsedMs: performance.now() - start,
      coverage: r.coverage,
      diagnostics,
    };
  }
  function finish(scramble = '', progress: (fraction: number) => void = () => {}): MultiResult | undefined {
    if (disabled) return;
    disabled = true;
    try {
      return analyze(scramble.trim(), progress);
    } finally {
      frames.length = 0;
    }
  }
  return { add, finish };
}
