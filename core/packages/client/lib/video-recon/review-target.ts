import type { ReconSolve } from '@cuberoot/shared/types';
import { videoScramble } from '@cuberoot/shared/recon-video-run';
import { toWcaEventId } from '@cuberoot/shared/wca-events';
import { VIDEO_EVENTS } from './multi/types';

/** Trials use the scramble for recognition and the score for trim suggestions only. Never seed moves. */
export function trialEvent(solve: ReconSolve) {
  if (solve.id <= 0 || solve.recordType === 'timing' || !solve.solution?.trim() || !videoScramble(solve)) return;
  const event = toWcaEventId(solve.event);
  return VIDEO_EVENTS.find(id => id === event);
}
