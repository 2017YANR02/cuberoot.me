// /api/google-verify — 墙外 Google 验真中继(必须由 Vercel 服务,不能落到自有云服务器)。
//
// 为什么存在:自有云服务器(api.cuberoot.me 后端所在)出网到 Google 全域被墙,无法自己
// 回调 Google userinfo 或拉取 Google JWKS 验真。Vercel 函数跑在墙外,到 Google 无障碍,故:
//   - 网页端:浏览器拿到 access_token → POST 到本路由 → 向 Google userinfo 验真
//   - 安卓原生端:Credential Manager 拿到 idToken(+ nonce) → POST 到本路由 → 用 Google JWKS 验 RS256 签名与 aud/iss/exp/nonce
//   → 两者均用 GOOGLE_RELAY_SECRET 签一个 HS256 短期断言(exp 120s,iss=cuberoot-google-relay)
//   → 客户端把断言发给 /v1/auth/google | /link/google,后端只验断言签名,永不碰 Google。
//
// GOOGLE_RELAY_SECRET 必须与后端 .env 的同名值逐字一致(此路由签、后端 utils/google.ts 验)。
// 部署:该路由随主站部署到 Vercel;自有服务器上同名路由虽也存在但浏览器永不打到(入口锁 edge 子域)。

import crypto, { type JsonWebKey } from 'node:crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 15;

const RELAY_ISS = 'cuberoot-google-relay';
const GOOGLE_CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const GOOGLE_ISSUERS = new Set(['https://accounts.google.com', 'accounts.google.com']);
// Public Web OAuth Client ID (also published by GET /v1/auth/providers); override via GOOGLE_CLIENT_ID env.
const DEFAULT_GOOGLE_CLIENT_ID = '610247022671-3pqkeqkbkdq7dog6c9ubvfvploc94p9h.apps.googleusercontent.com';

// 允许发起验真的站点与原生 App WebView origin(跨域到本中继,需放行 + 处理预检)。
const ALLOWED_ORIGINS = new Set([
  'https://cuberoot.me',
  'https://www.cuberoot.me',
  'https://next.cuberoot.me',
  'https://localhost',
  'capacitor://localhost',
  'http://127.0.0.1:3000',
  'http://localhost:3000',
]);

function corsHeaders(origin: string | null): Record<string, string> {
  const allow = origin && ALLOWED_ORIGINS.has(origin) ? origin : 'https://cuberoot.me';
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
}

function b64url(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64url');
}

/** 手写 HS256 JWT(无需引 jsonwebtoken 到浏览器包);后端 jwt.verify 可正常校验。 */
function signHs256(payload: Record<string, unknown>, secret: string): string {
  const data = `${b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${b64url(JSON.stringify(payload))}`;
  const sig = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function json(body: unknown, status: number, extra: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra },
  });
}

type GoogleJwk = JsonWebKey & { kid: string; alg?: string; use?: string };
let jwksCache: { fetchedAt: number; expiresAt: number; keys: GoogleJwk[] } | null = null;
let jwksFetch: Promise<GoogleJwk[]> | null = null;

async function fetchGoogleJwks(refresh = false): Promise<GoogleJwk[]> {
  if (jwksCache && jwksCache.expiresAt > Date.now()
    && (!refresh || Date.now() - jwksCache.fetchedAt < 60_000)) {
    return jwksCache.keys;
  }
  if (jwksFetch) return jwksFetch;
  jwksFetch = (async () => {
    const res = await fetch(GOOGLE_CERTS_URL, { signal: AbortSignal.timeout(10_000), redirect: 'error' });
    if (!res.ok) throw new Error('google_certs_unavailable');
    const body = (await res.json()) as { keys?: GoogleJwk[] };
    if (!Array.isArray(body.keys) || !body.keys.length || body.keys.length > 20) {
      throw new Error('google_certs_unavailable');
    }
    const keys = body.keys.filter(
      (k) => k.kty === 'RSA' && typeof k.kid === 'string' && typeof k.n === 'string' && typeof k.e === 'string',
    );
    jwksCache = { keys, fetchedAt: Date.now(), expiresAt: Date.now() + 3600_000 };
    return keys;
  })();
  try { return await jwksFetch; } finally { jwksFetch = null; }
}

interface GoogleIdentityInfo {
  sub?: string;
  email?: string;
  name?: string;
  picture?: string;
}

async function verifyGoogleIdToken(
  idToken: string,
  expectedNonce: string | undefined,
  expectedClientId: string,
): Promise<GoogleIdentityInfo> {
  const parts = idToken.split('.');
  if (parts.length !== 3 || idToken.length > 8192) throw new Error('invalid_token');
  const [headerPart, payloadPart, sigPart] = parts;
  let header: { alg?: unknown; kid?: unknown };
  let payload: {
    iss?: unknown; aud?: unknown; sub?: unknown; exp?: unknown; iat?: unknown;
    nonce?: unknown; email?: unknown; name?: unknown; picture?: unknown;
  };
  try {
    header = JSON.parse(Buffer.from(headerPart, 'base64url').toString('utf8')) as typeof header;
    payload = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8')) as typeof payload;
  } catch {
    throw new Error('invalid_token');
  }
  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    throw new Error('invalid_token');
  }
  let key = (await fetchGoogleJwks()).find((k) => k.kid === header.kid);
  if (!key) key = (await fetchGoogleJwks(true)).find((k) => k.kid === header.kid);
  if (!key) throw new Error('invalid_token');

  const publicKey = crypto.createPublicKey({ key, format: 'jwk' });
  const ok = crypto.verify(
    'RSA-SHA256',
    Buffer.from(`${headerPart}.${payloadPart}`, 'utf8'),
    publicKey,
    Buffer.from(sigPart, 'base64url'),
  );
  if (!ok) throw new Error('invalid_token');

  const now = Math.floor(Date.now() / 1000);
  if (typeof payload.iss !== 'string' || !GOOGLE_ISSUERS.has(payload.iss)
    || payload.aud !== expectedClientId
    || typeof payload.sub !== 'string' || !payload.sub || payload.sub.length > 320
    || typeof payload.exp !== 'number' || payload.exp <= now
    || typeof payload.iat !== 'number' || payload.iat > now + 60) {
    throw new Error('invalid_token');
  }
  if (expectedNonce !== undefined && payload.nonce !== expectedNonce) {
    throw new Error('invalid_token');
  }
  return {
    sub: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : undefined,
    name: typeof payload.name === 'string' ? payload.name : undefined,
    picture: typeof payload.picture === 'string' ? payload.picture : undefined,
  };
}

export function OPTIONS(req: Request): Response {
  return new Response(null, { status: 204, headers: corsHeaders(req.headers.get('origin')) });
}

export async function POST(req: Request): Promise<Response> {
  const cors = corsHeaders(req.headers.get('origin'));
  const relaySecret = process.env.GOOGLE_RELAY_SECRET || '';
  if (!relaySecret) return json({ error: 'relay not configured' }, 503, cors);

  const { accessToken, idToken, nonce } = (await req.json().catch(() => ({}))) as {
    accessToken?: unknown;
    idToken?: unknown;
    nonce?: unknown;
  };
  const expectedNonce = typeof nonce === 'string' && nonce.length > 0 ? nonce : undefined;

  let info: GoogleIdentityInfo;
  if (typeof idToken === 'string' && idToken.length > 0) {
    const clientId = (process.env.GOOGLE_CLIENT_ID || DEFAULT_GOOGLE_CLIENT_ID).trim();
    try {
      info = await verifyGoogleIdToken(idToken, expectedNonce, clientId);
    } catch (err) {
      const unavailable = err instanceof Error && err.message === 'google_certs_unavailable';
      return json({ error: unavailable ? 'google verification failed' : 'invalid Google token' }, unavailable ? 502 : 401, cors);
    }
  } else if (typeof accessToken === 'string' && accessToken.length > 0) {
    try {
      const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) return json({ error: 'invalid Google token' }, 401, cors);
      info = (await res.json()) as GoogleIdentityInfo;
    } catch {
      return json({ error: 'google verification failed' }, 502, cors);
    }
  } else {
    return json({ error: 'accessToken or idToken required' }, 400, cors);
  }
  if (!info?.sub) return json({ error: 'invalid Google token' }, 401, cors);

  const now = Math.floor(Date.now() / 1000);
  const assertion = signHs256(
    { sub: info.sub, email: info.email, name: info.name, picture: info.picture, iss: RELAY_ISS, iat: now, exp: now + 120 },
    relaySecret,
  );
  return json({ assertion }, 200, cors);
}
