/**
 * 论坛(/forum)路由:分类/子版索引、主题列表、帖子分页、发帖/回帖/编辑/软删、
 * 置顶/锁帖(管理员)、反应(一人一帖一条)、浏览计数、最新活跃、搜索、举报。
 * 结构对标 speedsolving.com;作者键 = 全站归属键 ownerKey(真 wca_id 或 u<uid>)。
 * 表:forum_categories / forum_forums / forum_threads / forum_posts / forum_reactions / forum_reports(0066)
 * + forum_videos(0163)。
 */
import { THUMBNAIL_WIDTHS } from '../utils/image_thumbnail.js';
import { GALLERY_IS_PUBLIC } from '../utils/gallery.js';
import { forumImageIds, forumImageUrls } from '@cuberoot/shared/forum-attachments';
import { Hono, type Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { getIp } from '../utils/analytics_helpers.js';
import { query, withTransaction, type QueryRunner } from '../db/connection.js';
import {
  requireAuth, requireAdminOrApiKey, authenticateUser, checkRateLimit, ADMIN_WCA_IDS,
} from '../utils/recon_helpers.js';
import type { WcaUser } from '../utils/recon_helpers.js';
import { notify, adminRecipients } from '../utils/notify.js';
import { isForumReplyProfileComplete, isWcaIdFormat, ownerKey } from '@cuberoot/shared/account';
import { publicUserIdsForOwnerKeys, getAccountBasicProfile, findUserByWcaId } from '../utils/account.js';
import {
  FORUM_VIDEO_MAX_DURATION_MS, FORUM_POSTS_PER_PAGE, forumPostAnchor,
  excerptFromMarkdown,
  extractMentionUserIds,
} from '@cuberoot/shared/forum';
import {
  readVideoDurationMs,
  receiveVideoUpload,
  storedVideoResponse,
  VideoUploadError,
  VIDEO_EXT,
} from '../utils/video_upload.js';
import { propagationMetadata } from '../utils/forum_provenance.js';
import { serveMarkedVideo } from '../utils/forum_video_propagation.js';
import { checkVideoAi, videoProduction } from '../utils/forum_media_check.js';

export const forumRoutes = new Hono();

/** All existing-thread writes share one lock before reading post/moderation state.
 * A transaction alone does not protect a cached COUNT from another writer's snapshot. */
async function withThreadWrite<T>(threadId: number, write: (run: QueryRunner) => Promise<T>): Promise<T> {
  return withTransaction(async run => {
    const rows = await run('SELECT id FROM forum_threads WHERE id = ? FOR UPDATE', [threadId]);
    if (!rows.length) throw new HTTPException(404, { message: 'Thread not found' });
    return write(run);
  });
}

async function withPostWrite<T>(postId: number, write: (run: QueryRunner, threadId: number) => Promise<T>): Promise<T> {
  // thread_id is immutable. Read mutable post state again only after the parent lock.
  const rows = await query<{ thread_id: string }>('SELECT thread_id FROM forum_posts WHERE id = ?', [postId]);
  if (!rows.length) throw new HTTPException(404, { message: 'Post not found' });
  const threadId = Number(rows[0].thread_id);
  return withThreadWrite(threadId, run => write(run, threadId));
}

async function refreshThreadPosts(run: QueryRunner, threadId: number): Promise<void> {
  await run(
    `UPDATE forum_threads t
     SET reply_count = GREATEST(s.cnt - 1, 0),
         last_post_at = COALESCE(lp.created_at, t.created_at),
         last_post_author_id = COALESCE(lp.author_id, t.author_id),
         last_post_author_name = COALESCE(lp.author_name, t.author_name)
     FROM (SELECT COUNT(*)::int AS cnt FROM forum_posts
           WHERE thread_id = ? AND NOT is_deleted AND status = 'approved') s
     LEFT JOIN LATERAL (SELECT created_at, author_id, author_name FROM forum_posts
           WHERE thread_id = ? AND NOT is_deleted AND status = 'approved' ORDER BY id DESC LIMIT 1) lp ON TRUE
     WHERE t.id = ?`,
    [threadId, threadId, threadId],
  );
}

/**
 * 通知失败绝不能连累已经落库的帖子(用户看到 500 会重发,于是重复发帖)—— 故吞异常。
 * 但要 await:notify() 里写 notifications 表是主路径(邮件才是它内部的旁路),
 * 不等的话响应已返回而通知行还没写,收件人的红点会慢一拍甚至在崩溃时丢掉。
 * 与 recon.ts 的挂钩方式一致。
 */
async function notifyBestEffort(input: Parameters<typeof notify>[0]): Promise<void> {
  try {
    await notify(input);
  } catch (e) {
    console.warn('[forum] notify failed:', (e as Error).message);
  }
}

async function notifyMentions(params: {
  content: string;
  actorKey: string;
  actorName: string;
  title: string;
  excerpt: string;
  link: string;
  exclude?: readonly string[];
  previousContent?: string;
}): Promise<void> {
  const previous = new Set(extractMentionUserIds(params.previousContent ?? ''));
  const ids = extractMentionUserIds(params.content).filter(id => !previous.has(id));
  if (ids.length === 0) return;
  try {
    const holes = ids.map(() => '?').join(',');
    const rows = await query<{ id: string; wca_id: string | null }>(
      `SELECT id, wca_id FROM app_users WHERE merged_into_user_id IS NULL AND id IN (${holes})`,
      ids,
    );
    const skip = new Set([params.actorKey, ...(params.exclude ?? [])]);
    const recipients = rows
      .map((row) => ownerKey(Number(row.id), row.wca_id))
      .filter((key) => key && !skip.has(key));
    if (recipients.length === 0) return;
    await notifyBestEffort({
      recipients,
      kind: 'forum_mention',
      // Approval after an edit must not replay notifications for existing mentions.
      dedupeKey: params.link,
      actorKey: params.actorKey,
      actorName: params.actorName,
      title: params.title,
      excerpt: params.excerpt,
      link: params.link,
    });
  } catch (e) {
    console.warn('[forum] notifyMentions failed:', (e as Error).message);
  }
}

// Apply the public image route's visibility rules to prevent probing private IDs.
const MARKED_IMAGE = `EXISTS (SELECT 1 FROM article_image i
  WHERE i.id = ANY(string_to_array(?, ',')::bigint[]) AND i.ai_check = 'marked'
    AND (i.gallery_status IS NULL OR ${GALLERY_IS_PUBLIC}))`;

function forumExcerpt(content: string, aiGenerated = false, aiDetected = false): string {
  if (aiDetected && !aiGenerated) return `[附件含 AI 生成合成标识 / Attachment contains an AI marker] ${content}`;
  return aiGenerated ? `[作者声明含 AI 生成内容 / Author disclosed AI-generated content] ${content}` : content;
}

const REACTION_KINDS = ['like', 'love', 'haha', 'wow', 'sad'];

// 读端点(浏览计数/搜索)独立限流桶,与共享写桶(30/60s)分离——
// 否则逛论坛就把同 IP 的发帖配额抽干。120 次/60s/IP。
const READ_LIMIT = 120;
const READ_WINDOW_MS = 60_000;
const readBuckets = new Map<string, { count: number; resetAt: number }>();
function checkReadRate(ip: string): boolean {
  const now = Date.now();
  const b = readBuckets.get(ip);
  if (!b || now >= b.resetAt) {
    if (readBuckets.size > 10_000) readBuckets.clear();
    readBuckets.set(ip, { count: 1, resetAt: now + READ_WINDOW_MS });
    return true;
  }
  b.count += 1;
  return b.count <= READ_LIMIT;
}

/** 用户内容,永远即取即新 */
function noStore(c: { header: (k: string, v: string) => void }): void {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
}

function isAdmin(user: WcaUser): boolean {
  return user.isAdmin;
}

/** API key replies still belong to the real administrator account. */
async function requirePostAuthor(c: Context): Promise<WcaUser> {
  if (!c.req.header('X-Admin-Key')) return requireAuth(c);
  await requireAdminOrApiKey(c);
  const wcaId = ADMIN_WCA_IDS[0];
  if (!wcaId) throw new Error('Forum API author is not configured');
  const rows = await query<{ display_name: string }>(
    'SELECT display_name FROM app_users WHERE wca_id = ? LIMIT 1', [wcaId],
  );
  if (!rows[0]?.display_name) throw new Error('Forum API author is not configured');
  return { wcaId, realWcaId: wcaId, name: rows[0].display_name, isAdmin: true };
}

async function forumProfileFor(user: WcaUser) {
  const uid = user.uid ?? (await findUserByWcaId(user.realWcaId ?? user.wcaId))?.id;
  return uid == null ? null : getAccountBasicProfile(uid);
}

async function forumWriteDenial(c: Context, user: WcaUser) {
  return (await forumProfileFor(user))?.forumBanned
    ? c.json({ error: 'FORUM_BANNED' }, 403) : null;
}

// Only administrators can change a ban; staff and merged account aliases are protected.
forumRoutes.put('/forum/users/:id/ban', async (c) => {
  noStore(c);
  await requireAdminOrApiKey(c);
  checkRateLimit(getIp(c));
  const id = Number(c.req.param('id'));
  const body = await c.req.json<{ banned?: unknown }>().catch(() => ({} as { banned?: unknown }));
  if (!Number.isSafeInteger(id) || id <= 0 || typeof body.banned !== 'boolean') {
    return c.json({ error: 'Invalid forum ban request' }, 400);
  }
  const staff = ADMIN_WCA_IDS.length ? `AND (wca_id IS NULL OR wca_id NOT IN (${ADMIN_WCA_IDS.map(() => '?').join(',')}))` : '';
  const rows = await query<{ id: string; forum_banned: boolean }>(
    `UPDATE app_users SET forum_banned = ? WHERE id = ? AND NOT is_admin
       AND merged_into_user_id IS NULL ${staff}
     RETURNING id, forum_banned`,
    [body.banned, id, ...ADMIN_WCA_IDS],
  );
  if (!rows.length) return c.json({ error: 'Account unavailable or protected' }, 404);
  return c.json({ ok: true, banned: rows[0].forum_banned });
});

/** 解析正整数参数,非法回落默认值并夹在 [min, max] */
function posInt(raw: string | undefined, def: number, min: number, max: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || !Number.isInteger(n)) return def;
  return Math.min(max, Math.max(min, n));
}

/** LIKE 模式转义(%/_/\),配合 SQL 里的 ESCAPE '\' */
function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (m) => '\\' + m);
}

// 正文长度上限。长文并入论坛后(原 /article 无此限),放宽到 50k 让教程级长帖能发。
const MAX_CONTENT_LEN = 50000;
const FORUM_VIDEO_MAX_BYTES = 200 * 1024 * 1024;
const FORUM_VIDEO_DAILY_BYTES = 1024 * 1024 * 1024;
const FORUM_VIDEO_DAILY_COUNT = 20;
// Production deploys replace dist/, not this sibling directory, so uploads survive releases.
const FORUM_VIDEO_DIR = process.env.FORUM_VIDEO_DIR || path.join(process.cwd(), '.forum-videos');

// ── 发帖审核(issue #36,Discourse approve-post-count 模式)────────────────────
// 新用户前 N 帖(含主题首帖)须管理员过审才公开;已过审帖数 >= N 视为可信直发。
// 默认 0 = 关闭前置审核,新用户直接发(敏感词命中仍进队列,举报仍独立处理);
// 需要恢复"先审后发"时设 FORUM_APPROVE_POST_COUNT=N。
const APPROVE_POST_COUNT = (() => {
  const n = Number(process.env.FORUM_APPROVE_POST_COUNT);
  return Number.isInteger(n) && n >= 0 ? n : 0;
})();
// 敏感词(Discourse watched words):命中则连可信用户也进队列。逗号分隔,大小写不敏感。
const WATCH_WORDS = (process.env.FORUM_WATCH_WORDS ?? '')
  .split(',').map((w) => w.trim().toLowerCase()).filter(Boolean);

type ReviewStatus = 'approved' | 'pending' | 'rejected';

function needsWordReview(text: string): boolean {
  const lower = text.toLowerCase();
  return WATCH_WORDS.some(word => lower.includes(word));
}

async function notifyEditReview(actor: WcaUser, title: string, excerpt: string) {
  await notifyBestEffort({
    recipients: adminRecipients(), kind: 'forum_review', actorKey: actor.wcaId,
    actorName: actor.name, title, excerpt, link: '/forum/review',
  });
}

/** 发布门槛:管理员免审 → 敏感词必审 → 已过审帖数不足 N 必审。 */
async function statusFor(user: WcaUser, text: string): Promise<'approved' | 'pending'> {
  if (isAdmin(user)) return 'approved';
  if (needsWordReview(text)) return 'pending';
  if (APPROVE_POST_COUNT === 0) return 'approved';
  // LIMIT N 内层:够数就停,不全表数
  const rows = await query<{ n: number }>(
    `SELECT COUNT(*)::int AS n FROM (
       SELECT 1 FROM forum_posts WHERE author_id = ? AND status = 'approved' AND NOT is_deleted LIMIT ?
     ) s`,
    [user.wcaId, APPROVE_POST_COUNT],
  );
  return rows[0].n >= APPROVE_POST_COUNT ? 'approved' : 'pending';
}

// post_total = 全部楼层数(含软删/待审占位)——客户端「跳到最后一页」的分页数学要按占位算
// Read the first physical post, never a later reply when the first is hidden.
const firstPostFlag = (flag: 'ai_generated' | 'ai_detected') =>
  `(SELECT p.${flag} AND NOT p.is_deleted AND p.status = t.status
    FROM forum_posts p WHERE p.thread_id = t.id ORDER BY p.id LIMIT 1)`;
const THREAD_AI = `${firstPostFlag('ai_generated')} AS ai_generated, ${firstPostFlag('ai_detected')} AS ai_detected`;
const THREAD_BASE = `t.id, t.title, t.author_id, t.author_name, t.created_at,
  t.reply_count, t.view_count, t.last_post_at, t.last_post_author_id, t.last_post_author_name,
  t.is_pinned, t.is_locked, t.status,
  (SELECT COUNT(*)::int FROM forum_posts pp WHERE pp.thread_id = t.id) AS post_total`;
const THREAD_COLS = `${THREAD_BASE}, ${THREAD_AI}`;

interface ThreadRow {
  id: string; title: string; author_id: string; author_name: string; created_at: Date;
  reply_count: number; view_count: number; last_post_at: Date;
  last_post_author_id: string | null; last_post_author_name: string | null;
  is_pinned: boolean; is_locked: boolean; status: ReviewStatus; post_total: number;
  forum_slug?: string; forum_name_en?: string; forum_name_zh?: string;
  ai_generated: boolean | null; ai_detected: boolean | null;
  snippet_content?: string | null; snippet_ai_generated?: boolean | null; snippet_ai_detected?: boolean | null;
}

function threadJson(r: ThreadRow, userIds: ReadonlyMap<string, number> = new Map()) {
  return {
    id: Number(r.id), title: r.title, authorId: r.author_id, authorName: r.author_name,
    authorUserId: userIds.get(r.author_id) ?? null,
    createdAt: r.created_at, replyCount: r.reply_count, viewCount: r.view_count,
    lastPostAt: r.last_post_at, lastPostAuthorId: r.last_post_author_id,
    lastPostAuthorName: r.last_post_author_name,
    lastPostAuthorUserId: userIds.get(r.last_post_author_id ?? '') ?? null,
    isPinned: r.is_pinned, isLocked: r.is_locked,
    status: r.status, postTotal: r.post_total, aiGenerated: r.ai_generated === true, aiDetected: r.ai_detected === true,
  };
}

/** 帖子反应聚合:[{kind, count, names(≤3)}],按 count 降序 */
async function reactionsFor(postIds: number[]): Promise<Map<number, { kind: string; count: number; names: string[] }[]>> {
  const map = new Map<number, { kind: string; count: number; names: string[] }[]>();
  if (postIds.length === 0) return map;
  const ph = postIds.map(() => '?').join(',');
  const rows = await query<{ post_id: string; kind: string; author_name: string }>(
    `SELECT post_id, kind, author_name FROM forum_reactions WHERE post_id IN (${ph}) ORDER BY created_at`,
    postIds,
  );
  const byPost = new Map<number, Map<string, { count: number; names: string[] }>>();
  for (const r of rows) {
    const pid = Number(r.post_id);
    let kinds = byPost.get(pid);
    if (!kinds) { kinds = new Map(); byPost.set(pid, kinds); }
    let agg = kinds.get(r.kind);
    if (!agg) { agg = { count: 0, names: [] }; kinds.set(r.kind, agg); }
    agg.count += 1;
    if (agg.names.length < 3) agg.names.push(r.author_name);
  }
  for (const [pid, kinds] of byPost) {
    map.set(pid, [...kinds.entries()]
      .map(([kind, a]) => ({ kind, count: a.count, names: a.names }))
      .sort((a, b) => b.count - a.count));
  }
  return map;
}

/** 当前用户在指定帖子上的反应；未登录时由调用方跳过。 */
async function reactionsByAuthor(postIds: number[], authorId: string): Promise<Map<number, string>> {
  const result = new Map<number, string>();
  if (postIds.length === 0) return result;
  const rows = await query<{ post_id: string; kind: string }>(
    `SELECT post_id, kind FROM forum_reactions
     WHERE author_id = ? AND post_id IN (${postIds.map(() => '?').join(',')})`,
    [authorId, ...postIds],
  );
  for (const row of rows) result.set(Number(row.post_id), row.kind);
  return result;
}

interface ForumVideoRow {
  id: number | string;
  post_id?: number | string;
  public_token: string;
  storage_key: string;
  mime: string;
  size_bytes: number | string;
  duration_ms: number | string;
}

interface ForumVideoJson {
  id: number;
  token: string;
  mime: string;
  sizeBytes: number;
  durationMs: number;
}

function videoJson(row: ForumVideoRow): ForumVideoJson {
  return {
    id: Number(row.id),
    token: row.public_token,
    mime: row.mime,
    sizeBytes: Number(row.size_bytes),
    durationMs: Number(row.duration_ms),
  };
}

/** Remove abandoned upload drafts opportunistically so browser closes do not leak storage forever. */
async function cleanupExpiredForumVideos(): Promise<void> {
  const expired = await query<{ storage_key: string }>(
    `DELETE FROM forum_videos
     WHERE post_id IS NULL AND created_at < NOW() - INTERVAL '1 day'
     RETURNING storage_key`,
  );
  await Promise.all(expired.map(async ({ storage_key: storageKey }) => {
    if (path.basename(storageKey) !== storageKey) return;
    await fs.unlink(path.join(FORUM_VIDEO_DIR, storageKey)).catch(() => {});
  }));
}

async function videosForPosts(postIds: number[]): Promise<Map<number, ForumVideoJson[]>> {
  const result = new Map<number, ForumVideoJson[]>();
  if (postIds.length === 0) return result;
  const rows = await query<ForumVideoRow & { post_id: string }>(
    `SELECT id, post_id, public_token, storage_key, mime, size_bytes, duration_ms
     FROM forum_videos WHERE post_id IN (${postIds.map(() => '?').join(',')}) ORDER BY id`,
    postIds,
  );
  for (const row of rows) {
    const postId = Number(row.post_id);
    const items = result.get(postId) ?? [];
    items.push(videoJson(row));
    result.set(postId, items);
  }
  return result;
}

async function serveForumVideo(c: Context, headOnly: boolean): Promise<Response> {
  noStore(c);
  const token = c.req.param('token');
  if (!token || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token)) {
    return c.json({ error: 'Not found' }, 404);
  }
  const rows = await query<ForumVideoRow & {
    ai_generated: boolean; ai_check: string | null;
    post_status: ReviewStatus; thread_status: ReviewStatus;
    post_author: string; thread_author: string;
  }>(
    `SELECT p.status AS post_status, t.status AS thread_status, p.author_id AS post_author, t.author_id AS thread_author,
            v.id, p.ai_generated, v.ai_check, v.public_token, v.storage_key, v.mime, v.size_bytes, v.duration_ms
     FROM forum_videos v
     JOIN forum_posts p ON p.id = v.post_id
     JOIN forum_threads t ON t.id = p.thread_id
     WHERE v.public_token = ? AND NOT p.is_deleted AND p.status IN ('approved', 'pending')
       AND NOT t.is_deleted AND t.status IN ('approved', 'pending')`,
    [token],
  );
  if (rows.length === 0) return c.json({ error: 'Not found' }, 404);
  const row = rows[0];
  if (row.post_status !== 'approved' || row.thread_status !== 'approved') {
    const viewer = await authenticateUser(c.req.header('Authorization')).catch(() => null);
    const canView = (status: ReviewStatus, author: string) =>
      status === 'approved' || (status === 'pending' && viewer && (isAdmin(viewer) || viewer.wcaId === author));
    if (!canView(row.post_status, row.post_author) || !canView(row.thread_status, row.thread_author)) {
      return c.json({ error: 'Not found' }, 404);
    }
  }
  if (path.basename(row.storage_key) !== row.storage_key) return c.json({ error: 'Not found' }, 404);
  const filePath = path.join(FORUM_VIDEO_DIR, row.storage_key);
  const stat = await fs.stat(filePath).catch(() => null);
  const size = Number(row.size_bytes);
  if (!stat?.isFile()) return c.json({ error: 'Not found' }, 404);
  if (!Number.isSafeInteger(size) || size <= 0 || stat.size !== size) {
    return c.json({ error: 'Video storage mismatch' }, 500);
  }
  // Without a strong validator, If-Range requires a fresh full response.
  const input = { filePath, mime: row.mime, size,
    rangeHeader: c.req.header('if-range') ? undefined : c.req.header('range'), headOnly };
  // A later edit can add or retract a declaration without changing the video token.
  try {
    let source = null;
    if (row.ai_check === 'marked' || row.ai_check == null || (row.ai_generated && row.ai_check === 'unreadable')) {
      try {
        source = await videoProduction(filePath, size);
      } catch (error) {
        // Older uploads have no stored verdict. Keep ordinary legacy playback available.
        if (row.ai_check === 'marked' || row.ai_generated) throw error;
      }
    }
    if (row.ai_check === 'marked' && !source) throw new Error('Missing source marker');
    const metadata = propagationMetadata(source, row.ai_generated, `video-${row.id}`);
    const response = metadata ? await serveMarkedVideo(input, metadata) : storedVideoResponse(input);
    response.headers.set('Cache-Control', 'no-store');
    return response;
  } catch {
    return c.json({ error: 'Cannot prepare video for distribution' }, 503, { 'Cache-Control': 'no-store' });
  }
}

interface ForumAuthorProfile {
  name: string;
  avatarUrl: string | null;
  avatarPreset: string | null;
  joinedAt: Date | null;
  postCount: number;
  wcaId: string | null;
  userId: number | null;
  isAdmin: boolean;
  forumBanned: boolean;
}

/** Build the canonical forum author card for both thread pages and activity feeds. */
async function authorProfilesFor(authorNames: Map<string, string>): Promise<Record<string, ForumAuthorProfile>> {
  const authorIds = [...authorNames.keys()];
  const authors: Record<string, ForumAuthorProfile> = {};
  if (authorIds.length === 0) return authors;

  const ph = authorIds.map(() => '?').join(',');
  const countRows = await query<{ author_id: string; n: number }>(
    `SELECT p.author_id, COUNT(*)::int AS n FROM forum_posts p
     JOIN forum_threads t2 ON t2.id = p.thread_id
     WHERE p.author_id IN (${ph}) AND NOT p.is_deleted AND NOT t2.is_deleted
       AND p.status = 'approved'
     GROUP BY p.author_id`,
    authorIds,
  );
  const postCounts = new Map(countRows.map((r) => [r.author_id, r.n]));

  const wcaKeys = authorIds.filter(isWcaIdFormat);
  const uidKeys = authorIds.filter((a) => /^u\d+$/.test(a));
  const profile = new Map<string, { id: string; avatar_url: string | null; avatar_preset: string | null; created_at: Date; display_name: string; is_admin: boolean; forum_banned: boolean }>();
  if (wcaKeys.length > 0) {
    const rows = await query<{ id: string; wca_id: string; avatar_url: string | null; avatar_preset: string | null; created_at: Date; display_name: string; is_admin: boolean; forum_banned: boolean }>(
      `SELECT id, wca_id, avatar_url, avatar_preset, created_at, display_name, is_admin, forum_banned FROM app_users WHERE wca_id IN (${wcaKeys.map(() => '?').join(',')})`,
      wcaKeys,
    );
    for (const r of rows) profile.set(r.wca_id, r);
  }
  if (uidKeys.length > 0) {
    const rows = await query<{ id: string; avatar_url: string | null; avatar_preset: string | null; created_at: Date; display_name: string; is_admin: boolean; forum_banned: boolean }>(
      `SELECT id, avatar_url, avatar_preset, created_at, display_name, is_admin, forum_banned FROM app_users WHERE id IN (${uidKeys.map(() => '?').join(',')})`,
      uidKeys.map((a) => Number(a.slice(1))),
    );
    for (const r of rows) profile.set(`u${r.id}`, r);
  }

  for (const authorId of authorIds) {
    const p = profile.get(authorId);
    authors[authorId] = {
      name: p?.display_name || authorNames.get(authorId) || '',
      avatarUrl: p?.avatar_url ?? null,
      avatarPreset: p?.avatar_preset ?? null,
      joinedAt: p?.created_at ?? null,
      postCount: postCounts.get(authorId) ?? 0,
      wcaId: isWcaIdFormat(authorId) ? authorId : null,
      userId: p ? Number(p.id) : null,
      isAdmin: p?.is_admin === true || ADMIN_WCA_IDS.includes(authorId),
      forumBanned: p?.forum_banned === true,
    };
  }
  return authors;
}

// ==================== /v1/forum/video ====================
// 任何登录用户都可上传一条待绑定短视频;创建主题时才原子绑定首帖。
forumRoutes.post('/forum/video', async (c) => {
  noStore(c);
  const authUser = await requireAuth(c);
  const denial = await forumWriteDenial(c, authUser);
  if (denial) return denial;
  checkRateLimit(getIp(c), { bucket: 'forum-video-upload-ip', max: 40 });
  checkRateLimit(authUser.wcaId, { bucket: 'forum-video-upload-user', max: 25 });
  await cleanupExpiredForumVideos();

  const lengthHeader = c.req.header('content-length');
  const announcedBytes = lengthHeader ? Number(lengthHeader) : null;
  if (announcedBytes != null && (!Number.isSafeInteger(announcedBytes) || announcedBytes <= 0)) {
    return c.json({ error: 'invalid video size' }, 400);
  }
  if (announcedBytes != null && announcedBytes > FORUM_VIDEO_MAX_BYTES) {
    return c.json({ error: 'video too large (max 200MB)' }, 413);
  }

  const usageRows = await query<{ count: number | string; bytes: number | string }>(
    `SELECT COUNT(*) AS count, COALESCE(SUM(size_bytes), 0) AS bytes
     FROM forum_videos WHERE owner_id = ? AND created_at >= NOW() - INTERVAL '1 day'`,
    [authUser.wcaId],
  );
  const dailyCount = Number(usageRows[0]?.count ?? 0);
  const dailyBytes = Number(usageRows[0]?.bytes ?? 0);
  if (dailyCount >= FORUM_VIDEO_DAILY_COUNT
      || (announcedBytes != null && dailyBytes + announcedBytes > FORUM_VIDEO_DAILY_BYTES)) {
    return c.json({ error: 'daily video upload quota exceeded' }, 429);
  }

  let received: Awaited<ReturnType<typeof receiveVideoUpload>>;
  try {
    received = await receiveVideoUpload(c.req.raw.body, FORUM_VIDEO_DIR, FORUM_VIDEO_MAX_BYTES);
  } catch (error) {
    if (error instanceof VideoUploadError) return c.json({ error: error.message }, error.status);
    throw error;
  }

  const { stem, tempPath, mime, sizeBytes } = received;
  try {
    if (dailyBytes + sizeBytes > FORUM_VIDEO_DAILY_BYTES) {
      return c.json({ error: 'daily video upload quota exceeded' }, 429);
    }
    const durationMs = await readVideoDurationMs(tempPath, mime);
    if (durationMs == null) return c.json({ error: 'cannot read video duration' }, 400);
    if (durationMs > FORUM_VIDEO_MAX_DURATION_MS) {
      return c.json({ error: `video exceeds ${FORUM_VIDEO_MAX_DURATION_MS / 1000} seconds` }, 400);
    }

    const aiCheck = await checkVideoAi(tempPath, sizeBytes);
    const storageKey = `${stem}.${VIDEO_EXT[mime]}`;
    const finalPath = path.join(FORUM_VIDEO_DIR, storageKey);
    await fs.rename(tempPath, finalPath);
    try {
      const inserted = await query<ForumVideoRow>(
        `INSERT INTO forum_videos
           (owner_id, public_token, storage_key, mime, size_bytes, duration_ms, ai_check)
         VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id, public_token, storage_key, mime, size_bytes, duration_ms`,
        [authUser.wcaId, stem, storageKey, mime, sizeBytes, durationMs, aiCheck],
      );
      return c.json({ ...videoJson(inserted[0]), aiCheck }, 201);
    } catch (error) {
      await fs.unlink(finalPath).catch(() => {});
      throw error;
    }
  } finally {
    await fs.unlink(tempPath).catch(() => {});
  }
});

forumRoutes.delete('/forum/video/:id', async (c) => {
  noStore(c);
  const authUser = await requireAuth(c);
  const denial = await forumWriteDenial(c, authUser);
  if (denial) return denial;
  const id = Number(c.req.param('id'));
  if (!Number.isSafeInteger(id) || id <= 0) return c.json({ error: 'Not found' }, 404);
  const removed = await query<{ storage_key: string }>(
    `DELETE FROM forum_videos
     WHERE id = ? AND owner_id = ? AND post_id IS NULL
     RETURNING storage_key`,
    [id, authUser.wcaId],
  );
  if (removed.length === 0) return c.json({ error: 'Not found' }, 404);
  const storageKey = removed[0].storage_key;
  if (path.basename(storageKey) === storageKey) {
    await fs.unlink(path.join(FORUM_VIDEO_DIR, storageKey)).catch(() => {});
  }
  return c.json({ ok: true });
});

forumRoutes.get('/forum/video/:token', (c) => serveForumVideo(c, false));
forumRoutes.on('HEAD', '/forum/video/:token', (c) => serveForumVideo(c, true));

// ==================== GET /v1/forum/index ====================
// 论坛首页:分类 → 子版(计数现算,不反规范化)+ 全站统计。
forumRoutes.get('/forum/index', async (c) => {
  noStore(c);
  const rows = await query<{
    cat_id: string; cat_slug: string; cat_name_en: string; cat_name_zh: string;
    id: string; slug: string; name_en: string; name_zh: string; desc_en: string; desc_zh: string;
    icon: string; admin_only: boolean;
    thread_count: number; post_count: number;
    lt_ai_generated: boolean | null; lt_ai_detected: boolean | null; lt_id: string | null; lt_title: string | null; lt_last_post_at: Date | null;
    lt_author_id: string | null; lt_author_name: string | null;
  }>(
    `SELECT c.id AS cat_id, c.slug AS cat_slug, c.name_en AS cat_name_en, c.name_zh AS cat_name_zh,
            f.id, f.slug, f.name_en, f.name_zh, f.desc_en, f.desc_zh, f.icon, f.admin_only,
            s.thread_count, s.post_count,
            lt.ai_generated AS lt_ai_generated, lt.ai_detected AS lt_ai_detected, lt.id AS lt_id, lt.title AS lt_title, lt.last_post_at AS lt_last_post_at,
            lt.last_post_author_id AS lt_author_id, lt.last_post_author_name AS lt_author_name
     FROM forum_categories c
     JOIN forum_forums f ON f.category_id = c.id
     LEFT JOIN LATERAL (
       SELECT COUNT(*)::int AS thread_count,
              (COALESCE(SUM(t.reply_count), 0) + COUNT(*))::int AS post_count
       FROM forum_threads t WHERE t.forum_id = f.id AND NOT t.is_deleted AND t.status = 'approved'
     ) s ON TRUE
     LEFT JOIN LATERAL (
       SELECT ${THREAD_AI}, t.id, t.title, t.last_post_at, t.last_post_author_id, t.last_post_author_name
       FROM forum_threads t WHERE t.forum_id = f.id AND NOT t.is_deleted AND t.status = 'approved'
       ORDER BY t.last_post_at DESC LIMIT 1
     ) lt ON TRUE
     ORDER BY c.sort_order, c.id, f.sort_order, f.id`,
  );

  const lastAuthorUserIds = await publicUserIdsForOwnerKeys(rows.map((row) => row.lt_author_id));
  const cats: {
    id: number; slug: string; nameEn: string; nameZh: string;
    forums: Record<string, unknown>[];
  }[] = [];
  for (const r of rows) {
    let cat = cats.length > 0 ? cats[cats.length - 1] : undefined;
    if (!cat || cat.id !== Number(r.cat_id)) {
      cat = { id: Number(r.cat_id), slug: r.cat_slug, nameEn: r.cat_name_en, nameZh: r.cat_name_zh, forums: [] };
      cats.push(cat);
    }
    cat.forums.push({
      id: Number(r.id), slug: r.slug, nameEn: r.name_en, nameZh: r.name_zh,
      descEn: r.desc_en, descZh: r.desc_zh, icon: r.icon, adminOnly: r.admin_only,
      threadCount: r.thread_count, postCount: r.post_count,
      lastThread: r.lt_id == null ? null : {
        id: Number(r.lt_id), title: r.lt_title, aiGenerated: r.lt_ai_generated === true, aiDetected: r.lt_ai_detected === true, lastPostAt: r.lt_last_post_at,
        lastPostAuthorId: r.lt_author_id, lastPostAuthorName: r.lt_author_name,
        lastPostAuthorUserId: lastAuthorUserIds.get(r.lt_author_id ?? '') ?? null,
      },
    });
  }

  const stats = await query<{ threads: number; posts: number; members: number; latest_member: string | null; latest_member_id: number | null }>(
    `SELECT (SELECT COUNT(*) FROM forum_threads WHERE NOT is_deleted AND status = 'approved')::int AS threads,
            (SELECT (COALESCE(SUM(reply_count), 0) + COUNT(*)) FROM forum_threads WHERE NOT is_deleted AND status = 'approved')::int AS posts,
            (SELECT COUNT(*) FROM app_users)::int AS members,
            (SELECT display_name FROM app_users ORDER BY id DESC LIMIT 1) AS latest_member,
            (SELECT id FROM app_users ORDER BY id DESC LIMIT 1) AS latest_member_id`,
  );
  const s = stats[0];
  return c.json({
    categories: cats,
    stats: {
      threads: s.threads,
      posts: s.posts,
      members: s.members,
      latestMemberName: s.latest_member ?? '',
      latestMemberUserId: s.latest_member_id == null ? null : Number(s.latest_member_id),
    },
  });
});

// ==================== GET /v1/forum/f/:slug ====================
// 子版主题列表:置顶单列(仅第 1 页),普通主题分页。
forumRoutes.get('/forum/f/:slug', async (c) => {
  noStore(c);
  const slug = (c.req.param('slug') ?? '').trim();
  const page = posInt(c.req.query('page'), 1, 1, 100000);
  const size = posInt(c.req.query('size'), 25, 1, 100);
  const sort = c.req.query('sort') === 'created' ? 'created' : 'activity';

  const forums = await query<{
    id: string; slug: string; name_en: string; name_zh: string; desc_en: string; desc_zh: string;
    icon: string; admin_only: boolean; cat_slug: string; cat_name_en: string; cat_name_zh: string;
  }>(
    `SELECT f.id, f.slug, f.name_en, f.name_zh, f.desc_en, f.desc_zh, f.icon, f.admin_only,
            c.slug AS cat_slug, c.name_en AS cat_name_en, c.name_zh AS cat_name_zh
     FROM forum_forums f JOIN forum_categories c ON c.id = f.category_id
     WHERE f.slug = ?`,
    [slug],
  );
  if (forums.length === 0) return c.json({ error: 'Forum not found' }, 404);
  const f = forums[0];
  const forumId = Number(f.id);

  const orderBy = sort === 'created' ? 't.created_at DESC' : 't.last_post_at DESC';
  const pinned = page === 1
    ? await query<ThreadRow>(
        `SELECT ${THREAD_COLS} FROM forum_threads t
         WHERE t.forum_id = ? AND t.is_pinned AND NOT t.is_deleted AND t.status = 'approved'
         ORDER BY t.last_post_at DESC`,
        [forumId],
      )
    : [];
  const threads = await query<ThreadRow>(
    `SELECT ${THREAD_COLS} FROM forum_threads t
     WHERE t.forum_id = ? AND NOT t.is_pinned AND NOT t.is_deleted AND t.status = 'approved'
     ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    [forumId, size, (page - 1) * size],
  );
  const totals = await query<{ n: number }>(
    `SELECT COUNT(*)::int AS n FROM forum_threads t
     WHERE t.forum_id = ? AND NOT t.is_pinned AND NOT t.is_deleted AND t.status = 'approved'`,
    [forumId],
  );

  const threadUserIds = await publicUserIdsForOwnerKeys(
    [...pinned, ...threads].flatMap((thread) => [thread.author_id, thread.last_post_author_id]),
  );
  return c.json({
    forum: {
      id: forumId, slug: f.slug, nameEn: f.name_en, nameZh: f.name_zh,
      descEn: f.desc_en, descZh: f.desc_zh, icon: f.icon, adminOnly: f.admin_only,
    },
    category: { slug: f.cat_slug, nameEn: f.cat_name_en, nameZh: f.cat_name_zh },
    pinned: pinned.map((thread) => threadJson(thread, threadUserIds)),
    threads: threads.map((thread) => threadJson(thread, threadUserIds)),
    total: totals[0].n, page, size,
  });
});

// ==================== GET /v1/forum/t/:id ====================
// 主题帖子分页。软删帖保留占位(postNo 稳定);authors 带头像/注册时间/发帖数;
// 带 Authorization 时附 myReactions(可选鉴权,失败静默当游客)。
forumRoutes.get('/forum/t/:id', async (c) => {
  noStore(c);
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Invalid thread id' }, 400);
  const page = posInt(c.req.query('page'), 1, 1, 100000);
  const size = posInt(c.req.query('size'), FORUM_POSTS_PER_PAGE, 1, 100);

  // 鉴权前置:非公开主题(待审/驳回)只有作者与管理员可看;帖子掩码也要用 viewer
  const viewer = await authenticateUser(c.req.header('Authorization')).catch(() => null);
  const viewerIsAdmin = !!viewer && isAdmin(viewer);

  const threads = await query<ThreadRow & {
    forum_id: string; is_deleted: boolean; review_note: string | null;
    forum_slug: string; forum_name_en: string; forum_name_zh: string;
    cat_slug: string; cat_name_en: string; cat_name_zh: string;
  }>(
    `SELECT ${THREAD_COLS}, t.forum_id, t.is_deleted, t.review_note,
            f.slug AS forum_slug, f.name_en AS forum_name_en, f.name_zh AS forum_name_zh,
            c2.slug AS cat_slug, c2.name_en AS cat_name_en, c2.name_zh AS cat_name_zh
     FROM forum_threads t
     JOIN forum_forums f ON f.id = t.forum_id
     JOIN forum_categories c2 ON c2.id = f.category_id
     WHERE t.id = ?`,
    [id],
  );
  if (threads.length === 0 || threads[0].is_deleted) return c.json({ error: 'Thread not found' }, 404);
  const t = threads[0];
  if (t.status !== 'approved' && !viewerIsAdmin && viewer?.wcaId !== t.author_id) {
    // 对外不区分「不存在」与「待审核」,不泄露存在性
    return c.json({ error: 'Thread not found' }, 404);
  }

  const totals = await query<{ n: number }>(
    'SELECT COUNT(*)::int AS n FROM forum_posts WHERE thread_id = ?', [id],
  );
  const total = totals[0].n;
  const offset = (page - 1) * size;

  const posts = await query<{
    id: string; author_id: string; author_name: string; content: string;
    created_at: Date; edited_at: Date | null; is_deleted: boolean;
    status: ReviewStatus; review_note: string | null; ai_generated: boolean; ai_detected: boolean;
  }>(
    `SELECT id, author_id, author_name, content, created_at, edited_at, is_deleted, status, review_note, ai_generated, ai_detected
     FROM forum_posts WHERE thread_id = ? ORDER BY id LIMIT ? OFFSET ?`,
    [id, size, offset],
  );

  const postIds = posts.map((p) => Number(p.id));
  const reactions = await reactionsFor(postIds);
  const videos = await videosForPosts(postIds);

  const authors = await authorProfilesFor(new Map(posts.map((p) => [p.author_id, p.author_name])));
  const threadUserIds = await publicUserIdsForOwnerKeys([t.author_id, t.last_post_author_id]);

  // 可选鉴权(viewer 已在上面取):游客照常读,登录者多拿自己的反应
  const myReactions = viewer ? Object.fromEntries(await reactionsByAuthor(postIds, viewer.wcaId)) : {};

  return c.json({
    thread: { ...threadJson(t, threadUserIds), forumId: Number(t.forum_id), reviewNote: t.review_note },
    forum: { slug: t.forum_slug, nameEn: t.forum_name_en, nameZh: t.forum_name_zh },
    category: { slug: t.cat_slug, nameEn: t.cat_name_en, nameZh: t.cat_name_zh },
    posts: posts.map((p, i) => {
      // 待审/驳回楼层只对本楼作者与管理员露内容,其他人只见占位(楼号不塌)
      const canSee = p.status === 'approved' || viewerIsAdmin || viewer?.wcaId === p.author_id;
      return {
        id: Number(p.id),
        authorId: p.author_id,
        authorName: p.author_name,
        content: p.is_deleted || !canSee ? '' : p.content,
        aiGenerated: !p.is_deleted && canSee && p.ai_generated === true,
        aiDetected: !p.is_deleted && canSee && p.ai_detected === true,
        createdAt: p.created_at,
        editedAt: p.edited_at,
        isDeleted: p.is_deleted,
        status: p.status,
        reviewNote: canSee ? p.review_note : null,
        postNo: offset + i + 1,
        reactions: reactions.get(Number(p.id)) ?? [],
        videos: p.is_deleted || !canSee ? [] : videos.get(Number(p.id)) ?? [],
      };
    }),
    authors,
    myReactions,
    total, page, size,
  });
});

// ==================== POST /v1/forum/threads ====================
forumRoutes.post('/forum/threads', async (c) => {
  noStore(c);
  checkRateLimit(getIp(c));
  const authUser = await requireAuth(c);
  const denial = await forumWriteDenial(c, authUser);
  if (denial) return denial;
  const body = await c.req.json<{ forumSlug?: string; title?: string; content?: string; videoId?: number; aiGenerated?: boolean }>();
  if (body.aiGenerated !== undefined && typeof body.aiGenerated !== 'boolean') return c.json({ error: 'aiGenerated must be a boolean' }, 400);
  const title = (body.title ?? '').trim();
  const content = (body.content ?? '').trim();
  const videoId = body.videoId == null ? null : Number(body.videoId);
  if (!body.forumSlug) return c.json({ error: 'forumSlug is required' }, 400);
  if (!title) return c.json({ error: 'title is required' }, 400);
  if (title.length > 200) return c.json({ error: 'title exceeds 200 characters' }, 400);
  if (videoId != null && (!Number.isSafeInteger(videoId) || videoId <= 0)) {
    return c.json({ error: 'videoId is invalid' }, 400);
  }
  if (!content && videoId == null) return c.json({ error: 'content or video is required' }, 400);
  if (content.length > MAX_CONTENT_LEN) return c.json({ error: `content exceeds ${MAX_CONTENT_LEN} characters` }, 400);

  const forums = await query<{ id: string; admin_only: boolean }>(
    'SELECT id, admin_only FROM forum_forums WHERE slug = ?', [body.forumSlug],
  );
  if (forums.length === 0) return c.json({ error: 'Forum not found' }, 404);
  if (forums[0].admin_only && !isAdmin(authUser)) {
    return c.json({ error: 'Only admins can post in this forum' }, 403);
  }

  const status = await statusFor(authUser, title + '\n' + content);
  // 主题、首帖与可选视频在一条 SQL 中落库;视频必须属于当前用户且尚未绑定。
  const imageIds = forumImageIds(content, THUMBNAIL_WIDTHS).join(',');
  const inserted = videoId == null
    ? await query<{ thread_id: string; ai_detected: boolean }>(
        `WITH nt AS (
           INSERT INTO forum_threads (forum_id, title, author_id, author_name, last_post_author_id, last_post_author_name, status)
           VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id
         )
         INSERT INTO forum_posts (thread_id, author_id, author_name, content, status, ai_generated, ai_detected)
         SELECT id, ?, ?, ?, ?, ?, ${MARKED_IMAGE} FROM nt RETURNING thread_id, ai_detected`,
        [Number(forums[0].id), title, authUser.wcaId, authUser.name, authUser.wcaId, authUser.name, status,
         authUser.wcaId, authUser.name, content, status, body.aiGenerated ?? false, imageIds],
      )
    : await query<{ thread_id: string; ai_detected: boolean }>(
        `WITH fv AS (
           SELECT id, ai_check FROM forum_videos
           WHERE id = ? AND owner_id = ? AND post_id IS NULL
             AND created_at >= NOW() - INTERVAL '1 day'
           FOR UPDATE
         ), nt AS (
           INSERT INTO forum_threads (forum_id, title, author_id, author_name, last_post_author_id, last_post_author_name, status)
           SELECT ?, ?, ?, ?, ?, ?, ? FROM fv RETURNING id
         ), np AS (
           INSERT INTO forum_posts (thread_id, author_id, author_name, content, status, ai_generated, ai_detected)
           SELECT id, ?, ?, ?, ?, ?, ${MARKED_IMAGE} OR EXISTS (SELECT 1 FROM fv WHERE ai_check = 'marked')
           FROM nt RETURNING id, thread_id, ai_detected
         ), linked AS (
           UPDATE forum_videos v SET post_id = np.id, attached_at = NOW()
           FROM np WHERE v.id = ? RETURNING np.thread_id, np.ai_detected
         )
         SELECT thread_id, ai_detected FROM linked`,
        [videoId, authUser.wcaId,
         Number(forums[0].id), title, authUser.wcaId, authUser.name, authUser.wcaId, authUser.name, status,
         authUser.wcaId, authUser.name, content, status, body.aiGenerated ?? false, imageIds, videoId],
      );
  if (inserted.length === 0) return c.json({ error: 'video is unavailable; upload it again' }, 409);
  const threadId = Number(inserted[0].thread_id);
  const aiDetected = inserted[0].ai_detected === true;

  // 新主题 → 管理员。回帖不给管理员发(否则热帖会把收件箱淹了),回帖只找主题作者。
  // 待审核主题走 forum_review(链接直达审核队列)。
  const admins = adminRecipients();
  const threadExcerpt = forumExcerpt(content || title, body.aiGenerated, aiDetected);
  await notifyBestEffort({
    recipients: admins,
    kind: status === 'pending' ? 'forum_review' : 'forum_thread',
    actorKey: authUser.wcaId,
    actorName: authUser.name,
    title,
    excerpt: threadExcerpt,
    link: status === 'pending' ? '/forum/review' : `/forum/t/${threadId}`,
  });
  if (status === 'approved') {
    await notifyMentions({
      content,
      actorKey: authUser.wcaId,
      actorName: authUser.name,
      title,
      excerpt: threadExcerpt,
      link: `/forum/t/${threadId}`,
      exclude: admins,
    });
  }
  return c.json({ ok: true, id: threadId, status, aiGenerated: body.aiGenerated ?? false, aiDetected });
});

// ==================== POST /v1/forum/posts ====================
forumRoutes.post('/forum/posts', async (c) => {
  noStore(c);
  checkRateLimit(getIp(c));
  const authUser = await requirePostAuthor(c);
  const profile = await forumProfileFor(authUser);
  if (profile?.forumBanned) return c.json({ error: 'FORUM_BANNED' }, 403);
  if (!profile?.forumProfileExempt && !isForumReplyProfileComplete(profile, new Date().toISOString().slice(0, 10))) {
    return c.json({ error: 'FORUM_PROFILE_INCOMPLETE', code: 'FORUM_PROFILE_INCOMPLETE' }, 403);
  }
  const body = await c.req.json<{ threadId?: number; content?: string; aiGenerated?: boolean }>();
  if (body.aiGenerated !== undefined && typeof body.aiGenerated !== 'boolean') return c.json({ error: 'aiGenerated must be a boolean' }, 400);
  const threadId = Number(body.threadId);
  if (!Number.isInteger(threadId) || threadId <= 0) return c.json({ error: 'threadId is required' }, 400);
  const content = (body.content ?? '').trim();
  if (!content) return c.json({ error: 'content is required' }, 400);
  if (content.length > MAX_CONTENT_LEN) return c.json({ error: `content exceeds ${MAX_CONTENT_LEN} characters` }, 400);

  const status = await statusFor(authUser, content);
  const imageIds = forumImageIds(content, THUMBNAIL_WIDTHS).join(',');
  const { thread, newId, postNo, aiDetected } = await withThreadWrite(threadId, async query => {
    const threads = await query<{ is_locked: boolean; is_deleted: boolean; title: string; author_id: string; status: ReviewStatus }>(
      'SELECT is_locked, is_deleted, title, author_id, status FROM forum_threads WHERE id = ?', [threadId],
    );
    if (threads.length === 0 || threads[0].is_deleted) throw new HTTPException(404, { message: 'Thread not found' });
    if (threads[0].is_locked && !isAdmin(authUser)) throw new HTTPException(403, { message: 'Thread is locked' });
    // 待审/驳回的主题不开放回帖(作者也不行——先等审核结果;管理员例外)
    if (threads[0].status !== 'approved' && !isAdmin(authUser)) {
      throw new HTTPException(403, { message: 'Thread is awaiting review' });
    }

    // The thread lock serializes post numbers and cached summary changes.
    // Timestamp the actual insert, after waiting for any earlier writer.
    const inserted = status === 'approved'
      ? await query<{ id: string; ai_detected: boolean }>(
          `WITH np AS (
             INSERT INTO forum_posts (thread_id, author_id, author_name, content, ai_generated, ai_detected, created_at)
             VALUES (?, ?, ?, ?, ?, ${MARKED_IMAGE}, clock_timestamp()) RETURNING id, created_at, ai_detected
           ), bump AS (
             UPDATE forum_threads SET reply_count = reply_count + 1, last_post_at = (SELECT created_at FROM np),
               last_post_author_id = ?, last_post_author_name = ? WHERE id = ?
           )
           SELECT id, ai_detected FROM np`,
          [threadId, authUser.wcaId, authUser.name, content, body.aiGenerated ?? false, imageIds, authUser.wcaId, authUser.name, threadId],
        )
      : await query<{ id: string; ai_detected: boolean }>(
          `INSERT INTO forum_posts (thread_id, author_id, author_name, content, ai_generated, ai_detected, status, created_at)
           VALUES (?, ?, ?, ?, ?, ${MARKED_IMAGE}, 'pending', clock_timestamp()) RETURNING id, ai_detected`,
          [threadId, authUser.wcaId, authUser.name, content, body.aiGenerated ?? false, imageIds],
        );
    const newId = Number(inserted[0].id);
    const nos = await query<{ n: number }>(
      'SELECT COUNT(*)::int AS n FROM forum_posts WHERE thread_id = ? AND id <= ?', [threadId, newId],
    );
    return { thread: threads[0], newId, postNo: nos[0].n, aiDetected: inserted[0].ai_detected === true };
  });

  // 已发布回帖 → 主题作者 + 管理员(notify 内部去重 + 剔除 actor 自己:
  //   管理员正好是楼主只收一条,自己回自己的帖不通知)。
  // 待审回帖 → 管理员;过审时才通知主题作者(见 /forum/review 审核端点)。
  const replyExcerpt = forumExcerpt(content, body.aiGenerated, aiDetected);
  const admins = adminRecipients();
  await notifyBestEffort(status === 'pending'
    ? {
        recipients: admins,
        kind: 'forum_review',
        actorKey: authUser.wcaId,
        actorName: authUser.name,
        title: thread.title,
        excerpt: replyExcerpt,
        link: '/forum/review',
      }
    : {
        recipients: [thread.author_id, ...admins],
        kind: 'forum_reply',
        actorKey: authUser.wcaId,
        actorName: authUser.name,
        title: thread.title,
        excerpt: replyExcerpt,
        link: `/forum/t/${threadId}${forumPostAnchor(newId, postNo)}`,
      });
  if (status === 'approved') {
    await notifyMentions({
      content,
      actorKey: authUser.wcaId,
      actorName: authUser.name,
      title: thread.title,
      excerpt: replyExcerpt,
      link: `/forum/t/${threadId}${forumPostAnchor(newId, postNo)}`,
      exclude: [thread.author_id, ...admins],
    });
  }
  return c.json({ ok: true, id: newId, postNo, status, aiGenerated: body.aiGenerated ?? false, aiDetected });
});

// ==================== PATCH /v1/forum/posts/:id ====================
forumRoutes.patch('/forum/posts/:id', async (c) => {
  noStore(c);
  checkRateLimit(getIp(c));
  const authUser = await requireAuth(c);
  const denial = await forumWriteDenial(c, authUser);
  if (denial) return denial;
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Invalid post id' }, 400);
  const body = await c.req.json<{ content?: string; aiGenerated?: boolean }>();
  if (body.aiGenerated !== undefined && typeof body.aiGenerated !== 'boolean') return c.json({ error: 'aiGenerated must be a boolean' }, 400);
  const content = (body.content ?? '').trim();
  if (!content) return c.json({ error: 'content is required' }, 400);
  if (content.length > MAX_CONTENT_LEN) return c.json({ error: `content exceeds ${MAX_CONTENT_LEN} characters` }, 400);

  const result = await withPostWrite(id, async (query, threadId) => {
    const posts = await query<{
      author_id: string; is_deleted: boolean; is_locked: boolean; thread_deleted: boolean;
      title: string; content: string; status: ReviewStatus; thread_status: ReviewStatus; post_no: number;
    }>(
      `SELECT p.author_id, p.is_deleted, t.is_locked, t.is_deleted AS thread_deleted,
              t.title, p.content, p.status, t.status AS thread_status,
              (SELECT COUNT(*)::int FROM forum_posts f WHERE f.thread_id = p.thread_id AND f.id <= p.id) AS post_no
       FROM forum_posts p JOIN forum_threads t ON t.id = p.thread_id WHERE p.id = ?`,
      [id],
    );
    if (posts.length === 0 || posts[0].is_deleted || posts[0].thread_deleted) {
      return c.json({ error: 'Post not found' }, 404);
    }
    if (body.aiGenerated !== undefined && posts[0].author_id !== authUser.wcaId) {
      return c.json({ error: 'Only the author can change the AI declaration' }, 403);
    }
    if (!isAdmin(authUser)) {
      if (posts[0].author_id !== authUser.wcaId) return c.json({ error: 'Cannot edit others post' }, 403);
      if (posts[0].is_locked) return c.json({ error: 'Thread is locked' }, 403);
    }
    const post = posts[0];
    const first = post.post_no === 1;
    const pending = !isAdmin(authUser) && post.status === 'approved'
      && needsWordReview(first ? post.title + '\n' + content : content);
    const [updated] = await query<{ ai_generated: boolean; ai_detected: boolean }>(
      `UPDATE forum_posts SET content = ?, ai_generated = COALESCE(?, ai_generated),
         ai_detected = ${MARKED_IMAGE} OR EXISTS (
           SELECT 1 FROM forum_videos v WHERE v.post_id = forum_posts.id AND v.ai_check = 'marked'
         ), edited_at = NOW()${pending ? ", status = 'pending', review_note = NULL" : ''}
         WHERE id = ? RETURNING ai_generated, ai_detected`,
      [content, body.aiGenerated ?? null, forumImageIds(content, THUMBNAIL_WIDTHS).join(','), id],
    );
    if (pending) {
      if (first) await query("UPDATE forum_threads SET status = 'pending', review_note = NULL WHERE id = ?", [threadId]);
      else await refreshThreadPosts(query, threadId);
    }
    return { post, updated, pending, threadId, first };
  });
  if (result instanceof Response) return result;
  const { post, updated, pending, threadId, first } = result;
  const excerpt = forumExcerpt(content, updated.ai_generated, updated.ai_detected);
  if (pending) await notifyEditReview(authUser, post.title, excerpt);
  else if (post.status === 'approved' && post.thread_status === 'approved') {
    await notifyMentions({
      content, previousContent: post.content, actorKey: authUser.wcaId, actorName: authUser.name,
      title: post.title, excerpt, link: `/forum/t/${threadId}${first ? '' : forumPostAnchor(id, post.post_no)}`,
    });
  }
  return c.json({ ok: true, status: pending ? 'pending' : post.status,
    aiGenerated: updated.ai_generated, aiDetected: updated.ai_detected === true });
});

// ==================== DELETE /v1/forum/posts/:id ====================
// 软删除;首帖禁单删(删主题走 DELETE /forum/threads/:id);删后重算主题末帖缓存。
forumRoutes.delete('/forum/posts/:id', async (c) => {
  noStore(c);
  checkRateLimit(getIp(c));
  const authUser = await requireAuth(c);
  const denial = await forumWriteDenial(c, authUser);
  if (denial) return denial;
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Invalid post id' }, 400);

  return withPostWrite(id, async query => {
    const posts = await query<{ author_id: string; is_deleted: boolean; thread_id: string; is_locked: boolean; thread_deleted: boolean }>(
      `SELECT p.author_id, p.is_deleted, p.thread_id, t.is_locked, t.is_deleted AS thread_deleted
       FROM forum_posts p JOIN forum_threads t ON t.id = p.thread_id WHERE p.id = ?`,
      [id],
    );
    if (posts.length === 0 || posts[0].is_deleted || posts[0].thread_deleted) {
      return c.json({ error: 'Post not found' }, 404);
    }
    if (!isAdmin(authUser)) {
      if (posts[0].author_id !== authUser.wcaId) return c.json({ error: 'Cannot delete others post' }, 403);
      if (posts[0].is_locked) return c.json({ error: 'Thread is locked' }, 403);
    }
    const threadId = Number(posts[0].thread_id);
    const first = await query<{ min: string }>(
      'SELECT MIN(id) AS min FROM forum_posts WHERE thread_id = ?', [threadId],
    );
    if (Number(first[0].min) === id) return c.json({ error: 'Delete the thread instead' }, 400);

    // 条件删除防双删竞态:两个并发 DELETE 只有一个真正翻位,第二个 404
    const flipped = await query<{ thread_id: string }>(
      'UPDATE forum_posts SET is_deleted = TRUE WHERE id = ? AND NOT is_deleted RETURNING thread_id', [id],
    );
    if (flipped.length === 0) return c.json({ error: 'Post not found' }, 404);
    // 单条语句重算 reply_count + 末帖缓存(被删的可能正是末帖;首帖不可删,可见帖 ≥1)。
    // 计数/末帖只认已过审帖——待审帖从未进过缓存,删它不该动缓存。
    await refreshThreadPosts(query, threadId);
    return c.json({ ok: true });
  });
});

// ==================== DELETE /v1/forum/threads/:id ====================
forumRoutes.delete('/forum/threads/:id', async (c) => {
  noStore(c);
  checkRateLimit(getIp(c));
  const authUser = await requireAuth(c);
  const denial = await forumWriteDenial(c, authUser);
  if (denial) return denial;
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Invalid thread id' }, 400);

  return withThreadWrite(id, async query => {
    const threads = await query<{ author_id: string; is_deleted: boolean; is_locked: boolean }>(
      'SELECT author_id, is_deleted, is_locked FROM forum_threads WHERE id = ?', [id],
    );
    if (threads.length === 0 || threads[0].is_deleted) return c.json({ error: 'Thread not found' }, 404);
    if (!isAdmin(authUser)) {
      if (threads[0].author_id !== authUser.wcaId) return c.json({ error: 'Cannot delete others thread' }, 403);
      if (threads[0].is_locked) return c.json({ error: 'Thread is locked' }, 403);
    }
    await query('UPDATE forum_threads SET is_deleted = TRUE WHERE id = ? AND NOT is_deleted', [id]);
    return c.json({ ok: true });
  });
});

// ==================== PATCH /v1/forum/threads/:id ====================
// title:作者或管理员;isPinned / isLocked:仅管理员。
forumRoutes.patch('/forum/threads/:id', async (c) => {
  noStore(c);
  checkRateLimit(getIp(c));
  const authUser = await requireAuth(c);
  const denial = await forumWriteDenial(c, authUser);
  if (denial) return denial;
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Invalid thread id' }, 400);
  const body = await c.req.json<{ title?: string; isPinned?: boolean; isLocked?: boolean; aiGenerated?: boolean }>();
  if (body.aiGenerated !== undefined && typeof body.aiGenerated !== 'boolean') return c.json({ error: 'aiGenerated must be a boolean' }, 400);

  const result = await withThreadWrite(id, async query => {
    const threads = await query<{ author_id: string; is_deleted: boolean; is_locked: boolean; status: ReviewStatus }>(
      'SELECT author_id, is_deleted, is_locked, status FROM forum_threads WHERE id = ?', [id],
    );
    if (threads.length === 0 || threads[0].is_deleted) return c.json({ error: 'Thread not found' }, 404);

    const sets: string[] = [];
    const params: unknown[] = [];
    if (body.aiGenerated !== undefined && threads[0].author_id !== authUser.wcaId) {
      return c.json({ error: 'Only the author can change the AI declaration' }, 403);
    }
    if ((body.title !== undefined || body.aiGenerated !== undefined) && !isAdmin(authUser)) {
      if (threads[0].author_id !== authUser.wcaId) return c.json({ error: 'Cannot edit others thread' }, 403);
      if (threads[0].is_locked) return c.json({ error: 'Thread is locked' }, 403);
    }
    const title = body.title === undefined ? '' : String(body.title).trim();
    if (body.title !== undefined) {
      if (!title) return c.json({ error: 'title is required' }, 400);
      if (title.length > 200) return c.json({ error: 'title exceeds 200 characters' }, 400);
      sets.push('title = ?');
      params.push(title);
    }
    if (body.isPinned !== undefined || body.isLocked !== undefined) {
      if (!isAdmin(authUser)) return c.json({ error: 'Admin access required for pin/lock' }, 403);
      if (body.isPinned !== undefined) { sets.push('is_pinned = ?'); params.push(Boolean(body.isPinned)); }
      if (body.isLocked !== undefined) { sets.push('is_locked = ?'); params.push(Boolean(body.isLocked)); }
    }
    if (body.aiGenerated !== undefined) {
      const changed = await query(
        `UPDATE forum_posts SET ai_generated = ?, edited_at = NOW()
         WHERE id = (SELECT MIN(id) FROM forum_posts WHERE thread_id = ?) AND author_id = ? AND NOT is_deleted RETURNING id`,
        [body.aiGenerated, id, authUser.wcaId],
      );
      if (!changed.length) return c.json({ error: 'Post not found' }, 404);
    } else if (!sets.length) return c.json({ error: 'No valid fields to update' }, 400);
    const pending = !!title && threads[0].status === 'approved' && !isAdmin(authUser) && needsWordReview(title);
    if (pending) {
      sets.push("status = 'pending'", "review_note = NULL");
      await query(`UPDATE forum_posts SET status = 'pending', review_note = NULL
                   WHERE id = (SELECT MIN(id) FROM forum_posts WHERE thread_id = ?)`, [id]);
    }
    if (sets.length) await query(`UPDATE forum_threads SET ${sets.join(', ')} WHERE id = ?`, [...params, id]);
    return { status: pending ? 'pending' : threads[0].status, pendingTitle: pending ? title : null };
  });
  if (result instanceof Response) return result;
  if (result.pendingTitle) await notifyEditReview(authUser, result.pendingTitle, result.pendingTitle);
  return c.json({ ok: true, aiGenerated: body.aiGenerated, status: result.status });
});

// ==================== POST /v1/forum/posts/:id/react ====================
// kind = null 或与现有相同 → 取消;否则 upsert 换 kind。返回该帖最新反应聚合。
forumRoutes.post('/forum/posts/:id/react', async (c) => {
  noStore(c);
  checkRateLimit(getIp(c));
  const authUser = await requireAuth(c);
  const denial = await forumWriteDenial(c, authUser);
  if (denial) return denial;
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Invalid post id' }, 400);
  const body = await c.req.json<{ kind?: string | null }>();
  const kind = body.kind ?? null;
  if (kind !== null && !REACTION_KINDS.includes(kind)) return c.json({ error: 'Invalid reaction kind' }, 400);

  await withPostWrite(id, async query => {
    const posts = await query<{ is_deleted: boolean; thread_deleted: boolean; status: ReviewStatus }>(
      `SELECT p.is_deleted, t.is_deleted AS thread_deleted, p.status
       FROM forum_posts p JOIN forum_threads t ON t.id = p.thread_id WHERE p.id = ?`,
      [id],
    );
    if (posts.length === 0 || posts[0].is_deleted || posts[0].thread_deleted || posts[0].status !== 'approved') {
      throw new HTTPException(404, { message: 'Post not found' });
    }

    const existing = await query<{ kind: string }>(
      'SELECT kind FROM forum_reactions WHERE post_id = ? AND author_id = ?', [id, authUser.wcaId],
    );
    if (kind === null || (existing.length > 0 && existing[0].kind === kind)) {
      await query('DELETE FROM forum_reactions WHERE post_id = ? AND author_id = ?', [id, authUser.wcaId]);
    } else {
      await query(
        `INSERT INTO forum_reactions (post_id, author_id, author_name, kind) VALUES (?, ?, ?, ?)
         ON CONFLICT (post_id, author_id) DO UPDATE SET kind = EXCLUDED.kind, author_name = EXCLUDED.author_name, created_at = NOW()`,
        [id, authUser.wcaId, authUser.name, kind],
      );
    }
  });
  const reactions = await reactionsFor([id]);
  return c.json({ ok: true, reactions: reactions.get(id) ?? [] });
});

// ==================== POST /v1/forum/t/:id/view ====================
// 浏览计数:客户端每次进入主题页触发一次;无鉴权,走独立读桶(不占写配额)。
forumRoutes.post('/forum/t/:id/view', async (c) => {
  noStore(c);
  if (!checkReadRate(getIp(c))) return c.json({ error: 'Too many requests' }, 429);
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Invalid thread id' }, 400);
  await query('UPDATE forum_threads SET view_count = view_count + 1 WHERE id = ? AND NOT is_deleted', [id]);
  return c.json({ ok: true });
});

// ==================== GET /v1/forum/latest ====================
// 全版最新活跃主题(首页「最新回复」块)。
forumRoutes.get('/forum/latest', async (c) => {
  noStore(c);
  const limit = posInt(c.req.query('limit'), 15, 1, 50);
  const rows = await query<ThreadRow>(
    `SELECT ${THREAD_COLS}, f.slug AS forum_slug, f.name_en AS forum_name_en, f.name_zh AS forum_name_zh
     FROM forum_threads t JOIN forum_forums f ON f.id = t.forum_id
     WHERE NOT t.is_deleted AND t.status = 'approved'
     ORDER BY t.last_post_at DESC LIMIT ?`,
    [limit],
  );
  const userIds = await publicUserIdsForOwnerKeys(rows.flatMap((row) => [row.author_id, row.last_post_author_id]));
  return c.json({
    threads: rows.map((r) => ({
      ...threadJson(r, userIds), forumSlug: r.forum_slug, forumNameEn: r.forum_name_en, forumNameZh: r.forum_name_zh,
    })),
  });
});

// ==================== GET /v1/forum/feed ====================
type FeedRow = ThreadRow & { first_post_id: string; first_post_content: string };

async function feedThreadsJson(rows: FeedRow[], viewerKey?: string) {
  const postIds = rows.map(r => Number(r.first_post_id));
  const reactions = await reactionsFor(postIds);
  const videos = await videosForPosts(postIds);
  const authors = await authorProfilesFor(new Map(rows.map(r => [r.author_id, r.author_name])));
  const userIds = await publicUserIdsForOwnerKeys(rows.flatMap(row => [row.author_id, row.last_post_author_id]));
  const myReactions = viewerKey ? await reactionsByAuthor(postIds, viewerKey) : new Map<number, string>();
  return rows.map(r => ({
    ...threadJson(r, userIds),
    forumSlug: r.forum_slug,
    forumNameEn: r.forum_name_en,
    forumNameZh: r.forum_name_zh,
    firstPostId: Number(r.first_post_id),
    excerpt: excerptFromMarkdown(r.first_post_content, 240),
    imageUrls: forumImageUrls(r.first_post_content, 4),
    videos: videos.get(Number(r.first_post_id)) ?? [],
    reactions: reactions.get(Number(r.first_post_id)) ?? [],
    myReaction: myReactions.get(Number(r.first_post_id)) ?? null,
    author: authors[r.author_id],
  }));
}

// Private, viewer-scoped lists. Neither query parameters nor admin status select another owner.
forumRoutes.get('/forum/mine', async (c) => {
  noStore(c);
  const viewer = await requireAuth(c);
  const kind = c.req.query('kind') ?? 'threads';
  if (kind !== 'threads' && kind !== 'replies') return c.json({ error: 'kind must be threads or replies' }, 400);
  const page = posInt(c.req.query('page'), 1, 1, 100000);
  const size = posInt(c.req.query('size'), 20, 1, 50);
  const replies = kind === 'replies';
  const from = `FROM forum_threads t
    JOIN forum_forums f ON f.id = t.forum_id
    JOIN LATERAL (
      SELECT p.id, p.content, p.ai_generated, p.ai_detected, p.status, p.is_deleted FROM forum_posts p
      WHERE p.thread_id = t.id ORDER BY p.id LIMIT 1
    ) fp ON TRUE
    ${replies ? `JOIN LATERAL (
      SELECT p.id, p.ai_generated, p.ai_detected, p.status, p.created_at FROM forum_posts p
      WHERE p.thread_id = t.id AND p.author_id = ? AND p.id <> fp.id AND NOT p.is_deleted
      ORDER BY p.created_at DESC, p.id DESC LIMIT 1
    ) mp ON TRUE` : ''}
    WHERE NOT t.is_deleted AND NOT fp.is_deleted AND ${replies ? "(t.status = 'approved' OR t.author_id = ?) AND (fp.status = 'approved' OR t.author_id = ?)" : 't.author_id = ?'}`;
  const params = replies ? [viewer.wcaId, viewer.wcaId, viewer.wcaId] : [viewer.wcaId];
  const totals = await query<{ n: number }>(`SELECT COUNT(*)::int AS n ${from}`, params);
  const ownPost = replies ? 'mp' : 'fp';
  const rows = await query<FeedRow & { own_post_id: string; own_post_ai_generated: boolean; own_post_ai_detected: boolean; own_post_status: ReviewStatus; own_post_no: number }>(
    `SELECT ${THREAD_BASE}, f.slug AS forum_slug, f.name_en AS forum_name_en, f.name_zh AS forum_name_zh,
      fp.id AS first_post_id, fp.content AS first_post_content, fp.ai_generated, fp.ai_detected,
      ${ownPost}.id AS own_post_id, ${ownPost}.ai_generated AS own_post_ai_generated, ${ownPost}.ai_detected AS own_post_ai_detected, ${ownPost}.status AS own_post_status,
      (SELECT COUNT(*)::int FROM forum_posts p WHERE p.thread_id = t.id AND p.id <= ${ownPost}.id) AS own_post_no
     ${from}
     ORDER BY ${replies ? 'mp.created_at' : 't.created_at'} DESC, t.id DESC LIMIT ? OFFSET ?`,
    [...params, size, (page - 1) * size],
  );
  const threads = await feedThreadsJson(rows, viewer.wcaId);
  const canWrite = !(await forumProfileFor(viewer))?.forumBanned;
  return c.json({
    threads: threads.map((thread, i) => ({
      ...thread,
      personalPost: {
        aiGenerated: rows[i].own_post_ai_generated === true, aiDetected: rows[i].own_post_ai_detected === true,
        id: Number(rows[i].own_post_id), postNo: rows[i].own_post_no, status: rows[i].own_post_status,
        canManage: canWrite && (isAdmin(viewer) || !rows[i].is_locked),
      },
    })),
    total: totals[0]?.n ?? 0, page, size, kind,
  });
});

// Reddit/X 式阅读流:仍以主题首帖为内容单元,复用回复、反应、审核和版块归属。
forumRoutes.get('/forum/feed', async (c) => {
  noStore(c);
  const rawSort = c.req.query('sort') ?? 'active';
  if (rawSort !== 'active' && rawSort !== 'latest') {
    return c.json({ error: 'sort must be active or latest' }, 400);
  }
  const sort = rawSort as 'active' | 'latest';
  const page = posInt(c.req.query('page'), 1, 1, 100000);
  const size = posInt(c.req.query('size'), 20, 1, 50);
  const orderBy = sort === 'latest' ? 't.created_at DESC' : 't.last_post_at DESC';
  const forumSlug = (c.req.query('forum') ?? '').trim();
  const filterParams = forumSlug ? [forumSlug] : [];
  const where = `NOT t.is_deleted AND t.status = 'approved'${forumSlug ? ' AND t.forum_id = (SELECT id FROM forum_forums WHERE slug = ?)' : ''}`;

  const totals = await query<{ n: number }>(
    `SELECT COUNT(*)::int AS n FROM forum_threads t
     WHERE ${where} AND EXISTS (
       SELECT 1 FROM forum_posts p
       WHERE p.id = (SELECT MIN(id) FROM forum_posts WHERE thread_id = t.id)
         AND NOT p.is_deleted AND p.status = 'approved'
     )`,
    filterParams,
  );
  const rows = await query<ThreadRow & { first_post_id: string; first_post_content: string }>(
    `SELECT ${THREAD_BASE}, f.slug AS forum_slug, f.name_en AS forum_name_en, f.name_zh AS forum_name_zh,
            fp.id AS first_post_id, fp.content AS first_post_content, fp.ai_generated, fp.ai_detected
     FROM forum_threads t
     JOIN forum_forums f ON f.id = t.forum_id
     JOIN LATERAL (
       SELECT p.id, p.content, p.ai_generated, p.ai_detected, p.is_deleted, p.status FROM forum_posts p
       WHERE p.thread_id = t.id ORDER BY p.id LIMIT 1
     ) fp ON NOT fp.is_deleted AND fp.status = 'approved'
     WHERE ${where}
     ORDER BY ${orderBy}, t.id DESC LIMIT ? OFFSET ?`,
    [...filterParams, size, (page - 1) * size],
  );
  const viewer = await authenticateUser(c.req.header('Authorization')).catch(() => null);

  return c.json({
    threads: await feedThreadsJson(rows, viewer?.wcaId),
    total: totals[0]?.n ?? 0,
    page,
    size,
    sort,
  });
});

// ==================== GET /v1/forum/search ====================
// 标题 + 帖子正文 ILIKE;命中正文时带 ~120 字符摘录。
forumRoutes.get('/forum/search', async (c) => {
  noStore(c);
  if (!checkReadRate(getIp(c))) return c.json({ error: 'Too many requests' }, 429);
  const q = (c.req.query('q') ?? '').trim();
  const page = posInt(c.req.query('page'), 1, 1, 100000);
  const size = posInt(c.req.query('size'), 25, 1, 100);
  if (q.length < 2) return c.json({ threads: [], total: 0, page, size });
  const pattern = '%' + escapeLike(q) + '%';

  const where = `NOT t.is_deleted AND t.status = 'approved' AND (t.title ILIKE ? ESCAPE '\\' OR EXISTS (
    SELECT 1 FROM forum_posts p WHERE p.thread_id = t.id AND NOT p.is_deleted AND p.status = 'approved'
      AND p.content ILIKE ? ESCAPE '\\'))`;
  const rows = await query<ThreadRow>(
    `SELECT ${THREAD_COLS}, f.slug AS forum_slug, f.name_en AS forum_name_en, f.name_zh AS forum_name_zh,
            sp.content AS snippet_content, sp.ai_generated AS snippet_ai_generated, sp.ai_detected AS snippet_ai_detected
     FROM forum_threads t
     JOIN forum_forums f ON f.id = t.forum_id
     LEFT JOIN LATERAL (
       SELECT p.content, p.ai_generated, p.ai_detected FROM forum_posts p
       WHERE p.thread_id = t.id AND NOT p.is_deleted AND p.status = 'approved'
         AND p.content ILIKE ? ESCAPE '\\'
       ORDER BY p.id LIMIT 1
     ) sp ON TRUE
     WHERE ${where}
     ORDER BY t.last_post_at DESC LIMIT ? OFFSET ?`,
    [pattern, pattern, pattern, size, (page - 1) * size],
  );
  const totals = await query<{ n: number }>(
    `SELECT COUNT(*)::int AS n FROM forum_threads t WHERE ${where}`,
    [pattern, pattern],
  );
  const userIds = await publicUserIdsForOwnerKeys(rows.flatMap((row) => [row.author_id, row.last_post_author_id]));

  const lowered = q.toLowerCase();
  return c.json({
    threads: rows.map((r) => {
      let snippet: string | null = null;
      const content = r.snippet_content;
      if (content) {
        const at = content.toLowerCase().indexOf(lowered);
        const start = Math.max(0, (at < 0 ? 0 : at) - 40);
        const slice = content.slice(start, start + 120);
        snippet = (start > 0 ? '…' : '') + slice + (start + 120 < content.length ? '…' : '');
      }
      return {
        ...threadJson(r, userIds), forumSlug: r.forum_slug, forumNameEn: r.forum_name_en, forumNameZh: r.forum_name_zh,
        snippet, snippetAiGenerated: snippet !== null && r.snippet_ai_generated === true,
        snippetAiDetected: snippet !== null && r.snippet_ai_detected === true,
      };
    }),
    total: totals[0].n, page, size,
  });
});

// ==================== POST /v1/forum/posts/:id/report ====================
// 举报帖子:登录用户;一人一帖一条,重复举报更新理由并重新置为待处理;不可举报自己。
forumRoutes.post('/forum/posts/:id/report', async (c) => {
  noStore(c);
  checkRateLimit(getIp(c));
  const authUser = await requireAuth(c);
  const denial = await forumWriteDenial(c, authUser);
  if (denial) return denial;
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Invalid post id' }, 400);
  const body = await c.req.json<{ reason?: string }>();
  const reason = (body.reason ?? '').trim();
  if (!reason) return c.json({ error: 'reason is required' }, 400);
  if (reason.length > 500) return c.json({ error: 'reason exceeds 500 characters' }, 400);

  const posts = await query<{
    author_id: string; is_deleted: boolean; thread_deleted: boolean; status: ReviewStatus;
    thread_id: string; thread_title: string; post_no: number;
  }>(
    `SELECT p.author_id, p.is_deleted, t.is_deleted AS thread_deleted, p.status,
            t.id AS thread_id, t.title AS thread_title,
            (SELECT COUNT(*)::int FROM forum_posts f WHERE f.thread_id = p.thread_id AND f.id <= p.id) AS post_no
     FROM forum_posts p JOIN forum_threads t ON t.id = p.thread_id WHERE p.id = ?`,
    [id],
  );
  // 非公开楼层(待审/驳回)对举报者本就不可见,不受理
  if (posts.length === 0 || posts[0].is_deleted || posts[0].thread_deleted || posts[0].status !== 'approved') {
    return c.json({ error: 'Post not found' }, 404);
  }
  if (posts[0].author_id === authUser.wcaId) return c.json({ error: 'Cannot report your own post' }, 400);

  await query(
    `INSERT INTO forum_reports (post_id, reporter_id, reporter_name, reason) VALUES (?, ?, ?, ?)
     ON CONFLICT (post_id, reporter_id)
     DO UPDATE SET reason = EXCLUDED.reason, created_at = NOW(), resolved_at = NULL`,
    [id, authUser.wcaId, authUser.name, reason],
  );

  // 举报 → 管理员。没人盯的举报等于没举报,所以这条必须推,不能只躺在 /forum/reports 列表里。
  await notifyBestEffort({
    recipients: adminRecipients(),
    kind: 'forum_report',
    actorKey: authUser.wcaId,
    actorName: authUser.name,
    title: posts[0].thread_title,
    excerpt: reason,
    link: `/forum/t/${Number(posts[0].thread_id)}${forumPostAnchor(id, posts[0].post_no)}`,
  });
  return c.json({ ok: true });
});

// ==================== GET /v1/forum/reports ====================
// 管理员:举报列表,默认只看待处理,?all=1 含已处理。
forumRoutes.get('/forum/reports', async (c) => {
  noStore(c);
  const authUser = await requireAuth(c);
  if (!isAdmin(authUser)) return c.json({ error: 'Admin access required' }, 403);
  const all = c.req.query('all') === '1';
  const rows = await query<{
    id: string; post_id: string; reporter_id: string; reporter_name: string; reason: string;
    created_at: Date; resolved_at: Date | null;
    thread_id: string; thread_title: string; post_no: number; post_author_id: string; post_author_name: string; content: string; ai_generated: boolean; ai_detected: boolean;
  }>(
    `SELECT r.id, r.post_id, r.reporter_id, r.reporter_name, r.reason, r.created_at, r.resolved_at,
            (SELECT COUNT(*)::int FROM forum_posts f WHERE f.thread_id = p.thread_id AND f.id <= p.id) AS post_no,
            p.thread_id, t.title AS thread_title, p.author_id AS post_author_id, p.author_name AS post_author_name, p.content, p.ai_generated, p.ai_detected
     FROM forum_reports r
     JOIN forum_posts p ON p.id = r.post_id
     JOIN forum_threads t ON t.id = p.thread_id
     ${all ? '' : 'WHERE r.resolved_at IS NULL'}
     ORDER BY r.created_at DESC LIMIT 200`,
  );
  const userIds = await publicUserIdsForOwnerKeys(rows.flatMap((r) => [r.reporter_id, r.post_author_id]));
  return c.json({
    reports: rows.map((r) => ({
      id: Number(r.id), postId: Number(r.post_id), postNo: r.post_no, threadId: Number(r.thread_id),
      threadTitle: r.thread_title, postAuthorId: r.post_author_id, postAuthorName: r.post_author_name,
      postAuthorUserId: userIds.get(r.post_author_id) ?? null,
      excerpt: r.content.slice(0, 200), aiGenerated: r.ai_generated === true, aiDetected: r.ai_detected === true,
      reporterId: r.reporter_id, reporterName: r.reporter_name,
      reporterUserId: userIds.get(r.reporter_id) ?? null,
      reason: r.reason,
      createdAt: r.created_at, resolvedAt: r.resolved_at,
    })),
  });
});

// ==================== POST /v1/forum/reports/:id/resolve ====================
forumRoutes.post('/forum/reports/:id/resolve', async (c) => {
  noStore(c);
  checkRateLimit(getIp(c));
  const authUser = await requireAuth(c);
  if (!isAdmin(authUser)) return c.json({ error: 'Admin access required' }, 403);
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Invalid report id' }, 400);
  await query('UPDATE forum_reports SET resolved_at = NOW() WHERE id = ?', [id]);
  return c.json({ ok: true });
});

// ==================== GET /v1/forum/review ====================
// 管理员:待审核队列(待审主题 + 待审回帖混排,先来先审)。
forumRoutes.get('/forum/review', async (c) => {
  noStore(c);
  const authUser = await requireAuth(c);
  if (!isAdmin(authUser)) return c.json({ error: 'Admin access required' }, 403);

  const threads = await query<{
    id: string; post_id: string; title: string; author_id: string; author_name: string; created_at: Date;
    content: string; ai_generated: boolean; ai_detected: boolean; forum_name_en: string; forum_name_zh: string;
  }>(
    `SELECT t.id, p.id AS post_id, t.title, t.author_id, t.author_name, t.created_at, p.content, p.ai_generated, p.ai_detected,
            f.name_en AS forum_name_en, f.name_zh AS forum_name_zh
     FROM forum_threads t
     JOIN forum_forums f ON f.id = t.forum_id
     JOIN LATERAL (SELECT id, content, ai_generated, ai_detected FROM forum_posts WHERE thread_id = t.id ORDER BY id LIMIT 1) p ON TRUE
     WHERE t.status = 'pending' AND NOT t.is_deleted
     ORDER BY t.created_at LIMIT 100`,
  );
  // 待审回帖只列「所在主题已公开」的——待审主题下不开放回帖,驳回/删除的主题连带失效
  const posts = await query<{
    id: string; thread_id: string; thread_title: string;
    author_id: string; author_name: string; created_at: Date; content: string; ai_generated: boolean; ai_detected: boolean;
  }>(
    `SELECT p.id, p.thread_id, t.title AS thread_title,
            p.author_id, p.author_name, p.created_at, p.content, p.ai_generated, p.ai_detected
     FROM forum_posts p JOIN forum_threads t ON t.id = p.thread_id
     WHERE p.status = 'pending' AND NOT p.is_deleted
       AND t.status = 'approved' AND NOT t.is_deleted
     ORDER BY p.created_at LIMIT 100`,
  );
  const videos = await videosForPosts([
    ...threads.map(r => Number(r.post_id)),
    ...posts.map(r => Number(r.id)),
  ]);
  const userIds = await publicUserIdsForOwnerKeys([
    ...threads.map((r) => r.author_id),
    ...posts.map((r) => r.author_id),
  ]);

  const items = [
    ...threads.map((r) => ({
      videos: videos.get(Number(r.post_id)) ?? [],
      type: 'thread' as const, id: Number(r.id), threadId: Number(r.id),
      threadTitle: r.title, forumNameEn: r.forum_name_en, forumNameZh: r.forum_name_zh,
      authorId: r.author_id, authorName: r.author_name, authorUserId: userIds.get(r.author_id) ?? null,
      content: r.content, aiGenerated: r.ai_generated === true, aiDetected: r.ai_detected === true, createdAt: r.created_at,
    })),
    ...posts.map((r) => ({
      videos: videos.get(Number(r.id)) ?? [],
      type: 'post' as const, id: Number(r.id), threadId: Number(r.thread_id),
      threadTitle: r.thread_title, forumNameEn: null, forumNameZh: null,
      authorId: r.author_id, authorName: r.author_name, authorUserId: userIds.get(r.author_id) ?? null,
      content: r.content, aiGenerated: r.ai_generated === true, aiDetected: r.ai_detected === true, createdAt: r.created_at,
    })),
  ].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  return c.json({ items });
});

// ==================== POST /v1/forum/review/:type/:id/:action ====================
// 管理员审核:type = thread|post,action = approve|reject(reject 可带 reason,回执给作者)。
// 条件 UPDATE 只翻 pending 行:双击/两窗并发只有一次生效,第二次 404。
forumRoutes.post('/forum/review/:type/:id/:action', async (c) => {
  noStore(c);
  checkRateLimit(getIp(c));
  const authUser = await requireAuth(c);
  if (!isAdmin(authUser)) return c.json({ error: 'Admin access required' }, 403);
  const type = c.req.param('type');
  const action = c.req.param('action');
  const id = Number(c.req.param('id'));
  if (type !== 'thread' && type !== 'post') return c.json({ error: 'Invalid review type' }, 400);
  if (action !== 'approve' && action !== 'reject') return c.json({ error: 'Invalid review action' }, 400);
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Invalid id' }, 400);
  const body = action === 'reject'
    ? await c.req.json<{ reason?: string }>().catch(() => ({} as { reason?: string }))
    : {};
  const reason = (body.reason ?? '').trim().slice(0, 500);
  const newStatus = action === 'approve' ? 'approved' : 'rejected';

  if (type === 'thread') {
    const flipped = await withThreadWrite(id, async query => {
      const changed = await query<{ author_id: string; author_name: string; title: string }>(
        `UPDATE forum_threads SET status = ?, review_note = ?
         WHERE id = ? AND status = 'pending' AND NOT is_deleted RETURNING author_id, author_name, title`,
        [newStatus, action === 'reject' ? reason || null : null, id],
      );
      if (changed.length === 0) return null;
      // Only the first post belongs to this decision. Replies have independent reviews.
      await query(
        `UPDATE forum_posts SET status = ? WHERE id = (SELECT MIN(id) FROM forum_posts WHERE thread_id = ?) AND status = 'pending'`,
        [newStatus, id],
      );
      await refreshThreadPosts(query, id);
      const [first] = await query<{ content: string; ai_generated: boolean; ai_detected: boolean }>(
        'SELECT content, ai_generated, ai_detected FROM forum_posts WHERE thread_id = ? ORDER BY id LIMIT 1', [id],
      );
      return { ...changed[0], content: first?.content ?? '', aiGenerated: first?.ai_generated, aiDetected: first?.ai_detected };
    });
    if (!flipped) return c.json({ error: 'Not pending' }, 404);
    await notifyBestEffort({
      recipients: [flipped.author_id],
      kind: action === 'approve' ? 'forum_approved' : 'forum_rejected',
      actorKey: authUser.wcaId,
      actorName: authUser.name,
      title: flipped.title,
      excerpt: action === 'reject' && reason ? reason : forumExcerpt(flipped.title, flipped.aiGenerated, flipped.aiDetected),
      link: `/forum/t/${id}`,
    });
    if (action === 'approve') {
      await notifyMentions({
        content: flipped.content,
        actorKey: flipped.author_id,
        actorName: flipped.author_name,
        title: flipped.title,
        excerpt: forumExcerpt(flipped.content || flipped.title, flipped.aiGenerated, flipped.aiDetected),
        link: `/forum/t/${id}`,
      });
    }
    return c.json({ ok: true });
  }

  // type === 'post'
  const result = await withPostWrite(id, async (query, threadId) => {
    const threads = await query<{ title: string; author_id: string; is_deleted: boolean; post_no: number }>(
      `SELECT title, author_id, is_deleted,
              (SELECT COUNT(*)::int FROM forum_posts WHERE thread_id = ? AND id <= ?) AS post_no
       FROM forum_threads WHERE id = ? AND status = 'approved'`, [threadId, id, threadId],
    );
    if (!threads.length || threads[0].is_deleted) throw new HTTPException(404, { message: 'Thread not found' });
    const flipped = await query<{ thread_id: string; author_id: string; author_name: string; content: string; ai_generated: boolean; ai_detected: boolean }>(
      `UPDATE forum_posts SET status = ?, review_note = ?
       WHERE id = ? AND status = 'pending' AND NOT is_deleted RETURNING thread_id, author_id, author_name, content, ai_generated, ai_detected`,
      [newStatus, action === 'reject' ? reason || null : null, id],
    );
    if (!flipped.length) return null;
    if (action === 'approve') await refreshThreadPosts(query, threadId);
    return { post: flipped[0], thread: threads[0], threadId };
  });
  if (!result) return c.json({ error: 'Not pending' }, 404);
  const { post, thread, threadId } = result;
  const link = `/forum/t/${threadId}${forumPostAnchor(id, thread.post_no)}`;

  if (action === 'approve') {
    const approvedExcerpt = forumExcerpt(post.content, post.ai_generated, post.ai_detected);
    // 补发原本在发帖时压下的「回复了你的主题」(actor 是发帖人,不是管理员)
    await notifyBestEffort({
      recipients: [thread.author_id],
      kind: 'forum_reply',
      actorKey: post.author_id,
      actorName: post.author_name,
      title: thread.title,
      excerpt: approvedExcerpt,
      link,
    });
    await notifyMentions({
      content: post.content,
      actorKey: post.author_id,
      actorName: post.author_name,
      title: thread.title,
      excerpt: approvedExcerpt,
      link,
      exclude: [thread.author_id],
    });
  }
  await notifyBestEffort({
    recipients: [post.author_id],
    kind: action === 'approve' ? 'forum_approved' : 'forum_rejected',
    actorKey: authUser.wcaId,
    actorName: authUser.name,
    title: thread.title,
    excerpt: action === 'reject' && reason ? reason : forumExcerpt(post.content, post.ai_generated, post.ai_detected),
    link,
  });
  return c.json({ ok: true });
});
