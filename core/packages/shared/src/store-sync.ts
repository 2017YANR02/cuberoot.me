import { isValidIsoDate } from './iso-date.ts';

export const SYNC_CHANNELS = { apple: ['ios', 'macos'], play: ['play'] } as const;
export type Provider = keyof typeof SYNC_CHANNELS;
export type AutoChannel = typeof SYNC_CHANNELS[Provider][number];
export const SYNC_RESULTS = ['ok', 'credentials', 'permission', 'requests', 'history', 'waiting', 'invalid', 'unavailable'] as const;
export type SyncResult = typeof SYNC_RESULTS[number];
export type SyncStatus = {
  status: SyncResult | 'not-run' | 'stale' | 'delayed';
  checkedAt?: string;
  lastSuccessAt?: string;
};
export type StoreDays = Record<string, Partial<Record<AutoChannel, number>>>;
export type StoreState = {
  checkedAt: string;
  lastSuccessAt?: string;
  status: SyncResult;
  days: StoreDays;
  processedThrough?: string;
};

export function storeDate(value: string) {
  return typeof value === 'string' && /^20/.test(value) && isValidIsoDate(value)
    && value <= new Date().toISOString().slice(0, 10);
}

function timestamp(value: string) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString() === value && Date.parse(value) <= Date.now() + 300000;
}

// The runner and the admin reader both validate the private checkpoint. Never return raw file contents.
export function readStoreState(provider: Provider, json: string): StoreState {
  const { checkedAt, lastSuccessAt, status, days, processedThrough } = JSON.parse(json) as StoreState;
  const channels = SYNC_CHANNELS[provider];
  if (!timestamp(checkedAt) || !SYNC_RESULTS.includes(status)
    || (lastSuccessAt !== undefined && (!timestamp(lastSuccessAt) || lastSuccessAt > checkedAt))
    || (status === 'ok' && lastSuccessAt !== checkedAt)
    || (processedThrough !== undefined && !storeDate(processedThrough))
    || !days || typeof days !== 'object' || Array.isArray(days)
    || !!Object.keys(days).length !== !!lastSuccessAt
    || (provider === 'apple' && !!lastSuccessAt !== !!processedThrough)) throw new Error('Invalid checkpoint');
  for (const [date, row] of Object.entries(days)) {
    if (!storeDate(date) || Object.keys(row).length !== channels.length
      || channels.some(id => !Number.isSafeInteger(row[id]) || row[id]! < 0)) throw new Error('Invalid day');
  }
  return { checkedAt, lastSuccessAt, status, days, processedThrough };
}

export function storeTotals(provider: Provider, days: StoreDays) {
  const date = Object.keys(days).sort().at(-1);
  if (!date) return [];
  return SYNC_CHANNELS[provider].map(channel => {
    const firstDownloads = Object.values(days).reduce((n, day) => n + day[channel]!, 0);
    if (!Number.isSafeInteger(firstDownloads)) throw new Error('Invalid total');
    return { channel, date, firstDownloads };
  });
}

export function automaticStore(channel: string): Provider | undefined {
  if (channel === 'ios' || channel === 'macos') return 'apple';
  if (channel === 'play') return 'play';
}
