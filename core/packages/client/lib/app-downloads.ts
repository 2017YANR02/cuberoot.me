/** @module Official distribution links. Enable APK only after signing and hosting checks. */
import type { DownloadChannel } from '@cuberoot/shared/product-analytics';
import { appleStoreUrl, MAC_STORE_NATIVE_URL } from '@cuberoot/shared/apple-release';
import { apiUrl } from './api-base';
import { GOOGLE_PLAY_APP_URL } from '@cuberoot/shared/android-release';

// Last published portable build of the frame-count fork. The website owns its stable download entry.
export const FRAME_COUNT_WINDOWS_ZIP = 'https://github.com/2017YANR02/lossless-cut-framecount/releases/download/v3.68.1-frame-count.2/LosslessCut-frame-count-win-x64.zip';
export const FRAME_COUNT_MAC_DMG = process.env.NEXT_PUBLIC_FRAME_COUNT_MAC_DMG_URL
  || (process.env.NODE_ENV === 'development' ? '/downloads/frame-count/LosslessCut-frame-count-3.68.1-mac-arm64.dmg' : null);
export const IOS_APP_STORE_URL = appleStoreUrl('cn', 'ios');
export const MAC_APP_STORE_WEB_URL = appleStoreUrl('cn', 'macos');
export const MAC_APP_STORE_NATIVE_URL = MAC_STORE_NATIVE_URL;
export const GOOGLE_PLAY_URL = GOOGLE_PLAY_APP_URL;
export const ANDROID_APK_URL: string | null = 'https://static.cuberoot.me/downloads/android/latest.apk';

const macDownloadBase = 'https://static.cuberoot.me/downloads/macos/';
export type MacRelease = { version: string; url: string; size: number; format: 'DMG' | 'ZIP' };

export async function fetchMacRelease(signal: AbortSignal): Promise<MacRelease | null> {
  const options = { cache: 'no-store', credentials: 'omit', signal } as const;
  const preview = process.env.NODE_ENV === 'development'
    ? await fetch('/downloads/macos/latest.json', options).catch(() => null)
    : null;
  const response = preview?.ok ? preview : await fetch(macDownloadBase + 'latest.json', options);
  if (!response.ok) return null;
  const data = await response.json();
  if (data?.platform !== 'macos' || data.arch !== 'universal' || data.notarized !== true
    || typeof data.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(data.version)
    || !Number.isSafeInteger(data.size) || data.size <= 0
    || typeof data.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(data.sha256)) return null;
  const stem = `CubeRoot-${data.version}-universal`;
  const format = (['DMG', 'ZIP'] as const).find(ext => data.url === macDownloadBase + stem + '.' + ext.toLowerCase());
  if (!format) return null;
  const url = preview?.ok ? '/downloads/macos/' + stem + '.' + format.toLowerCase() : data.url;
  return { version: data.version, url, size: data.size, format };
}

/** Best-effort click counts; the ordinary link remains independent of this request. */
export function trackDownload(channel: DownloadChannel, language: 'en' | 'zh'): void {
  try {
    void fetch(apiUrl('/v1/downloads/events'), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ channel, language }),
      credentials: 'omit',
      keepalive: true,
    }).catch(() => { /* Offline or unavailable statistics must not block navigation. */ });
  } catch { /* A browser may reject the keepalive request synchronously. */ }
}
