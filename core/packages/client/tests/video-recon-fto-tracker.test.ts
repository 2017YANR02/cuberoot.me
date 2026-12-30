import { expect, it } from 'vitest';
import { createFtoTracker } from '@/lib/video-recon/multi/fto-tracker';
import { ftoActions, ftoGrips, relativeAction } from '@/lib/video-recon/multi/fto-actions';
import { ftoMotions, physicalLayer } from '@/lib/video-recon/multi/fto-motions';
import { matchSetup } from '@/lib/video-recon/multi/fto-path';
import { applyTurn, playTurns } from '@/lib/video-recon/multi/geometry';
import { polyGeometry } from '@/lib/video-recon/multi/poly-geometry';
import { buildRenderer, makeCamera } from '../scripts/video-recon-data/fast-raster.mts';
import { compile } from '../scripts/video-recon-data/motion.mts';

const puzzle = polyGeometry('fto');
const opening = "D' R' B' BR' L";
const moves = ["L'", 'BR', 'B', 'U', "U'", 'R', 'D'];

it('accepts a rotated FTO finish without appending turns or accepting an unsolved layer', () => {
  const path = [...moves, 'Lo', "Rt'"];
  const video = compile('fto', 18729, opening, path.join(' '));
  expect(video.steps.map(m => m.token)).toEqual(path);
  expect(() => compile('fto', 18729, opening, [...path, 'F'].join(' '))).toThrow(/did not solve/);
});

// Rasterise independent simulator meshes, including a real U then U'
// correction which cannot be found by simply reversing the scramble.
function render() {
  const size = 192, seed = 18729;
  const video = compile('fto', seed, opening, moves.join(' '));
  const pose = makeCamera(seed, size, 'clear');
  const draw = buildRenderer(video, size, pose(0));
  return Array.from({ length: 16 + moves.length * 6 }, (_, i) => {
    const j = Math.max(0, i - 8), index = Math.min(Math.floor(j / 6), moves.length);
    const time = i / 30, u = Math.min(1, j % 6 / 4);
    const { frame } = draw(index, u * u * (3 - 2 * u), pose(time), time);
    const data = new Uint8ClampedArray(size * size * 4);
    for (let a = 0, b = 0; a < frame.length; b += 4, a += 3) {
      data[b] = frame[a]; data[b + 1] = frame[a + 1]; data[b + 2] = frame[a + 2]; data[b + 3] = 255;
    }
    return { width: size, height: size, time: 4 + time, data };
  });
}

it('keeps the measured FTO correction and its source timing with or without a setup', () => {
  const frames = render();
  // Reuse the initial hold to ensure small camera motions alone cannot
  // produce an apparent move followed by its inverse.
  const held = createFtoTracker(8 / 30);
  for (const frame of frames.slice(0, 8)) held.add(frame);
  expect(held.finish(opening)).toMatchObject({ status: 'failed', issue: 'no-motion', moves: [] });
  const rotated = opening + ' Uo';
  const trackers = [opening, rotated, '', 'R'].map(scramble => ({ tracker: createFtoTracker(frames.length / 30), scramble }));
  for (const frame of frames) {
    for (const { tracker } of trackers) tracker.add(frame);
    frame.data.fill(0); // reuse of the decoder surface must be safe
  }
  for (const { tracker, scramble } of trackers) {
    const result = tracker.finish(scramble);
    if (scramble === 'R') {
      expect(result?.status).toBe('partial');
      expect(result?.issue).toBe('inconsistent');
      continue;
    }
    expect(result?.status).toBe(scramble ? 'matched' : 'inferred');
    if (scramble === rotated) {
      expect(result!.scramble).toBe(rotated);
      expect(result!.initialGrip).toBe("Uo'");
    }
    expect(result!.moves.map(t => t.token)).toEqual(moves);
    const setup = [result!.scramble, result!.initialGrip].filter(Boolean).join(' ');
    expect(playTurns(puzzle, puzzle.parse(setup))).toEqual(playTurns(puzzle, puzzle.parse(opening)));
    for (const [i, move] of result!.moves.entries()) {
      expect(move.start).toBeGreaterThanOrEqual(result!.moves[i - 1]?.end ?? 4);
      expect(move.end).toBeGreaterThan(move.start);
      expect(Math.abs((move.start + move.end) / 2 - (4 + (10 + 6 * i) / 30))).toBeLessThan(.11);
    }
  }
});

it('preserves every sticker under one common FTO grip, including inverted slice axes', () => {
  const labels = Uint8Array.from({ length: 72 }, (_, i) => i);
  const steps = ['R', 'Ls', "U'", 'Fs', 'BR', 'L', "B'"].map(token => ftoActions.findIndex(a => a.token === token));
  for (const [g, grip] of ftoGrips.entries()) {
    const setup = steps.map(i => ftoActions[relativeAction[g][i]].inverse).reverse();
    const opening = playTurns(puzzle, setup);
    expect(matchSetup(steps, opening)).toEqual({ mapping: g, initialGrip: undefined });
    // A valid solve can end in any whole-puzzle orientation. The reported
    // initial grip must allow exact playback without adding a layer turn.
    for (const end of ftoGrips) {
      const start = applyTurn(opening, end);
      const match = matchSetup(steps, start)!;
      const turns = steps.map(i => ftoActions[relativeAction[match.mapping][i]].token);
      const replay = [match.initialGrip, ...turns].filter(Boolean).join(' ');
      expect(playTurns(puzzle, puzzle.parse(replay), start)).toEqual(puzzle.solved);
    }
    const rotated = applyTurn(labels, grip);
    for (const [m, action] of ftoActions.entries()) {
      const mapped = ftoActions[relativeAction[g][m]];
      expect(applyTurn(rotated, action)).toEqual(applyTurn(applyTurn(labels, mapped), grip));
    }
  }
});

it('keeps each wide FTO turn as one physical layer operation in any grip', () => {
  const labels = Uint8Array.from({ length: 72 }, (_, i) => i);
  const wide = ftoMotions.flatMap((m, id) => m.wide ? [{ ...m, id, turn: m.wide }] : []);
  expect(wide).toHaveLength(16);
  for (const m of wide) {
    const factored = applyTurn(applyTurn(labels, ftoActions[m.action]), ftoGrips[m.grip]);
    expect(factored).toEqual(applyTurn(labels, m.turn));
    for (const [g, grip] of ftoGrips.entries()) {
      const observed = applyTurn(applyTurn(labels, grip), m.turn);
      const named = physicalLayer(m.id, g);
      expect(observed).toEqual(applyTurn(applyTurn(labels, named), grip));
    }
  }
});
