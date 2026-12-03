'use client';

import { useEffect, useSyncExternalStore } from 'react';
import type { PageNotice } from '@/lib/page-notices-api';
import { getAuthUser, getRolePreview, useAuthUser } from '@/lib/auth-store';
import { accountNoticeHidden, NOTICE_CHANGE, NOTICE_PREFIX, NOTICE_SYNC, ownsLegacyNotices, queueHomeNotice } from '@/lib/home-notice-dismissals';
import { save, stored } from '@/lib/site-settings-local';

const LEGACY_KEY = 'pn-dismissed';

function legacyDismissals(): Record<string, string> {
  try {
    const saved = JSON.parse(localStorage.getItem(LEGACY_KEY) ?? '{}');
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) return saved;
  } catch { /* Storage may be unavailable. */ }
  return {};
}

function legacyMarker(id: number, legacy: Record<string, string>) {
  return stored(NOTICE_PREFIX + id) ?? legacy[id];
}

function dismissedIds(notices: PageNotice[], uid: number | null): string {
  const legacy = legacyDismissals();
  return notices.filter(({ id, path, updatedAt }) => {
    if (path !== '/') return legacyMarker(id, legacy) === updatedAt;
    if (uid !== null) return accountNoticeHidden(uid, id);
    return stored(NOTICE_PREFIX + 'guest:' + id) !== null
      || (ownsLegacyNotices(null) && typeof legacyMarker(id, legacy) === 'string');
  }).map(({ id }) => id).join(',');
}

function subscribe(notify: () => void) {
  const onStorage = ({ key }: StorageEvent) => {
    if (key === null || key === LEGACY_KEY || key.startsWith(NOTICE_PREFIX)) notify();
  };
  window.addEventListener(NOTICE_CHANGE, notify);
  window.addEventListener('storage', onStorage);
  window.addEventListener('pageshow', notify);
  document.addEventListener('visibilitychange', notify);
  return () => {
    window.removeEventListener(NOTICE_CHANGE, notify);
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('pageshow', notify);
    document.removeEventListener('visibilitychange', notify);
  };
}

export function usePageNoticeDismissals(notices: PageNotice[]) {
  const user = useAuthUser();
  const uid = user && !getRolePreview() ? user.uid ?? null : null;
  const ids = useSyncExternalStore(subscribe, () => dismissedIds(notices, uid), () => '');
  const hasHomeNotices = notices.some(n => n.path === '/');
  useEffect(() => {
    if (uid !== null && hasHomeNotices) window.dispatchEvent(new Event(NOTICE_SYNC));
  }, [uid, hasHomeNotices]);
  useEffect(() => {
    if (uid === null || !ownsLegacyNotices(uid)) return;
    const legacy = legacyDismissals();
    for (const notice of notices) {
      if (notice.path === '/' && typeof legacyMarker(notice.id, legacy) === 'string') queueHomeNotice(uid, notice.id);
    }
  }, [uid, notices]);

  function dismiss({ id, path, updatedAt }: PageNotice) {
    if (path === '/' && uid !== null) {
      if (getAuthUser()?.uid === uid && !getRolePreview()) queueHomeNotice(uid, id);
      return;
    }
    save(NOTICE_PREFIX + (path === '/' ? 'guest:' : '') + id, updatedAt);
    window.dispatchEvent(new Event(NOTICE_CHANGE));
  }
  return { dismissed: new Set(ids ? ids.split(',').map(Number) : []), dismiss };
}
