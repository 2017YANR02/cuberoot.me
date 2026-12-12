import { SIM_TICKS_PER_SECOND } from '@cuberoot/puzzle-render-core/support/sim-timing';
export * from '@cuberoot/puzzle-render-core/support/sim-timing';

// Limit standalone hand updates outside continuous formula playback.
export const MAX_HAND_FRAME_MS = 2 * 1000 / SIM_TICKS_PER_SECOND;

/** Preparation and rotation share one beat per notation token. */
export function formulaTurnTicks(tokens: number, preparationTicks: number): number {
  return Math.max(SIM_TICKS_PER_SECOND / 6, tokens * SIM_TICKS_PER_SECOND - preparationTicks);
}
