import type { Interval } from './admin-traffic-history';
import type { TrafficSource } from './admin-traffic';

export type BlockGroup = {
  end: number;
  kind: 'wave' | 'bot' | 'unknown';
  label: string;
  denied: number;
  limited: number;
  pages: number;
  assets: number;
  api: number;
  other: number;
  successful: number;
  ips: number;
};
export type Breakdown = { groups: BlockGroup[]; end: number; partial: boolean };
export const blocks = (g: { denied: number; limited: number }) => g.denied + g.limited;

export function resultOf(point: Interval, source: TrafficSource) {
  if (source === 'cdn') return point.cdn.actions;
  const g = point[source];
  return g && 'denied' in g ? g : null;
}

// Sum only buckets with actual protection counters. Missing coverage (including
// count-only legacy reports) must never produce a misleading zero.
export function protectionTotal(points: Interval[], source: TrafficSource) {
  let denied = 0, limited = 0, observed = 0, challenges = 0, solved = 0, core = 0, bulk = 0;
  for (const point of points) {
    const stats = resultOf(point, source);
    if (!stats) continue;
    // Historical action rollups only span the hours with CDN coverage. Live
    // firewall counters can also arrive independently of the CDN series.
    observed += point.covered[source] || (source === 'cdn' ? point.end - point.start : 0);
    denied += stats.denied;
    limited += stats.limited;
    if ('challenges' in stats) {
      challenges += stats.challenges;
      solved += stats.solved;
    } else {
      core += stats.coreDenied;
      bulk += stats.bulkAllowed;
    }
  }
  return observed ? { denied, limited, observed, challenges, solved, core, bulk } : null;
}

export function rankedGroups(groups: BlockGroup[], points: Interval[], source: TrafficSource) {
  const out = new Map<string, BlockGroup>();
  const observed = points.filter(p => resultOf(p, source));
  for (const g of groups) {
    if (!observed.some(p => g.end > p.start && g.end <= p.end)) continue;
    // Keep each multi-IP incident separate; IPs can recur in multiple intervals.
    const key = g.kind === 'wave' ? String(out.size) : g.kind + ':' + g.label.toLowerCase();
    const row = out.get(key);
    if (!row) out.set(key, { ...g });
    else for (const k of ['denied','limited','pages','assets','api','other'] as const) row[k] += g[k];
  }
  return [...out.values()].sort((a,b) =>
    Number(a.kind === 'unknown') - Number(b.kind === 'unknown') || blocks(b) - blocks(a));
}
