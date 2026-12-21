import { createTimerBackupClient } from '@cuberoot/shared/timer/backup-client';
import { stageFromAo5 } from '@cuberoot/shared/timer/stage-assessment';
import type { EventId } from '@cuberoot/shared/timer/types';
import { authHeaders } from './admin-api';
import { apiUrl } from './api-base';
import { getOwnerKey } from './auth-store';
import type { TimerEvidence } from './platform-timer-snapshot';
import { sessionFetch } from './session-fetch';
import { localTimerSnapshot } from './local-timer-snapshot';

export type { TimerEvidence };

// Loading the full timer decoder is unnecessary for an empty device or cloud backup.
async function evidenceFromSnapshot(blob: string, signal: AbortSignal, event: EventId) {
  const { evidenceFromTimerBackup } = await import('./platform-timer-snapshot');
  signal.throwIfAborted();
  return evidenceFromTimerBackup(blob, event);
}

// Reuse only the derived result when this account's snapshot is unchanged.
let last: { owner: string; event: EventId; updatedAt: number; bytes: number; count: number; evidence: TimerEvidence | null } | undefined;

export async function readTimerEvidence(owner: string, signal: AbortSignal, event: EventId = '333'): Promise<TimerEvidence | null> {
  signal.throwIfAborted();
  try {
    const blob = await localTimerSnapshot();
    const local = blob && await evidenceFromSnapshot(blob, signal, event);
    if (local) return local;
  } catch { /* Browser storage is optional. */ }
  signal.throwIfAborted();
  if (owner === 'guest' || getOwnerKey() !== owner) return null;
  const headers = authHeaders();
  const client = createTimerBackupClient({
    apiUrl, headers: () => headers,
    fetcher: (url, init) => sessionFetch(url, { ...init, signal, cache: 'no-store' }),
  });
  const meta = await client.meta();
  signal.throwIfAborted();
  if (getOwnerKey() !== owner || !meta.exists || (meta.solveCount ?? 0) < 5) return null;
  if (last?.owner === owner && last.event === event && last.updatedAt === meta.updatedAt
    && last.bytes === meta.byteSize && last.count === meta.solveCount) return last.evidence;
  const snapshot = await client.download();
  signal.throwIfAborted();
  if (!snapshot || getOwnerKey() !== owner) return null;
  const evidence = await evidenceFromSnapshot(snapshot.blob, signal, event);
  if (getOwnerKey() !== owner) return null;
  if (snapshot.updatedAt === meta.updatedAt && snapshot.solveCount === meta.solveCount && meta.byteSize !== undefined) {
    last = { owner, event, updatedAt: snapshot.updatedAt, bytes: meta.byteSize, count: snapshot.solveCount, evidence };
  }
  return evidence;
}

export async function readTimerStage(owner: string, signal: AbortSignal) {
  const evidence = await readTimerEvidence(owner, signal);
  return evidence && stageFromAo5(evidence.medianMs);
}
