import type Cube from '../engine/nxn/cube';
import type CubeGroup from '../engine/nxn/group';
import HandsRig, { gripQuat } from '../engine/hands/handsRig';
import { shot, type Technique } from './cameraPlan';

// Only one set of cube layers is held. The studio cameras all inspect the
// same settled pose, including when a seek lands exactly at the end.
export function turnPreview(cube: Cube, rig: HandsRig) {
  let active = '';
  const held: CubeGroup[] = [];
  function release() {
    for (const group of held) {
      // drop() commits the current angle. Previewing must leave a solved cube.
      group.angle = 0;
      group.drop();
    }
    held.length = 0;
    active = '';
  }

  function sample(move: string, trick: Technique, progress: number) {
    const take = shot(move, trick);
    const { grip, axis, layers, dir, quarters, push, mark } = take;
    const target = dir * quarters * Math.PI / 2;
    // A zero angle ends a gesture. Re-seat before sampling it on rewind.
    if (active !== take.key || progress === 0) {
      release();
      rig.setGrips(gripQuat(grip), gripQuat(grip));
      rig.tick(0, false, false);
      for (let i = 0; rig.prepareTwist(axis, layers, dir, quarters, push, undefined, false, mark); i++) {
        if (i === 80 || rig.getMarkedMotionProblem()) return false;
        rig.tick(14, false, false);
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
      active = take.key;
    }
    for (const group of held) group.angle = target * (progress / 100);
    rig.tick(0, false, false);
    return true;
  }
  return { sample, release };
}
