import { randomBytes } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { decodeTimerSolve } from '@cuberoot/shared/timer/persistence';
import { isTimerEventId } from '@cuberoot/shared/timer/types';
import { isVideoReviewSnapshot, videoReviewForVersion, videoShareId, VIDEO_SHARE_MAX_BYTES } from '@cuberoot/shared/timer/video-share';
import { receiveVideoUpload, sniffVideo, storedVideoResponse, VideoUploadError } from '../utils/video_upload.js';
import { timerVideoDirectory } from '../utils/timer_video_files.js';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { query, sql } from '../db/connection.js';
import { getIp } from '../utils/analytics_helpers.js';
import { checkRateLimit, requireAuth } from '../utils/recon_helpers.js';

export const timerReplaySharesRoutes = new Hono<{ Variables: { videoShareOwner: number } }>();
const MAX_SOLVE_BYTES = 512 * 1024;
const shareBodyLimit = bodyLimit({
  maxSize: MAX_SOLVE_BYTES + 16 * 1024,
  onError: (c) => c.json({ error: 'Replay payload too large' }, 413),
});

function makeId(): string {
  return randomBytes(8).toString('base64url');
}

timerReplaySharesRoutes.post('/timer/replay-shares', shareBodyLimit, async (c) => {
  checkRateLimit(getIp(c));
  const user = await requireAuth(c);
  if (!user.uid) return c.json({ error: 'Account session required' }, 401);
  let body: { solve?: unknown };
  try { body = await c.req.json<{ solve?: unknown }>(); } catch { return c.json({ error: 'Invalid JSON' }, 400); }
  if (!body?.solve || typeof body.solve !== 'object' || !('event' in body.solve) || !isTimerEventId(body.solve.event)) {
    return c.json({ error: 'solve is required' }, 400);
  }
  const decoded = decodeTimerSolve(body.solve, body.solve.event);
  if (!decoded) return c.json({ error: 'Invalid solve' }, 400);
  // Older clients send the entire local solve, including its private note.
  delete decoded.comment;
  const solve = JSON.stringify(decoded);
  const byteSize = Buffer.byteLength(solve, 'utf8');
  if (byteSize > MAX_SOLVE_BYTES) return c.json({ error: 'Replay payload too large' }, 413);
  const createdAt = Math.floor(Date.now() / 1000);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const id = makeId();
    try {
      await query(
        'INSERT INTO timer_replay_shares (id, user_id, solve, byte_size, created_at) VALUES (?, ?, ?, ?, ?)',
        [id, user.uid, solve, byteSize, createdAt],
      );
      return c.json({ id });
    } catch (error) {
      if (attempt === 2) throw error;
    }
  }
  return c.json({ error: 'Could not create replay share' }, 503);
});

timerReplaySharesRoutes.get('/timer/replay-shares/:id', async (c) => {
  const id = c.req.param('id');
  if (videoShareId(id) || !/^[A-Za-z0-9_-]{8,16}$/.test(id)) return c.json({ error: 'Not found' }, 404);
  const rows = await query<{ solve: string }>('SELECT solve FROM timer_replay_shares WHERE id = ?', [id]);
  if (!rows.length) return c.json({ error: 'Not found' }, 404);
  c.header('Cache-Control', 'public, max-age=300, s-maxage=3600');
  try {
    const solve = JSON.parse(rows[0].solve);
    delete solve.comment; // Existing links may predate the write-side filter.
    return c.json({ solve });
  } catch { return c.json({ error: 'Not found' }, 404); }
});

// Video IDs have a separate namespace. A zero byte size reserves the ID;
// a positive size publishes the immutable recording and its saved result together.
const videoJsonLimit = bodyLimit({ maxSize: 8 * 1024 * 1024 });
const dayAgo = () => Math.floor(Date.now() / 1000) - 86400;

timerReplaySharesRoutes.post('/timer/video-shares', async (c, next) => {
  const { uid } = await requireAuth(c);
  if (!uid) return c.json({ error: 'Account session required' }, 401);
  c.set('videoShareOwner', uid);
  checkRateLimit(getIp(c), { bucket: 'timer-video-share-ip', max: 30 });
  return next();
}, videoJsonLimit, async c => {
  const uid = c.get('videoShareOwner');
  const snapshot = await c.req.json().catch(() => null);
  if (!isVideoReviewSnapshot(snapshot)) return c.json({ error: 'Invalid video review' }, 400);
  const id = 'v_' + randomBytes(9).toString('base64url');
  const created = await sql.begin(async tx => {
    await tx`SELECT id FROM app_users WHERE id = ${uid} FOR UPDATE`;
    const [usage] = await tx`SELECT COUNT(*) AS count FROM timer_replay_shares
      WHERE user_id = ${uid} AND length(id) = ${id.length} AND created_at > ${dayAgo()}`;
    if (Number(usage.count) >= 12) return false;
    await tx`INSERT INTO timer_replay_shares (id, user_id, solve, byte_size, created_at)
      VALUES (${id}, ${uid}, ${JSON.stringify(snapshot)}, 0, ${Math.floor(Date.now() / 1000)})`;
    return true;
  });
  c.header('Cache-Control', 'no-store');
  return created ? c.json({ id }, 201) : c.json({ error: 'Daily video share limit reached' }, 429);
});

timerReplaySharesRoutes.post('/timer/video-shares/:id/movie', async c => {
  const { uid } = await requireAuth(c);
  if (!uid) return c.json({ error: 'Account session required' }, 401);
  const id = c.req.param('id');
  if (!videoShareId(id)) return c.notFound();
  const [row] = await query<{byte_size: number}>('SELECT byte_size FROM timer_replay_shares WHERE id = ? AND user_id = ?', [id, uid]);
  if (!row) return c.notFound();
  if (row.byte_size > 0) return c.body(null, 204);
  checkRateLimit(String(uid), { bucket: 'timer-video-upload', max: 12 });
  if (Number(c.req.header('content-length')) > VIDEO_SHARE_MAX_BYTES) return c.json({ error: 'Video too large' }, 413);

  const directory = timerVideoDirectory(uid);
  let upload;
  try {
    upload = await receiveVideoUpload(c.req.raw.body, directory, VIDEO_SHARE_MAX_BYTES);
    const { tempPath, sizeBytes } = upload;
    const status = await sql.begin(async tx => {
      // Serialize publication with other uploads and with account deletion.
      await tx`SELECT id FROM app_users WHERE id = ${uid} FOR UPDATE`;
      const [share] = await tx`SELECT byte_size FROM timer_replay_shares WHERE id = ${id} AND user_id = ${uid} FOR UPDATE`;
      if (!share) return 404;
      if (share.byte_size > 0) return 204;
      const [usage] = await tx`SELECT COALESCE(SUM(byte_size), 0) AS bytes FROM timer_replay_shares
        WHERE user_id = ${uid} AND length(id) = ${id.length} AND created_at > ${dayAgo()}`;
      if (Number(usage.bytes) + sizeBytes > 1024 ** 3) return 429;
      await tx`UPDATE timer_replay_shares SET byte_size = ${sizeBytes}, created_at = ${Math.floor(Date.now() / 1000)} WHERE id = ${id}`;
      await fs.rename(tempPath, path.join(directory, id));
      return 204;
    });
    if (status === 404) return c.notFound();
    return status === 204 ? c.body(null, 204) : c.json({ error: 'Daily video upload quota exceeded' }, 429);
  } catch (error) {
    if (error instanceof VideoUploadError) return c.json({ error: error.message }, error.status);
    throw error;
  } finally {
    if (upload) await fs.rm(upload.tempPath, { force: true });
  }
});

timerReplaySharesRoutes.get('/timer/video-shares/:id', async c => {
  c.header('Cache-Control', 'no-store');
  const id = c.req.param('id');
  if (!videoShareId(id)) return c.notFound();
  const [share] = await query<{solve: string}>('SELECT solve FROM timer_replay_shares WHERE id = ? AND byte_size > 0', [id]);
  return share ? c.json(videoReviewForVersion(JSON.parse(share.solve), c.req.query('v'))) : c.notFound();
});

timerReplaySharesRoutes.on(['GET', 'HEAD'], '/timer/video-shares/:id/movie', async c => {
  const id = c.req.param('id');
  if (!videoShareId(id)) return c.notFound();
  const [share] = await query<{ user_id: number; byte_size: number }>(
    'SELECT user_id, byte_size FROM timer_replay_shares WHERE id = ? AND byte_size > 0', [id]);
  if (!share) return c.notFound();
  const filePath = path.join(timerVideoDirectory(share.user_id), id);
  const handle = await fs.open(filePath, 'r');
  try {
    const header = Buffer.alloc(32);
    const { bytesRead } = await handle.read(header, 0, header.length, 0);
    const mime = sniffVideo(header.subarray(0, bytesRead));
    if (!mime) return c.notFound();
    const response = storedVideoResponse({ filePath, size: share.byte_size, mime,
      rangeHeader: c.req.header('range'), headOnly: c.req.method === 'HEAD' });
    response.headers.set('Cache-Control', 'private, max-age=300');
    return response;
  } finally { await handle.close(); }
});
