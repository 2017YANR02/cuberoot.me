// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const user = { uid: 7, wcaId: null, name: 'Canonical', avatar: '', avatarSource: 'auto', avatarPreset: null, isAdmin: false };
const access = 'short-access-token-for-memory';
const response = (generation: string, token = access) => new Response(JSON.stringify({ generation, token, user }));
const body = (init: RequestInit) => JSON.parse(String(init.body));
let session: typeof import('@/lib/web-session');
beforeEach(async () => {
  vi.resetModules(); localStorage.clear(); sessionStorage.clear();
  session = await import('@/lib/web-session');
});
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('HttpOnly web session client', () => {
  it.each(['', 'cuberoot-dev-dashboard'])('restores the site cookie in a same-origin iframe "%s" without signing out other tabs', async name => {
    const generation = crypto.randomUUID();
    const marker = 'web-session:' + generation;
    localStorage.setItem(session.WEB_SESSION_MARKER_KEY, marker);
    const frame = document.createElement('iframe');
    vi.stubGlobal('name', name);
    vi.stubGlobal('parent', {});
    vi.stubGlobal('frameElement', frame);
    vi.resetModules();
    const child = await import('@/lib/web-session');
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) =>
      new Headers(init.headers).has('X-Web-Session-Embedded')
        ? new Response(null, { status: 401 }) : response(generation));
    await expect(child.getWebAccessToken(marker)).resolves.toBe(access);
    expect(session.getWebSessionMarker()).toBe(marker);
  });

  it.each(['cuberoot-mobile-account', 'cuberoot-mobile-tools'])('keeps the embedded cookie in a same-origin App frame "%s"', async name => {
    vi.stubGlobal('parent', {});
    vi.stubGlobal('name', name);
    vi.stubGlobal('frameElement', document.createElement('iframe'));
    vi.resetModules();
    const scope = await import('@/lib/embedded-session-scope');
    expect(scope.embeddedSessionHeader()['X-Web-Session-Embedded']).toBe('1');
    if (name === 'cuberoot-mobile-tools') {
      expect(scope.enableToolsSessionScope()).toBe(true);
      expect(scope.embeddedSessionHeader()['X-Web-Session-Embedded']).toBe('tools');
    }
  });

  it('keeps a background timer from restoring the tools login before its cookie arrives', async () => {
    const previous = crypto.randomUUID();
    localStorage.setItem(session.WEB_SESSION_MARKER_KEY, 'web-session:' + previous);
    vi.resetModules();
    const timer = await import('@/lib/web-session');
    let cookie = previous;
    const fetcher = vi.fn(async (_: unknown, init: RequestInit): Promise<Response> => {
      if (init.method === 'POST') {
        // The tools WebView has sent POST, but the browser still has the previous cookie.
        const observed = timer.getWebSessionMarker();
        if (observed) await timer.getWebAccessToken(observed).catch(() => undefined);
        cookie = body(init).generation;
        return response(cookie);
      }
      return new Headers(init.headers).get('X-Web-Session') === cookie
        ? response(cookie) : new Response(null, { status: 401 });
    });
    vi.stubGlobal('fetch', fetcher);
    const login = session.establishWebSession('tools-login-credential');
    // An older mounted WebView can read this key directly.
    expect(localStorage.getItem(session.WEB_SESSION_MARKER_KEY)).toBe('web-session:' + previous);
    const joined = session.getWebAccessToken(session.getWebSessionMarker());
    const marker = await login;
    expect(await joined).toBe(access);
    expect(localStorage.getItem(session.WEB_SESSION_MARKER_KEY)).toBe(marker);
    expect(timer.getWebSessionMarker()).toBe(marker);
    expect(await timer.getWebAccessToken(marker)).toBe(access);
    expect(fetcher.mock.calls.map(([, init]) => init.method)).toEqual(['POST', 'GET']);
  });

  it('does not publish a pending login over a logout in another WebView', async () => {
    vi.resetModules();
    const timer = await import('@/lib/web-session');
    let logout!: Promise<void>;
    const fetcher = vi.fn(async (_: unknown, init: RequestInit): Promise<Response> => {
      if (init.method === 'DELETE') return new Response(null, { status: 204 });
      logout = timer.clearWebSession();
      return response(body(init).generation);
    });
    vi.stubGlobal('fetch', fetcher);
    await expect(session.establishWebSession('tools-login-credential')).rejects.toThrow('Session changed');
    window.dispatchEvent(new StorageEvent('storage', { key: 'cuberoot_web_session_pending' }));
    await logout;
    expect(session.getWebSessionMarker()).toBe('');
    expect(new Headers(fetcher.mock.calls[1][1].headers).get('X-Web-Session'))
      .toBe(body(fetcher.mock.calls[0][1]).generation);
  });

  it('ignores an interrupted WebView write once the request window closes', async () => {
    vi.useFakeTimers();
    const generation = crypto.randomUUID();
    localStorage.setItem(session.WEB_SESSION_MARKER_KEY, 'web-session:' + generation);
    localStorage.setItem('cuberoot_web_session_pending', (Date.now() + 40000) + ':web-session:' + crypto.randomUUID());
    expect(session.getWebSessionMarker()).toBe('');
    vi.advanceTimersByTime(40001);
    vi.stubGlobal('fetch', vi.fn(async () => response(generation)));
    expect(await session.getWebAccessToken(session.getWebSessionMarker())).toBe(access);
  });

  it('invalidates an unredeemed guest ticket on logout before any cookie exists', async () => {
    const commit = session.beginMiniProgramSession();
    vi.resetModules();
    const other = await import('@/lib/web-session');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 204 })));
    await other.clearWebSession();
    const apply = vi.fn(async () => true);
    expect(await commit(user.uid, () => true, apply)).toBe(false);
    expect(apply).not.toHaveBeenCalled();
  });

  it.each([7, 8])('serializes simultaneous WebViews and verifies identity before reusing uid %s', async uid => {
    const locks = new Map<string, Promise<unknown>>();
    vi.stubGlobal('navigator', { locks: {
      request(name: string, _options: unknown, run: () => Promise<unknown>) {
        const job = (locks.get(name) ?? Promise.resolve()).then(run);
        locks.set(name, job.catch(() => undefined));
        return job;
      },
    } });
    vi.resetModules();
    const other = await import('@/lib/web-session');
    let cookie = '';
    const fetcher = vi.fn(async (_: unknown, init: RequestInit) => {
      if (init.method === 'POST') cookie = body(init).generation;
      return response(cookie);
    });
    vi.stubGlobal('fetch', fetcher);
    const first = session.beginMiniProgramSession();
    const second = other.beginMiniProgramSession();
    const lateApply = vi.fn(async () => true);
    const results = await Promise.all([
      first(user.uid, () => true, async () => !!await session.establishWebSession('first')),
      second(uid, () => true, lateApply),
    ]);
    expect(results).toEqual([true, uid === user.uid]);
    expect(lateApply).not.toHaveBeenCalled();
    expect(fetcher.mock.calls.map(([, init]) => init.method)).toEqual(['POST', 'GET']);
  });

  it('waits for another writer on WebViews without Web Locks', async () => {
    vi.stubGlobal('navigator', {});
    const commit = session.beginMiniProgramSession();
    const generation = crypto.randomUUID();
    const marker = 'web-session:' + generation;
    const key = 'cuberoot_web_session_pending';
    localStorage.setItem(key, (Date.now() + 40000) + ':' + marker);
    const apply = vi.fn(async () => true);
    const fetcher = vi.fn(async () => response(generation));
    vi.stubGlobal('fetch', fetcher);
    const result = commit(user.uid, () => true, apply);
    expect(apply).not.toHaveBeenCalled();
    localStorage.setItem(session.WEB_SESSION_MARKER_KEY, marker);
    localStorage.removeItem(key);
    window.dispatchEvent(new StorageEvent('storage', { key }));
    expect(await result).toBe(true);
    expect(apply).not.toHaveBeenCalled();
    expect(fetcher).toHaveBeenCalledExactlyOnceWith('/api/web-session', expect.objectContaining({ method: 'GET' }));
  });

  it('uses secure randomness and a bounded request on older WebViews', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) });
    vi.stubGlobal('AbortSignal', {});
    const fetcher = vi.fn(async (_: unknown, init: RequestInit) => response(body(init).generation));
    vi.stubGlobal('fetch', fetcher);
    const marker = await session.establishWebSession('credential');
    expect(marker).toMatch(/^web-session:[0-9a-f-]{14}4[0-9a-f-]{3}-[89ab][0-9a-f-]{16}$/);
    vi.advanceTimersByTime(20000);
    expect(fetcher.mock.calls[0][1].signal?.aborted).toBe(true);
  });

  it('persists only the marker and resolves an in-memory access token', async () => {
    const fetcher = vi.fn(async (_: unknown, init: RequestInit) => response(body(init).generation));
    vi.stubGlobal('fetch', fetcher);
    const marker = await session.establishWebSession('long-login-credential');
    expect(localStorage.length).toBe(1);
    expect(localStorage.getItem(session.WEB_SESSION_MARKER_KEY)).toBe(marker);
    expect(await session.getWebAccessToken(marker)).toBe(access);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0][1]).toMatchObject({ credentials: 'same-origin', cache: 'no-store', method: 'POST' });
    expect(await session.getWebAccessToken('temporary-preview-token')).toBe('temporary-preview-token');
  });

  it('migrates an old JWT once and removes both persistent credentials after success', async () => {
    localStorage.setItem('cuberoot_jwt', 'legacy-login-credential');
    localStorage.setItem('wca_access_token', 'legacy-wca-credential');
    const fetcher = vi.fn(async (_: unknown, init: RequestInit) => response(body(init).generation));
    vi.stubGlobal('fetch', fetcher);
    const marker = session.getWebSessionMarker();
    expect(marker.startsWith('web-session:')).toBe(true);
    expect(await session.getWebAccessToken(marker)).toBe(access);
    expect(body(fetcher.mock.calls[0][1]).token).toBe('legacy-login-credential');
    expect(localStorage.getItem('cuberoot_jwt')).toBeNull();
    expect(localStorage.getItem('wca_access_token')).toBeNull();
  });

  it('single-flights restoration and refreshes before access expiry', async () => {
    const generation = crypto.randomUUID(), marker = `web-session:${generation}`;
    localStorage.setItem(session.WEB_SESSION_MARKER_KEY, marker);
    const token = `header.${btoa(JSON.stringify({ exp: Math.floor(Date.now()/1000) + 120 }))}.signature`;
    const fetcher = vi.fn(async () => response(generation, token));
    vi.stubGlobal('fetch', fetcher);
    expect(await Promise.all([session.getWebAccessToken(marker), session.getWebAccessToken(marker)])).toEqual([token, token]);
    expect(fetcher).toHaveBeenCalledTimes(1);
    vi.useFakeTimers(); vi.setSystemTime(Date.now()+70_000);
    await session.getWebAccessToken(marker);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(fetcher.mock.calls[0]).toEqual(['/api/web-session', expect.objectContaining({ method: 'GET', headers: { 'X-Web-Session': generation } })]);
  });

  it('rejects a late restoration after logout and never resurrects credentials', async () => {
    const generation = crypto.randomUUID(), marker = `web-session:${generation}`;
    localStorage.setItem(session.WEB_SESSION_MARKER_KEY, marker);
    let resolve!: (value: Response) => void;
    const fetcher = vi.fn((_: unknown, init: RequestInit) => init.method === 'GET'
      ? new Promise<Response>(r => { resolve = r; }) : Promise.resolve(new Response(null, { status: 204 })));
    vi.stubGlobal('fetch', fetcher);
    const restoring = session.getWebAccessToken(marker);
    const rejected = expect(restoring).rejects.toThrow('Session changed');
    await session.clearWebSession(); resolve(response(generation)); await rejected;
    expect(session.getWebSessionMarker()).toBe('');
    expect(localStorage.getItem('cuberoot_jwt')).toBeNull();
  });

  it('rejects cancelled login and cross-tab replacement responses', async () => {
    const fetcher = vi.fn(async (_: unknown, init: RequestInit) => init.method === 'DELETE' ? new Response(null, { status: 204 }) : response(body(init).generation));
    vi.stubGlobal('fetch', fetcher);
    await expect(session.establishWebSession('login-credential', () => false)).rejects.toThrow('cancelled');
    expect(session.getWebSessionMarker()).toBe('');
    expect(fetcher.mock.calls[1][1].method).toBe('DELETE');
    const oldMarker = await session.establishWebSession('login-credential');
    localStorage.setItem(session.WEB_SESSION_MARKER_KEY, `web-session:${crypto.randomUUID()}`);
    window.dispatchEvent(new StorageEvent('storage', { key: session.WEB_SESSION_MARKER_KEY }));
    await expect(session.getWebAccessToken(oldMarker)).rejects.toThrow('Session changed');
  });

  it('fails closed when migration fails instead of returning the old bearer', async () => {
    localStorage.setItem('cuberoot_jwt', 'legacy-login-credential');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 401 })));
    await expect(session.getWebAccessToken(session.getWebSessionMarker())).rejects.toThrow();
    expect(localStorage.getItem('cuberoot_jwt')).toBe('legacy-login-credential');
  });

  it('keeps the marker on a temporary failure, then clears only local state on a rejected cookie restore', async () => {
    const marker = `web-session:${crypto.randomUUID()}`;
    localStorage.setItem(session.WEB_SESSION_MARKER_KEY, marker);
    const onSession = vi.fn();
    session.subscribeWebSession(onSession);
    const fetcher = vi.fn().mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(null, { status: 401 }));
    vi.stubGlobal('fetch', fetcher);
    await expect(session.getWebAccessToken(marker)).rejects.toThrow();
    expect(session.getWebSessionMarker()).toBe(marker);
    expect(onSession).not.toHaveBeenCalled();
    await expect(session.getWebAccessToken(marker)).rejects.toThrow();
    expect(session.getWebSessionMarker()).toBe('');
    expect(onSession).toHaveBeenCalledExactlyOnceWith(null);
    expect(fetcher.mock.calls.map(([, init]) => init.method)).toEqual(['GET', 'GET']);
  });

  it.each(['restore', 'renew'])('isolates an installed tools %s rejection from a verified sibling', async phase => {
    vi.stubGlobal('parent', {});
    vi.stubGlobal('name', 'cuberoot-mobile-tools');
    vi.resetModules();
    const visible = await import('@/lib/web-session');
    expect(visible.activateToolsWebSession()).toBe(true);
    const profile = 'wca_user.installed-tools';
    const fetcher = vi.fn(async (_url: string, init: RequestInit) => {
      if (init.method === 'POST') return response(body(init).generation);
      if (init.method === 'DELETE') return new Response(null, { status: 204 });
      return new Response(null, { status: 401 });
    });
    vi.stubGlobal('fetch', fetcher);
    const marker = await visible.establishWebSession('tools-login-credential');
    localStorage.setItem(profile, JSON.stringify(user));
    vi.resetModules();
    const sibling = await import('@/lib/web-session');
    const auth = await import('@/lib/auth-store');
    expect(auth.getAuthUser()?.uid).toBe(user.uid);
    if (phase === 'renew') {
      const short = `header.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 40 }))}.signature`;
      fetcher.mockResolvedValueOnce(response(marker.slice('web-session:'.length), short));
      await expect(sibling.getWebAccessToken(marker)).resolves.toBe(short);
    }
    const savedProfile = localStorage.getItem(profile);
    await expect(sibling.getWebAccessToken(marker)).rejects.toThrow();
    expect(sibling.getWebSessionMarker()).toBe('');
    expect(auth.getAuthUser()).toBeNull();
    await expect(sibling.getWebAccessToken(marker)).rejects.toThrow('Session changed');
    expect(fetcher).toHaveBeenCalledTimes(phase === 'renew' ? 3 : 2);
    expect(visible.getWebSessionMarker()).toBe(marker);
    expect(visible.peekWebAccessToken(marker)).toBe(access);
    expect(JSON.parse(savedProfile!).uid).toBe(user.uid);
    expect(localStorage.getItem(profile)).toBe(savedProfile);
    const next = await sibling.establishWebSession('second-tools-credential');
    expect(sibling.getWebSessionMarker()).toBe(next);
    await sibling.clearWebSession();
    expect(visible.getWebSessionMarker()).toBe('');
    expect(localStorage.getItem(profile)).toBeNull();
  });

  it('does not clear a newer sign-in on a late rejected restore', async () => {
    const marker = `web-session:${crypto.randomUUID()}`;
    localStorage.setItem(session.WEB_SESSION_MARKER_KEY, marker);
    let completeRestore!: (result: Response) => void;
    vi.stubGlobal('fetch', vi.fn((_: unknown, init: RequestInit) => init.method === 'GET'
      ? new Promise<Response>(resolve => { completeRestore = resolve; }) : Promise.resolve(response(body(init).generation))));
    const rejected = expect(session.getWebAccessToken(marker)).rejects.toThrow();
    const nextMarker = await session.establishWebSession('next-login');
    completeRestore(new Response(null, { status: 401 }));
    await rejected;
    expect(session.getWebSessionMarker()).toBe(nextMarker);
    expect(await session.getWebAccessToken(nextMarker)).toBe(access);
  });
});

it('rotates a short account response using only its existing cookie generation', async () => {
  const previousGeneration = crypto.randomUUID();
  localStorage.setItem(session.WEB_SESSION_MARKER_KEY, `web-session:${previousGeneration}`);
  const short = `header.${btoa(JSON.stringify({ browserAccess: true, uid: 7 }))}.signature`;
  const fetcher = vi.fn(async (_: unknown, init: RequestInit) => response(body(init).generation));
  vi.stubGlobal('fetch', fetcher);
  const marker = await session.establishWebSession(short);
  expect(fetcher.mock.calls[0][1]).toMatchObject({ method: 'PATCH', headers: { 'X-Web-Session': previousGeneration } });
  expect(body(fetcher.mock.calls[0][1]).generation).toBe(marker.slice('web-session:'.length));
  expect(marker).not.toBe(`web-session:${previousGeneration}`);
  expect(localStorage.getItem('cuberoot_jwt')).toBeNull();
});

it('does not exchange a short token for a durable login without a marker', async () => {
  const short = `header.${btoa(JSON.stringify({ browserAccess: true, uid: 7 }))}.signature`;
  const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
  await expect(session.establishWebSession(short)).rejects.toThrow('No durable web session');
  expect(fetcher).not.toHaveBeenCalled();
});

it('restores the existing session after a temporary rotation failure', async () => {
  const generation = crypto.randomUUID();
  const previous = `web-session:${generation}`;
  localStorage.setItem(session.WEB_SESSION_MARKER_KEY, previous);
  const short = `header.${btoa(JSON.stringify({ browserAccess: true, uid: 7 }))}.signature`;
  const fetcher = vi.fn(async (_: unknown, init: RequestInit) =>
    init.method === 'PATCH' ? new Response(null, { status: 503 }) : response(generation));
  vi.stubGlobal('fetch', fetcher);
  await expect(session.establishWebSession(short)).rejects.toThrow();
  expect(session.getWebSessionMarker()).toBe(previous);
  expect(await session.getWebAccessToken(previous)).toBe(access);
  expect(fetcher.mock.calls.map(([, init]) => init.method)).toEqual(['PATCH', 'GET']);
});
