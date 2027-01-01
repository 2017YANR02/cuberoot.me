/**
 * Independent scoring for an already exported 4x4 playback. Reads no frames
 * or detector internals. cubing.js is intentionally separate from our reader.
 * Match the initial colours, then require the exact *transformation* on all
 * numbered pieces after every turn (up to a rigid orientation), not just the
 * same final pattern. Record a mismatch even if the rest of the solve agrees.
 */
import { referenceSource, type MultiResult } from './multi/types';

const rotations = /^(?:x|y|z)2?'?$/;
export const fourWideToken = (s: string) =>
  s.replace(/^((?:\d+-\d+|\d*))([rludfb])(2?'?)$/, (_, width, face, amount) => width + face.toUpperCase() + 'w' + amount);
const wcaToken = (s: string) =>
  fourWideToken(s)
    // CubeRoot's four-layer M/E/S turn both middle slices. On even cubes
    // cubing.js uses the lower-case spelling for exactly that permutation.
    .replace(/^[MES](?=2?'?$)/, (letter) => letter.toLowerCase());
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).map(wcaToken);

export async function scoreFourReplay(replay: MultiResult, scramble: string, reference: string) {
  if (replay.event !== '444' || replay.puzzle !== '444' || !scramble.trim() || !reference.trim())
    throw Error('Provide a 4x4 replay with an independent scramble and reference solution');
  const { puzzles } = await import('cubing/puzzles');
  const puzzle = await puzzles['4x4x4'].kpuzzle();
  const identity = puzzle.identityTransformation();
  const group = [{ word: '', action: identity }];
  for (const row of group)
    for (const axis of ['x', 'y']) {
      const action = row.action.applyMove(axis);
      if (!group.some((x) => action.isIdentical(x.action)))
        group.push({ word: (row.word + ' ' + axis).trim(), action });
    }
  if (group.length !== 24) throw Error('Unexpected orientation group');
  const solved = puzzle.defaultPattern();
  const start = solved.applyAlg(words(scramble).join(' '));
  const setup = solved.applyAlg(
    words([replay.scramble, replay.initialGrip].filter(Boolean).join(' ')).join(' '),
  );
  const face = group.find((g) => start.applyTransformation(g.action).isIdentical(setup));
  const finish = (state: typeof solved) =>
    group.some((g) => solved.applyTransformation(g.action).isIdentical(state));
  let steps = identity;
  const expected: { move: string; steps: typeof identity }[] = [];
  for (const move of words(reference)) {
    steps = steps.applyMove(move);
    if (!rotations.test(move)) expected.push({ move, steps });
  }
  if (!finish(start.applyTransformation(steps)) || !expected.length)
    throw Error('Invalid reference solution');
  const detail: {
    turn: number;
    at: number;
    expected?: string;
    actual: string;
    matched: boolean;
    rotation?: string;
  }[] = [];
  let current = face?.action ?? identity,
    paint = setup,
    last = -Infinity,
    timeline = true;
  for (const move of replay.moves) {
    const m = wcaToken(move.token);
    if (
      !Number.isFinite(move.start) ||
      !Number.isFinite(move.end) ||
      move.start < last - 1e-6 ||
      move.end < move.start
    )
      timeline = false;
    last = move.end;
    current = current.applyMove(m);
    paint = paint.applyMove(m);
    if (rotations.test(m)) continue;
    const ref = expected[detail.length];
    const alignment =
      ref && face
        ? group.find((g) => ref.steps.applyTransformation(g.action).isIdentical(current))
        : undefined;
    detail.push({
      turn: detail.length + 1,
      at: move.end,
      expected: ref?.move,
      actual: m,
      matched: !!alignment,
      rotation: alignment?.word,
    });
  }
  const hits = detail.filter((x) => x.matched).length;
  const ok =
    (replay.status === 'matched' || replay.status === 'inferred') && !replay.moves.some((t) => t.uncertain);
  const source = referenceSource(replay);
  const pass =
    !source && ok && timeline && !!face && finish(paint) && hits === expected.length && hits === detail.length;
  return {
    pass,
    ...(source && { referenceSource: source }),
    initial: !!face,
    alignment: face?.word,
    solved: finish(paint),
    timeline,
    expected: expected.length,
    observed: detail.length,
    hits,
    firstMismatch: detail.find((x) => !x.matched)?.turn,
    detail,
  };
}
