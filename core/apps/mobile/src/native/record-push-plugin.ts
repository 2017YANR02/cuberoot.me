import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { PushStatus } from '@cuberoot/app-ui/inbox-push';

export const recordPushPlugin = registerPlugin<{
  authorize(options?: { explicit?: boolean }): Promise<{ authorized: boolean }>;
  start(): Promise<PushStatus>; status(): Promise<PushStatus>; stop(): Promise<PushStatus>;
  pendingNotification(): Promise<{ notification?: unknown }>;
  addListener(event: 'notificationOpened', listener: (value: unknown) => void): Promise<PluginListenerHandle>;
}>('RecordPush');
