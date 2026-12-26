import { Hono } from 'hono';
import { getIp } from '../utils/analytics_helpers.js';
import { bodyLimit } from 'hono/body-limit';
import type { TimerSyncEntry } from '@cuberoot/shared/timer/backup-client';
import { decodeTimerSolve } from '@cuberoot/shared/timer/persistence';
import { isTimerEventId } from '@cuberoot/shared/timer/types';
import { type QueryRunner, withTransaction } from '../db/connection.js';
import { requireAuth, checkRateLimit, type WcaUser } from '../utils/recon_helpers.js';

/**
 * /v1/timer/backup — per-user single-snapshot cloud backup of the solo timer DB.
 *
 *   GET    /timer/backup          — pull the caller's snapshot ({ exists:false } when none)
 *   GET    /timer/backup?meta=1   — metadata only (no blob), for the "last synced" label
 *   POST   /timer/backup          — replace the caller's snapshot ({ blob, solveCount })
 *   DELETE /timer/backup          — wipe the caller's snapshot
 *
 * Identity always comes from requireAuth(c).wcaId (Bearer JWT) — the client never
 * asserts a userId (unlike the legacy /progress endpoint). `blob` is the verbatim
 * exportJson() string; the client restores it via importJson() (full replace).
 * Upsert is keyed by wca_id alone — one snapshot per user (whole DB, not per-session).
 */
export const timerBackupsRoutes = new Hono();

// 16 MB — full DBs run ~0.7-3.5 MB, tens of MB with Bluetooth move streams.
// (A single event/session is far smaller; this snapshot holds the whole timer DB.)
const MAX_BLOB_BYTES = 16 * 1024 * 1024;

// Reject oversized bodies BEFORE c.req.json() buffers + parses them — the host is
// memory-tight, so the byte check below is only a secondary precise bound. The
// extra 64KB covers JSON envelope overhead around the blob.
const backupBodyLimit = bodyLimit({
  maxSize: MAX_BLOB_BYTES + 64 * 1024,
  onError: (c) => c.json({ error: 'Payload too large (max 16MB)' }, 413),
});

// Authentication can precede a slow body upload. Recheck ownership after parsing and
// share the account lock with other readers until the operation commits. WCA changes,
// merge and deletion take an exclusive lock, so no write can land under a retired key.
function withTimerOwner<T>(user: WcaUser, work: (tx: QueryRunner) => Promise<T>) {
  return withTransaction(async tx => {
    if (user.uid == null) return null;
    const owners = await tx(`SELECT id FROM app_users WHERE id = ? AND merged_into_user_id IS NULL
      AND COALESCE(wca_id, 'u' || id::text) = ? FOR SHARE`, [user.uid, user.wcaId]);
    if (!owners.length) return null;
    return work(tx);
  });
}

interface BackupRow {
  blob: string;
  byte_size: number;
  solve_count: number;
  updated_at: number;
}

timerBackupsRoutes.get('/timer/backup', async (c) => {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  checkRateLimit(getIp(c));
  const authUser = await requireAuth(c);
  const metaOnly = c.req.query('meta') === '1';
  const cols = metaOnly
    ? 'byte_size, solve_count, updated_at'
    : 'blob, byte_size, solve_count, updated_at';
  const rows = await withTimerOwner(authUser, tx => tx<BackupRow>(
    `SELECT ${cols} FROM timer_backups WHERE wca_id = ?`,
    [authUser.wcaId],
  ));
  if (rows === null) return c.json({ error: 'Account changed' }, 409);
  if (rows.length === 0) return c.json({ exists: false });
  const r = rows[0];
  const out: Record<string, unknown> = {
    exists: true,
    byteSize: Number(r.byte_size),
    solveCount: Number(r.solve_count),
    updatedAt: Number(r.updated_at),
  };
  if (!metaOnly) out.blob = String(r.blob);
  return c.json(out);
});

timerBackupsRoutes.post('/timer/backup', backupBodyLimit, async (c) => {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  checkRateLimit(getIp(c));
  const authUser = await requireAuth(c);
  let body: { blob?: string; solveCount?: number };
  try {
    body = await c.req.json<{ blob?: string; solveCount?: number }>();
  } catch {
    return c.json({ error: 'invalid json' }, 400);
  }

  if (typeof body.blob !== 'string' || body.blob.length === 0) {
    return c.json({ error: 'blob is required' }, 400);
  }
  const byteSize = Buffer.byteLength(body.blob, 'utf8');
  if (byteSize > MAX_BLOB_BYTES) {
    return c.json({ error: 'Payload too large (max 16MB)' }, 413);
  }
  const solveCount = Number.isFinite(body.solveCount)
    ? Math.max(0, Math.floor(body.solveCount as number))
    : 0;
  const now = Math.floor(Date.now() / 1000);
  const saved = await withTimerOwner(authUser, tx => tx(
    `INSERT INTO timer_backups (wca_id, blob, byte_size, solve_count, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (wca_id) DO UPDATE SET
       blob = EXCLUDED.blob,
       byte_size = EXCLUDED.byte_size,
       solve_count = EXCLUDED.solve_count,
       updated_at = EXCLUDED.updated_at`,
    [authUser.wcaId, body.blob, byteSize, solveCount, now],
  ));
  if (saved === null) return c.json({ error: 'Account changed' }, 409);
  return c.json({ ok: true, updatedAt: now, byteSize, solveCount });
});

timerBackupsRoutes.delete('/timer/backup', async (c) => {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  checkRateLimit(getIp(c));
  const authUser = await requireAuth(c);
  const deleted = await withTimerOwner(authUser, tx =>
    tx('DELETE FROM timer_backups WHERE wca_id = ?', [authUser.wcaId]));
  if (deleted === null) return c.json({ error: 'Account changed' }, 409);
  return c.json({ ok: true });
});

// New solves only. No remote overwrite or delete, even on replay after a lost response.
timerBackupsRoutes.post('/timer/sync', bodyLimit({ maxSize: 4 * 1024 * 1024 }), async c => {
  const user = await requireAuth(c);
  c.header('Cache-Control', 'private, no-store');
  checkRateLimit(user.wcaId, { bucket: 'timer-sync', max: 360 });
  const body = await c.req.json().catch(() => null);
  if (!user.uid || body?.uid !== user.uid) return c.json({ error: 'Account changed' }, 403);
  if (typeof body.cursor !== 'string' || !/^\d{1,18}$/.test(body.cursor)
    || !Array.isArray(body.entries) || body.entries.length > 500) return c.json({ error: 'Invalid page' }, 400);
  const entries: TimerSyncEntry[] = [];
  for (const item of body.entries) {
    const session = item?.session;
    const solve = isTimerEventId(item?.solve?.event) ? decodeTimerSolve(item.solve, item.solve.event) : null;
    if (!solve || solve.id.length > 256 || typeof session?.id !== 'string' || !session.id || session.id.length > 256
      || ['__proto__','constructor','prototype'].includes(session.id)
      || typeof session.name !== 'string' || !session.name || session.name.length > 1024
      || !Number.isSafeInteger(session.createdTs) || session.createdTs < 0 || session.createdTs > 8.64e15
      || (session.event !== undefined && !isTimerEventId(session.event))) return c.json({ error:'Invalid entry' }, 400);
    entries.push({ solve, session: { id:session.id, name:session.name, event:session.event, createdTs:session.createdTs } });
  }
  const page = await withTimerOwner(user, async tx => {
    // Serialize writers before nextval so cursors cannot jump over uncommitted rows.
    await tx('SELECT pg_advisory_xact_lock(hashtextextended(?, 425))', [user.wcaId]);
    if (entries.length) await tx(`INSERT INTO timer_sync(wca_id,solve_id,entry)
      SELECT ?, value->'solve'->>'id', value FROM jsonb_array_elements(?::text::jsonb)
      ON CONFLICT(wca_id,solve_id) DO NOTHING`, [user.wcaId, JSON.stringify(entries)]);
    const rows = await tx<{ revision:string; entry: TimerSyncEntry }>(
      `WITH page AS (
        SELECT revision, entry FROM timer_sync
        WHERE wca_id=? AND revision>?::bigint ORDER BY revision LIMIT 500
      ), sized AS (
        SELECT *, sum(octet_length(entry::text)) OVER (ORDER BY revision) AS bytes FROM page
      )
      SELECT revision::text AS revision, entry FROM sized
      WHERE bytes <= 4194304 OR revision = (SELECT min(revision) FROM page)
      ORDER BY sized.revision`, [user.wcaId,body.cursor]);
    return { entries: rows.map(row => row.entry), cursor: rows.at(-1)?.revision ?? body.cursor, more: rows.length > 0 };
  });
  if (page === null) return c.json({ error: 'Account changed' }, 409);
  return c.json(page);
});
