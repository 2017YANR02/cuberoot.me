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

// Leave room for the index to clear the top edge and for the middle finger
// to take over a double flick. Keep the playhead and scrubbing in layer angles.
function turnRate(step: Step, turn: number, carryingIndex: boolean) {
  const { driver, take } = step;
  const degrees = turn * 90 * take.quarters;
  const slow = (center: number, width: number) => Math.exp(-(((degrees - center) / width) ** 2));
  if (carryingIndex) return 1 / (1 + slow(72, 13));
  if (take.axis !== 'y' || driver.kind !== 'flick' || take.layers.length !== 1) return 1;
  if (driver.finger === 'ring' && take.layers[0] === 0) {
    if (driver.finger2) return 1 / (1 + 1.4 * slow(62, 20));
    return 1 / (1 + slow(0, 6) + .6 * slow(50, 11));
  }
  if (driver.finger !== 'index' || take.layers[0] !== 2) return 1;
  if (driver.finger2) return 1 / (1 + 1.7 * slow(98, 12) + 1.4 * slow(164, 15));
  return driver.style === 'indexHook' ? 1 / (1 + 2.5 * slow(76, 7)) : 1;
}

// Start with the inverse sequence so completing the displayed alg solves the
// cube. During playback, drop each held slice exactly once and let HandsRig
// carry the wrists into the next preparation. A random seek rebuilds only
// the unplayed suffix, independent of the path used to get to that frame.
export function sequence(cube: Cube, rig: HandsRig, initialAlg?: string) {
  let active: Plan | undefined;
  let index = -1;
  let previous = 0;
  let preparedMs = 0;
  let regrip = 0;
  let waiting = false;
  let carryingIndex = false;
  const held: CubeGroup[] = [];

  function release(commit = false) {
    for (const group of held) group.angle = commit ? group.targetAngle! : 0;
    if (commit) rig.tick(0, false, false);
    for (const group of held) group.drop();
    if (commit) rig.tick(0, false, false);
    held.length = 0;
  }

  function sample(plan: Plan, position: number, frameMs?: number) {
    waiting = false;
    const { index: i, step, fraction, turn } = at(plan, position);
    const { axis, layers, dir, quarters, push, mark } = step.take;
    if (active !== plan || i !== index || position < previous && !turn) {
      const forward = active === plan && i === index + 1 && held.length > 0 && position - previous < .5;
      release(forward);
      if (!forward) {
        if (initialAlg !== undefined) {
          // Reconstructions can be partial or finish in a different orientation.
          const prefix = plan.steps.slice(0, i).map(s => s.take.move).join(' ');
          cube.twister.setup(initialAlg + ' ' + prefix);
        } else {
          cube.reset();
          for (let j = plan.steps.length - 1; j >= i; j--) {
            cube.twister.twist(new TwistAction(plan.steps[j].take.move, true), true, false);
          }
        }
        rig.setGrips(gripQuat(step.before.R), gripQuat(step.before.L));
        rig.tick(0, false, false);
      }
      active = plan;
      index = i;
      preparedMs = 0;
      regrip = 0;
      carryingIndex = false;
    }
    const next = plan.steps[i + 1];
    const upper = next && !next.changes.length && next.take.axis === 'y' && next.take.quarters === 1
      && next.take.layers.length === 1 && next.take.layers[0] === 2
      && next.driver.kind === 'flick' && next.driver.style === 'topPush';
    let elapsed = frameMs ?? 0;
    previous = position;
    const target = dir * quarters * Math.PI / 2;
    if (!held.length) {
      // Seeking may run straight to a requested angle. Live playback must
      // display the intervening return and reach frames, even on a slow device.
      const budget = frameMs === undefined ? (turn ? Infinity : fraction * duration(step)) : preparedMs + frameMs;
      for (let frame = 0; ; frame++) {
        if (frame > 120 || preparedMs > 2000 || rig.getMarkedMotionProblem()) return false;
        if (!rig.isRegripping && regrip < step.changes.length) {
          const side = step.changes[regrip++];
          rig.regrip(step.entry[side], side);
        }
        if (!rig.isRegripping && !rig.prepareTwist(axis, layers, dir, quarters, push, undefined,
          upper && (next.take.dir === 1 || "U'"), mark, undefined, false, undefined, undefined, true)) break;
        const dt = Math.min(16, budget - preparedMs);
        if (dt < .001) {
          waiting = true;
          return true;
        }
        rig.tick(dt, false, false);
        preparedMs += dt;
        elapsed = Math.max(0, elapsed - dt);
      }
      if (rig.getMarkedMotionProblem()) return false;
      // For a half wrist turn the hand rig can bring the index onto the
      // moving corner during the turn, before the upper push takes over.
      if (upper && axis === 'x' && quarters === 2 && dir === 1 && layers.length === 1
        && layers[0] === 2 && step.entry.R === 'down' && step.entry.L === 'home') {
        rig.stageFollowing(step.take, next.take);
        carryingIndex = true;
      }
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
      rig.tick(elapsed, false, false);
    }
    return true;
  }

  function advance(plan: Plan, position: number, dt: number) {
    const i = Math.floor(position);
    const step = plan.steps[i];
    if (!step || dt <= 0) return position;
    const fraction = position - i;
    const prep = prepShare(step);
    const lead = Math.min(dt, Math.max(0, prep - fraction) * duration(step));
    const rate = turnRate(step, Math.max(0, (fraction - prep) / (1 - prep)), carryingIndex);
    const target = Math.min(i + 1, position + (lead + (dt - lead) * rate) / duration(step));
    if (!sample(plan, target, dt)) return null;
    // Stay in the preparation phase while the hand is still in flight.
    if (waiting) previous = Math.min(target, i + prep - 1e-8);
    return previous;
  }

  return { sample, advance, release };
}
