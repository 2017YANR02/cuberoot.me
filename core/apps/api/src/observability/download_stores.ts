import { constants } from 'node:fs';
import { open, mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { isValidIsoDate } from '@cuberoot/shared/iso-date';
import { STORE_CHANNELS, readStoreState, storeTotals, type Provider, type SyncStatus, type StoreSnapshot } from '@cuberoot/shared/product-analytics';

const directory = () => process.env.APP_DOWNLOAD_STORE_DIR || '/root/core-api/data/download-stores';

export function parseStoreSnapshot(input: unknown): StoreSnapshot | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const { channel, date, firstDownloads } = input as StoreSnapshot;
  if (!STORE_CHANNELS.includes(channel) || typeof date !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(date)
    || !isValidIsoDate(date)
    || date > new Date().toISOString().slice(0,10)
    || !Number.isSafeInteger(firstDownloads) || firstDownloads < 0) return null;
  return { channel, date, firstDownloads };
}

export async function saveStoreSnapshot(row: StoreSnapshot) {
  const dir = directory();
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const temp = join(dir, randomUUID() + '.tmp');
  await writeFile(temp, JSON.stringify(row), { flag: 'wx', mode: 0o600 });
  await rename(temp, join(dir, row.channel + '-' + row.date + '.json'));
  return row;
}

export async function latestStoreSnapshots() {
  const dir = directory();
  const files = await readdir(dir).catch(err => {
    if (err.code === 'ENOENT') return [] as string[];
    throw err;
  });
  const rows: StoreSnapshot[] = [];
  for (const channel of STORE_CHANNELS) {
    const file = files.filter(name => name.startsWith(channel + '-') && /^[a-z]+-20\d\d-\d\d-\d\d\.json$/.test(name)).sort().at(-1);
    if (!file) continue;
    const row = parseStoreSnapshot(JSON.parse(await readFile(join(dir, file), 'utf8')));
    if (!row || file !== row.channel + '-' + row.date + '.json') throw new Error('Invalid store report');
    rows.push(row);
  }
  return rows;
}

async function loadSync(provider: Provider): Promise<{ info: SyncStatus; rows: StoreSnapshot[] }> {
  const dir = process.env.APP_DOWNLOAD_SYNC_DIR || '/home/app-release/.local/share/cuberoot-downloads';
  try {
    const file = await open(join(dir, provider + '.json'), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    try {
      const stat = await file.stat();
      if (!stat.isFile() || stat.size > 2_000_000) throw new Error('Invalid store file');
      const { status, checkedAt, lastSuccessAt, days } = readStoreState(provider, await file.readFile('utf8'));
      const stale = Date.now() - Date.parse(checkedAt) > 48 * 3600_000;
      const rows = storeTotals(provider, days);
      const delayed = status === 'ok' && rows.length > 0
        && Date.now() - Date.parse(rows[0].date) > (provider === 'play' ? 8 : 3) * 86400_000;
      const info: SyncStatus = { status: stale ? 'stale' : delayed ? 'delayed' : status, checkedAt, lastSuccessAt };
      return { info, rows };
    } finally { await file.close(); }
  } catch (error) {
    return { info: { status: (error as NodeJS.ErrnoException).code === 'ENOENT' ? 'not-run' : 'invalid' }, rows: [] };
  }
}

export async function storeReport() {
  const [stores, apple, play] = await Promise.all([latestStoreSnapshots(), loadSync('apple'), loadSync('play')]);
  for (const row of [...apple.rows, ...play.rows]) {
    const index = stores.findIndex(item => item.channel === row.channel);
    const automatic = { ...row, automatic: true };
    if (index < 0) stores.push(automatic);
    else if (stores[index].date <= row.date) stores[index] = automatic;
  }
  return { stores, sync: { apple: apple.info, play: play.info } };
}
