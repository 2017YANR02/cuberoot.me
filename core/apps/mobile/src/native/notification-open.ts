import { App } from '@capacitor/app';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { parseNotificationOpen, parseNotificationOpenUrl, type NotificationOpen } from '@cuberoot/shared/notification-push';

import { addAppUrlOpenListener, getAppLaunchUrl } from './app-url-open';
import { recordPushPlugin as plugin } from './record-push-plugin';

/** Native callbacks contain public destinations, never credentials or web tickets. */
export async function addNotificationOpenListener(listener: (value: NotificationOpen) => void): Promise<PluginListenerHandle> {
  const handles: PluginListenerHandle[] = [];
  try {
    const receive = (value: unknown) => { const opened = parseNotificationOpen(value); if (opened) listener(opened); };
    if (Capacitor.getPlatform() === 'ios') {
      handles.push(await plugin.addListener('notificationOpened', receive));
      // WebKit may have been suspended when the native notification delegate
      // fired. The shared queue deduplicates the event and the retained tap.
      const readPending = async () => receive((await plugin.pendingNotification()).notification);
      handles.push(await App.addListener('appStateChange', ({ isActive }) => {
        if (isActive) void readPending().catch(() => undefined);
      }));
      await readPending().catch(() => undefined);
    } else if (Capacitor.getPlatform() === 'android') {
      const receiveUrl = (url: string) => { const opened = parseNotificationOpenUrl(url); if (opened) listener(opened); };
      handles.push(await addAppUrlOpenListener('notification-open', receiveUrl));
      const launch = await getAppLaunchUrl();
      if (launch) receiveUrl(launch);
    }
    return { remove: async () => { await Promise.all(handles.map(h => h.remove())); } };
  } catch (error) {
    await Promise.all(handles.map(h => h.remove()));
    throw error;
  }
}
