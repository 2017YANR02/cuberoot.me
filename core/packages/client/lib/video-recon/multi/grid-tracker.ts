import type { ObserveCube } from './cube-preview';
import { gridOptions } from './grid-options';
import { rigidOrientations } from './cube-geometry';
import { readEven } from './even-tracker';
import { applyTurn, playTurns, type PuzzleGeometry } from './geometry';
import { createGridHistory, gridSearchIndices, restoreGridFrames } from './grid-film';
import { gridFrame, locateGrid, type GridFrame } from './grid-observation';
import { observeGrid, outerActionsFor } from './grid-readout';
import { createGridOpening } from './grid-open-stream';
import { inverseSetup, rewindGrid } from './grid-rewind';
import { verifySweeps } from './grid-sweep-verify';
import { gridSearch } from './grid-search';
import { gridTrajectory } from './grid-trajectory';
import { disambiguateGridAliases, gridSupport, gridTerminal, reliableGridRange } from './grid-verify';
import { readLastLayerRows } from './last-layer';
import { sameState } from './search';
import { reviewTimeLimitMs } from './time-budget';
import type { MultiResult, PixelFrame, VideoEvent } from './types';

type Progress = (fraction: number) => void;

function solveOuterLayers(
  frames: GridFrame[], puzzle: PuzzleGeometry, text: string,
  clipped: boolean, progress: Progress,
  history: GridFrame[], total: number, prefix?: MultiResult, observe?: ObserveCube,
  defer?: (check: () => MultiResult | undefined) => void,
): MultiResult | undefined {
  const begin = performance.now();
  const film = history.concat(frames);
  const location = history.length ? locateGrid(film) : undefined;
  const tail = location && {
    typical: location.typical, seeds: location.seeds.slice(history.length), spots: location.spots.slice(history.length),
  };
  const portion = location ? .31 : 1;
  const track = gridTrajectory(frames, Number(puzzle.id[0]), f => progress(portion * f * .64), tail, observe);
  if (!track || track.length !== frames.length) return;

  // Only compare sweeps on the same complete, uninterrupted recording.
  if (text && frames.length === total && frames.length > 40) {
    const check = () => verifySweeps(puzzle, text, frames, track,
      f => progress(portion * (.64 + f * .18)), begin, observe,
      gridOptions.globalSweep ? undefined : performance.now() + 4000);
    if (gridOptions.globalSweep) {
      const whole = check();
      if (whole) return whole;
    } else defer?.(check);
  }
  const rows = observeGrid(puzzle, track);
  const terminal = gridTerminal(rows);
  if (!terminal) return readLastLayerRows(rows, puzzle, text, f => progress(.64 * portion + (1 - .64 * portion) * f), clipped);
  const { anchor, confidence } = terminal;
  const lastLayer = () => readLastLayerRows(rows, puzzle, text, f => progress(.94 * portion + (1 - .94 * portion) * f), clipped);
  const actions = outerActionsFor(Number(puzzle.id[0]));
  const primary = gridSearch(rows, anchor, f => progress(portion * (.64 + f * .18)), { actions });
  const support = gridSupport(rows, primary.layers[0][0], actions);
  if (support.steps.length < 4) return lastLayer();
  const second = gridSearch(rows, anchor, f => progress(portion * (.82 + f * .12)), { width: 48, penalty: 1.75, prior: 0, actions });
  const alternate = gridSupport(rows, second.layers[0][0], actions);
  const range = reliableGridRange(rows, support, alternate);
  if (!range) return lastLayer();
  const { first, stats } = range;
  const reducedSteps = support.steps.slice(first);
  // Resolve physical layers from the images alone, even on a clipped tail
  // with a supplied scramble. Only the later full-state check uses that setup.
  const steps = Number(puzzle.id[0]) > 3
    ? disambiguateGridAliases(puzzle, rows, reducedSteps).steps
    : reducedSteps;
  const moves = steps.map(({ token, from, to }) => ({
    token, start: frames[from].time, end: frames[to].time, uncertain: false,
  }));

  // Verify the physical NxN state. The reduced model cannot decide whether
  // a supplied setup contains a hidden centre or an unpaired edge.
  const solution = puzzle.parse(moves.map(m => m.token).join(' '));
  const setup = inverseSetup(puzzle, moves);
  const initial = playTurns(puzzle, puzzle.parse(setup));
  if (sameState(initial, puzzle.solved) || !sameState(playTurns(puzzle, solution, initial), puzzle.solved)) return;
  const complete = !first && !clipped;
  const opening = text && complete ? playTurns(puzzle, puzzle.parse(text)) : undefined;
  const grip = opening ? rigidOrientations(puzzle).find(t => sameState(applyTurn(opening, t), initial)) : undefined;
  if (opening && !grip) return;
  const from = steps[0].from;
  const segment = complete ? undefined : {
    kind: 'suffix' as const, start: frames[from].time, end: frames[anchor].time, setup,
  };
  const diagnostics: NonNullable<MultiResult['diagnostics']> = {
    version: 'grid-reduced-1', width: frames[0].width, height: frames[0].height,
    anchor, finishScore: confidence, matchFraction: stats.fit, candidates: primary.candidates + second.candidates,
    intervals: steps.map(({ from, to, token, fit, before, after, margin }) => ({
      from, to, token, fit, peak: Math.round((from + to) / 2), margin, gain: after, historyGain: before,
    })),
    track: rows.map(({ frame, view, fit }) => ({
      time: frame.time, pose: [view.x, view.y, view.scale, view.yaw, view.pitch, view.roll, view.perspective],
      fit, motion: 0,
    })),
  };
  const base: MultiResult = {
    event: puzzle.id, puzzle: puzzle.id, moves, segment, scramble: text || setup, initialGrip: grip?.token,
    status: segment ? 'partial' : opening ? 'matched' : 'inferred', issue: segment ? 'ambiguous' : undefined,
    frames: frames.length, coverage: stats.coverage, elapsedMs: performance.now() - begin, diagnostics,
  };
  if (location && segment) {
    // If the archive rolled over, indices no longer cover the opening.
    // Keep a verified suffix without claiming it starts at frame zero.
    const missingStart = film.length !== total;
    const result = rewindGrid(film, location, rows, base, puzzle, text, missingStart ? undefined : prefix, missingStart,
      f => progress(portion + (1 - portion) * f));
    if (result && (!result.segment || result.moves.length > base.moves.length)) return result;
  }
  return base;
}

const SAMPLE_BYTES = 48 * 1024 * 1024;
const REWIND_SECONDS = 60;
const TAIL = 4.2;

/** Preserve the small far-side stickers. The front and end searches
 * each hold only a bounded window. Retain compressed colour evidence
 * for the last minute, subject to the archive byte limit. */
export function createGridTracker(puzzle: PuzzleGeometry, event: VideoEvent, duration: number, setup = '', observe?: ObserveCube) {
  const order = Number(puzzle.id[0]);
  const budgetEnd = performance.now() + reviewTimeLimitMs(order);
  const short = duration <= 10;
  const count = Math.ceil((short ? duration : TAIL) * 30) + 3;
  const edge = Math.min(384, Math.floor(Math.sqrt(SAMPLE_BYTES / (2 * count))));
  const frames: GridFrame[] = [];
  // The 64 MiB default is enough for a short tail, but it dropped the first
  // ~15 seconds of this 88.77s 7x7 take before the full-state pass ran. Size
  // the rewind archive for the whole decoded duration, with a bounded cap,
  // so a known-scramble full take can actually reach the global verifier.
  const archive = createGridHistory(Math.min(
    192 * 1024 * 1024,
    Math.max(64 * 1024 * 1024, Math.ceil(duration * 30 * 48 * 1024)),
  ));
  // A competition video may spend most of its duration in inspection before
  // the first turn. Limiting the known-setup opening to the first ten seconds
  // skips the actual solve on those recordings and silently falls back to a
  // short tail. Read the full time span so the opening search can reach the
  // first turn. createGridOpening still applies its byte budget and refuses
  // oversized inputs, so this does not allocate an unbounded second film.
  const opening = !short && setup ? createGridOpening(puzzle, setup, Math.ceil(duration * 30) + 3) : undefined;

  let origin: number | undefined, bytes = 0, total = 0;
  const rewindSeconds = Math.max(REWIND_SECONDS, duration);
  function add(frame: PixelFrame) {
    total++;
    origin ??= frame.time;
    const early = !short && frame.time - origin < duration - TAIL - .002;
    const rewind = frame.time - origin >= duration - rewindSeconds;
    if (early && !opening?.active && !rewind) return;
    const sample = gridFrame(frame, edge, undefined, order);
    if (opening?.active) opening.add(sample);
    if (early) {
      if (rewind) archive.add(sample);
      return;
    }
    bytes += sample.ink.byteLength + sample.light.byteLength;
    frames.push(sample);
    while (bytes > SAMPLE_BYTES || frames.length > count) {
      const first = frames.shift()!;
      bytes -= first.ink.byteLength + first.light.byteLength;
      archive.add(first);
    }
  }
  function finish(text: string, progress: Progress) {
    const history = archive.drain();
    try {
      const head = opening?.active ? .15 : 0;
      const start = opening?.finish(f => progress(f * head));
      const parity = order % 2 ? 0 : history.length ? .12 : .40;
      const retry = order === 4 && start?.segment?.kind === 'prefix' && start.moves.length >= 4 &&
        history.length > 0 && history.length + frames.length === total ? start.segment : undefined;
      const firstPass = retry ? .7 : 1;
      const report = (f: number) => progress(head + f * firstPass * (1 - head));
      // The compressed archive is a contiguous colour-history stream. When
      // it covers the whole take, run the normal outer-layer search over that
      // stream instead of restricting the primary pass to the final 126
      // frames and reserving the rest for a fragile reverse-only recovery.
      const full = history.length ? history.concat(frames) : frames;
      // Moving a frame into the rewind archive only clips the tail. Once
      // restored, a complete recording must still verify its supplied setup.
      const truncated = full.length !== total;
      const exactFullTake = !!text && !truncated;
      if (gridOptions.debug) console.error('FULL_PASS', JSON.stringify({
        history: history.length, frames: frames.length, full: full.length, total, exactFullTake, truncated,
      }));
      let checkWhole: (() => MultiResult | undefined) | undefined;
      const global = exactFullTake && full.length >= 10
        ? solveOuterLayers(full, puzzle, text, truncated, f => report(parity + (1 - parity) * f), [],
          total, start, observe, check => { checkWhole = check; })
        : undefined;
      const even = full.length >= 10
        ? readEven(full, puzzle, text, f => report(f * parity), truncated)
        : undefined;
      const tailEven = exactFullTake && frames.length >= 10
        ? readEven(frames, puzzle, text, f => report(f * parity), true)
        : undefined;
      const fallback = [even, tailEven].filter((value): value is MultiResult => !!value)
        .sort((a, b) => b.moves.length - a.moves.length)[0];
      const end = global && (global.status === 'matched' || global.status === 'inferred')
        ? global
        : fallback ?? global
          ?? (full.length >= 10
            ? solveOuterLayers(full, puzzle, text, truncated, f => report(parity + (1 - parity) * f), [], total, start, observe)
            : undefined);
      if (end && !end.segment) return { ...end, event };
      // A short gap between two independently observed ends can be a
      // cadence issue. Retry the reverse sweep once, retaining the original
      // prefix. joinGrid still requires simultaneous turns and exact states.
      if (retry && end?.segment?.kind === 'suffix' && end.moves.length >= 4) {
        const gap = end.segment.start - retry.end;
        if (gap > 0 && gap <= TAIL) {
          const source = history.concat(frames);
          const indices = gridSearchIndices(source);
          if (indices) {
            const split = indices.indexOf(history.length);
            const samples = indices.map(i => source[i]);
            const joined = solveOuterLayers(samples.slice(split), puzzle, text, true,
              f => progress(head + (firstPass + f * (1 - firstPass)) * (1 - head)),
              samples.slice(0, split), samples.length, start, observe);
            const complete = restoreGridFrames(joined, source, indices);
            if (complete) return { ...complete, event };
          }
        }
      }
      // Preserve successful reads and all existing retries. Spend a bounded
      // extra pass only if a partial result would otherwise be returned.
      if (checkWhole && (end?.segment || start?.segment) && start?.status !== 'matched' &&
          budgetEnd - performance.now() > 5000) {
        const whole = checkWhole();
        if (whole) return { ...whole, event };
      }
      // The verified entry states belong to different instants. Keep each
      // paired with its own turns, even when one endpoint has a longer path.
      const [main, other] = start && (!end || start.moves.length >= end.moves.length) ? [start, end] : [end, start];
      if (!main) return;
      const coverage = main.coverage * main.frames / total;
      if (!start?.segment || !end?.segment || !other?.segment || start.segment.end >= end.segment.start) {
        return { ...main, event, coverage };
      }
      const { segment, moves, initialGrip, diagnostics } = other;
      return {
        ...main, event, coverage: Math.min(1, coverage + other.coverage * other.frames / total),
        additionalSegments: [{ segment, moves, initialGrip, diagnostics }],
      };
    } finally {
      frames.length = 0;
      history.length = 0;
    }
  }
  return { add, finish };
}
