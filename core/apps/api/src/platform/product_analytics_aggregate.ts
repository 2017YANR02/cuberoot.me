import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { ANALYTICS_REPORT_PAGE_ROWS, type AnalyticsReportAudience, type ProductAnalyticsReport } from '@cuberoot/shared/product-analytics';

export interface AnalyticsEventRow {
  id: string;
  occurred: number;
  expires: number;
  eventName: string;
  accountId: string | null;
  dimensions: Record<string, unknown>;
}

const DAY = 86_400_000_000;
const SUBJECT = "CASE WHEN account_id IS NULL THEN 'session:' || session ELSE 'user:' || account_id END";
const ACTIVITY = "event_name IN ('web.page_view', 'web.page_engaged', 'web.feature_interaction', 'web.feature_use')";
// Keep both a sliding occurrence window and the independent source retention cutoff.
const reportWindow = (prefix: '' | 'u.') => `${prefix}occurred >= ?1 AND ${prefix}expires > ?2
  AND (${prefix}audience = ?3 OR (?3 = 'public' AND ${prefix}audience IN ('anonymous', 'member')))`;
const WINDOW = reportWindow('');
const USE_WINDOW = reportWindow('u.');
const VIEWS = "COUNT(*) FILTER (WHERE event_name = 'web.page_view') AS views";
const ACTIVITY_SESSIONS = `COUNT(DISTINCT session) FILTER (WHERE event_name = 'web.feature_interaction') AS interactingSessions,
  COUNT(DISTINCT session) FILTER (WHERE event_name = 'web.feature_use') AS usingSessions`;

export function createProductAnalyticsAggregate() {
  const db = new DatabaseSync(':memory:');
  // The projection lives only in the worker. Distinct IDs and intermediate
  // groups never reach the snapshot table or the client.
  db.exec(`
    PRAGMA temp_store = MEMORY;
    CREATE TABLE events (
      id BLOB PRIMARY KEY, occurred INTEGER, expires INTEGER, event_name TEXT,
      account_id TEXT, audience TEXT, session TEXT, route TEXT, feature TEXT, device TEXT,
      language TEXT, view TEXT, entry TEXT, placement TEXT, layout TEXT, position TEXT,
      entry_point TEXT, source_view TEXT, source_placement TEXT, source_position TEXT
    ) WITHOUT ROWID;
    CREATE INDEX events_attributed_use ON events (session, feature, source_view, source_placement, source_position, occurred)
      WHERE event_name = 'web.feature_use' AND entry_point IN ('home', 'search');
  `);
  const upsert = db.prepare(`INSERT OR REPLACE INTO events VALUES (${Array(20).fill('?').join(', ')})`);
  const remove = db.prepare('DELETE FROM events WHERE id = ?');
  const prune = db.prepare('DELETE FROM events WHERE occurred < ? OR expires <= ?');

  function apply(rows: Iterable<{ id: string; event: AnalyticsEventRow | null }>) {
    db.exec('BEGIN');
    try {
      for (const { id, event } of rows) {
        // PostgreSQL emits the canonical lowercase UUID form. Store its 16 bytes.
        const eventId = Buffer.from(id.replaceAll('-', ''), 'hex');
        if (!event) {
          remove.run(eventId);
          continue;
        }
        const d = event.dimensions;
        const dimension = (key: string) => {
          const value = d[key];
          if (value == null) return null;
          return typeof value === 'object' ? JSON.stringify(value) : String(value);
        };
        const entry = event.eventName === 'web.entry_impression' || event.eventName === 'web.entry_click';
        const use = event.eventName === 'web.feature_use';
        upsert.run(eventId, event.occurred, event.expires, event.eventName, event.accountId,
          dimension('audience'), dimension('sessionId'), entry ? null : dimension('route'),
          entry ? null : dimension('feature'), dimension('deviceClass'), entry ? null : dimension('language'),
          entry ? dimension('viewId') : null, entry ? dimension('entryId') : null,
          entry ? dimension('placement') : null, entry ? dimension('layoutVersion') : null,
          entry ? dimension('position') : null, use ? dimension('entryPoint') : null,
          use ? dimension('sourceViewId') : null, use ? dimension('sourcePlacement') : null,
          use ? dimension('sourcePosition') : null);
      }
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  function report(days: number, audience: AnalyticsReportAudience, asOf: number): ProductAnalyticsReport {
    // Node SQLite binds named numeric parameters with the leading prefix.
    const params: Record<string, SQLInputValue> = { '?1': asOf - days * DAY, '?2': asOf, '?3': audience };
    const summary = db.prepare(`SELECT COUNT(*) AS events, COUNT(DISTINCT session) AS sessions,
      COUNT(DISTINCT ${SUBJECT}) FILTER (WHERE audience <> 'anonymous') AS accountUsers,
      COUNT(DISTINCT session) FILTER (WHERE audience = 'anonymous') AS anonymousSessions,
      MIN(occurred) AS firstEvent, MAX(occurred) AS lastEvent FROM events WHERE ${WINDOW}`).get(params)!;
    const timestamp = (value: unknown) => value == null ? null : new Date(Number(value) / 1000).toISOString();

    const pages = db.prepare(`SELECT route, feature, device, language, ${VIEWS},
      COUNT(DISTINCT ${SUBJECT}) AS subjects, COUNT(DISTINCT session) AS sessions,
      COUNT(DISTINCT session) FILTER (WHERE event_name = 'web.page_engaged') AS engagedSessions,
      ${ACTIVITY_SESSIONS},
      COUNT(DISTINCT ${SUBJECT}) FILTER (WHERE event_name = 'web.feature_use') AS usingSubjects,
      COUNT(*) FILTER (WHERE event_name = 'web.feature_use') AS uses
      FROM events WHERE ${WINDOW} AND ${ACTIVITY}
      GROUP BY route, feature, device, language ORDER BY views DESC, route, feature, device, language LIMIT ${ANALYTICS_REPORT_PAGE_ROWS}`).all(params) as ProductAnalyticsReport['pages'];

    const features = db.prepare(`SELECT feature, ${VIEWS},
      COUNT(DISTINCT session) AS sessions, ${ACTIVITY_SESSIONS}
      FROM events WHERE ${WINDOW} AND ${ACTIVITY}
      GROUP BY feature ORDER BY sessions DESC, feature LIMIT 1000`).all(params) as ProductAnalyticsReport['features'];

    const entries = db.prepare(`WITH touches AS (
      SELECT session, view, entry, placement, layout, position, device,
        MIN(occurred) FILTER (WHERE event_name = 'web.entry_impression') AS exposed_at,
        MIN(occurred) FILTER (WHERE event_name = 'web.entry_click') AS clicked_at
      FROM events WHERE ${WINDOW} AND event_name IN ('web.entry_impression', 'web.entry_click')
      GROUP BY session, view, entry, placement, layout, position, device
    ) SELECT e.entry, e.placement, e.layout, e.position, e.device, COUNT(*) AS impressions,
      COUNT(*) FILTER (WHERE e.clicked_at >= e.exposed_at) AS clicks,
      COUNT(*) FILTER (WHERE e.clicked_at >= e.exposed_at AND EXISTS (
        SELECT 1 FROM events u
        WHERE ${USE_WINDOW}
          AND u.event_name = 'web.feature_use' AND u.entry_point IN ('home', 'search')
          AND u.session = e.session AND u.feature = e.entry AND u.source_view = e.view
          AND u.source_placement = e.placement AND u.source_position = e.position
          AND u.occurred >= e.clicked_at AND u.occurred < e.clicked_at + 1800000000
      )) AS usedAfterClick
      FROM touches e WHERE e.exposed_at IS NOT NULL
      GROUP BY e.entry, e.placement, e.layout, e.position, e.device
      ORDER BY impressions DESC, e.entry, e.placement, e.layout, e.position, e.device LIMIT 1000`).all(params) as ProductAnalyticsReport['entries'];

    const frequency = db.prepare(`WITH per_user AS (
      SELECT ${SUBJECT} AS subject, feature,
        COUNT(DISTINCT date(occurred / 1000000, 'unixepoch')) AS days,
        COUNT(DISTINCT session) AS sessions
      FROM events WHERE ${WINDOW} AND event_name = 'web.feature_use' AND audience <> 'anonymous'
      GROUP BY subject, feature
    ) SELECT feature, COUNT(*) AS users, ((SUM(days) * 100 + COUNT(*) / 2) / COUNT(*)) / 100.0 AS activeDaysPerUser,
      ((SUM(sessions) * 100 + COUNT(*) / 2) / COUNT(*)) / 100.0 AS sessionsPerUser FROM per_user GROUP BY feature`).all(params) as ProductAnalyticsReport['frequency'];

    return {
      days, audience, timezone: 'UTC', coverage: 'default_web', retentionDays: 30,
      truncated: pages.length === ANALYTICS_REPORT_PAGE_ROWS || entries.length === 1000,
      summary: {
        events: Number(summary.events), sessions: Number(summary.sessions), accountUsers: Number(summary.accountUsers),
        anonymousSessions: Number(summary.anonymousSessions),
        firstEventAt: timestamp(summary.firstEvent), lastEventAt: timestamp(summary.lastEvent),
      },
      pages, features, entries, frequency,
    };
  }

  return { apply, report, prune: (asOf: number) => prune.run(asOf - 30 * DAY, asOf), close: () => db.close() };
}
