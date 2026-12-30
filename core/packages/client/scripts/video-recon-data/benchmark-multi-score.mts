/** Offline scoring only. No annotations or reference timing enter the analyzer. */
import { checkReconCompletion, cleanReconAlgText } from '@cuberoot/shared/recon-completion';
import { toCubingKilominx } from '@cuberoot/shared/kilominx-notation';
import { translateFtoFaceConvention } from '@cuberoot/puzzle-render-core/engine/fto/ftoEifMoves';
import { applyTurn, playTurns, type PuzzleGeometry, type PuzzleId, type Turn } from '../../lib/video-recon/multi/geometry';
import { puzzleGeometry } from '../../lib/video-recon/multi/puzzles';
import type { MultiResult, VideoTurn } from '../../lib/video-recon/multi/types';
import { comparePaths, physicalToken, rigidStates, type Evaluation } from './benchmark-multi-path.mts';

export type ReferenceTurn = { token: string; startSeconds?: number; endSeconds?: number };
export type Labels = string | (string | ReferenceTurn)[] | null;
const archiveEvent: Record<PuzzleId, string> = {
  '222': '2x2', '333': '3x3', '444': '4x4', '555': '5x5', '666': '6x6', '777': '7x7',
  minx: 'mega', pyram: 'pyra', skewb: 'skewb', sq1: 'sq1', fto: 'fto',
};
export function referenceTurns(input?: Labels): ReferenceTurn[] | null {
  if (!input) return null;
  const items = typeof input === 'string'
    ? cleanReconAlgText(input).replace(/\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)/g, ' ($1,$2) ').split(/\s+/).filter(Boolean)
    : input;
  if (!items.length) return null;
  return items.map(item => {
    const { token, startSeconds, endSeconds } = typeof item === 'string' ? { token: item } : item;
    if (!token?.trim() || startSeconds !== undefined && !(Number.isFinite(startSeconds) && startSeconds >= 0) ||
        endSeconds !== undefined && !(Number.isFinite(endSeconds) && endSeconds >= (startSeconds ?? 0))) {
      throw new Error('Invalid reference turn or timestamp');
    }
    return { token: token.trim(), startSeconds, endSeconds };
  });
}

type Prediction = VideoTurn | { token: string; initialGrip: true; start?: never; end?: never };
interface Difference {
  kind: 'exact' | 'equivalent' | 'substitution' | 'missing' | 'extra';
  referenceIndex?: number;
  predictionIndex?: number;
  reference?: ReferenceTurn;
  prediction?: Prediction;
  startDeltaMs?: number;
  endDeltaMs?: number;
}

const ms = (seconds: number) => Math.round(seconds * 1e5) / 100;

/** Secondary comparison in the scramble's frame. Apply only *reported*
 * rotations, never search for a grip that agrees with the reference. */
function scrambleFrame<T extends { token: string }>(puzzle: PuzzleGeometry, steps: T[], grip = '') {
  const turns = new Map(puzzle.turns.map(t => [t.token, t]));
  const labels = new Map<string, string>();
  for (const turn of puzzle.turns) {
    const key = turn.to.join(',');
    if (!labels.has(key)) labels.set(key, turn.token);
  }
  let toHand = Uint16Array.from(puzzle.slots, (_, i) => i);
  const toOriginal = toHand.slice();
  function rotate(turn: Turn) {
    if (!turn.rotation) throw new Error('Expected a whole-puzzle rotation');
    toHand = toHand.map(i => turn.to[i]);
    toHand.forEach((destination, source) => { toOriginal[destination] = source; });
  }
  const rewritten = [];
  try {
    if (grip) for (const token of puzzle.parse(grip)) rotate(turns.get(token)!);
    for (const [index, step] of steps.entries()) {
      const parts = puzzle.parse(physicalToken(step.token)).map(name => turns.get(name)!);
      if (!parts.length) return null;
      if (parts.every(t => t.rotation)) {
        parts.forEach(rotate);
        continue;
      }
      if (parts.length !== 1) return null;
      const permutation = toHand.map(i => toOriginal[parts[0].to[i]]);
      const token = labels.get(permutation.join(','));
      if (!token) return null;
      rewritten.push({ ...step, token, originalToken: step.token, originalIndex: index + 1 });
    }
    return rewritten;
  } catch { return null; }
}

export function alignTurns(id: PuzzleId, truth: ReferenceTurn[], moves: VideoTurn[]) {
  return compare(puzzleGeometry(id), truth, moves);
}

function compare(puzzle: PuzzleGeometry, truth: ReferenceTurn[], moves: Prediction[]) {
  const permutations = new Map(puzzle.turns.map(turn => [turn.token, turn.to.join(',')]));
  function physical({ token }: { token: string }) {
    try {
      const parts = puzzle.parse(physicalToken(token));
      if (parts.length === 1) return permutations.get(parts[0]) ?? token;
    } catch { /* Unknown notation can only match literally. */ }
    return token;
  }
  return align(truth, moves, truth.map(physical), moves.map(physical));
}

/** Levenshtein alignment. Equal-cost paths favour more matching turns.
 * Store only the traceback directions plus two rolling cost rows. */
function align(truth: ReferenceTurn[], moves: Prediction[], a: string[], b: string[]) {
  const stride = b.length + 1, penalty = Math.min(a.length, b.length) + 1;
  if ((a.length + 1) * stride > 16_000_000) throw new RangeError('Too many turns for alignment');
  const path = new Uint8Array((a.length + 1) * stride);
  let prev = Int32Array.from({ length: stride }, (_, j) => j * penalty);
  let row = new Int32Array(stride);
  let i = 0, j = 0;
  for (i = 1; i <= a.length; i++) {
    row[0] = i * penalty;
    for (j = 1; j <= b.length; j++) {
      const diagonal = prev[j - 1] + (a[i - 1] === b[j - 1] ? -1 : penalty);
      const missing = prev[j] + penalty, extra = row[j - 1] + penalty;
      const best = Math.min(diagonal, missing, extra);
      path[i * stride + j] = best === diagonal ? 0 : best === missing ? 1 : 2;
      row[j] = best;
    }
    [prev, row] = [row, prev];
  }
  const differences: Difference[] = [];
  i = a.length;
  j = b.length;
  while (i || j) {
    const direction = i === 0 ? 2 : j === 0 ? 1 : path[i * stride + j];
    const reference = direction === 2 ? undefined : truth[i - 1];
    const prediction = direction === 1 ? undefined : moves[j - 1];
    const matched = !!reference && !!prediction && a[i - 1] === b[j - 1];
    differences.push({
      kind: !reference ? 'extra' : !prediction ? 'missing' : !matched ? 'substitution'
        : reference.token === prediction.token ? 'exact' : 'equivalent',
      referenceIndex: reference ? i : undefined, predictionIndex: prediction ? j : undefined,
      reference, prediction,
      startDeltaMs: matched && reference.startSeconds !== undefined && prediction.start !== undefined
        ? ms(prediction.start - reference.startSeconds) : undefined,
      endDeltaMs: matched && reference.endSeconds !== undefined && prediction.end !== undefined
        ? ms(prediction.end - reference.endSeconds) : undefined,
    });
    if (reference) i--;
    if (prediction) j--;
  }
  differences.reverse();
  const exact = differences.filter(d => d.kind === 'exact').length;
  const matched = exact + differences.filter(d => d.kind === 'equivalent').length;
  const errors = differences.flatMap(d => [d.startDeltaMs, d.endDeltaMs]).filter((v): v is number => v !== undefined);
  return {
    expected: a.length, predicted: b.length, exact, matched, distance: differences.length - matched,
    literalSequence: exact === differences.length, sameTurns: matched === differences.length,
    timedBoundaries: errors.length, meanAbsoluteMs: errors.length ? errors.reduce((n, v) => n + Math.abs(v), 0) / errors.length : null,
    differences,
  };
}

/** A second observer can describe the same physical path with different
 * grips. Compare complete sticker states after each non-rigid action, up to
 * the rigid rotations supported by this puzzle. A matching final state
 * alone does not establish a matching trajectory. */
function trajectory(puzzle: PuzzleGeometry, scramble: string, truth: ReferenceTurn[], moves: Prediction[]) {
  if (!scramble) return null;
  let opening: Uint8Array;
  try { opening = playTurns(puzzle, puzzle.parse(scramble)); }
  catch { return null; }
  const group = rigidStates(puzzle);
  const labels = new Map(puzzle.turns.map(t => [t.token, t]));
  function representative(state: Uint8Array) {
    // The rotation group is closed under inversion, so gathering and
    // scattering by each permutation enumerate exactly the same states.
    let best = String.fromCharCode(...state);
    for (const permutation of group) {
      const key = String.fromCharCode(...permutation.map(i => state[i]));
      if (key < best) best = key;
    }
    return best;
  }
  function trace<T extends ReferenceTurn | Prediction>(all: T[]) {
    let state = opening;
    const steps: (T & { originalIndex: number })[] = [], keys: string[] = [];
    for (const [index, step] of all.entries()) {
      const actions = puzzle.parse(physicalToken(step.token)).map(name => labels.get(name)!);
      if (!actions.length) throw new Error('Empty action');
      const rigid = actions.every(t => t.rotation);
      if (!rigid && 'initialGrip' in step) throw new Error('Invalid initial grip');
      for (const turn of actions) state = applyTurn(state, turn);
      if (rigid) continue;
      steps.push({ ...step, originalIndex: index + 1 });
      keys.push(representative(state));
    }
    return { steps, keys };
  }
  let reference;
  try { reference = trace(truth); }
  catch { return null; }
  if (!reference.steps.length) return null;
  // Keep an illegal prediction in the denominator with no credited turns.
  let prediction, error;
  try { prediction = trace(moves); }
  catch (e) { error = e instanceof Error ? e.message : String(e); }
  return {
    orientations: group.length, error,
    ...align(reference.steps, prediction?.steps ?? [], reference.keys, prediction?.keys ?? []),
  };
}

/** Replay against *the external scramble*. A predicted scramble followed by
 * the engine's own solution is not independent evidence of correctness. */
export async function scoreResult(result: MultiResult, scramble: string, truth: ReferenceTurn[] | null, evaluation: Evaluation = {}) {
  const id = result.puzzle;
  const puzzle = puzzleGeometry(id);
  const event = archiveEvent[id];
  const notation = (text: string) => {
    if (id === 'fto') return translateFtoFaceConvention(text, 'lowcubes');
    // Our simulator turns the two central slices together on even cubes.
    // cubing.js needs an explicit layer range for these uppercase moves.
    if (id === '444' || id === '666') {
      const range = id === '444' ? '2-3' : '3-4';
      const face = { M: 'L', E: 'D', S: 'F' };
      return text.replace(/(^|\s)([MES])(?=2?'?(?:\s|$))/g,
        (_, space, slice: keyof typeof face) => space + range + face[slice] + 'w');
    }
    // Megaminx shares Kilominx's lower-ring face names. Normalize /sim
    // C/A/I/BF/E first, then DR/DL/DBL/DBR -> FR/FL/DL/DR for cubing.js.
    // This conversion belongs only at the independent archive replay boundary.
    if (id === 'minx') {
      try { return toCubingKilominx(puzzle.parse(text).join(' ')); }
      catch { /* Let the archive checker handle other supported spellings. */ }
    }
    return text;
  };
  const replay = async (steps: { token: string }[] | null, grip = '') => {
    if (!scramble || !steps?.length) return 'unchecked';
    if (grip && !scrambleFrame(puzzle, [], grip)) return 'invalid';
    const solution = [grip, ...steps.map(s => s.token)].join(' ').trim();
    return (await checkReconCompletion({ event, scramble: notation(scramble), solution: notation(solution) })).status;
  };
  let sameSetup: boolean | null = null;
  const partialSegment = !!result.segment || !!result.additionalSegments?.length;
  if (scramble && result.scramble && !partialSegment) {
    try {
      const setup = (alg: string) => playTurns(puzzle, puzzle.parse(alg));
      const a = setup(scramble), b = setup(result.scramble);
      sameSetup = a.every((color, i) => color === b[i]);
    } catch { /* Unsupported setup grammar remains unverified. */ }
  }
  const physicalTruth = id === 'fto' && evaluation.notation === 'lowcubes' && truth
    ? truth.map(t => ({ ...t, token: translateFtoFaceConvention(t.token, 'simulator') })) : truth;
  const reference = physicalTruth && scrambleFrame(puzzle, physicalTruth);
  const predicted = reference && scrambleFrame(puzzle, result.moves, result.initialGrip);
  const prefix: Prediction[] = result.initialGrip?.trim().split(/\s+/).filter(Boolean)
    .map(token => ({ token, initialGrip: true })) ?? [];
  const raw = [...prefix, ...result.moves];
  const referenceState = await replay(physicalTruth);
  return {
    alignment: truth ? compare(puzzle, truth, raw) : null,
    scrambleFrame: reference?.length && predicted ? compare(puzzle, reference, predicted) : null,
    trajectory: physicalTruth && !partialSegment ? trajectory(puzzle, scramble, physicalTruth, raw) : null,
    state: { reference: referenceState, prediction: partialSegment ? 'unchecked' as const : await replay(result.moves, result.initialGrip), sameSetup },
    ...comparePaths(puzzle, result, truth, evaluation),
  };
}
