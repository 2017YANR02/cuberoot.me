/// <reference lib="webworker" />
import { generateSeededCstimerScramble } from '@cuberoot/puzzle-solvers/cstimer-nonwca';
import type { TimerWorkerRpcResponse } from '@cuberoot/shared/timer';

// Keep csTimer's 4x4 tables in this worker between repetitions. The larger
// puzzles use csTimer's eight-trigger edge drills with SiGN wide turns.
const scope = self as unknown as DedicatedWorkerGlobalScope;
scope.onmessage = ({ data }: MessageEvent<{ id: number; event: string }>) => {
  const { id, event } = data;
  try {
    const moves = generateSeededCstimerScramble(`${event[0]}edge`, event === '444' ? 0 : 8, String(Math.random()));
    const value = moves.replace(/[urfdlb]/g, face => face.toUpperCase() + 'w');
    scope.postMessage({ id, ok: true, value } satisfies TimerWorkerRpcResponse<string>);
  } catch (error) {
    scope.postMessage({ id, ok: false, error: String(error) } satisfies TimerWorkerRpcResponse<string>);
  }
};
