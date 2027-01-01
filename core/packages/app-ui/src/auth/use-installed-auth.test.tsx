// @vitest-environment jsdom

import { act, StrictMode, useEffect } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { InstalledAuthClient } from './installed-auth';
import { AccountHome } from './AccountHome';
import { useInstalledAuth, type InstalledAuthPort } from './use-installed-auth';

describe('useInstalledAuth', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
  });

  it('keeps the ticket callback stable across renders and handles listener failure', async () => {
    const callbacks: Array<() => Promise<unknown>> = [];
    const client = {
      subscribeSession: () => () => {},
      restore: vi.fn(async () => null),
      issueWebSessionTicket: vi.fn(),
    } as unknown as InstalledAuthClient;
    const port: InstalledAuthPort = {
      client,
      getLaunchUrls: vi.fn(async () => []),
      listen: vi.fn(async () => { throw new Error('unavailable'); }),
    };

    function Harness({ tick }: { tick: number }) {
      const auth = useInstalledAuth('en', port);
      useEffect(() => { callbacks.push(auth.issueWebSessionTicket); });
      return <output>{`${tick}:${auth.error}`}</output>;
    }

    await act(async () => root.render(<Harness tick={1} />));
    await act(async () => root.render(<Harness tick={2} />));

    expect(container.textContent).toBe('2:true');
    expect(callbacks.at(-1)).toBe(callbacks.at(-2));
  });

  it('reports a callback failure after the browser-open promise has already resolved', async () => {
    let callback: ((url: string) => void) | undefined;
    let login: (() => Promise<void>) | undefined;
    const client = {
      subscribeSession: () => () => {},
      restore: vi.fn(async () => null),
      start: vi.fn(async () => undefined),
      finish: vi.fn(async () => { throw new Error('mobile auth request unavailable'); }),
    } as unknown as InstalledAuthClient;
    const port: InstalledAuthPort = {
      client,
      getLaunchUrls: async () => [],
      listen: async (listener) => { callback = listener; return { remove: async () => undefined }; },
    };
    function Harness() {
      const auth = useInstalledAuth('en', port);
      login = auth.login;
      return <output>{`${auth.busy}:${auth.error}`}</output>;
    }
    await act(async () => root.render(<Harness />));
    await act(async () => login?.());
    expect(container.textContent).toBe('false:false');
    await act(async () => callback?.('me.cuberoot.app://auth/callback'));
    expect(container.textContent).toBe('false:true');
  });
  it('does not replace a successful callback with a late startup restore failure', async () => {
    let callback: ((url: string) => void) | undefined;
    let rejectRestore!: (reason: Error) => void;
    const session = { token: 'synthetic-session', user: { uid: 42 } };
    const client = {
      subscribeSession: () => () => {},
      restore: vi.fn(() => new Promise((_resolve, reject) => { rejectRestore = reject; })),
      finish: vi.fn(async () => session),
    } as unknown as InstalledAuthClient;
    const port: InstalledAuthPort = {
      client, getLaunchUrls: async () => [],
      listen: async (listener) => { callback = listener; return { remove: async () => undefined }; },
    };
    function Harness() {
      const auth = useInstalledAuth('en', port);
      return <output>{`${auth.error}:${auth.session?.user.uid}`}</output>;
    }
    await act(async () => root.render(<Harness />));
    await act(async () => callback?.('me.cuberoot.app://auth/callback'));
    expect(container.textContent).toBe('false:42');
    await act(async () => rejectRestore(new Error('startup storage unavailable')));
    expect(container.textContent).toBe('false:42');
  });

  it.each(['success', 'failure'])('ignores a late provider %s after another sign-in commits', async outcome => {
    const current = { token: 'current', user: { uid: 42 } };
    let receive!: (url: string) => void;
    let publish!: (session: typeof current, change: 'commit') => void;
    let finish!: () => void;
    const client = {
      subscribeSession(listener: typeof publish) { publish = listener; return () => {}; },
      restore: async () => null,
      finish: () => new Promise((resolve, reject) => {
        finish = () => outcome === 'failure' ? reject(new Error('network timeout'))
          : resolve({ token: 'earlier', user: { uid: 7 } });
      }),
    };
    const port: InstalledAuthPort = {
      client: client as unknown as InstalledAuthClient,
      getLaunchUrls: async () => [],
      listen: async listener => { receive = listener; return { remove: async () => {} }; },
    };
    function Harness() {
      const auth = useInstalledAuth('en', port);
      return <output>{`${auth.busy}:${auth.error}:${auth.session?.user.uid}`}</output>;
    }
    await act(async () => root.render(<Harness />));
    await act(async () => receive('me.cuberoot.app://auth/callback'));
    await act(async () => publish(current, 'commit'));
    expect(container.textContent).toBe('false:false:42');
    await act(async () => finish());
    expect(container.textContent).toBe('false:false:42');
  });

  it('accepts a one-shot launch URL consumed by the first Strict Mode effect', async () => {
    const session = { token: 'test-session', user: { uid: 42 } };
    const listeners = new Set<(value: typeof session, change: 'commit') => void>();
    let finish!: () => void;
    let finishRestore!: () => void;
    const client = {
      subscribeSession(listener: (value: typeof session, change: 'commit') => void) {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      restore: () => new Promise(resolve => { finishRestore = () => resolve(null); }),
      finish: () => new Promise(resolve => {
        finish = () => {
          for (const listener of listeners) listener(session, 'commit');
          resolve(session);
        };
      }),
    };
    const port: InstalledAuthPort = {
      client: client as unknown as InstalledAuthClient,
      getLaunchUrls: vi.fn().mockResolvedValueOnce(['one-shot-url']).mockResolvedValue([]),
      listen: async () => ({ remove: async () => {} }),
    };
    function Harness() {
      const auth = useInstalledAuth('en', port);
      return <output>{auth.session?.user.uid ?? 'guest'}</output>;
    }
    await act(async () => root.render(<StrictMode><Harness /></StrictMode>));
    await act(async () => finish());
    await act(async () => finishRestore());
    expect(container.textContent).toBe('42');
  });

  it('shows an account read failure and recovers the signed-in home through Retry', async () => {
    const session = { token: 'synthetic-session', user: { uid: 42, name: 'Test account' } };
    const restore = vi.fn()
      .mockRejectedValueOnce(new Error('storage unavailable'))
      .mockRejectedValueOnce(new Error('storage still unavailable'))
      .mockResolvedValueOnce(session);
    const port: InstalledAuthPort = {
      client: { restore, subscribeSession: () => () => {} } as unknown as InstalledAuthClient,
      getLaunchUrls: async () => [],
      listen: async () => ({ remove: async () => undefined }),
    };
    function Harness() {
      const auth = useInstalledAuth('en', port);
      return <AccountHome auth={auth} language="en" page="home" onNavigate={() => {}}
        choiceBack={{ current: null }} onLinkWca={async () => {}}
        onSettings={() => {}} onLogout={() => {}} openPolicy={() => {}} />;
    }
    await act(async () => root.render(<Harness />));
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('Could not read your account');
    expect(container.textContent).not.toContain('Sign in / up');
    expect(container.querySelector('.installed-account-header button[aria-label="Settings"]')).not.toBeNull();
    const clickRetry = () => Array.from(container.querySelectorAll('button')).find(button => button.textContent === 'Retry')!.click();
    await act(async () => clickRetry());
    expect(container.querySelector('[role="alert"]')).not.toBeNull();
    await act(async () => clickRetry());
    expect(restore).toHaveBeenCalledTimes(3);
    expect(container.querySelector('[role="alert"]')).toBeNull();
    expect(container.textContent).toContain('Test account');
    expect(container.textContent).toContain('My space');
  });
});
