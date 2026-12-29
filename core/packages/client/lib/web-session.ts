'use client';

import { decodeWebSession, type WebSessionUser } from '@cuberoot/shared/auth/web-session';
import { embeddedSessionHeader, enableToolsSessionScope, isInstalledToolsSession, webSessionStorageKey } from './embedded-session-scope';
import { uuidV4 } from './uuid';
import { persistItem } from './safe-storage';

export const WEB_SESSION_MARKER_KEY = 'cuberoot_web_session_marker';
const LOGOUT_KEY = 'cuberoot_web_logout';
const PREFIX = 'web-session:';
const RESERVATION_KEY = 'cuberoot_web_session_pending';
// The bridge may run two sequential 8s upstream calls. Bound the browser
// request too, so a dropped connection cannot hold the shared queue forever.
const SESSION_TIMEOUT_MS = 20_000;
export const webSessionEndpoint = process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_LOCAL_WORKSPACE === '1'
  ? '/api/local-employee-workspace/session' : '/api/web-session';
let revision = 0;
let logoutSequence = 0;
let legacyRead = false;
let legacyToken: string | null = null;
let cached: { marker: string; uid: number; token: string; expiresAt: number } | null = null;
let pending: { marker: string; promise: Promise<string> } | null = null;
let mutation: Promise<unknown> = Promise.resolve();
type SessionListener = (user: WebSessionUser | null, scope?: 'document') => void;
const listeners = new Set<SessionListener>();
let rejectedToolsMarker: string | undefined;

export function activateToolsWebSession(): boolean {
  if (!enableToolsSessionScope()) return false;
  revision++;
  cached = null;
  pending = null;
  legacyToken = null;
  legacyRead = true;
  return true;
}

export function subscribeWebSession(listener: SessionListener): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function readSessionKey(key: string): string {
  try { return localStorage.getItem(webSessionStorageKey(key)) ?? ''; } catch { return ''; }
}
function saveSessionKey(key: string, value: string): void {
  if (!persistItem(webSessionStorageKey(key), value) || readSessionKey(key) !== value) {
    throw new Error('Could not save your session marker.');
  }
}
// If the owning WebView was killed, let the last committed cookie be checked
// again after the maximum lock wait and network request have both elapsed.
function reservationMarker(): string {
  const value = readSessionKey(RESERVATION_KEY);
  const split = value.indexOf(':');
  return split > 0 && Number(value.slice(0, split)) > Date.now() ? value.slice(split + 1) : '';
}
function releaseReservation(marker: string): void {
  if (marker && reservationMarker() === marker) {
    try { localStorage.removeItem(webSessionStorageKey(RESERVATION_KEY)); } catch { /* storage unavailable */ }
  }
}
// Siblings must not restore an unfinished generation. The initiating document
// can join its own promise while the server is updating the cookie.
function markerFromStorage(reserved = reservationMarker()): string {
  if (reserved && pending?.marker === reserved) return reserved;
  const active = readSessionKey(WEB_SESSION_MARKER_KEY);
  if (active === rejectedToolsMarker) return '';
  return !reserved || reserved === active ? active : '';
}
function notify(user: WebSessionUser | null): void { listeners.forEach(listener => listener(user)); }
function removeLegacy(): void {
  legacyToken = null;
  for (const key of ['cuberoot_jwt', 'wca_access_token']) {
    try { localStorage.removeItem(webSessionStorageKey(key)); } catch { /* no new credentials are persisted */ }
  }
}
function forgetLocalWebSession(): void {
  revision++;
  cached = null;
  pending = null;
  legacyRead = true;
  removeLegacy();
  try { localStorage.removeItem(webSessionStorageKey(WEB_SESSION_MARKER_KEY)); } catch { /* unavailable storage */ }
  notify(null);
}
export function isWebSessionMarker(token: string): boolean { return token.startsWith(PREFIX); }

/** Synchronous identity marker for existing UI; it is never an API credential. */
export function getWebSessionMarker(): string {
  if (typeof window === 'undefined') return '';
  const reserved = reservationMarker();
  let marker = markerFromStorage(reserved);
  if (reserved) return marker;
  if (!legacyRead) {
    legacyRead = true;
    try { legacyToken = localStorage.getItem(webSessionStorageKey('cuberoot_jwt')); } catch { /* unavailable storage */ }
  }
  if (!marker && legacyToken) {
    marker = PREFIX + uuidV4();
    if (!persistItem(webSessionStorageKey(WEB_SESSION_MARKER_KEY), marker)) return '';
  }
  return marker;
}
function expiresAt(token: string): number {
  try {
    const exp = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp;
    if (typeof exp === 'number') return Math.min(exp * 1000, Date.now() + 15 * 60_000);
  } catch { /* response validation still requires a credential */ }
  return Date.now() + 14 * 60_000;
}
async function accept(
  response: Response, marker: string, expectedRevision: number,
  isCurrent: () => boolean = () => true, commit?: () => void,
): Promise<string> {
  if (!response.ok) throw new Error('Could not restore your session.');
  const body: unknown = await response.json();
  const session = decodeWebSession(body);
  if (!session || (body as { generation?: unknown }).generation !== marker.slice(PREFIX.length)) {
    throw new Error('Invalid web session response.');
  }
  if (!isCurrent()) throw new Error('Session request cancelled.');
  if (expectedRevision !== revision || markerFromStorage() !== marker) throw new Error('Session changed.');
  commit?.();
  cached = { marker, uid: session.user.uid, token: session.token, expiresAt: expiresAt(session.token) };
  removeLegacy();
  notify(session.user);
  return session.token;
}
// A Set-Cookie header takes effect even if the document later discards the response.
// Serialize writes across same-origin WebViews. A restore can also refresh a cookie.
function withSessionLock<T>(name: 'cookie' | 'handoff', action: () => Promise<T>, mode: LockMode = 'exclusive'): Promise<T> {
  if (!globalThis.navigator?.locks) return action();
  const key = webSessionStorageKey('cuberoot-session-' + name);
  // Older DOM declarations nest an async callback's Promise in the lock result.
  return Promise.resolve(navigator.locks.request(key, { mode, signal: sessionTimeout() }, action));
}

// Older WebViews have storage events but no Web Locks. Wait for the writer
// to release its reservation before verifying its account or deleting its cookie.
function waitForWriter(marker: string): Promise<void> {
  if (pending?.marker === marker) return pending.promise.then(() => undefined, () => undefined);
  return new Promise(resolve => {
    const done = () => {
      window.removeEventListener('storage', changed);
      clearTimeout(timer);
      resolve();
    };
    const changed = () => { if (reservationMarker() !== marker) done(); };
    const timer = setTimeout(done, SESSION_TIMEOUT_MS);
    window.addEventListener('storage', changed);
    changed();
  });
}

function sessionTimeout(): AbortSignal {
  if (typeof AbortSignal.timeout === 'function') return AbortSignal.timeout(SESSION_TIMEOUT_MS);
  const controller = new AbortController();
  setTimeout(() => controller.abort(), SESSION_TIMEOUT_MS);
  return controller.signal;
}

function enqueue<T>(action: () => Promise<T>): Promise<T> {
  const next = mutation.then(() => withSessionLock('cookie', action));
  mutation = next.catch(() => undefined);
  return next;
}

/** Keep the logout document alive until its queued cookie deletion has run. */
export function waitForWebSessionWrites(): Promise<unknown> { return mutation; }

function isBrowserAccess(token: string): boolean {
  try { return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).browserAccess === true; }
  catch { return false; }
}

/** Exchange a login credential for HttpOnly persistence and an in-memory access token. */
export async function establishWebSession(token: string, isCurrent: () => boolean = () => true): Promise<string> {
  const previousMarker = readSessionKey(WEB_SESSION_MARKER_KEY);
  const rotate = isBrowserAccess(token);
  if (rotate && (!previousMarker || reservationMarker())) throw new Error('No durable web session.');
  const generation = uuidV4();
  const marker = PREFIX + generation;
  const logout = readSessionKey(LOGOUT_KEY);
  const expectedRevision = ++revision;
  cached = null;
  // Keep the published key unchanged until Set-Cookie and payload validation
  // have completed. Even older WebViews only observe committed generations.
  saveSessionKey(RESERVATION_KEY, String(Date.now() + 2 * SESSION_TIMEOUT_MS) + ':' + marker);
  const ownsReservation = () => expectedRevision === revision && logout === readSessionKey(LOGOUT_KEY)
    && reservationMarker() === marker
    && readSessionKey(WEB_SESSION_MARKER_KEY) === previousMarker;
  let serverAccepted = false;
  const promise = enqueue(async () => {
    if (!ownsReservation()) throw new Error('Session changed.');
    const response = await fetch(webSessionEndpoint, {
      method: rotate ? 'PATCH' : 'POST', signal: sessionTimeout(), credentials: 'same-origin', cache: 'no-store',
      headers: { ...embeddedSessionHeader(), 'Content-Type': 'application/json', 'X-Web-Session': rotate ? previousMarker.slice(PREFIX.length) : generation },
      body: JSON.stringify({ token, generation }),
    });
    serverAccepted = response.ok;
    return accept(response, marker, expectedRevision, isCurrent, () => {
      if (!ownsReservation()) throw new Error('Session changed.');
      saveSessionKey(WEB_SESSION_MARKER_KEY, marker);
      releaseReservation(marker);
    });
  });
  pending = { marker, promise };
  try { await promise; return marker; }
  catch (error) {
    // Failed rotation can still use the previous cookie. If the server has
    // already replaced it, clear only the generation owned by this request.
    if (ownsReservation() && (!rotate || serverAccepted)) await discardSession().catch(() => undefined);
    throw error;
  } finally {
    releaseReservation(marker);
    if (pending?.promise === promise) pending = null;
  }
}

/** Best-effort background work may use an existing token without refreshing auth. */
export function peekWebAccessToken(marker: string): string | null {
  if (!isWebSessionMarker(marker)) return marker || null;
  return cached?.marker === marker && cached.expiresAt > Date.now() + 60_000 ? cached.token : null;
}

/** Resolve markers just before a request; temporary role-preview tokens pass through. */
export async function getWebAccessToken(token: string): Promise<string> {
  if (!isWebSessionMarker(token)) return token;
  if (markerFromStorage() !== token) throw new Error('Session changed.');
  if (cached?.marker === token && cached.expiresAt > Date.now() + 60_000) return cached.token;
  if (pending?.marker === token) return pending.promise;
  const expectedRevision = revision;
  const oldToken = legacyToken;
  const request = () => {
    if (expectedRevision !== revision || markerFromStorage() !== token) throw new Error('Session changed.');
    return fetch(webSessionEndpoint, {
      method: oldToken ? 'POST' : 'GET', signal: sessionTimeout(), credentials: 'same-origin', cache: 'no-store',
      headers: { ...embeddedSessionHeader(), 'X-Web-Session': token.slice(PREFIX.length), ...(oldToken ? { 'Content-Type': 'application/json' } : {}) },
      ...(oldToken ? { body: JSON.stringify({ token: oldToken, generation: token.slice(PREFIX.length) }) } : {}),
    });
  };
  const promise = (oldToken ? enqueue(request) : withSessionLock('cookie', request, 'shared')).then(response => {
    // A rejected cookie restore leaves no usable session for this marker. Do not
    // clear cookies or touch a newer login, and keep transient failures retryable.
    if (!oldToken && response.status === 401 && expectedRevision === revision && markerFromStorage() === token) {
      // The two installed public tabs share a marker but renew independently.
      // Whether this is the first restore or a renewal, only sign out this
      // document. Explicit logout still revokes the shared session.
      if (isInstalledToolsSession()) {
        cached = null;
        rejectedToolsMarker = token;
        listeners.forEach(listener => listener(null, 'document'));
      } else {
        forgetLocalWebSession();
      }
    }
    return accept(response, token, expectedRevision);
  });
  pending = { marker: token, promise };
  try { return await promise; }
  finally { if (pending?.promise === promise) pending = null; }
}

/** Invalidate locally before the asynchronous cookie deletion can finish. */
export function clearWebSession(): Promise<void> {
  // Invalidate even a ticket whose exchange began without a previous local session.
  persistItem(webSessionStorageKey(LOGOUT_KEY), String(Date.now()) + ':' + String(++logoutSequence));
  return discardSession();
}

/** Capture before redeeming a ticket. Another tab may sign out or finish the same
 * handoff during the exchange. Only a server-verified matching account can be reused. */
export function beginMiniProgramSession() {
  const sequence = logoutSequence;
  const logout = readSessionKey(LOGOUT_KEY);
  const signedOut = () => sequence !== logoutSequence || logout !== readSessionKey(LOGOUT_KEY);
  const initial = readSessionKey(WEB_SESSION_MARKER_KEY);
  return (uid: number, isCurrent: () => boolean, apply: () => Promise<boolean>) =>
    withSessionLock('handoff', async () => {
      const writer = reservationMarker();
      if (writer) await waitForWriter(writer);
      if (reservationMarker()) return false;
      if (!isCurrent() || signedOut()) return false;
      const current = markerFromStorage();
      // An expired cookie may have been cleared by startup restoration.
      if (!current || current === initial) return apply();
      await getWebAccessToken(current);
      return isCurrent() && !signedOut() && markerFromStorage() === current
        && cached?.marker === current && cached.uid === uid;
    });
}

function discardSession(): Promise<void> {
  const writer = reservationMarker();
  const marker = writer || readSessionKey(WEB_SESSION_MARKER_KEY);
  const waitForPeer = writer && pending?.marker !== writer && !globalThis.navigator?.locks;
  if (!waitForPeer) releaseReservation(marker);
  const generation = marker.slice(PREFIX.length);
  const headers = { ...embeddedSessionHeader(), 'X-Web-Session': generation };
  forgetLocalWebSession();
  return enqueue(async () => {
    if (waitForPeer && reservationMarker() === writer) await waitForWriter(writer);
    const response = await fetch(webSessionEndpoint, {
      method: 'DELETE', signal: sessionTimeout(), credentials: 'same-origin', cache: 'no-store', keepalive: true,
      headers,
    });
    if (!response.ok) throw new Error('Could not clear the session cookie.');
  });
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', event => {
    if (event.key !== null && event.key !== webSessionStorageKey(WEB_SESSION_MARKER_KEY)) return;
    // An earlier tab's queued event may arrive after this document took ownership.
    const current = markerFromStorage();
    if (current && (pending?.marker === current || cached?.marker === current)) return;
    revision++;
    cached = null;
    pending = null;
    legacyToken = null;
    legacyRead = true;
    if (!readSessionKey(WEB_SESSION_MARKER_KEY)) notify(null);
  });
}
