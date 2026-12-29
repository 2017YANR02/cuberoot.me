import { isAppleStoreUrl } from '@cuberoot/shared/apple-release';
import { GOOGLE_PLAY_APP_URL } from '@cuberoot/shared/android-release';
import { Capacitor } from '@capacitor/core';
import { AppLauncher } from '@capacitor/app-launcher';
import { Browser } from '@capacitor/browser';
import { hotelAppUrl, isMobileEmbedExternalHref, RAILWAY_APP_FRAGMENT, RAILWAY_SEARCH_URL } from '@cuberoot/shared/mobile-embed';

// The embedded page forwards HTTPS links before the address menu's click handler runs.
// Only translate known search endpoints and rebuild the scheme from the address alone.
function iosMapUrl(url: URL): string | undefined {
  switch (url.origin + url.pathname) {
    case 'https://uri.amap.com/search': {
      const name = url.searchParams.get('keyword');
      if (name) return 'iosamap://poi?sourceApplication=cuberoot&name=' + encodeURIComponent(name) + '&dev=0';
      break;
    }
    case 'https://api.map.baidu.com/geocoder': {
      const address = url.searchParams.get('address');
      if (address) return 'baidumap://map/geocoder?address=' + encodeURIComponent(address) + '&src=ios.cuberoot.web';
      break;
    }
    case 'https://www.google.com/maps/search/': {
      const query = url.searchParams.get('query');
      if (query) return 'comgooglemaps://?q=' + encodeURIComponent(query);
      break;
    }
  }
}

export async function openNativeExternal(href: string): Promise<void> {
  if (!isMobileEmbedExternalHref(href)) throw new Error('Unsupported external URL');
  const url = new URL(href);
  if (url.origin + url.pathname === RAILWAY_SEARCH_URL && !url.username && !url.password
    && url.hash === RAILWAY_APP_FRAGMENT) {
    // 12306 only exposes station/date prefill on the web. Launch the app
    // solely on explicit request, with a fixed target and no forwarded data.
    url.hash = '';
    const platform = Capacitor.getPlatform();
    const target = platform === 'ios' ? 'cn.12306://' : platform === 'android' ? 'com.MobileTicket' : null;
    if (target) {
      const result = await AppLauncher.openUrl({ url: target }).catch(() => null);
      if (result?.completed) return;
    }
  }
  const hotel = hotelAppUrl(url, Capacitor.getPlatform());
  if (hotel) {
    const result = await AppLauncher.openUrl({ url: hotel }).catch(() => null);
    if (result?.completed) return;
  } else if (Capacitor.getPlatform() === 'ios') {
    const target = isAppleStoreUrl(href, 'ios') ? href.replace('https:', 'itms-apps:') : iosMapUrl(url);
    if (target) {
      const result = await AppLauncher.openUrl({ url: target }).catch(() => null);
      if (result?.completed) return;
    }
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
  const themeColor = typeof document !== 'undefined'
    ? document.head?.querySelector<HTMLMetaElement>('meta[name="theme-color"][data-app-theme]')?.content?.trim()
    : undefined;
  const toolbarColor = themeColor && /^#[0-9a-f]{6}$/i.test(themeColor) ? themeColor : undefined;
  await Browser.open(toolbarColor ? { url: url.href, toolbarColor } : { url: url.href });
}
