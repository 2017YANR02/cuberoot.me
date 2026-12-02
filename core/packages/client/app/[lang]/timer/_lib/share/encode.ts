import type { Solve } from '@cuberoot/shared/timer';
import { encodeReplayUrl as encodeSharedReplayUrl } from '@cuberoot/shared/timer/replay-encode';
export { encodeReplayPayload, type ReplayPayload } from '@cuberoot/shared/timer/replay-encode';

export function encodeReplayUrl(solve: Solve, baseUrl = window.location.href): string {
  return encodeSharedReplayUrl(solve, baseUrl);
}
