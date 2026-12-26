import { App } from '@capacitor/app';
import { AppLauncher } from '@capacitor/app-launcher';
import { Capacitor } from '@capacitor/core';
import { UURemoteClient } from '@cuberoot/app-ui';
import { addAppUrlOpenListener, getAppLaunchUrl } from './native/app-url-open';
import { nativeMobileSecureStorage } from './native/secure-storage';

export const uuRemote = Capacitor.isNativePlatform() ? new UURemoteClient({
  storage: nativeMobileSecureStorage,
  // Android's resolveActivity query can return false even when startActivity works.
  // AppLauncher.openUrl attempts ACTION_VIEW and reports failure without a query gate.
  // https://developer.android.com/training/package-visibility/use-cases#open-urls
  canOpen: Capacitor.getPlatform() === 'android' ? undefined
    : async () => (await AppLauncher.canOpenUrl({ url: 'uuremote://external' })).value,
  open: async url => (await AppLauncher.openUrl({ url })).completed,
  appId: async () => (await App.getInfo()).id,
  nonce: () => crypto.randomUUID(),
  now: () => Date.now(),
}) : undefined;

let started: Promise<void> | undefined;
/** Register before reading the launch URL; the controller serializes and deduplicates both. */
export function initializeUURemote(): Promise<void> {
  if (!uuRemote) return Promise.resolve();
  return started ??= (async () => {
    await addAppUrlOpenListener('uu-remote', url => { void uuRemote.handleUrl(url); });
    await uuRemote.initialize();
    const launch = await getAppLaunchUrl();
    if (launch) await uuRemote.handleUrl(launch);
  })();
}
