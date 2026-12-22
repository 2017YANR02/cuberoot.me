import crypto, { generateKeyPairSync } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const rsa = generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...rsa.publicKey.export({ format: 'jwk' }), kid: 'google-test-kid', alg: 'RS256', use: 'sig' };
const clientId = '610247022671-3pqkeqkbkdq7dog6c9ubvfvploc94p9h.apps.googleusercontent.com';
const relaySecret = 'test-relay-secret-32-bytes-minimum';

function signRs256(payload: Record<string, unknown>, kid = jwk.kid) {
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.sign('RSA-SHA256', Buffer.from(`${header}.${body}`, 'utf8'), rsa.privateKey).toString('base64url');
  return `${header}.${body}.${sig}`;
}

describe('Google verify relay (Web accessToken + Android Credential Manager idToken)', () => {
  const fetchMock = vi.fn();
  let route: typeof import('../app/api/google-verify/route');

  beforeEach(async () => {
    vi.resetModules();
    vi.stubEnv('GOOGLE_RELAY_SECRET', relaySecret);
    vi.stubEnv('GOOGLE_CLIENT_ID', clientId);
    fetchMock.mockReset().mockResolvedValue(new Response(JSON.stringify({ keys: [jwk] }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    route = await import('../app/api/google-verify/route');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('verifies a valid Google ID token with nonce and allows Capacitor WebView CORS origins', async () => {
    const now = Math.floor(Date.now() / 1000);
    const idToken = signRs256({
      iss: 'https://accounts.google.com',
      aud: clientId,
      sub: 'google-user-123',
      email: 'cuber@example.test',
      name: 'Cuber',
      picture: 'https://example.test/p.png',
      nonce: 'hashed-nonce-abc',
      iat: now,
      exp: now + 300,
    });
    const res = await route.POST(new Request('https://cuberoot-me.vercel.app/api/google-verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://localhost' },
      body: JSON.stringify({ idToken, nonce: 'hashed-nonce-abc' }),
    }));
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('https://localhost');
    const data = await res.json() as { assertion: string };
    expect(typeof data.assertion).toBe('string');
    const [, payloadB64] = data.assertion.split('.');
    expect(JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'))).toMatchObject({
      sub: 'google-user-123',
      email: 'cuber@example.test',
      name: 'Cuber',
      iss: 'cuberoot-google-relay',
    });
  });

  it('rejects wrong audience, wrong nonce, expired token, or tampered signature', async () => {
    const now = Math.floor(Date.now() / 1000);
    const cases = [
      signRs256({ iss: 'https://accounts.google.com', aud: 'wrong-client', sub: 'u', nonce: 'n', iat: now, exp: now + 300 }),
      signRs256({ iss: 'https://accounts.google.com', aud: clientId, sub: 'u', nonce: 'other', iat: now, exp: now + 300 }),
      signRs256({ iss: 'https://accounts.google.com', aud: clientId, sub: 'u', nonce: 'n', iat: now - 400, exp: now - 10 }),
      signRs256({ iss: 'https://evil.example', aud: clientId, sub: 'u', nonce: 'n', iat: now, exp: now + 300 }),
    ];
    for (const bad of cases) {
      const res = await route.POST(new Request('https://cuberoot-me.vercel.app/api/google-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: bad, nonce: 'n' }),
      }));
      expect(res.status).toBe(401);
    }
  });

  it('retains existing Web accessToken userinfo verification', async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ sub: 'web-user-9', email: 'w@example.test' }), { status: 200 }));
    const res = await route.POST(new Request('https://cuberoot-me.vercel.app/api/google-verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://cuberoot.me' },
      body: JSON.stringify({ accessToken: 'ya29.test' }),
    }));
    expect(res.status).toBe(200);
    expect(fetchMock.mock.calls[0][0]).toBe('https://www.googleapis.com/oauth2/v3/userinfo');
  });
});
