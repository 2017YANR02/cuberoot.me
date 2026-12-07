// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import NotificationsPage from '@/app/[lang]/notifications/page';
import { setInstalledShellNavigation } from '@/lib/installed-shell-navigation';

const { user, fetchNotifications } = vi.hoisted(() => ({ user: { uid: 1 }, fetchNotifications: vi.fn(async () => []) }));
vi.mock('@/hooks/useT', () => ({ useT: () => (_zh: string, en: string) => en }));
vi.mock('@/lib/auth-store', () => ({ useAuthUser: () => user, authActions: { login: vi.fn() } }));
vi.mock('@/components/PageBackLink', () => ({ default: () => createElement('a', { href: '/' }, 'Back') }));
vi.mock('@/app/[lang]/notifications/_CompetitionPreferences', () => ({ default: () => createElement('div', { 'data-competition-preferences': '' }) }));
vi.mock('@/app/[lang]/notifications/_RecordPreferences', () => ({ default: () => null }));
vi.mock('@/lib/notifications-api', () => ({ fetchNotifications, fetchEmailNotifyPref: async () => null }));
vi.mock('@/lib/notifications-unread', () => ({ refreshNotificationsUnread: vi.fn() }));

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
