import { MAX_TIMER_BACKUP_BYTES } from '@cuberoot/shared/timer';
import { configureTimerStorage, mountInstalledApp, receiveTimerFile } from '@cuberoot/app-ui';

import '@cuberoot/app-ui/app.css';
import { LoadingBrandMark } from '@cuberoot/app-ui/loading-brand';

import { bridgeCall, readTimerSnapshot } from './harmony-native';
import { listenForTimerFiles } from './timer-files';
import { harmonyHost } from './harmony-host';
import { listenForPreviewAudio } from './preview-audio';

void mountInstalledApp(async () => {
  const bridge = window.cubeRootHarmony;
  if (bridge?.setMutedPreview) listenForPreviewAudio(bridge);
  if (bridge) configureTimerStorage({
    read: () => readTimerSnapshot(bridge),
    commit: async patch => { await bridgeCall(bridge.timerRecords(JSON.stringify(patch))); },
  });
  if (bridge?.readTimerFileChunk) listenForTimerFiles(bridge, MAX_TIMER_BACKUP_BYTES, receiveTimerFile);
  return harmonyHost;
}, <LoadingBrandMark src={`${import.meta.env.BASE_URL}startup-mark.svg`} />);
