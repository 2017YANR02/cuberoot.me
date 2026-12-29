import { Euler, MathUtils, Quaternion, Vector3 } from 'three';
import type Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import { TwistAction } from '@cuberoot/puzzle-render-core/engine/nxn/twister';
import type { PerformanceTrack } from './simulation';

const rad = Math.PI / 180;

// Solver-local angles in degrees. Keep one grip through a short run of moves,
// with a faster reaction around the actual slice axis under each finger push.
export function manualWrist(cube: Cube, { turns }: PerformanceTrack, seed: number) {
  if (!turns.length) return;
  function random() {
    const n = Math.imul(++seed, 0x9e3779b1);
    return Math.imul(n ^ (n >>> 16), 0x85ebca6b) / 0x100000000 + .5;
  }
  const grips: { time: number; angles: Vector3; duration: number }[] = [];
  let nextGrip = 0;
  const pushes = turns.map(({ text, start, end, stage }, i) => {
    const slices = cube.table.convert(new TwistAction(text));
    const rotation = slices.length === cube.order;
    const last = grips.at(-1);
    const previous = turns[i - 1];
    const change = rotation || !previous || previous.stage !== stage || start - previous.end > .14;
    if (!last || (start - last.time >= .13 && (change || i >= nextGrip))) {
      // A small change in pitch should not strand several runs face-on.
      const angles = new Vector3(64 + random() * 22, -42 + random() * 56, -11 + random() * 22);
      if (last && Math.abs(last.angles.y - angles.y) < 13) {
        angles.y += angles.y < -14 ? 28 : -28;
      }
      grips.push({
        time: start,
        angles,
        duration: .13 + random() * .085,
      });
      nextGrip = i + 2 + Math.floor(random() * 3);
    }

    // GroupTable handles opposite faces, inner layers and wide turns for all orders.
    const { group, twist } = slices[0] ?? { twist: 0 };
    const amount = twist % 4;
    const direction = Math.abs(amount) === 3 ? -Math.sign(amount) : Math.sign(amount);
    const strength = (5 + random() * 5) * (Math.abs(amount) === 2 ? 1.3 : 1)
      * (rotation ? .4 : slices.length > 1 ? 1.2 : 1);
    return { time: end - Math.min(.05, (end - start) * .4), axis: group?.axis, kick: direction * strength };
  });

  // Evaluate in source time. Seeking, cover rendering and export can visit
  // samples in any order. Long pauses hold the last grip with no idle noise.
  return (time: number) => {
    const index = Math.max(0, grips.findLastIndex(g => g.time <= time + .07));
    const grip = grips[index];
    const angles = (grips[index - 1] ?? grip).angles.clone();
    const duration = Math.min(grip.duration, (grips[index + 1]?.time ?? Infinity) - grip.time);
    angles.lerp(grip.angles, MathUtils.smoothstep(time - grip.time + .07, 0, duration));
    for (const push of pushes) {
      const dt = time - push.time;
      if (dt < -.07) break;
      if (dt >= .16) continue;
      const impulse = 1 - MathUtils.smoothstep(Math.abs(dt), 0, dt < 0 ? .07 : .10);
      const rebound = 1 - MathUtils.smoothstep(Math.abs(dt - .1), 0, .06);
      const angle = push.kick * (impulse - .18 * rebound);
      if (push.axis === 'x') angles.x += angle;
      if (push.axis === 'y') angles.y += angle;
      if (push.axis === 'z') angles.z += angle;
    }
    // Rx(90°) puts U up. Limit pitch so the top and front stay readable.
    return new Quaternion().setFromEuler(new Euler(
      MathUtils.clamp(angles.x, 57, 94) * rad, MathUtils.clamp(angles.y, -48, 28) * rad,
      MathUtils.clamp(angles.z, -22, 22) * rad,
    ));
  };
}
