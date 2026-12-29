import { BEST_TYPE_EVENTS, FUN_EVENTS, NO_AVERAGE } from '@cuberoot/shared/site-assistant';
import { decodeMbldFields } from '@/lib/mbf-average';
import { formatWcaResult } from '@/lib/wca-format-result';

export const FUN_STATS_ANNUAL_FALLBACK_EVENTS = [
  ...FUN_EVENTS,
  '333ft', 'magic', 'mmagic', '333mbo',
];

export interface FunStatEventSpec {
  fixed?: Record<string, string>;
  eventMode?: 'select' | 'multi';
  needsYear?: boolean;
}

export function availableEventsForFunStat(
  stat: FunStatEventSpec,
  annualEvents?: readonly string[] | null,
): Set<string> {
  if (stat.needsYear) return new Set(annualEvents ?? FUN_STATS_ANNUAL_FALLBACK_EVENTS);
  const base = FUN_EVENTS.filter(
    e => !(stat.fixed?.type === 'average' && NO_AVERAGE.has(e)),
  );
  return new Set(base);
}

export function coerceFunStatEvent(
  stat: FunStatEventSpec,
  rawEvent: string | null | undefined,
  available: ReadonlySet<string>,
): string {
  const candidate = (rawEvent ?? '').trim();
  if (stat.needsYear) {
    return candidate && available.has(candidate) ? candidate : '';
  }
  if (stat.eventMode === 'select') {
    if (candidate && available.has(candidate)) return candidate;
    return available.has('333') ? '333' : ([...available][0] ?? '333');
  }
  return candidate;
}

export function formatBestPodiumFinisher(value: number, event: string): string {
  if (!value || value <= 0) return '—';
  if (event === '333fm') return (value / 100).toFixed(value % 100 === 0 ? 0 : 2);
  if (event === '333mbf') return formatWcaResult(value, '333mbf', 'single');
  return formatWcaResult(value, event, BEST_TYPE_EVENTS.has(event) ? 'single' : 'average');
}

export function computeMbldPodiumPoints(
  podium: ReadonlyArray<{ value?: number | null }> | undefined | null,
): { sum: number; count: number } | null {
  if (!Array.isArray(podium)) return null;
  const vals = podium.map(p => Number(p?.value)).filter(v => Number.isFinite(v) && v > 0);
  if (vals.length === 0) return null;
  const sum = vals.reduce((acc, v) => acc + (99 - decodeMbldFields(v).dd), 0);
  return { sum, count: vals.length };
}
