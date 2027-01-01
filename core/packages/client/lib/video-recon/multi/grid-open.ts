import { gridOptions } from './grid-options';
import { viewpoint, type Viewpoint } from './camera-fit';
import { rigidOrientations } from './cube-geometry';
import { applyTurn, playTurns, type PuzzleGeometry } from './geometry';
import type { GridFrame } from './grid-observation';
import { openAnchor } from './grid-open-locate';
import { cameraSearch, layerSearch, refineLayerAliases, suppressStalledReversals, type OpenSearch } from './grid-open-search';
import { verifyOpening } from './grid-open-verify';
import { openingModel } from './grid-open-votes';
import { imageChange } from './pixels';
import { rotate, type CameraPose } from './projection';
import type { MultiResult } from './types';

function commonPrefix(puzzle: PuzzleGeometry, a: { token: string }[], b: { token: string }[]) {
  const rotations = rigidOrientations(puzzle);
  const turns = new Map(puzzle.turns.map(t => [t.token, t.to]));
  let x = Uint16Array.from(puzzle.solved.keys()), y = x;
  for (let j = 0; j < Math.min(a.length, b.length); j++) {
    const p = turns.get(a[j].token), q = turns.get(b[j].token);
    if (!p || !q) return false;
    x = x.map(k => p[k]);
    y = y.map(k => q[k]);
    if (!rotations.some(r => x.every((v, i) => r.to[v] === y[i]))) return false;
  }
  return true;
}

/** A supplied scramble fixes the colour of every slot, including the
 * unsolved centres. Follow it forwards in that coordinate frame. Never
 * stitch the result to an independently recognised ending. */
export function readGridOpening(
  frames: GridFrame[], puzzle: PuzzleGeometry, scramble: string, progress: (p: number) => void,
): MultiResult | undefined {
  const begin = performance.now();
  const opening = openingWindow(frames, puzzle, scramble, progress);
  if (!opening) return;
  const { result, verified, candidates } = opening;
  const output = openingResult(frames, puzzle, scramble, result, verified, candidates, begin,
    (i, pose) => openingMotion(frames, i, pose));
  if (output) progress(1);
  return output;
}

export function openingWindow(
  frames: GridFrame[], puzzle: PuzzleGeometry, scramble: string, progress: (p: number) => void,
) {
  if (!/^[4567]/.test(puzzle.id) || !scramble.trim() || frames.length < 12) return;
  const { width, height } = frames[0];
  if (frames.some(({ width: w, height: h, time }, i) => w !== width || h !== height || !Number.isFinite(time)
    || (i > 0 && (time <= frames[i - 1].time || time - frames[i - 1].time > .18)))) return;
  let state: Uint8Array;
  try { state = playTurns(puzzle, puzzle.parse(scramble)); } catch { return; }
  const model = openingModel(puzzle);
  const anchor = openAnchor(frames, model, state);
  if (!anchor) return;
  progress(.12);
  let candidates = 0;
  const attempt = (wide: boolean, start: number, span: number) => {
    const camera = cameraSearch(frames, model, anchor, wide, f => progress(start + f * span * .83));
    const result = layerSearch(frames, model, camera.path,
      f => progress(start + (.83 + f * .17) * span), wide ? 84 : 56);
    const aliasChanges = refineLayerAliases(model, result);
    if (aliasChanges && gridOptions.debug) console.error('OPEN_ALIAS_REFINEMENT', JSON.stringify({ aliasChanges }));
    const stalledReversals = suppressStalledReversals(frames, model, result);
    if (stalledReversals && gridOptions.debug) console.error('OPEN_STALLED_REVERSALS', JSON.stringify({ stalledReversals }));
    candidates += camera.candidates + result.candidates;
    const verified = verifyOpening(frames, model, result);
    if (verified) return { result, verified };
  };
  // With small, fast puzzles a blurred frame can favour an excessive
  // viewpoint jump. Retry with fewer camera proposals only for short
  // prefixes. Never extend the first result over a disagreement.
  const retry = model.n <= 5;
  let best = attempt(true, .12, retry ? .56 : .87);
  if (retry && (!best || best.verified.intervals.length <= 8)) {
    const alternate = attempt(false, .68, .31);
    if (alternate && (!best || (alternate.verified.intervals.length > best.verified.intervals.length &&
      commonPrefix(puzzle, best.verified.intervals, alternate.verified.intervals)))) best = alternate;
  }
  if (!best) return;
  return { ...best, candidates, model, anchor };
}

export function openingMotion(frames: GridFrame[], index: number, pose: CameraPose) {
  return index ? imageChange(frames[index - 1], frames[index], {
    x: pose.x, y: pose.y, size: 3 * pose.scale, confidence: 1,
  }) : 0;
}

type OpeningTiming = Pick<GridFrame, 'time' | 'width' | 'height'>;

export function openingResult(
  frames: OpeningTiming[], puzzle: PuzzleGeometry, scramble: string, result: OpenSearch,
  verified: NonNullable<ReturnType<typeof verifyOpening>>, candidates: number, begin: number,
  motionAt: (index: number, pose: CameraPose) => number,
): MultiResult | undefined {
  const { width, height } = frames[0], state = result.path[0].state;
  const { support, intervals, rotations, fit, usable } = verified;
  const rows = result.path.slice(0, support.length);
  const timeAt = (k: number) => frames[rows[k].index].time;
  const moves = intervals.map(({ from, to, token }) => ({
    token, start: timeAt(from), end: timeAt(to), uncertain: false,
  }));
  const replay = playTurns(puzzle, puzzle.parse(moves.map(m => m.token).join(' ')), state);
  let expected = verified.state;
  for (const { grip } of rotations) expected = applyTurn(expected, grip);
  if (!replay.every((color, i) => color === expected[i])) return;
  let prior: Viewpoint | undefined;
  const diagnostics: NonNullable<MultiResult['diagnostics']> = {
    version: 'grid-opening-1', width, height, intervals,
    anchor: 0, finishScore: 0, matchFraction: fit, candidates,
    track: rows.map(({ pose, index }, i) => {
      for (const change of rotations) {
        if (i < change.index) continue;
        const { axis, radians } = change.grip.spins[0];
        pose = { ...pose, right: rotate(pose.right, axis, radians),
          up: rotate(pose.up, axis, radians), toward: rotate(pose.toward, axis, radians) };
      }
      const { x, y, scale, perspective, yaw, pitch, roll } = prior = viewpoint(pose, prior);
      const motion = i ? motionAt(index, pose) : 0;
      return { time: timeAt(i), pose: [x, y, scale, yaw, pitch, roll, perspective], fit: support[i].fit, motion };
    }),
  };
  return {
    event: puzzle.id, puzzle: puzzle.id, status: 'partial', issue: 'ambiguous', scramble, moves, diagnostics,
    segment: { kind: 'prefix', start: timeAt(0), end: timeAt(rows.length - 1), setup: scramble },
    frames: frames.length, frameTimes: frames.map(f => f.time), coverage: usable / frames.length,
    elapsedMs: performance.now() - begin,
  };
}

