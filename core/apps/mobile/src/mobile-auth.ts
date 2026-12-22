import { App as CapacitorApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { InstalledAuthClient } from '@cuberoot/app-ui';

import { nativeAuthPlugin } from './native/native-auth';
import { nativeMobileSecureStorage } from './native/secure-storage';

export const nativeMobileAuth: InstalledAuthClient = new InstalledAuthClient({
  storage: nativeMobileSecureStorage,
  fetcher: fetch,
  now: () => Date.now(),
  randomBytes(length) {
    return crypto.getRandomValues(new Uint8Array(length));
  },
  async digestSha256(value) {
    const buffer = new ArrayBuffer(value.byteLength);
    new Uint8Array(buffer).set(value);
    return new Uint8Array(await crypto.subtle.digest('SHA-256', buffer));
  },
  async getAppId() {
    if (!Capacitor.isNativePlatform()) throw new Error('native login unavailable');
    return (await CapacitorApp.getInfo()).id;
  },
  async openBrowser(url) {
    if (Capacitor.getPlatform() === 'ios' && nativeAuthPlugin) {
      const result = await nativeAuthPlugin.openAuthSession({ url }).catch((error: { code?: string }) => {
        if (error.code === 'UNIMPLEMENTED' || error.code === 'UNAVAILABLE') return null;
        throw error;
      });
      if (result) {
        if ('url' in result) await nativeMobileAuth.finish(result.url);
        return;
      }
    }
    await Browser.open({ url });
  },
  async closeBrowser() {
    await Browser.close();
  },
});
