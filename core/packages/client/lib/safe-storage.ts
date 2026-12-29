// Only server-backed lists can be discarded here. Timer snapshots may still
// be waiting for migration, or be the only copies when IndexedDB is blocked.
const LIST_CACHE = /^(?:recon_list_cache:v|cuberoot\.nav-(?:sites|topics)\.v)\d+$/;

export function isQuotaError(error: unknown): boolean {
  // DOMException can come from another window and fail an instanceof check.
  return typeof error === 'object' && error !== null && 'name' in error
    && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED');
}

/** Access to the storage object itself can throw in a restricted webview. */
export function readPersistedItem(key: string): string | null {
  try { return window.localStorage.getItem(key); }
  catch { return null; }
}

/** Best-effort writes must not interrupt the caller's UI update. */
export function persistItem(key: string, value: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (error) {
    if (!isQuotaError(error)) return false;
  }

  try {
    // Snapshot keys before removing entries. Preserve the last good value
    // when an oversized replacement cannot fit even after reclaiming space.
    const caches: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const candidate = localStorage.key(i);
      if (candidate && candidate !== key && LIST_CACHE.test(candidate)) caches.push(candidate);
    }
    for (const cache of caches) {
      localStorage.removeItem(cache);
      try {
        localStorage.setItem(key, value);
        return true;
      } catch (error) {
        if (!isQuotaError(error)) return false;
      }
    }
  } catch { /* storage access may itself be blocked */ }
  return false;
}
