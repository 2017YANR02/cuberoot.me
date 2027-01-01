/**
 * /v1/wca/result-watch — 选手「成绩变更」端点。
 * 自动数据由 monitors/wca_past_results.ts 后台 diff 写入(source='auto');
 * 管理员可经下面的写端点手动录入/编辑变更链(source='manual')。
 *
 *   GET    /wca/result-watch/status                 监控概览
 *   GET    /wca/result-watch/changes?wcaId=&compId=&limit=  变更日志(可按选手或比赛过滤)
 *   POST   /wca/result-watch/changes                新增一条变更(手动)
 *   PUT    /wca/result-watch/changes/:id            编辑
 *   DELETE /wca/result-watch/changes/:id            管理员删除
 *
 * 写权限分两档(见 authorizeWrite):
 *   - 管理员 / X-Admin-Key:全权(任意选手、任意字段),即时生效(approved)。
 *   - 普通登录用户:
 *       · 给「自己」(user.wcaId === wca_id)标「纯罚时」(fields 仅 attempt_penalties)→ 即时(纯展示,影响有界)。
 *       · 其余 modified 提议(改成绩 / 挂比赛视频 attempt_videos 等)→ 待审核(pending),管理员批准后才生效。
 * 读端点属可变数据:浏览器短缓存;写端点 no-store。
 */
import { uniqueRecons } from '@cuberoot/shared/recon-identity';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import type { Context } from 'hono';
import { getIp } from '../utils/analytics_helpers.js';
import { query } from '../db/connection.js';
import { requireAdminOrApiKey, requireAuth, checkRateLimit } from '../utils/recon_helpers.js';
import { validateReconVideoUrls } from '@cuberoot/shared/recon-completion';
import { isPenaltyOnlyFields, isValidPenaltyArray } from '@cuberoot/shared/result-penalty';
import { visibleResultChangeSql } from '../utils/wca_result_change_visibility.js';
import { inferPlacementChangeReason, isPlacementOnlyChange, RESULT_CHANGE_CORRELATION_MS, type ReasonChange, type RoundPlacementReason } from '../utils/wca_result_change_reason.js';

export const wcaResultWatchRoutes = new Hono();

const MAX_LIMIT = 500;
const DEFAULT_LIMIT = 200;
const WCA_ID_RE = /^[0-9]{4}[A-Z]{4}[0-9]{2}$/;
const COMP_ID_RE = /^[A-Za-z0-9]{2,40}$/;
const NOTE_MAX = 1000;
const changeBodyLimit = bodyLimit({
  maxSize: 64 * 1024,
  onError: c => c.json({ error: 'Result change too large' }, 413),
});

const validResult = (v: unknown) => typeof v === 'number' && Number.isSafeInteger(v) && v >= -2 && v <= 2_147_483_647;
const validRecord = (v: unknown) => typeof v === 'string' && /^[a-zA-Z]{0,8}$/.test(v);
const validAttempts = (v: unknown): v is unknown[] => Array.isArray(v) && v.length > 0 && v.length <= 5;
const validVideo = (slot: unknown) => typeof slot === 'string' && slot.length <= 4096
  && !slot.includes('\0') && !validateReconVideoUrls(slot)
  && slot.split(/[\r\n]/).every(line => {
    if (!line.trim()) return true;
    const url = new URL(line.trim());
    return !url.username && !url.password;
  });
const videoFields = ['attempt_videos', 'attempt_video_additions', 'average_video'];
const fieldValidators = new Map<string, (value: unknown) => boolean>([
  ['best', validResult],
  ['average', validResult],
  ['pos', v => typeof v === 'number' && validResult(v) && v > 0],
  ['regional_single_record', validRecord],
  ['regional_average_record', validRecord],
  ['attempts', v => validAttempts(v) && v.every(validResult)],
  ['attempt_penalties', isValidPenaltyArray],
  ['attempt_videos', v => validAttempts(v) && v.every(validVideo)],
  ['attempt_video_additions', v => validAttempts(v) && v.every(validVideo) && v.some(s => String(s).trim())],
  ['average_video', v => validVideo(v) && !!String(v).trim()],
]);

interface ChangeField { field: string; old: unknown; new: unknown }

interface PersonRow {
  wca_id: string;
  name: string | null;
  country_iso2: string | null;
  result_count: number | null;
  checked_at: string | null;
  change_count: number | string;
}

wcaResultWatchRoutes.get('/wca/result-watch/status', async (c) => {
  c.header('Cache-Control', 'public, max-age=120, s-maxage=300, stale-while-revalidate=300');
  const persons = await query<PersonRow>(
    `SELECT wp.wca_id,
            COALESCE(s.person_name, wp.match_key) AS name,
            s.country_iso2,
            s.result_count,
            s.checked_at,
            (SELECT COUNT(*) FROM wca_result_changes ch WHERE ch.wca_id = wp.wca_id AND ${visibleResultChangeSql}) AS change_count
       FROM watched_persons wp
       LEFT JOIN wca_person_results_snapshot s ON s.wca_id = wp.wca_id
       ORDER BY change_count DESC, name ASC NULLS LAST`,
  );
  const totals = await query<{ total: string | number; pending: string | number; last_checked: string | null }>(
    `SELECT (SELECT COUNT(*) FROM wca_result_changes ch WHERE ${visibleResultChangeSql}) AS total,
            (SELECT COUNT(*) FROM wca_result_changes WHERE status = 'pending') AS pending,
            (SELECT MAX(checked_at) FROM wca_person_results_snapshot) AS last_checked`,
  );
  return c.json({
    enabled: process.env.RESULT_WATCH_ENABLED === '1',
    totalChanges: Number(totals[0]?.total ?? 0),
    pendingChanges: Number(totals[0]?.pending ?? 0),
    lastCheckedAt: totals[0]?.last_checked ?? null,
    persons: persons.map((p) => ({
      wcaId: p.wca_id,
      name: p.name,
      countryIso2: p.country_iso2,
      resultCount: p.result_count ?? null,
      checkedAt: p.checked_at,
      changeCount: Number(p.change_count ?? 0),
    })),
  });
});

interface ChangeRow {
  id: string | number;
  wca_id: string;
  result_id: string | number | null;
  competition_id: string | null;
  comp_name: string | null;
  comp_start_date: string | null;
  comp_iso2: string | null;
  event_id: string | null;
  round_type_id: string | null;
  change_type: string;
  fields: ChangeField[] | null;
  before_json: Record<string, unknown> | null;
  after_json: Record<string, unknown> | null;
  detected_at: string;
  note: string | null;
  effective_at: string | null;
  source: string | null;
  created_by: string | null;
  edited_at: string | null;
  status: string | null;
  person_name: string | null;
  person_iso2: string | null;
  placement_reason: RoundPlacementReason | null;
}

// One public, cacheable index for all WCA tables. Never return pending proposals, notes or author data.
wcaResultWatchRoutes.get('/wca/result-watch/media', async (c) => {
  const [recons, videos] = await Promise.all([
    query<Record<string, unknown>>(`SELECT id, event, comp, comp_wca_id AS "compWcaId", person, person_id AS "personId",
                  round, solve_num AS "solveNum", value, average, record_type AS "recordType",
                  video_url AS "videoUrl"
             FROM recons
            WHERE official = 'wca' AND visibility = 'public' AND person_id IS NOT NULL
              AND comp_wca_id IS NOT NULL AND (record_type <> 'timing' OR video_url <> '')
            ORDER BY id DESC`),
    query(`SELECT ch.wca_id AS "wcaId", ch.competition_id AS "compId", ch.event_id AS "eventId",
                  ch.round_type_id AS round, r.attempts, r.average, f->>'field' AS field, f->'new' AS links
             FROM wca_result_changes ch
             CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(ch.fields) = 'array' THEN ch.fields END) f
             LEFT JOIN wca_person_results r ON r.wca_id = ch.wca_id AND r.comp_id = ch.competition_id
                  AND r.event_id = ch.event_id AND r.round_type_id = ch.round_type_id
            WHERE ch.status = 'approved' AND ch.source = 'manual'
              AND f->>'field' IN ('attempt_videos', 'attempt_video_additions', 'average_video')
            ORDER BY COALESCE(ch.effective_at, ch.detected_at), ch.id`),
  ]);
  c.header('Cache-Control', recons.length || videos.length ? 'public, max-age=60, s-maxage=120' : 'no-store');
  return c.json({ recons: uniqueRecons(recons), videos });
});

wcaResultWatchRoutes.get('/wca/result-watch/changes', async (c) => {
  // An omitted filter requests the feed. An invalid filter must never broaden a query.
  const wcaId = c.req.query('wcaId')?.trim().toUpperCase();
  if (wcaId !== undefined && !WCA_ID_RE.test(wcaId)) return c.json({ error: 'invalid wcaId' }, 400);
  const compId = c.req.query('compId')?.trim();
  if (compId !== undefined && !COMP_ID_RE.test(compId)) return c.json({ error: 'invalid compId' }, 400);
  // status=pending = 审核队列(全选手待审,要新鲜);默认 = 公开视图(approved + pending,排除 rejected)。
  const pendingOnly = c.req.query('status') === 'pending';
  c.header('Cache-Control', pendingOnly
    ? 'no-cache, no-store, must-revalidate'
    : 'public, max-age=120, s-maxage=300, stale-while-revalidate=300');
  const limit = Math.min(MAX_LIMIT, Math.max(1, Number(c.req.query('limit')) || DEFAULT_LIMIT));

  const params: unknown[] = [];
  const conds: string[] = [];
  if (wcaId) { conds.push('ch.wca_id = ?'); params.push(wcaId); }
  if (compId) { conds.push('ch.competition_id = ?'); params.push(compId); }
  conds.push(pendingOnly ? "ch.status = 'pending'" : visibleResultChangeSql);
  const whereSql = `WHERE ${conds.join(' AND ')}`;
  params.push(limit);

  const rows = await query<ChangeRow>(
    `SELECT ch.id, ch.wca_id, ch.result_id, ch.competition_id,
            comp.name       AS comp_name,
            comp.start_date AS comp_start_date,
            cc.iso2         AS comp_iso2,
            ch.event_id, ch.round_type_id, ch.change_type,
            ch.fields, ch.before_json, ch.after_json, ch.detected_at,
            ch.note, ch.effective_at, ch.source, ch.created_by, ch.edited_at, ch.status, ch.placement_reason,
            COALESCE(s.person_name, wp.match_key) AS person_name,
            s.country_iso2 AS person_iso2
       FROM wca_result_changes ch
       LEFT JOIN wca_person_results_snapshot s ON s.wca_id = ch.wca_id
       LEFT JOIN watched_persons wp ON wp.wca_id = ch.wca_id
       LEFT JOIN wca_competitions comp ON comp.id = ch.competition_id
       LEFT JOIN wca_countries cc ON cc.id = comp.country_id
      ${whereSql}
      ORDER BY ch.detected_at DESC, ch.id DESC
      LIMIT ?`,
    params,
  );

  const placementRows = rows.filter(r => !r.placement_reason && isPlacementOnlyChange(r));
  // Fetch evidence independently of the public page limit and person filter.
  // Reuse the visibility predicate so republished results cannot become causes.
  const candidates = placementRows.length ? await query<ReasonChange>(
    `SELECT ch.id, ch.wca_id, ch.competition_id, ch.event_id, ch.round_type_id,
            ch.change_type, ch.before_json, ch.after_json, ch.detected_at, ch.source, ch.status,
            COALESCE(s.person_name, wp.match_key) AS person_name
       FROM wca_result_changes ch
       LEFT JOIN wca_person_results_snapshot s ON s.wca_id = ch.wca_id
       LEFT JOIN watched_persons wp ON wp.wca_id = ch.wca_id
      WHERE ch.source = 'auto' AND ch.status = 'approved' AND ${visibleResultChangeSql}
        AND EXISTS (
          SELECT 1 FROM wca_result_changes target
           WHERE target.id = ANY(?::bigint[])
             AND target.wca_id <> ch.wca_id
             AND target.competition_id = ch.competition_id
             AND target.event_id = ch.event_id
             AND target.round_type_id = ch.round_type_id
             AND ch.detected_at BETWEEN target.detected_at - (? * INTERVAL '1 millisecond')
                                    AND target.detected_at + (? * INTERVAL '1 millisecond')
        )`,
    [placementRows.map(row => Number(row.id)), RESULT_CHANGE_CORRELATION_MS, RESULT_CHANGE_CORRELATION_MS],
  ) : [];

  return c.json({
    changes: rows.map((r) => ({
      id: Number(r.id),
      wcaId: r.wca_id,
      personName: r.person_name,
      personIso2: r.person_iso2,
      resultId: r.result_id != null ? Number(r.result_id) : null,
      competitionId: r.competition_id,
      compName: r.comp_name,
      compStartDate: r.comp_start_date,
      compIso2: r.comp_iso2,
      eventId: r.event_id,
      roundTypeId: r.round_type_id,
      changeType: r.change_type,
      fields: r.fields ?? null,
      before: r.before_json ?? null,
      after: r.after_json ?? null,
      detectedAt: r.detected_at,
      note: r.note ?? null,
      effectiveAt: r.effective_at ?? null,
      source: r.source ?? 'auto',
      createdBy: r.created_by ?? null,
      editedAt: r.edited_at ?? null,
      status: r.status ?? 'approved',
      placementReason: r.placement_reason ?? inferPlacementChangeReason(r, candidates),
    })),
  });
});

// ── 管理员写端点(手动录入/编辑变更链) ─────────────────────────────────────────

interface ChangeInput {
  wcaId?: string;
  resultId?: number | string | null;
  competitionId?: string;
  eventId?: string;
  roundTypeId?: string;
  changeType?: string;
  fields?: unknown;
  note?: string | null;
  effectiveAt?: string | null;
}

interface NormalizedChange {
  wca_id: string;
  result_id: number | null;
  competition_id: string;
  event_id: string;
  round_type_id: string;
  change_type: string;
  fields: ChangeField[] | null;
  note: string | null;
  effective_at: string | null;
}

function validateChange(b: ChangeInput): { error: string } | { value: NormalizedChange } {
  if (!b || typeof b !== 'object' || typeof b.wcaId !== 'string' || typeof b.competitionId !== 'string'
    || typeof b.eventId !== 'string' || typeof b.roundTypeId !== 'string') return { error: 'invalid change' };
  if (b.changeType !== undefined && b.changeType !== 'modified' && b.changeType !== 'removed') {
    return { error: 'invalid changeType' };
  }
  const wca_id = b.wcaId.trim().toUpperCase();
  if (!WCA_ID_RE.test(wca_id)) return { error: 'invalid wcaId' };

  const competition_id = b.competitionId.trim();
  if (!COMP_ID_RE.test(competition_id)) return { error: 'invalid competitionId' };

  const event_id = b.eventId.trim();
  if (!/^[a-zA-Z0-9]{1,8}$/.test(event_id)) return { error: 'invalid eventId' };

  const round_type_id = b.roundTypeId.trim();
  if (!/^[a-zA-Z0-9]{1,4}$/.test(round_type_id)) return { error: 'invalid roundTypeId' };

  const change_type = b.changeType === 'removed' ? 'removed' : 'modified';

  let fields: ChangeField[] | null = null;
  if (change_type === 'modified') {
    if (!Array.isArray(b.fields) || b.fields.length === 0) {
      return { error: 'fields must be a non-empty array for modified' };
    }
    if (b.fields.length > fieldValidators.size) return { error: 'too many fields' };
    const out: ChangeField[] = [];
    for (const it of b.fields as unknown[]) {
      if (!it || typeof it !== 'object') return { error: 'invalid field entry' };
      const f = it as { field?: unknown; old?: unknown; new?: unknown };
      const name = f.field;
      if (typeof name !== 'string' || out.some(entry => entry.field === name)) return { error: 'invalid field' };
      const valid = fieldValidators.get(name);
      if (!valid || (f.old == null && f.new == null)
        || (f.old != null && !valid(f.old)) || (f.new != null && !valid(f.new))) {
        return { error: 'invalid field value' };
      }
      out.push({ field: name, old: f.old ?? null, new: f.new ?? null });
    }
    fields = out;
  }

  let result_id: number | null = null;
  if (b.resultId != null) {
    // PostgreSQL bigint identifiers may reach the editor as decimal strings.
    const id = typeof b.resultId === 'string' && /^\d+$/.test(b.resultId) ? Number(b.resultId) : b.resultId;
    if (typeof id !== 'number' || !Number.isSafeInteger(id) || id < 1) return { error: 'invalid resultId' };
    result_id = id;
  }

  let note: string | null = null;
  if (b.note != null && b.note !== '') {
    if (typeof b.note !== 'string') return { error: 'note must be a string' };
    if (b.note.length > NOTE_MAX || b.note.includes('\0')) return { error: 'invalid note' };
    note = b.note.trim();
  }

  let effective_at: string | null = null;
  if (b.effectiveAt != null && b.effectiveAt !== '') {
    if (typeof b.effectiveAt !== 'string' || b.effectiveAt.length > 64) return { error: 'effectiveAt must be a string' };
    const t = Date.parse(b.effectiveAt);
    if (Number.isNaN(t)) return { error: 'invalid effectiveAt' };
    effective_at = new Date(t).toISOString();
  }

  return {
    value: { wca_id, result_id, competition_id, event_id, round_type_id, change_type, fields, note, effective_at },
  };
}

// 登录身份:管理员 / X-Admin-Key = isAdmin;其余登录用户 = 普通用户(提议需审核)。
async function authenticateActor(c: Context): Promise<{ wcaId: string; isAdmin: boolean }> {
  const key = c.req.header('X-Admin-Key');
  const expected = process.env.ADMIN_API_KEY;
  if (key && expected && key === expected) return { wcaId: '__api_key__', isAdmin: true };
  const user = await requireAuth(c); // 未登录 / 被封 → throw(onError 映 401/403)
  return { wcaId: user.wcaId, isAdmin: user.isAdmin };
}

// 本人对自己成绩的纯罚时改动 = 即时生效快速通道(纯展示、低风险,见 [[project_result_change_manual_edit]])。
function isInstantSelfPenalty(actorWcaId: string, change: NormalizedChange): boolean {
  return change.change_type === 'modified'
    && change.wca_id === actorWcaId
    && isPenaltyOnlyFields(change.fields);
}

async function readChange(c: Context, actorId: string) {
  const res = validateChange(await c.req.json<ChangeInput>().catch(() => ({})));
  if ('error' in res) return c.json({ error: res.error }, 400);
  const f = res.value;
  // Local accounts can have a synthetic owner key. Only the authenticated WCA identity counts.
  if (f.fields?.some(field => videoFields.includes(field.field)) && !WCA_ID_RE.test(actorId)) {
    return c.json({ error: 'A linked WCA ID is required to add videos' }, 403);
  }
  return f;
}

// POST /wca/result-watch/changes — 新增(管理员=即时;本人+2=即时;其余登录用户=待审核提议)
wcaResultWatchRoutes.post('/wca/result-watch/changes', changeBodyLimit, async (c) => {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  checkRateLimit(getIp(c));
  const actor = await authenticateActor(c);

  const f = await readChange(c, actor.wcaId);
  if (f instanceof Response) return f;

  let status: 'approved' | 'pending';
  if (actor.isAdmin) {
    status = 'approved';
  } else {
    if (f.change_type !== 'modified') return c.json({ error: 'Only admins can propose removals' }, 403);
    status = isInstantSelfPenalty(actor.wcaId, f) ? 'approved' : 'pending';
  }

  const inserted = await query<{ id: number | string }>(
    `INSERT INTO wca_result_changes
       (wca_id, result_id, competition_id, event_id, round_type_id, change_type,
        fields, note, effective_at, source, created_by, status, detected_at)
     VALUES (?, ?, ?, ?, ?, ?, ?::jsonb, ?, ?, 'manual', ?, ?, NOW())
     RETURNING id`,
    [
      f.wca_id, f.result_id, f.competition_id, f.event_id, f.round_type_id, f.change_type,
      f.fields, f.note, f.effective_at, actor.wcaId, status,
    ],
  );
  return c.json({ ok: true, id: Number(inserted[0].id), status });
});

// PUT /wca/result-watch/changes/:id — 编辑
wcaResultWatchRoutes.put('/wca/result-watch/changes/:id', changeBodyLimit, async (c) => {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  checkRateLimit(getIp(c));
  const actor = await authenticateActor(c);

  const id = Number(c.req.param('id'));
  if (!Number.isFinite(id)) return c.json({ error: 'invalid id' }, 400);

  const f = await readChange(c, actor.wcaId);
  if (f instanceof Response) return f;

  if (!actor.isAdmin) {
    if (f.change_type !== 'modified') return c.json({ error: 'Only admins can propose removals' }, 403);
    const ex = await query<{
      wca_id: string; change_type: string; fields: ChangeField[] | null; status: string;
      created_by: string | null; competition_id: string | null; event_id: string | null; round_type_id: string | null;
    }>(
      `SELECT wca_id, change_type, fields, status, created_by, competition_id, event_id, round_type_id
         FROM wca_result_changes WHERE id = ?`,
      [id],
    );
    if (ex.length === 0) return c.json({ error: 'Not found' }, 404);
    const row = ex[0];
    // 不允许借更新把记录改贴到别的比赛/项目/轮次。
    const sameRound = row.competition_id === f.competition_id && row.event_id === f.event_id && row.round_type_id === f.round_type_id;
    // (a) 本人 +2 即时记录的逐次折叠:本人自己的、当前 approved、两侧纯罚时。
    const instantPenaltyFold = row.status === 'approved'
      && row.wca_id === actor.wcaId && isPenaltyOnlyFields(row.fields)
      && isInstantSelfPenalty(actor.wcaId, f);
    // (b) 编辑自己尚未审核的提议:created_by 是自己、仍 pending、目标选手不变。
    const ownPendingEdit = row.status === 'pending'
      && row.created_by === actor.wcaId && f.wca_id === row.wca_id;
    if (!sameRound || (!instantPenaltyFold && !ownPendingEdit)) {
      return c.json({ error: 'You can only edit your own pending proposals or +2 penalties' }, 403);
    }
    // UPDATE 不动 status:instant 记录保持 approved,pending 提议保持 pending。
  }

  const updated = await query<{ id: number | string }>(
    `UPDATE wca_result_changes SET
       wca_id = ?, result_id = ?, competition_id = ?, event_id = ?, round_type_id = ?,
       change_type = ?, fields = ?::jsonb, note = ?, effective_at = ?, edited_at = NOW(),
       placement_reason = NULL, placement_reason_checked_at = NULL
     WHERE id = ?
     RETURNING id`,
    [
      f.wca_id, f.result_id, f.competition_id, f.event_id, f.round_type_id,
      f.change_type, f.fields, f.note, f.effective_at, id,
    ],
  );
  if (updated.length === 0) return c.json({ error: 'Not found' }, 404);
  return c.json({ ok: true, id });
});

// DELETE /wca/result-watch/changes/:id
wcaResultWatchRoutes.delete('/wca/result-watch/changes/:id', async (c) => {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  checkRateLimit(getIp(c));
  const actor = await authenticateActor(c);

  const id = Number(c.req.param('id'));
  if (!Number.isFinite(id)) return c.json({ error: 'invalid id' }, 400);

  if (!actor.isAdmin) {
    // 普通用户只能撤回自己尚未审核的提议。
    const ex = await query<{ created_by: string | null; status: string }>(
      'SELECT created_by, status FROM wca_result_changes WHERE id = ?', [id],
    );
    if (ex.length === 0) return c.json({ error: 'Not found' }, 404);
    if (ex[0].created_by !== actor.wcaId || ex[0].status !== 'pending') {
      return c.json({ error: 'You can only withdraw your own pending proposals' }, 403);
    }
  }

  const deleted = await query<{ id: number | string }>(
    'DELETE FROM wca_result_changes WHERE id = ? RETURNING id',
    [id],
  );
  if (deleted.length === 0) return c.json({ error: 'Not found' }, 404);
  return c.json({ ok: true });
});

// POST /wca/result-watch/changes/:id/approve|reject — 管理员审核待审提议
async function moderate(c: Context, status: 'approved' | 'rejected') {
  c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  checkRateLimit(getIp(c));
  await requireAdminOrApiKey(c);
  const id = Number(c.req.param('id'));
  if (!Number.isFinite(id)) return c.json({ error: 'invalid id' }, 400);
  const updated = await query<{ id: number | string }>(
    'UPDATE wca_result_changes SET status = ?, edited_at = NOW() WHERE id = ? RETURNING id',
    [status, id],
  );
  if (updated.length === 0) return c.json({ error: 'Not found' }, 404);
  return c.json({ ok: true, id, status });
}
wcaResultWatchRoutes.post('/wca/result-watch/changes/:id/approve', (c) => moderate(c, 'approved'));
wcaResultWatchRoutes.post('/wca/result-watch/changes/:id/reject', (c) => moderate(c, 'rejected'));
