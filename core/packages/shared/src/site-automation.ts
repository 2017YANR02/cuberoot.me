// Node only. Also shipped verbatim alongside the standalone WCA publishers.
// This proof identifies a read for bot accounting only. Never authorize a
// session, a write, a CAPTCHA exemption or a private route with it.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const AUTOMATION_HEADER = 'x-cuberoot-automation';
const alg = /^(?:api\.)?cuberoot\.me\/v1\/alg\/sets(?:\/[\w-]+){0,2}\/?$/;
const wcaProxy = /^api\.cuberoot\.me\/v1\/wca-proxy\/api\/v0\/(?:competition_index|competitions(?:\/[\w-]+(?:\/wcif\/public)?)?)\/?$/;
const scopes = {
  'wca-upcoming': wcaProxy,
  'wca-names': wcaProxy,
  'wca-stats': /^(?:static\.cuberoot\.me\/stats\/(?:persons_search\.json\.gz|(?:all_past_comps|all_upcoming_comps|comp_calendar\/index|scramble\/distribution|world_bests|stats-build-manifest|longest_wait_to_break_pr)\.json)|cuberoot\.me\/zh\/wca\/longest_wait_to_break_pr)$/,
  'wca-check': /^api\.cuberoot\.me\/v1\/wca\/(?:grand-slam|all-results|cohort-ranks|success-rate|all-events-done|sum-of-ranks)$/,
  'stats-refresh': /^(?:static\.cuberoot\.me\/stats\/(?:all_past_comps|all_upcoming_comps|comp_names_zh|world_bests|scramble\/distribution|records\/history\/gender\/f\/world|wr_newcomer)\.json|cuberoot\.me\/regulation\/wca-regulations-bilingual\.md)$/,
  'exact-puzzles': /^static\.cuberoot\.me\/stats\/scramble\/exact-puzzles\/[\w-]+\/[a-f0-9]{64}\/(?:all\.csv|depth-\d+\.txt)\.gz$/,
  'assistant-index': /^next\.cuberoot\.me\/assistant\/pages\.json$/,
  'assistant-evaluation': /^api\.cuberoot\.me\/v1\/wca\/historical-ranks$/,
  'recon-backup': /^api\.cuberoot\.me\/v1\/recon\/list$/,
  'recon-test': /^api\.cuberoot\.me\/v1\/recon-ground-truth\/export$/,
  'recon-to-timer': /^(?:api\.)?cuberoot\.me\/v1\/recon\/\d+$/,
  'recon-reviews': /^(?:api\.)?cuberoot\.me\/v1\/recon\/\d+$/,
  'alg-align-zbls': alg, 'alg-canonicalize-ll-algs': alg, 'alg-double-zbll': alg,
  'alg-dryrun-ll-algs': alg, 'alg-fix-1lll-meta-assignment': alg, 'alg-fix-bad-ll-cases': alg,
  'alg-phase0-join': alg, 'alg-verify-meta-pointers': alg, 'auf-align-f2l': alg,
  'backfill-mirror-algs': alg, 'backfill-mirror-annotations': alg, 'best2x2-repair-cll': alg,
  'best2x2-repair-import': alg, 'best2x2-report': alg, 'fto-verify': alg,
  'gen-lsll-zbll-overlay': alg, 'gen-lsll-zbls-overlay': alg, 'mirror-link-plan': alg,
  'normalize-slot-to-fr': alg, 'scan-precondition': alg, 'slot-set-audit': alg, 'review-algorithms': alg,
} as const;
export type AutomationTask = keyof typeof scopes;
export const automationTasks = Object.keys(scopes) as AutomationTask[];
export const automationAgent = (task: AutomationTask) => 'CubeRoot/1.0 (' + task + ')';
const label = /^CubeRoot\/1\.0 \(([a-z0-9-]{1,48})\)$/;
const ttl = 60;

// Inject only that worker's task keys. No NEXT_PUBLIC_ values, fallback to
// another task's secret or inclusion of raw key material in HTTP requests.
function taskKey(task: AutomationTask) {
  try {
    const value = JSON.parse(process.env.CUBEROOT_AUTOMATION_KEYS || '{}')?.[task];
    if (typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)) return Buffer.from(value, 'hex');
  } catch { /* A missing or malformed key cannot grant special treatment. */ }
}

function target(task: AutomationTask, method: string, url: URL) {
  if (!Object.hasOwn(scopes, task) || (method !== 'GET' && method !== 'HEAD') ||
      url.protocol !== 'https:' || url.username || url.password || url.port || url.hash ||
      !scopes[task].test(url.host + url.pathname) || url.href.length > 4096) return;
  return [automationAgent(task), method, url.host, url.pathname + url.search].join('\n');
}
function mac(key: Buffer, context: string, prefix: string) {
  return createHmac('sha256', key).update(prefix + '\n' + context).digest();
}

export function automationHeaders(task: AutomationTask, input: URL | string, method = 'GET'): Record<string, string> {
  const headers: Record<string, string> = { 'User-Agent': automationAgent(task) };
  const context = target(task, method, new URL(input));
  const key = context && taskKey(task);
  if (context && key) {
    const prefix = 'v1.' + Math.floor(Date.now() / 1000) + '.' + randomBytes(16).toString('hex');
    headers[AUTOMATION_HEADER] = prefix + '.' + mac(key, context, prefix).toString('hex');
  }
  return headers;
}

// Sign once per attempt, never a reusable header bag. A custom header can
// otherwise follow a redirect to an unrelated host.
export function automationFetch(task: AutomationTask, input: URL | string, init: RequestInit = {}) {
  const method = init.method ?? 'GET';
  if (!['GET', 'HEAD'].includes(method) || init.body != null) throw new Error('Automation reads only');
  const headers = new Headers(init.headers);
  if (['authorization', 'cookie', 'x-admin-key', 'host', 'x-forwarded-host'].some(h => headers.has(h))) throw new Error('Expected an independent public read');
  headers.delete(AUTOMATION_HEADER);
  const url = new URL(input);
  if (headers.has('x-proxy-secret') && (url.origin !== 'https://api.cuberoot.me' || !wcaProxy.test(url.host + url.pathname))) throw new Error('Invalid WCA proxy target');
  for (const [name, value] of Object.entries(automationHeaders(task, url, method))) headers.set(name, value);
  return fetch(input, { ...init, headers, redirect: 'error' });
}

// Bounded per-process replay protection. The nginx ingress also claims
// verified nonces across workers. Existing edge limits remain independent.
const used = new Map<string, number>();
export function verifyAutomationRead(agent: string, method: string, input: string, proof: string, now = Math.floor(Date.now() / 1000)) {
  const task = label.exec(agent)?.[1] as AutomationTask | undefined;
  if (!task || !Object.hasOwn(scopes, task)) return 'unknown';
  if (!proof) return 'unsigned';
  const parts = /^v1\.(\d{10})\.([a-f0-9]{32})\.([a-f0-9]{64})$/.exec(proof);
  if (!parts || agent !== automationAgent(task) || parts[0] !== proof) return 'invalid';
  const issued = Number(parts[1]);
  if (issued > now + 5 || issued + ttl <= now) return 'expired';
  let context: string | undefined;
  try {
    const url = new URL(input);
    if (url.href !== input) return 'invalid';
    context = target(task, method, url);
  } catch { return 'invalid'; }
  if (!context) return 'invalid';
  const key = taskKey(task);
  if (!key) return 'unconfigured';
  if (!timingSafeEqual(mac(key, context, proof.slice(0, -65)), Buffer.from(parts[3], 'hex'))) return 'invalid';
  for (const [nonce, until] of used) {
    if (until > now) break;
    used.delete(nonce);
  }
  if (used.has(parts[2])) return 'replay';
  if (used.size >= 32768) return 'busy';
  used.set(parts[2], now + ttl + 5);
  return 'verified';
}
