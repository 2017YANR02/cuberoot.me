import type Cube from './nxn/cube';
import type HandsRig from './hands/handsRig';
import { elapsedMsToSimTicks, SIM_TICKS_PER_SECOND } from '@/lib/sim_timing';

const preparationTempo = 2;
export const frameBatch = 24;
export const handFrameMs = 1000 / SIM_TICKS_PER_SECOND;

const maxSolverTicks = elapsedMsToSimTicks(100);

export function handClock(hands: HandsRig | null, cube: Cube, poll: (preparationTicks: number) => false | void, framesPerBeat: number,
  advance?: (ticks: number) => void) {
  let prepared = 0;
  let finished = false;
  cube.twister.setAnimationPaused(true);
  hands?.tick(0, false, false);
  return (elapsed: number) => {
    // Formula tweens use one second of model time per beat. A speed change
    // therefore also retimes the remaining arc of a turn already in flight.
    let budget = elapsedMsToSimTicks(elapsed) * SIM_TICKS_PER_SECOND / framesPerBeat;
    let dirty = false;
    while (!finished && budget > 1e-8) {
      if (!cube.busy && poll(prepared) === false) { finished = true; break; }
      const remaining = cube.twister.remainingTicks;
      const turning = remaining > 0;
      // Spend elapsed time up to the actual commit, then give the rest of
      // this frame to the next step. Keep the hand solver within its 100 ms
      // integration limit, including when preparation runs at double tempo.
      const ticks = turning ? Math.min(budget, remaining, maxSolverTicks) : Math.min(budget, maxSolverTicks / preparationTempo);
      if (turning) {
        advance?.(ticks);
        cube.twister.advancePausedAnimation(ticks);
        prepared = 0;
      } else {
        prepared += ticks;
      }
      if (hands?.tick(ticks * handFrameMs * (turning ? 1 : preparationTempo), false, false)) dirty = true;
      budget -= ticks;
    }
    return dirty;
  };
}
