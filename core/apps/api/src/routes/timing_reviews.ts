import { Hono, type MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { z } from 'zod';
import { createRequire } from 'node:module';
import { isWcaIdFormat } from '@cuberoot/shared/account';
import { insertNotifications } from '../utils/notify.js';
import { ADMIN_WCA_IDS } from '@cuberoot/shared/admin';
import {
  REVIEW_CHUNK, REVIEW_ISSUES, REVIEW_MAX_FILE, REVIEW_MAX_FILES, REVIEW_MIMES, REVIEW_STATES,
  cleanPair, reviewKey, type ReportFacts, type ReportLine, type PublicReport, type ReviewFile, type ReviewData, type TimingReview,
} from '@cuberoot/shared/timing-review';
import { query, withTransaction, type QueryRunner } from '../db/connection.js';
import { checkRateLimit } from '../utils/rate_limit.js';
import { verifySession } from '../utils/session.js';

type ReviewEnv = { Variables: { reviewOwner: number; signer: string } };
export const timingReviewRoutes = new Hono<ReviewEnv>();

// Only current first-party sessions, never API keys or preview identities.
// Re-read the binding instead of trusting a previously issued token's WCA ID.
const requireLinkedAccount: MiddlewareHandler<ReviewEnv> = async (c, next) => {
  c.header('Cache-Control', 'private, no-store');
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('Cross-Origin-Resource-Policy', 'same-site');
  const token = c.req.header('Authorization')?.match(/^Bearer (\S+)$/)?.[1];
  if (!token || !process.env.JWT_SECRET) return c.json({ error: 'Unauthorized' }, 401);
  let session;
  try { session = verifySession(token); }
  catch { return c.json({ error: 'Unauthorized' }, 401); }
  // BIGINT identities may arrive as decimal strings from PostgreSQL.
  const uid = Number(session.uid);
  if (!Number.isSafeInteger(uid) || uid <= 0 || !session.exp || 'previewId' in session) {
    return c.json({ error: 'Forbidden' }, 403);
  }
  const [owner] = await query<{ wca_id: string }>(
    'SELECT wca_id FROM app_users WHERE id=? AND merged_into_user_id IS NULL AND NOT forum_banned',
    [uid],
  );
  if (!owner?.wca_id || !isWcaIdFormat(owner.wca_id) || session.wcaId !== owner.wca_id) {
    return c.json({ error: 'Forbidden' }, 403);
  }
  c.set('reviewOwner', uid);
  c.set('signer', owner.wca_id);
  await next();
};
timingReviewRoutes.use('/timing-reviews/*', requireLinkedAccount);
timingReviewRoutes.use('/timing-reports/*', requireLinkedAccount);

const id = z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/);
const person = z.string().regex(/^\d{4}[A-Z0-9]{4}\d{2}$/);
const attempt = z.object({
  compId: id, eventId: id, round: id, attempt: z.int().min(1).max(100), version: z.int().nonnegative(),
});
const frame = z.int().min(0).max(2147483647).nullable();
const review = attempt.extend({
  publicationAction: z.discriminatedUnion('action', [
    z.object({ action: z.literal('withdraw') }),
    z.object({ action: z.literal('publish'), named: z.boolean(), images: z.boolean() }),
  ]).optional(),
  date: z.union([z.iso.date(), z.literal('')]), value: z.int().min(-2).max(2147483647),
  state: z.enum(REVIEW_STATES), issues: z.array(z.enum(REVIEW_ISSUES)).max(REVIEW_ISSUES.length),
  rules: z.string().max(200), recommendation: z.string().max(200),
  start: frame, end: frame, fps: z.number().positive().max(10000).nullable(),
  seconds: z.number().positive().max(86400).nullable().optional(), method: z.enum(['fps', 'timestamp']).optional(),
  notes: z.string().max(10000), submitted: z.boolean(), outcome: z.string().max(2000),
  files: z.array(z.object({
    id: z.uuidv4(), captureId: z.uuidv4().optional(), name: z.string().min(1).max(255).regex(/^[^/\\\x00-\x1f]+$/),
    mime: z.enum(REVIEW_MIMES), size: z.int().positive().max(REVIEW_MAX_FILE),
  })).max(REVIEW_MAX_FILES),
}).refine(r => new Set(r.issues).size === r.issues.length)
  .refine(r => r.start == null || r.end == null || r.end > r.start)
  .refine(r => new Set(r.files.map(f => f.id)).size === r.files.length);
const filePath = z.object({ file: z.uuidv4(), part: z.coerce.number().int().min(0).max(255) });
const small = bodyLimit({ maxSize: 128 * 1024, onError: c => c.json({ error: 'Too large' }, 413) });

interface Row { publication?: TimingReview['publication']; id: string; entry: ReviewData; version: number; updated_at: Date }
function serialize(row: Row): TimingReview {
  return { ...row.entry, publication: row.publication ?? undefined, version: row.version, updatedAt: row.updated_at.toISOString() };
}

timingReviewRoutes.get('/timing-reviews/:person', async c => {
  const subject = c.req.param('person');
  if (!person.safeParse(subject).success) return c.json({ error: 'Invalid subject' }, 400);
  const rows = await query<Row>(`SELECT r.*, CASE WHEN p.id IS NOT NULL THEN
      jsonb_build_object('reporter', p.snapshot->'reporter', 'images', p.start_png IS NOT NULL) END AS publication
    FROM timing_reviews r LEFT JOIN timing_reports p ON p.review_id=r.id
    WHERE owner_user_id=? AND subject_id=? ORDER BY updated_at DESC`,
    [c.get('reviewOwner'), subject]);
  return c.json(rows.map(serialize));
});

// Only explicitly saved files can be read. No signed public URL, Drive share or media redirect.
timingReviewRoutes.get('/timing-reviews/files/:file/:part', async c => {
  const path = filePath.safeParse(c.req.param());
  if (!path.success) return c.json({ error: 'Invalid file' }, 400);
  const [chunk] = await query<{ content: Buffer }>(
    'SELECT content FROM timing_review_chunks WHERE owner_user_id=? AND file_id=? AND part=? AND review_id IS NOT NULL',
    [c.get('reviewOwner'), path.data.file, path.data.part]);
  if (!chunk) return c.json({ error: 'Not found' }, 404);
  c.header('Content-Type', 'application/octet-stream');
  return c.body(new Uint8Array(chunk.content));
});

timingReviewRoutes.put('/timing-reviews/files/:file/:part',
  bodyLimit({ maxSize: REVIEW_CHUNK, onError: c => c.json({ error: 'Too large' }, 413) }), async c => {
    const path = filePath.safeParse(c.req.param());
    if (!path.success) return c.json({ error: 'Invalid file' }, 400);
    checkRateLimit(String(c.get('reviewOwner')), { bucket: 'review-chunks', max: 768 });
    const data = Buffer.from(await c.req.arrayBuffer());
    if (!data.length || data.length > REVIEW_CHUNK) return c.json({ error: 'Invalid size' }, 400);
    if (path.data.part === 0) {
      await query("DELETE FROM timing_review_chunks WHERE review_id IS NULL AND created_at < now() - interval '1 day'");
    }
    const added = await query(`INSERT INTO timing_review_chunks (owner_user_id,file_id,part,content)
      VALUES (?,?,?,?) ON CONFLICT DO NOTHING RETURNING part`,
      [c.get('reviewOwner'), path.data.file, path.data.part, data]);
    return added.length ? c.json({ ok: true }) : c.json({ error: 'Conflict' }, 409);
  });

class IncompleteUpload extends Error {}
timingReviewRoutes.put('/timing-reviews/:person', small, async c => {
  const subject = c.req.param('person');
  const input = review.safeParse(await c.req.json().catch(() => null));
  if (!person.safeParse(subject).success || !input.success) return c.json({ error: 'Invalid review' }, 400);
  const owner = c.get('reviewOwner');
  const { version, publicationAction, ...entry } = input.data;
  if (publicationAction?.action === 'publish' && (!entry.issues.length || entry.state === 'clear'
      || entry.start == null || entry.end == null || !entry.value)) {
    return c.json({ error: 'Missing report details' }, 422);
  }
  if (publicationAction?.action === 'publish') checkRateLimit(String(owner), { bucket: 'timing-publish' });
  const key = reviewKey(entry);
  try {
    const saved = await withTransaction(async q => {
      const [row] = version === 0
        ? await q<Row>(`INSERT INTO timing_reviews (owner_user_id, subject_id, attempt_key, entry)
          VALUES (?,?,?,?::text::jsonb) ON CONFLICT DO NOTHING RETURNING *`, [owner, subject, key, JSON.stringify(entry)])
        : await q<Row>(`UPDATE timing_reviews SET entry=?::text::jsonb, version=version+1, updated_at=now()
          WHERE owner_user_id=? AND subject_id=? AND attempt_key=? AND version=? RETURNING *`,
          [JSON.stringify(entry), owner, subject, key, version]);
      if (!row) return null;
      for (const f of entry.files) {
        await q(`UPDATE timing_review_chunks SET review_id=?
          WHERE owner_user_id=? AND file_id=? AND review_id IS NULL`, [row.id, owner, f.id]);
        const parts = await q<{ part: number; size: number }>(`SELECT part, octet_length(content) AS size
          FROM timing_review_chunks WHERE owner_user_id=? AND file_id=? AND review_id=?`, [owner, f.id, row.id]);
        if (parts.length !== Math.ceil(f.size / REVIEW_CHUNK)
          || parts.some(p => p.size !== Math.min(REVIEW_CHUNK, f.size - p.part * REVIEW_CHUNK))) {
          throw new IncompleteUpload();
        }
      }
      await q(`DELETE FROM timing_review_chunks WHERE review_id=? AND NOT EXISTS
        (SELECT FROM jsonb_array_elements(?::text::jsonb) f WHERE (f->>'id')::uuid = file_id)`,
        [row.id, JSON.stringify(entry.files)]);
      // Only an explicit action replaces a snapshot. Rotate its URL even on a named-to-anonymous edit.
      if (publicationAction) {
        await q('DELETE FROM timing_reports WHERE review_id=?', [row.id]);
        if (publicationAction.action === 'publish') {
          const reporter = publicationAction.named ? c.get('signer') : null;
          const pair = publicationAction.images ? cleanPair(entry) : null;
          if (publicationAction.images && !pair) throw new IncompleteUpload();
          const first = pair ? await publicPng(q, owner, row.id, pair.start) : null;
          const last = pair ? await publicPng(q, owner, row.id, pair.stop) : null;
          await q(`INSERT INTO timing_reports(review_id,snapshot,start_png,stop_png)
            VALUES (?,?::text::jsonb,?,?)`, [row.id, JSON.stringify({ ...facts(entry), reporter }), first, last]);
          row.publication = { reporter, images: !!pair };
          await insertNotifications({
            recipients: [...ADMIN_WCA_IDS], kind: 'timing_report', actorKey: '', actorName: '',
            title: subject, excerpt: [entry.compId, entry.eventId, 'R' + entry.round, 'A' + entry.attempt].join(' '),
            link: '/wca/persons/' + subject + '#r-' + [entry.compId, entry.eventId, entry.round].join('-'),
            email: false,
          }, q);
        }
      } else {
        const [current] = await q<NonNullable<TimingReview['publication']>>(
          "SELECT snapshot->>'reporter' AS reporter, start_png IS NOT NULL AS images FROM timing_reports WHERE review_id=?", [row.id]);
        row.publication = current;
      }
      return serialize(row);
    });
    return saved ? c.json(saved) : c.json({ error: 'Conflict' }, 409);
  } catch (error) {
    if (error instanceof IncompleteUpload) return c.json({ error: 'Incomplete upload' }, 422);
    throw error;
  }
});

timingReviewRoutes.delete('/timing-reviews/:person', small, async c => {
  const subject = c.req.param('person');
  const input = attempt.safeParse(await c.req.json().catch(() => null));
  if (!person.safeParse(subject).success || !input.success) return c.json({ error: 'Invalid review' }, 400);
  const rows = await query(`DELETE FROM timing_reviews WHERE owner_user_id=? AND subject_id=? AND attempt_key=? AND version=? RETURNING id`,
    [c.get('reviewOwner'), subject, reviewKey(input.data), input.data.version]);
  return rows.length ? c.json({ ok: true }) : c.json({ error: 'Conflict' }, 409);
});

function facts({ compId, eventId, round, attempt, date, value, issues, start, end }: ReportFacts): ReportFacts {
  return { compId, eventId, round, attempt, date, value, issues, start, end };
}

// Never expose private attachment IDs or serve user-supplied bytes directly.
async function publicPng(q: QueryRunner, owner: number, reviewId: string, file: ReviewFile) {
  if (file.size > 48 * REVIEW_CHUNK) throw new IncompleteUpload();
  const parts = await q<{ content: Buffer }>(`SELECT content FROM timing_review_chunks
    WHERE owner_user_id=? AND review_id=? AND file_id=? ORDER BY part`, [owner, reviewId, file.id]);
  try {
    // Resolve the native decoder from this release's photo runtime. A static
    // import would inline the package in the API bundle without its platform binary.
    const worker = new URL(import.meta.url.endsWith('/server.bundle.js')
      ? './photo-runtime/worker.mjs' : '../../dist/photo-runtime/worker.mjs', import.meta.url);
    const sharp = createRequire(worker)('sharp') as typeof import('sharp').default;
    const image = sharp(Buffer.concat(parts.map(p => p.content)), { limitInputPixels: 36_000_000 });
    if ((await image.metadata()).format !== 'png') throw new IncompleteUpload();
    return await image.png().toBuffer();
  } catch {
    throw new IncompleteUpload();
  }
}

timingReviewRoutes.get('/timing-reviews/report/:person', async c => {
  const subject = c.req.param('person');
  if (!person.safeParse(subject).success) return c.json({ error: 'Invalid subject' }, 400);
  const owner = c.get('reviewOwner');
  const rows = await query<{ source: ReviewData; mine: boolean }>(`SELECT
    CASE WHEN r.owner_user_id=? THEN r.entry ELSE p.snapshot END AS source, r.owner_user_id=? AS mine
    FROM timing_reviews r LEFT JOIN timing_reports p ON p.review_id=r.id
    WHERE subject_id=? AND (r.owner_user_id=? OR p.id IS NOT NULL)`, [owner, owner, subject, owner]);
  const lines: ReportLine[] = rows.filter(r => r.source.issues.length && r.source.state !== 'clear')
    .map(({ source, mine }) => ({ ...facts(source), state: mine ? source.state : 'published' }));
  return c.json(lines);
});

timingReviewRoutes.use('/timing-reports/*', async (c, next) => {
  c.header('X-Robots-Tag', 'noindex');
  await next();
});

timingReviewRoutes.get('/timing-reports/:person/:compId/:eventId/:round/:attempt', async c => {
  const path = z.object({ person, compId: id, eventId: id, round: id, attempt: z.coerce.number().int().min(1).max(100) })
    .safeParse(c.req.param());
  if (!path.success) return c.json({ error: 'Invalid attempt' }, 400);
  const rows = await query<{ snapshot: Omit<PublicReport, 'images'>; images: string | null }>(
    `SELECT p.snapshot, CASE WHEN p.start_png IS NOT NULL THEN p.id END AS images
     FROM timing_reports p JOIN timing_reviews r ON p.review_id=r.id
     WHERE r.subject_id=? AND r.attempt_key=?`, [path.data.person, reviewKey(path.data)]);
  return c.json(rows.map(({ snapshot, images }) => ({ ...facts(snapshot), reporter: snapshot.reporter, images })));
});

timingReviewRoutes.get('/timing-reports/image/:id/:end', async c => {
  const path = z.object({ id: z.uuidv4(), end: z.enum(['start', 'stop']) }).safeParse(c.req.param());
  if (!path.success) return c.json({ error: 'Invalid image' }, 400);
  const column = path.data.end === 'start' ? 'start_png' : 'stop_png';
  const [row] = await query<{ content: Buffer | null }>(`SELECT ${column} AS content FROM timing_reports WHERE id=?`, [path.data.id]);
  if (!row?.content) return c.json({ error: 'Not found' }, 404);
  c.header('Content-Type', 'image/png');
  return c.body(new Uint8Array(row.content));
});
