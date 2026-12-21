/** Existing timer backup protocol; only the database (never App settings) crosses it. */
import type { TimerSessionMeta } from './persistence';
import type { Solve } from './types';
export interface TimerSyncEntry { session: TimerSessionMeta; solve: Solve }
export interface TimerSyncPage { entries: TimerSyncEntry[]; cursor: string; more: boolean }
import type { TimerHttpFetch, TimerHttpRequest } from './http';
export interface TimerCloudBackupMeta { exists: boolean; byteSize?: number; solveCount?: number; updatedAt?: number; }
export interface TimerBackupTransport { apiUrl(path: string): string; fetcher: TimerHttpFetch; headers(): Record<string, string>; }
export function countTimerBackupSolves(blob: string): number {
  try { const db = JSON.parse(blob); return Object.values(db.dataBySession ?? {}).reduce<number>((total, value) => total + Object.values(value as Record<string, unknown>).reduce<number>((sum, list) => sum + (Array.isArray(list) ? list.length : 0), 0), 0); }
  catch { return 0; }
}
export function createTimerBackupClient(transport: TimerBackupTransport) {
  async function request<T>(suffix = '', init?: TimerHttpRequest): Promise<T> {
    const response = await transport.fetcher(transport.apiUrl('/v1/timer/backup' + suffix), { ...init, headers: transport.headers() });
    if (!response.ok) throw new Error(`Backup failed: HTTP ${response.status}`);
    return response.json() as Promise<T>;
  }
  return {
    sync: async (uid: number, cursor: string, entries: TimerSyncEntry[], signal: AbortSignal) => {
      const response = await transport.fetcher(transport.apiUrl('/v1/timer/sync'), {
        method: 'POST', headers: transport.headers(), body: JSON.stringify({ uid, cursor, entries }), signal,
      });
      if (!response.ok) throw new Error('Timer sync failed');
      return await response.json() as TimerSyncPage;
    },
    meta: () => request<TimerCloudBackupMeta>('?meta=1'),
    download: async () => {
      const data = await request<TimerCloudBackupMeta & { blob?: string }>();
      if (!data.exists) return null;
      if (typeof data.blob !== 'string') throw new Error('Invalid backup');
      return { blob: data.blob, updatedAt: data.updatedAt ?? 0, solveCount: data.solveCount ?? 0 };
    },
    upload: async (blob: string) => {
      const solveCount = countTimerBackupSolves(blob);
      return request<{ updatedAt: number; solveCount: number; byteSize: number }>('', { method: 'POST', body: JSON.stringify({ blob, solveCount }) });
    },
    delete: () => request<{ ok: boolean }>('', { method: 'DELETE' }),
  };
}
export interface TimerLocalBackupEntry { key: string; ts: number; size: number; }
export const TIMER_BACKUP_KEEP = 10;
export { DEFAULT_TIMER_AUTO_BACKUP_EVERY, normalizeTimerAutoBackupEvery, advanceTimerAutoBackupCadence } from './backup-settings';
