import { readFile } from 'node:fs/promises';

const STEP = 300_000;
const sources = ['www', 'next', 'api', 'static', 'contests'] as const;
type Counts = Record<string, unknown>;
type Sample = { slot: number; vercel?: Counts } & Partial<Record<typeof sources[number], Counts>>;

function count(value: unknown): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

// Publish a fixed set of counters. Raw log lines, internal errors, credentials
// and future fields in the operator's state file must never reach the inbox.
function snapshot(sample: Sample) {
  return {
    end: sample.slot,
    sources: sources.flatMap(source => {
      const row = sample[source];
      if (!row || row.partial || count(row.total) === null) return [];
      return [{
        source, requests: count(row.total), denied: count(row.denied), limited: count(row.limited),
        errors: count(row.errors), coreDenied: count(row.coreDenied), platformDenied: count(row.platform429),
        burstDenied: count(row.burstDenied), distributedData: count(row.distributedData),
      }];
    }),
    vercel: { denied: count(sample.vercel?.denied), challenges: count(sample.vercel?.challenges) },
  };
}

function beijing(ms: number) {
  return new Date(ms + 8 * 3600_000).toISOString().slice(5, 16).replace('T', ' ');
}

// The notification's enqueue time may be much later than the observed interval.
// Match both endpoints, including midnight. Never substitute a different slot.
export function trafficDetail(history: Sample[], excerpt: string, createdAt: string, now: number) {
  const created = new Date(createdAt).getTime();
  const valid = history.filter(r => Number.isSafeInteger(r?.slot) && r.slot % STEP === 0
    && r.slot <= now && r.slot > now - 864 * STEP);
  const at = valid.find(r => r.slot <= created && created - r.slot < 864 * STEP
    && excerpt.startsWith(beijing(r.slot - STEP) + ' 至 ' + beijing(r.slot).slice(-5) + ' 北京时间。'));
  if (!at) return;
  const latest = valid.at(-1);
  return {
    incident: snapshot(at),
    latest: latest && latest.slot > at.slot && now - latest.slot < 3 * STEP ? snapshot(latest) : null,
  };
}

export async function readTrafficDetail(excerpt: string, createdAt: string) {
  try {
    const raw = await readFile('/var/lib/cuberoot-traffic-alerts/stats.json', 'utf8');
    return trafficDetail(JSON.parse(raw).history, excerpt, createdAt, Date.now());
  } catch {
    // The original notification remains readable without the optional archive.
    return undefined;
  }
}
