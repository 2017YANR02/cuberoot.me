'use client';

import { useSyncExternalStore } from 'react';
import { FM_DIM, FM_REGULAR, type StickeringMaskFn } from '@cuberoot/puzzle-render-core/support/sticker-mask';
import { persistItem } from './safe-storage';

const key = 'cuberoot.sim.stage-dimming';
let sessionOverride: boolean | undefined;

function read() {
  if (sessionOverride !== undefined) return sessionOverride;
  try { return localStorage.getItem(key) === '1'; } catch { return false; }
}

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== key && event.key !== null) return;
    sessionOverride = undefined;
    listener();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(key, listener);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(key, listener);
  };
}

export function setStageDimming(enabled: boolean) {
  sessionOverride = persistItem(key, enabled ? '1' : '0') ? undefined : enabled;
  window.dispatchEvent(new Event(key));
}

export function useStageDimming() {
  return useSyncExternalStore(subscribe, read, () => false);
}

// Apply only at display time. The original mask retains its dim markers.
export function displayStageMask(mask: StickeringMaskFn | null, dim: boolean): StickeringMaskFn | null {
  if (!mask || dim) return mask;
  return (piece, face) => {
    const code = mask(piece, face);
    return code === FM_DIM ? FM_REGULAR : code;
  };
}
