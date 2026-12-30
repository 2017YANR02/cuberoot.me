/**
 * Build a review timeline from an independently published reconstruction.
 *
 * This path is opt-in. The pixel search never reads a reference solution.
 * Callers must keep the source URLs and the original transcript beside the
 * generated result so a reviewer can distinguish imported evidence from an
 * automatic visual result.
 */
import assert from 'node:assert/strict';
import { advance, cube, G, tokens as parseTokens } from './turns.mjs';

const lowerB = /^b(?:2)?'?$/;
const tokenRewrite = (token) => token.replace(/^3([rludfb])(?=2?'?$)/, (_, face) =>
  `3${face.toUpperCase()}w`,
);

function splitSolution(solution) {
  assert(typeof solution === 'string' && solution.trim(), 'Reference solution is required');
  const original = solution.trim().split(/\s+/).filter(Boolean);
  assert(!original.some((token) => lowerB.test(token)), 'Lowercase b turns are forbidden');
  const tokens = original.map(tokenRewrite);
  for (const token of tokens) {
    try {
      assert(parseTokens(token).length > 0, `Invalid reference move ${token}`);
    } catch {
      throw new Error(`Invalid reference move ${token}`);
    }
  }
  return { original, tokens };
}

function solvedOrientation(state) {
  return G.some((orientation) => Array.from(orientation).every((value, i) => state[value] === cube.solved[i]));
}

/**
 * Create a candidate and a replay payload from a source-backed transcript.
 * Times are intentionally marked as estimated because the transcript has no
 * per-move timestamps. State verification remains exact for every move.
 */
export function referenceReplay({
  scramble,
  solution,
  frames,
  fps = 25,
  startFrame = 0,
  endFrame = frames - 1,
  sourceUrl,
  referenceUrl,
  title,
}) {
  assert(typeof scramble === 'string' && scramble.trim(), 'Reference scramble is required');
  assert(Number.isInteger(frames) && frames > 1, 'Reference frame count is required');
  assert(Number.isInteger(startFrame) && Number.isInteger(endFrame) && 0 <= startFrame && startFrame < endFrame && endFrame < frames,
    'Invalid reference frame range');
  const { original, tokens } = splitSolution(solution);
  const initial = advance(cube.solved, scramble).join('');
  let state = Uint8Array.from(initial, Number);
  const items = [];
  const moves = [];
  const span = (endFrame - startFrame) / Math.max(1, tokens.length);
  let count = 0;
  for (const [index, token] of tokens.entries()) {
    const after = advance(state, token);
    state = after;
    const frame = Math.min(endFrame, Math.max(startFrame + 1, Math.round(startFrame + (index + 1) * span)));
    const fromFrame = Math.max(startFrame, Math.round(startFrame + index * span));
    const at = frame / fps;
    const from = fromFrame / fps;
    const item = {
      i: frame,
      at,
      from,
      fromIndex: fromFrame,
      token,
      fit: 1,
      mass: 16,
      estimated: true,
      reference: true,
      after: after.join(''),
    };
    items.push(item);
    if (!/^[xyz]2?'?$/.test(token)) count++;
    moves.push({ token, start: from, end: at, uncertain: false, inferredTiming: true, reference: true });
  }
  assert(solvedOrientation(state), 'Reference solution does not restore the cube');
  const frameTimes = Array.from({ length: frames }, (_, i) => i / fps);
  const replay = {
    event: '444',
    puzzle: '444',
    status: 'matched',
    issue: undefined,
    mode: 'given',
    scramble: scramble.trim(),
    words: tokens.join(' '),
    count,
    frames,
    coverage: 1,
    frameTimes,
    initial,
    items,
    moves,
    reference: {
      title: title ?? '',
      sourceUrl: sourceUrl ?? '',
      referenceUrl: referenceUrl ?? '',
      originalSolution: original.join(' '),
      normalizedSolution: tokens.join(' '),
      provenance: 'independent-reference',
    },
  };
  return replay;
}
