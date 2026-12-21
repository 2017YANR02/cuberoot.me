import { parseNotificationOpen, type NotificationOpen } from '@cuberoot/shared/notification-push';
import { mobileApiUrl } from './data/api-url';

const homeworkRoute = /^\/training\/[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?\?start=[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;

export async function resolveInboxHomework(id: string, token: string): Promise<string | null> {
  const response = await fetch(mobileApiUrl(`/v1/notifications/${encodeURIComponent(id)}/homework`), {
    headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(2500), cache: 'no-store',
  });
  if (!response.ok) return null;
  const result: unknown = await response.json();
  if (!result || typeof result !== 'object' || !('link' in result)
      || typeof result.link !== 'string' || !homeworkRoute.test(result.link)) return null;
  // A system notification tap skips the inbox's usual click handler.
  if (Number.isSafeInteger(Number(id)) && Number(id) > 0) {
    void fetch(mobileApiUrl('/v1/notifications/read'), {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: [Number(id)] }), signal: AbortSignal.timeout(2500),
    }).catch(() => {});
  }
  return result.link;
}

/** Cold-start events wait for auth; foreground taps wait until an attempt finishes. */
export class NotificationOpenQueue {
  private pending: NotificationOpen | null = null;
  private resolving = false;
  private resolved: string | null | undefined;
  private seen = new Set<string>();
  offer(value: unknown): void {
    const opened = parseNotificationOpen(value);
    if (!opened || this.seen.has(opened.notificationId) || this.pending?.notificationId === opened.notificationId) return;
    this.resolving = false;
    this.resolved = undefined;
    this.pending = opened;
  }
  take(uid: number | undefined, ready: boolean, blocked: boolean,
    lookup?: { resolve(id: string): Promise<string | null>; refresh(): void },
  ): string | null {
    if (!ready || !this.pending) return null;
    const opened = this.pending;
    const publicAnnouncement = opened.kind === 'comp_announcement' && opened.recipientUid === undefined;
    if ((!uid && !publicAnnouncement) || (opened.recipientUid !== undefined && opened.recipientUid !== String(uid))) {
      this.pending = null;
      this.remember(opened.notificationId);
      return null;
    }
    if (blocked) return null;
    // A lookup never navigates directly. A new tap, logout, or running timer
    // can change eligibility while waiting for a private inbox result.
    if (opened.kind === 'inbox' && lookup && this.resolved === undefined) {
      if (!this.resolving) {
        this.resolving = true;
        void lookup.resolve(opened.notificationId).catch(() => null).then(link => {
          if (this.pending !== opened) return;
          this.resolved = link && homeworkRoute.test(link) ? link : null;
          lookup.refresh();
        });
      }
      return null;
    }
    this.pending = null;
    this.remember(opened.notificationId);
    // Only a verified homework link can bypass the recipient's inbox item.
    if (opened.kind === 'inbox') return (lookup && this.resolved) || `/notifications?open=${opened.notificationId}`;
    // The shared Tools surface adds the current app language exactly once.
    return opened.link.replace(/^\/zh\//, '/');
  }
  private remember(id: string) {
    this.seen.add(id);
    if (this.seen.size > 100) this.seen.delete(this.seen.values().next().value!);
  }
}
