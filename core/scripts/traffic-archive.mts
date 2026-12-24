// Runs on the Aliyun host. Reuse the 5-minute origin counters locally and fetch
// the last 24 hours from Vercel. No SSH back to a Mac, no browser session.
import { mkdir, readFile, writeFile, rename, unlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { request } from 'node:https';
import { compact, emptyHistory, HOUR, parseHistory, type History } from '../packages/client/lib/admin-traffic-history.ts';
import { projectHourly } from '../packages/client/lib/admin-traffic.server.ts';

const dir = '/var/lib/cuberoot-traffic-archive';
const file = dir + '/history.json';
const now = Date.now();
const end = Math.floor((now - 5 * 60000) / HOUR) * HOUR;
type Scope = { teamId: string; projectId: string; token: string };
type Series = { timestamp: string; dimensions: { action?: string }; values: { hits: number } };

// The API's default edge can be unreachable from Aliyun. Retry transport errors
// via verified Vercel edge/anycast IPs across distinct prefixes. Avoid
// lookup('vercel.com'): Aliyun DNS can route it to a proxy that resets
// SNI=api.vercel.com. Only the TCP destination changes; Host, TLS/SNI and
// certificate verification stay api.vercel.com, without redirects.
const vercelFallbackHosts = ['64.29.17.1', '216.198.79.1', '64.239.109.1'];

function queryMetrics(cfg: Scope, body: string, attempt = 0): Promise<Series[]> {
  const host = 'api.vercel.com';
  const target = attempt ? vercelFallbackHosts[attempt - 1] : host;
  return new Promise<Series[]>((resolve, reject) => {
    const req = request({
      host: target, family: attempt ? 4 : undefined,
      servername: host, rejectUnauthorized: true, agent: false,
      path: '/v1/observability/metrics?teamId=' + encodeURIComponent(cfg.teamId),
      method: 'POST', signal: AbortSignal.timeout(8000),
      headers: { Host: host, Authorization: 'Bearer ' + cfg.token, 'Content-Type': 'application/json' },
    }, response => {
      if (response.statusCode !== 200) {
        response.resume();
        reject(Error('HTTP ' + response.statusCode));
        return;
      }
      let text = '';
      response.setEncoding('utf8');
      response.on('error', reject);
      response.on('data', chunk => {
        text += chunk;
        if (text.length > 1024 * 1024) response.destroy(Error('Invalid series'));
      });
      response.on('end', () => {
        try {
          const payload = JSON.parse(text);
          if (!Array.isArray(payload.series) || payload.pagination?.next) throw Error('Invalid series');
          resolve(payload.series);
        } catch { reject(Error('Invalid series')); }
      });
    });
    req.on('error', reject);
    req.end(body);
  }).catch((error: NodeJS.ErrnoException) => {
    const code = error.code ?? '';
    if (attempt >= vercelFallbackHosts.length || !['ABORT_ERR', 'ETIMEDOUT', 'ECONNRESET', 'EHOSTUNREACH', 'ENETUNREACH', 'ECONNREFUSED']
        .includes(code)) throw error;
    console.log('Vercel transport retry', target, code, '->', vercelFallbackHosts[attempt]);
    return queryMetrics(cfg, body, attempt + 1);
  });
}

async function metrics(cfg: Scope, firewall: boolean) {
  const query = {
    scope: { ownerId: cfg.teamId, projectIds: [cfg.projectId] },
    metrics: { hits: { metric: firewall ? 'vercel.firewall_action.count' : 'vercel.cdn_request.count', aggregation: 'count' } },
    timeRange: { start: new Date(end - 24 * HOUR).toISOString(), end: new Date(end).toISOString() },
    bucketSeconds: 3600,
    ...(firewall ? { groupBy: ['action'], seriesSelection: { limit: 30, rankBy: [{ metric: 'hits', direction: 'desc' }] } } : {}),
  };
  const series = await queryMetrics(cfg, JSON.stringify(query));
  const seen = new Set<string>();
  return series.map(row => {
    const t = Date.parse(row.timestamp);
    const action = row.dimensions?.action;
    const key = t + '/' + (action ?? '');
    const hits = row.values.hits;
    if (!Number.isSafeInteger(t) || t % HOUR || t < end - 24 * HOUR || t >= end ||
        !Number.isSafeInteger(hits) || hits < 0 || seen.has(key) || (firewall && !action)) throw Error('Invalid bucket');
    seen.add(key);
    return firewall ? { timestamp: row.timestamp, action, vercel_firewall_action_count_count: hits }
      : { timestamp: row.timestamp, vercel_cdn_request_count_count: hits };
  });
}

async function edge(firewall: boolean) {
  const cfg: Scope = JSON.parse(await readFile('/etc/cuberoot-traffic-archive/vercel.json', 'utf8'));
  if (!cfg.token || !cfg.teamId || !cfg.projectId) throw Error('Missing scope');
  return metrics(cfg, firewall);
}

await mkdir(dir, { recursive: true, mode: 0o700 });
let history: History;
try {
  history = parseHistory(await readFile(file, 'utf8'));
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  history = emptyHistory();
}
const results = await Promise.allSettled([
  readFile('/var/lib/cuberoot-traffic-alerts/stats.json', 'utf8').then(s => JSON.parse(s).history),
  edge(false), edge(true),
]);
// Log only the source and outcome. Auth headers and upstream bodies stay private.
const [origin, cdn, actions] = results.map((result, i) => {
  if (result.status === 'fulfilled') return result.value;
  const msg = result.reason?.message;
  const code = result.reason?.cause?.code ?? result.reason?.code;
  const reason = /^(HTTP \d{3}|Invalid series|Invalid bucket|Missing scope)$/.test(msg) ? msg
    : ['ABORT_ERR', 'ETIMEDOUT', 'ECONNRESET', 'EAI_AGAIN', 'ENOENT'].includes(code)
      ? code : 'unavailable';
  console.error(['origin', 'cdn', 'actions'][i], reason);
  return [];
});
const samples = projectHourly(end, origin, cdn, actions);
const last = samples.at(-1)!;
const available = samples.some(row => row.cdn.requests !== null || row.web || row.api);
if (!available) throw Error('Cannot read any traffic totals');
const updated = compact(history, samples, now);
const encoded = JSON.stringify(updated);
parseHistory(encoded);
const temp = file + '.' + randomUUID();
try {
  await writeFile(temp, encoded, { mode: 0o600, flag: 'wx' });
  await rename(temp, file);
} finally {
  await unlink(temp).catch(() => {});
}
console.log(new Date(end).toISOString(), 'hours', updated.hours.length, 'days', updated.days.length,
  'observed hours in last 24 (CDN, web, API, firewall)', ...(['cdn', 'web', 'api', 'firewall'] as const).map(id =>
    samples.slice(-24).filter(p => id === 'firewall' ? p.cdn.actions != null : p[id]?.requests != null).length));
// Retry partial failures without overwriting a previously observed source with a gap.
if (!last.web || !last.api || last.cdn.requests == null || !last.cdn.actions) process.exitCode = 1;
