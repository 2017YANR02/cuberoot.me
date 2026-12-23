export const STEP = 5 * 60_000;
export const BUCKETS = 24;
export const SOURCES = ['cdn', 'web', 'api'] as const;
export type TrafficSource = typeof SOURCES[number];
// Older hourly reports contain request counts without the protection breakdown.
export type OriginCounts = { requests: number; countsOnly: true } | {
  requests: number;
  denied: number;
  limited: number;
  errors: number;
  browserDenied: number;
  coreDenied: number;
  bulkAllowed: number;
};
export type TrafficPoint = {
  end: number;
  cdn: { requests: number | null; actions: {
    denied: number; limited: number; challenges: number; solved: number;
  } | null };
  web: OriginCounts | null;
  api: OriginCounts | null;
};

export function hourTotal(points: TrafficPoint[], source: TrafficSource, previous = false) {
  const rows = previous ? points.slice(0, 12) : points.slice(12);
  if (rows.length !== 12) return null;
  let total = 0;
  for (const row of rows) {
    const value = row[source]?.requests;
    if (value == null) return null;
    total += value;
  }
  return total;
}
