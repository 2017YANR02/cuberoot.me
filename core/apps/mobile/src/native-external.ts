import { isAppleStoreUrl } from '@cuberoot/shared/apple-release';
import { GOOGLE_PLAY_APP_URL } from '@cuberoot/shared/android-release';
import { Capacitor } from '@capacitor/core';
import { AppLauncher } from '@capacitor/app-launcher';
import { Browser } from '@capacitor/browser';
import { isMobileEmbedExternalHref } from '@cuberoot/shared/mobile-embed';

export async function openNativeExternal(href: string): Promise<void> {
  if (!isMobileEmbedExternalHref(href)) throw new Error('Unsupported external URL');
  const url = new URL(href);
  if (Capacitor.getPlatform() === 'ios' && isAppleStoreUrl(href, 'ios')) {
    const store = await AppLauncher.openUrl({ url: href.replace('https:', 'itms-apps:') }).catch(() => null);
    if (store?.completed) return;
  }
  if (Capacitor.getPlatform() === 'android' && url.href === GOOGLE_PLAY_APP_URL) {
    const store = await AppLauncher.openUrl({ url: 'market://details?id=me.cuberoot.app' }).catch(() => null);
    if (store?.completed) return;
  }
  if (url.protocol === 'mailto:') {
    // Attempt the launch directly: Android package visibility can make a
    // canOpenUrl preflight fail even when a mail handler is installed.
    const result = await AppLauncher.openUrl({ url: url.href });
    if (!result.completed) {
      throw new Error('Could not open mail application');
    }
    return;
  }
  await Browser.open({ url: url.href });
}
