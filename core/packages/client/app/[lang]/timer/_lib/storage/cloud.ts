import { trFor } from '@/i18n/tr';
import { sessionFetch } from '@/lib/session-fetch';
import { createTimerBackupClient, countTimerBackupSolves, type TimerCloudBackupMeta } from '@cuberoot/shared/timer/backup-client';
import { apiUrl } from '@/lib/api-base';
import { authHeaders } from '@/lib/admin-api';
import { getSessionToken } from '@/lib/auth-store';
import { exportJson, restoreTimerJson } from './db';
export type CloudBackupMeta = TimerCloudBackupMeta;
export const countSolves = countTimerBackupSolves;
const client = () => { const headers = authHeaders(); return createTimerBackupClient({ apiUrl, headers: () => headers, fetcher: sessionFetch }); };
export const exchangeTimerEntries: ReturnType<typeof createTimerBackupClient>['sync'] = (...args) => client().sync(...args);
export const uploadBackup = () => client().upload(exportJson());
export const downloadBackup = () => client().download();
export const fetchBackupMeta = () => client().meta();
export const deleteBackup = () => client().delete();
export async function restoreFromCloud(canCommit: () => boolean = () => true): Promise<'ok' | 'empty' | 'invalid'> {
  const owner = getSessionToken();
  const data = await client().download();
  if (!canCommit() || owner !== getSessionToken()) throw new Error('Account changed');
  if (!data) return 'empty';
  return await restoreTimerJson(data.blob, () => canCommit() && owner === getSessionToken()) ? 'ok' : 'invalid';
}

/** Relative "last synced" label from an epoch-seconds timestamp. */
export function formatSyncTime(epochSec: number, isZh: boolean): string {
  const t = trFor(isZh ? 'zh' : 'en');
  if (!epochSec) return t({ zh: '未知', en: 'unknown' });
  const diffSec = Math.max(0, Math.floor(Date.now() / 1000) - epochSec);
  if (diffSec < 60) return t({ zh: '刚刚', en: 'just now' });
  const min = Math.floor(diffSec / 60);
  if (min < 60) return t({ zh: `${min} 分钟前`, en: `${min} min ago` });
  const hr = Math.floor(min / 60);
  if (hr < 24) return t({ zh: `${hr} 小时前`, en: `${hr} h ago` });
  const d = new Date(epochSec * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
