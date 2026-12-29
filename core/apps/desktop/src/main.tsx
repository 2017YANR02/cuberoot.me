import { invoke, isTauri } from '@tauri-apps/api/core';
import { configureTimerStorage, mountInstalledApp, receiveTimerFile } from '@cuberoot/app-ui';

import { LoadingBrandMark } from '@cuberoot/app-ui/loading-brand';

import { listenForTimerFiles } from './timer-file';
import { loadDesktopHost } from './tauri-host';

if (isTauri()) {
  window.addEventListener('contextmenu', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('input, textarea, [contenteditable="true"]')) return;
    if (window.getSelection()?.toString().trim()) return;
    event.preventDefault();
  });
}

void mountInstalledApp(async () => {
  const host = await loadDesktopHost();
  if (isTauri()) configureTimerStorage({
    read: () => invoke('timer_storage', { patch: null }),
    commit: async patch => { await invoke('timer_storage', { patch }); },
  });
  if (isTauri()) void listenForTimerFiles(receiveTimerFile).catch(() => undefined);
  return host;
}, <LoadingBrandMark />);
