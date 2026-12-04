import { afterEach, expect, it, vi } from 'vitest';
import { checkAppleStoreUpdate } from '@cuberoot/shared/apple-release';
import { GET } from '../app/api/downloads/apple-versions/route';

afterEach(() => vi.unstubAllGlobals());

it.each([
  ['1.10', 'ios', 'us', true],
  ['1.2.0', 'ios', 'us', false],
  ['1.1.9', 'ios', 'us', false],
  ['2.0', 'macos', 'us', false],
  ['2.0', 'ios', 'cn', false],
  [null, 'ios', 'us', false],
] as const)('checks published %s for %s/%s against installed iOS 1.2', async (version, platform, country, newer) => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ platform, country, version })));
  const result = await checkAppleStoreUpdate('ios', { country: 'US', version: '1.2' });
  expect(result).toEqual(newer ? { versionName: version, url: 'https://apps.apple.com/us/app/cuberoot/id6816632957' } : null);
});

it.each(['ios', 'mac', 'ipad'])('extracts only the matching Mac storefront from product data for %s', async platform => {
  const page = (storefront: string, pagePlatform: string, version: string) => ({
    intent: { platform: pagePlatform, storefront, id: '6816632957' },
    data: { shelfMapping: { mostRecentVersion: { items: [{ primarySubtitle: 'Version ' + version }] } } },
  });
  const data = [page('us', 'mac', '9.9'), page('cn', platform, '0.1.4')];
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<script id="serialized-server-data">' + JSON.stringify({ data }) + '</script>')));
  const result = await GET(new Request('https://cuberoot.me/api/downloads/apple-versions?country=cn&platform=macos'));
  expect(await result.json()).toEqual({ country: 'cn', platform: 'macos', version: platform === 'mac' ? '0.1.4' : null });
  expect(result.headers.get('Access-Control-Allow-Origin')).toBe('*');
});
