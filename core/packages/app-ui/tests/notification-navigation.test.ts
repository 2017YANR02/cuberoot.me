import { describe, expect, it, vi } from 'vitest';
import { NOTIFICATION_PUSH_KINDS, notificationOpenUrl, parseNotificationOpenUrl, type NotificationPushKind } from '@cuberoot/shared/notification-push';
import { NotificationOpenQueue, resolveInboxHomework } from '../src/notification-navigation';

const tap = { kind: 'comp_announcement' as const, notificationId: '42', recipientUid: '7', link: '/wca/comp/Test2026?event=333' };
describe('notification navigation', () => {
  // Adding a push kind requires an explicit cold-start destination.
  const destinations = {
    inbox: ['/notifications', '/notifications?open=42'],
    comp_announcement: ['/zh/wca/comp/Test2026', '/wca/comp/Test2026'],
    comp_registration_open: ['/wca/comp/Open2026', '/wca/comp/Open2026'],
    comp_registration_close: ['/wca/comp/Close2026', '/wca/comp/Close2026'],
    wca_record: ['/zh/wca/comp/Test2026/result/333/f/2025LIAN01', '/wca/comp/Test2026/result/333/f/2025LIAN01'],
  } satisfies Record<NotificationPushKind, [string, string]>;
  it.each(NOTIFICATION_PUSH_KINDS)('keeps the intended destination after a duplicate cold-start %s event', kind => {
    const [link, target] = destinations[kind];
    const event = { ...tap, kind, link };
    const q = new NotificationOpenQueue();
    q.offer(event);
    expect(q.take(undefined, false, false)).toBeNull();
    q.offer(event);
    expect(q.take(7, true, false)).toBe(target);
    expect(q.take(7, true, false)).toBeNull();
  });
  it('waits for restored auth and the current attempt, then opens only once', () => {
    const q = new NotificationOpenQueue();
    q.offer(tap);
    expect(q.take(undefined, false, false)).toBeNull();
    expect(q.take(7, true, true)).toBeNull();
    q.offer(tap); // native listener plus cold-start pending result
    expect(q.take(7, true, false)).toBe(tap.link);
    q.offer(tap); expect(q.take(7, true, false)).toBeNull();
  });
  it('drops notifications after logout/account switch and refuses arbitrary navigation', () => {
    const q = new NotificationOpenQueue();
    q.offer(tap); expect(q.take(8, true, false)).toBeNull();
    q.offer(tap); expect(q.take(7, true, false)).toBeNull();
    for (const link of ['https://evil.test', '//evil.test', '/account', '/wca/comp/../account', '/wca/comp/Test#x', '/wca/comp/Test?x=hello;end']) {
      q.offer({ ...tap, notificationId: '43', link }); expect(q.take(7, true, false)).toBeNull();
    }
    q.offer({ ...tap, notificationId: '44' }); expect(q.take(undefined, true, false)).toBeNull();
  });
  it('opens public guest announcements and rejects other external destinations', () => {
    const queue = new NotificationOpenQueue();
    const link = 'https://cubing.com/competition/Test-Open';
    queue.offer({ ...tap, recipientUid: undefined, link: link + '?redirect=other' });
    expect(queue.take(undefined, true, false)).toBeNull();
    queue.offer({ ...tap, recipientUid: undefined, link });
    expect(queue.take(undefined, true, false)).toBe(link);
  });
  it('opens the signed-in recipient’s inbox without accepting a private destination from the push', () => {
    const inbox = { ...tap, kind: 'inbox' as const, link: '/notifications' };
    const q = new NotificationOpenQueue();
    q.offer({ ...inbox, recipientUid: undefined });
    expect(q.take(7, true, false)).toBeNull();
    q.offer({ ...inbox, link: '/wca/comp/Test2026' });
    expect(q.take(7, true, false)).toBeNull();
    q.offer(inbox);
    expect(q.take(7, true, false)).toBe('/notifications?open=42');
  });
  it('opens a published result link with its competitor identity', () => {
    const link = '/wca/comp/Test2026/result/333/f/2025LIAN01';
    const q = new NotificationOpenQueue();
    q.offer({ ...tap, kind: 'wca_record', link });
    expect(q.take(7, true, false)).toBe(link);
  });
  it('roundtrips release/debug intents while rejecting auth, duplicate keys and foreign schemes', () => {
    for (const appId of ['me.cuberoot.app', 'me.cuberoot.app.debug', 'me.cuberoot.app.huawei']) {
      const url = notificationOpenUrl(appId, tap);
      expect(parseNotificationOpenUrl(url)).toEqual(tap);
      expect(parseNotificationOpenUrl(url + '&recipientUid=8')).toBeNull();
      expect(parseNotificationOpenUrl(url.replace('notification/open', 'auth/callback'))).toBeNull();
      expect(parseNotificationOpenUrl(url.replace(appId, 'foreign'))).toBeNull();
    }
  });
});

describe('recipient-only homework destinations', () => {
  const event = { ...tap, kind: 'inbox', link: '/notifications' };
  const url = '/training/my-school?start=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  it('marks only the tapped homework as read and never follows arbitrary server links', async () => {
    const send = vi.fn().mockResolvedValueOnce(Response.json({ link: '/account' }))
      .mockResolvedValueOnce(Response.json({ link: url })).mockResolvedValueOnce(Response.json({ ok: true }));
    vi.stubGlobal('fetch', send);
    try {
      expect(await resolveInboxHomework('31', 'fixture')).toBeNull();
      expect(send).toHaveBeenCalledOnce();
      expect(await resolveInboxHomework('42', 'fixture')).toBe(url);
      expect(send).toHaveBeenLastCalledWith(expect.stringContaining('/v1/notifications/read'),
        expect.objectContaining({ method: 'POST', body: JSON.stringify({ ids: [42] }) }));
    } finally { vi.unstubAllGlobals(); }
  });
  it('resolves the ID once and still waits for an attempt that started during lookup', async () => {
    const queue = new NotificationOpenQueue();
    const refreshed = Promise.withResolvers<void>();
    const requests: string[] = [];
    const lookup = { resolve: async (id: string) => { requests.push(id); return url; }, refresh: refreshed.resolve };
    queue.offer(event);
    expect(queue.take(7, true, false, lookup)).toBeNull();
    queue.offer(event);
    expect(queue.take(7, true, false, lookup)).toBeNull();
    await refreshed.promise;
    expect(queue.take(7, true, true, lookup)).toBeNull();
    expect(queue.take(7, true, false, lookup)).toBe(url);
    expect(queue.take(7, true, false, lookup)).toBeNull();
    expect(requests).toEqual(['42']);
  });
  it('discards the result when a different user becomes active', async () => {
    const queue = new NotificationOpenQueue();
    const refreshed = Promise.withResolvers<void>();
    const lookup = { resolve: async () => url, refresh: refreshed.resolve };
    queue.offer(event);
    expect(queue.take(7, true, false, lookup)).toBeNull();
    await refreshed.promise;
    expect(queue.take(8, true, false, lookup)).toBeNull();
    expect(queue.take(7, true, false, lookup)).toBeNull();
  });
  it.each([null, 'offline', '/account', '//example.com', url + '#fragment', url + '&next=/login', url.replace('my-school', '..')])(
    'falls back to the tapped inbox item for %s', async link => {
      const queue = new NotificationOpenQueue();
      const refreshed = Promise.withResolvers<void>();
      const lookup = { resolve: async () => {
        if (link === 'offline') throw new Error('offline');
        return link;
      }, refresh: refreshed.resolve };
      queue.offer(event);
      expect(queue.take(7, true, false, lookup)).toBeNull();
      await refreshed.promise;
      expect(queue.take(7, true, false, lookup)).toBe('/notifications?open=42');
    });
});
