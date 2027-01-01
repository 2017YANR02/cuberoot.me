import type { ReconSolve } from '@cuberoot/shared/types';
import { videoScramble } from '@cuberoot/shared/recon-video-run';
import { toWcaEventId } from '@cuberoot/shared/wca-events';
import { VIDEO_EVENTS } from './multi/types';

/** A detail-page trial reads the scramble only. Never seed the detector with the solution. */
export function trialEvent(solve: ReconSolve) {
  if (solve.id <= 0 || solve.recordType === 'timing' || !solve.solution?.trim() || !videoScramble(solve)) return;
  const event = toWcaEventId(solve.event);
  return VIDEO_EVENTS.find(id => id === event);
}
