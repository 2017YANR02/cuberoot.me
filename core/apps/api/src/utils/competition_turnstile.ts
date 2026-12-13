import { randomUUID } from 'node:crypto';
import { currentDiagnosticRequestId, diagnosticLog } from '../observability/request.js';

export const TURNSTILE_ACTION = 'competition_access';
const providerCodes = new Set([
  'missing-input-secret', 'invalid-input-secret', 'missing-input-response', 'invalid-input-response',
  'bad-request', 'timeout-or-duplicate', 'internal-error',
]);
const networkCodes = new Set([
  'ENOTFOUND', 'EAI_AGAIN', 'ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT', 'ENETUNREACH',
  'EHOSTUNREACH', 'EPIPE', 'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT',
  'UND_ERR_BODY_TIMEOUT', 'UND_ERR_SOCKET', 'CERT_HAS_EXPIRED', 'ERR_TLS_CERT_ALTNAME_INVALID',
  'UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'UNABLE_TO_GET_ISSUER_CERT_LOCALLY', 'EPROTO',
]);

// Never serialize a thrown error, raw response or request parameters. Node fetch
// wraps socket errors in TypeError.cause, sometimes with multiple address errors.
function networkCode(error: unknown): string {
  const cause = error instanceof Error ? error.cause ?? error : error;
  const code = (cause as { code?: unknown } | null)?.code;
  return typeof code === 'string' && networkCodes.has(code) ? code : 'unknown';
}

interface Attempt {
  verdict: 'ok' | 'invalid' | 'unavailable';
  retryable?: boolean;
  upstreamStatus: number | null;
  reason: string;
  codes?: string[];
  networkCode?: string;
  rayId?: string;
}

async function siteverifyAttempt(body: URLSearchParams, hostname: string, id: string): Promise<Attempt> {
  const signal = AbortSignal.timeout(5000);
  let response: Response | undefined;
  let rayId: string | undefined;
  try {
    response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', redirect: 'error', signal, body,
    });
    const ray = response.headers.get('cf-ray');
    if (ray && /^[0-9a-f]{16}(?:-[A-Z]{3})?$/.test(ray)) rayId = ray;
    const upstreamStatus = response.status;
    // HTTP errors can carry provider codes, but a non-JSON error page must
    // retain its HTTP status and retry policy.
    const result = response.ok ? await response.json() : await response.json().catch(() => null);
    const rawCodes = result?.['error-codes'];
    const codes = Array.isArray(rawCodes)
      ? rawCodes.slice(0, providerCodes.size).map(code => providerCodes.has(code) ? code : 'unknown') : [];
    const metrics = { upstreamStatus, rayId, codes };
    if (!response.ok) return { ...metrics, reason: 'http_error', verdict: 'unavailable', retryable: upstreamStatus >= 500 };
    if (typeof result?.success !== 'boolean') return { ...metrics, reason: 'invalid_response', verdict: 'unavailable', retryable: true };
    if (!result.success) {
      if (codes[0] === 'internal-error') return { ...metrics, reason: 'provider_error', verdict: 'unavailable', retryable: true };
      return { ...metrics, reason: 'provider_rejected', verdict: 'invalid' };
    }
    if (result.hostname !== hostname) return { ...metrics, reason: 'hostname_mismatch', verdict: 'invalid' };
    if (result.action !== TURNSTILE_ACTION) return { ...metrics, reason: 'action_mismatch', verdict: 'invalid' };
    if (result.cdata !== id) return { ...metrics, reason: 'cdata_mismatch', verdict: 'invalid' };
    if (result.metadata?.result_with_testing_key) return { ...metrics, reason: 'testing_key', verdict: 'invalid' };
    return { ...metrics, reason: 'verified', verdict: 'ok' };
  } catch (error) {
    const reason = signal.aborted || (error instanceof Error && error.name === 'TimeoutError')
      ? 'timeout' : error instanceof SyntaxError ? 'invalid_json' : 'network_error';
    return { upstreamStatus: response?.status ?? null, rayId, reason, verdict: 'unavailable', retryable: true,
      networkCode: reason === 'network_error' ? networkCode(error) : undefined };
  }
}

export async function verifyTurnstile(secret: string, token: string, id: string, origin: string) {
  // The browser nonce has already been consumed. Only this Siteverify request
  // can be retried, with the same UUID even if the first response was lost.
  const body = new URLSearchParams({ secret, response: token, idempotency_key: randomUUID() });
  const requestId = currentDiagnosticRequestId() ?? randomUUID();
  const hostname = new URL(origin).hostname;
  const start = performance.now();
  for (let attempt = 1; ; attempt++) {
    const before = performance.now();
    const { retryable, verdict, ...details } = await siteverifyAttempt(body, hostname, id);
    const end = performance.now();
    const outcome = retryable && attempt === 1 ? 'retry' : verdict;
    diagnosticLog('turnstile_siteverify', {
      requestId, attempt, durationMs: Math.round(end - before), totalMs: Math.round(end - start),
      ...details, outcome,
    }, outcome === 'retry' || outcome === 'unavailable');
    if (outcome !== 'retry') return outcome;
  }
}
