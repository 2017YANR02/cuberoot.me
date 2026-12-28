import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { apple } from './providers.ts';
import { playMonth, app, packageName } from './reports.ts';
import { storeTotals } from '../../packages/shared/src/store-sync.ts';

test('Play reads the daily user field with a zero lifetime column and rejects duplicate days', () => {
  const header = 'Date,Package name,Total User Installs,Daily User Installs,Active Device Installs\r\n';
  const row = '2026-10-09,' + packageName + ',0,"3",47\r\n';
  const csv = Buffer.from('\ufeff' + header + row, 'utf16le');
  const days = playMonth(csv, '2026-10');
  assert.equal(storeTotals('play', days)[0].firstDownloads, 3);
  assert.throws(() => playMonth(Buffer.from(header + row + row), '2026-10'));
  assert.throws(() => playMonth(csv, '2026-11'));
});

test('Apple bootstraps once, replaces corrected days across segments and never sends JWT to file hosts', async t => {
  const key = generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey;
  process.env.ASC_REPORTS_KEY_ID = 'test';
  process.env.ASC_REPORTS_ISSUER_ID = 'test';
  process.env.ASC_REPORTS_PRIVATE_KEY = key.export({ type: 'pkcs8', format: 'pem' }).toString();
  let second = false;
  const csv = (date: string, device: string, n: number, type = 'First-time Download') =>
    [date, app, type, device, n].join('\t');
  const rows: Record<string, string[]> = {
    history: [csv('2026-11-20','iPhone',5), csv('2026-11-21','Mac',1)],
    original: [csv('2026-11-21','Mac',3), csv('2026-11-21','iPhone',6,'Redownload')],
    revised: [csv('2026-11-21','Desktop',2), csv('2026-11-22','iPhone',4)],
    extra: [csv('2026-11-22','iPad',1), csv('2026-11-22','Mac',7,'Auto-update')],
  };
  const host = 'https://api.appstoreconnect.apple.com';
  const item = (id: string, attributes: object) => ({ id, attributes });
  const page = (...data: object[]) => Response.json({ data });
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    if (!url.startsWith(host + '/')) {
      assert.equal(init.headers, undefined);
      const header = 'Date\tApp Apple Identifier\tDownload Type\tDevice\tCounts\n';
      return new Response(gzipSync(header + rows[new URL(url).pathname.slice(1)].join('\n')));
    }
    assert.match(new Headers(init.headers).get('authorization')!, /^Bearer /);
    if (url.endsWith('/analyticsReportRequests')) return page(
      item('daily', { accessType:'ONGOING' }), item('once', { accessType:'ONE_TIME_SNAPSHOT' }));
    if (url.endsWith('/reports')) {
      if (second) assert.ok(!url.includes('/once/'));
      return page(item(url.includes('/once/') ? 'h' : 'd', { name:'App Store Downloads Standard' }));
    }
    if (url.includes('/instances?')) {
      const date = { processingDate:'2026-11-22' };
      if (url.includes('/h/')) return page(item('history', date));
      return page(item('original', date), ...(second ? [item('revised', {processingDate:'2026-11-23'})] : []));
    }
    const id = url.split('/').at(-2)!;
    const data = [item(id, { url:'https://example.org/' + id })];
    return Response.json({ data, links: id === 'revised' ? { next: host + '/v1/extra/segments' } : {} });
  });
  const first = await apple();
  assert.deepEqual(storeTotals('apple', first.days).map(row => row.firstDownloads), [5,3]);
  second = true;
  const again = await apple({ ...first, checkedAt: new Date().toISOString(), status: 'ok' });
  assert.deepEqual(storeTotals('apple', again.days).map(row => row.firstDownloads), [10,2]);
  const retry = await apple({ ...again, checkedAt: new Date().toISOString(), status: 'ok' });
  assert.deepEqual(retry, again);
});
