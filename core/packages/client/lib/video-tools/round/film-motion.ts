import type Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import { createReplayDriver } from '@cuberoot/puzzle-render-core/replay/mountReplayCube';
import { capturedCubeSampler } from '@cuberoot/timer-ui/video/captured-cube-replay';
import { createVideoPoseDriver } from '@cuberoot/timer-ui/video/cube-view-engines';
import type { Clip } from './project';
import type { PerformanceTrack } from './simulation';

export function filmMotion(cube: Cube, replay: NonNullable<Clip['replay']>, track: PerformanceTrack) {
  if (replay.captured) {
    const sample = capturedCubeSampler(replay.captured);
    const driver = createVideoPoseDriver(cube);
    driver.draw(sample(replay.captured.rows.at(-1)!.frame));
    return {
      sample,
      draw(time: number) {
        const pose = sample(time * 1000);
        driver.draw(pose);
        return pose?.angles.some(angle => Math.abs(angle) > 2);
      },
      dispose: driver.dispose,
    };
  }
  if (!replay.manual) throw Error('Missing replay');
  const { setup } = replay.manual;
  const { turns } = track;
  const driver = createReplayDriver(cube);
  // Validate the actual display engine as well as the notation parser. This
  // catches any layer convention not shared by the two puzzle engines.
  driver.setup([...setup, ...turns.map(turn => turn.text)]);
  if (!cube.complete) throw Error('Replay did not finish solved');
  let applied = turns.length;
  return {
    draw(time: number) {
      // Seeking and shutter samples can cross a commit frame in either direction.
      if (applied && time < turns[applied - 1].end) {
        driver.setup(setup);
        applied = 0;
      }
      while (applied < turns.length && time >= turns[applied].end) driver.commit(turns[applied++].text);
      const turn = turns[applied];
      if (!turn) return false;
      const t = Math.max(0, (time - turn.start) / (turn.end - turn.start));
      driver.animate(turn.text, t * t * (3 - 2 * t));
      return t > .06 && t < .94;
    },
    dispose: driver.dispose,
  };
}
