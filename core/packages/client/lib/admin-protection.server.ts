import { execFile as rawExecFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { BlockGroup, Breakdown } from './admin-protection';
import { botLabel } from './admin-traffic-log.mjs';
import { BUCKETS, STEP, type TrafficSource } from './admin-traffic';
import { HOUR } from './admin-traffic-history';

const execFile = promisify(rawExecFile);
const valid = (n: unknown): n is number => Number.isSafeInteger(n) && Number(n) >= 0;
const safeLabel = /^[A-Za-z0-9_. /-]{0,48}$/;

// Query only the local operator's selected project. No raw provider fields
// leave this module. The action-only totals remain independent of top-N rows.
export function edgeGroups(rows: Record<string, unknown>[], width: number): BlockGroup[] {
  const result: BlockGroup[] = [];
  for (const row of rows) {
    const count = row.vercel_firewall_action_count_count;
    const end = Date.parse(String(row.timestamp)) + width;
    if (!valid(count) || !count || !valid(end) || end % width) continue;
    if (row.action !== 'deny' && row.action !== 'rate-limit') continue;
    const label = botLabel(String(row.botName ?? '')) || botLabel(String(row.userAgent ?? ''));
    result.push({ end, kind: label ? 'bot' : 'unknown', label, denied: row.action === 'deny' ? count : 0,
      limited: row.action === 'rate-limit' ? count : 0, pages: 0, assets: 0, api: 0, other: 0, successful: 0, ips: 0 });
  }
  return result;
}

async function edge(start: number, end: number, width: number): Promise<Breakdown> {
  const home = homedir();
  const cli = join(home, '.local/bin/vercel');
  const { stdout } = await execFile(existsSync(cli) ? cli : 'vercel', [
    'metrics', 'vercel.firewall_action.count', '--project', 'cuberoot-me', '--scope', 'cube-root',
    '--since', new Date(start).toISOString(), '--until', new Date(end).toISOString(),
    '--granularity', width === HOUR ? '1h' : '5m', '--json', '--group-by', 'action',
    '--group-by', 'userAgent', '--group-by', 'botName', '--query', "action in ('deny','rate-limit')", '--limit', '500',
  ], { cwd: home, timeout: 24000, maxBuffer: 2 * 1024 * 1024,
    env: { HOME: home, PATH: process.env.PATH, NODE_ENV: process.env.NODE_ENV, VERCEL_TELEMETRY_DISABLED: '1', CI: '1' } });
  const result = JSON.parse(stdout);
  const g = result.query?.granularity;
  if (!Array.isArray(result.data) || (g?.minutes ?? 0) * 60000 + (g?.hours ?? 0) * HOUR !== width)
    throw Error('Invalid firewall breakdown');
  // The CLI limit is per bucket. Reconcile the grouped sum against the
  // independent action counters instead of comparing it with the row limit.
  return { end, groups: edgeGroups(result.data, width), partial: false };
}

// Send a fixed program over stdin. Group records on their host, in five-minute
// windows even for the daily view. Never copy access logs to the laptop.
const scan = `
import fs from 'node:fs';
import {createInterface} from 'node:readline';
import {parseNginxLine} from '/usr/local/lib/cuberoot/traffic-monitor.ts';
const [target, from, until] = process.argv.slice(2);
const begin=Number(from), end=Number(until), step=300000;
const groups=[];
let partial=false;
for (const host of target === 'api' ? ['api'] : ['www','next']) {
  const file='/www/wwwlogs/'+host+'.cuberoot.me.log';
  const size=fs.statSync(file).size;
  const start=Math.max(0,size-(end-begin>7200000 ? 128 : 32)*1024*1024);
  let earliest=Infinity, slot=0, batch;
  for await (const line of createInterface({input:fs.createReadStream(file,{start}),crlfDelay:Infinity})) {
    const s=parseNginxLine(line,host==='www'?'nginx':host);
    if(!s) continue;
    earliest=Math.min(earliest,s.timestamp);
    if(s.timestamp<begin || s.timestamp>=end)continue;
    const next=(Math.floor(s.timestamp/step)+1)*step;
    if(next!==slot) {
      if(batch)groups.push(...batch.finish(slot));
      slot=next;
      batch=logWindow();
    }
    batch.record(s);
  }
  if(batch)groups.push(...batch.finish(slot));
  if(earliest>begin)partial=true;
}
console.log(JSON.stringify({partial,groups}));
`;

export function cleanLogGroup(g: BlockGroup): BlockGroup {
  const { end, kind, label, denied, limited, pages, assets, api, other, successful, ips } = g;
  if (![end, denied, limited, pages, assets, api, other, successful, ips].every(valid) ||
      end % STEP || !['bot','unknown','wave'].includes(kind) || typeof label !== 'string' || !safeLabel.test(label)
      || denied + limited !== pages + assets + api + other) throw Error('Invalid counters');
  return { end, kind, label, denied, limited, pages, assets, api, other, successful, ips };
}

async function origin(source: 'web' | 'api', start: number, end: number): Promise<Breakdown> {
  const program = await readFile(join(process.cwd(), 'lib/admin-traffic-log.mjs'), 'utf8');
  const proc = execFile('ssh', ['-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=6',
    'cuberoot', 'nice -n 15 node --experimental-strip-types --input-type=module -', source, String(start), String(end)],
    { timeout: 30000, maxBuffer: 1024 * 1024 });
  proc.child.stdin?.on('error', () => { /* execFile reports a failed transport */ });
  proc.child.stdin?.end(program + '\n' + scan);
  const { stdout } = await proc;
  const result = JSON.parse(stdout);
  return { end, groups: result.groups.map(cleanLogGroup), partial: result.partial === true };
}

// The chart can still show the last snapshot while the next one loads.
// Permit only adjacent scheduled snapshots, never an arbitrary log time.
export function breakdownEnd(range: '2h' | '1d', requested: string | null, now: number) {
  const width = range === '2h' ? STEP : HOUR;
  const latest = Math.floor((now - (width === STEP ? 75000 : 660000)) / width) * width;
  if (requested === null) return latest;
  const end = Number(requested);
  return valid(end) && end > 0 && end % width === 0 && end >= latest - width &&
    end <= (width === STEP ? latest : Math.floor(now / HOUR) * HOUR) ? end : null;
}

const cache = new Map<string, { end: number; data: Promise<Breakdown> }>();
export function readBreakdown(source: TrafficSource, range: '2h' | '1d', end: number) {
  if (process.env.NODE_ENV !== 'development' || !['web','api','cdn'].includes(source) || !valid(end))
    throw Error('Local only');
  const width = range === '2h' ? STEP : HOUR;
  const key = source + range + (end / width % 3);
  const saved = cache.get(key);
  if (saved?.end === end) return saved.data;
  const start = end - width * BUCKETS;
  const data = source === 'cdn' ? edge(start, end, width) : origin(source, start, end);
  cache.set(key, { end, data });
  void data.catch(() => { if (cache.get(key)?.data === data) cache.delete(key); });
  return data;
}
