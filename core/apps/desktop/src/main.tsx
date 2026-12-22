import { invoke, isTauri } from '@tauri-apps/api/core';
import { configureTimerStorage, mountInstalledApp } from '@cuberoot/app-ui';

import { LoadingBrandMark } from '@cuberoot/app-ui/loading-brand';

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
  return host;
}, <LoadingBrandMark />);
