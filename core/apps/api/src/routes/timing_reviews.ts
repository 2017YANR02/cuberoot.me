import { Hono, type MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { z } from 'zod';
import { createRequire } from 'node:module';
import { isWcaIdFormat } from '@cuberoot/shared/account';
import { insertNotifications } from '../utils/notify.js';
import { ADMIN_WCA_IDS } from '@cuberoot/shared/admin';
import {
  A6C_PENALTIES, REVIEW_CHUNK, REVIEW_ISSUES, REVIEW_MAX_FILE, REVIEW_MAX_FILES, REVIEW_MIMES, REVIEW_STATES,
  cleanPair, resolveA6cPenalty, reviewKey, type GrantedPhoto, type PhotoSharingStatus, type ReportFacts, type ReportLine, type PublicReport, type ReviewFile, type ReviewData, type TimingReview,
} from '@cuberoot/shared/timing-review';
import { query, withTransaction, type QueryRunner } from '../db/connection.js';
import { checkRateLimit } from '../utils/rate_limit.js';
import { verifySession } from '../utils/session.js';

type ReviewEnv = { Variables: { reviewOwner: number; signer: string } };
export const timingReviewRoutes = new Hono<ReviewEnv>();

// Only current first-party sessions, never API keys or preview identities.
// Re-read the binding instead of trusting a previously issued token's WCA ID.
const requireAccount = (linked: boolean): MiddlewareHandler<ReviewEnv> => async (c, next) => {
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
  const [owner] = await query<{ wca_id: string | null }>(
    'SELECT wca_id FROM app_users WHERE id=? AND merged_into_user_id IS NULL AND NOT forum_banned',
    [uid],
  );
  if (!owner || (linked && (!owner.wca_id || !isWcaIdFormat(owner.wca_id) || session.wcaId !== owner.wca_id))) {
    return c.json({ error: 'Forbidden' }, 403);
  }
  c.set('reviewOwner', uid);
  c.set('signer', owner.wca_id ?? '');
  await next();
};
timingReviewRoutes.use('/timing-reviews/*', requireAccount(true));
timingReviewRoutes.use('/timing-photos/*', requireAccount(false));

const id = z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/);
const person = z.string().regex(/^\d{4}[A-Z0-9]{4}\d{2}$/);
const attempt = z.object({
  compId: id, eventId: id, round: id, attempt: z.int().min(1).max(100), version: z.int().nonnegative(),
});
const frame = z.int().min(0).max(2147483647).nullable();
const review = attempt.extend({
  publicationAction: z.discriminatedUnion('action', [
    z.object({ action: z.literal('withdraw') }),
    z.object({ action: z.literal('publish'), named: z.boolean(), images: z.boolean(),
      notes: z.boolean().default(false), fileIds: z.array(z.uuidv4()).max(REVIEW_MAX_FILES).default([]) }),
  ]).optional(),
  date: z.union([z.iso.date(), z.literal('')]), value: z.int().min(-2).max(2147483647),
  state: z.enum(REVIEW_STATES), issues: z.array(z.enum(REVIEW_ISSUES)).max(REVIEW_ISSUES.length),
  a6cPenalty: z.enum(A6C_PENALTIES).optional(),
  rules: z.string().max(200), recommendation: z.string().max(200),
  start: frame, end: frame, fps: z.number().positive().max(10000).nullable(),
  seconds: z.number().positive().max(86400).nullable().optional(), method: z.enum(['fps', 'timestamp']).optional(),
  notes: z.string().max(10000), submitted: z.boolean(), outcome: z.string().max(2000),
  files: z.array(z.object({
    id: z.uuidv4(), captureId: z.uuidv4().optional(), name: z.string().min(1).max(255).regex(/^[^/\\\x00-\x1f]+$/),
    mime: z.enum(REVIEW_MIMES), size: z.int().positive().max(REVIEW_MAX_FILE),
  })).max(REVIEW_MAX_FILES),
}).refine(r => new Set(r.issues).size === r.issues.length)
  .refine(r => !r.a6cPenalty || r.issues.includes('earlyStop'))
  .refine(r => r.start == null || r.end == null || r.end > r.start)
  .refine(r => new Set(r.files.map(f => f.id)).size === r.files.length);
const filePath = z.object({ file: z.uuidv4(), part: z.coerce.number().int().min(0).max(255) });
const small = bodyLimit({ maxSize: 128 * 1024, onError: c => c.json({ error: 'Too large' }, 413) });

type Snapshot = ReportFacts & {
  reporter: string | null; notes?: string; attachments?: Pick<ReviewFile, 'id' | 'mime' | 'size'>[];
};
type Published = { snapshot: Snapshot; images: boolean };
function publication({ snapshot, images }: Published): TimingReview['publication'] {
  return { reporter: snapshot.reporter, images, notes: !!snapshot.notes, fileIds: snapshot.attachments?.map(f => f.id) ?? [] };
}
interface Row { publication?: TimingReview['publication']; id: string; entry: ReviewData; version: number; updated_at: Date }
function serialize(row: Row): TimingReview {
  return { ...row.entry, publication: row.publication ?? undefined, version: row.version, updatedAt: row.updated_at.toISOString() };
}

// An owner approves the exact image set shown in the preview, across all subjects.
// The revision also changes if a file is replaced between preview and confirmation.
const ownedPhotos = `WITH photos AS (
  SELECT c.owner_user_id, c.file_id, c.created_at
  FROM timing_reviews r CROSS JOIN LATERAL jsonb_array_elements(r.entry->'files') f
  JOIN timing_review_chunks c ON c.file_id=(f->>'id')::uuid AND c.part=0
  WHERE r.owner_user_id=? AND c.owner_user_id=r.owner_user_id AND c.review_id=r.id
    AND f->>'mime' IN ('image/png','image/jpeg','image/webp')
), preview AS (
  SELECT count(*)::int AS count,
    encode(sha256(convert_to(coalesce(string_agg(file_id::text || extract(epoch FROM created_at)::text, ',' ORDER BY file_id), ''),'UTF8')), 'hex') AS revision
  FROM photos
)`;

timingReviewRoutes.get('/timing-reviews/shares/photos', async c => {
  const owner = c.get('reviewOwner');
  const [preview] = await query<Pick<PhotoSharingStatus, 'count' | 'revision'>>(
    ownedPhotos + ' SELECT * FROM preview', [owner]);
  const viewers = await query<{ uid: string; count: number }>(`SELECT viewer_user_id AS uid, count(*)::int AS count
    FROM timing_photo_shares WHERE owner_user_id=? GROUP BY viewer_user_id ORDER BY viewer_user_id`, [owner]);
  return c.json({ ...preview, viewers: viewers.map(v => ({ uid: Number(v.uid), count: v.count })) } satisfies PhotoSharingStatus);
});

// Keep recipient IDs out of URLs, notifications and public report data.
const recipient = z.object({ uid: z.int().positive() });
timingReviewRoutes.put('/timing-reviews/shares/photos', small, async c => {
  const owner = c.get('reviewOwner');
  checkRateLimit(String(owner), { bucket: 'timing-photo-share', max: 30 });
  const body = recipient.extend({ revision: z.string().regex(/^[a-f0-9]{64}$/) }).strict()
    .safeParse(await c.req.json().catch(() => null));
  if (!body.success || body.data.uid === owner) return c.json({ error: 'Invalid recipient' }, 400);
  const { uid, revision } = body.data;
  const [result] = await query<{ active: boolean; current: boolean }>(ownedPhotos + `,
    viewer AS (SELECT id FROM app_users WHERE id=? AND merged_into_user_id IS NULL AND NOT forum_banned),
    confirmed AS (SELECT 1 FROM preview WHERE revision=? AND count>0),
    granted AS (
      INSERT INTO timing_photo_shares (owner_user_id,viewer_user_id,file_id)
      SELECT p.owner_user_id,v.id,p.file_id FROM photos p CROSS JOIN viewer v CROSS JOIN confirmed
      ON CONFLICT DO NOTHING
    )
    SELECT EXISTS(SELECT FROM viewer) AS active, EXISTS(SELECT FROM confirmed) AS current`, [owner, uid, revision]);
  if (!result.active) return c.json({ error: 'Recipient unavailable' }, 404);
  if (!result.current) return c.json({ error: 'Photos changed' }, 409);
  return c.json({ ok: true });
});

timingReviewRoutes.delete('/timing-reviews/shares/photos', small, async c => {
  const body = recipient.strict().safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: 'Invalid recipient' }, 400);
  await query('DELETE FROM timing_photo_shares WHERE owner_user_id=? AND viewer_user_id=?',
    [c.get('reviewOwner'), body.data.uid]);
  return c.json({ ok: true });
});

timingReviewRoutes.get('/timing-photos/inbox', async c => {
  const photos = await query<GrantedPhoto>(`SELECT s.id AS "shareId", r.subject_id AS subject,
    r.entry->>'compId' AS "compId", r.entry->>'eventId' AS "eventId", r.entry->>'round' AS round,
    (r.entry->>'attempt')::int AS attempt, (r.entry->>'value')::int AS value, r.entry->>'date' AS date,
    (f->>'size')::int AS size, f->>'mime' AS mime
    FROM timing_photo_shares s
    JOIN timing_review_chunks c ON (c.owner_user_id,c.file_id,c.part)=(s.owner_user_id,s.file_id,0)
    JOIN timing_reviews r ON r.id=c.review_id AND r.owner_user_id=s.owner_user_id
    CROSS JOIN LATERAL jsonb_array_elements(r.entry->'files') WITH ORDINALITY AS files(f,idx)
    WHERE s.viewer_user_id=? AND (f->>'id')::uuid=s.file_id AND f->>'mime' IN ('image/png','image/jpeg','image/webp')
    ORDER BY date DESC, subject, r.attempt_key, idx`, [c.get('reviewOwner')]);
  return c.json(photos);
});

// A share UUID is a lookup key, never a bearer capability. Recheck on every part.
timingReviewRoutes.get('/timing-photos/files/:file/:part', async c => {
  const path = filePath.safeParse(c.req.param());
  if (!path.success) return c.json({ error: 'Invalid photo' }, 400);
  const [chunk] = await query<{ content: Buffer }>(`SELECT c.content FROM timing_photo_shares s
    JOIN timing_review_chunks c ON c.owner_user_id=s.owner_user_id AND c.file_id=s.file_id
    WHERE s.viewer_user_id=? AND s.id=? AND c.part=? AND c.review_id IS NOT NULL`,
    [c.get('reviewOwner'), path.data.file, path.data.part]);
  if (!chunk) return c.json({ error: 'Not found' }, 404);
  c.header('Content-Type', 'application/octet-stream');
  return c.body(new Uint8Array(chunk.content));
});

timingReviewRoutes.get('/timing-reviews/:person', async c => {
  const subject = c.req.param('person');
  if (!person.safeParse(subject).success) return c.json({ error: 'Invalid subject' }, 400);
  const rows = await query<Row & Published>(`SELECT r.*, p.snapshot, p.start_png IS NOT NULL AS images
    FROM timing_reviews r LEFT JOIN timing_reports p ON p.review_id=r.id
    WHERE owner_user_id=? AND subject_id=? ORDER BY updated_at DESC`,
    [c.get('reviewOwner'), subject]);
  return c.json(rows.map(r => serialize({ ...r, publication: r.snapshot ? publication(r) : undefined })));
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
          const attachments = entry.files.filter(f => publicationAction.fileIds.includes(f.id))
            .map(({ id, mime, size }) => ({ id, mime, size }));
          if (attachments.length !== publicationAction.fileIds.length) throw new IncompleteUpload();
          const snapshot: Snapshot = { ...facts(entry), reporter,
            notes: publicationAction.notes ? entry.notes.trim() || undefined : undefined,
            attachments: attachments.length ? attachments : undefined };
          await q(`INSERT INTO timing_reports(review_id,snapshot,start_png,stop_png)
            VALUES (?,?::text::jsonb,?,?)`, [row.id, JSON.stringify(snapshot), first, last]);
          row.publication = publication({ snapshot, images: !!pair });
          await insertNotifications({
            recipients: [...ADMIN_WCA_IDS], kind: 'timing_report', actorKey: '', actorName: '',
            title: subject, excerpt: [entry.compId, entry.eventId, 'R' + entry.round, 'A' + entry.attempt].join(' '),
            link: '/wca/persons/' + subject + '#r-' + [entry.compId, entry.eventId, entry.round].join('-'),
            email: false,
          }, q);
        }
      } else {
        const [current] = await q<Published>(
          'SELECT snapshot, start_png IS NOT NULL AS images FROM timing_reports WHERE review_id=?', [row.id]);
        // Remove deleted grants atomically. Rotate URLs so an old slot cannot serve another file.
        const shared = current?.snapshot.attachments;
        if (shared?.some(f => !entry.files.some(file => file.id === f.id))) {
          current.snapshot.attachments = shared.filter(f => entry.files.some(file => file.id === f.id));
          await q('UPDATE timing_reports SET id=gen_random_uuid(), snapshot=?::text::jsonb WHERE review_id=?',
            [JSON.stringify(current.snapshot), row.id]);
        }
        if (current) row.publication = publication(current);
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

function facts(row: ReportFacts): ReportFacts {
  const { compId, eventId, round, attempt, date, value, issues, start, end } = row;
  const a6cPenalty = resolveA6cPenalty(row);
  return { compId, eventId, round, attempt, date, value, issues, a6cPenalty, start, end };
}

// Clean frame pairs are always re-encoded without source metadata.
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
  // Only the owner's results grid requests private, non-penalty marks.
  const includeClear = c.req.query('includeClear') === '1';
  const lines: ReportLine[] = rows.filter(({ source, mine }) => source.state === 'clear'
    ? includeClear && mine && source.start != null && source.end != null && source.end > source.start
    : source.issues.length > 0 || (includeClear && mine && source.state === 'inconclusive'))
    .map(({ source, mine }) => ({ ...facts(source), state: mine ? source.state : 'published' }));
  return c.json(lines);
});

timingReviewRoutes.use('/timing-reports/*', async (c, next) => {
  c.header('Cache-Control', 'private, no-store');
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('Cross-Origin-Resource-Policy', 'same-site');
  c.header('X-Robots-Tag', 'noindex');
  await next();
});

// Public summaries can only read the last intentionally published snapshot.
// Never return account identifiers, notes or attachments in the summary.
timingReviewRoutes.get('/timing-reports/:person', async c => {
  const subject = c.req.param('person');
  if (!person.safeParse(subject).success) return c.json({ error: 'Invalid subject' }, 400);
  const rows = await query<Pick<Published, 'snapshot'>>(
    `SELECT p.snapshot FROM timing_reports p JOIN timing_reviews r ON r.id=p.review_id
      WHERE r.subject_id=?`, [subject]);
  return c.json(rows.map(({ snapshot }): ReportLine => ({ ...facts(snapshot), state: 'published' })));
});

timingReviewRoutes.get('/timing-reports/:person/:compId/:eventId/:round/:attempt', async c => {
  const path = z.object({ person, compId: id, eventId: id, round: id, attempt: z.coerce.number().int().min(1).max(100) })
    .safeParse(c.req.param());
  if (!path.success) return c.json({ error: 'Invalid attempt' }, 400);
  const rows = await query<Published & { id: string }>(
    `SELECT p.id, p.snapshot, p.start_png IS NOT NULL AS images
     FROM timing_reports p JOIN timing_reviews r ON p.review_id=r.id
     WHERE r.subject_id=? AND r.attempt_key=?`, [path.data.person, reviewKey(path.data)]);
  return c.json(rows.map(({ id, snapshot, images }): PublicReport => ({
    ...facts(snapshot), reporter: snapshot.reporter, images: images ? id : null, notes: snapshot.notes,
    attachments: snapshot.attachments?.map(({ size, mime }, index) => ({ reportId: id, index, size, mime })),
  })));
});

// Only resolve a slot inside a live publication. Never accept a private file ID from the viewer.
timingReviewRoutes.get('/timing-reports/attachment/:id/:index/:part', async c => {
  const path = z.object({ id: z.uuidv4(), index: z.coerce.number().int().min(0).max(REVIEW_MAX_FILES - 1),
    part: filePath.shape.part }).safeParse(c.req.param());
  if (!path.success) return c.json({ error: 'Invalid attachment' }, 400);
  const [row] = await query<{ content: Buffer }>(`SELECT c.content FROM timing_reports p
    JOIN timing_review_chunks c ON c.review_id=p.review_id
      AND c.file_id=(p.snapshot->'attachments'->CAST(? AS integer)->>'id')::uuid
    WHERE p.id=? AND c.part=?`, [path.data.index, path.data.id, path.data.part]);
  if (!row) return c.json({ error: 'Not found' }, 404);
  c.header('Content-Type', 'application/octet-stream');
  c.header('Content-Disposition', 'attachment');
  return c.body(new Uint8Array(row.content));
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
