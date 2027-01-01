import { AUTOMATION_HEADER, automationAgent, automationTasks, verifyAutomationRead } from '@cuberoot/shared/site-automation';
import { apiUrl, SITE_READER_HEADERS } from './api-base';
import { COMPETITION_SERVICE_HEADER, createCompetitionProof, WALK_SAMPLE_HEADER, walkSampleContext } from '@cuberoot/shared/competition-access';

// Keep document, RSC and data aliases on the same record as nginx. Never
// submit arbitrary paths, cookies, search terms or a browser-provided ID list.
function walkRecord(url: URL): string | undefined {
  const path = url.pathname.replace(/^\/(?:en|zh)\//, '/');
  const person = /^\/(?:wca|contests)\/persons\/([\w-]+)(?:\/|$)/.exec(path);
  if (person) return 'person:' + person[1].toUpperCase();
  const comp = /^\/(?:(?:wca|contests)\/comp|api\/comp|v1\/(?:wca\/comp|competition-info|cubing-live(?:-stream)?))\/([\w-]+)(?:\/|$)/.exec(path);
  if (comp && comp[1] !== 'access') return 'comp:' + comp[1].toLowerCase();
  const recon = /^\/(?:v1\/)?recon\/(\d+)(?:\/same-scramble)?\/?$/.exec(path);
  if (recon) return 'recon:' + recon[1];
  const alg = /^\/(?:v1\/alg\/sets|alg)\/([\w-]+(?:\/[\w-]+)?)\/?$/.exec(path);
  if (alg) return 'alg:' + alg[1];
  const args = url.searchParams;
  if (/^\/(?:v1\/)?contests\/?$/.test(path)) {
    const view = args.get('view'), id = args.get('id');
    if (!id || !/^[\w-]{1,120}$/.test(id)) return;
    if (view === 'contest') return 'comp:' + id.toLowerCase();
    if (view === 'person' || view === 'person-bests') return 'person:' + id.toUpperCase();
  }
  if (/^\/v1\/wca\/(?:person-(?!avatar)|sum-of-ranks\/|kinch$|(?:teams|teachers|training-institutions)$)/.test(path)) {
    const id = (args.get('wcaId') || args.get('persons') || args.get('teachers') || args.get('students'))?.trim();
    if (id && /^\d{4}[A-Za-z]{4}\d{2}$/.test(id)) return 'person:' + id.toUpperCase();
  }
}

// The WAF always applies its IP and JA4 limits, even with a valid proof.
// Only separate independently signed reads from coordinated visitor walks.
// Never use a public suffix as a unique bucket, nor forward proofs to /walk.
const knownAgents = new Set(automationTasks.map(automationAgent));
const lastReported = new Map<string, number>();
function unverifiedAutomation(request: Request, agent: string) {
  if (!/^CubeRoot\/1\.0( \([a-z0-9-]{1,48}\))?$/i.test(agent)) return false;
  const proof = request.headers.get(AUTOMATION_HEADER) ?? '';
  const status = request.headers.has('cookie') || request.headers.has('authorization')
    ? 'visitor' : verifyAutomationRead(agent, request.method, request.url, proof);
  const enforce = process.env.CUBEROOT_AUTOMATION_MODE === 'enforce';
  if ((proof || agent !== 'CubeRoot/1.0') && (!enforce || status !== 'verified')) {
    // Bound log volume and cardinality even for arbitrary public labels.
    const category = (knownAgents.has(agent) ? agent : 'unknown') + ' ' + status;
    const now = Date.now();
    if (now - (lastReported.get(category) ?? 0) >= 60_000) {
      lastReported.set(category, now);
      console.info('Site automation', category);
    }
  }
  return enforce && status !== 'verified';
}

/** The Vercel proxy shares the origin's counters across regions. A timeout
 * cannot deny visitors. The direct API still checks reads independently. */
export async function walkRetryAfter(request: Request): Promise<number | undefined> {
  if (process.env.VERCEL !== '1' || process.env.VERCEL_ENV !== 'production' || !['GET', 'HEAD'].includes(request.method)) return;
  const agent = request.headers.get('user-agent') ?? '';
  const claimed = unverifiedAutomation(request, agent);
  if (request.method !== 'GET') return;
  const os = /^Mozilla\/5\.0 \((Windows NT [\d.; Winx]+|X11; Linux x86_64|Macintosh; Intel Mac OS X [\d_]+)\) AppleWebKit\/[\d.]+ \(KHTML, like Gecko\) Chrome\/(\d{1,4})\.[\d.]+ Safari\/[\d.]+$/.exec(agent);
  if (!os && !claimed) return;
  const record = walkRecord(new URL(request.url));
  const ip = request.headers.get('x-vercel-forwarded-for');
  const secret = process.env.COMPETITION_ACCESS_SECRET;
  if (!record || !ip || !/^[\da-f:.]{2,45}$/i.test(ip) || !secret || secret.length < 32) return;
  const family = !os ? 'Automation' : os[1].startsWith('X11') ? 'Linux' : os[1].startsWith('Windows') ? 'Windows' : 'Macintosh';
  const sample = [family, os?.[2] ?? '1', ip, record].join('|');
  try {
    const proof = await createCompetitionProof(secret, 'service', walkSampleContext(sample));
    const response = await fetch(apiUrl('/v1/traffic-defense/walk'), {
      method: 'POST', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(750),
      headers: { ...SITE_READER_HEADERS, [WALK_SAMPLE_HEADER]: sample, [COMPETITION_SERVICE_HEADER]: proof },
    });
    if (response.status !== 429 || response.headers.get('x-cuberoot-crawl') !== 'wave') return;
    const seconds = Number(response.headers.get('retry-after'));
    if (Number.isInteger(seconds) && seconds > 0 && seconds <= 120) return seconds;
  } catch { /* A failed observation is not an enforcement decision. */ }
}

// Server-side gate only. One shared request per process, at most every 5 seconds.
// Incident protection is opt-in. An unavailable control endpoint must not
// reopen the CAPTCHA gate while the API is allowing visitors in open mode.
let cached = { known: false, enabled: false, competitionOnlyUntil: 0, until: 0 };
let pending: Promise<typeof cached> | undefined;
function readTrafficDefense() {
  if (Date.now() < cached.until) return Promise.resolve(cached);
  if (pending) return pending;
  pending = (async () => {
    let known = false;
    let enabled = false;
    let competitionOnlyUntil = 0;
    try {
      const response = await fetch(apiUrl('/v1/traffic-defense'), {
        headers: SITE_READER_HEADERS, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(3000),
      });
      if (response.ok) {
        const mode = await response.json();
        known = (mode?.enabled === 0 || mode?.enabled === 1)
          && (mode.competitionOnlyUntil === undefined || Number.isSafeInteger(mode.competitionOnlyUntil));
        enabled = mode?.enabled === 1;
        if (Number.isSafeInteger(mode?.competitionOnlyUntil)) competitionOnlyUntil = mode.competitionOnlyUntil;
      }
    } catch { /* Public access stays open; account/API authorization is separate. */ }
    cached = { known, enabled, competitionOnlyUntil, until: Date.now() + 5000 };
    return cached;
  })().finally(() => { pending = undefined; });
  return pending;
}

export async function trafficDefenseEnabled() {
  return (await readTrafficDefense()).enabled;
}

export async function competitionOnlyVerificationEnabled() {
  return (await readTrafficDefense()).competitionOnlyUntil > Date.now() / 1000;
}

/** Only an explicit open state can retire a verification link. */
export async function competitionVerificationOpen() {
  const mode = await readTrafficDefense();
  return mode.known && !mode.enabled && mode.competitionOnlyUntil <= Date.now() / 1000;
}
