import { parseNotificationOpen, type NotificationPushKind } from '@cuberoot/shared/notification-push';

export interface NotificationPushInput {
  clientId: string; notificationId: number; title: string; excerpt: string; link: string;
  kind?: NotificationPushKind; recipientUid?: string; pushVersion?: number; expiresAt?: number;
}
export function pushOpen(input: NotificationPushInput) {
  const version = input.pushVersion ?? 1;
  const value = parseNotificationOpen({ kind: input.kind ?? 'wca_record', notificationId: String(input.notificationId),
    link: input.link, ...(input.recipientUid ? { recipientUid: input.recipientUid } : {}) });
  if (!value || (value.kind === 'inbox' && version < 3) || (value.kind !== 'wca_record' && version < 2)) throw new Error('Unsupported push message');
  // v1/v2 installed decoders recognize the competition home, but not result subpages.
  if (version < 3 && value.link.includes('/result/')) return { ...value, link: value.link.split('/result/')[0] };
  return value;
}
export function pushExpiry(input: NotificationPushInput, now = Date.now()): number {
  const expiry = input.expiresAt ?? now + 3_600_000;
  if (!Number.isFinite(expiry) || expiry <= now) throw new Error('Expired push message');
  return Math.min(expiry, now + 3_600_000);
}

export function pushTtlSeconds(input: NotificationPushInput): number {
  const now = Date.now();
  const seconds = Math.floor((pushExpiry(input, now) - now) / 1000);
  if (seconds < 1) throw new Error('Expired push message');
  return seconds;
}

/** Preserve the full body when it fits, accounting for the wire format and routing metadata. */
export function fitPushBody(text: string, maxBytes: number, serialize: (body: string) => string): string {
  const fits = (value: string) => Buffer.byteLength(serialize(value)) <= maxBytes;
  if (fits(text)) return text;
  const characters = Array.from(text);
  let low = 0;
  let high = characters.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (fits(characters.slice(0, mid).join('') + '…')) low = mid;
    else high = mid - 1;
  }
  return characters.slice(0, low).join('') + '…';
}
