/** @module Official distribution links. Enable APK only after signing and hosting checks. */
import { apiUrl } from './api-base';
import { GOOGLE_PLAY_APP_URL } from '@cuberoot/shared/android-release';

// Last published portable build of the frame-count fork. The website owns its stable download entry.
export const FRAME_COUNT_WINDOWS_ZIP = 'https://github.com/2017YANR02/lossless-cut-framecount/releases/download/v3.68.1-frame-count.2/LosslessCut-frame-count-win-x64.zip';
export const FRAME_COUNT_MAC_DMG = process.env.NEXT_PUBLIC_FRAME_COUNT_MAC_DMG_URL
  || (process.env.NODE_ENV === 'development' ? '/downloads/frame-count/LosslessCut-frame-count-3.68.1-mac-arm64.dmg' : null);
export const IOS_APP_STORE_URL = 'https://apps.apple.com/cn/app/cuberoot/id6816632957';
export const MAC_APP_STORE_WEB_URL = 'https://apps.apple.com/cn/app/cuberoot/id6816632957?platform=mac';
export const MAC_APP_STORE_NATIVE_URL = 'macappstore://apps.apple.com/app/id6816632957?mt=12';
export const GOOGLE_PLAY_URL = GOOGLE_PLAY_APP_URL;
export const ANDROID_APK_URL: string | null = 'https://static.cuberoot.me/downloads/android/latest.apk';

/** Best-effort click counts; the ordinary link remains independent of this request. */
export function trackDownload(channel: 'play' | 'apk' | 'windows-installer' | 'windows-portable', language: 'en' | 'zh'): void {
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
