import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { createInstalledInboxPush } from '@cuberoot/app-ui/inbox-push';
import { nativeMobileSecureStorage } from './secure-storage';
import { recordPushPlugin as plugin } from './record-push-plugin';

export const recordPush = ['android', 'ios'].includes(Capacitor.getPlatform()) ? createInstalledInboxPush({
  storage: nativeMobileSecureStorage,
  ...(Capacitor.getPlatform() === 'android'
    ? { authorize: async (explicit = false) => (await plugin.authorize({ explicit })).authorized }
    : {}),
  appId: async () => (await App.getInfo()).id,
  start: () => plugin.start(), status: () => plugin.status(), stop: () => plugin.stop(),
}) : null;
