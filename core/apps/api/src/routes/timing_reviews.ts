import { Hono, type MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { z } from 'zod';
import { isWcaIdFormat } from '@cuberoot/shared/account';
import { insertNotifications } from '../utils/notify.js';
import { ADMIN_WCA_IDS, isAdminWcaId } from '@cuberoot/shared/admin';
import {
  A6C_PENALTIES, REVIEW_CHUNK, REVIEW_ISSUES, REVIEW_MAX_FILE, REVIEW_MAX_FILES, REVIEW_MIMES, REVIEW_STATES,
  SCREENSHOT_SLOTS, reviewScreenshots, resolveA6cPenalty, reviewKey, type CountedAttempt, type ShareRecipient, type GrantedPhoto, type GrantedReview, type PhotoSharingStatus, type ReportFacts, type ReportLine, type PublicReport, type ReviewData, type TimingReview,
} from '@cuberoot/shared/timing-review';
import { query, withTransaction } from '../db/connection.js';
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
    z.object({ action: z.literal('visibility'), named: z.boolean(), screenshots: z.boolean() }).strict(),
    z.object({ action: z.literal('publish'), named: z.boolean(), screenshots: z.boolean().default(false),
      images: z.literal(false).optional(), notes: z.literal(false).optional(), fileIds: z.array(z.never()).max(0).optional() }).strict(),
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

type Published = { snapshot: ReportFacts & {
  reporter: string | null; shots?: ReturnType<typeof reviewScreenshots>;
} };
function publication({ snapshot }: Published): TimingReview['publication'] {
  return { reporter: snapshot.reporter, screenshots: !!snapshot.shots };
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
  const viewers = await query<{ uid: string; count: number; ongoing: boolean; name: string | null; wcaId: string | null; wcaName: string | null }>(`
    WITH viewer_rows AS (
      SELECT viewer_user_id AS uid, count(*)::int AS count, false AS ongoing FROM timing_photo_shares
      WHERE owner_user_id=? GROUP BY viewer_user_id
      UNION ALL
      SELECT viewer_user_id, 0, true FROM timing_review_shares WHERE owner_user_id=?
    )
    SELECT v.uid, v.count, v.ongoing, u.display_name AS name, u.wca_id AS "wcaId", w.name AS "wcaName"
    FROM viewer_rows v
    LEFT JOIN app_users u ON u.id=v.uid
    LEFT JOIN wca_users w ON w.wca_id=u.wca_id
    ORDER BY v.uid`, [owner, owner]);
  return c.json({ ...preview, viewers: viewers.map(v => ({
    uid: Number(v.uid),
    count: v.ongoing ? preview.count : v.count,
    ongoing: v.ongoing ? true as const : undefined,
    ...(v.name ? { name: v.name } : {}),
    wcaId: v.wcaId,
    wcaName: v.wcaName,
  })) } satisfies PhotoSharingStatus);
});

// Search only public identities. Keep the query out of URLs and never return
// private profile names, contact details, or another owner's sharing status.
const recipientSearch = z.object({ query: z.string().trim().min(1).max(80) }).strict();
timingReviewRoutes.post('/timing-reviews/shares/search', small, async c => {
  const owner = c.get('reviewOwner');
  checkRateLimit(String(owner), { bucket: 'timing-share-search', max: 60 });
  const body = recipientSearch.safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: 'Invalid search' }, 400);
  const term = body.data.query.replace(/^(?:cuberoot\s*id|wca\s*id|id)\s*[:：#]?\s*(?=\d)/i, '').replace(/^#(?=\d)/, '');
  const uid = /^\d+$/.test(term) && Number.isSafeInteger(Number(term)) ? Number(term) : null;
  const rows = await query<Omit<ShareRecipient, 'uid'> & { uid: string }>(`
    WITH search AS (SELECT ?::bigint AS uid, lower(?::text) AS term)
    SELECT u.id AS uid, u.display_name AS name, u.wca_id AS "wcaId", w.name AS "wcaName"
    FROM app_users u LEFT JOIN wca_users w ON w.wca_id=u.wca_id CROSS JOIN search q
    WHERE u.id<>? AND u.merged_into_user_id IS NULL AND NOT u.forum_banned
      AND NOT EXISTS (SELECT FROM user_blocks b WHERE
        (b.blocker_user_id=u.id AND b.blocked_user_id=?) OR (b.blocker_user_id=? AND b.blocked_user_id=u.id))
      AND (u.id=q.uid OR strpos(lower(u.display_name),q.term)>0 OR strpos(lower(u.wca_id),q.term)>0
        OR strpos(lower(w.name),q.term)>0)
    ORDER BY CASE WHEN u.id=q.uid THEN 0 WHEN lower(u.wca_id)=q.term THEN 1
      WHEN lower(u.display_name)=q.term OR lower(w.name)=q.term THEN 2
      WHEN starts_with(lower(u.display_name),q.term) OR starts_with(lower(w.name),q.term) THEN 3 ELSE 4 END,
      lower(u.display_name),u.id LIMIT 12`, [uid, term, owner, owner, owner]);
  return c.json(rows.map(row => ({ ...row, uid: Number(row.uid) })));
});

// Keep recipient IDs out of URLs, notifications and public report data.
const recipient = z.object({ uid: z.int().positive() });
timingReviewRoutes.put('/timing-reviews/shares/photos', small, async c => {
  const owner = c.get('reviewOwner');
  checkRateLimit(String(owner), { bucket: 'timing-photo-share', max: 30 });
  // Old clients only consented to a fixed set of images. Never infer ongoing access from a revision.
  const body = z.union([
    recipient.extend({ scope: z.literal('ongoing') }).strict(),
    recipient.extend({ revision: z.string().regex(/^[a-f0-9]{64}$/) }).strict(),
  ]).safeParse(await c.req.json().catch(() => null));
  if (!body.success || body.data.uid === owner) return c.json({ error: 'Invalid recipient' }, 400);
  if ('scope' in body.data) {
    const viewer = body.data.uid;
    const [result] = await query<{ active: boolean }>(`
      WITH eligible AS (SELECT id FROM app_users WHERE id=? AND merged_into_user_id IS NULL AND NOT forum_banned),
      granted AS (
        INSERT INTO timing_review_shares (owner_user_id,viewer_user_id)
        SELECT ?,id FROM eligible ON CONFLICT DO NOTHING
      ), upgraded AS (
        DELETE FROM timing_photo_shares WHERE owner_user_id=? AND viewer_user_id IN (SELECT id FROM eligible)
      )
      SELECT EXISTS(SELECT FROM eligible) AS active`, [viewer, owner, owner]);
    if (!result.active) return c.json({ error: 'Recipient unavailable' }, 404);
    return c.json({ ok: true });
  }
  const { uid, revision } = body.data;
  const [result] = await query<{ active: boolean; current: boolean }>(ownedPhotos + `,
    viewer AS (SELECT id FROM app_users WHERE id=? AND merged_into_user_id IS NULL AND NOT forum_banned),
    confirmed AS (SELECT 1 FROM preview WHERE revision=? AND count>0),
    granted AS (
      INSERT INTO timing_photo_shares (owner_user_id,viewer_user_id,file_id)
      SELECT p.owner_user_id,v.id,p.file_id FROM photos p CROSS JOIN viewer v CROSS JOIN confirmed
      WHERE NOT EXISTS (SELECT FROM timing_review_shares s WHERE s.owner_user_id=p.owner_user_id AND s.viewer_user_id=v.id)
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
  const owner = c.get('reviewOwner');
  const viewer = body.data.uid;
  await query(`WITH revoked AS (
    DELETE FROM timing_review_shares WHERE owner_user_id=? AND viewer_user_id=?
  ) DELETE FROM timing_photo_shares WHERE owner_user_id=? AND viewer_user_id=?`,
    [owner, viewer, owner, viewer]);
  return c.json({ ok: true });
});

timingReviewRoutes.get('/timing-photos/inbox', async c => {
  const subject = c.req.query('person');
  const key = c.req.query('attempt');
  const scoped = subject !== undefined || key !== undefined;
  if (scoped && (!person.safeParse(subject).success || !key || !/^[a-zA-Z0-9_-]{1,100}(?:[|][a-zA-Z0-9_-]{1,100}){2}[|](?:[1-9][0-9]?|100)$/.test(key))) {
    return c.json({ error: 'Invalid attempt' }, 400);
  }
  const captureKindSql = `CASE
    WHEN ((f->>'name') ~ '^(video-)?(start|stop)-[0-9]+\\.png$' AND (f->>'mime') = 'image/png')
      OR (NULLIF(f->>'captureId', '') IS NOT NULL AND (
        ((f->>'name') ~ '^(video-)?(start|stop)-[0-9]+\\.jpg$' AND (f->>'mime') = 'image/jpeg')
        OR ((f->>'name') ~ '^(video-)?(start|stop)-[0-9]+\\.webp$' AND (f->>'mime') = 'image/webp')
      ))
    THEN CASE WHEN (f->>'name') LIKE 'video-%' THEN 'frames' ELSE 'pages' END
    ELSE NULL
  END`;
  const filter = scoped ? 'AND r.subject_id=? AND r.attempt_key=?' : '';
  const params = scoped ? [c.get('reviewOwner'), subject!, key!] : [c.get('reviewOwner')];
  const photoRows = await query<GrantedPhoto & { captureKind?: 'frames' | 'pages' | null }>(`SELECT s.id AS "shareId", r.subject_id AS subject,
    r.entry->>'compId' AS "compId", r.entry->>'eventId' AS "eventId", r.entry->>'round' AS round,
    (r.entry->>'attempt')::int AS attempt, (r.entry->>'value')::int AS value, r.entry->>'date' AS date,
    (f->>'size')::int AS size, f->>'mime' AS mime, ${captureKindSql} AS "captureKind"
    FROM timing_photo_shares s
    JOIN timing_review_chunks c ON (c.owner_user_id,c.file_id,c.part)=(s.owner_user_id,s.file_id,0)
    JOIN timing_reviews r ON r.id=c.review_id AND r.owner_user_id=s.owner_user_id
    CROSS JOIN LATERAL jsonb_array_elements(r.entry->'files') WITH ORDINALITY AS files(f,idx)
    WHERE s.viewer_user_id=? AND (f->>'id')::uuid=s.file_id AND f->>'mime' IN ('image/png','image/jpeg','image/webp')
    ${filter} ORDER BY date DESC, subject, r.attempt_key, idx`, params);
  const photos: GrantedPhoto[] = photoRows.map(({ captureKind, ...row }) => captureKind ? { ...row, captureKind } : row);
  if (c.req.query('ongoing') !== '1') return c.json(photos);
  // Resolve current records at read time, including notes-only reviews. Never send
  // the owner, recipient list, original names, or the rest of the private entry.
  const reviews = await query<GrantedReview>(`SELECT r.subject_id AS subject,
    r.entry->>'compId' AS "compId", r.entry->>'eventId' AS "eventId", r.entry->>'round' AS round,
    (r.entry->>'attempt')::int AS attempt, (r.entry->>'value')::int AS value, r.entry->>'date' AS date,
    r.entry->>'notes' AS notes,
    COALESCE((SELECT jsonb_agg(jsonb_strip_nulls(jsonb_build_object('grantId', s.id, 'fileId', f->>'id',
      'size', f->'size', 'mime', f->>'mime', 'captureKind', ${captureKindSql})) ORDER BY idx)
      FROM jsonb_array_elements(r.entry->'files') WITH ORDINALITY AS files(f,idx)), '[]'::jsonb) AS files
    FROM timing_review_shares s JOIN timing_reviews r ON r.owner_user_id=s.owner_user_id
    WHERE s.viewer_user_id=? AND (jsonb_array_length(r.entry->'files')>0 OR trim(r.entry->>'notes')<>'')
    ${filter} ORDER BY date DESC, subject, r.attempt_key`, params);
  return c.json({ photos, reviews });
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

timingReviewRoutes.get('/timing-photos/media/:grant/:file/:part', async c => {
  const path = filePath.extend({ grant: z.uuidv4() }).safeParse(c.req.param());
  if (!path.success) return c.json({ error: 'Invalid file' }, 400);
  const [chunk] = await query<{ content: Buffer }>(`SELECT c.content FROM timing_review_shares s
    JOIN timing_review_chunks c ON c.owner_user_id=s.owner_user_id
    WHERE s.viewer_user_id=? AND s.id=? AND c.file_id=? AND c.part=? AND c.review_id IS NOT NULL`,
    [c.get('reviewOwner'), path.data.grant, path.data.file, path.data.part]);
  if (!chunk) return c.json({ error: 'Not found' }, 404);
  c.header('Content-Type', 'application/octet-stream');
  return c.body(new Uint8Array(chunk.content));
});

timingReviewRoutes.get('/timing-reviews/mine', async c => {
  const rows = await query<Row & Published & { subject_id: string; subject_name: string | null }>(`
    SELECT r.*, p.snapshot, w.name AS subject_name
    FROM timing_reviews r
    LEFT JOIN timing_reports p ON p.review_id=r.id
    LEFT JOIN wca_users w ON w.wca_id=r.subject_id
    WHERE r.owner_user_id=?
    ORDER BY r.updated_at DESC`,
    [c.get('reviewOwner')]);
  return c.json(rows.map(r => ({
    ...serialize({ ...r, publication: r.snapshot ? publication(r) : undefined }),
    subjectId: r.subject_id,
    subjectName: r.subject_name,
  })));
});

timingReviewRoutes.get('/timing-reviews/:person', async c => {
  const subject = c.req.param('person');
  if (!person.safeParse(subject).success) return c.json({ error: 'Invalid subject' }, 400);
  const rows = await query<Row & Published>(`SELECT r.*, p.snapshot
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
      // Visibility never gates the result itself. Changing consent rotates all old image URLs.
      if (publicationAction) {
        await q('DELETE FROM timing_reports WHERE review_id=?', [row.id]);
        if (publicationAction.action !== 'withdraw') {
          const reporter = publicationAction.named ? c.get('signer') : null;
          const shots = publicationAction.screenshots ? reviewScreenshots(entry) : undefined;
          if (shots && !Object.keys(shots).length) throw new IncompleteUpload();
          const snapshot = { ...facts(entry), reporter, shots };
          await q(`INSERT INTO timing_reports(review_id,snapshot)
            VALUES (?,?::text::jsonb)`, [row.id, JSON.stringify(snapshot)]);
          row.publication = publication({ snapshot });
          if (publicationAction.action === 'publish') await insertNotifications({
            recipients: [...ADMIN_WCA_IDS], kind: 'timing_report', actorKey: '', actorName: '',
            title: subject, excerpt: [entry.compId, entry.eventId, 'R' + entry.round, 'A' + entry.attempt].join(' '),
            link: '/wca/persons/' + subject + '#r-' + [entry.compId, entry.eventId, entry.round].join('-'),
            email: false,
          }, q);
        }
      } else {
        const [current] = await q<Published>(
          'SELECT snapshot FROM timing_reports WHERE review_id=?', [row.id]);
        if (current?.snapshot.shots) {
          const approved = current.snapshot.shots;
          const active = reviewScreenshots(entry);
          if (SCREENSHOT_SLOTS.some(slot => approved[slot] !== active[slot])) {
            // Recounting must never publish replacement images automatically.
            delete current.snapshot.shots;
            await q("UPDATE timing_reports SET id=gen_random_uuid(), snapshot=snapshot-'shots' WHERE review_id=?", [row.id]);
          }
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

type Viewer = { uid: number; isAdmin: boolean };
async function optionalViewer(c: { req: { header: (name: string) => string | undefined } }): Promise<Viewer | null> {
  const token = c.req.header('Authorization')?.match(/^Bearer (\S+)$/)?.[1];
  if (!token || !process.env.JWT_SECRET) return null;
  let session;
  try { session = verifySession(token); }
  catch { return null; }
  const uid = Number(session.uid);
  if (!Number.isSafeInteger(uid) || uid <= 0 || !session.exp || 'previewId' in session) return null;
  const [user] = await query<{ wca_id: string | null }>(
    'SELECT wca_id FROM app_users WHERE id=? AND merged_into_user_id IS NULL AND NOT forum_banned',
    [uid],
  );
  if (!user) return null;
  const isAdmin = !!user.wca_id && session.wcaId === user.wca_id && isAdminWcaId(user.wca_id);
  return { uid, isAdmin };
}

// Frame numbers and timing measurements are restricted to the record owner,
// ongoing share recipients, and super admins. Public readers still see the
// structured state, issues, reporter and explicitly approved screenshots.
async function results(subject: string, key: string | undefined, viewer: Viewer | null): Promise<PublicReport[]> {
  const viewerUid = viewer?.uid ?? null;
  const isAdmin = viewer?.isAdmin ?? false;
  const canViewExpr = viewerUid === null
    ? 'false'
    : isAdmin
      ? 'true'
      : `(r.owner_user_id=? OR EXISTS (SELECT 1 FROM timing_review_shares s WHERE s.owner_user_id=r.owner_user_id AND s.viewer_user_id=?))`;
  const viewerParams = viewerUid === null || isAdmin ? [] : [viewerUid, viewerUid];
  const whereParams = key ? [subject, key] : [subject];
  const rows = await query<{ entry: ReviewData; snapshot: Published['snapshot'] | null; id: string; can_view_frames: boolean }>(
    `SELECT r.entry, p.id, p.snapshot, ${canViewExpr} AS can_view_frames
     FROM timing_reviews r LEFT JOIN timing_reports p ON p.review_id=r.id
     WHERE r.subject_id=? ${key ? 'AND r.attempt_key=?' : ''}
       AND ((r.entry->>'end')::int > (r.entry->>'start')::int OR r.entry->>'state'='inconclusive')
     ORDER BY r.entry->>'date' DESC, r.attempt_key, (jsonb_array_length(r.entry->'issues') > 0) DESC,
       (r.entry->>'end' IS NOT NULL) DESC, r.updated_at DESC, r.id`,
    [...viewerParams, ...whereParams],
  );
  return rows.map(({ entry, snapshot, id, can_view_frames }) => {
    const state = entry.issues.length ? 'suspected' : entry.state;
    const slots = SCREENSHOT_SLOTS.filter(slot => snapshot?.shots?.[slot]);
    const base = facts(entry);
    if (!can_view_frames) {
      return {
        ...base,
        start: null,
        end: null,
        state,
        reporter: snapshot?.reporter ?? null,
        screenshots: key && slots.length ? { id, slots } : undefined,
      };
    }
    const { fps, seconds, method } = entry;
    return {
      ...base,
      state,
      fps,
      seconds,
      method,
      reporter: snapshot?.reporter ?? null,
      screenshots: key && slots.length ? { id, slots } : undefined,
    };
  });
}

function reportLines(rows: CountedAttempt[]): ReportLine[] {
  return rows.filter(r => r.issues.length > 0)
    .map(r => ({ ...facts(r), state: r.state, reporter: r.reporter }));
}

timingReviewRoutes.get('/timing-reviews/report/:person', async c => {
  const subject = c.req.param('person');
  if (!person.safeParse(subject).success) return c.json({ error: 'Invalid subject' }, 400);
  const viewer: Viewer = { uid: c.get('reviewOwner'), isAdmin: isAdminWcaId(c.get('signer')) };
  const rows = await results(subject, undefined, viewer);
  return c.json(c.req.query('includeClear') === '1' ? rows : reportLines(rows));
});

timingReviewRoutes.use('/timing-reports/*', async (c, next) => {
  c.header('Cache-Control', 'private, no-store');
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('Cross-Origin-Resource-Policy', 'same-site');
  c.header('X-Robots-Tag', 'noindex');
  await next();
});

timingReviewRoutes.get('/timing-reports/:person/attempts', async c => {
  const subject = c.req.param('person');
  if (!person.safeParse(subject).success) return c.json({ error: 'Invalid subject' }, 400);
  const viewer = await optionalViewer(c);
  const attempts = new Map<string, CountedAttempt>();
  for (const row of await results(subject, undefined, viewer)) {
    const key = reviewKey(row);
    if (!attempts.has(key)) attempts.set(key, row);
  }
  return c.json([...attempts.values()]);
});

timingReviewRoutes.get('/timing-reports/:person', async c => {
  const subject = c.req.param('person');
  if (!person.safeParse(subject).success) return c.json({ error: 'Invalid subject' }, 400);
  const viewer = await optionalViewer(c);
  return c.json(reportLines(await results(subject, undefined, viewer)));
});

timingReviewRoutes.get('/timing-reports/:person/:compId/:eventId/:round/:attempt', async c => {
  const path = z.object({ person, compId: id, eventId: id, round: id, attempt: z.coerce.number().int().min(1).max(100) })
    .safeParse(c.req.param());
  if (!path.success) return c.json({ error: 'Invalid attempt' }, 400);
  const viewer = await optionalViewer(c);
  return c.json(await results(path.data.person, reviewKey(path.data), viewer));
});

// Only a slot explicitly approved for this report may resolve to an image. Legacy
// public attachments, user-supplied file IDs and grant IDs are never accepted.
timingReviewRoutes.get('/timing-reports/image/:id/:slot', async c => {
  const path = z.object({ id: z.uuidv4(), slot: z.enum(SCREENSHOT_SLOTS) }).safeParse(c.req.param());
  if (!path.success) return c.json({ error: 'Not found' }, 404);
  const parts = await query<{ content: Buffer }>(`SELECT c.content FROM timing_reports p
    JOIN timing_review_chunks c ON c.review_id=p.review_id AND c.file_id=(p.snapshot->'shots'->>CAST(? AS text))::uuid
    WHERE p.id=? ORDER BY c.part`, [path.data.slot, path.data.id]);
  if (!parts.length || parts.length > 48) return c.json({ error: 'Not found' }, 404);
  const data = Buffer.concat(parts.map(part => part.content));
  if (data.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) c.header('Content-Type', 'image/png');
  else if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff && data.at(-2) === 0xff && data.at(-1) === 0xd9) {
    c.header('Content-Type', 'image/jpeg');
  } else if (data.length >= 20 && data.toString('latin1', 0, 4) === 'RIFF' && data.readUInt32LE(4) + 8 === data.length
    && data.toString('latin1', 8, 16).startsWith('WEBPVP8')) {
    c.header('Content-Type', 'image/webp');
  } else return c.json({ error: 'Not found' }, 404);
  return c.body(new Uint8Array(data));
});
