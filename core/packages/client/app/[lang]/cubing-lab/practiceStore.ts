'use client';

import { useSyncExternalStore } from 'react';

// A stable SSR snapshot keeps the initial page independent of the browser.
// If storage is denied or full, keep this tab's copy and tell the player.
export function practiceStore<T>(id: string, initial: T, valid: (value: unknown) => value is T) {
  const key = 'cuberoot.lab.' + id + '.v1';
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
      const value: unknown = raw === null ? initial : JSON.parse(raw);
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
      localStorage.setItem(key, raw);
      last = raw;
      snapshot = { data, saved: true };
    } catch {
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
