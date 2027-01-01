import { viewpoint } from './camera-fit';
import { playTurns } from './geometry';
import type { Region } from './pixels';
import { sameState } from './search';
import { isSq1SolvedPose } from './sq1-grip';
import { blindSquare } from './square-blind';
import { MAX_CUTS, squareCadence, type SquareStages } from './square-cadence';
import { createSquareProjector, squareCamera } from './square-camera';
import { squareCorrections } from './square-correction';
import { denseSquareMotion } from './square-dense';
import { localSquareColors, localSquareOpening, seesRedWaist, squareSetup, swapSquareHues } from './square-grip';
import { knownSquare, recheckSquareFinish } from './square-known';
import { motionPatch, squareMotion, type SquareMotion } from './square-motion';
import { createSquareObserver, type SquareSample } from './square-observation';
import { rangeOf } from './square-path';
import { recheckSquarePrefix } from './square-prefix';
import { compact, expand, puzzle, tuple } from './square-state';
import { checkSquareOffset, verifySquare } from './square-verify';
import type { MultiResult, PixelFrame, VideoTurn } from './types';

const MAX_FRAMES = 840;
const BUDGET = 32 * 1024 * 1024;
// 360 x (two 124px masks, a 32px RGB patch and 576 floats) < 12.5 MiB.
const MAX_EXTRA = 360;
const { min, max } = Math;

/** Opposite-camera Square-1 pass. No clip names, source metadata, solve
 * database, or answer labels enter the observer or either search path. */
export function createSquareTracker(duration: number) {
  const started = performance.now();
  const samples: SquareSample[] = [], patches: Uint8ClampedArray[] = [];
  const extra: SquareSample[] = [], extraPatches: Uint8ClampedArray[] = [];
  const denseObserver = createSquareObserver(124, true);
  let dense = duration > 0 && duration <= MAX_EXTRA / 30;
  const count = max(1, min(MAX_FRAMES, Math.ceil(duration * 30) + 3));
  const side = min(200, Math.floor(Math.sqrt((BUDGET / count - 6200) / 2)));
  let observe = createSquareObserver(side), turned = false;
  let disabled = !(duration > 0 && duration <= MAX_FRAMES / 30);
  let width = 0, height = 0, bytes = 0;

  function releaseDense() {
    dense = false;
    extra.length = extraPatches.length = 0;
  }

  function release() {
    disabled = true;
    releaseDense();
    samples.length = patches.length = 0;
  }

  function add(frame: PixelFrame, hint?: Region) {
    if (disabled) return;
    if (extra.length && extra[extra.length - 1].time >= frame.time) releaseDense();
    if (!samples.length) { width = frame.width; height = frame.height; }
    if (samples.length >= MAX_FRAMES || frame.width !== width || frame.height !== height ||
      width < 32 || height < 32 || frame.time <= (samples.at(-1)?.time ?? -Infinity)) return release();
    let view = turned ? swapSquareHues(frame) : frame;
    let row = observe(view, hint);
    if (!samples.length && seesRedWaist(row)) {
      turned = true;
      observe = createSquareObserver(side, true);
      view = swapSquareHues(frame);
      row = observe(view, hint);
    }
    const patch = motionPatch(view, row);
    bytes += row.frame.ink.byteLength + row.frame.light.byteLength + row.emission.byteLength + patch.byteLength;
    if (bytes > BUDGET) return release();
    samples.push(row);
    patches.push(patch);
  }

  // Only intervening samples enter this observer. Keep the two 30 Hz
  // clocks independent so motion filters retain their training cadence.
  function addDense(frame: PixelFrame & { extra?: true }) {
    if (!dense || disabled) return;
    const last = samples[samples.length - 1];
    if (!last?.focused || frame.width !== width || frame.height !== height || extra.length >= MAX_EXTRA ||
      !Number.isFinite(frame.time) || frame.time <= last.time || frame.time <= (extra.at(-1)?.time ?? -Infinity)) {
      return releaseDense();
    }
    const view = turned ? swapSquareHues(frame) : frame;
    const row = denseObserver(view, { x: last.x, y: last.y, size: last.pose.s * 4, confidence: .96 });
    extra.push(row);
    extraPatches.push(motionPatch(view, row));
  }

  function decode(
    motion: SquareMotion, schedule: SquareStages | undefined, state: Uint8Array | undefined, scramble: string,
  ): MultiResult | undefined {
    const { likely, start, end, samples } = motion;
    if (likely.length < 3 || likely.length > MAX_CUTS || end - start < 12) return;
    const projector = createSquareProjector();
    // A reverse path that independently predicts the supplied opening
    // also covers non-shortest shape changes and longer permutations.
    let path = !state || schedule ? blindSquare(motion, projector, schedule) : undefined;
    if (path && schedule?.dense) recheckSquarePrefix(motion, path, schedule, projector);
    if (state && (!path || !sameState(path.steps[0].before, state))) {
      if (schedule?.dense) return;
      path = knownSquare(state, motion, projector);
    }
    if (!path || !path.cuts.length) return;
    if (turned && path.cuts.length % 2) return;
    if (schedule?.next) recheckSquareFinish(path, motion, projector);
    const setup = state ? scramble : squareSetup(path.steps, turned);
    const offset = checkSquareOffset(motion, path, projector);
    const audit = verifySquare(motion, path, projector, schedule?.dense);
    if (audit.matchFraction < .46 || audit.temporal < .5 || audit.strong < .5) return;
    const corrections = !offset && !schedule?.dense && squareCorrections(motion, path, audit, projector);
    const diagnostics: NonNullable<MultiResult['diagnostics']> = {
      version: schedule?.dense ? 'square-dense-1' : 'square-slice-5', width, height, anchor: audit.anchor,
      finishScore: audit.finishScore, candidates: path.paths, alternatives: path.alternatives,
      matchFraction: audit.matchFraction, intervals: [],
      track: samples.map((row, i) => {
        const { yaw, pitch, roll, perspective } = viewpoint(squareCamera(row.pose));
        return {
          time: row.time, pose: [row.x, row.y, row.pose.s, yaw, pitch, roll, perspective],
          fit: audit.fits[i], motion: motion.movement[i].motion / 16,
        };
      }),
    };
    const moves: VideoTurn[] = [];
    function append(
      token: string, from: number, to: number, peak: number, margin: number, fit: number, inferredTiming?: true,
    ) {
      if (!token || from >= to) return;
      diagnostics.intervals.push({ from, to, peak, token, margin, fit });
      // A missed cut changes both layer identities for later turns. The
      // complete trajectory therefore needs review if any audit failed.
      moves.push({ token, start: samples[from].time, end: samples[to].time, uncertain: !audit.clear, inferredTiming });
    }
    function slice(cut: number) {
      const weight = motion.peaks[cut].weight;
      append('/', cut - 1, cut + 1, cut, weight, min(1, weight / 2));
    }
    const reduced: string[] = [];
    for (const [j, step] of path.steps.entries()) {
      const { begin, finish } = rangeOf(motion, path.cuts, j);
      const { at, agreement } = audit.support[j];
      const center = min(finish - 1, max(begin + 1, at));
      const token = tuple(step.a, step.b);
      const correction = corrections && corrections.get(j);
      if (token) reduced.push(token);
      append(correction ? correction.attempt : token, max(begin, center - 2), min(finish - 1, center + 1),
        center, step.margin, agreement);
      if (j < path.cuts.length) {
        reduced.push('/');
        slice(path.cuts[j]);
      }
      if (correction) {
        const { undo, adjust, retry, gain, agreement } = correction;
        slice(undo);
        append(adjust, undo + 1, retry - 1, Math.floor((undo + retry) / 2), gain, agreement, true);
        slice(retry);
      }
    }
    if (!moves.length) return;
    if (offset) moves[moves.length - 1].uncertain = true;
    const tokens = moves.map(m => m.token);
    const initialGrip = turned ? 'y2' : undefined;
    // A separate replay checks notation, non-bridging cuts and endpoint.
    // It cannot replace the pixel-level checks above.
    try {
      const initial = playTurns(puzzle, puzzle.parse(setup));
      const projected = turned ? localSquareOpening(initial) : initial;
      const physical = initialGrip ? playTurns(puzzle, [initialGrip], initial) : initial;
      const final = playTurns(puzzle, tokens, physical);
      if (corrections && corrections.size) {
        if (!sameState(final, playTurns(puzzle, reduced, physical))) return;
        diagnostics.reducedMoves = reduced;
      }
      if (!sameState(projected, expand(path.steps[0].before)) ||
        !sameState(turned ? localSquareColors(final) : final, expand(path.steps[path.steps.length - 1].after)) ||
        (!offset && !isSq1SolvedPose(puzzle, final))) return;
    } catch { return; }
    const clear = audit.clear && !offset;
    return {
      event: 'sq1', puzzle: 'sq1', status: clear ? (state ? 'matched' : 'inferred') : 'partial',
      issue: clear ? undefined : audit.ending && !offset ? 'ambiguous' : 'no-finish',
      scramble: setup, initialGrip, moves, frames: samples.length, frameTimes: samples.map(p => p.time),
      elapsedMs: performance.now() - started, coverage: audit.coverage, diagnostics,
    };
  }

  function analyze(
    opening: Uint8Array | undefined, scramble: string, progress: (f: number) => void,
  ): MultiResult | undefined {
    if (samples.length < 18 || samples.filter(p => p.present > .7).length < .65 * samples.length) return;
    const local = opening && (turned ? localSquareOpening(opening) : opening);
    const state = local && compact(local);
    if (local && state && !sameState(expand(state), local)) return;
    const observed = squareMotion(samples, patches);
    const schedule = samples[0].focused ? squareCadence(observed) : undefined;
    const motion = schedule ? { ...observed, likely: schedule.cuts } : observed;
    progress(.27);
    let result = decode(motion, schedule, state, scramble);
    // Keep a clear primary result, including a visible final offset.
    // A second phase is only useful for a weak or unresolved burst.
    if (dense && extra.length && (!result || result.moves.every(move => move.uncertain))) {
      progress(.58);
      const merged = denseSquareMotion(observed, patches, extra, extraPatches, turned);
      if (merged) {
        progress(.71);
        let candidate = decode(merged.motion, merged.schedule, state, scramble);
        // Retry only a rejected path, never a visible final offset. A
        // competing cadence must independently recover the user's setup
        // from the video and pass the same visual and full replay checks.
        if (!candidate && state && merged.alternative) {
          progress(.85);
          const { cuts } = merged.alternative;
          const second = decode({ ...merged.motion, likely: cuts, possible: cuts }, merged.alternative, state, scramble);
          if (second?.status === 'matched') candidate = second;
        }
        if (candidate && (!result || candidate.moves.some(m => !m.uncertain) ||
          (candidate.diagnostics?.matchFraction ?? 0) > (result.diagnostics?.matchFraction ?? 0))) {
          result = candidate;
        }
      }
    }
    progress(1);
    return result;
  }

  function finish(
    opening: Uint8Array | undefined, scramble: string, progress: (f: number) => void = () => {},
  ): MultiResult | undefined {
    if (disabled) return;
    disabled = true;
    try { return analyze(opening, scramble, progress); }
    finally { release(); }
  }

  return { add, addDense, finish };
}
