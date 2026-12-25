import { configureTimerStorage, mountInstalledApp } from '@cuberoot/app-ui';

import '@cuberoot/app-ui/app.css';
import { LoadingBrandMark } from '@cuberoot/app-ui/loading-brand';

import { bridgeCall, readTimerSnapshot } from './harmony-native';
import { harmonyHost } from './harmony-host';

void mountInstalledApp(async () => {
  const bridge = window.cubeRootHarmony;
  if (bridge) configureTimerStorage({
    read: () => readTimerSnapshot(bridge),
    commit: async patch => { await bridgeCall(bridge.timerRecords(JSON.stringify(patch))); },
  });
  return harmonyHost;
}, <LoadingBrandMark src={`${import.meta.env.BASE_URL}startup-mark.svg`} />);
