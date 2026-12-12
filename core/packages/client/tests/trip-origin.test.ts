import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { tripOrigin } from '@/lib/trip-origin';

const request = vi.fn();
const signal = new AbortController().signal;
beforeEach(() => {
  request.mockReset();
  vi.stubGlobal('fetch', request);
});
afterEach(() => vi.unstubAllGlobals());

it('uses the saved municipality even with a district or no district, without IP lookup', async () => {
  const location = { countryIso2: 'CN', regionCode: 'SH', cityName: 'Xuhui' };
  expect(await tripOrigin(location, true, signal)).toBe('上海');
  expect(await tripOrigin({ ...location, cityName: null }, false, signal)).toBe('Shanghai');
  expect(request).not.toHaveBeenCalled();
});

it('uses the same province-specific Chinese names as settings and never replaces a saved city with IP', async () => {
  const regions = readFileSync(new URL('../public/account-locations/CN.json', import.meta.url), 'utf8');
  request.mockImplementation(async () => new Response(regions));
  const location = { countryIso2: 'CN', regionCode: 'ZJ', cityName: 'Taizhou' };
  expect(await tripOrigin(location, true, signal)).toBe('台州');
  expect(await tripOrigin({ ...location, regionCode: 'JS' }, true, signal)).toBe('泰州');
  request.mockRejectedValueOnce(new Error('offline'));
  expect(await tripOrigin({ ...location, cityName: 'Hangzhou' }, true, signal)).toBe('杭州');
  expect(request.mock.calls.every(([url]) => url.startsWith('/account-locations/CN.json'))).toBe(true);
});

it('tries IP only for an absent city, including province-only profiles, and does not keep a previous result', async () => {
  request.mockResolvedValueOnce(Response.json({ city: { en: 'Shanghai', zh: null } }))
    .mockResolvedValueOnce(Response.json({ city: { en: 'Hangzhou', zh: '杭州市' } }))
    .mockResolvedValueOnce(Response.json({ city: null }))
    .mockRejectedValueOnce(new Error('offline'));
  expect(await tripOrigin({ countryIso2: 'CN', regionCode: 'ZJ', cityName: null }, true, signal)).toBe('上海');
  expect(request).toHaveBeenCalledWith(expect.stringMatching(/\/v1\/geo\/city$/), { cache: 'no-store', signal });
  expect(await tripOrigin(null, true, signal)).toBe('杭州');
  expect(await tripOrigin(null, true, signal)).toBe('');
  expect(await tripOrigin(null, true, signal)).toBe('');
});
