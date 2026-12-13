import { gripQuat } from '../engine/hands/handsRig';
import type HandsRig from '../engine/hands/handsRig';
import type Cube from '../engine/nxn/cube';
import type CubeGroup from '../engine/nxn/group';
import { TwistAction } from '../engine/nxn/twister';
import type { Plan, Step } from './search';

export const duration = (step: Step) => step.prep + step.turn;
export const prepShare = (step: Step) => step.prep / duration(step);
export const middle = (plan: Plan, i: number) => i + (1 + prepShare(plan.steps[i])) / 2;

export function at(plan: Plan, position: number) {
  const index = Math.min(plan.steps.length - 1, Math.max(0, Math.ceil(position) - 1));
  const step = plan.steps[index];
  const fraction = Math.min(1, Math.max(0, position - index));
  const turn = Math.max(0, (fraction - prepShare(step)) / (1 - prepShare(step)));
  return { index, step, fraction, turn };
}

// The lead-in depends on the driver. Match the angle while comparing strokes
// and the fraction of the lead-in while comparing their preparations.
export function matchPosition(from: Plan, to: Plan, position: number) {
  if (Number.isInteger(position) || from === to) return position;
  const { index, fraction, turn, step } = at(from, position);
  const prep = prepShare(to.steps[index]);
  return index + (turn ? prep + turn * (1 - prep) : fraction / prepShare(step) * prep);
}

// Start with the inverse sequence so completing the displayed alg solves the
// cube. During playback, drop each held slice exactly once and let HandsRig
// carry the wrists into the next preparation. A random seek rebuilds only
// the unplayed suffix, independent of the path used to get to that frame.
export function sequence(cube: Cube, rig: HandsRig) {
  let active: Plan | undefined;
  let index = -1;
  let previous = 0;
  let preparedMs = 0;
  let regrip = 0;
  const held: CubeGroup[] = [];

  function release(commit = false) {
    for (const group of held) group.angle = commit ? group.targetAngle! : 0;
    if (commit) rig.tick(0, false, false);
    for (const group of held) group.drop();
    if (commit) rig.tick(0, false, false);
    held.length = 0;
  }

  function sample(plan: Plan, position: number) {
    const { index: i, step, fraction, turn } = at(plan, position);
    const { axis, layers, dir, quarters, push, mark } = step.take;
    if (active !== plan || i !== index || position < previous && !turn) {
      const forward = active === plan && i === index + 1 && held.length > 0 && position - previous < .5;
      release(forward);
      if (!forward) {
        cube.reset();
        for (let j = plan.steps.length - 1; j >= i; j--) {
          cube.twister.twist(new TwistAction(plan.steps[j].take.move, true), true, false);
        }
        rig.setGrips(gripQuat(step.before.R), gripQuat(step.before.L));
        rig.tick(0, false, false);
      }
      active = plan;
      index = i;
      preparedMs = 0;
      regrip = 0;
    }
    previous = position;
    const target = dir * quarters * Math.PI / 2;
    if (!held.length) {
      const budget = fraction * duration(step);
      for (let frame = 0; ; frame++) {
        if (frame > 120 || rig.getMarkedMotionProblem()) return false;
        if (!rig.isRegripping && regrip < step.changes.length) {
          const side = step.changes[regrip++];
          rig.regrip(step.entry[side], side);
        }
        if (!rig.isRegripping && !rig.prepareTwist(axis, layers, dir, quarters, push, undefined,
          false, mark, undefined, false, undefined, undefined, true)) break;
        if (!turn && preparedMs >= budget) return true;
        rig.tick(16, false, false);
        preparedMs += 16;
      }
      if (rig.getMarkedMotionProblem()) return false;
      for (const layer of layers) {
        const group = cube.table.groups[axis][layer];
        if (!group.holdPreview(target)) {
          release();
          return false;
        }
        held.push(group);
      }
    }
    // A zero angle clears an armed gesture in the simulator. Keep the prepared
    // pose until the layer actually starts moving.
    if (turn > 0) {
      for (const group of held) group.angle = target * turn;
      rig.tick(0, false, false);
    }
    return true;
  }

  return { sample, release };
}
