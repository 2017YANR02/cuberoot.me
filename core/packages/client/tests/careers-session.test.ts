// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { EMBEDDED_ACCOUNT_UNAUTHORIZED } from '@/lib/mobile-embed-auth';
import CareersManagement from '@/app/[lang]/admin/careers/CareersManagement';

const state = vi.hoisted(() => ({ marker: '', read: vi.fn(), notify: (_user: unknown) => {} }));
vi.mock('@/lib/auth-store', () => ({ useIsAdmin: () => true, getSessionToken: () => state.marker, getWcaToken: () => '' }));
vi.mock('@/lib/web-session', () => ({
  subscribeWebSession: (notify: typeof state.notify) => {
    state.notify = notify;
    return () => { state.notify = () => {}; };
  },
}));
vi.mock('@/lib/session-fetch', () => ({ sessionFetch: state.read }));
vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));
vi.mock('@/components/ContentSkeleton', () => ({ ContentSkeleton: () => null }));
vi.mock('@/components/AppLink', () => ({ default: () => null }));

it.each([401, 403])('handles a %i on the installed careers list and follows a new session for the same admin', async status => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const recover = vi.fn();
  window.addEventListener(EMBEDDED_ACCOUNT_UNAUTHORIZED, recover);
  state.marker = 'web-session:old';
  state.read.mockReset().mockResolvedValueOnce(Response.json({}, { status }))
    .mockResolvedValueOnce(Response.json({ applications: [], hasMore: false }));
  try {
    await act(async () => root.render(createElement(CareersManagement)));
    expect(recover).toHaveBeenCalledTimes(status === 401 ? 1 : 0);
    await act(async () => state.notify({ uid: 42 }));
    expect(state.read).toHaveBeenCalledTimes(1);
    state.marker = 'web-session:new';
    await act(async () => state.notify({ uid: 42 }));
    expect(state.read).toHaveBeenCalledTimes(2);
    expect(state.read.mock.calls[1][1].headers.Authorization).toBe('Bearer web-session:new');
    expect(host.textContent).toContain('暂无申请');
  } finally {
    await act(async () => root.unmount());
    window.removeEventListener(EMBEDDED_ACCOUNT_UNAUTHORIZED, recover);
    vi.unstubAllGlobals();
  }
});
