import { toMoveStringStrict } from '@cuberoot/shared/alg-notation';
import { getCube3 } from '@cuberoot/shared/recon/cube3';
import { solveCommits } from './cube-colors';
import { CUBE_GRIP_ROTATIONS } from './cube-orientation';
import type { MoveSearchResult } from './move-search-types';

/** Keep the timer's scramble and express the observed moves in that frame.
 * Color evidence can miss hidden pieces, so require the full opening state. */
export async function alignKnownOpening(scramble: string, result: MoveSearchResult, lastMoveFrame = Infinity) {
  if (result.status !== 'solved' || !result.inferred_scramble || !result.steps.length) return;
  const solved = (await getCube3()).defaultPattern();
  try {
    const given = solved.applyAlg(toMoveStringStrict(scramble));
    const observed = solved.applyAlg(result.inferred_scramble);
    const grip = CUBE_GRIP_ROTATIONS.find(rotation => given.applyAlg(rotation).isIdentical(observed));
    if (grip === undefined) return;
    // A bump can even land within the timer's late-frame allowance. Stop
    // at the first solved commit just as the timed notation pass does.
    const timed = Number.isFinite(lastMoveFrame)
      ? solveCommits(result.inferred_scramble, result.steps.filter(step => step.frame_index <= lastMoveFrame))
      : result.steps;
    const moves = timed.flatMap(step => step.state_moves);
    if (!moves.length || !observed.applyAlg(moves.join(' ')).experimentalIsSolved({
      ignorePuzzleOrientation: true, ignoreCenterOrientation: true,
    })) return;
    // Retain settling poses but never publish post-solve moves to the live timer.
    const end = timed.at(-1)!.frame_index;
    const bump = result.steps.findIndex(step => step.frame_index > end && step.state_moves.length);
    const steps = bump < 0 ? result.steps : result.steps.slice(0, bump);
    const [first, ...rest] = steps;
    return { ...result, inferred_scramble: undefined, unprocessed_steps: undefined,
      solved_frame_index: bump < 0 ? result.solved_frame_index : end,
      steps: grip ? [{ ...first, state_moves: [...grip.split(' '), ...first.state_moves] }, ...rest] : steps };
  } catch {
    // Unsupported notation cannot certify this candidate.
  }
}
