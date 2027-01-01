/**
 * Recon 核心 CRUD 路由（阶段 1-4）
 * 端点：list, get, add, update, delete, checkDuplicate, searchSolvers,
 *       comments CRUD, edits, history, wca-attempts, bili-cover, user-stats,
 *       list-persons
 * NOTE: 迁移自 PHP recon/api/index.php → Hono
 */
import { reconAttemptKey, uniqueRecons } from '@cuberoot/shared/recon-identity';
import { pageReferences, reconConflict } from '../utils/recon_attempt.js';
import { Hono, type Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { getIp } from '../utils/analytics_helpers.js';
import { query, withTransaction } from '../db/connection.js';
import {
  rowToJson, jsonToRow, reconOverlayKeys, validateRow, assertReconWriteText, normalizeReconCompetitionCountry,
  requireAuth, requireAdmin, optionalAuth, checkRateLimit, type WcaUser,
  visibilityDiscoverFilter, visibilityOwnerFilter,
  buildInsert, buildUpdate, buildSameScrambleQuery,
} from '../utils/recon_helpers.js';
import {
  checkReconRowCompletion,
  hasUnsolvedReason,
  normalizeReconScrambleRow,
  normalizeReconSolutionRow,
} from '../utils/recon_completion.js';
import { fetchCubingAttempts } from '../utils/cubing_proxy.js';
import { wcaIdToCubingSlug, nameToCubingSlug } from '@cuberoot/shared/cubing-slug';
import { matchingAlgHtml } from '@cuberoot/shared/alg-html';
import { EMPTY_RECON_SOLUTION_STATS, normalizeReconSolution } from '@cuberoot/shared/recon-completion';
import { reconLocation } from '@cuberoot/shared/comp-localize';
import { notify, adminRecipients } from '../utils/notify.js';
import {
  receiveVideoUpload,
  storedVideoResponse,
  VideoUploadError,
  VIDEO_EXT,
} from '../utils/video_upload.js';
import { hasActiveMembership } from '../utils/membership.js';
import { publicUserIdsForOwnerKeys } from '../utils/account.js';
import { revalidateReconPages } from '../utils/recon_revalidate.js';

export const reconRoutes = new Hono();

const RECON_VIDEO_MAX_BYTES = 200 * 1024 * 1024;
const RECON_VIDEO_DAILY_BYTES = 1024 * 1024 * 1024;
const RECON_VIDEO_DAILY_COUNT = 12;
// Production deploys replace dist/, not this sibling directory, so uploads survive releases.
const RECON_VIDEO_DIR = process.env.RECON_VIDEO_DIR || path.join(process.cwd(), '.recon-videos');

async function reconRowsToJson(rows: Record<string, unknown>[]): Promise<Record<string, unknown>[]> {
  const results = rows.map(rowToJson);
  const ownerKeys = results.flatMap((result) => {
    const alternatives = Array.isArray(result.alternatives) ? result.alternatives : [];
    return [
      typeof result.addedById === 'string' ? result.addedById : null,
      ...alternatives.map((alternative) => (
        alternative && typeof alternative === 'object' && typeof alternative.addedById === 'string'
          ? alternative.addedById
          : null
      )),
    ];
  });
  const userIds = await publicUserIdsForOwnerKeys(ownerKeys);
  for (const result of results) {
    if (typeof result.addedById === 'string') {
      result.addedByUserId = userIds.get(result.addedById) ?? null;
    }
    if (Array.isArray(result.alternatives)) {
      result.alternatives = result.alternatives.map((alternative) => {
        if (!alternative || typeof alternative !== 'object') return alternative;
        const ownerKey = typeof alternative.addedById === 'string' ? alternative.addedById : '';
        return { ...alternative, addedByUserId: userIds.get(ownerKey) ?? null };
      });
    }
  }
  return uniqueRecons(results);
}

interface ReconVideoRow {
  mime: string;
  storage_key: string;
  size_bytes: number | string;
}

async function serveReconVideo(c: Context, headOnly: boolean): Promise<Response> {
  const id = Number(c.req.param('id'));
  if (!Number.isSafeInteger(id) || id <= 0) return c.json({ error: 'Not found' }, 404);

  const rows = await query<ReconVideoRow>(
    'SELECT mime, storage_key, size_bytes FROM recon_videos WHERE id = ?',
    [id],
  );
  if (!rows.length) return c.json({ error: 'Not found' }, 404);

  const row = rows[0];
  if (path.basename(row.storage_key) !== row.storage_key) return c.json({ error: 'Not found' }, 404);
  const filePath = path.join(RECON_VIDEO_DIR, row.storage_key);
  const stat = await fs.stat(filePath).catch(() => null);
  if (!stat?.isFile()) return c.json({ error: 'Not found' }, 404);

  const size = Number(row.size_bytes);
  if (!Number.isSafeInteger(size) || size <= 0 || stat.size !== size) {
    return c.json({ error: 'Video storage mismatch' }, 500);
  }

  return storedVideoResponse({
    filePath,
    mime: row.mime,
    size,
    rangeHeader: c.req.header('range'),
    headOnly,
  });
}

/** 通知用的 recon 抬头 + 站内链接。id 段即可打开详情页(前端 parseReconId 兼容 slug)。 */
async function reconNotifyMeta(reconId: number): Promise<{ title: string; link: string }> {
  const rows = await query<{ person: string | null; event: string | null; comp: string | null }>(
    'SELECT person, event, comp FROM recons WHERE id = ?', [reconId],
  );
  const r = rows[0];
  const title = [r?.person, r?.event, reconLocation({ comp: r?.comp }, false)].filter(Boolean).join(' ') || `#${reconId}`;
  return { title, link: `/recon/${reconId}` };
}

type ReconAccess = { visibility: string | null; added_by_id: string | null };

function mayAccessRecon(row: ReconAccess, user: WcaUser | null): boolean {
  return row.visibility !== 'private' || !!user && (user.isAdmin || user.wcaId === row.added_by_id);
}

/**
 * 派生读端点(评论 / 编辑历史)的私享鉴权:
 *   父 recon 私享(private)且查看者非添加者本人、非管理员 → 返回 true(调用方应回 403)。
 *   public / unlisted / 不存在 → false(放行)——unlisted 与详情页一致:有链接即可看,含其评论 / 历史。
 * 端点因此按查看者变化,务必配 no-store(否则共享缓存会把私享派生数据泄露给匿名)。
 */
async function privateReconForbidden(c: Context, reconId: string | number): Promise<boolean> {
  const rows = await query<ReconAccess>(
    'SELECT visibility, added_by_id FROM recons WHERE id = ?', [reconId],
  );
  if (rows[0]?.visibility !== 'private') return false;
  return !mayAccessRecon(rows[0], await optionalAuth(c));
}

// ==================== GET /v1/recon/list ====================

// NOTE: 列表页只用以下字段（含搜索匹配 optimal_scramble/oll/pll/note）。
//       之前 SELECT * 把 solution（最大的字段，每条几百字节）等全拉过来，
//       响应 ~800 KB / 590 KB gzip，国内用户加载 10–30s。
//       瘦身后预计减半以上。详情页仍走 GET /v1/recon/:id 拿全字段。
const LIST_COLUMNS = [
  'id', 'official', 'event', 'method', 'date',
  'comp', 'comp_wca_id', 'country',
  'round', 'solve_num',
  'person', 'person_id', 'person_country', 'co_persons',
  'reconer', 'reconer_id',
  'value', 'raw_time', 'average', 'ao_type',
  'regional_single_record', 'regional_average_record', 'regional_aoxr_record',
  'stm', 'tps', 'visibility', 'completion_status', 'record_type', 'pickup_time', 'putdown_time',
  // 列表只带一份有效打乱：最优优先，其次 WCA 真实，最后回退普通打乱。
  // 仍以 optimal_scramble 别名返回，兼容旧客户端，同时避免多带两列大文本。
  "COALESCE(NULLIF(optimal_scramble, ''), NULLIF(wca_scramble, ''), scramble) AS optimal_scramble", 'oll', 'pll', 'note',
  // 卡片视图缩略图用：有视频 → 取 B 站/YouTube 封面（多为空串，几乎不增 gzip）。
  'video_url',
].join(', ');

// 首页「今日复盘」卡片用:列表字段 + wca_scramble(打乱图回退) + created_at(分组用)。
const TODAY_COLUMNS = LIST_COLUMNS + ', wca_scramble, created_at';

// 个人主页用:列表字段 + 添加者(added_by/added_by_id 不在 LIST_COLUMNS,个人页要按添加者角色筛)。
// + video_url/caption 给「复用以前的填写」选择器做视频缩略图 + 标题(个人页忽略多余列)。
const PERSON_COLUMNS = LIST_COLUMNS + ', added_by, added_by_id, video_url, caption';

/** A new solve or a patch that cannot detach existing matches only affects its
 * current public peers. Changing membership or deleting a solve still needs the
 * broad purge to remove links from former peers, including on privacy changes. */
async function refreshReconAndLinks(id: string | number, patch?: Record<string, unknown>) {
  if (patch && ['visibility', 'optimal_scramble', 'wca_scramble', 'scramble'].some(key => key in patch)) {
    return revalidateReconPages(id);
  }
  const match = buildSameScrambleQuery(String(id), 'recons.id');
  let relatedIds: number[] | undefined;
  try {
    const rows = await query<{ id: number }>(match.sql, match.params);
    // Keep the webhook bounded and never send a potentially truncated list.
    if (rows.length <= 64) relatedIds = rows.map(row => Number(row.id));
  } catch {
    // The write already committed. Fall back to the full tag on lookup failure.
  }
  await revalidateReconPages(id, { relatedIds });
}

// Personal saves use the same session and visibility rules as reconstruction reads.
reconRoutes.get('/recon/favorites', async (c) => {
  c.header('Cache-Control', 'private, no-store');
  const user = await requireAuth(c);
  if (!user.uid) return c.json({ error: 'Please sign in again' }, 401);
  const rows = await query<Record<string, unknown>>(
    `SELECT ${TODAY_COLUMNS} FROM recons
     WHERE id IN (SELECT recon_id FROM recon_favorites WHERE user_id = ?)
       AND (visibility IS DISTINCT FROM 'private' OR added_by_id = ? OR ?)
     ORDER BY (SELECT created_at FROM recon_favorites WHERE recon_id = recons.id AND user_id = ?) DESC`,
    [user.uid, user.wcaId, Boolean(user.isAdmin), user.uid],
  );
  return c.json(await reconRowsToJson(rows));
});

reconRoutes.put('/recon/:id/favorite', async (c) => {
  c.header('Cache-Control', 'private, no-store');
  const user = await requireAuth(c);
  if (!user.uid) return c.json({ error: 'Please sign in again' }, 401);
  const id = Number(c.req.param('id'));
  const body = await c.req.json<{ active?: unknown }>();
  if (!Number.isSafeInteger(id) || id <= 0 || typeof body?.active !== 'boolean') {
    return c.json({ error: 'Invalid favorite request' }, 400);
  }
  if (body.active) {
    const rows = await query(
      `INSERT INTO recon_favorites (user_id, recon_id)
       SELECT ?, id FROM recons WHERE id = ?
         AND (visibility IS DISTINCT FROM 'private' OR added_by_id = ? OR ?)
       ON CONFLICT (user_id, recon_id) DO UPDATE SET recon_id = EXCLUDED.recon_id RETURNING recon_id`,
      [user.uid, id, user.wcaId, Boolean(user.isAdmin)],
    );
    if (!rows.length) return c.json({ error: 'Reconstruction not found' }, 404);
  } else {
    await query('DELETE FROM recon_favorites WHERE user_id = ? AND recon_id = ?', [user.uid, id]);
  }
  return c.json({ ok: true });
});

// Fixed server-owned identifiers only; both collections share the same public/admin boundary.
for (const collection of [
  { list: 'pinned', action: 'home-pin', table: 'recon_home_pins', date: 'pinned_at', field: 'pinned' },
  { list: 'featured', action: 'featured', table: 'recon_featured_solves', date: 'featured_at', field: 'featured' },
] as const) {
  reconRoutes.get(`/recon/${collection.list}`, async (c) => {
    c.header('Cache-Control', 'no-store');
    const rows = await query<Record<string, unknown>>(
      `SELECT ${TODAY_COLUMNS} FROM recons
       WHERE visibility = 'public' AND record_type IS DISTINCT FROM 'timing'
         AND id IN (SELECT recon_id FROM ${collection.table})
       ORDER BY (SELECT ${collection.date} FROM ${collection.table} WHERE recon_id = recons.id) DESC, id DESC`,
    );
    return c.json(await reconRowsToJson(rows));
  });

  reconRoutes.put(`/recon/:id/${collection.action}`, async (c) => {
    c.header('Cache-Control', 'no-store');
    await requireAdmin(c);
    const id = Number(c.req.param('id'));
    const body = await c.req.json<Record<string, unknown>>();
    if (!Number.isSafeInteger(id) || id <= 0 || typeof body?.[collection.field] !== 'boolean') {
      return c.json({ error: 'Invalid curation request' }, 400);
    }
    if (body[collection.field]) {
      const conflict = collection.list === 'pinned'
        ? 'ON CONFLICT ((true)) DO UPDATE SET recon_id = EXCLUDED.recon_id, pinned_at = EXCLUDED.pinned_at'
        : 'ON CONFLICT (recon_id) DO UPDATE SET recon_id = EXCLUDED.recon_id';
      const rows = await query(
        `INSERT INTO ${collection.table} (recon_id)
         SELECT id FROM recons WHERE id = ? AND visibility = 'public' AND record_type IS DISTINCT FROM 'timing'
         ${conflict}
         RETURNING recon_id`, [id],
      );
      if (!rows.length) return c.json({ error: 'Public reconstruction not found' }, 404);
    } else {
      await query(`DELETE FROM ${collection.table} WHERE recon_id = ?`, [id]);
    }
    return c.json({ ok: true });
  });

}

reconRoutes.get('/recon/list', async (c) => {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  const wcaId = c.req.query('wcaId');
  const comp = c.req.query('comp');
  const me = await optionalAuth(c);

  // 可见性(本端点 no-store,可安全按查看者变化):
  //   · 管理员——处处看全部(含 unlisted / private),供站务审核 / 总览。
  //   · 定向查询(?wcaId,喂个人页 + 提交表单自动填充):本人额外看到自己添加的非公开。
  //   · 纯发现面(社区总表 / 比赛页):其余人一律只看 public——与 YouTube 一致,你的非公开不进公共流。
  let rows: Record<string, unknown>[];
  if (c.req.query('related') === '1') {
    // The detail page is an owner-aware lookup, never an unfiltered discovery feed.
    const person = c.req.query('person');
    const event = c.req.query('event');
    if (!event || !(wcaId || person || comp)) return c.json([]);
    const { clause, params } = visibilityOwnerFilter(me);
    const filters = ['event = ?'];
    const values = [event];
    if (wcaId) { filters.push('person_id = ?'); values.push(wcaId); }
    else if (person) { filters.push('person = ?'); values.push(person); }
    if (comp) { filters.push('comp_wca_id = ?'); values.push(comp); }
    rows = await query(
      `SELECT ${LIST_COLUMNS}, created_at FROM recons WHERE ${filters.join(' AND ')} AND ${clause} ORDER BY id DESC`,
      [...values, ...params],
    );
  } else if (wcaId) {
    const { clause, params } = visibilityOwnerFilter(me);
    rows = await query(
      `SELECT ${LIST_COLUMNS} FROM recons WHERE person_id = ? AND ${clause} ORDER BY id DESC`,
      [wcaId, ...params],
    );
  } else if (comp) {
    // 比赛页(/wca/comp)逐把成绩 → 复盘的跳转映射:本场公开复盘(comp_wca_id 命中),管理员另见非公开。
    const { clause, params } = visibilityDiscoverFilter(me);
    rows = await query(
      `SELECT ${LIST_COLUMNS} FROM recons WHERE comp_wca_id = ? AND ${clause} ORDER BY id DESC`,
      [comp, ...params],
    );
  } else {
    const { clause, params } = visibilityDiscoverFilter(me);
    rows = await query(
      `SELECT ${LIST_COLUMNS} FROM recons WHERE ${clause} ORDER BY id DESC`,
      params,
    );
  }

  return c.json(await reconRowsToJson(rows));
});

// ==================== GET /v1/recon/:id/same-scramble ====================
// 交叉匹配原始、最优与普通打乱,不因某条复盘另存了最优打乱而漏掉相同原始打乱。
// 只返回公开关联,排除当前复盘与占位打乱。
// 注:path depth 与 /recon/:id 不同,注册顺序无冲突。
reconRoutes.get('/recon/:id/same-scramble', async (c) => {
  const id = c.req.param('id');
  const match = buildSameScrambleQuery(id, LIST_COLUMNS + ', exec_time');
  const rows = await query<Record<string, unknown>>(match.sql, match.params);
  // 可变数据每次核对版本(SSR 已给首屏,客户端再刷新求新)。
  c.header('Cache-Control', 'public, no-cache, must-revalidate');
  return c.json(await reconRowsToJson(rows));
});

// ==================== GET /v1/recon/person/:wcaId ====================
// 个人复盘主页:某选手参与的全部 recon——作为选手(person_id)、合作者(co_persons 含其 id)、
// 复盘者(reconer_id) 或 添加者(added_by_id)。客户端再按角色 tab 过滤。
// NOTE: co_persons 是 TEXT 存 JSON 数组;NULLIF 把空串挡掉(''::jsonb 会报错),
//       jsonb 数组 containment @> [{"id":...}] 命中任一合作者条目。
reconRoutes.get('/recon/person/:wcaId', async (c) => {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  const wcaId = (c.req.param('wcaId') ?? '').trim();
  if (!wcaId) return c.json([]);
  const coMatch = JSON.stringify([{ id: wcaId }]);
  // 可见性:公开的全放行;非公开(unlisted / private)对添加者本人放行(自己的个人页看得到自己的),
  // 管理员看全部。端点 no-store,可安全按查看者变化。
  const me = await optionalAuth(c);
  const { clause: visClause, params: visParams } = visibilityOwnerFilter(me, 'recons.visibility', 'recons.added_by_id');
  const rows = await query<Record<string, unknown>>(
    `SELECT ${PERSON_COLUMNS} FROM recons
     WHERE (person_id = ? OR reconer_id = ? OR added_by_id = ?
        OR NULLIF(co_persons, '')::jsonb @> ?::jsonb)
       AND ${visClause}
     ORDER BY id DESC`,
    [wcaId, wcaId, wcaId, coMatch, ...visParams],
  );
  return c.json(await reconRowsToJson(rows));
});

// ==================== GET /v1/recon/latest ====================
// 首页「今日复盘」用:取 id 最大(最新录入)的一条,含 solution 等全字段 + edits 覆盖层。
// NOTE: 必须先于 /:id 注册,否则 'latest' 会被当成 :id。
// ⚠️ 本端点(同 /today /same-scramble)带 public,响应会进共享缓存 → 禁止按查看者变化,
//    可见性一律硬编码 visibility='public'(连管理员也不在这里拿非公开),否则会把非公开泄露给匿名。
reconRoutes.get('/recon/latest', async (c) => {
  const rows = await query(`SELECT * FROM recons WHERE visibility = 'public' ORDER BY id DESC LIMIT 1`);
  if (rows.length === 0) {
    c.header('Cache-Control', 'public, no-cache, must-revalidate');
    return c.json(null);
  }
  const result = (await reconRowsToJson([rows[0] as Record<string, unknown>]))[0];

  // 合并编辑覆盖层(同 /:id)
  const edits = await query<{ fields: Record<string, unknown> }>(
    'SELECT fields FROM edits WHERE solve_id = ?', [String((rows[0] as { id: unknown }).id)]
  );
  if (edits.length > 0 && edits[0].fields && typeof edits[0].fields === 'object') {
    for (const [k, v] of Object.entries(edits[0].fields)) {
      if (!k.startsWith('_')) result[k] = v;
    }
    result._edited = true;
  }

  c.header('Cache-Control', 'public, no-cache, must-revalidate');
  return c.json(result);
});

// ==================== GET /v1/recon/today ====================
// 首页「今日复盘」用:返回「最新录入那天」(按 created_at, 以 Asia/Shanghai 计日)的全部 recon,
// 最新在前。这样卡片永远有内容(最近一天),当天录入多条时前端可展开。
// created_at 全空的旧库回退到「最新一条」(按 id)。必须先于 /:id 注册。
reconRoutes.get('/recon/today', async (c) => {
  const dayExpr = `(to_timestamp(created_at) AT TIME ZONE 'Asia/Shanghai')::date`;
  const rows = await query<Record<string, unknown>>(
    `SELECT ${TODAY_COLUMNS} FROM recons
     WHERE created_at IS NOT NULL
       AND visibility = 'public'
       AND ${dayExpr} = (
         SELECT ${dayExpr} FROM recons
         WHERE created_at IS NOT NULL AND visibility = 'public'
         ORDER BY created_at DESC, id DESC LIMIT 1
       )
     ORDER BY created_at DESC, id DESC
     LIMIT 50`
  );
  if (rows.length === 0) {
    // created_at 全空的旧库:退回最新一条
    const fallback = await query<Record<string, unknown>>(`SELECT ${TODAY_COLUMNS} FROM recons WHERE visibility = 'public' ORDER BY id DESC LIMIT 1`);
    c.header('Cache-Control', 'public, no-cache, must-revalidate');
    return c.json(await reconRowsToJson(fallback));
  }
  c.header('Cache-Control', 'public, no-cache, must-revalidate');
  return c.json(await reconRowsToJson(rows));
});

// ==================== GET /v1/recon/check-duplicate ====================
// NOTE: 放在 /:id 之前，否则 'check-duplicate' 会被当作 :id 参数

reconRoutes.get('/recon/check-duplicate', async (c) => {
  c.header('Cache-Control', 'private, no-store');
  const viewer = await optionalAuth(c);
  const excludeId = c.req.query('excludeId');
  const row = {
    official: c.req.query('official'),
    visibility: c.req.query('visibility'),
    record_type: c.req.query('recordType'),
    comp_wca_id: c.req.query('compWcaId'),
    round: c.req.query('round'),
    solve_num: c.req.query('solveNum'),
    event: c.req.query('event'),
    person_id: c.req.query('personId'),
    person: c.req.query('person'),
    wca_scramble: c.req.query('wcaScramble'),
    optimal_scramble: c.req.query('optimalScramble'),
    scramble: c.req.query('scramble'),
  };
  normalizeReconScrambleRow(row);
  const conflict = await reconConflict(query, row, { viewer, excludeId: excludeId ? Number(excludeId) : undefined });
  const checked = reconAttemptKey(rowToJson(row)) ? { sameAttempt: !!conflict } : {};
  return c.json(conflict ? { exists: true, id: conflict.existingId, ...checked } : { exists: false, ...checked });
});

// ==================== GET /v1/recon/search-solvers ====================

reconRoutes.get('/recon/search-solvers', async (c) => {
  const q = (c.req.query('q') ?? '').trim();
  if (q.length < 2) return c.json([]);

  // NOTE: 代理 WCA 搜索 API（前端无法直接跨域调用）
  try {
    const wcaUrl = `https://www.worldcubeassociation.org/api/v0/search/users?q=${encodeURIComponent(q)}&persons_table=true`;
    const res = await fetch(wcaUrl, {
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      return c.json({ error: 'WCA API unavailable' }, 502);
    }

    const data = await res.json() as { result: Array<{ name: string; country_iso2: string; wca_id: string }> };
    const results = (data.result ?? []).map(p => ({
      name: p.name ?? '',
      iso2: (p.country_iso2 ?? '').toLowerCase(),
      wcaId: p.wca_id ?? '',
    }));

    c.header('Cache-Control', 'public, max-age=3600');
    return c.json(results);
  } catch {
    return c.json({ error: 'WCA API unavailable' }, 502);
  }
});

// ==================== GET /v1/recon/method-cube-history ====================
// 某选手在某项目下,过往复盘用过的方法 / 魔方——去重、按最近一次(id 降序)优先排序。
// /recon/submit 表单用于把 方法/魔方 两个输入框变成"该选手该项目历史值"下拉,
// 首项(最近一次)作为默认填充值。

reconRoutes.get('/recon/method-cube-history', async (c) => {
  const wcaId = (c.req.query('wcaId') ?? '').trim();
  const event = (c.req.query('event') ?? '').trim();
  if (!wcaId || !event) return c.json({ methods: [], cubes: [] });

  const rows = await query<{ method: string | null; cube: string | null }>(
    `SELECT method, cube FROM recons WHERE person_id = ? AND event = ? AND visibility = 'public' ORDER BY id DESC`,
    [wcaId, event],
  );

  const methods: string[] = [];
  const cubes: string[] = [];
  const methodSeen = new Set<string>();
  const cubeSeen = new Set<string>();
  for (const r of rows) {
    const m = (r.method ?? '').trim();
    if (m && !methodSeen.has(m)) { methodSeen.add(m); methods.push(m); }
    const cb = (r.cube ?? '').trim();
    if (cb && !cubeSeen.has(cb)) { cubeSeen.add(cb); cubes.push(cb); }
  }

  c.header('Cache-Control', 'no-store');
  return c.json({ methods, cubes });
});

// NOTE: /:id 动态路由移到文件末尾——防止具名路由（/comments, /edits 等）被 :id 捕获
// （Hono LinearRouter 按注册顺序匹配，动态参数路由必须后于所有具名路由）

// ==================== 阶段 2：评论系统 ==

// GET /v1/recon/comments?reconId=xxx
reconRoutes.get('/recon/comments', async (c) => {
  const reconId = c.req.query('reconId');
  if (!reconId) {
    return c.json({ error: 'reconId is required' }, 400);
  }
  // 私享复盘的评论串同样只对本人 / 管理员开放(与详情页一致;unlisted 放行)。
  if (await privateReconForbidden(c, reconId)) {
    c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
    return c.json({ error: 'This reconstruction is private', private: true }, 403);
  }
  const viewer = await optionalAuth(c);
  const rows = await query<{
    id: number; recon_id: number; author_id: string; author_name: string;
    content: string; created_at: number; updated_at: number | null; pinned: number;
    parent_id: number | null;
    like_count: number; my_vote: 'like' | 'dislike' | null;
  }>(
    `SELECT c.*,
       (SELECT COUNT(*) FROM recon_comment_votes v WHERE v.comment_id = c.id AND v.vote = 'like') AS like_count,
       (SELECT v.vote FROM recon_comment_votes v WHERE v.comment_id = c.id AND v.user_id = ?) AS my_vote
     FROM comments c WHERE recon_id = ? ORDER BY pinned DESC, created_at ASC`, [viewer?.uid ?? null, reconId]
  );
  const userIds = await publicUserIdsForOwnerKeys(rows.map((row) => row.author_id));
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  return c.json(rows.map(r => ({
    id: Number(r.id),
    reconId: Number(r.recon_id),
    authorId: r.author_id,
    authorName: r.author_name,
    authorUserId: userIds.get(r.author_id) ?? null,
    content: r.content,
    createdAt: Number(r.created_at),
    updatedAt: r.updated_at ? Number(r.updated_at) : null,
    pinned: !!r.pinned,
    parentId: r.parent_id != null ? Number(r.parent_id) : null,
    likeCount: Number(r.like_count),
    myVote: r.my_vote ?? null,
  })));
});

// Explicit desired state makes retries idempotent; each account gets one vote.
reconRoutes.put('/recon/comments/:id/vote', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const user = await requireAuth(c);
  if (!user.uid) return c.json({ error: 'Please sign in again' }, 401);
  const commentId = Number(c.req.param('id'));
  if (!Number.isSafeInteger(commentId) || commentId <= 0) return c.json({ error: 'Invalid comment id' }, 400);
  const { vote } = await c.req.json<{ vote?: unknown }>();
  if (vote !== null && vote !== 'like' && vote !== 'dislike') return c.json({ error: 'Invalid vote' }, 400);
  const rows = await query<{ recon_id: number }>(
    'SELECT c.recon_id FROM comments c JOIN recons r ON r.id = c.recon_id WHERE c.id = ?', [commentId],
  );
  if (!rows.length) return c.json({ error: 'Comment not found' }, 404);
  if (await privateReconForbidden(c, rows[0].recon_id)) return c.json({ error: 'This reconstruction is private' }, 403);
  if (vote === null) {
    await query('DELETE FROM recon_comment_votes WHERE comment_id = ? AND user_id = ?', [commentId, user.uid]);
  } else {
    await query(`INSERT INTO recon_comment_votes (comment_id, user_id, vote) VALUES (?, ?, ?)
      ON CONFLICT (comment_id, user_id) DO UPDATE SET vote = EXCLUDED.vote`, [commentId, user.uid, vote]);
  }
  const counts = await query<{ like_count: number; my_vote: 'like' | 'dislike' | null }>(
    `SELECT COUNT(*) FILTER (WHERE vote = 'like') AS like_count,
       MAX(vote) FILTER (WHERE user_id = ?) AS my_vote
     FROM recon_comment_votes WHERE comment_id = ?`, [user.uid, commentId],
  );
  return c.json({ likeCount: Number(counts[0].like_count), myVote: counts[0].my_vote ?? null });
});

// POST /v1/recon/comments
reconRoutes.post('/recon/comments', async (c) => {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  checkRateLimit(getIp(c));
  const authUser = await requireAuth(c);
  const body = await c.req.json<{ reconId?: number; content?: string; parentId?: number | null }>();

  if (!body.reconId) {
    return c.json({ error: 'reconId is required' }, 400);
  }
  const content = (body.content ?? '').trim();
  if (!content) {
    return c.json({ error: 'content is required' }, 400);
  }
  if (content.length > 2000) {
    return c.json({ error: 'content exceeds 2000 characters' }, 400);
  }

  // Lock visibility through the insert. A public thread may have become private
  // after the author of the original comment posted it.
  const saved = await withTransaction(async run => {
    const [recon] = await run<ReconAccess>(
      'SELECT visibility, added_by_id FROM recons WHERE id = ? FOR SHARE', [body.reconId],
    );
    if (!recon) throw new HTTPException(404, { message: 'Not found' });
    if (!mayAccessRecon(recon, authUser)) throw new HTTPException(403, { message: 'This reconstruction is private' });

    let parentAuthor: string | null = null;
    if (body.parentId != null) {
      const [parent] = await run<{ author_id: string; parent_id: number | null }>(
        'SELECT author_id, parent_id FROM comments WHERE id = ? AND recon_id = ? FOR SHARE', [body.parentId, body.reconId],
      );
      if (!parent) throw new HTTPException(400, { message: 'Parent comment not found' });
      if (parent.parent_id != null) throw new HTTPException(400, { message: 'Cannot reply to a reply (single-level threading)' });
      if (recon.visibility !== 'private' || parent.author_id === recon.added_by_id) parentAuthor = parent.author_id;
    }

    const [comment] = await run<{ id: number }>(
      `INSERT INTO comments (recon_id, author_id, author_name, content, created_at, parent_id)
       VALUES (?, ?, ?, ?, ?, ?)
       RETURNING id`,
      [body.reconId, authUser.wcaId, authUser.name, content, Math.floor(Date.now() / 1000), body.parentId ?? null],
    );
    return { id: Number(comment.id), parentAuthor };
  });

  // 通知:被回复者收「回复」,管理员收「新评论」。两者互斥去重(admin 恰是被回复者时只收回复)。
  try {
    const { title, link } = await reconNotifyMeta(Number(body.reconId));
    const { parentAuthor } = saved;
    const base = { actorKey: authUser.wcaId, actorName: authUser.name, title, excerpt: content, link };
    if (parentAuthor) {
      await notify({ ...base, kind: 'recon_reply', recipients: [parentAuthor] });
    }
    await notify({
      ...base,
      kind: 'recon_comment',
      recipients: adminRecipients().filter((a) => a !== parentAuthor),
    });
  } catch (e) {
    console.warn('[recon] comment notify failed:', (e as Error).message);
  }

  return c.json({ ok: true, id: saved.id });
});

// PUT /v1/recon/comments/:id
reconRoutes.put('/recon/comments/:id', async (c) => {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  checkRateLimit(getIp(c));
  const authUser = await requireAuth(c);
  const id = c.req.param('id');
  const body = await c.req.json<{ content?: string }>();
  const content = (body.content ?? '').trim();

  if (!content) {
    return c.json({ error: 'content is required' }, 400);
  }
  if (content.length > 2000) {
    return c.json({ error: 'content exceeds 2000 characters' }, 400);
  }

  // NOTE: 权限检查——本人或管理员
  const target = await query<ReconAccess & { author_id: string }>(
    'SELECT c.author_id, r.visibility, r.added_by_id FROM comments c JOIN recons r ON r.id = c.recon_id WHERE c.id = ?', [id],
  );
  if (target.length === 0) {
    return c.json({ error: 'Comment not found' }, 404);
  }
  if (!mayAccessRecon(target[0], authUser)) return c.json({ error: 'This reconstruction is private' }, 403);
  if (!authUser.isAdmin && target[0].author_id !== authUser.wcaId) {
    return c.json({ error: 'Cannot edit others comment' }, 403);
  }

  await query('UPDATE comments SET content = ?, updated_at = ? WHERE id = ?',
    [content, Math.floor(Date.now() / 1000), id]);
  return c.json({ ok: true });
});

// DELETE /v1/recon/comments/:id —— 删顶层评论时级联删所有回复
reconRoutes.delete('/recon/comments/:id', async (c) => {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  checkRateLimit(getIp(c));
  const authUser = await requireAuth(c);
  const id = c.req.param('id');

  const target = await query<ReconAccess & { author_id: string }>(
    'SELECT c.author_id, r.visibility, r.added_by_id FROM comments c JOIN recons r ON r.id = c.recon_id WHERE c.id = ?', [id],
  );
  if (target.length === 0) {
    return c.json({ error: 'Comment not found' }, 404);
  }
  if (!mayAccessRecon(target[0], authUser)) return c.json({ error: 'This reconstruction is private' }, 403);
  if (!authUser.isAdmin && target[0].author_id !== authUser.wcaId) {
    return c.json({ error: 'Cannot delete others comment' }, 403);
  }

  // 删自身 + 所有以此评论为 parent 的回复
  await query('DELETE FROM comments WHERE id = ? OR parent_id = ?', [id, id]);
  return c.json({ ok: true });
});

// PUT /v1/recon/comments/:id/pin —— 管理员置顶 / 取消置顶（每条 recon 只允许一条置顶）
reconRoutes.put('/recon/comments/:id/pin', async (c) => {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  checkRateLimit(getIp(c));
  const authUser = await requireAuth(c);
  if (!authUser.isAdmin) {
    return c.json({ error: 'Admin only' }, 403);
  }
  const id = c.req.param('id');
  const body = await c.req.json<{ pinned?: boolean }>();
  const pin = !!body.pinned;

  await withTransaction(async run => {
    // Lock the parent even when no comment is pinned yet. Locking only existing
    // pins leaves concurrent requests free to pin two different comments.
    const target = await run<{ recon_id: number }>(
      'SELECT r.id AS recon_id FROM recons r JOIN comments c ON c.recon_id = r.id WHERE c.id = ? FOR UPDATE OF r',
      [id],
    );
    if (!target.length) throw new HTTPException(404, { message: 'Comment not found' });
    if (pin) {
      await run(
        'UPDATE comments SET pinned = 0 WHERE recon_id = ? AND pinned = 1 AND id != ?',
        [target[0].recon_id, id],
      );
    }
    const updated = await run('UPDATE comments SET pinned = ? WHERE id = ? RETURNING id', [pin ? 1 : 0, id]);
    if (!updated.length) throw new HTTPException(404, { message: 'Comment not found' });
  });
  return c.json({ ok: true });
});

// ==================== 阶段 3：编辑覆盖 + 历史 ====================

// GET /v1/recon/edits
reconRoutes.get('/recon/edits', async (c) => {
  // edits.fields 可能覆盖 solution 等敏感字段。列表 overlay 用的全量 dump 按查看者可见性过滤:
  // 管理员看全部;本人看自己添加的非公开;其余人只看 public。JOIN recons 判可见性(r.id::text
  // = e.solve_id 避免对 solve_id 做数值解析,orphan 编辑无对应 recon 自然被 INNER JOIN 丢弃)。
  // 因按查看者变化,必须 no-store。
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  const me = await optionalAuth(c);
  const { clause, params } = visibilityOwnerFilter(me, 'r.visibility', 'r.added_by_id');
  const rows = await query<{ solve_id: string; fields: Record<string, unknown> | string }>(
    `SELECT e.solve_id, e.fields FROM edits e
     JOIN recons r ON r.id::text = e.solve_id
     WHERE ${clause}`,
    params,
  );
  // NOTE: 返回 {solveId: fields} 的 map (空时返回 {} 而非 []);PG JSONB 列由 driver 直接反序列化
  const edits: Record<string, unknown> = {};
  for (const row of rows) {
    try {
      edits[row.solve_id] = typeof row.fields === 'string' ? JSON.parse(row.fields) : row.fields;
    } catch {
      // NOTE: fields 损坏时跳过该条，不阻塞整个请求
      console.warn(`edits parse failed for solve_id=${row.solve_id}`);
    }
  }
  return c.json(edits);
});

// POST /v1/recon/save-edit
reconRoutes.post('/recon/save-edit', async (c) => {
  checkRateLimit(getIp(c));
  await requireAdmin(c);
  const body = await c.req.json<{ solveId?: string; fields?: Record<string, unknown> }>();
  const { solveId, fields } = body;

  if (!solveId) {
    return c.json({ error: 'solveId is required' }, 400);
  }

  const now = Math.floor(Date.now() / 1000);
  const normalizedFields = { ...(fields ?? {}) };
  assertReconWriteText(normalizedFields);
  const current = await query<Record<string, unknown>>('SELECT * FROM recons WHERE id = ?', [solveId]);
  if (!current.length) return c.json({ error: 'Not found' }, 404);
  normalizeReconSolutionRow(normalizedFields, current[0]);
  if ('solution_html' in normalizedFields) { normalizedFields.solutionHtml = normalizedFields.solution_html; delete normalizedFields.solution_html; }
  delete normalizedFields.id;
  delete normalizedFields.dupReason;
  delete normalizedFields.dup_reason;
  if ('video_url' in normalizedFields) {
    normalizedFields.videoUrl = normalizedFields.video_url;
    delete normalizedFields.video_url;
  }
  const competitionRow = jsonToRow(normalizedFields);
  const validationErrors = validateRow(competitionRow, current[0]);
  if (validationErrors.length) return c.json({ error: 'Validation failed', fields: validationErrors }, 400);
  await normalizeReconCompetitionCountry(competitionRow, current[0]);
  if ('country' in competitionRow) normalizedFields.country = competitionRow.country;
  const enriched = { ...normalizedFields, _editedAt: now };

  // All writers lock the reconstruction before touching the legacy overlay.
  // A concurrent delete must not leave an orphaned edit.
  const conflict = await withTransaction(async run => {
    const [parent] = await run<Record<string, unknown>>('SELECT * FROM recons WHERE id = ? FOR UPDATE', [solveId]);
    if (!parent) throw new HTTPException(404, { message: 'Not found' });
    const duplicate = await reconConflict(run, competitionRow, { current: parent, write: true });
    if (duplicate) return duplicate;
    if (Object.keys(competitionRow).length) {
      const { sql, values } = buildUpdate('recons', competitionRow, 'id', parent.id);
      await run(sql, values);
    }
    await run(
      `INSERT INTO edits (solve_id, fields, edited_at) VALUES (?, ?::jsonb, ?)
       ON CONFLICT (solve_id) DO UPDATE SET
         fields = edits.fields || EXCLUDED.fields,
         edited_at = EXCLUDED.edited_at`,
      [String(parent.id), enriched, now],
    );
  });

  if (conflict) return c.json(conflict, 409);
  await refreshReconAndLinks(solveId, competitionRow);
  return c.json({ ok: true });
});

// DELETE /v1/recon/edit/:id
reconRoutes.delete('/recon/edit/:id', async (c) => {
  checkRateLimit(getIp(c));
  await requireAdmin(c);
  await query('DELETE FROM edits WHERE solve_id = ?', [c.req.param('id')]);
  // Same-scramble cards read base rows, never the legacy edits overlay.
  await revalidateReconPages(c.req.param('id'), { relatedIds: [] });
  return c.json({ ok: true });
});

// POST /v1/recon/save-history
reconRoutes.post('/recon/save-history', async (c) => {
  checkRateLimit(getIp(c));
  await requireAdmin(c);
  const body = await c.req.json<{
    solveId?: string; before?: unknown; after?: unknown; editedBy?: string;
  }>();
  const now = Math.floor(Date.now() / 1000);
  // NOTE: 用时间戳+随机后缀生成唯一 ID
  const id = `${now}-${Math.random().toString(36).slice(2, 10)}`;

  await query(
    `INSERT INTO edit_history (id, solve_id, before_snapshot, after_fields, edited_by, edited_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, body.solveId ?? '', body.before ? JSON.stringify(body.before) : null,
     body.after ? JSON.stringify(body.after) : null, body.editedBy ?? '', now]
  );
  return c.json({ ok: true });
});

// GET /v1/recon/history?id=xxx
reconRoutes.get('/recon/history', async (c) => {
  const solveId = c.req.query('id') ?? '';
  // 编辑历史含 solution 等完整前后快照——私享复盘只对本人 / 管理员开放(unlisted 放行)。
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  if (await privateReconForbidden(c, solveId)) {
    return c.json({ error: 'This reconstruction is private', private: true }, 403);
  }
  const rows = await query<{
    id: string; solve_id: string; before_snapshot: string | null;
    after_fields: string | null; edited_by: string; edited_at: number;
  }>(
    'SELECT * FROM edit_history WHERE solve_id = ? ORDER BY edited_at DESC LIMIT 20',
    [solveId]
  );
  return c.json(rows.map(r => {
    let before = null;
    let after = null;
    try { before = r.before_snapshot ? JSON.parse(r.before_snapshot) : null; } catch { /* skip */ }
    try { after = r.after_fields ? JSON.parse(r.after_fields) : null; } catch { /* skip */ }
    return {
      id: r.id,
      solveId: r.solve_id,
      before,
      after,
      editedBy: r.edited_by,
      editedAt: Number(r.edited_at),
    };
  }));
});

// ==================== 阶段 4：代理 + 统计 + Timer ====================

// GET /v1/recon/wca-attempts?compId=xxx&personId=xxx
reconRoutes.get('/recon/wca-attempts', async (c) => {
  const compId = c.req.query('compId');
  const personId = c.req.query('personId');
  if (!compId || !personId) {
    return c.json({ error: 'compId and personId are required' }, 400);
  }

  try {
    const wcaUrl = `https://www.worldcubeassociation.org/api/v0/competitions/${encodeURIComponent(compId)}/results`;
    const res = await fetch(wcaUrl, {
      headers: { 'User-Agent': 'CubeRoot-Recon/1.0' },
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) {
      return c.json({ error: 'WCA API unavailable' }, 502);
    }

    const rawResults = await res.json() as Array<{
      wca_id: string; event_id: string; round_type_id: string; attempts: number[];
    }>;

    // NOTE: 按 wca_id 分组，与 PHP 静态文件格式对齐
    const compResults: Record<string, Record<string, { a: number[] }>> = {};
    for (const entry of rawResults) {
      if (!entry.wca_id || !entry.event_id || !entry.round_type_id || !entry.attempts?.length) continue;
      const key = `${entry.event_id}_${entry.round_type_id}`;
      if (!compResults[entry.wca_id]) compResults[entry.wca_id] = {};
      compResults[entry.wca_id][key] = { a: entry.attempts };
    }

    const personData = compResults[personId] ?? {};
    c.header('Cache-Control', 'public, max-age=3600');
    return c.json(personData);
  } catch {
    return c.json({ error: 'WCA API unavailable' }, 502);
  }
});

// GET /v1/recon/cubing-attempts?slug=&event=&round=&personId= — 代理 cubing.com 实时直播成绩
// Filled attempts can still be corrected; do not reuse the old seven-day DB cache.

reconRoutes.get('/recon/cubing-attempts', async (c) => {
  // 优先 compId(WCA 比赛 ID,无横杠):服务端按真实比赛名推 cubing slug,避免无横杠 ID 反推
  // 把内部大写词误拆(GuangzhouGraDUAL3x3I2026 → Guangzhou-Gra-DUAL-... → cubing.com 404)。
  // 仍接受 legacy slug 参数(部署滚动期内未刷新的旧客户端兜底)。
  const compId = c.req.query('compId') ?? '';
  const slugParam = c.req.query('slug') ?? '';
  const event = c.req.query('event') ?? '';
  const round = c.req.query('round') ?? '';
  const personId = c.req.query('personId') ?? '';
  if ((!compId && !slugParam) || !event || !round || !personId) {
    return c.json({ error: 'compId|slug/event/round/personId required' }, 400);
  }
  if ((compId && !/^[A-Za-z0-9]+$/.test(compId)) || (slugParam && !/^[A-Za-z0-9-]+$/.test(slugParam))
      || !/^[A-Za-z0-9]+$/.test(event) || !/^[A-Za-z0-9]+$/.test(round) || !/^[0-9]{4}[A-Z]{4}\d{2}$/.test(personId)) {
    return c.json({ error: 'invalid param format' }, 400);
  }

  // compId → 真实比赛名(本地 WCA dump)→ slug;拿不到名退回启发式;无 compId 用 legacy slug。
  let slug = slugParam;
  if (compId) {
    let name: string | undefined;
    try {
      const rows = await query<{ name: string }>(
        `SELECT name FROM wca_competitions WHERE id = ? LIMIT 1`, [compId],
      );
      name = rows[0]?.name;
    } catch (err) {
      console.error('[cubing-attempts] comp name lookup failed:', err);
    }
    slug = name ? nameToCubingSlug(name) : wcaIdToCubingSlug(compId);
  }

  // The REST adapter has a short round cache, including ongoing attempts.
  let attempts: (number | null)[] | null;
  try {
    attempts = await fetchCubingAttempts(slug, event, round, personId);
  } catch (err) {
    console.error('[cubing-attempts] fetch failed:', err);
    c.header('Cache-Control', 'no-store');
    return c.json({ error: 'cubing.com unreachable', detail: String((err as Error)?.message ?? err) }, 502);
  }

  c.header('Cache-Control', attempts?.some(value => value !== null) ? 'public, max-age=0, s-maxage=15' : 'no-store');
  return c.json({ attempts });
});

// NOTE: WCA 官方比赛 results 已 posted 后基本 immutable —— DB write-through 缓存,
// 让"同轮次还原"在第二位用户/设备上秒加载。30 天 TTL 兼顾偶发的赛后修订(罚时/DNF 调整)。
const WCA_CACHE_TTL_DAYS = 30;

// GET /v1/recon/wca-results?compId=&wcaEvent= — 缓存式代理 WCA results,client 替代直拉
reconRoutes.get('/recon/wca-results', async (c) => {
  const compId = c.req.query('compId') ?? '';
  const wcaEvent = c.req.query('wcaEvent') ?? '';
  if (!compId || !wcaEvent) return c.json({ error: 'compId/wcaEvent required' }, 400);
  if (!/^[A-Za-z0-9_-]+$/.test(compId) || !/^[A-Za-z0-9]+$/.test(wcaEvent)) {
    return c.json({ error: 'invalid param format' }, 400);
  }

  // 1. 查缓存
  try {
    const rows = await query<{ payload: string }>(
      `SELECT payload FROM wca_results_cache
        WHERE comp_id = ? AND wca_event = ?
          AND fetched_at > NOW() - INTERVAL '${WCA_CACHE_TTL_DAYS} days'`,
      [compId, wcaEvent],
    );
    if (rows[0]?.payload) {
      c.header('Cache-Control', 'public, max-age=86400');
      c.header('X-Cache', 'HIT');
      return c.body(rows[0].payload, 200, { 'Content-Type': 'application/json' });
    }
  } catch (err) {
    console.error('[wca-results] cache read failed:', err);
  }

  // 2. miss → 上游拉
  const url = `https://www.worldcubeassociation.org/api/v0/competitions/${encodeURIComponent(compId)}/results/${encodeURIComponent(wcaEvent)}`;
  let upstream: { id: unknown; rounds: { results: unknown[] }[] } | null = null;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'CubeRoot-Recon/1.0' },
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) return c.json({ error: 'WCA API unavailable', status: res.status }, 502);
    upstream = await res.json();
  } catch (err) {
    console.error('[wca-results] fetch failed:', err);
    return c.json({ error: 'WCA API unreachable', detail: String((err as Error)?.message ?? err) }, 502);
  }
  if (!upstream || !Array.isArray(upstream.rounds)) {
    return c.json({ error: 'WCA API malformed' }, 502);
  }

  // 3. 仅当有任意一轮含 results 才写库,避免缓存"未 posted"的空响应
  const hasAny = upstream.rounds.some(r => Array.isArray(r.results) && r.results.length > 0);
  const payload = JSON.stringify(upstream);
  if (hasAny) {
    try {
      await query(
        `INSERT INTO wca_results_cache (comp_id, wca_event, payload)
         VALUES (?, ?, ?)
         ON CONFLICT (comp_id, wca_event) DO UPDATE SET
           payload = EXCLUDED.payload,
           fetched_at = NOW()`,
        [compId, wcaEvent, payload],
      );
    } catch (err) {
      console.error('[wca-results] cache write failed:', err);
    }
  }

  c.header('Cache-Control', hasAny ? 'public, max-age=86400' : 'public, max-age=60');
  c.header('X-Cache', 'MISS');
  return c.body(payload, 200, { 'Content-Type': 'application/json' });
});

// GET /v1/recon/bili-cover?bvid=xxx
reconRoutes.get('/recon/bili-cover', async (c) => {
  c.header('Cache-Control', 'no-store');
  const bvid = c.req.query('bvid') ?? '';
  if (!bvid || !/^BV[A-Za-z0-9]+$/.test(bvid)) {
    return c.json({ error: 'Invalid bvid' }, 400);
  }

  try {
    const biliUrl = `https://api.bilibili.com/x/web-interface/view?bvid=${encodeURIComponent(bvid)}`;
    const res = await fetch(biliUrl, {
      // The old generic browser UA + Referer combination triggers upstream 412s.
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      return c.json({ error: 'Bilibili API unavailable' }, 502);
    }

    const data = await res.json() as { data?: { pic?: string; title?: string } };
    const pic = data?.data?.pic;
    if (!pic) {
      return c.json({ error: 'Cover not found' }, 404);
    }

    // NOTE: 升级 http → https
    c.header('Cache-Control', 'public, max-age=3600, s-maxage=86400');
    return c.json({ pic: pic.replace('http://', 'https://'), title: data.data?.title ?? '' });
  } catch {
    return c.json({ error: 'Bilibili API unavailable' }, 502);
  }
});

// GET /v1/recon/douyin-cover?url=https://v.douyin.com/xxx  (或 ?awemeId=123)
// 抖音封面无直链规律,且 share 页是反爬 JS-VM 挑战页,只能服务端代理:
//   1. 短链 v.douyin.com/xxx → 跟 302 Location 取 aweme_id
//   2. www.douyin.com 的 aweme detail web API(免签名)→ 取 origin_cover(首帧)
// 失败一律回 4xx/5xx,client 退回打乱图(与 B 站封面同款降级)。
const DOUYIN_HOST = /(?:^|\.)(douyin\.com|iesdouyin\.com)$/i;
const DOUYIN_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
function awemeIdFromUrl(u: string): string | null {
  const m = u.match(/(?:video|note|share\/video|share\/slides)\/(\d{6,})/)
    ?? u.match(/[?&](?:item_ids|aweme_id|modal_id|vid)=(\d{6,})/);
  return m ? m[1] : null;
}
reconRoutes.get('/recon/douyin-cover', async (c) => {
  let awemeId = (c.req.query('awemeId') ?? '').trim();
  const url = (c.req.query('url') ?? '').trim();

  try {
    if (!awemeId && url) {
      // SSRF 防护:只允许抖音域名
      let host = '';
      try { host = new URL(url).hostname; } catch { return c.json({ error: 'Invalid url' }, 400); }
      if (!DOUYIN_HOST.test(host)) return c.json({ error: 'Not a douyin url' }, 400);

      awemeId = awemeIdFromUrl(url) ?? '';
      if (!awemeId) {
        // 短链 v.douyin.com/xxx 不含 id,跟一跳 302 拿真实 URL
        const r = await fetch(url, {
          redirect: 'manual',
          headers: { 'User-Agent': DOUYIN_UA },
          signal: AbortSignal.timeout(8000),
        });
        const loc = r.headers.get('location') ?? '';
        awemeId = awemeIdFromUrl(loc) ?? '';
      }
    }
    if (!awemeId || !/^\d{6,}$/.test(awemeId)) {
      return c.json({ error: 'Invalid douyin url' }, 400);
    }

    const apiUrl = `https://www.douyin.com/aweme/v1/web/aweme/detail/?aweme_id=${awemeId}&device_platform=webapp&aid=6383`;
    const res = await fetch(apiUrl, {
      headers: { 'User-Agent': DOUYIN_UA, 'Referer': 'https://www.douyin.com/' },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return c.json({ error: 'Douyin API unavailable' }, 502);

    const data = await res.json() as {
      aweme_detail?: { video?: Record<string, { url_list?: string[] }> };
    };
    const v = data?.aweme_detail?.video;
    // origin_cover = 视频首帧(最像缩略图);cover/cover_original_scale 兜底
    const pic = v?.origin_cover?.url_list?.[0]
      ?? v?.cover?.url_list?.[0]
      ?? v?.cover_original_scale?.url_list?.[0];
    if (!pic) return c.json({ error: 'Cover not found' }, 404);

    c.header('Cache-Control', 'public, max-age=86400');
    return c.json({ pic: pic.replace('http://', 'https://') });
  } catch {
    return c.json({ error: 'Douyin API unavailable' }, 502);
  }
});

// GET /v1/recon/resolve-shorturl?url=https://b23.tv/xxx
// 服务端 fetch 不 follow redirect,读 Location 头返回真实 URL
// client 端没法跨域 follow,所以必须服务端代理
reconRoutes.get('/recon/resolve-shorturl', async (c) => {
  const shortUrl = c.req.query('url') ?? '';
  // 只允许 b23.tv (B 站短链);别的短链服务以后要支持再加白名单
  if (!shortUrl || !/^https?:\/\/b23\.tv\//i.test(shortUrl)) {
    return c.json({ error: 'Invalid short url' }, 400);
  }

  try {
    const res = await fetch(shortUrl, {
      method: 'HEAD',
      redirect: 'manual',
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(8000),
    });
    const location = res.headers.get('location');
    if (!location) {
      return c.json({ error: 'No redirect' }, 502);
    }
    c.header('Cache-Control', 'public, max-age=86400');
    return c.json({ url: location });
  } catch {
    return c.json({ error: 'Resolve failed' }, 502);
  }
});

// GET /v1/recon/user-stats?wcaId=xxx
reconRoutes.get('/recon/user-stats', async (c) => {
  const wcaId = (c.req.query('wcaId') ?? '').trim();
  if (!wcaId) return c.json({ reconCount: 0, addedCount: 0 });

  // 计数按可见性过滤,与个人页可见列表同口径:管理员计全部;本人计入自己添加的非公开;其余人只计
  // public。否则头部数字 > 实际可见条数,并泄露非公开的存在。因按查看者变化 → no-store。
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  const me = await optionalAuth(c);
  const { clause, params } = visibilityOwnerFilter(me);
  const [reconRows, addedRows] = await Promise.all([
    query<{ c: number }>(`SELECT COUNT(*) AS c FROM recons WHERE reconer_id = ? AND ${clause}`, [wcaId, ...params]),
    query<{ c: number }>(`SELECT COUNT(*) AS c FROM recons WHERE added_by_id = ? AND ${clause}`, [wcaId, ...params]),
  ]);
  return c.json({
    reconCount: Number(reconRows[0]?.c ?? 0),
    addedCount: Number(addedRows[0]?.c ?? 0),
  });
});

// GET /v1/recon/list-persons
reconRoutes.get('/recon/list-persons', async (c) => {
  // 选手选择器(导航用):只列有「公开」复盘的选手。本端点 public/max-age 进共享缓存,不能按
  // 查看者变化,故一律 public——否则只有私享复盘的选手会出现在选择器里,泄露其存在。
  const rows = await query(
    `SELECT person, person_id, MAX(person_country) AS person_country
     FROM recons WHERE person_id IS NOT NULL AND person IS NOT NULL AND visibility = 'public'
     GROUP BY person, person_id ORDER BY person`
  );
  c.header('Cache-Control', 'public, max-age=300');
  return c.json(rows);
});

// POST /v1/recon/video — active members may upload one raw MP4/WebM/MOV file.
// The public URL is appended to the existing video_url field by the submit form.
reconRoutes.post('/recon/video', async (c) => {
  c.header('Cache-Control', 'no-store');
  const authUser = await requireAuth(c);
  checkRateLimit(getIp(c), { bucket: 'recon-video-upload-ip', max: 30 });
  checkRateLimit(authUser.wcaId, { bucket: 'recon-video-upload-user', max: 20 });

  if (!(await hasActiveMembership(authUser.wcaId))) {
    return c.json({ error: 'active membership required' }, 403);
  }

  const lengthHeader = c.req.header('content-length');
  const announcedBytes = lengthHeader ? Number(lengthHeader) : null;
  if (announcedBytes != null && (!Number.isSafeInteger(announcedBytes) || announcedBytes <= 0)) {
    return c.json({ error: 'invalid video size' }, 400);
  }
  if (announcedBytes != null && announcedBytes > RECON_VIDEO_MAX_BYTES) {
    return c.json({ error: 'video too large (max 200MB)' }, 413);
  }

  const usageRows = await query<{ count: number | string; bytes: number | string }>(
    `SELECT COUNT(*) AS count, COALESCE(SUM(size_bytes), 0) AS bytes
       FROM recon_videos
      WHERE owner_wca_id = ? AND created_at >= NOW() - INTERVAL '1 day'`,
    [authUser.wcaId],
  );
  const dailyCount = Number(usageRows[0]?.count ?? 0);
  const dailyBytes = Number(usageRows[0]?.bytes ?? 0);
  if (dailyCount >= RECON_VIDEO_DAILY_COUNT
      || (announcedBytes != null && dailyBytes + announcedBytes > RECON_VIDEO_DAILY_BYTES)) {
    return c.json({ error: 'daily video upload quota exceeded' }, 429);
  }

  let received: Awaited<ReturnType<typeof receiveVideoUpload>>;
  try {
    received = await receiveVideoUpload(c.req.raw.body, RECON_VIDEO_DIR, RECON_VIDEO_MAX_BYTES);
  } catch (error) {
    if (error instanceof VideoUploadError) return c.json({ error: error.message }, error.status);
    throw error;
  }
  const { stem, tempPath, mime, sizeBytes } = received;
  try {
    if (dailyBytes + sizeBytes > RECON_VIDEO_DAILY_BYTES) {
      return c.json({ error: 'daily video upload quota exceeded' }, 429);
    }

    const storageKey = `${stem}.${VIDEO_EXT[mime]}`;
    const finalPath = path.join(RECON_VIDEO_DIR, storageKey);
    await fs.rename(tempPath, finalPath);
    try {
      const inserted = await query<{ id: number | string }>(
        `INSERT INTO recon_videos (owner_wca_id, storage_key, mime, size_bytes)
         VALUES (?, ?, ?, ?) RETURNING id`,
        [authUser.wcaId, storageKey, mime, sizeBytes],
      );
      return c.json({ id: Number(inserted[0].id) }, 201);
    } catch (error) {
      await fs.unlink(finalPath).catch(() => {});
      throw error;
    }
  } finally {
    await fs.unlink(tempPath).catch(() => {});
  }
});

reconRoutes.get('/recon/video/:id', (c) => serveReconVideo(c, false));
reconRoutes.on('HEAD', '/recon/video/:id', (c) => serveReconVideo(c, true));

// ==================== 动态参数路由（必须在所有具名路由之后注册） ====================
// NOTE: /:id 会匹配任何 /v1/recon/xxx 路径，所以具名路由必须先注册

// GET /v1/recon/:id — 获取单条复盘
reconRoutes.get('/recon/:id', async (c) => {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  const id = c.req.param('id');

  const rows = await query('SELECT * FROM recons WHERE id = ?', [id]);
  if (rows.length === 0) {
    return c.json({ error: 'Not found' }, 404);
  }

  // 私享(private):仅添加者本人 + 管理员可取,其余人 403(且携 private 标记,让详情页
  // SSR 能区分「私享」与「不存在」——私享渲染登录门,不存在走 404)。public / unlisted 放行。
  const raw = rows[0] as Record<string, unknown>;
  if (raw.visibility === 'private') {
    c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
    const me = await optionalAuth(c);
    const isOwner = !!me && (me.wcaId === raw.added_by_id || me.isAdmin);
    if (!isOwner) {
      return c.json({ error: 'This reconstruction is private', private: true }, 403);
    }
  }

  const result = (await reconRowsToJson([raw]))[0];

  // 合并编辑覆盖层(PG JSONB driver 已经反序列化为 JS object)
  const edits = await query<{ fields: Record<string, unknown> }>(
    'SELECT fields FROM edits WHERE solve_id = ?', [id]
  );
  if (edits.length > 0 && edits[0].fields && typeof edits[0].fields === 'object') {
    for (const [k, v] of Object.entries(edits[0].fields)) {
      if (!k.startsWith('_')) result[k] = v;
    }
    result._edited = true;
  }

  return c.json({ ...result, ...await pageReferences(query, raw) });
});

// POST /v1/recon — 新增复盘
reconRoutes.post('/recon', async (c) => {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  checkRateLimit(getIp(c));
  const authUser = await requireAuth(c);
  const body = await c.req.json<Record<string, unknown>>();

  body.addedBy = authUser.name;
  body.addedById = authUser.wcaId;
  body.createdAt = Math.floor(Date.now() / 1000);
  delete body.id;

  assertReconWriteText(body);
  const row = jsonToRow(body);
  normalizeReconScrambleRow(row);
  normalizeReconSolutionRow(row);
  if (row.record_type === 'timing') Object.assign(row, jsonToRow(EMPTY_RECON_SOLUTION_STATS));
  const errors = validateRow(row);
  if (errors.length > 0) {
    return c.json({ error: 'Validation failed', fields: errors }, 400);
  }

  const completion = await checkReconRowCompletion(row);
  if (completion.status === 'invalid') {
    return c.json({ error: 'The scramble or solution contains invalid puzzle notation.' }, 400);
  }
  if (completion.status === 'unsolved' && !hasUnsolvedReason(row)) {
    return c.json({
      error: 'The reconstruction does not solve the puzzle. Explain why it is intentionally incomplete before submitting.',
      needsUnsolvedReason: true,
    }, 422);
  }
  if (completion.status === 'solved') row.unsolved_reason = null;
  row.completion_status = completion.status;

  await normalizeReconCompetitionCountry(row);
  if ('country' in row) body.country = row.country;
  if ('solution' in row) body.solution = row.solution;
  if ('solution_html' in row) body.solutionHtml = row.solution_html;
  const { sql, values } = buildInsert('recons', row);
  const inserted = await withTransaction(async run => {
    const conflict = await reconConflict(run, row, { viewer: authUser, write: true });
    if (conflict) return conflict;
    const [created] = await run<{ id: number }>(sql + ' RETURNING id', values);
    return created;
  });
  if ('existingId' in inserted) return c.json(inserted, 409);
  body.id = Number(inserted.id);
  await refreshReconAndLinks(body.id as number);
  return c.json(body);
});

// PUT /v1/recon/:id — 更新复盘
reconRoutes.put('/recon/:id', async (c) => {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  checkRateLimit(getIp(c));
  const authUser = await requireAuth(c);
  const id = c.req.param('id');
  const body = await c.req.json<Record<string, unknown>>();

  const existing = await query<Record<string, unknown>>(
    'SELECT * FROM recons WHERE id = ?', [id]
  );
  if (existing.length === 0) {
    return c.json({ error: 'Not found' }, 404);
  }
  if (!authUser.isAdmin) {
    if ((existing[0].added_by_id ?? '') !== authUser.wcaId) {
      return c.json({ error: 'Cannot edit others recon' }, 403);
    }
  }

  // The full edit form contains the alternatives snapshot it loaded. Only the
  // dedicated locked/CAS endpoints may mutate this independently edited array.
  delete body.alternatives;
  assertReconWriteText(body);
  const row = jsonToRow(body);
  delete row.id;
  normalizeReconScrambleRow(row, existing[0].event);
  normalizeReconSolutionRow(row, existing[0]);
  if (Object.keys(row).length === 0) {
    return c.json({ error: 'No valid fields to update' }, 400);
  }
  if ((row.record_type ?? existing[0].record_type) === 'timing') {
    Object.assign(row, jsonToRow(EMPTY_RECON_SOLUTION_STATS));
  }
  const errs = validateRow(row, existing[0]);
  if (errs.length > 0) {
    return c.json({ error: 'Validation failed', fields: errs }, 400);
  }


  // PUT 可被脚本按字段调用,因此用数据库原行补齐本次没传的 event / scramble /
  // solution / reason 后再校验，不能让局部更新绕开终态约束。
  const completionRow = { ...existing[0], ...row };
  const completion = await checkReconRowCompletion(completionRow);
  if (completion.status === 'invalid') {
    return c.json({ error: 'The scramble or solution contains invalid puzzle notation.' }, 400);
  }
  if (completion.status === 'unsolved' && !hasUnsolvedReason(completionRow)) {
    return c.json({
      error: 'The reconstruction does not solve the puzzle. Explain why it is intentionally incomplete before submitting.',
      needsUnsolvedReason: true,
    }, 422);
  }
  if (completion.status === 'solved') row.unsolved_reason = null;
  row.completion_status = completion.status;

  await normalizeReconCompetitionCountry(row, existing[0]);
  const { sql, values } = buildUpdate('recons', row, 'id', id);
  const conflict = await withTransaction(async run => {
    const [current] = await run<Record<string, unknown>>('SELECT * FROM recons WHERE id = ? FOR UPDATE', [id]);
    if (!current) throw new HTTPException(404, { message: 'Not found' });
    const duplicate = await reconConflict(run, row, { current, viewer: authUser, write: true });
    if (duplicate) return duplicate;
    const [updated] = await run<{ id: number }>(sql + ' RETURNING id', values);
    if (!updated) throw new HTTPException(404, { message: 'Not found' });
    // A partial update must retain unrelated legacy corrections. Include fields
    // reset to null, which disappear from the normal rowToJson conversion.
    const keys = reconOverlayKeys(row);
    await run(
      `UPDATE edits SET fields = fields - ARRAY[${keys.map(() => '?').join(', ')}]::text[]
       WHERE solve_id = ? AND jsonb_typeof(fields) = 'object'`,
      [...keys, String(updated.id)],
    );
  });
  if (conflict) return c.json(conflict, 409);
  await refreshReconAndLinks(id, row);
  return c.json({ ok: true });
});

// DELETE /v1/recon/:id — 删除复盘
reconRoutes.delete('/recon/:id', async (c) => {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  checkRateLimit(getIp(c));
  const authUser = await requireAuth(c);
  const id = c.req.param('id');

  const existing = await query<{ added_by_id: string }>(
    'SELECT added_by_id FROM recons WHERE id = ?', [id]
  );
  if (existing.length === 0) {
    return c.json({ error: 'Not found' }, 404);
  }
  if (!authUser.isAdmin) {
    if ((existing[0].added_by_id ?? '') !== authUser.wcaId) {
      return c.json({ error: 'Cannot delete others recon' }, 403);
    }
  }

  await withTransaction(async run => {
    const [deleted] = await run<{ id: number }>('DELETE FROM recons WHERE id = ? RETURNING id', [id]);
    if (deleted) await run('DELETE FROM edits WHERE solve_id = ?', [String(deleted.id)]);
  });
  await revalidateReconPages(id);
  return c.json({ ok: true });
});

// ==================== Alternatives (另解) ====================
// 有权查看复盘的登录用户可以投另解;每条另解只有作者(addedById)和 admin 能改/删。
// 存储:recons.alternatives JSON 列,数组 [{solution, addedById, addedBy, createdAt}, ...]。
// 操作单元用数组下标(0-based),不分配独立 id。

interface AlternativeEntry {
  solution: string;
  solutionHtml?: string;
  addedById: string;
  addedBy: string;
  createdAt: number;
}

function assertExpectedAlternative(current: AlternativeEntry | undefined, expected: unknown): void {
  const prior = expected as Partial<AlternativeEntry> | null | undefined;
  // Array indexes can move when another tab deletes an earlier entry. Compare
  // the raw version the caller saw before authorizing an edit or deletion.
  if (!current || !prior || typeof prior !== 'object'
    || prior.solution !== current.solution || (prior.solutionHtml ?? '') !== (current.solutionHtml ?? '') || prior.addedById !== current.addedById
    || prior.createdAt !== current.createdAt) {
    throw new HTTPException(409, { message: 'Alternative changed; refresh and try again' });
  }
}

async function alternativesToJson(alts: AlternativeEntry[]) {
  const userIds = await publicUserIdsForOwnerKeys(alts.map((alternative) => alternative.addedById));
  return alts.map((alternative) => ({
    ...alternative,
    addedByUserId: userIds.get(alternative.addedById) ?? null,
  }));
}

async function updateAlternatives(id: string, authUser: WcaUser, update: (alts: AlternativeEntry[]) => void | false): Promise<AlternativeEntry[]> {
  let changed = false;
  const alts = await withTransaction(async run => {
    const rows = await run<ReconAccess & { alternatives: string | null }>(
      'SELECT alternatives, visibility, added_by_id FROM recons WHERE id = ? FOR UPDATE', [id],
    );
    if (!rows.length) throw new HTTPException(404, { message: 'Not found' });
    if (!mayAccessRecon(rows[0], authUser)) throw new HTTPException(403, { message: 'This reconstruction is private' });
    const raw = rows[0].alternatives;
    let current: AlternativeEntry[] = [];
    if (typeof raw === 'string') {
      try { const parsed: unknown = JSON.parse(raw); if (Array.isArray(parsed)) current = parsed; } catch { /* legacy empty data */ }
    } else if (Array.isArray(raw)) current = raw;
    if (update(current) === false) return current;
    changed = true;
    await run('UPDATE recons SET alternatives = ? WHERE id = ?', [JSON.stringify(current), id]);
    return current;
  });
  // Cache invalidation must observe the committed value and not prolong the row lock.
  if (changed) await revalidateReconPages(id, { relatedIds: [] });
  return alts;
}

// POST /v1/recon/:id/alternatives — 追加一条另解
reconRoutes.post('/recon/:id/alternatives', async (c) => {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  checkRateLimit(getIp(c));
  const authUser = await requireAuth(c);
  const id = c.req.param('id');
  const body = await c.req.json<{ solution?: string; solutionHtml?: string }>();
  assertReconWriteText(body);
  const solution = normalizeReconSolution(body.solution ?? '').trim();
  let solutionHtml: string;
  try { solutionHtml = matchingAlgHtml(solution, body.solutionHtml, text => normalizeReconSolution(text).trim()); }
  catch (error) { return c.json({ error: (error as Error).message }, 400); }
  if (!solution) return c.json({ error: 'solution required' }, 400);
  if (Buffer.byteLength(solution, 'utf8') > 65535) return c.json({ error: 'solution too long' }, 400);

  let appended = false;
  const alts = await updateAlternatives(id, authUser, current => {
    // The array was re-read under FOR UPDATE. Retries return the original
    // response without appending twice or sending a second notification.
    if (current.some(alt => alt.addedById === authUser.wcaId
      && normalizeReconSolution(alt.solution).trim() === solution)) return false;
    appended = true;
    current.push({
      solution,
      ...(solutionHtml ? { solutionHtml } : {}),
      addedById: authUser.wcaId,
      addedBy: authUser.name,
      createdAt: Math.floor(Date.now() / 1000),
    });
  });

  if (!appended) return c.json({ alternatives: await alternativesToJson(alts) });

  // 另解没有「被回复者」,只通知管理员。best-effort,不连累已保存的另解。
  try {
    const { title, link } = await reconNotifyMeta(Number(id));
    await notify({
      recipients: adminRecipients(),
      kind: 'recon_alt',
      actorKey: authUser.wcaId,
      actorName: authUser.name,
      title,
      excerpt: solution,
      link,
    });
  } catch (e) {
    console.warn('[recon] alternative notify failed:', (e as Error).message);
  }

  return c.json({ alternatives: await alternativesToJson(alts) });
});

// PUT /v1/recon/:id/alternatives/:idx — 改某条另解
reconRoutes.put('/recon/:id/alternatives/:idx', async (c) => {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  checkRateLimit(getIp(c));
  const authUser = await requireAuth(c);
  const id = c.req.param('id');
  const idx = Number(c.req.param('idx'));
  const body = await c.req.json<{ solution?: string; solutionHtml?: string; expected?: unknown }>();
  assertReconWriteText(body);
  const solution = normalizeReconSolution(body.solution ?? '').trim();
  let solutionHtml: string;
  try { solutionHtml = matchingAlgHtml(solution, body.solutionHtml, text => normalizeReconSolution(text).trim()); }
  catch (error) { return c.json({ error: (error as Error).message }, 400); }
  if (!solution) return c.json({ error: 'solution required' }, 400);
  if (Buffer.byteLength(solution, 'utf8') > 65535) return c.json({ error: 'solution too long' }, 400);
  if (!Number.isInteger(idx) || idx < 0) return c.json({ error: 'Invalid alternative index' }, 400);

  const alts = await updateAlternatives(id, authUser, current => {
    assertExpectedAlternative(current[idx], body.expected);
    if (!authUser.isAdmin && current[idx].addedById !== authUser.wcaId) {
      throw new HTTPException(403, { message: 'Cannot edit others alternative' });
    }
    current[idx] = { ...current[idx], solution, solutionHtml };
  });
  return c.json({ alternatives: await alternativesToJson(alts) });
});

// DELETE /v1/recon/:id/alternatives/:idx — 删某条另解
reconRoutes.delete('/recon/:id/alternatives/:idx', async (c) => {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  checkRateLimit(getIp(c));
  const authUser = await requireAuth(c);
  const id = c.req.param('id');
  const idx = Number(c.req.param('idx'));
  if (!Number.isInteger(idx) || idx < 0) return c.json({ error: 'Invalid alternative index' }, 400);
  const body = await c.req.json<{ expected?: unknown }>().catch(() => ({} as { expected?: unknown }));

  const alts = await updateAlternatives(id, authUser, current => {
    assertExpectedAlternative(current[idx], body.expected);
    if (!authUser.isAdmin && current[idx].addedById !== authUser.wcaId) {
      throw new HTTPException(403, { message: 'Cannot delete others alternative' });
    }
    current.splice(idx, 1);
  });
  return c.json({ alternatives: await alternativesToJson(alts) });
});
