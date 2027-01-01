import type { ObserveCube } from './cube-preview';
import { rigidOrientations } from './cube-geometry';
import { meetFrontiers } from './cube-frontier';
import { evidenceOf, fixedReadout, samplingCaps } from './evidence';
import { applyTurn, playTurns, type PuzzleGeometry } from './geometry';
import { gridInverse } from './grid-actions';
import type { GridFrame } from './grid-observation';
import { openTrack } from './grid-open-locate';
import { gridOptions } from './grid-options';
import { sweepGrid, type SweepPoint } from './grid-sweep';
import type { GridTrack } from './grid-trajectory';
import { sameState } from './search';
import type { MultiResult } from './types';

type Row = { state: Uint8Array; index: number; token?: string };

// An action spans this observation and the next, which can be several
// frames apart. Reverse both endpoints and the action together.
function timeline(root: SweepPoint, reversedEnd?: number): Row[] {
  const rows: Row[] = [];
  let previous: SweepPoint | undefined;
  for (let row: SweepPoint | undefined = root; row; row = row.next) {
    rows.push(reversedEnd == null
      ? { state: row.state, index: row.index, token: row.action?.token }
      : { state: row.state, index: reversedEnd - row.index,
        token: previous?.action && gridInverse(previous.action) });
    previous = row;
  }
  return reversedEnd == null ? rows : rows.reverse();
}

export function joinSweeps(forward: SweepPoint[][], backward: SweepPoint[][]) {
  // Both directions used the same camera track, so their poses already
  // agree. A free rotation at the join would invalidate that observation.
  if (forward.length !== backward.length) return;
  const end = backward.length - 1;
  let best: { f: SweepPoint; b: SweepPoint; score: number } | undefined;
  for (let i = 0; i <= end; i++) {
    const hit = meetFrontiers(forward[end - i], backward[i],
      row => String.fromCharCode(...row.state), (f, b) => f.score + b.score);
    if (hit.best && (!best || hit.best.score > best.score)) best = hit.best;
  }
  if (best) return timeline(best.f, end).slice(0, -1).concat(timeline(best.b));
}

export function verifySweeps(
  puzzle: PuzzleGeometry, text: string, frames: GridFrame[], track: GridTrack[],
  progress: (f: number) => void, begin: number, observe?: ObserveCube, deadline?: number,
): MultiResult | undefined {
  const poses = track.map(row => row.pose);
  const observations = track.map(({ frame, pose }) => openTrack(frame, pose));
  const initial = playTurns(puzzle, puzzle.parse(text));
  const grips = rigidOrientations(puzzle);
  const starts = [initial, ...grips.map(turn => applyTurn(initial, turn))];
  const caps = samplingCaps(puzzle);
  const last = frames.length - 1;
  function verify(path: Row[], version: string, candidates: number): MultiResult | undefined {
    if (path[0]?.index !== 0 || path.at(-1)?.index !== last) return;
    const spans = path.flatMap(({ token, index }, i) =>
      token && path[i + 1] ? [{ token, from: index, to: path[i + 1].index }] : []);
    if (spans.length <= 40) return;
    const start = path[0].state;
    const initialGrip = grips.find(turn => sameState(applyTurn(initial, turn), start))?.token;
    if (initialGrip === undefined || !sameState(path.at(-1)!.state, puzzle.solved)) return;
    try {
      const moves = puzzle.parse(spans.map(move => move.token).join(' '));
      if (!sameState(playTurns(puzzle, moves, start), puzzle.solved)) return;
    } catch {
      return;
    }
    const fits = path.map(row => evidenceOf(row.state, fixedReadout(puzzle, caps, observations[row.index])).agreement);
    const meanFit = fits.reduce((sum, value) => sum + value, 0) / fits.length;
    const lowFit = fits.filter(value => value < .45).length;
    if (gridOptions.debug) console.error(version, { candidates, steps: spans.length, meanFit, lowFit, initialGrip });
    if (!(meanFit >= .58 && lowFit <= Math.max(8, fits.length * .35))) return;
    return {
      event: puzzle.id, puzzle: puzzle.id, scramble: text, initialGrip, status: 'matched',
      moves: spans.map(({ token, from, to }) => ({
        token, start: frames[from].time, end: frames[to].time, uncertain: false,
      })),
      frames: frames.length, coverage: 1, elapsedMs: performance.now() - begin,
      diagnostics: {
        version, width: frames[0].width, height: frames[0].height, candidates,
        anchor: last, finishScore: fits.at(-1)!, matchFraction: meanFit,
        intervals: spans.map(span => ({ ...span, peak: Math.round((span.from + span.to) / 2), fit: meanFit })),
        track: observations.map(({ frame, view: p }) => ({
          time: frame.time, pose: [p.x, p.y, p.scale, p.yaw, p.pitch, p.roll, p.perspective],
          fit: meanFit, motion: 0,
        })),
      },
    };
  }
  const width = deadline == null ? gridOptions.sweepWidth : Math.min(10, gridOptions.sweepWidth);
  const back = sweepGrid(puzzle, frames, poses, puzzle.solved,
    f => progress(gridOptions.skipReverse ? f : .5 * f), width, true, starts, { observe, deadline });
  if (!back.path.length) return;
  const first = verify(timeline(back.path[0]), 'grid-sweep-known-1', back.candidates);
  if (first || gridOptions.skipReverse) return first;
  const front = sweepGrid(puzzle, frames.slice().reverse(), poses.slice().reverse(), starts,
    f => progress(.5 + .5 * f), width, true, undefined, { observe, deadline, fromStart: true });
  if (!front.path.length) return;
  const second = verify(timeline(front.path[0], last), 'grid-reverse-sweep-known-1', front.candidates);
  if (second) return second;
  const combined = joinSweeps(front.layers, back.layers);
  if (combined) return verify(combined, 'grid-joined-sweep-known-1', front.candidates + back.candidates);
}
