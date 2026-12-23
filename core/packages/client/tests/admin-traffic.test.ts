import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { hourTotal, STEP } from '@/lib/admin-traffic';
import { projectHourly, projectTraffic } from '@/lib/admin-traffic.server';
import { GET } from '@/app/api/admin/traffic/route';
import { emptyHistory } from '@/lib/admin-traffic-history';

const mocks = vi.hoisted(() => ({ role: vi.fn(), collect: vi.fn(), read: vi.fn(), breakdown: vi.fn() }));
vi.mock('@/lib/admin-protection.server', async original => ({
  ...await original<typeof import('@/lib/admin-protection.server')>(), readBreakdown: mocks.breakdown,
}));
vi.mock('@/lib/page-admin-session', () => ({ verifyPageRole: mocks.role }));
vi.mock('@/lib/admin-traffic.server', async original => ({
  ...await original<typeof import('@/lib/admin-traffic.server')>(), collectTraffic: mocks.collect,
}));
vi.mock('@/lib/admin-traffic-cache.server', async original => ({
  ...await original<typeof import('@/lib/admin-traffic-cache.server')>(), readArchive: mocks.read,
}));
const request = (loggedIn = true, query = '') => new Request('http://localhost/api/admin/traffic' + query, {
  headers: loggedIn ? { Authorization: 'Bearer fixture' } : {},
});
beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'development');
  vi.clearAllMocks();
});
afterEach(() => vi.unstubAllEnvs());

it('protects the local collector and checks access before returning any cached data', async () => {
  expect((await GET(request(false))).status).toBe(401);
  mocks.role.mockResolvedValue('user');
  expect((await GET(request())).status).toBe(403);
  expect(mocks.collect).not.toHaveBeenCalled();
  mocks.role.mockResolvedValue('admin');
  mocks.collect.mockResolvedValue([]);
  const response = await GET(request());
  expect(response.headers.get('cache-control')).toBe('private, no-store');
  expect(response.status).toBe(200);
  mocks.role.mockResolvedValue('user');
  expect((await GET(request())).status).toBe(403);
  expect(mocks.collect).toHaveBeenCalledTimes(1);
  vi.stubEnv('NODE_ENV', 'production');
  expect((await GET(request())).status).toBe(404);
});

it('authorizes each breakdown and rejects arbitrary sources or historical scans', async () => {
  const query = '?range=2h&breakdown=web';
  expect((await GET(request(false, query))).status).toBe(401);
  mocks.role.mockResolvedValue('user');
  expect((await GET(request(true, query))).status).toBe(403);
  mocks.role.mockResolvedValue('admin');
  expect((await GET(request(true, '?breakdown=invalid'))).status).toBe(400);
  expect((await GET(request(true, '?range=90d&breakdown=cdn'))).status).toBe(400);
  expect((await GET(request(true, query + '&end=123'))).status).toBe(400);
  expect(mocks.breakdown).not.toHaveBeenCalled();
  mocks.breakdown.mockResolvedValue({ groups: [], partial: false, end: STEP });
  const response = await GET(request(true, query));
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toBe('private, no-store');
  expect(mocks.breakdown).toHaveBeenCalledWith('web', '2h', expect.any(Number));
  vi.stubEnv('NODE_ENV', 'production');
  expect((await GET(request(true, query))).status).toBe(404);
  expect(mocks.breakdown).toHaveBeenCalledTimes(1);
});

it('limits archive reads to local admins and allows only the preset date ranges', async () => {
  const query = '?range=90d';
  expect((await GET(request(false, query))).status).toBe(401);
  mocks.role.mockResolvedValue('user');
  expect((await GET(request(true, query))).status).toBe(403);
  mocks.role.mockResolvedValue('admin');
  expect((await GET(request(true, '?range=999d'))).status).toBe(400);
  expect(mocks.read).not.toHaveBeenCalled();
  mocks.read.mockResolvedValue({ history: emptyHistory(), offline: true });
  const response = await GET(request(true, query));
  expect(response.headers.get('cache-control')).toBe('private, no-store');
  const chart = await response.json();
  expect(chart.points).toHaveLength(30);
  expect(chart.offline).toBe(true);
  expect(chart.hours).toBeUndefined();
  mocks.role.mockResolvedValue('user');
  expect((await GET(request(true, query))).status).toBe(403);
  expect(mocks.read).toHaveBeenCalledTimes(1);
  expect(mocks.collect).not.toHaveBeenCalled();
  vi.stubEnv('NODE_ENV', 'production');
  expect((await GET(request(true, query))).status).toBe(404);
});

it('compares two full hours on the same clock and never turns a partial period into zero traffic', () => {
  const end = Date.parse('2026-12-23T00:25:00Z');
  const host = { total: 10, denied: 2, limited: 0, errors: 1, bDenied: 1, coreDenied: 0, successfulBulk: 0, ip: 'private' };
  const origins = Array.from({length: 24}, (_, i) => ({
    slot: end - (23-i)*STEP, www: host, next: host, api: { ...host, total: 0, partial: i === 1 },
  }));
  const cdn = origins.slice(1).map(({slot}, i) => ({ timestamp: new Date(slot - STEP).toISOString(), vercel_cdn_request_count_count: i+1 }));
  const result = projectTraffic(end, origins, cdn, [
    {timestamp: cdn.at(-1)?.timestamp, action: 'deny', vercel_firewall_action_count_count: 2},
    {timestamp: cdn.at(-1)?.timestamp, action: 'allow', vercel_firewall_action_count_count: 42},
  ]);
  expect(hourTotal(result, 'web')).toBe(240);
  expect(hourTotal(result, 'api')).toBe(0);
  expect(hourTotal(result, 'api', true)).toBeNull();
  expect(hourTotal(result, 'cdn', true)).toBeNull();
  expect(result.at(-1)?.cdn.requests).toBe(23);
  expect(result.at(-1)?.cdn.actions?.denied).toBe(2);
  expect(result[0].cdn.actions).toBeNull();
  expect(JSON.stringify(result)).not.toContain('private');
});

it('archives the three sources independently and requires twelve complete origin intervals', () => {
  const end = Date.parse('2026-12-22T15:00:00Z');
  const host = { total: 10, denied: 1, limited: 0, errors: 0, bDenied: 0, coreDenied: 0, successfulBulk: 0 };
  const raw = Array.from({ length: 12 }, (_, i) => ({
    slot: end - i * STEP, www: host, next: host, api: { ...host, partial: i === 6 },
  }));
  const stamp = new Date(end - 12 * STEP).toISOString();
  const cdn = [{ timestamp: stamp, vercel_cdn_request_count_count: 104 }];
  const actions = [{ timestamp: stamp, action: 'deny', vercel_firewall_action_count_count: 2 }];
  const local = projectHourly(end, raw, [], []).at(-1)!;
  expect(local.web?.requests).toBe(240);
  expect(local.api).toBeNull();
  expect(local.cdn.requests).toBeNull();
  const remote = projectHourly(end, [], cdn, actions).at(-1)!;
  expect(remote.cdn).toMatchObject({ requests: 104, actions: { denied: 2 } });
  expect(remote.web).toBeNull();
  expect(projectHourly(end, raw.slice(1), cdn, []).at(-1)?.web).toBeNull();
});
