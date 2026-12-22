// @vitest-environment jsdom
import { act, createElement, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import MobileAuthPage from '@/app/auth/mobile/page';

const state = vi.hoisted(() => ({ uid: 42, ticket: vi.fn() }));
vi.mock('@/lib/auth-store', () => ({
  getSessionToken: () => 'browser-' + state.uid,
  getAuthUser: () => ({ uid: state.uid, name: 'Account ' + state.uid }),
}));
vi.mock('@/lib/identity-choice', () => ({ getIdentityChoice: () => null }));
vi.mock('@/lib/mobile-auth-handoff', () => ({
  decodeMobileAuthRequest: () => ({ provider: 'wca' }),
  issueMobileAuthTicket: state.ticket,
}));
vi.mock('@/i18n/tr', () => ({ tr: ({ en }: { en: string }) => en }));

it('requires fresh confirmation if the browser switches accounts before returning to the app', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(StrictMode, null, createElement(MobileAuthPage))));
    expect(host.textContent).toContain('Account 42');
    expect(state.ticket).not.toHaveBeenCalled();
    state.uid = 73;
    await act(async () => host.querySelector('button')!.click());
    expect(host.textContent).toContain('Account 73');
    expect(state.ticket).not.toHaveBeenCalled();
    state.ticket.mockRejectedValueOnce(new Error('offline'));
    await act(async () => host.querySelector('button')!.click());
    expect(state.ticket).toHaveBeenCalledExactlyOnceWith({ provider: 'wca' }, 'browser-73', undefined, 73);
    expect(host.textContent).toContain('Please try again');
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
