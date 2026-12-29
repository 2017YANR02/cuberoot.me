import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const rest = 'https://www.worldcubeassociation.org/api/v0/competitions/';
const live = 'https://live.worldcubeassociation.org/api';
const post = (id: string) => ({ method: 'POST', body: JSON.stringify({ query: 'query Q($id: ID!) { round(id:$id) { id } }', variables: { id } }) });
const request = vi.fn<typeof fetch>();
const query = vi.hoisted(() => vi.fn());
vi.mock('../src/db/connection.js', () => ({
  query, withTransaction: (fn: (run: typeof query) => unknown) => fn(query),
}));
vi.mock('../src/utils/push_provider.js', () => ({ pushConfigured: () => true }));
vi.mock('../src/utils/monitor_alerts.js', () => ({ drainMonitorAlerts: vi.fn() }));
vi.mock('../src/utils/getui.js', () => ({ sendRecordPush: vi.fn() }));
vi.mock('../src/utils/huawei_push.js', () => ({ sendHuawei: vi.fn() }));
vi.mock('../src/utils/wns.js', () => ({ sendWns: vi.fn(), ExpiredWnsChannel: class extends Error {} }));
vi.mock('../src/utils/apns.js', () => ({ sendApnsRecord: vi.fn(), ApnsError: class extends Error {} }));
vi.mock('../src/utils/notify.js', () => ({ notify: vi.fn() }));
vi.mock('../src/utils/upcoming_comps_cache.js', () => ({ getUpcomingComps: async () => [] }));

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-12T00:00:00Z'));
  query.mockReset().mockResolvedValue([]);
  request.mockReset().mockImplementation(async () => Response.json({ value: 1 }));
  vi.stubGlobal('fetch', request);
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('shared public WCA read budgets', () => {
  it('shares only in-flight reads, with independent bodies, signals and subsequent fresh delivery checks', async () => {
    const { wcaFetch } = await import('../src/utils/wca_source');
    const abort = new AbortController();
    const first = wcaFetch(rest + 'A', { signal: abort.signal });
    const second = wcaFetch(rest + 'A', { headers: { Accept: 'application/json' } });
    const third = wcaFetch(new URL(rest + 'A'));
    abort.abort();
    await expect(first).rejects.toMatchObject({ name: 'AbortError' });
    expect(request.mock.calls[0][1]?.signal?.aborted).toBe(false);
    const a = await second;
    a.headers.set('x-local', 'A');
    expect((await third).headers.has('x-local')).toBe(false);
    expect(await a.json()).toEqual({ value: 1 });
    expect(await (await third).json()).toEqual({ value: 1 });
    expect(request).toHaveBeenCalledTimes(1);
    const fresh = wcaFetch(rest + 'A');
    await vi.advanceTimersByTimeAsync(600);
    expect((await fresh).ok).toBe(true);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('keys Live reads by body and promotes an already queued round over bulk traffic', async () => {
    const { wcaFetch } = await import('../src/utils/wca_source');
    const work = [wcaFetch(live, post('a')), wcaFetch(live, post('b')), wcaFetch(live, post('c')),
      wcaFetch(live, post('c'), 'urgent'), wcaFetch(rest + 'A')];
    expect(request).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(249);
    expect(request).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(request.mock.calls[2][1]?.body).toBe(post('c').body);
    await vi.advanceTimersByTimeAsync(250);
    expect(request.mock.calls[3][1]?.body).toBe(post('b').body);
    expect((await Promise.all(work)).every(response => response.ok)).toBe(true);
    expect(request).toHaveBeenCalledTimes(4);
  });

  it.each([['120', 429, 120], ['Sat, 12 Dec 2026 00:01:30 GMT', 503, 90], ['invalid', 429, 60]] as const)(
    'honors Retry-After %s with additive jitter, drains queued requests and leaves Live open', async (retry, status, seconds) => {
      const { wcaFetch } = await import('../src/utils/wca_source');
      vi.spyOn(Math, 'random').mockReturnValue(0.5);
      request.mockResolvedValueOnce(new Response('unavailable', { status, headers: { 'Retry-After': retry } }));
      const replies = await Promise.all([wcaFetch(rest + 'A'), wcaFetch(rest + 'B')]);
      for (const reply of replies) {
        expect(reply.status).toBe(status);
        expect(reply.headers.get('retry-after')).toBe(String(seconds + 1));
      }
      expect((await wcaFetch(live, post('a'))).ok).toBe(true);
      await vi.advanceTimersByTimeAsync(seconds * 1000);
      expect((await wcaFetch(rest + 'C')).status).toBe(status);
      expect(request).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(500);
      expect((await wcaFetch(rest + 'D')).status).toBe(200);
      expect(request).toHaveBeenCalledTimes(3);
    });

  it('bounds a stalled request and releases its slot for a subsequent retry', async () => {
    const { wcaFetch } = await import('../src/utils/wca_source');
    const timeout = new AbortController();
    const deadline = vi.spyOn(AbortSignal, 'timeout').mockReturnValueOnce(timeout.signal);
    request.mockImplementationOnce((_url, options) => new Promise((_resolve, reject) => {
      options!.signal!.addEventListener('abort', () => reject(options!.signal!.reason), { once: true });
    }));
    const pending = wcaFetch(live, post('a'));
    expect(deadline).toHaveBeenCalledWith(15_000);
    timeout.abort(new DOMException('Read timed out', 'TimeoutError'));
    await expect(pending).rejects.toMatchObject({ name: 'TimeoutError' });
    await vi.advanceTimersByTimeAsync(250);
    expect((await wcaFetch(live, post('a'))).ok).toBe(true);
  });

  it('caps concurrency, queue capacity and age, and never sends abandoned work', async () => {
    const { wcaFetch } = await import('../src/utils/wca_source');
    const gate = Promise.withResolvers<void>();
    request.mockImplementation(async () => { await gate.promise; return Response.json({}); });
    const abort = new AbortController();
    const active = wcaFetch(rest + '1');
    const cancelled = wcaFetch(rest + 'cancelled', { signal: abort.signal });
    abort.abort();
    await expect(cancelled).rejects.toMatchObject({ name: 'AbortError' });
    const queue = Array.from({ length: 14 }, (_, i) => wcaFetch(rest + 'bulk' + i));
    expect((await wcaFetch(rest + 'overflow')).status).toBe(503);
    const urgent = wcaFetch(rest + 'urgent', {}, 'urgent');
    await vi.advanceTimersByTimeAsync(5100);
    expect(request.mock.calls.map(([url]) => url)).toEqual([rest + '1', rest + 'urgent', rest + 'bulk0']);
    gate.resolve();
    expect((await active).ok).toBe(true);
    expect((await urgent).ok).toBe(true);
    expect((await Promise.all(queue)).filter(response => response.status === 503)).toHaveLength(13);
  });

  it('rejects private requests, non-WCA targets, mutations, and oversized decoded bodies', async () => {
    const { wcaFetch } = await import('../src/utils/wca_source');
    await expect(wcaFetch(rest + 'A', { headers: { Authorization: 'private' } })).rejects.toThrow();
    await expect(wcaFetch(rest + 'A', { headers: { Cookie: 'private' } })).rejects.toThrow();
    await expect(wcaFetch('https://example.org/api/v0/competitions/A')).rejects.toThrow();
    await expect(wcaFetch(live, { method: 'POST', body: JSON.stringify({ query: 'mutation { update }' }) })).rejects.toThrow();
    expect(request).not.toHaveBeenCalled();
    request.mockResolvedValueOnce(new Response(new Uint8Array(8 * 1024 * 1024 + 1)));
    await expect(wcaFetch(live, post('a'))).rejects.toThrow('size limit');
  });

  it('keeps PR candidates unmarked until a missing official history can be verified', async () => {
    const { reconcilePr } = await import('../src/monitors/pr_baseline');
    request.mockResolvedValueOnce(new Response(null, { status: 429, headers: { 'Retry-After': '120' } }))
      .mockResolvedValueOnce(Response.json([]));
    const check = () => reconcilePr('2026TEST01', '333', 'single', 950);
    expect((await check()).isPr).toBe(false);
    expect((await check()).isPr).toBe(false);
    expect(request).toHaveBeenCalledTimes(1);
    expect(query.mock.calls.every(([sql]) => sql.startsWith('SELECT'))).toBe(true);
    await vi.advanceTimersByTimeAsync(121_000);
    expect((await check()).isPr).toBe(true);
  });

  it('retains push attempts when the required fresh pre-delivery check is throttled', async () => {
    const { sweepRecordPush } = await import('../src/utils/record_push');
    const { sendRecordPush } = await import('../src/utils/getui');
    request.mockResolvedValueOnce(new Response(null, { status: 429, headers: { 'Retry-After': '125' } }));
    query.mockResolvedValueOnce([]).mockResolvedValueOnce([{
      id: 93, kind: 'comp_start', dedupe_key: 'A:start', attempts: 4, provider: 'getui',
    }]);
    await sweepRecordPush();
    expect(request).toHaveBeenCalledTimes(1);
    expect(sendRecordPush).not.toHaveBeenCalled();
    const [sql, [wait, id]] = query.mock.calls[2];
    expect(sql).toContain('next_attempt_at = clock_timestamp()');
    expect(sql).not.toMatch(/attempts\s*=|accepted_at\s*=/);
    expect(wait).toBeGreaterThanOrEqual(125);
    expect(id).toBe(93);
  });

  it('refreshes a Sunday schedule while it is still Sunday in the Americas', async () => {
    const { wcaScheduleRoutes } = await import('../src/routes/wca_schedule');
    query.mockResolvedValue([{ fetched_at: new Date(0), data: { title: 'previous' }, end_date: '2026-12-13' }]);
    vi.setSystemTime(new Date('2026-12-14T02:00:00Z'));
    const ongoing = await wcaScheduleRoutes.request('/wca/comp/West2026/schedule');
    expect(ongoing.headers.get('x-cache')).toBe('STALE');
    expect(ongoing.headers.get('cache-control')).not.toContain('s-maxage=86400');
    expect(request).toHaveBeenCalledOnce();

    vi.setSystemTime(new Date('2026-12-14T12:00:00Z'));
    const past = await wcaScheduleRoutes.request('/wca/comp/West2026/schedule');
    expect(past.headers.get('x-cache')).toBe('HIT');
    expect(past.headers.get('cache-control')).toContain('s-maxage=86400');
  });

  it('shares a WCIF between the schedule and reminder checks, never authorizes delivery with stale data', async () => {
    const { wcaScheduleRoutes } = await import('../src/routes/wca_schedule');
    const { addCompetitionMilestones } = await import('../src/utils/competition_milestone_schedule');
    const { fetchCompetitionRegistration } = await import('../src/utils/competition_notifications');
    const { WcaReadDeferred } = await import('../src/utils/wca_source');
    const gate = Promise.withResolvers<Response>();
    request.mockReturnValueOnce(gate.promise);
    const comp = { id: 'A', name: 'A', registration_open: null, registration_close: null, cancelled_at: null };
    const check = addCompetitionMilestones(comp, {}, 'comp_start');
    const schedule = wcaScheduleRoutes.request('/wca/comp/A/schedule');
    await vi.advanceTimersByTimeAsync(0);
    gate.resolve(new Response(null, { status: 429, headers: { 'Retry-After': '120' } }));
    await expect(check).rejects.toBeInstanceOf(WcaReadDeferred);
    const miss = await schedule;
    expect(miss.status).toBe(503);
    expect(Number(miss.headers.get('retry-after'))).toBeGreaterThanOrEqual(120);
    expect(miss.headers.get('cache-control')).toBe('no-store');
    await expect(fetchCompetitionRegistration('A', 'comp_start')).rejects.toBeInstanceOf(WcaReadDeferred);
    query.mockResolvedValue([{ fetched_at: new Date(0), data: { title: 'stale' }, end_date: null }]);
    const stale = await wcaScheduleRoutes.request('/wca/comp/A/schedule');
    expect(stale.headers.get('x-cache')).toBe('STALE');
    expect(await stale.json()).toEqual({ schedule: { title: 'stale' } });
    expect(request).toHaveBeenCalledTimes(1);
  });
});
