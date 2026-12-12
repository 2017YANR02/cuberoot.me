/** Public competition destinations shared by the API and installed clients. */
export const ANDROID_PUSH_APP_IDS = ['me.cuberoot.app', 'me.cuberoot.app.debug', 'me.cuberoot.app.huawei'] as const;
export function isAndroidPushAppId(appId: string): appId is typeof ANDROID_PUSH_APP_IDS[number] {
  return ANDROID_PUSH_APP_IDS.some(id => id === appId);
}

export const NOTIFICATION_PUSH_VERSION = 3;
export const NOTIFICATION_PUSH_KINDS = ['wca_record', 'comp_announcement', 'comp_registration_open', 'comp_registration_close', 'inbox'] as const;
export type NotificationPushKind = typeof NOTIFICATION_PUSH_KINDS[number];
export interface NotificationOpen {
  kind: NotificationPushKind;
  notificationId: string;
  link: string;
  recipientUid?: string;
}
export function cubingAnnouncementLink(value: string): boolean {
  return /^https:\/\/cubing\.com\/competition\/[A-Za-z0-9_-]{1,128}$/.test(value);
}
export function competitionPushLink(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 512
    && /^\/(?:zh\/)?wca\/comp\/[A-Za-z0-9_-]{1,64}(?:\/result\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\/(?:[A-Za-z0-9_-]+|name%3A(?:[A-Za-z0-9_.'()~-]|%[0-9A-Fa-f]{2})+))?(?:\?[A-Za-z0-9_=&%.~-]*)?$/.test(value);
}
export function parseNotificationOpen(value: unknown): NotificationOpen | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  if (!(NOTIFICATION_PUSH_KINDS as readonly unknown[]).includes(v.kind) || typeof v.link !== 'string'
    || !(v.kind === 'inbox' ? v.link === '/notifications' : competitionPushLink(v.link) || (v.kind === 'comp_announcement' && cubingAnnouncementLink(v.link)))
    || typeof v.notificationId !== 'string' || !/^[1-9]\d{0,18}$/.test(v.notificationId)
    || (v.recipientUid !== undefined && (typeof v.recipientUid !== 'string' || !/^[1-9]\d{0,18}$/.test(v.recipientUid)))
    || (v.kind !== 'wca_record' && v.kind !== 'comp_announcement' && v.recipientUid === undefined)) return null;
  return { kind: v.kind as NotificationPushKind, notificationId: v.notificationId, link: v.link,
    ...(v.recipientUid === undefined ? {} : { recipientUid: v.recipientUid as string }) };
}
export function notificationOpenUrl(appId: string, value: NotificationOpen): string {
  if (!isAndroidPushAppId(appId) || !parseNotificationOpen(value)) throw new Error('Invalid notification destination');
  return `${appId}://notification/open?${new URLSearchParams({ ...value })}`;
}
export function parseNotificationOpenUrl(raw: string): NotificationOpen | null {
  try {
    const url = new URL(raw);
    if (!isAndroidPushAppId(url.protocol.slice(0, -1)) || url.hostname !== 'notification'
      || url.pathname !== '/open' || url.username || url.password || url.port || url.hash
      || [...url.searchParams.keys()].some((k, i, keys) => keys.indexOf(k) !== i || !['kind', 'notificationId', 'link', 'recipientUid'].includes(k))) return null;
    return parseNotificationOpen(Object.fromEntries(url.searchParams));
  } catch { return null; }
}
