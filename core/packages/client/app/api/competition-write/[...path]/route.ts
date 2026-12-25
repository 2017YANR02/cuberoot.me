import {
  COMPETITION_WRITE_GATEWAY, COMPETITION_WRITE_HEADER, COMPETITION_WRITE_LIMIT,
  competitionWriteKey, isCompetitionWritePath, signCompetitionWrite,
} from '@cuberoot/shared/competition-write';
import { apiUrl, SITE_READER_HEADERS } from '@/lib/api-base';
import { competitionWebOrigin, hasCompetitionSessionSeal } from '@/lib/competition-write-session';
import { readSessionJson, SessionRequestBodyError } from '@/lib/session-request-body';
import { browserAccessClaim, isSameOriginSessionRequest, PRIVATE_SESSION_HEADERS, readSessionCookie, sessionCookieName } from '@/lib/web-session-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function error(status: number, message: string): Response {
  return Response.json({ error: { message } }, { status, headers: PRIVATE_SESSION_HEADERS });
}

export async function POST(request: Request): Promise<Response> {
  if (!competitionWebOrigin(request) || !isSameOriginSessionRequest(request)) {
    return error(403, 'Official competition authorization is required');
  }
  const url = new URL(request.url);
  const path = url.pathname.slice(COMPETITION_WRITE_GATEWAY.length);
  if (!url.pathname.startsWith(COMPETITION_WRITE_GATEWAY + '/') || !isCompetitionWritePath(path)) {
    return error(404, 'Unsupported competition operation');
  }
  const secret = competitionWriteKey(process.env.COMPETITION_WRITE_SIGNING_KEY);
  if (!secret) return error(503, 'Competition signing is unavailable');
  const name = sessionCookieName(request);
  const stored = readSessionCookie(request, name);
  if (request.headers.has('Authorization') || !stored || browserAccessClaim(stored.token)
    || request.headers.get('X-Web-Session') !== stored.generation || !hasCompetitionSessionSeal(request, name, stored)) {
    return error(401, 'Official competition session required. Refresh this page or sign in again.');
  }
  const key = request.headers.get('Idempotency-Key')?.trim() ?? '';
  if (!/^[\x21-\x7e]{8,128}$/.test(key)) return error(400, 'Idempotency-Key must contain 8-128 visible ASCII characters');
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return error(415, 'Competition requests require JSON');
  }
  try {
    const value = await readSessionJson(request, COMPETITION_WRITE_LIMIT);
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return error(400, 'JSON object required');
    const body = JSON.stringify(value);
    const target = path + url.search;
    const proof = await signCompetitionWrite(secret, {
      method: 'POST', pathAndQuery: target, idempotencyKey: key, bearer: stored.token, body,
    });
    const response = await fetch(apiUrl(target), {
      method: 'POST',
      headers: { ...SITE_READER_HEADERS, Authorization: `Bearer ${stored.token}`, 'Content-Type': 'application/json',
        'Idempotency-Key': key, [COMPETITION_WRITE_HEADER]: proof },
      body, cache: 'no-store', redirect: 'error',
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(15_000)]),
    });
    const headers = new Headers(PRIVATE_SESSION_HEADERS);
    for (const key of ['Content-Type', 'Idempotency-Replayed', 'Retry-After']) {
      const value = response.headers.get(key);
      if (value) headers.set(key, value);
    }
    return new Response(response.body, { status: response.status, headers });
  } catch (cause) {
    return cause instanceof SessionRequestBodyError ? error(cause.status, cause.message) : error(503, 'Competition service is unavailable');
  }
}
