import { expect, it } from 'vitest';
import { invertMoveString } from '@cuberoot/shared/alg-notation';
import { conjugateSequence, facePermFor } from '@cuberoot/shared/timer/reconstruct/gyro-orient';
import { buildColorTimeline, stateAtFrame } from '@/lib/video-recon/engine/cube-colors';
import { axisAngle, multiply } from '@/lib/video-recon/engine/cube-motion';
import { CUBE_GRIP_ROTATIONS, openingGripView } from '@/lib/video-recon/engine/cube-orientation';
import { alignKnownOpening } from '@/lib/video-recon/engine/known-opening';
import type { MoveSearchResult, MoveStep } from '@/lib/video-recon/engine/move-search-types';
import type { MeasuredCubeFrame } from '@/lib/video-recon/engine/projected-cube';
import { observeVideoSolve } from '@/lib/video-recon/solve-analysis';

const step = (frame_index: number, ...state_moves: string[]): MoveStep => ({
  frame_index, state_moves, geometry_option_index: 0,
});

// A full 30 fps pose track with a rigid rotation, a coupled outer layer and
// core turn, and two opposite outer commits on the same frame as a core turn.
const steps = [step(0), step(4, 'F'), step(15, "L'"), step(22, "U'", 'D'), step(28, 'R')];
const observed = invertMoveString(steps.flatMap(s => s.state_moves).join(' '));

it('retains the opening pose, rotation, wide turn and single-frame slice in all 24 known-scramble grips', async () => {
  const counts = { grip: 0, rotation: 0, wide: 0, slice: 0 };
  for (const grip of CUBE_GRIP_ROTATIONS) {
    const scramble = conjugateSequence(observed, facePermFor(invertMoveString(grip)))!;
    const aligned = await alignKnownOpening(scramble, {
      status: 'solved', inferred_scramble: [grip, observed].filter(Boolean).join(' '), steps,
    } as MoveSearchResult);
    expect(aligned, grip).toBeDefined();
    const track = buildColorTimeline(scramble, aligned!.steps);
    const camera = axisAngle([0.16, -0.2, 0.31]);
    const opening = multiply(openingGripView(camera, grip), camera);
    const rows = Array.from({ length: 29 }, (_, frame): MeasuredCubeFrame => {
      const wide = Math.min(1, Math.max(0, (frame - 13) / 3));
      const roll = (frame < 7 ? 0 : 1) + wide;
      const rotation = multiply(multiply(opening, axisAngle([roll * Math.PI / 2, 0, 0])),
        axisAngle([0, 0, frame < 22 ? 0 : -Math.PI / 2]));
      return { frame, timestamp: frame / 30, pose: {
        rotation, state: stateAtFrame(track, frame, true)!, axis: 0,
        angles: [wide > 0 && wide < 1 ? -90 * wide : 0, 0, 0],
      } };
    });
    const result = observeVideoSolve(scramble, aligned!.steps, rows, 30, 0, 1);
    if (result.estimatedGrip?.rotation === grip && result.opening?.frame === 0) counts.grip++;
    if (result.core.events.some(e => e.token === "x'" && e.regripOnly)) counts.rotation++;
    if (result.core.events.some(e => e.token === "x'" && e.wide)) counts.wide++;
    if (result.core.events.some(e => e.token === 'y' && e.exactSliceCommits)) counts.slice++;
  }
  console.info('video-known-orientation', JSON.stringify({ total: CUBE_GRIP_ROTATIONS.length, ...counts }));
  expect(counts).toEqual({ grip: 24, rotation: 24, wide: 24, slice: 24 });
});
