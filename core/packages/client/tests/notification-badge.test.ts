// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { refreshNotificationsUnread, useNotificationsUnread } from '@/lib/notifications-unread';

type Account = { uid: number } | null;
let user: Account = { uid: 1 };
let change: (user: Account, previous: Account) => void;
const fetchUnread = vi.fn();
vi.mock('@/lib/auth-store', () => ({
  getAuthUser: () => user,
  subscribeAuthUser: (listener: typeof change) => { change = listener; },
}));
vi.mock('@/lib/notifications-api', () => ({ fetchUnreadNotifications: () => fetchUnread() }));

it('resets badges immediately on logout or account change and ignores late poll responses', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const switchTo = (next: Account) => {
    const previous = user;
    user = next;
    change(next, previous);
  };
  try {
    function Badge() { return useNotificationsUnread(); }
    await act(async () => root.render(createElement(Badge)));
    fetchUnread.mockResolvedValueOnce(4);
    await act(async () => { await refreshNotificationsUnread(); });
    expect(host.textContent).toBe('4');
    const old = Promise.withResolvers<number>();
    fetchUnread.mockReturnValueOnce(old.promise);
    const pending = refreshNotificationsUnread();
    act(() => switchTo({ uid: 2 }));
    expect(host.textContent).toBe('0');
    fetchUnread.mockResolvedValueOnce(2);
    await act(async () => { await refreshNotificationsUnread(); });
    await act(async () => { old.resolve(8); await pending; });
    expect(host.textContent).toBe('2');
    const poll = Promise.withResolvers<number>();
    fetchUnread.mockReturnValueOnce(poll.promise).mockResolvedValueOnce(1);
    const stale = refreshNotificationsUnread();
    await act(async () => { await refreshNotificationsUnread(); poll.resolve(2); await stale; });
    expect(host.textContent).toBe('1');
    act(() => switchTo(null));
    expect(host.textContent).toBe('0');
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
