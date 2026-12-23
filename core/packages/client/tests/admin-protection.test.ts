import { expect, it } from 'vitest';
import { botLabel, logWindow } from '@/lib/admin-traffic-log.mjs';
import { breakdownEnd, cleanLogGroup, edgeGroups } from '@/lib/admin-protection.server';
import { blocks, protectionTotal, rankedGroups } from '@/lib/admin-protection';
import { HOUR, interval } from '@/lib/admin-traffic-history';
import { STEP } from '@/lib/admin-traffic';

const end = Date.parse('2026-12-23T02:30Z');
it('keeps the preceding snapshot aligned during refresh without allowing arbitrary log scans', () => {
  const now = end + 76000;
  expect(breakdownEnd('2h', String(end - STEP), now)).toBe(end - STEP);
  expect(breakdownEnd('2h', String(end - 2 * STEP), now)).toBeNull();
  expect(breakdownEnd('2h', String(end + STEP), now)).toBeNull();
  expect(breakdownEnd('2h', 'invalid', now)).toBeNull();
  expect(breakdownEnd('1d', String(end), now)).toBeNull();
});
const point = interval({ end, web: { requests: 10, countsOnly: true }, api: null,
  cdn: { requests: 100, actions: { denied: 2, limited: 1, challenges: 40, solved: 27 } } }, STEP);
const sample = (id: number) => ({
  timestamp: end - 1000, status: 429, clientAddress: '192.0.2.' + id,
  method: 'GET', referrer: '-', userAgent: 'Mozilla/5.0 (Windows) Chrome/158.0.0.0',
  path: '/zh/wca/comp/Test' + id + '?secret=private',
});

it('isolates a coordinated cohort, distinguishes successful reads and omits identifying fields', () => {
  const batch = logWindow();
  for (let i=1;i<=8;i++) batch.record({ ...sample(i), status: i < 8 ? 200 : 429 });
  batch.record({ ...sample(1), path: '/_origin/_next/static/private.js' });
  batch.record({ ...sample(2), path: '/zh/alg/3x3?_rsc=private', status: 200 });
  batch.record({ ...sample(9), path: '/icons/private.png', status: 403 });
  batch.record({ ...sample(10), path: '/v1/private', userAgent: 'ExaSearchBot/1.0 (private)' });
  const rows = batch.finish(end).map(cleanLogGroup);
  expect(rows).toHaveLength(3);
  expect(rows[0]).toMatchObject({ kind: 'wave', ips: 8, limited: 2, successful: 7, pages: 1, assets: 1 });
  expect(rows[1]).toMatchObject({ kind: 'unknown', denied: 1 });
  expect(rows[2]).toMatchObject({ kind: 'bot', label: 'ExaSearchBot', api: 1 });
  expect(JSON.stringify(rows)).not.toMatch(/private|192\.0|Mozilla/);
  expect(() => cleanLogGroup({...rows[0], limited: -1})).toThrow();
});

it('does not classify a popular page, a single reader or preloads as a distributed crawl', () => {
  for (const mode of ['one path','one reader','prefetch','staggered']) {
    const batch = logWindow();
    for (let i=1;i<=10;i++) {
      const row = sample(i);
      if (mode === 'one path') row.path = '/zh/alg/3x3';
      if (mode === 'one reader') row.clientAddress = '192.0.2.1';
      if (mode === 'prefetch') row.path += '&_rsc=data';
      if (mode === 'staggered') row.timestamp -= 5000*i;
      batch.record(row);
    }
    expect(batch.finish(end)).toMatchObject([{kind:'unknown', limited:10}]);
  }
});

it('does not turn missing counters into zero or count verifications as blocks', () => {
  expect(protectionTotal([point], 'web')).toBeNull();
  expect(protectionTotal([point], 'api')).toBeNull();
  expect(blocks(protectionTotal([point], 'cdn')!)).toBe(3);
  const partial = { ...point, start:end-3*HOUR, covered:{cdn:HOUR,web:0,api:0} };
  expect(protectionTotal([partial], 'cdn')?.observed).toBe(HOUR);
  expect(protectionTotal([{...point,cdn:{requests:0,actions:null}}], 'cdn')).toBeNull();
});

it('shows only blocked edge actions from the selected interval without raw metadata', () => {
  expect(botLabel('Mozilla/5.0 (compatible; archive.org_bot/1.0)')).toBe('archive.org_bot');
  const event = { timestamp: new Date(end-STEP).toISOString(), userAgent: 'Mozilla/5.0 Reflectionbot/1.0 private',
    clientIp: '192.0.2.1', vercel_firewall_action_count_count: 1 };
  const records = edgeGroups(['allow','challenge','challenge-solved','rate-limit','deny'].map(action => ({...event,action})),STEP);
  expect(records).toHaveLength(2);
  const list = rankedGroups([...records,{...records[0],end:end-STEP}], [point], 'cdn');
  expect(list).toMatchObject([{label:'Reflectionbot',denied:1,limited:1}]);
  expect(JSON.stringify(list)).not.toMatch(/private|Mozilla|192\.0/);
});
