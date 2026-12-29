import { invoke, isTauri } from '@tauri-apps/api/core';
import { openUrl } from '@tauri-apps/plugin-opener';
import { isWebSessionTicket } from '@cuberoot/shared/auth/web-session';
import { isMobileEmbedExternalHref } from '@cuberoot/shared/mobile-embed';

export async function openDesktopExternal(href: string): Promise<void> {
  if (!isMobileEmbedExternalHref(href)) throw new Error('Unsupported external URL');
  const url = new URL(href);
  const linkPrefix = 'https://cuberoot.me/auth/callback#app_link=';
  // Bindings need the same system browser and return scheme as sign-in.
  if (isTauri() && url.href.startsWith(linkPrefix) && isWebSessionTicket(url.href.slice(linkPrefix.length))) {
    if (!await invoke<boolean>('open_auth_session', { url: url.href })) await openUrl(url.href);
    return;
  }
  if (url.protocol !== 'mailto:' && isTauri() && navigator.userAgent.includes('Macintosh')) {
    await invoke('open_web_link', { href: url.href });
    return;
  }
  await openUrl(url.href);
}
