import { expect, it } from 'vitest';
import { testKernel } from './video-recon-kernel';
import { createAnalyzer } from '@/lib/video-recon/multi/analysis';
import { cubeGeometry } from '@/lib/video-recon/multi/cube-geometry';
import { playTurns } from '@/lib/video-recon/multi/geometry';
import { gridFrame } from '@/lib/video-recon/multi/grid-observation';
import { observeGrid } from '@/lib/video-recon/multi/grid-readout';
import { gridTrajectory } from '@/lib/video-recon/multi/grid-trajectory';
import { disambiguateGridAliases } from '@/lib/video-recon/multi/grid-verify';
import { renderLayer } from '../scripts/video-recon-data/last-layer-sim.mts';
import clips from './fixtures/video-recon-known-grid.json';

// Only the pixel stream and the supplied scramble reach the recognizer.
// On 4x4 a different initial grip can encode Rw as x Lw. Check both the
// chosen grip and the full sticker permutation, not just the outer face.
it.each(clips)('recovers wide turns from a known order $order setup', sample => {
  const { order, size, seed, perTurn, scramble, observed, initialGrip, expected } = sample;
  const puzzle = cubeGeometry(order);
  const clip = createAnalyzer(puzzle.id, scramble, () => {}, 2, testKernel);
  const tokens = observed.split(' ');
  // The renderer starts with five still frames. For the 7x7 clip, hold the
  // opening and each settled turn for another 100 ms at the same 30 fps.
  const settled = new Set([4]);
  let end = 4;
  for (const token of tokens) {
    end += perTurn + Number(token.endsWith('2'));
    settled.add(end);
  }
  let index = 0, tick = 0;
  for (const frame of renderLayer(puzzle, tokens, seed, size, perTurn)) {
    const hold = settled.has(index++) ? sample.holdFrames ?? 0 : 0;
    for (let i = 0; i <= hold; i++) clip.add({ ...frame, time: tick++ / 30 });
  }
  const result = clip.finish();
  expect(result.status).toBe('matched');
  expect(result.initialGrip ?? '').toBe(initialGrip);
  const moves = result.moves.map(m => m.token);
  expect(moves).toEqual(expected.split(' '));
  expect(playTurns(puzzle, [...puzzle.parse(scramble), ...puzzle.parse(initialGrip), ...moves])).toEqual(puzzle.solved);
}, 30000);

// Short 7x7 clips deliberately contain only one action, below the length
// required for a full solve. Supply its projected outer move to the actual
// visual discriminator and verify the resulting full-size sticker state.
it.each([
  { scramble: "Lw'", outer: 'L', observed: 'Lw' },
  { scramble: "3Lw'", outer: 'L', observed: '3Lw' },
  { scramble: "2R'", outer: 'R', observed: '2R' },
])('distinguishes $observed from $outer on 7x7', ({ scramble, outer, observed }) => {
  const puzzle = cubeGeometry(7);
  const frames = Array.from(renderLayer(puzzle, [observed], 7376, 224, 5), f => gridFrame(f, 384, undefined, 7));
  const track = gridTrajectory(frames, 7, () => {});
  expect(track).toHaveLength(frames.length);
  const rows = observeGrid(puzzle, track!);
  const result = disambiguateGridAliases(puzzle, rows, [{ token: outer, from: 4, to: 9 }]);
  expect(result.steps[0].token).toBe(observed);
  expect(playTurns(puzzle, [scramble, result.steps[0].token])).toEqual(puzzle.solved);
}, 15000);
