import { registerPlugin, Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { configureTimerStorage, mountInstalledApp, receiveTimerFile } from '@cuberoot/app-ui';

import '@cuberoot/app-ui/app.css';
import { LoadingBrandMark } from '@cuberoot/app-ui/loading-brand';

import { capacitorHost } from './capacitor-host';
import { initializeDistribution } from './distribution';
import { startAppUrlOpen } from './native/app-url-open';
import { recordPush } from './native/record-push';
import { initializeUURemote } from './uu-remote';
import { initializeViewportLayout } from './viewport-layout';

// Attach the single appUrlOpen listener before any async startup work, so launch and
// notification callbacks are buffered rather than lost.
startAppUrlOpen();

// Remote callbacks must survive a cold launch even before Account is opened.
void initializeUURemote().catch(() => { /* Remote failure must not block the timer. */ });

void mountInstalledApp(async () => {
  // Neither choice blocks the timer. Keep online imports and data requests
  // off the launch screen while the native notification prompt is visible.
  await recordPush?.prepareLaunch().catch(() => undefined);
  await Promise.all([initializeDistribution(), initializeViewportLayout()]);
  if (Capacitor.isNativePlatform()) {
    const storage = registerPlugin<{
      records(options: { patch: string }): Promise<void>;
      records(options: { patch?: never }): Promise<{ rows: [string, string][] }>;
      addListener(event: 'incoming', listener: (file: { data?: string }) => void): Promise<PluginListenerHandle>;
    }>('TimerStorage');
    configureTimerStorage({
      // Capacitor serializes the result. Avoid escaping the entire database a second time.
      read: async () => (await storage.records({})).rows,
      commit: async patch => { await storage.records({ patch: JSON.stringify(patch) }); },
    });
    await storage.addListener('incoming', ({ data }) => {
      const file = data ? new File([Uint8Array.from(atob(data), c => c.charCodeAt(0))], 'timer') : null;
      receiveTimerFile(file);
    });
  }
  return capacitorHost;
}, <LoadingBrandMark src="/startup-mark.svg" />);
