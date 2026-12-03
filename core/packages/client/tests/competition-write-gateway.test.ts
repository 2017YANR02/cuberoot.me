import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  COMPETITION_WRITE_GATEWAY, COMPETITION_WRITE_HEADER, isCompetitionWritePath, verifyCompetitionWrite,
} from '@cuberoot/shared/competition-write';
import { POST } from '@/app/api/competition-write/[...path]/route';
import { POST as establishWebSession } from '@/app/api/web-session/route';
import { competitionApiUrl } from '@/lib/api-base';
import { sessionFetch } from '@/lib/session-fetch';
import { writeSessionCookies } from '@/lib/web-session-server';

vi.mock('@/lib/web-session', () => ({ getWebAccessToken: async () => 'short-access-token' }));

const origin = 'https://www.cuberoot.me';
const generation = '00000000-0000-4000-8000-000000000001';
const registration = '00000000-0000-4000-8000-000000000002';
const path = `/v1/platform/competitions/registrations/${registration}/self-attempts/1/complete`;
const key = 'a9'.repeat(32);
const session = { token: 'test-durable-session', generation };
const idempotencyKey = 'competition-signature-test';

function request(target = path, headers: Record<string, string> = {}, body: object = { centiseconds: 836, penalty: 'none' }) {
  return new Request(`${origin}${COMPETITION_WRITE_GATEWAY}${target}`, { method: 'POST', headers: {
    Origin: origin, 'Content-Type': 'application/json', 'X-Web-Session': generation, 'Idempotency-Key': idempotencyKey,
    ...headers,
  }, body: JSON.stringify(body) });
}

function officialCookie(): string {
  const headers = new Headers();
  writeSessionCookies(request(), headers, session, Date.now() + 60_000);
  return headers.getSetCookie()[0].split(';', 1)[0];
}

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe('formal competition gateway', () => {
  it('checks the approved operation, exact origin, and a sealed official session', async () => {
    vi.stubEnv('COMPETITION_WRITE_SIGNING_KEY', key);
    const cookie = officialCookie();
    const fetcher = vi.fn().mockResolvedValue(Response.json({ ok: true }));
    vi.stubGlobal('fetch', fetcher);
    expect((await POST(request(path, { Origin: 'http://localhost:3000', Cookie: cookie }))).status).toBe(403);
    expect((await POST(request('/v1/platform/orders', { Cookie: cookie }))).status).toBe(404);
    expect((await POST(request(path, { Cookie: cookie, Authorization: 'Bearer copied-login-token' }))).status).toBe(401);
    expect((await POST(request(path, { Cookie: cookie, 'X-Web-Session': 'other' }))).status).toBe(401);
    const forged = `__Host-cuberoot-web-session=${encodeURIComponent(JSON.stringify(session))}`;
    expect((await POST(request(path, { Cookie: forged }))).status).toBe(401);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('signs only the server-authenticated operation, preserving its query, body and retry key', async () => {
    vi.stubEnv('COMPETITION_WRITE_SIGNING_KEY', key);
    const input = request(path + '?v=2', { Cookie: officialCookie(), 'X-CubeRoot-Competition-Write': 'untrusted' });
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ recorded: true }, { headers: { 'Idempotency-Replayed': 'true' } }));
    vi.stubGlobal('fetch', fetcher);
    const response = await POST(input);
    expect(response.status).toBe(200);
    const [url, options] = fetcher.mock.calls[0];
    expect(String(url)).toMatch(/\/v1\/platform\/competitions\/.+\?v=2$/);
    const headers = new Headers(options?.headers);
    expect(headers.get('Cookie')).toBeNull();
    expect(headers.get('Authorization')).toBe('Bearer ' + session.token);
    expect(headers.get('Idempotency-Key')).toBe(idempotencyKey);
    expect(await verifyCompetitionWrite(key, {
      method: 'POST', pathAndQuery: path + '?v=2', bearer: session.token, idempotencyKey,
      body: JSON.stringify({ centiseconds: 836, penalty: 'none' }),
    }, headers.get(COMPETITION_WRITE_HEADER)!)).toBe(true);
    expect(response.headers.get('Idempotency-Replayed')).toBe('true');
  });

  it('keeps the official seal off development hosts and ordinary public requests off the gateway', () => {
    vi.stubEnv('COMPETITION_WRITE_SIGNING_KEY', key);
    const headers = new Headers();
    writeSessionCookies(new Request('http://localhost:3000/api/web-session'), headers, session, Date.now() + 60_000);
    expect(decodeURIComponent(headers.getSetCookie()[0])).not.toContain('competitionSeal');
    vi.stubEnv('NODE_ENV', 'production');
    expect(competitionApiUrl(path, 'POST')).toBe(COMPETITION_WRITE_GATEWAY + path);
    expect(competitionApiUrl('/v1/platform/orders', 'POST')).not.toContain(COMPETITION_WRITE_GATEWAY);
    expect(competitionApiUrl('/v1/platform/competitions', 'GET')).not.toContain(COMPETITION_WRITE_GATEWAY);
    expect(isCompetitionWritePath('/v1/competitions/weekly/2026-W49/sync-location')).toBe(false);
    vi.stubEnv('NODE_ENV', 'development');
    expect(competitionApiUrl(path, 'POST')).not.toContain(COMPETITION_WRITE_GATEWAY);
  });

  it('uses the same-origin session bridge without forwarding the browser Bearer token', async () => {
    const browser = { location: { origin, href: origin + '/competitions/current' }, parent: null as object | null };
    browser.parent = browser;
    vi.stubGlobal('window', browser);
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ recorded: true }));
    vi.stubGlobal('fetch', fetcher);
    await sessionFetch(COMPETITION_WRITE_GATEWAY + path, {
      method: 'POST', headers: { Authorization: 'Bearer web-session:' + generation, 'Idempotency-Key': idempotencyKey }, body: '{}',
    });
    const [target, init] = fetcher.mock.calls[0];
    expect(target).toBe(COMPETITION_WRITE_GATEWAY + path);
    expect(init?.credentials).toBe('same-origin');
    const headers = new Headers(init?.headers);
    expect(headers.get('Authorization')).toBeNull();
    expect(headers.get('X-Web-Session')).toBe(generation);
    expect(headers.get('Idempotency-Key')).toBe(idempotencyKey);
  });

  it('issues the sealed cookie after the existing login verification', async () => {
    vi.stubEnv('COMPETITION_WRITE_SIGNING_KEY', key);
    const fetcher = vi.fn().mockResolvedValue(Response.json({
      token: `header.${Buffer.from(JSON.stringify({ uid: 1, browserAccess: true })).toString('base64url')}.signature`,
      sessionExpiresAt: Date.now() + 60_000,
      user: { uid: 1, wcaId: null, name: 'Entrant', avatar: '', avatarSource: 'auto', avatarPreset: null, isAdmin: false },
    }));
    vi.stubGlobal('fetch', fetcher);
    const response = await establishWebSession(new Request(`${origin}/api/web-session`, {
      method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(session),
    }));
    expect(response.status).toBe(200);
    expect(decodeURIComponent(response.headers.getSetCookie()[0])).toContain('"competitionSeal"');
    expect(await response.text()).not.toContain(session.token);
  });
});
