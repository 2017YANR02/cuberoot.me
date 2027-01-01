import { apiUrl, directApiUrl, assistantStreamApiUrl } from './api-base';
import { embeddedSessionHeader } from './embedded-session-scope';
import { getWebAccessToken, webSessionEndpoint } from './web-session';
import { COMPETITION_WRITE_GATEWAY, isCompetitionWritePath } from '@cuberoot/shared/competition-write';

const WEB_SESSION_PREFIX = 'web-session:';
const PRIVATE_PAGE_ENDPOINTS = new Set(['/api/admin/team-activity', '/api/admin/interview', '/api/admin/recon-tests',
  '/api/admin/recon-video-runs', '/api/admin/traffic', '/api/identity-choice']);

function trustedSessionTarget(input: RequestInfo | URL): { url: URL; authSuffix?: string; competitionWrite?: true } | null {
  const base = typeof window === 'undefined' ? directApiUrl('/') : window.location.href;
  const target = new URL(input instanceof Request ? input.url : String(input), base);
  if (!['http:', 'https:'].includes(target.protocol) || target.username || target.password) return null;
  if (typeof window !== 'undefined' && target.origin === window.location.origin
    && target.pathname.startsWith(COMPETITION_WRITE_GATEWAY + '/')
    && isCompetitionWritePath(target.pathname.slice(COMPETITION_WRITE_GATEWAY.length))) {
    return { url: target, competitionWrite: true };
  }
  const assistant = new URL(assistantStreamApiUrl(), base);
  const assistantPath=target.pathname.slice(assistant.pathname.length);
  if (target.origin === assistant.origin && target.pathname.startsWith(assistant.pathname)
    && (assistantPath==='' || /^\/runs\/[0-9a-f-]{36}(?:\/cancel)?$/i.test(assistantPath) || /^\/conversations\/[0-9a-f-]{36}(?:\/(?:messages|stop|resume))?$/i.test(assistantPath))) return {url:target};
  const apiTargets = [new URL(apiUrl('/v1/'), base), new URL(directApiUrl('/v1/'), base)];
  const api = apiTargets.find(api => target.origin === api.origin && target.pathname.startsWith(api.pathname));
  if (api) {
    const path = target.pathname.slice(api.pathname.length);
    return { url: target, ...(path.startsWith('auth/') ? { authSuffix: path.slice('auth/'.length) } : {}) };
  }
  return typeof window !== 'undefined'
    && target.origin === window.location.origin
    && PRIVATE_PAGE_ENDPOINTS.has(target.pathname) ? { url: target } : null;
}

export async function getWebAccessTokenBeforeAbort(marker: string, signal?: AbortSignal | null): Promise<string> {
  signal?.throwIfAborted();
  if (!signal) return getWebAccessToken(marker);
  return new Promise<string>((resolve, reject) => {
    const abort = () => reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
    signal.addEventListener('abort', abort, { once: true });
    void getWebAccessToken(marker).then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}

export class WebSessionRestoreError extends Error {
  constructor(cause: unknown) {
    super(cause instanceof Error ? cause.message : String(cause), { cause });
  }
}

/** Resolve the web-only session marker without changing public or native Bearer requests. */
export function sessionFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  return fetchWithSession(input, init, false);
}

/** Use only on reads whose server route independently supports anonymous viewers. */
export function optionalSessionGet(
  input: string | URL, { headers, cache, signal }: Pick<RequestInit, 'headers' | 'cache' | 'signal'> = {},
): Promise<Response> {
  return fetchWithSession(input, { headers, cache, signal, credentials: 'omit' }, true);
}

async function fetchWithSession(input: RequestInfo | URL, init: RequestInit | undefined, allowGuest: boolean): Promise<Response> {
  const request = input instanceof Request ? input : null;
  const headers = new Headers(request?.headers);
  new Headers(init?.headers).forEach((value, key) => headers.set(key, value));
  const authorization = headers.get('Authorization');
  if (!authorization) return fetch(input, init);
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token?.startsWith(WEB_SESSION_PREFIX)) return fetch(input, init);
  // URL objects are mutable: bind validation and sending to the same URL before awaiting.
  const target = input instanceof URL ? input.href : input;
  const destination = trustedSessionTarget(target);
  if (!destination) throw new Error('Refusing to send session credentials outside the configured API.');
  const signal = init?.signal ?? request?.signal;
  const identityChoice = typeof window !== 'undefined'
    && destination.url.origin === window.location.origin && destination.url.pathname === '/api/identity-choice';
  let accessToken: string;
  try {
    accessToken = await getWebAccessTokenBeforeAbort(token, signal);
  } catch (error) {
    signal?.throwIfAborted();
    if (!allowGuest || destination.authSuffix !== undefined || destination.competitionWrite || PRIVATE_PAGE_ENDPOINTS.has(destination.url.pathname)) {
      throw new WebSessionRestoreError(error);
    }
    headers.delete('Authorization');
    return fetch(target, { ...init, headers, redirect: 'error' });
  }
  signal?.throwIfAborted();
  if (!accessToken || accessToken.startsWith(WEB_SESSION_PREFIX)) throw new Error('Web session did not provide an access token.');
  if (destination.authSuffix !== undefined || identityChoice || destination.competitionWrite) {
    if (typeof window === 'undefined') throw new Error('Web session account requests require a browser origin.');
    headers.set('X-Web-Session', token.slice(WEB_SESSION_PREFIX.length));
    headers.delete('X-Web-Session-Embedded');
    for (const [key, value] of Object.entries(embeddedSessionHeader())) headers.set(key, value);
    const bridgedInit: RequestInit = { ...init, headers, credentials: 'same-origin', redirect: 'error' };
    if (destination.competitionWrite) {
      headers.delete('Authorization');
      return fetch(target, bridgedInit);
    }
    if (destination.authSuffix !== undefined) {
      headers.delete('Authorization');
      const bridgeUrl = new URL(`${webSessionEndpoint}/account/${destination.authSuffix}`, window.location.origin);
      bridgeUrl.search = destination.url.search;
      // A Request carries its method/body/signal; preserve them when changing only its URL.
      return request
        ? fetch(new Request(bridgeUrl, new Request(request, bridgedInit)))
        : fetch(bridgeUrl.href, bridgedInit);
    }
    return fetch(target, bridgedInit);
  }
  headers.set('Authorization', `Bearer ${accessToken}`);
  // Do not retry mutations or follow redirects carrying credentials.
  return fetch(target, { ...init, headers, redirect: 'error' });
}
