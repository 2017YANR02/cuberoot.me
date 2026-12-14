import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { apiCors, isPublicReadApiPath } from '../src/api_cors.js';

const app = new Hono()
  .use('*', apiCors)
  .get('/v1/alg/sets', c => c.json([]))
  .get('/v1/alg/sets/:puzzle/:set', c => c.json({ ok: true }))
  .get('/v1/recon/:id', c => c.json({ ok: true }))
  .get('/v1/recon/favorites', c => c.json({ ok: true }))
  .get('/v1/drive/files', c => c.json({ ok: true }));

const EXTERNAL = 'https://third-party.example';
const SITE = 'https://www.cuberoot.me';

describe('apiCors public developer allowlist', () => {
  it('allows credential-less cross-origin GET and GET preflight on curated public endpoints', async () => {
    const getRes = await app.request('/v1/alg/sets', { headers: { origin: EXTERNAL } });
    expect(getRes.status).toBe(200);
    expect(getRes.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(getRes.headers.has('Access-Control-Allow-Credentials')).toBe(false);

    const optRes = await app.request('/v1/alg/sets/3x3/pll', {
      method: 'OPTIONS',
      headers: { origin: EXTERNAL, 'Access-Control-Request-Method': 'GET' },
    });
    expect(optRes.headers.get('Access-Control-Allow-Origin')).toBe('*');
  });

  it('keeps site origins on credentialed siteCors for public endpoints', async () => {
    const res = await app.request('/v1/alg/sets', { headers: { origin: SITE } });
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe(SITE);
    expect(res.headers.get('Access-Control-Allow-Credentials')).toBe('true');
  });

  it('rejects write preflights, auth preflights, and private routes from external origins', async () => {
    const writePreflight = await app.request('/v1/alg/sets', {
      method: 'OPTIONS',
      headers: { origin: EXTERNAL, 'Access-Control-Request-Method': 'POST' },
    });
    expect(writePreflight.headers.has('Access-Control-Allow-Origin')).toBe(false);

    const authPreflight = await app.request('/v1/alg/sets', {
      method: 'OPTIONS',
      headers: {
        origin: EXTERNAL,
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'Authorization',
      },
    });
    expect(authPreflight.headers.has('Access-Control-Allow-Origin')).toBe(false);

    const privateRes = await app.request('/v1/drive/files', { headers: { origin: EXTERNAL } });
    expect(privateRes.headers.has('Access-Control-Allow-Origin')).toBe(false);

    const reconFavRes = await app.request('/v1/recon/favorites', { headers: { origin: EXTERNAL } });
    expect(reconFavRes.headers.has('Access-Control-Allow-Origin')).toBe(false);
    expect(isPublicReadApiPath('/v1/recon/favorites')).toBe(false);
    expect(isPublicReadApiPath('/v1/recon/1234')).toBe(true);

    const publicPostPreflight = await app.request('/v1/recon/analyze', {
      method: 'OPTIONS',
      headers: { origin: EXTERNAL, 'Access-Control-Request-Method': 'POST' },
    });
    expect(publicPostPreflight.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(publicPostPreflight.headers.has('Access-Control-Allow-Credentials')).toBe(false);
  });
});
