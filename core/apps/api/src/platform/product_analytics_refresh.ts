import { setTimeout as sleep } from 'node:timers/promises';
import type { AnalyticsReportAudience } from '@cuberoot/shared/product-analytics';
import { platformQuery, type PlatformDb } from './db.js';
import { createProductAnalyticsAggregate, type AnalyticsEventRow } from './product_analytics_aggregate.js';

const BATCH_SIZE = 2_000;
const BATCH_PAUSE_MS = 250;
const FILTERS = (['public', 'member', 'anonymous', 'admin'] as const).flatMap(audience =>
  [28, 7, 14, 30].map(days => ({ days, audience })));
const WEB_EVENT = "e.surface = 'web' AND e.dimensions->>'schemaVersion' = '1'";
const PROJECTION = `e.id::text,
  (EXTRACT(EPOCH FROM e.occurred_at) * 1000000)::float8 AS occurred,
  (EXTRACT(EPOCH FROM e.expires_at) * 1000000)::float8 AS expires,
  e.event_name AS "eventName", e.dimensions, e.user_id::text AS "accountId"`;

export function createProductAnalyticsRefresh(
  db: PlatformDb,
  { batchSize = BATCH_SIZE, pauseMs = BATCH_PAUSE_MS } = {},
) {
  const aggregate = createProductAnalyticsAggregate();
  let initialCutoff: string | undefined;
  let cursor: { expiry: string; id: string } | null = null;
  let bootstrapped = false;
  const pause = () => pauseMs > 0 ? sleep(pauseMs) : Promise.resolve();

  async function bootstrap() {
    if (bootstrapped) return;
    initialCutoff ??= (await platformQuery<{ cutoff: string }>(db, 'SELECT NOW()::text AS cutoff'))[0]!.cutoff;
    while (!bootstrapped) {
      // Select the bounded page before filtering by analytics dimensions,
      // so PostgreSQL can seek through the existing (expires_at, id) index.
      // Bind cursors as text before casting to preserve all microseconds.
      const rows = await platformQuery<{ id: string; expiry: string; event: AnalyticsEventRow | null }>(db, `
        WITH batch AS MATERIALIZED (
          SELECT id, expires_at, occurred_at, user_id, event_name, surface, dimensions
          FROM platform_analytics_events
          WHERE (expires_at, id) > ($2::text::timestamptz, $3::uuid)
          ORDER BY expires_at, id LIMIT $4
        )
        SELECT e.id::text, e.expires_at::text AS expiry, row_to_json(source) AS event
        FROM batch e
        LEFT JOIN LATERAL (
          SELECT ${PROJECTION}
          WHERE ${WEB_EVENT} AND e.expires_at > $1::text::timestamptz
            AND e.occurred_at >= $1::text::timestamptz - INTERVAL '720 hours'
        ) source ON TRUE
        ORDER BY e.expires_at, e.id`, [
        initialCutoff, cursor?.expiry ?? initialCutoff, cursor?.id ?? '00000000-0000-0000-0000-000000000000', batchSize,
      ]);
      aggregate.apply(rows);
      if (rows.length < batchSize) {
        bootstrapped = true;
      } else {
        const last = rows[rows.length - 1]!;
        cursor = { expiry: last.expiry, id: last.id };
        await pause();
      }
    }
  }

  async function syncChanges() {
    while (true) {
      const rows = await platformQuery<{ eventId: string; revision: string; source: AnalyticsEventRow | null }>(db, `
        SELECT change.event_id::text AS "eventId", change.revision::text, row_to_json(source) AS source
        FROM (SELECT event_id, revision FROM platform_product_analytics_changes ORDER BY event_id LIMIT $1) change
        LEFT JOIN LATERAL (
          SELECT ${PROJECTION} FROM platform_analytics_events e
          WHERE e.id = change.event_id AND ${WEB_EVENT} AND e.expires_at > NOW()
            AND e.occurred_at >= NOW() - INTERVAL '720 hours'
          LIMIT 1
        ) source ON TRUE
        ORDER BY change.event_id`, [batchSize]);
      if (rows.length === 0) return;
      aggregate.apply(rows.map(row => ({ id: row.eventId, event: row.source })));
      // A concurrent update gets a different revision and survives this ack.
      await platformQuery(db, `DELETE FROM platform_product_analytics_changes AS change
        USING UNNEST($1::uuid[], $2::bigint[]) AS done(event_id, revision)
        WHERE change.event_id = done.event_id AND change.revision = done.revision`,
      [rows.map(row => row.eventId), rows.map(row => row.revision)]);
      if (rows.length === batchSize) await pause();
    }
  }

  async function saveReport(days: number, audience: AnalyticsReportAudience, asOf: number) {
    const report = aggregate.report(days, audience, asOf);
    await platformQuery(db, `
      INSERT INTO platform_product_analytics_reports (days, audience, generated_at, report)
      VALUES ($1, $2, $3, $4::jsonb)
      ON CONFLICT (days, audience) DO UPDATE SET generated_at = EXCLUDED.generated_at, report = EXCLUDED.report
      WHERE platform_product_analytics_reports.generated_at <= EXCLUDED.generated_at`,
    [days, audience, new Date(asOf / 1000).toISOString(), report]);
  }

  return {
    async run(filters: ReadonlyArray<{ days: number; audience: AnalyticsReportAudience }> = FILTERS) {
      await bootstrap();
      await syncChanges();
      const [{ asOf }] = await platformQuery<{ asOf: number }>(db,
        'SELECT (EXTRACT(EPOCH FROM NOW()) * 1000000)::float8 AS "asOf"');
      aggregate.prune(asOf);
      for (const { days, audience } of filters) await saveReport(days, audience, asOf);
    },
    close: aggregate.close,
  };
}
