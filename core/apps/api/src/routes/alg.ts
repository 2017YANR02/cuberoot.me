/**
 * 用户提交算法 (Alg submissions) 路由
 *
 * 任何登录用户可以给某个 (puzzle, set, case_name) 追加 alg。
 * 自己提交的可改/删,admin 可改/删任意条目。
 *
 * 表 `alg_submissions` schema 见 server-deploy 文档 / .password.md 旁的迁移说明。
 */
import { Hono, type Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { withAlgWrite, assertNoExistingAlg } from '../utils/alg_duplicates.js';
import { algId, algObject } from '../utils/alg_input.js';
import { getIp } from '../utils/analytics_helpers.js';
import { query } from '../db/connection.js';
import {
  requireAuth, requireAdmin, checkRateLimit,
} from '../utils/recon_helpers.js';
import { is3x3TopLayerSet } from '@cuberoot/shared';
import { ALG_TAGS, type AlgTag } from '@cuberoot/shared/alg';
import {
  canonicalize3x3WideMoves, cubeOnly, findIllegalGluedCubeMoves, hasBalancedGrouping,
  startsWithYRotation,
} from '@cuberoot/shared/alg-notation';
import { normalizeCaseNameForSet } from '../utils/sq1_cs.js';
import { publicUserIdsForOwnerKeys } from '../utils/account.js';

export const algRoutes = new Hono();
algRoutes.onError((error, c) => {
  if (error instanceof HTTPException) return c.json({ error: error.message }, error.status);
  throw error;
});

interface AlgSubmissionRow {
  id: number;
  puzzle: string;
  set_slug: string;
  case_name: string;
  alg: string;
  notes: string | null;
  tags: AlgTag[];
  author_id: string;
  author_name: string;
  created_at: string | Date;
}

function rowToJson(row: AlgSubmissionRow, userIds: ReadonlyMap<string, number> = new Map()) {
  return {
    id: row.id,
    puzzle: row.puzzle,
    setSlug: row.set_slug,
    caseName: row.case_name,
    alg: row.puzzle === '3x3' ? canonicalize3x3WideMoves(row.alg) : row.alg,
    notes: row.notes,
    tags: row.tags ?? [],
    authorId: row.author_id,
    authorName: row.author_name,
    authorUserId: userIds.get(row.author_id) ?? null,
    createdAt: typeof row.created_at === 'string' ? row.created_at : row.created_at.toISOString(),
  };
}

async function rowsToJson(rows: AlgSubmissionRow[]) {
  const userIds = await publicUserIdsForOwnerKeys(rows.map((row) => row.author_id));
  return rows.map((row) => rowToJson(row, userIds));
}

const ALG_MAX_BYTES = 4096;
const NOTES_MAX_BYTES = 1024;
const ALG_TAG_SET = new Set<string>(ALG_TAGS);

async function submissionInput(c: Context) {
  const { alg, notes, caseName, tags } = await algObject(c);
  if (typeof alg !== 'string' || (notes != null && typeof notes !== 'string')
    || (caseName != null && typeof caseName !== 'string')) {
    throw new HTTPException(400, { message: 'invalid submission fields' });
  }
  return { alg, notes, caseName, tags };
}

function parseTags(value: unknown): { tags?: AlgTag[]; error?: 'invalid_tags' } {
  if (value === undefined) return {};
  if (!Array.isArray(value) || value.some(tag => typeof tag !== 'string' || !ALG_TAG_SET.has(tag))) {
    return { error: 'invalid_tags' };
  }
  return { tags: [...new Set(value)] as AlgTag[] };
}

function leadingYError(puzzle: string, setSlug: string, alg: string): string | null {
  return is3x3TopLayerSet(puzzle, setSlug) && startsWithYRotation(alg)
    ? 'leading_y_rotation'
    : null;
}

function groupingError(alg: string): string | null {
  return hasBalancedGrouping(cubeOnly(alg)) ? null : 'unbalanced_grouping_parentheses';
}

function moveSpacingError(puzzle: string, alg: string): string | null {
  return /^\d+x\d+$/.test(puzzle) && findIllegalGluedCubeMoves(alg)
    ? 'moves_must_be_space_separated'
    : null;
}

// GET /v1/alg/:puzzle/:set/submissions — 列出该 set 下全部用户提交
algRoutes.get('/alg/:puzzle/:set/submissions', async (c) => {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  const puzzle = c.req.param('puzzle');
  const setSlug = c.req.param('set');
  const rows = await query<AlgSubmissionRow>(
    'SELECT * FROM alg_submissions WHERE puzzle = ? AND set_slug = ? ORDER BY id ASC',
    [puzzle, setSlug],
  );
  return c.json(await rowsToJson(rows));
});

// GET /v1/alg/submissions/admin/unread — admin:晚于本人已读水位的新投稿数(排除自己投的)
algRoutes.get('/alg/submissions/admin/unread', async (c) => {
  c.header('Cache-Control', 'no-store');
  const user = await requireAdmin(c);
  const rows = await query<{ count: number }>(
    `SELECT COUNT(*)::int AS count FROM alg_submissions
      WHERE author_id <> ?
        AND created_at > COALESCE((SELECT read_at FROM alg_submission_reads WHERE wca_id = ?), 'epoch')`,
    [user.wcaId, user.wcaId],
  );
  return c.json({ count: Number(rows[0]?.count ?? 0) });
});

// GET /v1/alg/submissions/admin/recent — admin:跨所有 set 的最近投稿(给下拉列表)
algRoutes.get('/alg/submissions/admin/recent', async (c) => {
  c.header('Cache-Control', 'no-store');
  await requireAdmin(c);
  const requested = Number(c.req.query('limit') ?? 30);
  const limit = Number.isSafeInteger(requested) ? Math.min(50, Math.max(1, requested)) : 30;
  const rows = await query<AlgSubmissionRow>(
    'SELECT * FROM alg_submissions ORDER BY id DESC LIMIT ?',
    [limit],
  );
  return c.json(await rowsToJson(rows));
});

// POST /v1/alg/submissions/admin/seen — admin:把当前所有投稿标记为已读(清角标)
algRoutes.post('/alg/submissions/admin/seen', async (c) => {
  c.header('Cache-Control', 'no-store');
  const user = await requireAdmin(c);
  await query(
    `INSERT INTO alg_submission_reads (wca_id, read_at) VALUES (?, NOW())
     ON CONFLICT (wca_id) DO UPDATE SET read_at = NOW()`,
    [user.wcaId],
  );
  return c.json({ ok: true });
});

// POST /v1/alg/:puzzle/:set/:case/submit — 追加一条
algRoutes.post('/alg/:puzzle/:set/:case/submit', async (c) => {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  checkRateLimit(getIp(c));
  const user = await requireAuth(c);

  const puzzle = c.req.param('puzzle');
  const setSlug = c.req.param('set');
  const caseName = normalizeCaseNameForSet(puzzle, setSlug, c.req.param('case'));
  if (!caseName.trim() || caseName.length > 128 || puzzle.length > 20 || setSlug.length > 100) {
    return c.json({ error: 'invalid puzzle, set or case name' }, 400);
  }
  const body = await submissionInput(c);
  const submittedAlg = body.alg.trim();
  const alg = puzzle === '3x3' ? canonicalize3x3WideMoves(submittedAlg) : submittedAlg;
  const notes = (body.notes ?? '').trim() || null;
  const tagInput = parseTags(body.tags);

  if (!alg) return c.json({ error: 'alg required' }, 400);
  if (Buffer.byteLength(alg, 'utf8') > ALG_MAX_BYTES) return c.json({ error: 'alg too long' }, 400);
  if (notes && Buffer.byteLength(notes, 'utf8') > NOTES_MAX_BYTES) return c.json({ error: 'notes too long' }, 400);
  if (tagInput.error) return c.json({ error: tagInput.error }, 400);
  const syntaxError = groupingError(alg);
  if (syntaxError) return c.json({ error: syntaxError }, 400);
  const spacingError = moveSpacingError(puzzle, alg);
  if (spacingError) return c.json({ error: spacingError }, 400);
  const ruleError = leadingYError(puzzle, setSlug, alg);
  if (ruleError) return c.json({ error: ruleError }, 400);

  const inserted = await withAlgWrite(puzzle, setSlug, async query => {
    await assertNoExistingAlg(query, puzzle, setSlug, caseName, [alg]);
    return query<AlgSubmissionRow>(
      'INSERT INTO alg_submissions (puzzle, set_slug, case_name, alg, notes, tags, author_id, author_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING *',
      [puzzle, setSlug, caseName, alg, notes, tagInput.tags ?? [], user.wcaId, user.name],
    );
  });
  return c.json((await rowsToJson(inserted))[0]);
});

// PUT /v1/alg/submissions/:id — 改自己的(或 admin)。caseName 仅 admin 可改。
algRoutes.put('/alg/submissions/:id', async (c) => {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  checkRateLimit(getIp(c));
  const user = await requireAuth(c);

  const id = algId(c.req.param('id'), 2147483647);

  const body = await submissionInput(c);
  const submittedAlg = body.alg.trim();
  const notes = (body.notes ?? '').trim() || null;
  const tagInput = parseTags(body.tags);
  if (!submittedAlg) return c.json({ error: 'alg required' }, 400);
  if (Buffer.byteLength(submittedAlg, 'utf8') > ALG_MAX_BYTES) return c.json({ error: 'alg too long' }, 400);
  if (notes && Buffer.byteLength(notes, 'utf8') > NOTES_MAX_BYTES) return c.json({ error: 'notes too long' }, 400);
  if (tagInput.error) return c.json({ error: tagInput.error }, 400);

  const rows = await query<AlgSubmissionRow>('SELECT * FROM alg_submissions WHERE id = ?', [id]);
  if (rows.length === 0) return c.json({ error: 'Not found' }, 404);
  const isAdmin = user.isAdmin;
  if (!isAdmin && rows[0].author_id !== user.wcaId) {
    return c.json({ error: 'Cannot edit others alg' }, 403);
  }
  const alg = rows[0].puzzle === '3x3' ? canonicalize3x3WideMoves(submittedAlg) : submittedAlg;
  const syntaxError = groupingError(alg);
  if (syntaxError) return c.json({ error: syntaxError }, 400);
  const spacingError = moveSpacingError(rows[0].puzzle, alg);
  if (spacingError) return c.json({ error: spacingError }, 400);
  const ruleError = leadingYError(rows[0].puzzle, rows[0].set_slug, alg);
  if (ruleError) return c.json({ error: ruleError }, 400);

  // caseName 是 case 归属变更,只有 admin 能改;非 admin 即使提交也忽略。
  const requestedCaseName = isAdmin && typeof body.caseName === 'string' ? body.caseName.trim() : null;
  const newCaseName = requestedCaseName === null
    ? null
    : normalizeCaseNameForSet(rows[0].puzzle, rows[0].set_slug, requestedCaseName);
  if (newCaseName !== null && !newCaseName) return c.json({ error: 'caseName cannot be empty' }, 400);
  if (newCaseName !== null && newCaseName.length > 128) return c.json({ error: 'caseName too long' }, 400);

  const updated = await withAlgWrite(rows[0].puzzle, rows[0].set_slug, async query => {
    // Re-read ownership after acquiring the lock; concurrent edits/deletion cannot bypass it.
    const current = await query<AlgSubmissionRow>('SELECT * FROM alg_submissions WHERE id = ? FOR UPDATE', [id]);
    if (!current.length) throw new HTTPException(404, { message: 'Not found' });
    if (!isAdmin && current[0].author_id !== user.wcaId) throw new HTTPException(403, { message: 'Cannot edit others alg' });
    const tags = tagInput.tags ?? current[0].tags ?? [];
    await assertNoExistingAlg(query, rows[0].puzzle, rows[0].set_slug, newCaseName ?? current[0].case_name, [alg], { submissionId: id });
    if (newCaseName !== null) {
      await query('UPDATE alg_submissions SET alg = ?, notes = ?, tags = ?, case_name = ? WHERE id = ?', [alg, notes, tags, newCaseName, id]);
    } else {
      await query('UPDATE alg_submissions SET alg = ?, notes = ?, tags = ? WHERE id = ?', [alg, notes, tags, id]);
    }
    return query<AlgSubmissionRow>('SELECT * FROM alg_submissions WHERE id = ?', [id]);
  });
  return c.json((await rowsToJson(updated))[0]);
});

// DELETE /v1/alg/submissions/:id — 删自己的(或 admin)
algRoutes.delete('/alg/submissions/:id', async (c) => {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  checkRateLimit(getIp(c));
  const user = await requireAuth(c);

  const id = algId(c.req.param('id'), 2147483647);

  const rows = await query<AlgSubmissionRow>('SELECT author_id FROM alg_submissions WHERE id = ?', [id]);
  if (rows.length === 0) return c.json({ error: 'Not found' }, 404);
  if (!user.isAdmin && rows[0].author_id !== user.wcaId) {
    return c.json({ error: 'Cannot delete others alg' }, 403);
  }

  await query('DELETE FROM alg_submissions WHERE id = ?', [id]);
  return c.json({ ok: true });
});
