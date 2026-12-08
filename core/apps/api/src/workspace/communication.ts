import { rasterImageMime } from '../utils/raster_image.js';
import { z } from 'zod';
import type { QueryRunner } from '../db/connection.js';

const idSchema = z.string().uuid();
const kindSchema = z.enum(['text', 'help', 'goal', 'announcement']);
const feedKindSchema = z.enum(['text', 'help', 'goal', 'feedback', 'announcement', 'update']);
const linkSchema = z.string().trim().max(2000).refine(value => {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
});
export const messageImages = z.array(z.string().max(7 * 1024 * 1024).refine(source => {
  const comma = source.indexOf(',');
  const mime = source.slice(0, comma);
  if (!['data:image/webp;base64', 'data:image/jpeg;base64', 'data:image/png;base64'].includes(mime)) return false;
  const encoded = source.slice(comma + 1);
  const bytes = Buffer.from(encoded, 'base64');
  return bytes.toString('base64') === encoded && mime === `data:${rasterImageMime(bytes)};base64`;
})).max(9).default([]);
const postInput = z.object({
  id: idSchema,
  kind: kindSchema,
  title: z.string().trim().max(120).default(''),
  images: messageImages,
  body: z.string().trim().max(5000),
  link: linkSchema.default(''),
}).refine(post => {
  if (post.kind === 'goal') return !!post.body && !post.title && !post.link && !post.images.length;
  if (!post.body && !post.images.length) return false;
  return post.kind === 'text' ? !post.title && !post.link : !!post.title;
});
const replyInput = z.object({
  id: idSchema,
  postId: idSchema,
  images: messageImages,
  body: z.string().trim().max(2000),
}).refine(reply => reply.body || reply.images.length);
const resolutionInput = z.object({ id: idSchema, resolved: z.boolean() });
const pinInput = z.object({ id: idSchema, pinned: z.boolean() });
const pageSchema = z.coerce.number().int().min(1).max(10000);

export const reportPostId = (value: unknown) => typeof value === 'string' && value.startsWith('report:') ? value.slice(7) : null;

type Post = Omit<z.infer<typeof postInput>, 'kind'> & {
  kind: z.infer<typeof feedKindSchema>;
  memberId: number;
  name: string;
  resolved: boolean;
  pinned: boolean;
  createdAt: string;
};
type Options = {
  memberId: number;
  administrator: boolean;
  memberSource: string;
  now: () => number;
  audit: (action: string, target: string) => Promise<void>;
  fail: (message: string, status: number) => never;
};

export function communicationService(query: QueryRunner, { memberId, administrator, memberSource, now, audit, fail }: Options) {
  const avatar = 'u.avatar_url AS avatar,u.avatar_source AS "avatarSource",u.avatar_preset AS "avatarPreset"';
  const posts = `SELECT p.id::text,p.member_id AS "memberId",m.name,${avatar},p.kind,p.title,p.body,p.link,p.xmin::text AS revision,p.image_count AS "imageCount",
    NULL::text AS "workDate",NULL::integer AS "startHour",NULL::integer AS "endHour",p.resolved,
    p.pinned_at IS NOT NULL AS pinned,p.created_at AS "createdAt"
    FROM workspace_posts p JOIN ${memberSource} m ON m.id=p.member_id LEFT JOIN app_users u ON u.id=m.user_id`;
  const reports = `SELECT 'report:' || r.id::text AS id,r.member_id AS "memberId",m.name,${avatar},
    'update'::text AS kind,''::text AS title,r.payload->>'progress' AS body,r.payload->>'resultUrl' AS link,r.version::text AS revision,0 AS "imageCount",
    r.work_date::text AS "workDate",(r.payload->>'startHour')::integer AS "startHour",
    (r.payload->>'endHour')::integer AS "endHour",FALSE AS resolved,FALSE AS pinned,r.updated_at::bigint * 1000 AS "createdAt"
    FROM workspace_reports r JOIN ${memberSource} m ON m.id=r.member_id LEFT JOIN app_users u ON u.id=m.user_id
    WHERE r.status='submitted' AND r.visibility='company'`;

  function missingPost(): never {
    return fail('这条信息不存在 / This post is unavailable', 404);
  }

  function conflict(): never {
    return fail('这条信息有冲突，请刷新后重试 / This change conflicts with an existing post. Refresh and try again.', 409);
  }

  return {
    async list(search: URLSearchParams) {
      const page = pageSchema.parse(search.get('page') ?? 1);
      const kind = feedKindSchema.optional().parse(search.get('kind') ?? undefined);
      const rows = await query<Post & { replyCount: number }>(`
        SELECT entry.*, CASE WHEN entry.kind='update'
          THEN (SELECT count(*)::integer FROM workspace_comments c WHERE c.report_id=substring(entry.id from 8)::uuid)
          ELSE (SELECT count(*)::integer FROM workspace_post_replies r WHERE r.post_id=entry.id::uuid)
          END AS "replyCount"
        FROM (SELECT * FROM (${posts} UNION ALL ${reports}) items WHERE (?::text IS NULL OR items.kind=?)
          ORDER BY "createdAt" DESC,id DESC LIMIT 21 OFFSET ?) entry
        ORDER BY entry."createdAt" DESC,entry.id DESC`, [kind ?? null, kind ?? null, (page - 1) * 20]);
      const pinned = await query<{ id: string; title: string }>(`SELECT id,title FROM workspace_posts
        WHERE pinned_at IS NOT NULL ORDER BY pinned_at DESC,id DESC`);
      return { posts: rows.slice(0, 20), hasMore: rows.length > 20, pinned };
    },
    async image(search: URLSearchParams) {
      const id = idSchema.parse(search.get('id'));
      const index = z.coerce.number().int().min(0).max(8).parse(search.get('index') ?? 0);
      const source = z.enum(['post', 'reply', 'comment']).parse(search.get('source'));
      const from = source === 'post' ? 'workspace_posts m' : source === 'reply' ? 'workspace_post_replies m'
        : "workspace_comments m JOIN workspace_reports r ON r.id=m.report_id AND r.visibility='company' AND r.status='submitted'";
      const [row] = await query<{src: string | null}>(`SELECT m.images->>?::integer AS src FROM ${from} WHERE m.id=?`, [index, id]);
      if (!row?.src) return missingPost();
      return row;
    },
    async detail(search: URLSearchParams) {
      const rawId = search.get('id');
      const reportId = reportPostId(rawId);
      if (reportId !== null) {
        const id = idSchema.parse(reportId);
        const [post] = await query<Post>(`${reports} AND r.id=?`, [id]);
        if (!post) missingPost();
        const replies = await query(`
          SELECT c.id,COALESCE(NULLIF(a.display_name,''),m.name,c.name) AS name,
            u.avatar_url AS avatar,u.avatar_source AS "avatarSource",u.avatar_preset AS "avatarPreset",
            c.body,c.image_count AS "imageCount",c.created_at::bigint * 1000 AS "createdAt"
          FROM workspace_comments c LEFT JOIN app_users a ON c.actor='admin:' || a.id::text
          LEFT JOIN ${memberSource} m ON c.actor='staff:' || m.id::text
          LEFT JOIN app_users u ON u.id=COALESCE(a.id,m.user_id)
          WHERE c.report_id=? ORDER BY c.created_at,c.id`, [id]);
        return { post, replies, canResolve: false };
      }
      const id = idSchema.parse(rawId);
      const [post] = await query<Post>(`${posts} WHERE p.id=?`, [id]);
      if (!post) missingPost();
      const replies = await query(`
        SELECT r.id,r.member_id AS "memberId",m.name,${avatar},r.body,r.image_count AS "imageCount",r.created_at::text AS "createdAt"
        FROM workspace_post_replies r JOIN ${memberSource} m ON m.id=r.member_id
        LEFT JOIN app_users u ON u.id=m.user_id
        WHERE r.post_id=? ORDER BY r.created_at,r.id`, [id]);
      return { post, replies, canResolve: post.kind === 'help' && (post.memberId === memberId || administrator) };
    },
    async publish(input: unknown) {
      const data = postInput.parse(input);
      if (data.kind === 'announcement' && !administrator) {
        return fail('仅管理员可发布公告 / Only administrators can post announcements', 403);
      }
      const [created] = await query(`INSERT INTO workspace_posts(id,member_id,kind,title,body,link,images,created_at)
        VALUES (?,?,?,?,?,?,?::jsonb,?) ON CONFLICT(id) DO NOTHING RETURNING id`,
        [data.id, memberId, data.kind, data.title, data.body, data.link, data.images, now()]);
      if (created) await audit('post.publish', data.id);
      else {
        const [matching] = await query(`SELECT id FROM workspace_posts
          WHERE id=? AND member_id=? AND kind=? AND title=? AND body=? AND link=? AND images=?::jsonb`,
          [data.id, memberId, data.kind, data.title, data.body, data.link, data.images]);
        if (!matching) conflict();
      }
      return { id: data.id };
    },
    async editDraft(search: URLSearchParams) {
      const [draft] = await query(`SELECT id,kind,title,body,link,images,xmin::text AS revision FROM workspace_posts
        WHERE id=? AND member_id=? AND kind IN ('goal','help','announcement')`, [idSchema.parse(search.get('id')), memberId]);
      return draft ?? missingPost();
    },
    async edit(input: unknown) {
      const data = postInput.parse(input);
      const { revision } = z.object({ revision: z.string().regex(/^\d+$/) }).parse(input);
      if (data.kind === 'text') return missingPost();
      const [original] = await query<{ revision: string }>(
        'SELECT xmin::text AS revision FROM workspace_posts WHERE id=? AND member_id=? AND kind=? FOR UPDATE',
        [data.id, memberId, data.kind]);
      if (!original) return missingPost();
      if (original.revision !== revision) return conflict();
      await query('UPDATE workspace_posts SET title=?,body=?,link=?,images=?::jsonb WHERE id=?',
        [data.title, data.body, data.link, data.images, data.id]);
      await audit('post.edit', data.id);
      const [post] = await query<Post>(`${posts} WHERE p.id=?`, [data.id]);
      return post;
    },
    async reply(input: unknown) {
      const data = replyInput.parse(input);
      const [post] = await query('SELECT id FROM workspace_posts WHERE id=?', [data.postId]);
      if (!post) missingPost();
      const [created] = await query(`INSERT INTO workspace_post_replies(id,post_id,member_id,body,images,created_at)
        VALUES (?,?,?,?,?::jsonb,?) ON CONFLICT(id) DO NOTHING RETURNING id`,
        [data.id, data.postId, memberId, data.body, data.images, now()]);
      if (created) await audit('post.reply', data.id);
      else {
        const [matching] = await query(`SELECT id FROM workspace_post_replies WHERE id=? AND post_id=? AND member_id=? AND body=? AND images=?::jsonb`,
          [data.id, data.postId, memberId, data.body, data.images]);
        if (!matching) conflict();
      }
      return { id: data.id };
    },
    async setResolution(input: unknown) {
      const { id, resolved } = resolutionInput.parse(input);
      const [post] = await query<Pick<Post, 'kind' | 'memberId' | 'resolved'>>(
        'SELECT kind,member_id AS "memberId",resolved FROM workspace_posts WHERE id=?', [id]);
      if (!post || post.kind !== 'help') missingPost();
      if (post.memberId !== memberId && !administrator) {
        return fail('仅发布者或管理员可更新协助状态 / Only the author or an administrator can change the status', 403);
      }
      if (post.resolved !== resolved) {
        await query('UPDATE workspace_posts SET resolved=? WHERE id=?', [resolved, id]);
        await audit(resolved ? 'post.resolve' : 'post.reopen', id);
      }
      return { id, resolved };
    },
    async setPin(input: unknown) {
      if (!administrator) {
        return fail('仅管理员可置顶或取消置顶公告 / Only administrators can pin or unpin announcements', 403);
      }
      const { id, pinned } = pinInput.parse(input);
      const [post] = await query<{ pinned: boolean }>(
        "SELECT pinned_at IS NOT NULL AS pinned FROM workspace_posts WHERE id=? AND kind='announcement' FOR UPDATE", [id]);
      if (!post) missingPost();
      if (post.pinned !== pinned) {
        await query('UPDATE workspace_posts SET pinned_at=? WHERE id=?', [pinned ? now() : null, id]);
        await audit(pinned ? 'post.pin' : 'post.unpin', id);
      }
      return { id, pinned };
    },
  };
}
