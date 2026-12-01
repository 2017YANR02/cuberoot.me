import { IOS_APP_STORE_URL, MAC_APP_STORE_WEB_URL } from '@/lib/app-downloads';

const storeId = new URL(IOS_APP_STORE_URL).pathname.match(/id(\d+)$/)![1];
const versionNumber = /^\d+(?:\.\d+){0,2}$/;

async function readVersion(platform: 'iphone' | 'mac'): Promise<string | null> {
  // Lookup returns the iOS listing even for the unified app's Mac ID. The Mac
  // storefront's version history is scoped to the platform actually displayed.
  const url = platform === 'mac' ? MAC_APP_STORE_WEB_URL
    : `https://itunes.apple.com/lookup?id=${storeId}&country=cn`;
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(6000) });
  if (!response.ok) return null;
  if (platform === 'iphone') {
    const { results } = await response.json();
    const item = Array.isArray(results) && results.find(app =>
      String(app?.trackId) === storeId && app.kind === 'software');
    return typeof item?.version === 'string' && versionNumber.test(item.version) ? item.version : null;
  }

  const html = await response.text();
  const data = html.match(/<script\b[^>]*\bid=["']serialized-server-data["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!data) return null;
  const pages = JSON.parse(data[1]).data;
  if (!Array.isArray(pages)) return null;
  const page = pages.find(page => page?.intent?.platform === 'mac' && String(page.intent.id) === storeId);
  const subtitle = page?.data?.shelfMapping?.mostRecentVersion?.items?.[0]?.primarySubtitle;
  return typeof subtitle === 'string' ? /^(?:版本|Version)\s+(\d+(?:\.\d+){0,2})$/i.exec(subtitle)?.[1] ?? null : null;
}

export async function GET() {
  const [ios, macos] = await Promise.all([
    readVersion('iphone').catch(() => null),
    readVersion('mac').catch(() => null),
  ]);
  return Response.json({ ios, macos }, { headers: {
    'Cache-Control': ios && macos ? 'public, max-age=300, s-maxage=3600' : 'no-store',
  } });
}
