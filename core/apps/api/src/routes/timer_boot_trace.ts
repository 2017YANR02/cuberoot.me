import { query } from '../db/connection.js';

const fileName = /^[a-zA-Z0-9_-]{1,64}[.](js|css)$/;
const release = /^(unknown|[a-f0-9]{7,12})$/;
const numericKeys = new Set([
  'ms', 'guard', 'hydrate', 'imported', 'timeout', 'incompatible', 'recovered', 'hiddenMs', 'changes',
  'client', 'domReady', 'loaded', 'retry', 'freeze', 'resume', 'sequence', 'tasks', 'taskMs', 'longestMs',
  'ttfb', 'dns', 'connect', 'count', 'bytes', 'cached',
]);

function integer(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 2147483647;
}

function validDetail(value: unknown): boolean {
  if (!value || typeof value !== 'object' || !('ms' in value) || !integer(value.ms)) return false;
  return Object.entries(value).every(([key, item]) => {
    if (numericKeys.has(key)) return integer(item);
    if (['hidden', 'online', 'worker'].includes(key)) return typeof item === 'boolean';
    if (key === 'net') return typeof item === 'string' && ['slow-2g', '2g', '3g', '4g'].includes(item);
    if (key === 'missing') return Array.isArray(item) && item.length <= 4
      && item.every(file => typeof file === 'string' && fileName.test(file));
    if (key === 'slow') return Array.isArray(item) && item.length <= 3
      && item.every(row => row && typeof row.file === 'string' && fileName.test(row.file)
        && integer(row.ms) && integer(row.bytes) && Object.keys(row).length === 3);
    return false;
  });
}

export function parseTrace(body: Record<string, unknown>) {
  const { route, observation, detail } = body;
  if (typeof route !== 'string' || !['origin', 'vercel', 'unknown'].includes(route)
    || typeof body.release !== 'string' || !release.test(body.release)) return null;
  const trace = { route, release: body.release };
  if (observation === undefined && detail === undefined && body.outcome !== 'failure') return trace;
  if (typeof observation !== 'string' || !validDetail(detail)) return null;
  if (body.outcome === 'attempt' && ['hidden', 'visible', 'frozen', 'resumed', 'cached', 'left', 'reload'].includes(observation)
    && detail && typeof detail === 'object' && 'sequence' in detail && integer(detail.sequence)) {
    return { ...trace, lifecycle: { ...detail, state: observation } };
  }
  if (body.outcome === 'success' && observation === 'runtime') return { ...trace, runtime: detail };
  if (body.outcome === 'success' && observation === 'success') return { ...trace, success: detail };
  if (body.outcome === 'failure' && ['failure', 'pending', 'exit'].includes(observation)) {
    return { ...trace, [observation]: detail };
  }
  return null;
}

export interface TraceFilters {
  browser?: string;
  os?: string;
  route?: string;
  release?: string;
}

// All percentiles are computed within the selected cohort. Keep failures separate
// from sampled successes, otherwise the 100% failure sample skews normal latency.
export async function readBootTraces(days: number, filters: TraceFilters) {
  const [result] = await query(`
    WITH base AS (
      SELECT boot_id, path, attempted_at, outcome, failure_kind, trace,
             trace->>'browser' AS browser, os_family AS os, os_major,
             trace->>'route' AS route, trace->>'release' AS release,
             (failure_kind = 'timeout' OR trace->'failure'->>'timeout' IS NOT NULL) AS timeout
      FROM timer_boot_events
      WHERE attempted_at >= NOW() - (? * INTERVAL '1 day') AND trace IS NOT NULL
    ), selected AS (
      SELECT * FROM base
      WHERE browser = COALESCE(?::text, browser) AND os = COALESCE(?::text, os)
        AND route = COALESCE(?::text, route) AND release = COALESCE(?::text, release)
    ), daily AS (
      SELECT (attempted_at AT TIME ZONE 'UTC')::date AS day, count(*) AS attempts,
             count(*) FILTER (WHERE outcome = 'success') AS successes,
             count(*) FILTER (WHERE outcome = 'failure') AS failures,
             count(*) FILTER (WHERE trace->'runtime' IS NOT NULL) AS runtime,
             count(*) FILTER (WHERE trace->'failure'->>'incompatible' IS NOT NULL) AS incompatible,
             count(*) FILTER (WHERE timeout) AS timeouts,
             count(*) FILTER (WHERE timeout AND trace->'failure' IS NOT NULL AND trace->'failure'->>'hydrate' IS NULL) AS early,
             count(*) FILTER (WHERE timeout AND trace->'failure'->>'hydrate' IS NOT NULL) AS loading,
             count(*) FILTER (WHERE timeout AND trace->'exit' IS NOT NULL) AS exits,
             count(*) FILTER (WHERE timeout AND trace->'success'->>'recovered' IS NOT NULL) AS recovered,
             count(*) FILTER (WHERE timeout AND trace->'pending' IS NOT NULL) AS pending,
             count(*) FILTER (WHERE timeout AND trace->'failure'->>'hidden' = 'true') AS hidden
      FROM selected GROUP BY 1
    ), incomplete AS (
      SELECT COALESCE(trace->'lifecycle'->>'state', 'unknown') AS state, count(*) AS n
      FROM selected WHERE outcome = 'attempt' GROUP BY 1
    ), samples AS (
      SELECT outcome, trace->outcome AS detail FROM selected WHERE trace->outcome IS NOT NULL
    ), stages AS (
      SELECT outcome, stage, count(*) AS n,
             percentile_disc(ARRAY[0.5,0.9,0.95,0.99]) WITHIN GROUP (ORDER BY duration) AS percentiles
      FROM samples CROSS JOIN LATERAL (VALUES
        ('ttfb', (detail->>'ttfb')::int),
        ('client', (detail->>'client')::int - (detail->>'guard')::int),
        ('react', (detail->>'hydrate')::int - (detail->>'client')::int),
        ('longest', (detail->>'longestMs')::int),
        ('tasks', (detail->>'taskMs')::int),
        ('hydrate', (detail->>'hydrate')::int - (detail->>'guard')::int),
        ('imported', (detail->>'imported')::int - (detail->>'hydrate')::int),
        ('render', (detail->>'ms')::int - (detail->>'imported')::int),
        ('total', (detail->>'ms')::int),
        ('visible', CASE WHEN detail->>'hiddenMs' IS NOT NULL THEN
          GREATEST(0, (detail->>'ms')::bigint - COALESCE((detail->>'guard')::bigint, 0) - (detail->>'hiddenMs')::bigint) END)
      ) AS times(stage, duration)
      WHERE duration >= 0 GROUP BY outcome, stage
    ), recent AS (
      SELECT s.boot_id, s.path, s.attempted_at, s.failure_kind, s.os, s.os_major, s.trace,
             d.diagnostic_code, d.error_message, d.evidence
      FROM (SELECT * FROM selected WHERE outcome = 'failure' ORDER BY attempted_at DESC LIMIT 50) s
      LEFT JOIN app_boot_diagnostics d ON d.event_id = s.boot_id AND d.path = s.path
    )
    SELECT json_build_object(
      'browser', array_agg(DISTINCT browser ORDER BY browser),
      'os', array_agg(DISTINCT os ORDER BY os),
      'route', array_agg(DISTINCT route ORDER BY route),
      'release', array_agg(DISTINCT release ORDER BY release)
    ) AS options,
    COALESCE((SELECT json_agg(incomplete ORDER BY n DESC, state) FROM incomplete), '[]') AS incomplete,
    COALESCE((SELECT json_agg(daily ORDER BY day DESC) FROM daily), '[]') AS daily,
    COALESCE((SELECT json_agg(stages ORDER BY outcome DESC, stage) FROM stages), '[]') AS stages,
    COALESCE((SELECT json_agg(recent ORDER BY attempted_at DESC) FROM recent), '[]') AS recent
    FROM base
  `, [days, filters.browser, filters.os, filters.route, filters.release]);
  return result;
}
