import { afterEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { COMPETITION_SERVICE_HEADER, verifyCompetitionProof, WALK_SAMPLE_HEADER, walkSampleContext } from '@cuberoot/shared/competition-access';
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.resetModules(); });

it('shares one signed record identity across Vercel page, data and query aliases, even after verification', async () => {
  const secret = 'local-walk-test-with-at-least-32-characters';
  vi.stubEnv('VERCEL', '1');
  vi.stubEnv('VERCEL_ENV', 'production');
  vi.stubEnv('COMPETITION_ACCESS_SECRET', secret);
  const { proxy } = await import('@/proxy');
  const ua = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
  const request = (path: string, userAgent = ua, ip = '192.0.2.5') => new NextRequest('https://cuberoot.me' + path, { headers: {
    'user-agent': userAgent, 'x-vercel-forwarded-for': ip, 'x-forwarded-for': '192.0.2.99',
    'x-vercel-ip-country': 'CN', cookie: 'verified=1', referer: 'https://cuberoot.me/', rsc: '1',
  } });
  const fetcher = vi.fn(async (_url: string, _init: RequestInit) => new Response(null, {
    status: 429, headers: { 'x-cuberoot-crawl': 'wave', 'retry-after': '102' },
  }));
  vi.stubGlobal('fetch', fetcher);
  for (const path of ['/zh/wca/persons/2026TEST01', '/v1/wca/person-aka?wcaId=2026test01',
    '/contests?view=person&id=2026TEST01', '/v1/wca/teams?persons=2026TEST01']) {
    const result = await proxy(request(path));
    expect(result.status).toBe(429);
    expect(result.headers.get('cache-control')).toContain('no-store');
    expect(result.headers.get('retry-after')).toBe('102');
    const [url, init] = fetcher.mock.calls.at(-1)!;
    expect(url).toBe('https://api.cuberoot.me/v1/traffic-defense/walk');
    const headers = new Headers(init.headers);
    expect(headers.get('user-agent')).toBe('CubeRoot/1.0');
    const sample = headers.get(WALK_SAMPLE_HEADER)!;
    expect(sample).toBe('Linux|159|192.0.2.5|person:2026TEST01');
    expect(await verifyCompetitionProof(secret, headers.get(COMPETITION_SERVICE_HEADER)!, 'service', walkSampleContext(sample))).toBe(true);
    expect(headers.has('cookie')).toBe(false);
  }
  const { walkRetryAfter } = await import('@/lib/traffic-defense');
  for (const userAgent of ['Googlebot', 'bingbot', 'GPTBot', 'ClaudeBot', 'meta-webindexer', 'Applebot',
    'Amazonbot', 'Bytespider', 'Baiduspider', 'TencentBot', 'AliyunBot', 'PerplexityBot', ua + ' Googlebot',
    ua.replace('X11; Linux x86_64', 'Linux; Android 16')]) {
    expect(await walkRetryAfter(request('/zh/wca/persons/2026TEST01', userAgent))).toBeUndefined();
  }
  for (const path of ['/timer', '/account', '/login', '/v1/wca/person-avatar?wcaId=2026TEST01', '/v1/timer']) {
    expect(await walkRetryAfter(request(path))).toBeUndefined();
  }
  expect(await walkRetryAfter(request('/recon/123', ua, ''))).toBeUndefined();
  expect(fetcher).toHaveBeenCalledTimes(4);
  fetcher.mockResolvedValueOnce(new Response(null, { status: 429 })).mockRejectedValueOnce(new Error('offline'));
  expect(await walkRetryAfter(request('/recon/123'))).toBeUndefined();
  expect(await walkRetryAfter(request('/recon/123'))).toBeUndefined();
  expect(fetcher).toHaveBeenCalledTimes(6);
});

it('expires competition-only protection even inside the status cache window', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(1_800_000_000_000);
  const fetcher = vi.fn().mockResolvedValue(Response.json({ enabled: 0, competitionOnlyUntil: 1_800_000_002 }));
  vi.stubGlobal('fetch', fetcher);
  const { trafficDefenseEnabled, competitionOnlyVerificationEnabled } = await import('@/lib/traffic-defense');
  expect(await competitionOnlyVerificationEnabled()).toBe(true);
  expect(await trafficDefenseEnabled()).toBe(false);
  await vi.advanceTimersByTimeAsync(2000);
  expect(await competitionOnlyVerificationEnabled()).toBe(false);
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it('shares reads and switches both ways after five seconds', async () => {
  vi.useFakeTimers();
  const fetcher = vi.fn().mockResolvedValue(Response.json({ enabled: 0 }));
  vi.stubGlobal('fetch', fetcher);
  const { trafficDefenseEnabled } = await import('@/lib/traffic-defense');
  expect(await Promise.all([trafficDefenseEnabled(), trafficDefenseEnabled()])).toEqual([false, false]);
  expect(fetcher).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(5001);
  fetcher.mockResolvedValue(Response.json({ enabled: 1 }));
  expect(await trafficDefenseEnabled()).toBe(true);
  await vi.advanceTimersByTimeAsync(5001);
  fetcher.mockResolvedValue(Response.json({ enabled: 0 }));
  expect(await trafficDefenseEnabled()).toBe(false);
});

it.each(['offline', 'http-error', 'invalid-json', 'missing-mode', 'null-mode'])(
  'keeps public access open on %s, including cold starts and recovery from protected mode', async (failure) => {
    vi.useFakeTimers();
    const fetcher = vi.fn().mockImplementation(async () => {
      if (failure === 'offline') throw new Error('offline');
      if (failure === 'http-error') return new Response(null, { status: 503 });
      if (failure === 'invalid-json') return new Response('not json');
      return Response.json(failure === 'null-mode' ? null : {});
    });
    vi.stubGlobal('fetch', fetcher);
    const { trafficDefenseEnabled, competitionVerificationOpen } = await import('@/lib/traffic-defense');
    expect(await trafficDefenseEnabled()).toBe(false);
    expect(await competitionVerificationOpen()).toBe(false);
    await vi.advanceTimersByTimeAsync(5001);
    fetcher.mockResolvedValueOnce(Response.json({ enabled: 1 }));
    expect(await trafficDefenseEnabled()).toBe(true);
    await vi.advanceTimersByTimeAsync(5001);
    expect(await trafficDefenseEnabled()).toBe(false);
    await vi.advanceTimersByTimeAsync(5001);
    fetcher.mockResolvedValueOnce(Response.json({ enabled: 0 }));
    expect(await trafficDefenseEnabled()).toBe(false);
    expect(await competitionVerificationOpen()).toBe(true);
  },
);

it('checks provider IPs on both website ingresses before cookies, CN exemptions and data rewrites', async () => {
  vi.stubEnv('NODE_ENV', 'production');
  const { proxy } = await import('@/proxy');
  const fetcher = vi.fn(async (url: string) => Response.json({ prefixes: [
    { ipv4Prefix: url.endsWith('gptbot.json') ? '192.0.2.0/24' : '198.51.100.0/24' },
    { ipv6Prefix: '2001:db8::/32' },
  ] }));
  vi.stubGlobal('fetch', fetcher);
  for (const vercel of ['1', '']) {
    vi.stubEnv('VERCEL', vercel);
    const incoming = vercel ? 'x-vercel-forwarded-for' : 'x-real-ip';
    const visit = (agent: string, ip: string, path = '/v1/contests') => proxy(new NextRequest('https://cuberoot.me' + path, { headers: {
      'user-agent': agent, cookie: 'verified=1', 'x-vercel-ip-country': 'CN', 'x-cuberoot-cn-exempt': '1',
      'x-forwarded-for': '192.0.2.4', 'x-real-ip': '192.0.2.4', 'x-vercel-forwarded-for': '192.0.2.4', [incoming]: ip,
    } }));
    for (const name of ['Googlebot', 'bingbot', 'GPTBot', 'OAI-SearchBot', 'OAI-AdsBot', 'ChatGPT-User']) {
      const ua = 'Mozilla/5.0 (compatible; ' + name + '/1.0; +https://openai.com/bot)';
      const denied = await visit(ua, '203.0.113.9', '/zh/recon/submit');
      expect(denied.status).toBe(403);
      expect(denied.headers.get('cache-control')).toContain('no-store');
      expect((await visit(ua, '2001:db8::8')).status).toBe(200);
    }
    expect((await visit('GPTBot/1', '::ffff:192.0.2.4')).status).toBe(200);
    expect((await visit('GPTBot/1', '198.51.100.4')).status).toBe(403);
    expect((await visit('Mozilla/5.0 [+GPTBot/1]', '198.51.100.4', '/robots.txt')).status).toBe(403);
    expect((await visit('GPTBot/1 bingbot/2', '192.0.2.4')).status).toBe(403);
    expect((await visit('Mozilla/5.0 (Linux; Android 15) Chrome/158', '203.0.113.3')).status).toBe(200);
  }
  expect(fetcher).toHaveBeenCalledTimes(6);
});

it('coalesces range refreshes, preserves a good list and makes provider failures retryable only for the affected bot', async () => {
  vi.useFakeTimers();
  const { crawlerSourceDenial, isVerifiedGooglebot } = await import('@cuberoot/shared/googlebot');
  const fetcher = vi.fn().mockResolvedValueOnce(Response.json({ prefixes: [{ ipv4Prefix: '192.0.2.0/24' }] }))
    .mockRejectedValue(new Error('offline'));
  vi.stubGlobal('fetch', fetcher);
  expect(await Promise.all([1, 2].map(() => crawlerSourceDenial('GPTBot', '192.0.2.6')))).toEqual([undefined, undefined]);
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(await isVerifiedGooglebot('GPTBot', '192.0.2.6')).toBe(false);
  await vi.advanceTimersByTimeAsync(3_601_000);
  expect(await crawlerSourceDenial('GPTBot', '192.0.2.6')).toBeUndefined();
  expect(await crawlerSourceDenial('GPTBot', '203.0.113.9')).toBe(403);
  await vi.advanceTimersByTimeAsync(24 * 3_600_000);
  expect(await crawlerSourceDenial('GPTBot', '192.0.2.6')).toBe(503);
  expect(await crawlerSourceDenial('Mozilla/5.0 Firefox/130', '192.0.2.6')).toBeUndefined();
  expect(fetcher).toHaveBeenCalledTimes(3);
});

it('groups anonymous task labels without trusting suffixes, cookies or an invalid proof', async () => {
  vi.stubEnv('VERCEL', '1');
  vi.stubEnv('VERCEL_ENV', 'production');
  vi.stubEnv('COMPETITION_ACCESS_SECRET', 'isolated-traffic-test-key'.repeat(2));
  vi.stubEnv('CUBEROOT_AUTOMATION_MODE', 'enforce');
  vi.stubEnv('CUBEROOT_AUTOMATION_KEYS', JSON.stringify({ 'recon-to-timer': '29'.repeat(32) }));
  const { automationHeaders, AUTOMATION_HEADER } = await import('@cuberoot/shared/site-automation');
  const { proxy } = await import('@/proxy');
  const url = 'https://cuberoot.me/v1/recon/321?lang=zh';
  const send = (headers: Record<string, string>) => proxy(new NextRequest(url, {
    headers: { 'x-vercel-forwarded-for': '192.0.2.21', ...headers },
  }));
  const fetcher = vi.fn(async (_url: string, _init: RequestInit) =>
    new Response(null, { status: 429, headers: { 'x-cuberoot-crawl': 'wave', 'retry-after': '42' } }));
  vi.stubGlobal('fetch', fetcher);
  const signed = automationHeaders('recon-to-timer', url);
  const ok = await send(signed);
  expect(ok.status).toBe(200);
  expect(ok.headers.get('x-middleware-request-' + AUTOMATION_HEADER)).toBeNull();
  expect(fetcher).not.toHaveBeenCalled();
  for (const headers of [signed, { 'User-Agent': 'CubeRoot/1.0' },
    { 'User-Agent': 'CubeRoot/1.0 (some-job)', [AUTOMATION_HEADER]: 'invalid' },
    { ...automationHeaders('recon-to-timer', url), cookie: 'visitor=1' }]) {
    expect((await send(headers)).status).toBe(429);
    const upstream = new Headers(fetcher.mock.calls.at(-1)![1].headers);
    expect(upstream.get(WALK_SAMPLE_HEADER)).toBe('Automation|1|192.0.2.21|recon:321');
    expect(upstream.has(AUTOMATION_HEADER)).toBe(false);
  }
  vi.stubEnv('CUBEROOT_AUTOMATION_MODE', 'observe');
  expect((await send({ 'User-Agent': 'CubeRoot/1.0' })).status).toBe(200);
  expect(fetcher).toHaveBeenCalledTimes(4);
});
