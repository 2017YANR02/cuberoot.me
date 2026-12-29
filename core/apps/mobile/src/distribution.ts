import { Capacitor, registerPlugin } from '@capacitor/core';

import { GOOGLE_PLAY_APP_URL } from '@cuberoot/shared/android-release';

const nativeDistribution = registerPlugin<{
  get(): Promise<{ channel: string }>;
  checkPlayUpdate(): Promise<{ versionCode?: number }>;
}>('Distribution');
let distribution: 'play' | 'direct' | 'huawei' = 'play';

export async function initializeDistribution(): Promise<void> {
  if (Capacitor.getPlatform() !== 'android') return;
  // Fail closed for older shells or a broken bridge: never expose external checkout.
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    const result = await Promise.race([
      nativeDistribution.get(),
      new Promise<never>((_, reject) => { timeout = setTimeout(() => reject(new Error('distribution unavailable')), 5_000); }),
    ]);
    distribution = result.channel === 'direct' || result.channel === 'huawei' ? result.channel : 'play';
  } catch { distribution = 'play'; }
  finally { clearTimeout(timeout); }
}

export async function checkGooglePlayUpdate() {
  if (!usesGooglePayments()) return null;
  const { versionCode } = await nativeDistribution.checkPlayUpdate();
  return versionCode === undefined ? null : { versionCode, versionName: '', url: GOOGLE_PLAY_APP_URL };
}

const isMainlandAndroid = () => Capacitor.getPlatform() === 'android' && (distribution === 'direct' || distribution === 'huawei');
export const usesDirectPayments = isMainlandAndroid;
export const getAppIcpFilingNumber = () =>
  Capacitor.getPlatform() === 'ios' || isMainlandAndroid() ? '沪ICP备2025130431号-2A' : undefined;
export const usesGooglePayments = () => Capacitor.getPlatform() === 'android' && distribution === 'play';
// AppGallery manages updates for its separate package. Never offer the direct APK.
export const usesAppGalleryUpdates = () => Capacitor.getPlatform() === 'android' && distribution === 'huawei';
