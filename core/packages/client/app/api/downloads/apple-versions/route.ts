import { APPLE_STORE_ID as storeId, appleStoreUrl, type ApplePlatform } from '@cuberoot/shared/apple-release';

const versionNumber = /^\d+(?:\.\d+){0,2}$/;

async function readVersion(platform: ApplePlatform, country: string): Promise<string | null> {
  // Lookup returns the iOS listing even for the unified app's Mac ID. The Mac
  // storefront's version history is scoped to the platform actually displayed.
  const url = platform === 'macos' ? appleStoreUrl(country, platform) + '&l=en-GB'
    : `https://itunes.apple.com/lookup?id=${storeId}&country=${country}`;
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(6000) });
  if (!response.ok) return null;
  if (platform === 'ios') {
    const { results } = await response.json();
    const item = Array.isArray(results) && results.find(app =>
      String(app?.trackId) === storeId && app.kind === 'software' && app.bundleId === 'me.cuberoot.app'
      && typeof app.trackViewUrl === 'string' && app.trackViewUrl.startsWith(`https://apps.apple.com/${country}/`));
    return typeof item?.version === 'string' && versionNumber.test(item.version) ? item.version : null;
  }

  const html = await response.text();
  const data = html.match(/<script\b[^>]*\bid=["']serialized-server-data["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!data) return null;
  const pages = JSON.parse(data[1]).data;
  if (!Array.isArray(pages)) return null;
  const page = pages.find(page => page?.intent?.platform === 'mac' && page.intent.storefront === country && String(page.intent.id) === storeId);
  const subtitle = page?.data?.shelfMapping?.mostRecentVersion?.items?.[0]?.primarySubtitle;
  return typeof subtitle === 'string' ? /^(?:版本|Version)\s+(\d+(?:\.\d+){0,2})$/i.exec(subtitle)?.[1] ?? null : null;
}

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  if (query.has('platform') || query.has('country')) {
    const platform = query.get('platform'), country = query.get('country');
    if ((platform !== 'ios' && platform !== 'macos') || !country || !/^[a-z]{2}$/.test(country)) {
      return Response.json({ error: 'Invalid storefront' }, { status: 400 });
    }
    const version = await readVersion(platform, country).catch(() => null);
    return Response.json({ platform, country, version }, { headers: {
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': version ? 'public, max-age=300, s-maxage=3600' : 'no-store',
    } });
  }
  const [ios, macos] = await Promise.all([
    readVersion('ios', 'cn').catch(() => null),
    readVersion('macos', 'cn').catch(() => null),
  ]);
  return Response.json({ ios, macos }, { headers: {
    'Cache-Control': ios && macos ? 'public, max-age=300, s-maxage=3600' : 'no-store',
  } });
}
