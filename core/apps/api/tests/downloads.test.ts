import { beforeEach, describe, expect, it, vi } from 'vitest';
import { downloadRoutes } from '../src/routes/downloads.js';
import { diagnosticLog } from '../src/observability/request.js';

vi.mock('../src/observability/request.js', () => ({ diagnosticLog: vi.fn() }));

let requestNumber = 0;
function post(body: string, ip = `download-test-${++requestNumber}`) {
  return downloadRoutes.request('/downloads/events', {
    method: 'POST', headers: { 'Content-Type': 'text/plain', 'X-Real-IP': ip }, body,
  });
}

describe('download click statistics', () => {
  beforeEach(() => vi.clearAllMocks());

  it.each(['play', 'apk'])('records %s clicks without identity or request content', async (channel) => {
    const response = await post(JSON.stringify({ channel, language: 'zh' }));
    expect(response.status).toBe(204);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(diagnosticLog).toHaveBeenCalledExactlyOnceWith('download_click', {
      platform: 'android', channel, language: 'zh',
    });
  });

  it.each(['windows-installer', 'windows-portable'])('records %s with the correct platform', async channel => {
    expect((await post(JSON.stringify({ channel, language: 'en' }))).status).toBe(204);
    expect(diagnosticLog).toHaveBeenCalledWith('download_click', { platform: 'windows', channel, language: 'en' });
  });

  it.each([
    'not-json', 'null', '[]', '{}',
    JSON.stringify({ channel: 'windows', language: 'en' }),
    JSON.stringify({ channel: 'play', language: 'fr' }),
    JSON.stringify({ channel: 'play', language: 'en', userId: 'private' }),
  ])('rejects malformed or undeclared dimensions: %s', async (body) => {
    expect((await post(body)).status).toBe(400);
    expect(diagnosticLog).not.toHaveBeenCalled();
  });

  it('bounds request size before recording an event', async () => {
    expect((await post('x'.repeat(257))).status).toBe(413);
    expect(diagnosticLog).not.toHaveBeenCalled();
  });

  it('limits repeated requests without recording excess clicks', async () => {
    const body = JSON.stringify({ channel: 'play', language: 'en' });
    for (let index = 0; index < 30; index++) expect((await post(body, 'download-rate-test')).status).toBe(204);
    const response = await post(body, 'download-rate-test');
    expect(response.status).toBe(429);
    expect(Number(response.headers.get('Retry-After'))).toBeGreaterThan(0);
    expect(diagnosticLog).toHaveBeenCalledTimes(30);
  });
});

describe('download reporting', () => {
  it.each([['ios','ios'], ['macos','macos'], ['dmg','macos']])('attributes %s links to their platform', async (channel, platform) => {
    expect((await post(JSON.stringify({ channel, language: 'en' }))).status).toBe(204);
    expect(diagnosticLog).toHaveBeenCalledWith('download_click', { channel, platform, language: 'en' });
  });

  it('blocks anonymous readers and writers before accessing reports', async () => {
    const { Hono } = await import('hono');
    const app = new Hono();
    app.onError((err, c) => c.json({ error: err.message }, err.message.includes('Authentication required') ? 401 : 500));
    app.route('/', downloadRoutes);
    expect((await app.request('/admin/downloads')).status).toBe(401);
    expect((await app.request('/admin/downloads/store', { method:'PUT', body:'{}' })).status).toBe(401);
  });

  it('rejects invalid store dates, package channels and fractional totals while preserving zero', async () => {
    const { parseStoreSnapshot } = await import('../src/observability/download_stores.js');
    const row = { channel:'play', date:'2024-02-29', firstDownloads:0 };
    expect(parseStoreSnapshot(row)).toEqual(row);
    expect(parseStoreSnapshot({ ...row, date:'2025-02-29' })).toBeNull();
    expect(parseStoreSnapshot({ ...row, channel:'apk' })).toBeNull();
    expect(parseStoreSnapshot({ ...row, firstDownloads:1.2 })).toBeNull();
  });
});

it('preserves newer manual data, then keeps the last automatic totals on errors and isolates corrupt files', async () => {
  const { storeReport, saveStoreSnapshot } = await import('../src/observability/download_stores.js');
  const { mkdir, mkdtemp, writeFile, rm } = await import('node:fs/promises');
  const { resolve } = await import('node:path');
  const base = resolve('../../../.tmp/scratch');
  await mkdir(base, { recursive: true });
  const dir = await mkdtemp(base + '/store-report-');
  vi.stubEnv('APP_DOWNLOAD_STORE_DIR', dir);
  vi.stubEnv('APP_DOWNLOAD_SYNC_DIR', dir);
  try {
    const old = { channel:'play', date:'2025-01-02', firstDownloads: 7 } as const;
    await saveStoreSnapshot(old);
    const checkedAt = new Date().toISOString();
    const failed = { status:'permission', checkedAt, lastSuccessAt: checkedAt, days: { '2025-01-01': { play: 6 } } };
    await writeFile(dir + '/play.json', JSON.stringify(failed));
    expect((await storeReport()).stores).toEqual([old]);
    await writeFile(dir + '/apple.json', 'invalid');
    await writeFile(dir + '/play.json', JSON.stringify({ ...failed, days: { ...failed.days, '2025-01-02': { play: 2 } } }));
    const { stores, sync } = await storeReport();
    expect(stores).toEqual([{ ...old, firstDownloads: 8, automatic: true }]);
    expect(sync.play.status).toBe('permission');
    expect(sync.apple.status).toBe('invalid');
    await writeFile(dir + '/play.json', JSON.stringify({ ...failed, status: 'ok' }));
    expect((await storeReport()).sync.play.status).toBe('delayed');
    const past = '2025-01-02T00:00:00.000Z';
    await writeFile(dir + '/play.json', JSON.stringify({ ...failed, status: 'ok', checkedAt: past, lastSuccessAt: past }));
    expect((await storeReport()).sync.play.status).toBe('stale');
  } finally {
    vi.unstubAllEnvs();
    await rm(dir, { recursive: true, force: true });
  }
});
