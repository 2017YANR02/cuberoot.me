import { SIM_TICKS_PER_SECOND } from '@cuberoot/puzzle-render-core/support/sim-timing';
export * from '@cuberoot/puzzle-render-core/support/sim-timing';

// Limit visible hand playback to two solver samples per paint after a slow frame.
export const MAX_HAND_FRAME_MS = 2 * 1000 / SIM_TICKS_PER_SECOND;
