import { registerPlugin, Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';

import '@cuberoot/app-ui/app.css';
import { LoadingBrandMark } from '@cuberoot/app-ui/loading-brand';

import { capacitorHost } from './capacitor-host';
import { initializeDistribution } from './distribution';
import { recordPush } from './native/record-push';
import { initializeUURemote } from './uu-remote';
import { initializeViewportLayout } from './viewport-layout';

const App = lazy(async () => {
  // Neither choice blocks the timer. Keep online imports and data requests
  // off the launch screen while the native notification prompt is visible.
  await recordPush?.prepareLaunch().catch(() => undefined);
  const [module] = await Promise.all([import('@cuberoot/app-ui'), initializeDistribution(), initializeViewportLayout()]);
  if (Capacitor.isNativePlatform()) {
    const storage = registerPlugin<{
      records(options: { patch?: string }): Promise<{ rows: string }>;
      addListener(event: 'incoming', listener: (file: { data?: string }) => void): Promise<PluginListenerHandle>;
    }>('TimerStorage');
    module.configureTimerStorage({
      read: async () => JSON.parse((await storage.records({})).rows),
      commit: async patch => { await storage.records({ patch: JSON.stringify(patch) }); },
    });
    await storage.addListener('incoming', ({ data }) => {
      const file = data ? new File([Uint8Array.from(atob(data), c => c.charCodeAt(0))], 'timer') : null;
      module.receiveTimerFile(file);
    });
  }
  return { default: module.App };
});

const root = document.getElementById('root');

// Remote callbacks must survive a cold launch even before Account is opened.
void initializeUURemote().catch(() => { /* Remote failure must not block the timer. */ });

if (!root) {
  throw new Error('Missing #root mount point');
}

createRoot(root).render(
  <StrictMode>
    <Suspense fallback={<main className="loading-screen"><LoadingBrandMark src="/startup-mark.svg" /></main>}>
      <App host={capacitorHost} loadingMark={<LoadingBrandMark src="/startup-mark.svg" />} />
    </Suspense>
  </StrictMode>,
);
