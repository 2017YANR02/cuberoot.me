import { forget, save, stored, storedKeys } from './site-settings-local';

export const NOTICE_CHANGE = 'page-notice:dismissed';
export const NOTICE_SYNC = 'page-notice:sync';
export const NOTICE_PREFIX = 'pn-dismissed:';
const legacyOwner = NOTICE_PREFIX + 'legacy-owner';
const accountPrefix = (uid: number) => NOTICE_PREFIX + 'account:' + uid + ':';
const pendingPrefix = (uid: number) => accountPrefix(uid) + 'pending:';

// The old browser-wide markers have no user ID. Use only the account already
// active on this browser at upgrade. Subsequent sign-ins cannot claim them.
export function identifyLegacyNoticeOwner(previous: string | null) {
  if (!stored(legacyOwner)) save(legacyOwner, previous ?? 'guest');
}

export function ownsLegacyNotices(uid: number | null) {
  return (stored(legacyOwner) ?? 'guest') === (uid === null ? 'guest' : String(uid));
}

export function accountNoticeHidden(uid: number, id: number) {
  const prefix = accountPrefix(uid);
  // A new device waits for its first successful account read before showing banners.
  return stored(prefix + 'ready') === null || stored(prefix + id) !== null || stored(pendingPrefix(uid) + id) !== null;
}

export function queueHomeNotice(uid: number, id: number) {
  if (stored(accountPrefix(uid) + id) !== null || stored(pendingPrefix(uid) + id) !== null) return;
  save(pendingPrefix(uid) + id, '1');
  window.dispatchEvent(new Event(NOTICE_CHANGE));
  window.dispatchEvent(new Event(NOTICE_SYNC));
}

export function pendingHomeNotices(uid: number): number[] {
  const prefix = pendingPrefix(uid);
  return storedKeys(prefix).slice(0, 100).map(key => Number(key.slice(prefix.length)));
}

export function applyHomeNotices(uid: number, confirmed: Record<string, true>, submitted: number[]) {
  for (const id of Object.keys(confirmed)) {
    const key = accountPrefix(uid) + id;
    if (!stored(key)) save(key, '1');
  }
  for (const id of submitted) forget(pendingPrefix(uid) + id);
  if (!stored(accountPrefix(uid) + 'ready')) save(accountPrefix(uid) + 'ready', '1');
  window.dispatchEvent(new Event(NOTICE_CHANGE));
}
