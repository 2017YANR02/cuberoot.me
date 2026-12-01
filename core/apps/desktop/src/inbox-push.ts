import { getIdentifier } from '@tauri-apps/api/app';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { getCurrent, onOpenUrl } from '@tauri-apps/plugin-deep-link';
import type { InstalledAppHost } from '@cuberoot/app-ui';
import { createInstalledInboxPush, useInboxPushAuth, type PushStatus } from '@cuberoot/app-ui/inbox-push';
import { parseNotificationOpen, parseNotificationOpenUrl } from '@cuberoot/shared/notification-push';

type Storage = Parameters<typeof createInstalledInboxPush>[0]['storage'];

export function withDesktopInboxPush(host: InstalledAppHost, storage: Storage): InstalledAppHost {
  const request = (action: string) => invoke<PushStatus>('desktop_push', { action });
  const push = createInstalledInboxPush({ storage, appId: getIdentifier,
    start: () => request('start'), status: () => request('status'), stop: () => request('stop') });
  return {
    ...host,
    useAuth(language) { return useInboxPushAuth(host.useAuth(language), push); },
    async addNotificationOpenListener(listener) {
      const receive = (urls: string[]) => {
        for (const url of urls) {
          const value = parseNotificationOpenUrl(url);
          if (value) listener(value);
        }
      };
      const takePending = async () => {
        const value = parseNotificationOpen(await invoke('pending_push_open'));
        if (value) listener(value);
      };
      const subscriptions: (() => void)[] = [];
      try {
        if (navigator.userAgent.includes('Windows')) {
          subscriptions.push(await onOpenUrl(receive));
          receive(await getCurrent() ?? []);
        } else {
          subscriptions.push(await listen('desktop-push-open', () => void takePending().catch(() => {}), { target: 'main' }));
          await takePending();
        }
      } catch (error) {
        subscriptions.forEach(remove => remove());
        throw error;
      }
      return { async remove() { subscriptions.forEach(remove => remove()); } };
    },
  };
}
