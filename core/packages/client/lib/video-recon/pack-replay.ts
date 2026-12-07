import type { CapturedCubeReplay } from '@cuberoot/shared/timer/video-share';
import { layerTransition } from './engine/cube-motion';
import type { ProjectedCubeFrame } from './engine/projected-cube';

export function packCubeReplay(frames: readonly ProjectedCubeFrame[], fps: number, movieOrigin: number, views: CapturedCubeReplay['views']): CapturedCubeReplay {
  const moves: string[][] = [];
  const stateIds = new Map<string, number>();
  function stateId(history: readonly string[]) {
    const key = history.join(' ');
    const existing = stateIds.get(key);
    if (existing !== undefined) return existing;
    const id = moves.length;
    stateIds.set(key, id);
    moves.push([...history]);
    return id;
  }
  const rows = frames.map(({ frame, pose }, i) => ({
    frame: Math.round((frame / fps - movieOrigin) * 1000),
    pose: { rotation: pose.rotation, axis: pose.axis, angles: pose.angles, state: stateId(pose.state.moves) },
    phases: i ? layerTransition(frames[i - 1].pose, pose).phases.map(phase => ({ ...phase, state: stateId(phase.state.moves) })) : [],
  }));
  return { moves, rows, views };
}
