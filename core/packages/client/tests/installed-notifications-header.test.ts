// @vitest-environment jsdom
import { act, createElement, Fragment } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import NotificationsPage from '@/app/[lang]/notifications/page';
import { setInstalledAccountHandoff, setInstalledShellNavigation } from '@/lib/installed-shell-navigation';
import MobileEmbedBridge from '@/components/MobileEmbedBridge';
import { mobileEmbedExternalMessage, mobileEmbedInitMessage, mobileEmbedWebSessionMessage } from '@cuberoot/shared/mobile-embed';

const { user, fetchNotifications, markNotificationsRead, replace } = vi.hoisted(() => ({
  user: { uid: 1 }, fetchNotifications: vi.fn().mockResolvedValue([]),
  markNotificationsRead: vi.fn().mockResolvedValue(undefined), replace: vi.fn(),
}));
vi.mock('@/hooks/useEntryRouter', () => ({ useEntryRouter: () => ({ replace }) }));
vi.mock('@/lib/web-session-handoff', () => ({ exchangeWebSessionTicket: async () => ({ token: 'test', user }) }));
vi.mock('@/hooks/useT', () => ({ useT: () => (_zh: string, en: string) => en }));
vi.mock('@/lib/auth-store', () => ({
  useAuthUser: () => user, authActions: { login: vi.fn() }, getAuthUser: () => user,
  subscribeAuthUser: () => () => {}, subscribeExplicitAuthLogout: () => () => {},
  applySession: async () => true, getSessionToken: () => 'test',
}));
vi.mock('@/components/PageBackLink', () => ({ default: () => createElement('a', { href: '/' }, 'Back') }));
vi.mock('@/app/[lang]/notifications/_CompetitionPreferences', () => ({ default: () => createElement('div', { 'data-competition-preferences': '' }) }));
vi.mock('@/app/[lang]/notifications/_RecordPreferences', () => ({ default: () => null }));
vi.mock('@/lib/notifications-api', () => ({ fetchNotifications, markNotificationsRead, fetchEmailNotifyPref: async () => null }));
let unread = 0;
vi.mock('@/lib/notifications-unread', () => ({ refreshNotificationsUnread: vi.fn(), useNotificationsUnread: () => unread }));

it.each([
  ['/notifications', null],
  ['/friends?view=chats&peer=9', '/zh/friends?view=chats&peer=9'],
  ['/forum/t/43#post-44', '/zh/forum/t/43#post-44'],
  ['https://cuberoot.me/en/wca/comp/Test2026', '/zh/wca/comp/Test2026'],
  ['https://cubing.com/competition/Test/live?eventId=333&roundNumber=1', 'external'],
  ['https://live.worldcubeassociation.org/competitions/42/rounds/123', 'external'],
  ['//evil.test', null],
  ['missing', null],
])('resolves only the tapped inbox row after account handoff (%s)', async (link, target) => {
  vi.clearAllMocks();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const previous = location.href;
  const parent = { postMessage: vi.fn() };
  vi.stubGlobal('parent', parent);
  window.name = 'cuberoot-mobile-account';
  window.history.replaceState(null, '', '/zh/notifications?open=42');
  const run = 'https://github.com/example/test/actions/runs/123';
  const row = { id: 42, kind: 'monitor_alert', title: '比赛异常', excerpt: '数据库检查失败。' + run, link, read: false };
  fetchNotifications.mockResolvedValueOnce([{ ...row, id: 43, link: '/admin' }, ...(link === 'missing' ? [] : [row])]);
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const send = (data: object) => act(async () => window.dispatchEvent(new MessageEvent('message', {
    data, origin: 'capacitor://localhost', source: parent as unknown as Window,
  })));
  try {
    await act(async () => root.render(createElement(Fragment, null, createElement(MobileEmbedBridge), createElement(NotificationsPage))));
    await send(mobileEmbedInitMessage('account', { accountDetailNavigation: true }));
    expect(fetchNotifications).not.toHaveBeenCalled();
    await send(mobileEmbedWebSessionMessage('a'.repeat(43), 'request-A'));
    expect(fetchNotifications).toHaveBeenCalledWith(50, { id: 42 });
    if (link === 'missing') {
      expect(markNotificationsRead).not.toHaveBeenCalled();
      expect(host.querySelector('.ntf-search')).not.toBeNull();
    } else {
      expect(markNotificationsRead).toHaveBeenCalledExactlyOnceWith([42]);
      if (!target) {
        expect(host.querySelector('.ntf-detail h2')?.textContent).toBe(row.title);
        expect(host.querySelector('.ntf-detail p')?.textContent).toBe(row.excerpt);
        expect(host.querySelector('a')?.href).toBe(run);
      }
    }
    if (target === 'external') {
      expect(parent.postMessage).toHaveBeenCalledWith(mobileEmbedExternalMessage('account', link!), 'capacitor://localhost');
      expect(replace).not.toHaveBeenCalled();
    } else if (target) expect(replace).toHaveBeenCalledExactlyOnceWith(target);
    else expect(replace).not.toHaveBeenCalled();
    if (target !== 'external') expect(parent.postMessage.mock.calls.some(([data]) => data.type === 'cuberoot:mobile:external')).toBe(false);
  } finally {
    await act(async () => root.unmount());
    host.remove();
    window.name = '';
    window.history.replaceState(null, '', previous);
    vi.unstubAllGlobals();
  }
});

it.each(['', '?settings=competition'])('waits for the current App session on every visit (%s)', async query => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('parent', { postMessage: vi.fn() });
  const previous = location.href;
  const name = window.name;
  window.name = 'cuberoot-mobile-account';
  window.history.replaceState(null, '', '/zh/notifications' + query);
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const handoff = { uid: user.uid, replaceEntry: vi.fn(), openExternal: vi.fn() };
  fetchNotifications.mockClear();
  try {
    await act(async () => root.render(createElement(NotificationsPage)));
    for (let visit = 1; visit <= 2; visit++) {
      await act(async () => setInstalledAccountHandoff({ ...handoff, uid: user.uid + 1 }));
      expect(fetchNotifications).toHaveBeenCalledTimes(query ? 0 : visit - 1);
      expect(host.querySelector('[data-competition-preferences], .ntf-search')).toBeNull();
      await act(async () => setInstalledAccountHandoff({ ...handoff }));
      expect(fetchNotifications).toHaveBeenCalledTimes(query ? 0 : visit);
      expect(host.querySelector(query ? '[data-competition-preferences]' : '.ntf-search')).not.toBeNull();
      await act(async () => setInstalledAccountHandoff(null));
      expect(host.querySelector('[data-competition-preferences], .ntf-search')).toBeNull();
    }
  } finally {
    await act(async () => root.unmount());
    setInstalledAccountHandoff(null);
    host.remove();
    window.name = name;
    window.history.replaceState(null, '', previous);
    vi.unstubAllGlobals();
  }
});

it('leaves the App shell in charge of the title and back link while preserving message settings', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(NotificationsPage)));
    expect(host.querySelector('.ntf-header h1')?.textContent).toBe('Notifications');
    expect(host.querySelector('.ntf-header a')).not.toBeNull();
    await act(async () => setInstalledShellNavigation(() => {}, 'account', true, true));
    expect(host.querySelector('.ntf-header')).toBeNull();
    expect(host.querySelector('.ntf-app-controls .ntf-search')).not.toBeNull();
    expect(host.querySelector('.ntf-app-controls button[aria-label="Notification settings"]')).not.toBeNull();
  } finally {
    await act(async () => root.unmount());
    setInstalledShellNavigation(null);
    host.remove();
    vi.unstubAllGlobals();
  }
});

it('opens the competition subscription directly without fetching or marking the inbox', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  fetchNotifications.mockClear();
  const previous = location.href;
  window.history.replaceState(null, '', '?settings=competition');
  setInstalledShellNavigation(() => {}, 'account', true, true);
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(NotificationsPage)));
    expect(host.querySelector('[data-competition-preferences]')).not.toBeNull();
    expect(host.querySelector('.ntf-header, .ntf-search')).toBeNull();
    expect(fetchNotifications).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
    setInstalledShellNavigation(null);
    window.history.replaceState(null, '', previous);
    host.remove();
    vi.unstubAllGlobals();
  }
});

it('previews only the requested monitor alert in a browser without marking it or navigating', async () => {
  vi.clearAllMocks();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const previous = location.href;
  window.history.replaceState(null, '', '/zh/notifications?open=42');
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const row = { id: 42, kind: 'monitor_alert', title: 'CubeRoot 流量巡检异常', excerpt: '原始提醒', link: '/notifications', read: false };
  fetchNotifications.mockResolvedValueOnce([{ ...row, id: 43, excerpt: '其他提醒' }, row]);
  try {
    await act(async () => root.render(createElement(NotificationsPage)));
    expect(fetchNotifications).toHaveBeenCalledExactlyOnceWith(50, { id: 42 });
    expect(host.textContent).toContain('原始提醒');
    expect(host.textContent).not.toContain('其他提醒');
    expect(markNotificationsRead).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
    host.remove();
    window.history.replaceState(null, '', previous);
    vi.unstubAllGlobals();
  }
});

it('retries the addressed alert after a delayed handoff and refreshes without changing the incident', async () => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('parent', { postMessage: vi.fn() });
  const previous = location.href;
  const name = window.name;
  window.name = 'cuberoot-mobile-account';
  window.history.replaceState(null, '', '/zh/notifications?open=42');
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const recover = vi.fn();
  window.addEventListener('cuberoot:embedded-account-handoff-missing', recover);
  const incident = { end: Date.parse('2026-12-24T17:10Z'), sources: [{ source: 'www', requests: 2255 }], vercel: {} };
  const row = { id: 42, kind: 'monitor_alert', title: 'CubeRoot 流量巡检异常', excerpt: '原始提醒', link: '/notifications',
    traffic: { incident, latest: null }, read: false };
  fetchNotifications.mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce([row])
    .mockResolvedValueOnce([{ ...row, traffic: { incident, latest: { ...incident, end: incident.end + 300000 } } }]);
  try {
    await act(async () => root.render(createElement(NotificationsPage)));
    await act(async () => vi.advanceTimersByTime(12000));
    expect(window.parent.postMessage).toHaveBeenCalledTimes(2);
    expect(window.parent.postMessage).toHaveBeenCalledWith({ type: 'cuberoot:mobile:request-init', surface: 'account' }, '*');
    expect(recover).toHaveBeenCalledTimes(1);
    expect(fetchNotifications).not.toHaveBeenCalled();
    await act(async () => setInstalledAccountHandoff({ uid: user.uid, replaceEntry: replace, openExternal: vi.fn() }));
    expect(markNotificationsRead).not.toHaveBeenCalled();
    await act(async () => host.querySelector<HTMLButtonElement>('.ntf-error button')!.click());
    expect(host.textContent).toContain('原始提醒');
    expect(host.textContent).toContain('01:05–01:10');
    await act(async () => host.querySelector<HTMLButtonElement>('.ntf-traffic button')!.click());
    expect(host.textContent).toContain('01:10–01:15');
    expect(host.textContent).toContain('01:05–01:10');
    expect(fetchNotifications.mock.calls.map(call => call[1].id)).toEqual([42, 42, 42]);
    expect(markNotificationsRead).toHaveBeenCalledExactlyOnceWith([42]);
    expect(replace).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
    window.removeEventListener('cuberoot:embedded-account-handoff-missing', recover);
    setInstalledAccountHandoff(null);
    host.remove();
    window.name = name;
    window.history.replaceState(null, '', previous);
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

const inboxRow = (id: number, read: boolean) => ({
  id, read, kind: 'monitor_alert', title: 'Alert ' + id, link: '/notifications',
  excerpt: 'Incident', createdAt: '2026-12-21T01:00:00Z',
});

it('isolates failed writes and ignores a stale inbox poll after a successful write', async () => {
  vi.clearAllMocks();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const rows = [inboxRow(1, false), inboxRow(2, false)];
  const poll = Promise.withResolvers<typeof rows>();
  const write = Promise.withResolvers<void>();
  fetchNotifications.mockResolvedValueOnce(rows).mockReturnValueOnce(poll.promise);
  markNotificationsRead.mockReturnValueOnce(write.promise);
  try {
    await act(async () => root.render(createElement(NotificationsPage)));
    await act(async () => { window.dispatchEvent(new Event('focus')); });
    expect(fetchNotifications).toHaveBeenCalledTimes(2);
    const toggles = host.querySelectorAll<HTMLButtonElement>('.ntf-read-toggle');
    await act(async () => toggles[0].click());
    expect(toggles[0].disabled).toBe(true);
    await act(async () => toggles[0].click());
    await act(async () => toggles[1].click());
    expect(markNotificationsRead.mock.calls).toEqual([[[1]], [[2]]]);
    await act(async () => poll.resolve(rows));
    expect(host.querySelector('.is-new')).toBeNull();
    await act(async () => write.reject(new Error('offline')));
    expect(toggles[0].getAttribute('aria-label')).toBe('Mark as read');
    expect(toggles[1].getAttribute('aria-label')).toBe('Mark as unread');
    expect(host.querySelector('[role=alert]')?.textContent).toContain('offline');
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});

it('allows marking older unread notifications and disables the action on an empty unread inbox', async () => {
  vi.clearAllMocks();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  unread = 1;
  fetchNotifications.mockResolvedValueOnce(Array.from({ length: 51 }, (_, i) => inboxRow(i + 1, true)));
  try {
    await act(async () => root.render(createElement(NotificationsPage)));
    const all = host.querySelector<HTMLButtonElement>('.ntf-mark-all-btn')!;
    expect(all.disabled).toBe(false);
    await act(async () => all.click());
    expect(markNotificationsRead.mock.calls).toEqual([[]]);
    // The badge refresh may still be pending when the user changes filters.
    const filter = Array.from(host.querySelectorAll('button')).find(b => b.textContent === 'Unread')!;
    await act(async () => filter.click());
    expect(host.querySelector('.ntf-empty')?.textContent).toContain('No unread notifications.');
    expect(all.disabled).toBe(true);
  } finally {
    unread = 0;
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
