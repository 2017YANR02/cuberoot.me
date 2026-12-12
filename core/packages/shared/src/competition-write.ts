export const COMPETITION_WRITE_HEADER = 'X-CubeRoot-Competition-Write';
export const COMPETITION_WRITE_GATEWAY = '/api/competition-write';
export const COMPETITION_WRITE_LIMIT = 512 * 1024;
const PROOF_LIFETIME_MS = 45_000;
const CLOCK_SKEW_MS = 5_000;

// Scope matching is independent of URL spelling so encoded paths cannot skip
// the verifier when the normal Hono router resolves them to the same handler.
const scopes = new Set([
  'competition.withdraw', 'competition.checkin', 'competition.pool', 'competition.result',
  'competition.arena.ready', 'competition.arena.phase', 'competition.attempt.next', 'competition.attempt.result',
  'competition.self.next', 'competition.self.complete', 'competition.self.review',
  'competition.device-start', 'competition.device-report', 'competition.bracket.generate',
  'competition.match.ready', 'competition.match.phase', 'competition.match.result', 'competition.match.supervision',
  'competition.match.ruling', 'competition.match.device-start', 'competition.match.device-report',
  'competition.offline-results', 'competition.resolve', 'competition.close', 'competition.finalize', 'weekly-arena.review',
]);

export function isCompetitionWriteScope(scope: string): boolean {
  const [operation, , , action] = scope.split(':', 4);
  return scopes.has(operation) || (operation === 'weekly-arena' && action !== 'location');
}

const id = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';
const routes = [
  new RegExp(`^/v1/platform/competitions/registrations/${id}/(?:withdraw|check-in|result|arena(?:/phase)?|attempts/(?:next|[1-5]/(?:result|telemetry(?:/start)?))|self-attempts/(?:next|[1-5]/complete)|review-clear)$`, 'i'),
  new RegExp(`^/v1/platform/competitions/matches/${id}/(?:ready|phase|result|supervision|ruling|games/[1-9][0-9]*/telemetry(?:/start)?)$`, 'i'),
  new RegExp(`^/v1/platform/competitions/${id}/(?:brackets/generate|offline-results|supervision-queue|close-sessions|finalize)$`, 'i'),
  new RegExp(`^/v1/platform/competitions/disputes/${id}/resolve$`, 'i'),
  /^\/v1\/competitions\/weekly\/\d{4}-W\d{2}\/attempts\/(?:next|[1-9][0-9]{0,18}\/(?:phase|telemetry(?:\/start)?))$/i,
  /^\/v1\/competitions\/weekly\/reviews\/[1-9][0-9]{0,18}$/,
];

export function isCompetitionWritePath(path: string): boolean {
  return routes.some(route => route.test(path));
}

export function competitionWriteKey(value: string | undefined): string | null {
  return value && /^[a-f\d]{64}$/i.test(value) ? value : null;
}

type SignedRequest = {
  method: string; pathAndQuery: string; idempotencyKey: string; bearer: string; body: string;
};
const encoder = new TextEncoder();
const hex = (bytes: ArrayBuffer) => Array.from(new Uint8Array(bytes), value => value.toString(16).padStart(2, '0')).join('');

async function proofInput(request: SignedRequest, issuedAt: number) {
  const [credentialHash, bodyHash] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(request.bearer)),
    crypto.subtle.digest('SHA-256', encoder.encode(request.body)),
  ]);
  return encoder.encode(JSON.stringify(['cuberoot-competition-write-v1', issuedAt, request.method,
    request.pathAndQuery, request.idempotencyKey, hex(credentialHash), hex(bodyHash)]));
}

function importKey(secret: string, usage: 'sign' | 'verify') {
  const bytes = Uint8Array.from(secret.match(/../g)!, byte => parseInt(byte, 16));
  return crypto.subtle.importKey('raw', bytes, { name: 'HMAC', hash: 'SHA-256' }, false, [usage]);
}

export async function signCompetitionWrite(secret: string, request: SignedRequest, now = Date.now()): Promise<string> {
  const [key, input] = await Promise.all([importKey(secret, 'sign'), proofInput(request, now)]);
  return `v1.${now}.${hex(await crypto.subtle.sign('HMAC', key, input))}`;
}

export async function verifyCompetitionWrite(secret: string, request: SignedRequest, proof: string, now = Date.now()): Promise<boolean> {
  const match = /^v1\.([1-9]\d{9,14})\.([a-f\d]{64})$/.exec(proof);
  if (!match) return false;
  const issuedAt = Number(match[1]);
  if (issuedAt > now + CLOCK_SKEW_MS || now - issuedAt > PROOF_LIFETIME_MS) return false;
  const mac = Uint8Array.from(match[2].match(/../g)!, byte => parseInt(byte, 16));
  const [key, input] = await Promise.all([importKey(secret, 'verify'), proofInput(request, issuedAt)]);
  return crypto.subtle.verify('HMAC', key, mac, input);
}
