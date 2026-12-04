import { compareReleaseVersions } from '@cuberoot/shared/android-release';

export const APPLE_STORE_ID = '6816632957';
export const MAC_STORE_NATIVE_URL = `macappstore://apps.apple.com/app/id${APPLE_STORE_ID}?mt=12`;
export type ApplePlatform = 'ios' | 'macos';
export interface AppleInstallInfo { country?: string; version?: string }

export function appleStoreUrl(country: string, platform: ApplePlatform): string {
  return `https://apps.apple.com/${country}/app/cuberoot/id${APPLE_STORE_ID}${platform === 'macos' ? '?platform=mac' : ''}`;
}

export function isAppleStoreUrl(href: string, platform: ApplePlatform): boolean {
  const country = /^https:\/\/apps\.apple\.com\/([a-z]{2})\//.exec(href)?.[1];
  return !!country && href === appleStoreUrl(country, platform);
}

function normalize(version: unknown): string | null {
  if (typeof version !== 'string' || !/^\d+(?:\.\d+){0,2}$/.test(version)) return null;
  const parts = version.split('.');
  while (parts.length < 3) parts.push('0');
  return parts.join('.');
}

export async function checkAppleStoreUpdate(platform: ApplePlatform, installed: AppleInstallInfo | null) {
  const country = installed?.country?.toLowerCase();
  const current = normalize(installed?.version);
  if (!country || !/^[a-z]{2}$/.test(country) || !current) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(`https://cuberoot.me/api/downloads/apple-versions?platform=${platform}&country=${country}`, {
      credentials: 'omit', signal: controller.signal,
    });
    if (!response.ok) return null;
    const listing = await response.json();
    if (listing?.country !== country || listing?.platform !== platform) return null;
    const latest = normalize(listing.version);
    if (!latest || compareReleaseVersions(latest, current) <= 0) return null;
    return { versionName: listing.version as string, url: appleStoreUrl(country, platform) };
  } finally {
    clearTimeout(timeout);
  }
}
