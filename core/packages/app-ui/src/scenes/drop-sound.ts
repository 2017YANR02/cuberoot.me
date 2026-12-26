'use client';

import { useSyncExternalStore } from 'react';
import { HOME_BACKGROUND_KEY } from '@cuberoot/shared/appearance';

const HOME_BACKGROUND_CHANGE_EVENT = 'home-background-change';

// The experiment retains its original key and never changes the background preference.
const sounds = {
  background: soundPreference(`${HOME_BACKGROUND_KEY}.water-click-sound`),
  demo: soundPreference(`${HOME_BACKGROUND_KEY}.water-sound`),
};

function soundPreference(key: string) {
  let visitSound: boolean | undefined;

  function subscribe(notify: () => void) {
    function sync(event: StorageEvent) {
      if (event.key !== key && event.key !== null) return;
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

  function read() {
    if (visitSound !== undefined) return visitSound;
    try { return localStorage.getItem(key) !== 'off'; }
    catch { return true; }
  }

  function set(enabled: boolean) {
    try {
      localStorage.setItem(key, enabled ? 'on' : 'off');
      visitSound = undefined;
    } catch { visitSound = enabled; }
    window.dispatchEvent(new Event(HOME_BACKGROUND_CHANGE_EVENT));
  }

  return { subscribe, read, set };
}

export function readDropSound(scope: keyof typeof sounds) {
  return sounds[scope].read();
}

export function useDropSound(scope: keyof typeof sounds = 'background') {
  const sound = sounds[scope];
  const enabled = useSyncExternalStore(sound.subscribe, sound.read, () => true);
  return [enabled, (next: boolean = !enabled) => sound.set(next)] as const;
}
