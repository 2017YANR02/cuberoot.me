import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';

import '@cuberoot/app-ui/app.css';

import { bridgeCall } from './harmony-native';
import { harmonyHost } from './harmony-host';

const App = lazy(async () => {
  const module = await import('@cuberoot/app-ui');
  const bridge = window.cubeRootHarmony;
  if (bridge) module.configureTimerStorage({
    read: () => bridgeCall(bridge.timerRecords('')),
    commit: async patch => { await bridgeCall(bridge.timerRecords(JSON.stringify(patch))); },
  });
  return { default: module.App };
});

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root mount point');

createRoot(root).render(
  <StrictMode>
    <Suspense fallback={<main className="loading-screen"><strong>CubeRoot</strong></main>}>
      <App host={harmonyHost} />
    </Suspense>
  </StrictMode>,
);
