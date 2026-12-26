'use client';

import { useSyncExternalStore } from 'react';
import { HOME_BACKGROUND_KEY } from '@cuberoot/shared/appearance';

const SOUND_KEY = `${HOME_BACKGROUND_KEY}.water-sound`;
const HOME_BACKGROUND_CHANGE_EVENT = 'home-background-change';
let visitSound: boolean | undefined;

function subscribe(notify: () => void) {
  function sync(event: StorageEvent) {
    if (event.key !== SOUND_KEY && event.key !== null) return;
    visitSound = undefined;
    notify();
  }
  window.addEventListener('storage', sync);
  window.addEventListener(HOME_BACKGROUND_CHANGE_EVENT, notify);
  return () => {
    window.removeEventListener('storage', sync);
    window.removeEventListener(HOME_BACKGROUND_CHANGE_EVENT, notify);
  };
}

// Sound is a preference for this device, independent of the account and theme.
export function readDropSound() {
  if (visitSound !== undefined) return visitSound;
  try { return localStorage.getItem(SOUND_KEY) !== 'off'; }
  catch { return true; }
}

export function useDropSound() {
  const enabled = useSyncExternalStore(subscribe, readDropSound, () => true);
  return [enabled, () => {
    try {
      localStorage.setItem(SOUND_KEY, enabled ? 'off' : 'on');
      visitSound = undefined;
    } catch { visitSound = !enabled; }
    window.dispatchEvent(new Event(HOME_BACKGROUND_CHANGE_EVENT));
  }] as const;
}
