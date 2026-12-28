// A list response can contain unpublished solves. Keep it in the current
// document only, and retire all derived indexes when viewer privileges change.
import { useSyncExternalStore } from 'react';
import { getAuthUser, getRolePreview, subscribeAuthUser } from './auth-store';

const listeners = new Set<() => void>();
let revision = 0;
let observing = false;

function viewerKey() {
  const user = getAuthUser();
  const preview = getRolePreview();
  return JSON.stringify([user?.uid, user?.wcaId, user?.isAdmin, preview?.id, preview?.role]);
}

function clearLegacyCache() {
  try {
    localStorage.removeItem('recon_list_cache:v2');
    localStorage.removeItem('recon_list_cache:v1');
  } catch { /* Storage may be disabled. Never read the old keys. */ }
}

export function observeReconViewer(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function reconViewerRevision() {
  if (!observing && typeof window !== 'undefined') {
    observing = true;
    clearLegacyCache();
    let key = viewerKey();
    subscribeAuthUser(() => {
      const next = viewerKey();
      if (next === key) return;
      key = next;
      revision++;
      clearLegacyCache();
      for (const notify of listeners) notify();
    });
  }
  return revision;
}

function subscribe(listener: () => void) {
  reconViewerRevision();
  return observeReconViewer(listener);
}

export function useReconViewerRevision() {
  return useSyncExternalStore(subscribe, () => revision, () => 0);
}
