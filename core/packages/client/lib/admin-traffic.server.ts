import { execFile as rawExecFile } from 'node:child_process';
import { promisify } from 'node:util';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import { BUCKETS, STEP, type OriginCounts, type TrafficPoint } from './admin-traffic.ts';
import { HOUR, interval, rollup } from './admin-traffic-history.ts';

const execFile = promisify(rawExecFile);
type Row = Record<string, unknown>;
const rows = (value: unknown): Row[] => Array.isArray(value)
  ? value.filter(item => item && typeof item === 'object') : [];
const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) >= 0;

function origin(...inputs: unknown[]): OriginCounts | null {
  const result = { requests: 0, denied: 0, limited: 0, errors: 0, browserDenied: 0, coreDenied: 0, bulkAllowed: 0 };
  for (const input of inputs) {
    if (!input || typeof input !== 'object') return null;
    const row = input as Row;
    if (row.partial) return null;
    const fields = { requests: 'total', denied: 'denied', limited: 'limited', errors: 'errors',
      browserDenied: 'bDenied', coreDenied: 'coreDenied', bulkAllowed: 'successfulBulk' };
    for (const field of Object.keys(result) as (keyof typeof result)[]) {
      const value = row[fields[field]];
      if (!isCount(value)) return null;
      result[field] += value;
    }
  }
  return result;
}

// Vercel timestamps identify the start of a bucket. The origin reports its end.
// Missing rows stay gaps. A firewall event is never counted as a CDN request.
export function projectTraffic(end: number, originRows: Row[], cdnRows: Row[], actions: Row[], step = STEP, count = BUCKETS): TrafficPoint[] {
  const origins = new Map(originRows.map(row => [row.slot, row]));
  const cdn = new Map(cdnRows.map(row => [Date.parse(String(row.timestamp)) + step, row.vercel_cdn_request_count_count]));
  const activity = new Map<number, NonNullable<TrafficPoint['cdn']['actions']>>();
  for (const row of actions) {
    const time = Date.parse(String(row.timestamp)) + step;
    const count = row.vercel_firewall_action_count_count;
    if (!isCount(count)) continue;
    const item = activity.get(time) ?? { denied: 0, limited: 0, challenges: 0, solved: 0 };
    if (row.action === 'deny') item.denied += count;
    if (row.action === 'rate-limit') item.limited += count;
    if (row.action === 'challenge') item.challenges += count;
    if (row.action === 'challenge-solved') item.solved += count;
    activity.set(time, item);
  }
  return Array.from({ length: count }, (_, i) => {
    const time = end - (count - i - 1) * step;
    const row = origins.get(time);
    const requests = cdn.get(time);
    return {
      end: time, cdn: { requests: isCount(requests) ? requests : null, actions: activity.get(time) ?? null },
      web: origin(row?.www, row?.next), api: origin(row?.api),
    };
  });
}

// Use the operator's existing sessions only in local development. The caller can't
// supply hosts, project IDs, time ranges, commands or credentials to the tools.
async function vercelMetrics(metric: 'vercel.cdn_request.count' | 'vercel.firewall_action.count', end: number) {
  const home = homedir();
  const cli = join(home, '.local/bin/vercel');
  const { stdout } = await execFile(existsSync(cli) ? cli : 'vercel', [
    'metrics', metric, '--project', 'cuberoot-me', '--scope', 'cube-root',
    '--since', new Date(end - STEP * BUCKETS).toISOString(), '--until', new Date(end).toISOString(),
    '--granularity', '5m', '--json', ...(metric === 'vercel.firewall_action.count' ? ['--group-by', 'action', '--limit', '30'] : []),
  ], { cwd: home, timeout: 22000, maxBuffer: 512 * 1024,
    env: { HOME: home, PATH: process.env.PATH, NODE_ENV: process.env.NODE_ENV, VERCEL_TELEMETRY_DISABLED: '1', CI: '1' } });
  const payload = JSON.parse(stdout);
  const granularity = payload.query?.granularity;
  if ((granularity?.minutes ?? 0) * 60000 + (granularity?.hours ?? 0) * HOUR !== STEP)
    throw Error('Unexpected metrics interval');
  return rows(payload.data);
}

async function readOrigin() {
  const cmd = 'node --experimental-strip-types /usr/local/lib/cuberoot/traffic-alerts.mjs --snapshot';
  const { stdout } = await execFile('ssh', ['-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=yes',
    '-o', 'ConnectTimeout=6', 'cuberoot', cmd], { timeout: 15000, maxBuffer: 2 * 1024 * 1024 });
  const result = JSON.parse(stdout);
  return rows(result);
}

// Replay overlapping hours on every run. Delayed reporting or a missed collection
// can recover without double counting. Only complete origin hours enter the archive.
export function projectHourly(end: number, raw: unknown, cdn: unknown, actions: unknown) {
  const samples = projectTraffic(end, rows(raw), [], [], STEP, 72 * 12).map(row => interval(row, STEP));
  return projectTraffic(end, [], rows(cdn), rows(actions), HOUR, 72).map(row => {
    const origin = rollup(samples, row.end - HOUR, row.end);
    return { ...row, web: origin.covered.web === HOUR ? origin.web : null,
      api: origin.covered.api === HOUR ? origin.api : null };
  });
}

export async function collectTraffic() {
  if (process.env.NODE_ENV !== 'development') throw Error('Local traffic only');
  // Leave time for the origin job at second 35 and Vercel ingestion.
  const end = Math.floor((Date.now() - 75_000) / STEP) * STEP;
  const [originRows, cdnRows, actions] = await Promise.all([
    readOrigin().catch(() => []),
    vercelMetrics('vercel.cdn_request.count', end).catch(() => []),
    vercelMetrics('vercel.firewall_action.count', end).catch(() => []),
  ]);
  if (!originRows.length && !cdnRows.length && !actions.length) throw Error('No traffic sources available');
  return projectTraffic(end, originRows, cdnRows, actions);
}
