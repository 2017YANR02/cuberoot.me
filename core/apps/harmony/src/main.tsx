import { configureTimerStorage, mountInstalledApp } from '@cuberoot/app-ui';

import '@cuberoot/app-ui/app.css';

import { bridgeCall } from './harmony-native';
import { harmonyHost } from './harmony-host';

void mountInstalledApp(async () => {
  const bridge = window.cubeRootHarmony;
  if (bridge) configureTimerStorage({
    read: () => bridgeCall(bridge.timerRecords('')),
    commit: async patch => { await bridgeCall(bridge.timerRecords(JSON.stringify(patch))); },
  });
  return harmonyHost;
});
