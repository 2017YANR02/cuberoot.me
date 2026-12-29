import type { InstalledSmartCubeMoveMetadata } from '../platform';

/** Backfilled turns belong in an active recording but cannot arm an idle timer. */
export function isRecoveredMove(metadata?: InstalledSmartCubeMoveMetadata): boolean {
  return !!(metadata?.futureHistory || metadata?.delayed || metadata?.estimatedTime);
}
