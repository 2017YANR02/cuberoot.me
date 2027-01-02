/** The browser supplies the same job-relative files as the native CLI.
 * Neither engine imports a saved solution or a prior trace. */
import { segment } from './segment-solve.mts';
import type { playTurns } from '../../../lib/video-recon/multi/geometry.ts';
import { verifyReplay } from './verify-replay.mts';
export { measure } from './proposals.mts';
export { stitch } from './join-paths.mts';

export type Files = Map<string, Uint8Array>;

export async function replay(files: Files, method: string, elapsed: number, play?: typeof playTurns) {
  return verifyReplay(files, method, elapsed, (order, scramble, moves) =>
    segment(order, scramble, moves, () => import('../../../lib/video-recon/multi/four-stages.ts')), play);
}
