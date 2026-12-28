import { query, type QueryRunner } from '../db/connection.js';
import { SITE_ASSISTANT_DAILY_LIMIT } from '@cuberoot/shared/site-assistant';

// Only the isolated acceptance fixture installs this table. The SQL guard
// checks the actual pooled connection too, even if process.env changes.
function localAcceptance() {
  return process.env.NODE_ENV === 'test'
    && process.env.SITE_ASSISTANT_LOCAL_ACCEPTANCE === '1'
    && process.env.DB_NAME === 'site_assistant_acceptance'
    && process.env.DB_HOST?.startsWith('/');
}

/** Reserve before any model call. Failed/cancelled calls retain their reservation. */
export async function reserveAssistantQuestion(run: QueryRunner = query): Promise<{ allowed: boolean; retryAfter: number }> {
  const local = localAcceptance();
  const table = local ? 'site_assistant_acceptance_usage' : 'site_assistant_daily_usage';
  const rows = await run<{ allowed: boolean; retry_after: number }>(`
    WITH today AS (
      SELECT (statement_timestamp() AT TIME ZONE 'Asia/Shanghai')::date AS day
    ), reserved AS (
      INSERT INTO ${table} AS usage (day, questions)
      SELECT day, 1 FROM today
      ${local ? "WHERE current_database() = 'site_assistant_acceptance' AND inet_server_addr() IS NULL" : ''}
      ON CONFLICT (day) DO UPDATE
        SET questions = usage.questions + 1
        WHERE usage.questions < ?
      RETURNING questions
    )
    SELECT EXISTS (SELECT 1 FROM reserved) AS allowed,
      GREATEST(1, CEIL(EXTRACT(EPOCH FROM (
        ((today.day + 1)::timestamp AT TIME ZONE 'Asia/Shanghai') - statement_timestamp()
      ))))::integer AS retry_after
    FROM today
  `, [local ? 100_000 : SITE_ASSISTANT_DAILY_LIMIT]);
  if (!rows[0]) throw new Error('quota unavailable');
  return { allowed: rows[0].allowed, retryAfter: rows[0].retry_after };
}
