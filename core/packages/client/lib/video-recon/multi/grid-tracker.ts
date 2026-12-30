import { rigidOrientations } from './cube-geometry';
import { readEven } from './even-tracker';
import { applyTurn, playTurns, type PuzzleGeometry } from './geometry';
import { createGridHistory, gridSearchIndices, restoreGridFrames } from './grid-film';
import { gridFrame, locateGrid, type GridFrame } from './grid-observation';
import { outerActionsFor } from './grid-readout';
import { createGridOpening } from './grid-open-stream';
import { observeGrid } from './grid-readout';
import { inverseSetup, rewindGrid } from './grid-rewind';
import { gridSearch } from './grid-search';
import { gridTrajectory } from './grid-trajectory';
import { disambiguateGridAliases, gridSupport, gridTerminal, reliableGridRange } from './grid-verify';
import { readLastLayerRows } from './last-layer';
import { sameState } from './search';
import type { MultiResult, PixelFrame, VideoEvent } from './types';

type Progress = (fraction: number) => void;

function solveOuterLayers(
  frames: GridFrame[], puzzle: PuzzleGeometry, text: string,
  clipped: boolean, progress: Progress,
  history: GridFrame[], total: number, prefix?: MultiResult,
): MultiResult | undefined {
  const begin = performance.now();
  const film = history.concat(frames);
  const location = history.length ? locateGrid(film) : undefined;
  const tail = location && {
    typical: location.typical, seeds: location.seeds.slice(history.length), spots: location.spots.slice(history.length),
  };
  const portion = location ? .31 : 1;
  const track = gridTrajectory(frames, Number(puzzle.id[0]), f => progress(portion * f * .64), tail);
  if (!track || track.length !== frames.length) return;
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
export function createGridTracker(puzzle: PuzzleGeometry, event: VideoEvent, duration: number, setup = '') {
  const order = Number(puzzle.id[0]);
  const short = duration <= 10;
  const count = Math.ceil((short ? duration : TAIL) * 30) + 3;
  const edge = Math.min(384, Math.floor(Math.sqrt(SAMPLE_BYTES / (2 * count))));
  const frames: GridFrame[] = [];
  const archive = createGridHistory();
  const opening = !short && setup ? createGridOpening(puzzle, setup, 300) : undefined;

  let origin: number | undefined, truncated = false, bytes = 0, total = 0;
  function add(frame: PixelFrame) {
    total++;
    origin ??= frame.time;
    const early = !short && frame.time - origin < duration - TAIL - .002;
    if (early) truncated = true;
    const rewind = frame.time - origin >= duration - REWIND_SECONDS;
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
      truncated = true;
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
      const end = frames.length >= 10
        ? readEven(frames, puzzle, text, f => report(f * parity), truncated)
          ?? solveOuterLayers(frames, puzzle, text, truncated, f => report(parity + (1 - parity) * f), history, total, start)
        : undefined;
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
              samples.slice(0, split), samples.length, start);
            const complete = restoreGridFrames(joined, source, indices);
            if (complete) return { ...complete, event };
          }
        }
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
