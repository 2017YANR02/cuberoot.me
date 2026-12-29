import { viewpoint, type Viewpoint } from './camera-fit';
import { rigidOrientations } from './cube-geometry';
import { applyTurn, playTurns, type PuzzleGeometry } from './geometry';
import { locateGrid, type GridFrame } from './grid-observation';
import { sameState } from './search';
import type { MultiResult } from './types';
import { boundaries, shortlist } from './even-boundary';
import { evenModel, inColorFrame, reducedIndex } from './even-paths';
import { auditEven } from './even-perspective';
import { evenPoseEstimator } from './even-pose';
import { changeBasis, inspectFrame, sampleGeometry, stabilize } from './even-readout';
import { alignEven, type EvenAlignment } from './even-refine';
import { searchEven } from './even-search';
import { continuous, verifyEven } from './even-verify';

/** A half turn of the whole puzzle about U exchanges the two otherwise
 * equivalent choices of front. Prefer right-hand notation. Transform the
 * camera, palette, and both physical states together with the moves. */
function notation(best: EvenAlignment, puzzle: PuzzleGeometry, entered?: Uint8Array) {
  const { candidate: { plan, option } } = best;
  const order = Number(puzzle.id[0]);
  const turns = plan.moves.map(move => move.token);
  const preferRight = turns.filter(m => m.includes('L')).length > turns.filter(m => m.includes('R')).length;
  const faces = [0, 4, 5, 3, 1, 2];
  const half = evenModel().grips.find(g => g.colors.every((c, i) => c === faces[i]))!;
  for (const flip of [preferRight, !preferRight]) {
    const paletteOrder = Array.from(option.grip.colors, (c, i) => flip ? option.grip.colors[faces[i]] : c);
    const tokens = turns.map(name => {
      const token = flip ? name.replace(/[RLFB]/, f => 'LRBF'['RLFB'.indexOf(f)]) : name;
      if (order === 6 && token.startsWith('2')) return puzzle.parse('2-3' + token[1] + 'w2')[0];
      return order === 6 && token.includes('w') ? '3' + token : token;
    });
    const expand = (state: Uint8Array) => {
      const base = flip ? inColorFrame(state, half) : state;
      return Uint8Array.from(puzzle.solved, (_, i) => base[reducedIndex(i, order)]);
    };
    const initial = expand(plan.phases[0][0]);
    const end = expand(plan.phases.at(-1)![0]);
    if (!sameState(playTurns(puzzle, tokens, initial), end)) continue;
    if (option.reverse ? !sameState(initial, puzzle.solved) : !sameState(end, puzzle.solved)) continue;
    const inverse = (m: string) => m.endsWith('2') ? m : m.endsWith("'") ? m.slice(0, -1) : m + "'";
    const reduced: string[] = [];
    for (const token of tokens) {
      if (reduced.at(-1) === inverse(token)) reduced.pop();
      else reduced.push(token);
    }
    const setup = option.reverse ? '' : reduced.slice().reverse().map(inverse).join(' ');
    if (!sameState(playTurns(puzzle, puzzle.parse(setup)), initial)) continue;
    const grip = entered ? rigidOrientations(puzzle).find(r => sameState(applyTurn(entered, r), initial)) : undefined;
    if (entered && !grip) continue;
    const reducedMoves = reduced.length < tokens.length ? reduced : undefined;
    return { paletteOrder, tokens, setup, initialGrip: grip?.token || undefined, reducedMoves };
  }
}

/** Specialized reader for opposite edge exchange on even cubes. This
 * works from observations alone. A supplied setup is checked on every
 * sticker of the full-size puzzle, after the visual path is selected. */
export function readEven(
  frames: GridFrame[], puzzle: PuzzleGeometry, scramble: string, progress: (fraction: number) => void, clipped = false,
): MultiResult | undefined {
  const begin = performance.now(), text = scramble.trim();
  if ((puzzle.id !== '444' && puzzle.id !== '666') || frames.length < 16 || frames.length > 310) return;
  if (frames.some((f, i) => !Number.isFinite(f.time) || i > 0 && f.time <= frames[i - 1].time)) return;
  let entered: Uint8Array | undefined;
  if (text) {
    try { entered = playTurns(puzzle, puzzle.parse(text)); } catch { return; }
  }
  const order = Number(puzzle.id[0]);
  const { spots, seeds, typical } = locateGrid(frames);
  const { width, height } = frames[0];
  if (!(typical >= 22 && typical <= 1.6 * Math.max(width, height))) return;
  const geometry = sampleGeometry(puzzle);
  const pose = evenPoseEstimator(order);
  const all = frames.map((frame, i) => {
    if (i % 12 === 0) progress(.08 + .25 * i / frames.length);
    return inspectFrame(frame, i, pose(frame, spots[i], seeds[i]?.pose, typical), geometry);
  });
  if (all.filter(row => row.split > .36).length < 2) return;
  const identify = boundaries(all, order, typical);
  const range = clipped ? identify.suffix() : all;
  if (!range) return;
  const motions = continuous(range, typical);
  if (!motions) return;

  const stride = Math.ceil(range.length / 96);
  const sample = range.filter((_, i) => i % stride === 0 || i === range.length - 1);
  stabilize(sample);
  const options = shortlist(sample, identify.search(sample, false));
  if (!clipped) options.push(...shortlist(sample, identify.search(sample, true)));
  if (!options.length) return;
  progress(.4);
  const search = searchEven(sample, options, f => progress(.4 + f * .27));
  const results = alignEven(search.best, sample, geometry, typical);
  progress(.96);
  const sums = sample.map((row, i) => {
    let amount = 0;
    if (i) for (let j = sample[i - 1].index + 1; j <= row.index; j++) amount += motions[j - range[0].index];
    return amount;
  });
  const best = auditEven(results, sample, geometry, puzzle, typical, sums);
  if (!best) return;
  const evidence = verifyEven(best, sample, sums);
  if (!evidence) return;

  // A whole-solve scramble never describes the start of a clipped suffix.
  const converted = notation(best, puzzle, clipped ? undefined : entered);
  if (!converted) return;
  const { tokens, setup, initialGrip, paletteOrder, reducedMoves } = converted;
  const { fit, intervals, coverage, anchor, finishScore } = evidence;
  const { reverse } = best.candidate.option;
  const moves = intervals.map(({ from, to, historyGain, gain, margin }, i) => {
    const uncertain = historyGain + gain + margin < .11;
    return { token: tokens[i], start: sample[from].frame.time, end: sample[to].frame.time, uncertain,
      ...(uncertain && { inferredTiming: true as const }) };
  });
  const segment: MultiResult['segment'] = clipped || reverse ? {
    kind: reverse ? 'prefix' : 'suffix', setup, start: sample[0].frame.time, end: sample.at(-1)!.frame.time,
  } : undefined;
  let camera: Viewpoint | undefined;
  const diagnostics: NonNullable<MultiResult['diagnostics']> = {
    version: 'even-edges-2', width, height, paletteOrder, reducedMoves, anchor, finishScore, matchFraction: fit,
    candidates: search.count, alternatives: results.length,
    intervals: intervals.map((v, i) => ({ ...v, token: tokens[i] })),
    track: sample.map(({ frame, index }, i) => {
      const row = best.fits[i];
      camera = viewpoint(changeBasis(row.pose, paletteOrder), camera);
      const { x, y, scale, yaw, pitch, roll, perspective } = camera;
      return { time: frame.time, pose: [x, y, scale, yaw, pitch, roll, perspective], fit: row.fit,
        motion: motions[index - range[0].index] };
    }),
  };
  progress(1);
  return {
    event: puzzle.id, puzzle: puzzle.id, scramble: text || setup, initialGrip, segment, moves,
    status: segment ? 'partial' : text ? 'matched' : 'inferred',
    issue: segment ? (reverse ? 'no-finish' : 'ambiguous') : undefined,
    frames: frames.length, coverage: coverage * range.length / frames.length, elapsedMs: performance.now() - begin,
    diagnostics,
  };
}
