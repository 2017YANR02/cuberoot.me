import { expect, it } from 'vitest';
import { samplingCaps } from '@/lib/video-recon/multi/evidence';
import { applyTurn, playTurns } from '@/lib/video-recon/multi/geometry';
import { facing, project } from '@/lib/video-recon/multi/projection';
import { sameState } from '@/lib/video-recon/multi/search';
import { isSq1SolvedPose } from '@/lib/video-recon/multi/sq1-grip';
import { squareCadence } from '@/lib/video-recon/multi/square-cadence';
import { createSquareProjector, squareCamera } from '@/lib/video-recon/multi/square-camera';
import { localSquareOpening, squareSetup } from '@/lib/video-recon/multi/square-grip';
import type { SquareMotion } from '@/lib/video-recon/multi/square-motion';
import { compact, expand, puzzle, ringMask, shift, shifts, solved, tuple } from '@/lib/video-recon/multi/square-state';
import { createSquareTracker } from '@/lib/video-recon/multi/square-tracker';
import { checkSquareOffset } from '@/lib/video-recon/multi/square-verify';

it('preserves corner winding, wrapping seams and crossing legality on both rings', () => {
  const slash = puzzle.turns.find(turn => turn.token === '/')!;
  let stickers = puzzle.solved;
  let blocked = 0;
  for (let step = 0; step < 12; step++) {
    const state = compact(stickers);
    expect(expand(state)).toEqual(stickers);
    const allowed: Uint8Array[] = [];
    for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b++) {
      const token = tuple(a, b);
      const moved = token ? playTurns(puzzle, [token], stickers) : stickers;
      const legal = shifts[ringMask(state, 0)].includes(a) && shifts[ringMask(state, 12)].includes(b);
      expect(sameState(expand(shift(state, a, b)), moved)).toBe(true);
      expect(legal).toBe(slash.legal!(moved));
      if (!legal) { blocked++; continue; }
      const crossed = applyTurn(moved, slash);
      expect(sameState(expand(shift(state, a, b, true)), crossed)).toBe(true);
      allowed.push(crossed);
    }
    stickers = allowed[(step * 31 + 7) % allowed.length];
  }
  expect(blocked).toBeGreaterThan(0);
});

it('uses sustained waist colour to keep weak cuts and reject a stronger wrist movement', () => {
  // A conspicuous whole-puzzle motion halfway through the pause leaves
  // the moving slab in the same orientation on either side.
  const cuts = [8, 14, 33, 40, 52, 60];
  const times = Array.from({ length: 71 }, (_, i) => i);
  const samples = times.map(i => {
    const parity = cuts.filter(c => i > c).length % 2 ? -1 : 1;
    return { time: i / 30, parity, waist: parity, tiltCosine: 1, alignment: cuts.includes(i) ? -1 : 1 };
  });
  const peaks = times.map(i => ({
    weight: i === 23 ? 2.4 : cuts.includes(i) ? .95 : .2,
    direction: 0,
  }));
  // The cadence pass consumes only these fields. No state is supplied.
  const input = { start: 0, end: 70, samples, peaks, likely: [] as number[] } as SquareMotion;
  expect(squareCadence(input)?.cuts).toEqual(cuts);
});

it('cannot report a solve from a stationary blank image, even with a legal opening', () => {
  const tracker = createSquareTracker(1);
  const data = new Uint8ClampedArray(64 * 64 * 4).fill(114);
  for (let i = 0; i < 24; i++) tracker.add({ data, width: 64, height: 64, time: i / 30 });
  expect(tracker.finish(playTurns(puzzle, ['/']), '/')).toBeUndefined();
});

it('keeps asymmetric ring turns in the filmed y2 direction while inferring a replayable setup', () => {
  const steps = [{ a: 1, b: 5 }, { a: 3, b: 0 }, { a: 0, b: 0 }];
  const setup = squareSetup(steps, true);
  const opening = playTurns(puzzle, puzzle.parse(setup));
  const moves = ['(1,5)', '/', '(3,0)', '/'];
  expect(isSq1SolvedPose(puzzle, playTurns(puzzle, ['y2', ...moves], opening))).toBe(true);
  expect(playTurns(puzzle, moves, localSquareOpening(opening))).toEqual(puzzle.solved);
});

it('preserves a visible one-unit misalignment in the final ring turn', () => {
  const pose = { x: 80, y: 80, s: 34, yaw: -.28, tilt: -.47, roll: .14 };
  const camera = squareCamera(pose);
  for (const offset of [0, 1, 11]) {
    const target = expand(shift(solved, offset, 0));
    const ink = new Uint8Array(160 * 160).fill(15);
    for (const [i, cap] of samplingCaps(puzzle).entries()) {
      if (target[i] > 5 || facing(camera, cap.center, cap.normal) < .035) continue;
      for (let j = 0; j < cap.sample.length; j += 3) {
        const [x, y] = project(camera, [cap.sample[j], cap.sample[j + 1], cap.sample[j + 2]]);
        ink[Math.floor(y) * 160 + Math.floor(x)] = 240 + target[i];
      }
    }
    const frame = { width: 160, height: 160, ink, light: ink, time: 0 };
    const samples = Array.from({ length: 11 }, () => ({ pose, frame }));
    const motion = { samples, end: 10 } as SquareMotion;
    const last = { a: 11, b: 0, before: shift(solved, 1, 0), after: solved, at: 2, margin: 4 };
    const path = { cuts: [1], steps: [last], paths: 1, score: 0, alternatives: 0 };
    expect(checkSquareOffset(motion, path, createSquareProjector())).toBe(offset !== 0);
    expect(expand(shift(last.before, last.a, last.b))).toEqual(target);
    expect(expand(last.after)).toEqual(target);
  }
});
