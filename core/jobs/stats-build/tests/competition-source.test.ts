import { afterEach, expect, it, vi } from 'vitest';
import { AUTOMATION_HEADER, verifyAutomationRead } from '@cuberoot/shared/site-automation';
import { fetchCompetitionSource } from '../src/competition-source';

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

it('signs each proxy read and retry, preserves cache validators and isolates third-party requests', async () => {
  vi.stubEnv('WCA_PROXY_SECRET', 'local-proxy-test');
  vi.stubEnv('CUBEROOT_AUTOMATION_KEYS', JSON.stringify({ 'wca-upcoming': 'c2'.repeat(32), 'wca-names': 'f1'.repeat(32) }));
  const fetcher = vi.fn(async (_url: string, _init: RequestInit) => new Response(null, { status: 304 }));
  vi.stubGlobal('fetch', fetcher);
  const signal = new AbortController().signal;
  const seen = new Set<string>();
  for (const item of ['competition_index?page=2', 'competitions/Test/wcif/public', 'competitions/Test']) {
    const url = 'https://api.cuberoot.me/v1/wca-proxy/api/v0/' + item;
    for (const task of ['wca-upcoming', 'wca-upcoming', 'wca-names'] as const) {
      await fetchCompetitionSource(task, url, signal, { 'If-None-Match': 'etag' });
      const init = fetcher.mock.calls.at(-1)![1];
      const headers = new Headers(init.headers);
      const proof = headers.get(AUTOMATION_HEADER)!;
      expect(init.redirect).toBe('error');
      expect(headers.get('if-none-match')).toBe('etag');
      expect(headers.get('x-proxy-secret')).toBe('local-proxy-test');
      expect(verifyAutomationRead(headers.get('user-agent')!, 'GET', url, proof)).toBe('verified');
      expect(seen.has(proof)).toBe(false);
      seen.add(proof);
    }
  }
  for (const host of ['www.worldcubeassociation.org', 'cubing.com', 'api.cuberoot.me.example.org']) {
    await fetchCompetitionSource('wca-upcoming', 'https://' + host + '/v1/wca-proxy/api/v0/competitions', signal);
    const headers = new Headers(fetcher.mock.calls.at(-1)![1].headers);
    expect(headers.has(AUTOMATION_HEADER)).toBe(false);
    expect(headers.has('x-proxy-secret')).toBe(false);
  }
});
