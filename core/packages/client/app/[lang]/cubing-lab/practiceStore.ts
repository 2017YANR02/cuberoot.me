'use client';

import { persistItem } from '@/lib/safe-storage';

import { useSyncExternalStore } from 'react';

type RecordId = 'echo' | 'peek' | 'match';
const storageKey = (id: RecordId) => 'cuberoot.lab.' + id + '.v1';
const inMemory = new Set<RecordId>();

function watchStorage(notify: () => void) {
  window.addEventListener('storage', notify);
  return () => window.removeEventListener('storage', notify);
}

// Let the directory skip loading a tool's validators on a first visit.
// The actual progress text always comes from the same store as the tool.
export function useHasPractice(id: RecordId) {
  return useSyncExternalStore(watchStorage, () => {
    if (inMemory.has(id)) return true;
    try { return localStorage.getItem(storageKey(id)) !== null; }
    catch { return false; }
  }, () => false);
}

// A stable SSR snapshot keeps the initial page independent of the browser.
// If storage is denied or full, keep this tab's copy and tell the player.
export function practiceStore<T>(id: RecordId, initial: T, valid: (value: unknown) => value is T) {
  const key = storageKey(id);
  const server = { data: initial, saved: true };
  let snapshot = { ...server };
  let last: string | null = null;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach(listener => listener());
  function read() {
    if (!snapshot.saved) return snapshot;
    try {
      const raw = localStorage.getItem(key);
      if (last === raw) return snapshot;
      let value: unknown = initial;
      // Broken JSON is an unusable entry, not an unavailable storage area.
      // A later repair in a different tab must still be observable.
      if (raw !== null) {
        try { value = JSON.parse(raw); } catch { value = initial; }
      }
      last = raw;
      snapshot = { data: valid(value) ? value : initial, saved: true };
    } catch {
      snapshot = { ...snapshot, saved: false };
    }
    return snapshot;
  }
  function subscribe(listener: () => void) {
    listeners.add(listener);
    const sync = (e: StorageEvent) => {
      if (e.key === key || e.key === null) listener();
    };
    window.addEventListener('storage', sync);
    return () => { listeners.delete(listener); window.removeEventListener('storage', sync); };
  }
  function write(data: T, expected: T) {
    // The storage event may still be queued. Re-read before saving an edit
    // based on a snapshot that another tab has already replaced.
    if (read().data !== expected) {
      notify();
      return false;
    }
    try {
      const raw = JSON.stringify(data);
      // A failed write can leave this tab on an older branch of practice.
      // If another tab has since cleared or replaced the saved copy, keep
      // the local draft in memory instead of restoring those old records.
      if ((!snapshot.saved && localStorage.getItem(key) !== last) || !persistItem(key, raw)) {
        inMemory.add(id);
        snapshot = { data, saved: false };
      } else {
        inMemory.delete(id);
        last = raw;
        snapshot = { data, saved: true };
      }
    } catch {
      inMemory.add(id);
      snapshot = { data, saved: false };
    }
    notify();
    return true;
  }
  return function usePractice() {
    const state = useSyncExternalStore(subscribe, read, () => server);
    return { ...state, hydrated: state !== server, write: (data: T) => write(data, state.data) };
  };
}
