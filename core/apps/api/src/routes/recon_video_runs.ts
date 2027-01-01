import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { isReconVideoUrl } from '@cuberoot/shared/recon-completion';
import {
  summarizeVideoRun, verifyVideoRun, videoScramble, videoSourceKey, type VideoRun, type VideoRunSource,
} from '@cuberoot/shared/recon-video-run';
import { query } from '../db/connection.js';
import { requireAdmin } from '../utils/recon_helpers.js';

/** Keep recognition diagnostics out of the public recon/list, exports and caches. */
export const reconVideoRuns = new Hono();
const path = '/recon-video-runs';
const sourceFields = `r.id, r.event, r.value, r.solve_num AS "solveNum", r.person_id AS "personId",
  r.record_type AS "recordType", r.video_url AS "videoUrl", r.wca_scramble AS "wcaScramble",
  r.optimal_scramble AS "optimalScramble", r.scramble`;
// The receipt key also contains the stored source links. Older rows can use
// bare video IDs. Never copy file paths or inline video data into a run.
function canStoreSource(source: VideoRunSource) {
  return !source.videoUrl?.trim() || source.videoUrl.trim().split(/\s+/).every(value =>
    isReconVideoUrl(value) || /^[\w-]+(?:[?#][^\\/]*)?$/.test(value));
}
reconVideoRuns.use(path, async (c, next) => {
  c.header('Cache-Control', 'private, no-store');
  c.header('Vary', 'Authorization', { append: true });
  await requireAdmin(c);
  await next();
});
reconVideoRuns.get(path, async c => {
  const id = c.req.query('id');
  if (id !== undefined) {
    if (!/^[1-9]\d{0,8}$/.test(id)) return c.json({ error: 'Invalid reconstruction' }, 400);
    const rows = await query<{ payload: VideoRun }>(
      'SELECT payload FROM recon_video_runs WHERE recon_id = ? ORDER BY recorded_at DESC, id DESC LIMIT 50', [Number(id)]);
    return c.json({ runs: rows.map(row => row.payload) });
  }
  const rows = await query<VideoRunSource & { payload: VideoRun; previously_solved: boolean }>(
    `SELECT DISTINCT ON (v.recon_id) ${sourceFields}, v.payload - 'algorithm' - 'issue' AS payload,
      BOOL_OR((v.payload->>'solved')::boolean) OVER (
        PARTITION BY v.recon_id, v.payload->>'sourceKey', v.payload->>'scramble'
      ) AS previously_solved
     FROM recon_video_runs v JOIN recons r ON r.id = v.recon_id
     ORDER BY v.recon_id, v.recorded_at DESC, v.id DESC`);
  return c.json({ rows: rows.map(row => {
    const summary = summarizeVideoRun(row.payload, row.previously_solved);
    // The list projects the displayed setup. It can stay the same when the
    // official scramble changes. Invalidate the badge, keeping history intact.
    if (!canStoreSource(row) || row.recordType === 'timing' || row.payload.scramble !== videoScramble(row) ||
        summary.sourceKey !== videoSourceKey(row)) {
      return { ...summary, sourceKey: '', solved: false, previouslySolved: false };
    }
    return summary;
  }) });
});

reconVideoRuns.post(path, bodyLimit({
  maxSize: 32768,
  onError: c => c.json({ error: 'Video result too large' }, 413),
}), async c => {
  const input = await c.req.json().catch(() => null);
  if (!Number.isSafeInteger(input?.reconId) || input.reconId < 1 || input.reconId > 999999999)
    return c.json({ error: 'Invalid reconstruction' }, 400);
  const [source] = await query<VideoRunSource>(`SELECT ${sourceFields} FROM recons r WHERE r.id = ?`, [input.reconId]);
  if (!source) return c.json({ error: 'Not found' }, 404);
  if (!canStoreSource(source)) return c.json({ error: 'Invalid video source' }, 422);
  const run = await verifyVideoRun(input, source);
  if (!run) return c.json({ error: 'Invalid video result or changed scramble' }, 422);
  const inserted = await query<{ id: string }>(
    `INSERT INTO recon_video_runs (id, recon_id, payload) VALUES (?, ?, ?::jsonb)
     ON CONFLICT (id) DO NOTHING RETURNING id`, [run.id, run.reconId, JSON.stringify(run)]);
  if (!inserted.length) return c.json({ error: 'Run already recorded' }, 409);
  return c.json({ ok: true }, 201);
});

