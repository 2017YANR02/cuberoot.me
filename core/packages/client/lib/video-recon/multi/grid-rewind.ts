import { camera, viewpoint } from './camera-fit';
import { rigidOrientations } from './cube-geometry';
import { evidenceOf, fixedReadout, samplingCaps } from './evidence';
import { applyTurn, playTurns, type PuzzleGeometry } from './geometry';
import { gridInverse } from './grid-actions';
import { continueGrid, type GridPoint } from './grid-continuation';
import { reframe } from './grid-grip';
import { joinGrid } from './grid-join';
import { gridRelock, supportedGridPath } from './grid-lock';
import type { GridFrame, locateGrid } from './grid-observation';
import type { GridEvidence } from './grid-readout';
import { rigidGridFlicks } from './grid-rigid';
import type { CameraPose } from './projection';
import { sameState } from './search';
import type { MultiResult, VideoTurn } from './types';

type Diagnostics = NonNullable<MultiResult['diagnostics']>;
type Location = ReturnType<typeof locateGrid>;

export function inverseSetup(puzzle: PuzzleGeometry, moves: VideoTurn[]) {
  const turns = new Map(puzzle.turns.map(t => [t.token, t]));
  return moves.slice().reverse().map(m => gridInverse(turns.get(m.token)!)).join(' ');
}

/** The reduced search compares edge strips as units. A real wide turn
 * can fool it near the start. Look for an independent stationary group
 * with the full NxN pattern before accepting a weak transition. */
function rewindStart(rows: GridEvidence[], puzzle: PuzzleGeometry, result: MultiResult, offset: number) {
  const intervals = result.diagnostics!.intervals;
  const caps = samplingCaps(puzzle);
  for (let i = 0; i + 4 <= intervals.length; i++) {
    const from = intervals[i].from;
    if (i && from - intervals[i - 1].to < 4) continue;
    const moves = result.moves.slice(i);
    const setup = inverseSetup(puzzle, moves);
    const state = playTurns(puzzle, puzzle.parse(setup));
    let index = from, pose: CameraPose = rows[from].pose;
    const score = (k: number) => {
      const r = rows[k];
      return evidenceOf(state, fixedReadout(puzzle, caps, { ...r, motion: 0 }));
    };
    const initial = score(from);
    if (!i) {
      if (initial.agreement < .71 || initial.coverage < .35) continue;
    } else {
      let value = -Infinity, clear = 0;
      for (let k = intervals[i - 1].to; k <= from; k++) {
        const view = score(k);
        if (view.agreement < .85 || view.coverage < .4) continue;
        clear++;
        if (value < view.score) { value = view.score; index = k; pose = rows[k].pose; }
      }
      if (clear < 2) continue;
    }
    const alternatives = rows.slice(0, index + 1).reverse().map(r => r.pose);
    return { checkpoint: { index: index + offset, state, pose }, skip: i, alternatives };
  }
}

function sample(time: number, pose: CameraPose, fit: number): Diagnostics['track'][number] {
  const { x, y, scale, yaw, pitch, roll, perspective } = viewpoint(pose);
  return { time, pose: [x, y, scale, yaw, pitch, roll, perspective], fit, motion: 0 };
}

function settle(
  puzzle: PuzzleGeometry, frames: GridFrame[], points: GridPoint[], base: MultiResult, skip: number,
  offset: number, prefix: MultiResult | undefined, candidates: number, setup: string, clipped: boolean,
) {
  const support = supportedGridPath(puzzle, frames, points);
  if (!support) return;
  const { steps } = support;
  const source = base.diagnostics!;
  const baseIntervals = source.intervals.slice(skip).map(t => ({
    ...t, from: t.from + offset, to: t.to + offset, peak: t.peak + offset,
  }));
  const spans: Diagnostics['intervals'] = steps.map(t => ({ ...t, peak: Math.round((t.from + t.to) / 2) }));
  let intervals = spans.concat(baseIntervals);
  let moves: VideoTurn[] = steps.map(t => ({
    token: t.token, start: frames[t.from].time, end: frames[t.to].time, uncertain: false,
    ...(t.inferredTiming && { inferredTiming: true as const }),
  })).concat(base.moves.slice(skip));
  const entry = support.points[0].state;
  if (!sameState(playTurns(puzzle, moves.map(t => t.token), entry), puzzle.solved)) return;
  const track = support.points.map(p => sample(frames[p.index].time, p.pose, p.agreement));
  const until = track.at(-1)!.time;
  track.push(...source.track.filter(s => s.time > until));
  const rotations = rigidOrientations(puzzle);
  if (rotations.some(r => sameState(applyTurn(puzzle.solved, r), entry))) return;
  const given = setup && playTurns(puzzle, puzzle.parse(setup));
  const grip = given ? rotations.find(r => sameState(applyTurn(given, r), entry)) : undefined;
  let complete = support.complete && !clipped && (!given || !!grip);
  let initialGrip = complete ? grip?.token : undefined;
  let overlap: number | undefined;
  if (prefix?.diagnostics && given && !complete) {
    const match = joinGrid(puzzle, prefix, entry, moves);
    if (match) {
      const crossing = moves[match.second].start;
      const index = new Map(frames.map((f, i) => [f.time, i]));
      const before = match.moves.slice(0, match.first).map((move, i) => {
        const from = index.get(move.start)!, to = index.get(move.end)!;
        return { ...prefix.diagnostics!.intervals[i], from, to, peak: Math.round((from + to) / 2), token: move.token };
      });
      intervals = [...before, ...intervals.slice(match.second)];
      const poses = prefix.diagnostics.track.filter(t => t.time < crossing).map(t => {
        const [x, y, scale, yaw, pitch, roll, perspective] = t.pose;
        return sample(t.time, reframe(camera({ x, y, scale, yaw, pitch, roll, perspective }), match.grip), t.fit);
      });
      track.splice(0, track.filter(t => t.time < crossing).length, ...poses);
      initialGrip = match.initialGrip;
      complete = true;
      moves = match.moves;
      overlap = match.overlap;
      candidates += prefix.diagnostics.candidates;
    }
  }
  if (intervals.some(({ from, to }, i) => !Number.isInteger(from) || !Number.isInteger(to) ||
    from >= to || (i && from < intervals[i - 1].to))) return;
  const inferred = inverseSetup(puzzle, moves);
  const start = complete && setup ? setup : inferred;
  const initial = playTurns(puzzle, puzzle.parse([start, initialGrip].filter(Boolean).join(' ')));
  if (!sameState(playTurns(puzzle, moves.map(m => m.token), initial), puzzle.solved)) return;
  const end = frames[offset + source.anchor].time;
  const segment = complete ? undefined : { kind: 'suffix' as const, start: moves[0].start, end, setup: inferred };
  const total = complete ? frames.length : frames.length - intervals[0].from;
  const visible = track.filter(t => t.fit >= .56).length;
  const result: MultiResult = {
    event: puzzle.id, puzzle: puzzle.id, moves, segment, initialGrip,
    status: complete ? given ? 'matched' : 'inferred' : 'partial',
    issue: complete ? undefined : given && support.complete ? 'inconsistent' : 'ambiguous',
    scramble: setup || inferred, frames: total, coverage: Math.min(1, visible / Math.max(1, total)),
    elapsedMs: base.elapsedMs,
    diagnostics: {
      ...source, version: 'grid-sweep-1', intervals, track, anchor: source.anchor + offset,
      candidates: source.candidates + candidates, matchFraction: support.value,
      ...(overlap && { overlap }),
    },
  };
  return result;
}

/** Grow a verified outer-layer suffix through the non-reduced part of
 * the solve. An optional forward path may only be joined inside an exact
 * spatio-temporal overlap. Missing actions never become a synthetic bridge. */
export function rewindGrid(
  frames: GridFrame[], location: Location, rows: GridEvidence[], base: MultiResult, puzzle: PuzzleGeometry,
  setup: string, prefix: MultiResult | undefined, clipped: boolean, progress: (value: number) => void,
) {
  const offset = frames.length - rows.length;
  if (!base.diagnostics || base.segment?.kind !== 'suffix' || offset < 1) return;
  const seed = rewindStart(rows, puzzle, base, offset);
  if (!seed || seed.checkpoint.index < 12) return;
  let checkpoint = seed.checkpoint;
  let accepted: MultiResult | undefined, points: GridPoint[] = [];
  let candidates = 0;
  const beta = [0, .52, .83, 1];
  for (let pass = 0; pass < 3; pass++) {
    const steady = pass === 0;
    const result = continueGrid(puzzle, frames, location, checkpoint, steady ? seed.alternatives : [], steady,
      v => progress(beta[pass] + v * (beta[pass + 1] - beta[pass])), steady ? (seed.skip ? .6 : 1) : .25);
    candidates += result.candidates;
    const path = rigidGridFlicks(puzzle, frames, result.points);
    const k = gridRelock(path);
    if (k >= path.length - 1) break;
    points = path.slice(k, points.length ? -1 : undefined).concat(points);
    const resolved = settle(puzzle, frames, points, base, seed.skip, offset, prefix, candidates, setup, clipped);
    if (resolved && !resolved.segment) return resolved;
    if (resolved && (!accepted || resolved.moves.length > accepted.moves.length)) accepted = resolved;
    if (!k || path[k].index < 12 || path[k].index > checkpoint.index - 8) break;
    checkpoint = path[k];
  }
  progress(1);
  return accepted;
}
