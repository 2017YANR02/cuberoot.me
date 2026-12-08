// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getAuthUser, getSessionToken } from '@/lib/auth-store';
import { getWebAccessTokenBeforeAbort } from '@/lib/session-fetch';
import { reportDevCommunicationReady, useDevCommunicationSession } from '@/app/[lang]/workspace/DevCommunicationSession';

vi.mock('@/lib/auth-store', () => ({
  applySession: vi.fn(),
  authActions: { logout: vi.fn() },
  getAuthUser: vi.fn(() => null),
  getSessionToken: vi.fn(() => ''),
}));
vi.mock('@/lib/session-fetch', () => ({ getWebAccessTokenBeforeAbort: vi.fn() }));

const postMessage = vi.fn();
let root: ReturnType<typeof createRoot>;
let container: HTMLDivElement;

function Gate({ signedIn, children }: { signedIn: boolean; children: ReactNode }) {
  return useDevCommunicationSession(true, signedIn) ? null : children;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('webkit', { messageHandlers: { workbenchStaffSession: { postMessage } } });
  vi.mocked(getSessionToken).mockReturnValue('web-session:test');
  vi.mocked(getAuthUser).mockReturnValue(null);
  container = document.createElement('div');
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

it('keeps an unresolved login snapshot out of the cold-start view and bridge', async () => {
  let finish!: (token: string) => void;
  vi.mocked(getWebAccessTokenBeforeAbort).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  await act(async () => root.render(createElement(Gate, { signedIn: false, children: 'Sign in' })));
  expect(container.textContent).toBe('');
  expect(postMessage).not.toHaveBeenCalled();

  await act(async () => {
    root.render(createElement(Gate, { signedIn: true, children: 'Collaboration' }));
    finish('access-token');
  });
  expect(container.textContent).toBe('Collaboration');
  expect(postMessage).not.toHaveBeenCalled();
});

it.each([true, false])('distinguishes an expired session from a retryable restore failure (%s)', async expired => {
  vi.mocked(getWebAccessTokenBeforeAbort).mockImplementationOnce(async () => {
    if (expired) vi.mocked(getSessionToken).mockReturnValue('');
    throw new Error('Could not restore');
  });
  await act(async () => root.render(createElement(Gate, { signedIn: false, children: 'Sign in' })));
  expect(container.textContent).toBe(expired ? 'Sign in' : '');
  expect(postMessage.mock.calls).toEqual([[expired ? 'guest' : 'unavailable']]);
});

it('signals readiness even when the hidden WebView cannot run animation frames', () => {
  const requestFrame = vi.fn(() => 1);
  vi.stubGlobal('requestAnimationFrame', requestFrame);
  reportDevCommunicationReady();
  expect(postMessage).toHaveBeenCalledExactlyOnceWith('ready');
  expect(requestFrame).not.toHaveBeenCalled();
});
