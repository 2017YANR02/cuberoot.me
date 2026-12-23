import { expect, it } from 'vitest';
import { chartHistory, compact, DAY, emptyHistory, HOUR, parseHistory } from '@/lib/admin-traffic-history';
import { archiveEnd } from '@/lib/admin-traffic-cache.server';
import type { TrafficPoint } from '@/lib/admin-traffic';

const midnight = Date.parse('2026-12-23T00:00:00+08:00');
const row = (end: number, requests: number | null = 1): TrafficPoint => ({
  end, web: null, api: null,
  cdn: { requests, actions: { denied: 1, limited: 0, challenges: 1, solved: 0 } },
});

it('retains daily totals across Beijing midnights and compares like-sized complete periods', () => {
  const rows = Array.from({ length: 180 * 24 }, (_, i) => row(midnight - i * HOUR));
  const archived = compact(emptyHistory(), rows, midnight);
  expect(archived.hours).toHaveLength(14 * 24);
  expect(archived.days).toHaveLength(166);
  expect(archived.days.at(-1)).toMatchObject({
    start: midnight - 15 * DAY, end: midnight - 14 * DAY,
    cdn: { requests: 24, actions: { denied: 24 } }, covered: { cdn: DAY, api: 0 },
  });
  const replayed = compact(archived, rows.slice(0, 72), midnight);
  expect(replayed).toEqual(archived);
  for (const [range, width, bars] of [
    ['1d', 1, 24], ['3d', 3, 24], ['7d', 6, 28], ['30d', 24, 30], ['90d', 72, 30],
  ] as const) {
    const chart = chartHistory(replayed, range, midnight);
    expect(chart.points).toHaveLength(bars);
    expect(chart.points.every(p => p.cdn.requests === width)).toBe(true);
    expect(chart.current.cdn.requests).toBe(width * bars);
    expect(chart.previous?.cdn.requests).toBe(width * bars);
    expect(chart.current.covered.cdn).toBe(width * bars * HOUR);
    expect(chart.current.api).toBeNull();
  }
});

it('keeps zeroes, gaps and unavailable firewall data distinct through daily compaction', () => {
  const old = midnight - 20 * DAY;
  const partial = { ...row(old), cdn: { requests: 1, actions: null } };
  const saved = compact(emptyHistory(), [row(old - HOUR, 0), partial, row(midnight, 3)], midnight);
  const now = midnight + HOUR;
  const updated = compact(saved, [row(midnight, null), row(now, 0)], now);
  const chart = chartHistory(updated, '30d', now);
  expect(chart.current.cdn).toEqual({ requests: 4, actions: null });
  expect(chart.current.covered.cdn).toBe(4 * HOUR);
  expect(chart.points[0].cdn.requests).toBeNull();
  expect(chart.points.at(-1)).toMatchObject({ start: midnight, end: now, cdn: { requests: 0 } });
  expect(chart.previous).toBeNull();
  expect(archiveEnd(saved, midnight + HOUR + 10 * 60_000)).toBe(midnight);
  expect(archiveEnd(saved, midnight + HOUR + 12 * 60_000)).toBe(now);
  expect(() => compact(saved, [row(now - 1)], now)).toThrow('Unaligned');
});

it('does not infer missing protection details or permit duplicate records in saved data', () => {
  const old = midnight - 22 * DAY;
  const partial: TrafficPoint = { ...row(old), web: { requests: 70, countsOnly: true } };
  const full: TrafficPoint = { ...row(old - HOUR), web: {
    requests: 40, denied: 1, limited: 2, errors: 3, browserDenied: 0, coreDenied: 0, bulkAllowed: 0,
  } };
  const history = compact(emptyHistory(), [partial, full, row(midnight)], midnight);
  const restored = parseHistory(JSON.stringify(history));
  expect(restored.days[0].web).toEqual({ requests: 110, countsOnly: true });
  const chart = chartHistory(restored, '90d', midnight);
  expect(chart.current.covered.web).toBe(2 * HOUR);
  expect(chart.current.web).toEqual({ requests: 110, countsOnly: true });
  const overlap = { ...history, hours: [partial, ...history.hours] };
  expect(() => parseHistory(JSON.stringify(overlap))).toThrow('Invalid traffic interval');
  const broken = { ...history, hours: [{ ...row(midnight), web: { requests: -1, countsOnly: true } }] };
  expect(() => parseHistory(JSON.stringify(broken))).toThrow('Invalid traffic interval');
});
