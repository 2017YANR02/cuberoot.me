import { Capacitor } from '@capacitor/core';
import { handleAppleMembership, listenForAppleMembership } from '../apple-membership';
import { handleGoogleMembership, listenForGoogleMembership } from '../google-membership';
import { usesGooglePayments } from '../distribution';
import { App as CapacitorApp } from '@capacitor/app';
import { useEffect } from 'react';
import { useInboxPushAuth } from '@cuberoot/app-ui/inbox-push';
import {
  useInstalledAuth,
  type InstalledAuthPort,
  type SupportedLanguage,
} from '@cuberoot/app-ui';

import { nativeMobileAuth } from '../mobile-auth';
import { addAppUrlOpenListener, getAppLaunchUrl } from '../native/app-url-open';
import { recordPush } from '../native/record-push';

const mobileAuthPort: InstalledAuthPort = {
  client: nativeMobileAuth,
  async getLaunchUrls() {
    const launch = await getAppLaunchUrl();
    return launch ? [launch] : [];
  },
  listen: (listener) => addAppUrlOpenListener('auth', listener),
};

const onResume = (sync: () => void) => CapacitorApp.addListener('appStateChange', ({ isActive }) => { if (isActive) sync(); });

export function useMobileAuth(language: SupportedLanguage) {
  const auth = useInboxPushAuth(useInstalledAuth(language, mobileAuthPort), recordPush, onResume);
  const { accountReadError, refreshAccountSession, retryAccountRead } = auth;
  useEffect(() => {
    // The system browser, Settings, or another device may have changed the account.
    const refresh = accountReadError ? retryAccountRead : refreshAccountSession;
    const handle = onResume(() => { void refresh().catch(() => undefined); });
    return () => { void handle.then(listener => listener.remove()).catch(() => undefined); };
  }, [accountReadError, refreshAccountSession, retryAccountRead]);

  useEffect(() => {
    const session = auth.session;
    if (Capacitor.getPlatform() !== 'ios' || !session?.user.uid || auth.loading) return;
    const sync = () => { void handleAppleMembership({ type: 'cuberoot:mobile:apple-membership',
      action: 'sync', surface: 'account', expectedUid: session.user.uid!, requestId: crypto.randomUUID(),
    }, session).catch(() => undefined); };
    sync();
    const timer = window.setInterval(sync, 60_000);
    const active = CapacitorApp.addListener('appStateChange', ({ isActive }) => { if (isActive) sync(); });
    const updates = listenForAppleMembership(sync);
    return () => { window.clearInterval(timer); void active.then(h => h.remove()); void updates.then(h => h.remove()); };
  }, [auth.loading, auth.session]);
  useEffect(() => {
    const session = auth.session;
    if (!usesGooglePayments() || !session?.user.uid || auth.loading) return;
    let running = false;
    const sync = () => {
      if (running) return;
      running = true;
      void handleGoogleMembership({ type: 'cuberoot:mobile:google-membership', action: 'sync',
        surface: 'account', expectedUid: session.user.uid!, requestId: crypto.randomUUID(),
      }, session).catch(() => undefined).finally(() => { running = false; });
    };
    sync();
    const timer = window.setInterval(sync, 60_000);
    const active = CapacitorApp.addListener('appStateChange', ({ isActive }) => { if (isActive) sync(); });
    const updates = listenForGoogleMembership(sync);
    return () => { window.clearInterval(timer); void active.then(h => h.remove()); void updates.then(h => h.remove()); };
  }, [auth.loading, auth.session]);
  return auth;
}
