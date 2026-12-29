import { sessionFetch } from '@/lib/session-fetch';
// 选手「成绩变更」客户端 — 读 + 管理员写 /v1/wca/result-watch/*。
// 自动数据由 server monitors/wca_past_results.ts diff 写入(source='auto');
// 管理员可手动录入/编辑变更链(source='manual')。

import { apiUrl } from './api-base';
import { authHeaders } from './admin-api';
import { formatWcaResult, type ResultKind } from './wca-format-result';
import { computeWcaBestAverage, canRecompute } from './wca-compute';
import type { WcaResultRow } from './wca-person-api';

/** An unchanged official row with a new ID is a republication, not a cancellation. */
export function isReplacedResultRemoval(change: ResultChange, results: readonly WcaResultRow[]): boolean {
  const old = change.before;
  if (change.source !== 'auto' || change.changeType !== 'removed' || !old || change.resultId == null) return false;
  return results.some(row => !row.live && row.id != null && row.id !== change.resultId
    && row.competition_id === old.c && row.event_id === old.e && row.round_type_id === old.r
    && row.format_id === old.f && row.best === old.b && row.average === old.a && row.pos === old.p
    && (row.regional_single_record ?? null) === old.rs && (row.regional_average_record ?? null) === old.ra
    && row.attempts.length === old.at.length && row.attempts.every((value, index) => value === old.at[index]));
}

export interface ResultWatchPerson {
  wcaId: string;
  name: string | null;
  countryIso2: string | null;
  resultCount: number | null;
  checkedAt: string | null;
  changeCount: number;
}

export interface ResultWatchStatus {
  enabled: boolean;
  totalChanges: number;
  pendingChanges?: number;
  lastCheckedAt: string | null;
  persons: ResultWatchPerson[];
}

/** 单条成绩的可变字段指纹(server fingerprint,短键)。 */
export interface ResultFingerprint {
  c: string;          // competition_id
  e: string;          // event_id
  r: string;          // round_type_id
  f: string;          // format_id
  b: number;          // best
  a: number;          // average
  p: number;          // pos
  at: number[];       // attempts
  rs: string | null;  // regional_single_record
  ra: string | null;  // regional_average_record
}

export interface ResultChangeField {
  field: string;
  old: unknown;
  new: unknown;
}

interface PlacementChangeEvidence {
  wcaId: string;
  personName: string | null;
  oldPlace: number | null;
  newPlace: number | null;
}

type PlacementChangeReason = {
  kind: 'inferred' | 'round_comparison' | 'unknown';
  causes: (PlacementChangeEvidence & {
    changeType: 'modified' | 'removed' | 'added';
    field: 'average' | 'best';
    oldValue: number | null;
    newValue: number | null;
  })[];
} | {
  kind: 'head_to_head_single_order';
  causes: (PlacementChangeEvidence & { best: number; newPlace: number })[];
};

export interface ResultChange {
  id: number;
  wcaId: string;
  personName: string | null;
  personIso2: string | null;
  resultId: number | null;
  competitionId: string | null;
  compName: string | null;
  compStartDate: string | null;
  compIso2: string | null;
  eventId: string | null;
  roundTypeId: string | null;
  changeType: 'removed' | 'modified';
  fields: ResultChangeField[] | null;
  before: ResultFingerprint | null;
  after: ResultFingerprint | null;
  detectedAt: string;
  note: string | null;
  effectiveAt: string | null;
  source: 'auto' | 'manual';
  createdBy: string | null;
  editedAt: string | null;
  // approved=已生效(自动/管理员/本人+2);pending=待审核(任何登录用户的提议);rejected=已驳回(端点已过滤)。
  status: 'approved' | 'pending' | 'rejected';
  placementReason?: PlacementChangeReason | null;
}

/** 一条变更是否已生效(进有效值)。缺省/approved 视为已生效;pending/rejected 不算。 */
export function isApprovedChange(c: ResultChange): boolean {
  return c.status !== 'pending' && c.status !== 'rejected';
}

/** 一行变更链按状态拆分:approved 进有效值显示;pending 仅作「待审核」标记。 */
export function splitChainByStatus(
  chain: ResultChange[] | undefined,
): { approved: ResultChange[]; pending: ResultChange[] } {
  const approved: ResultChange[] = [];
  const pending: ResultChange[] = [];
  for (const c of chain ?? []) {
    if (c.status === 'pending') pending.push(c);
    else if (c.status !== 'rejected') approved.push(c); // 缺省/approved 都视为已生效
  }
  return { approved, pending };
}

export async function fetchResultWatchStatus(signal?: AbortSignal, refresh = false): Promise<ResultWatchStatus> {
  const url = '/v1/wca/result-watch/status?v=2' + (refresh ? '&_t=' + Date.now() : '');
  const res = await sessionFetch(apiUrl(url), { signal, cache: refresh ? 'no-store' : 'default' });
  if (!res.ok) throw new Error(`result-watch/status ${res.status}`);
  return (await res.json()) as ResultWatchStatus;
}

export async function fetchResultChanges(
  wcaId: string | null,
  limit = 300,
  signal?: AbortSignal,
  noStore = false,
): Promise<ResultChange[]> {
  const qs = new URLSearchParams();
  qs.set('v', '3');
  if (wcaId) qs.set('wcaId', wcaId);
  qs.set('limit', String(limit));
  if (noStore) qs.set('_t', String(Date.now()));
  const res = await sessionFetch(apiUrl(`/v1/wca/result-watch/changes?${qs.toString()}`), {
    signal,
    ...(noStore ? { cache: 'no-store' as RequestCache } : {}),
  });
  if (!res.ok) throw new Error(`result-watch/changes ${res.status}`);
  const j = (await res.json()) as { changes?: ResultChange[] };
  return j.changes ?? [];
}

/** 审核队列:拉全部待审核(pending)提议,管理员页用(no-store,要新鲜)。 */
export async function fetchPendingChanges(limit = 300, signal?: AbortSignal): Promise<ResultChange[]> {
  const res = await sessionFetch(apiUrl(`/v1/wca/result-watch/changes?status=pending&limit=${limit}&_t=${Date.now()}`), {
    signal,
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`pending changes ${res.status}`);
  const j = (await res.json()) as { changes?: ResultChange[] };
  return j.changes ?? [];
}

/** 按比赛拉全场变更(comp 直播页用,一次取一个比赛所有选手)。 */
export async function fetchResultChangesByComp(
  compId: string,
  limit = 500,
  signal?: AbortSignal,
  noStore = false,
): Promise<ResultChange[]> {
  const qs = new URLSearchParams({ compId, limit: String(limit), v: '3' });
  if (noStore) qs.set('_t', String(Date.now()));
  const res = await sessionFetch(apiUrl(`/v1/wca/result-watch/changes?${qs.toString()}`), {
    signal,
    ...(noStore ? { cache: 'no-store' as RequestCache } : {}),
  });
  if (!res.ok) throw new Error(`result-watch/changes ${res.status}`);
  const j = (await res.json()) as { changes?: ResultChange[] };
  return j.changes ?? [];
}

// ── 管理员写(手动录入/编辑变更链) ─────────────────────────────────────────────

export interface ResultChangeInput {
  wcaId: string;
  resultId?: number | null;
  competitionId: string;
  eventId: string;
  roundTypeId: string;
  changeType?: 'modified' | 'removed';
  fields?: ResultChangeField[];
  note?: string | null;
  effectiveAt?: string | null;
}

async function writeChange(method: 'POST' | 'PUT', path: string, input: ResultChangeInput): Promise<unknown> {
  const res = await sessionFetch(apiUrl(path), {
    method,
    headers: authHeaders(),
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const j = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(j.error ?? `${method} ${path} ${res.status}`);
  }
  return res.json();
}

export async function createResultChange(input: ResultChangeInput): Promise<number> {
  const j = (await writeChange('POST', '/v1/wca/result-watch/changes', input)) as { id?: number };
  return Number(j.id ?? 0);
}

export async function updateResultChange(id: number, input: ResultChangeInput): Promise<void> {
  await writeChange('PUT', `/v1/wca/result-watch/changes/${id}`, input);
}

export async function deleteResultChange(id: number): Promise<void> {
  const res = await sessionFetch(apiUrl(`/v1/wca/result-watch/changes/${id}`), {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(`delete change ${res.status}`);
}

// 管理员审核:批准(→ approved 上线)/ 驳回(→ rejected 隐藏)。
async function moderateChange(id: number, action: 'approve' | 'reject'): Promise<void> {
  const res = await sessionFetch(apiUrl(`/v1/wca/result-watch/changes/${id}/${action}`), {
    method: 'POST',
    headers: authHeaders(),
  });
  if (!res.ok) {
    const j = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(j.error ?? `${action} ${res.status}`);
  }
}
export const approveResultChange = (id: number) => moderateChange(id, 'approve');
export const rejectResultChange = (id: number) => moderateChange(id, 'reject');

/** 输入框按字段类型解释最少步，不能从有无小数点推断单次或平均。 */
export function parseHumanResult(input: string, eventId: string, kind: ResultKind = 'single'): number | null {
  const s = input.trim().toUpperCase();
  if (s === 'DNF') return -1;
  if (s === 'DNS') return -2;
  const fmc = eventId === '333fm';
  const m = s.match(/^(?:(\d+):)?(\d+)(?:\.(\d{1,2}))?$/);
  if (!m || (fmc && m[1])) return null;
  if (fmc && kind === 'single') {
    const moves = Number(m[2]);
    return !m[3] && moves > 0 && Number.isSafeInteger(moves) ? moves : null;
  }
  const value = (Number(m[1] ?? 0) * 60 + Number(m[2])) * 100 + Number((m[3] ?? '').padEnd(2, '0'));
  return value > 0 && Number.isSafeInteger(value) ? value : null;
}

export function resultInputHint(eventId: string) {
  return eventId === '333fm'
    ? { zh: '单次请输入正整数步数，平均请输入正数，最多两位小数。也可填 DNF 或 DNS。', en: 'Enter positive whole moves for singles or positive averages with up to two decimals. DNF and DNS are also accepted.' }
    : { zh: '请输入大于零的时间（如 1:23.45）、DNF 或 DNS。', en: 'Enter a positive time (e.g. 1:23.45), DNF or DNS.' };
}

/** 单行成绩 → 变更记录的匹配键(comp | event | 归一轮次)。选手页按人拉取,故无需带人。 */
export function rowChangeKey(competitionId: string, eventId: string, roundTypeId: string | null): string {
  return `${competitionId}|${eventId}|${canonicalRound(roundTypeId) ?? roundTypeId ?? ''}`;
}

/** comp 直播页匹配键(wcaId | event | 归一轮次):一个轮次多名选手,必须带人区分。 */
export function personRoundChangeKey(wcaId: string, eventId: string, roundTypeId: string | null): string {
  return `${wcaId}|${eventId}|${canonicalRound(roundTypeId) ?? roundTypeId ?? ''}`;
}

/** 把变更列表按行键索引,供成绩表逐行查命中。 */
export function buildRowChangeMap(changes: ResultChange[]): Map<string, ResultChange> {
  const m = new Map<string, ResultChange>();
  for (const c of changes) {
    if (!c.competitionId || !c.eventId) continue;
    // 同一行可能有多条历史变更:保留最新一条(端点已按 detected_at 倒序返回 → 首条即最新)。
    const k = rowChangeKey(c.competitionId, c.eventId, c.roundTypeId);
    if (!m.has(k)) m.set(k, c);
  }
  return m;
}

/** 取某变更里指定字段的旧值(用于表格内划掉旧成绩);无该字段返回 null。 */
export function changeOldValue(change: ResultChange, field: 'best' | 'average'): number | null {
  const f = (change.fields ?? []).find((x) => x.field === field);
  return f ? Number(f.old) : null;
}

/** 变更链排序键:真实发生时间优先(effectiveAt),缺失退化 detectedAt。 */
function changeOrderTs(c: ResultChange): number {
  const t = Date.parse(c.effectiveAt ?? c.detectedAt);
  return Number.isNaN(t) ? 0 : t;
}

/**
 * 把变更列表按行键索引为「变更链」:同一行(comp|event|轮次)的多条变更,
 * 按发生时间升序排成数组(支持同一成绩多次更改)。
 */
export function buildRowChangeListMap(changes: ResultChange[]): Map<string, ResultChange[]> {
  const m = new Map<string, ResultChange[]>();
  for (const c of changes) {
    if (!c.competitionId || !c.eventId) continue;
    const k = rowChangeKey(c.competitionId, c.eventId, c.roundTypeId);
    const arr = m.get(k);
    if (arr) arr.push(c);
    else m.set(k, [c]);
  }
  for (const arr of m.values()) arr.sort((a, b) => changeOrderTs(a) - changeOrderTs(b));
  return m;
}

/** comp 直播页用:按 (wcaId | event | 轮次) 索引变更链(区分同轮多名选手)。 */
export function buildPersonRoundChangeListMap(changes: ResultChange[]): Map<string, ResultChange[]> {
  const m = new Map<string, ResultChange[]>();
  for (const c of changes) {
    if (!c.eventId) continue;
    const k = personRoundChangeKey(c.wcaId, c.eventId, c.roundTypeId);
    const arr = m.get(k);
    if (arr) arr.push(c);
    else m.set(k, [c]);
  }
  for (const arr of m.values()) arr.sort((a, b) => changeOrderTs(a) - changeOrderTs(b));
  return m;
}

/**
 * 一条变更链里某数值字段被历次更正前的旧值序列(oldest→newest),
 * 用于行内依次划线:[78, 283] → ~~0.78~~ ~~2.83~~,当前值加粗在后。
 */
export function changeChainOldValues(
  changes: ResultChange[] | undefined,
  field: 'best' | 'average' | 'pos',
): number[] {
  const out: number[] = [];
  for (const c of (changes ?? []).filter(isApprovedChange)) {
    if (c.changeType !== 'modified') continue;
    const f = (c.fields ?? []).find((x) => x.field === field);
    if (f && f.old != null) out.push(Number(f.old));
  }
  return out;
}

// ── 行内改成绩:当前有效值(WCA 值叠加变更链最新值)+ 自动重算录入 ───────────────

/** 数值字段的当前有效值 = 变更链最新一条的 new(若有),否则 WCA 原值。 */
export function effectiveFieldValue(
  changes: ResultChange[] | undefined,
  field: 'best' | 'average' | 'pos',
  fallback: number,
): number {
  const approved = (changes ?? []).filter(isApprovedChange);
  for (let i = approved.length - 1; i >= 0; i--) {
    const f = (approved[i].fields ?? []).find((x) => x.field === field);
    if (f && f.new != null && !Array.isArray(f.new)) return Number(f.new);
  }
  return fallback;
}

/** 各次成绩的当前有效数组 = 变更链最新 attempts 的 new(若有),否则 WCA 原数组。 */
export function effectiveAttempts(
  changes: ResultChange[] | undefined,
  fallback: number[],
): number[] {
  const approved = (changes ?? []).filter(isApprovedChange);
  for (let i = approved.length - 1; i >= 0; i--) {
    const f = (approved[i].fields ?? []).find((x) => x.field === 'attempts');
    if (f && Array.isArray(f.new)) return (f.new as unknown[]).map(Number);
  }
  return fallback;
}

/** 某一次成绩(index)历次被改前的旧值序列,用于该次行内划线。 */
export function attemptOldValues(changes: ResultChange[] | undefined, index: number): number[] {
  const out: number[] = [];
  {
    for (const c of (changes ?? []).filter(isApprovedChange)) {
      const f = (c.fields ?? []).find((x) => x.field === 'attempts');
      if (f && Array.isArray(f.old) && Array.isArray(f.new)) {
        const o = Number((f.old as unknown[])[index]);
        const n = Number((f.new as unknown[])[index]);
        if (Number.isFinite(o) && o !== n) out.push(o);
      }
    }
  }
  return out;
}

export interface AttemptEditTarget {
  wcaId: string;
  competitionId: string;
  eventId: string;
  roundTypeId: string;
  resultId?: number | null;
}

/**
 * 行内改某一次成绩 → 自动按 WCA 规则重算单次/平均 → 录入一条变更
 * (fields 含 attempts,以及实际变动的 best/average)。MBLD 等不重算,只记 attempts。
 */
export async function recordAttemptEdit(p: {
  target: AttemptEditTarget;
  currentAttempts: number[];
  currentBest: number;
  currentAverage: number;
  index: number;
  newValue: number;
  note?: string | null;
}): Promise<void> {
  const { target, currentAttempts, currentBest, currentAverage, index, newValue, note } = p;
  if (currentAttempts[index] === newValue) return;
  const newAttempts = currentAttempts.slice();
  newAttempts[index] = newValue;

  const fields: ResultChangeField[] = [{ field: 'attempts', old: currentAttempts, new: newAttempts }];
  if (canRecompute(target.eventId)) {
    const { best, average } = computeWcaBestAverage(newAttempts, target.eventId);
    if (best !== currentBest) fields.push({ field: 'best', old: currentBest, new: best });
    if (average != null && average !== currentAverage) {
      fields.push({ field: 'average', old: currentAverage, new: average });
    }
  }
  await createResultChange({
    wcaId: target.wcaId,
    competitionId: target.competitionId,
    eventId: target.eventId,
    roundTypeId: target.roundTypeId,
    resultId: target.resultId ?? null,
    changeType: 'modified',
    fields,
    note: note ?? null,
  });
}

/**
 * 组装「补录原始值」变更的 fields(纯函数,便于测试)。
 * baseOld = 已有 backfill 记录累积的 old 数组(逐次补录会更新同一条记录);无则从当前数组起。
 * 旧 = 当前数组里把第 index 位换成原始值;新 = 当前 live 数组(当前值不变)。
 * 原始单次/平均按 WCA 规则从拼好的旧数组重算,新单次/平均取权威 live。
 */
export function buildOriginalBackfillFields(p: {
  currentAttempts: number[];
  currentBest: number;
  currentAverage: number;
  eventId: string;
  index: number;
  originalValue: number;
  baseOld?: number[];
}): ResultChangeField[] {
  const { currentAttempts, currentBest, currentAverage, eventId, index, originalValue } = p;
  const oldArr = (p.baseOld ?? currentAttempts).slice();
  oldArr[index] = originalValue;
  return buildRoundBackfillFields(oldArr, { currentAttempts, currentBest, currentAverage, eventId });
}

/** 整轮和逐次回填共用。当前官方平均为 0 表示未出成绩，DNF 则要保留变更。 */
export function buildRoundBackfillFields(oldArr: number[], target: {
  currentAttempts: number[];
  currentBest?: number | null;
  currentAverage?: number | null;
  eventId: string;
}): ResultChangeField[] {
  const { currentAttempts, currentBest, currentAverage, eventId } = target;
  const fields: ResultChangeField[] = [{ field: 'attempts', old: oldArr, new: currentAttempts.slice() }];
  if (canRecompute(eventId)) {
    const o = computeWcaBestAverage(oldArr, eventId);
    if (currentBest != null && o.best !== currentBest) fields.push({ field: 'best', old: o.best, new: currentBest });
    if (currentAverage != null && currentAverage !== 0 && o.average != null && o.average !== currentAverage) {
      fields.push({ field: 'average', old: o.average, new: currentAverage });
    }
  }
  return fields;
}

/**
 * 行内补录某一次成绩的「更正前原始值」→ 当前值不变,旧值划线留在前面。
 * 逐次补录折进同一条 backfill 变更(以 attempts.new===当前数组 识别),保持单条事件 + 单次/平均一致。
 */
export async function recordAttemptOriginal(p: {
  target: AttemptEditTarget;
  currentAttempts: number[];
  currentBest: number;
  currentAverage: number;
  index: number;
  originalValue: number;
  existingChain?: ResultChange[];
  note?: string | null;
  propose?: boolean;   // 非管理员提议:不折叠进既有(approved)记录,始终新建一条 pending。
}): Promise<void> {
  const { target, currentAttempts, index, originalValue, existingChain, note } = p;
  if (currentAttempts[index] === originalValue) return;
  const eq = (a: unknown, b: number[]) =>
    Array.isArray(a) && a.length === b.length && a.every((v, k) => Number(v) === b[k]);
  const existing = p.propose ? undefined : (existingChain ?? []).find(
    (c) => c.changeType === 'modified' && (c.fields ?? []).some((f) => f.field === 'attempts' && eq(f.new, currentAttempts)),
  );
  const baseOld = existing
    ? ((existing.fields ?? []).find((f) => f.field === 'attempts')?.old as unknown[] | undefined)?.map(Number)
    : undefined;
  const fields = buildOriginalBackfillFields({
    currentAttempts: p.currentAttempts,
    currentBest: p.currentBest,
    currentAverage: p.currentAverage,
    eventId: target.eventId,
    index,
    originalValue,
    baseOld,
  });
  // 补录时若给了原因就更新;逐次折进同一条记录,空原因不抹掉已有的。
  const input: ResultChangeInput = {
    wcaId: target.wcaId,
    competitionId: target.competitionId,
    eventId: target.eventId,
    roundTypeId: target.roundTypeId,
    resultId: target.resultId ?? null,
    changeType: 'modified',
    fields,
    note: note ?? (existing?.note ?? null),
  };
  if (existing) await updateResultChange(existing.id, input);
  else await createResultChange(input);
}

// ── 罚时标注:成绩值本身正确(已含 +2),仅展开为 base + 罚时(纯展示,不重算单次/平均) ──

/** 罚时记录的原因(note):变更链里最新一条含 attempt_penalties 字段的记录的 note。 */
export function effectiveAttemptPenaltyNote(changes: ResultChange[] | undefined): string | null {
  const approved = (changes ?? []).filter(isApprovedChange);
  for (let i = approved.length - 1; i >= 0; i--) {
    if ((approved[i].fields ?? []).some((x) => x.field === 'attempt_penalties')) return approved[i].note ?? null;
  }
  return null;
}

/** 各次成绩的有效罚时数组(厘秒,index 对齐 attempts)= 变更链最新 attempt_penalties。 */
export function effectiveAttemptPenalties(changes: ResultChange[] | undefined): number[] {
  const approved = (changes ?? []).filter(isApprovedChange);
  for (let i = approved.length - 1; i >= 0; i--) {
    const f = (approved[i].fields ?? []).find((x) => x.field === 'attempt_penalties');
    if (f && Array.isArray(f.new)) return (f.new as unknown[]).map(Number);
  }
  return [];
}

/**
 * 行内标注某一次成绩的罚时(+2 等)→ 成绩值不变,展示拆成 base + 罚时。
 * penaltyCs=0 清除该次罚时。逐次折进同一条 penalty 记录(以含 attempt_penalties 字段识别)。
 */
export async function recordAttemptPenalty(p: {
  target: AttemptEditTarget;
  currentAttempts: number[];
  index: number;
  penaltyCs: number;
  existingChain?: ResultChange[];
  note?: string | null;
  propose?: boolean;   // 非本人提议罚时:不折叠进既有(approved)记录,始终新建一条 pending。
}): Promise<void> {
  const { target, currentAttempts, index, penaltyCs, existingChain, note } = p;
  const existing = p.propose ? undefined : (existingChain ?? []).find(
    (c) => c.changeType === 'modified' && (c.fields ?? []).some((f) => f.field === 'attempt_penalties'),
  );
  const basePen = existing
    ? ((existing.fields ?? []).find((f) => f.field === 'attempt_penalties')?.new as unknown[] | undefined)?.map(Number)
    : undefined;
  const arr = (basePen ?? currentAttempts.map(() => 0)).slice();
  while (arr.length < currentAttempts.length) arr.push(0);
  arr[index] = penaltyCs;
  const input: ResultChangeInput = {
    wcaId: target.wcaId,
    competitionId: target.competitionId,
    eventId: target.eventId,
    roundTypeId: target.roundTypeId,
    resultId: target.resultId ?? null,
    changeType: 'modified',
    fields: [{ field: 'attempt_penalties', old: null, new: arr }],
    note: note ?? (existing?.note ?? null),
  };
  if (existing) await updateResultChange(existing.id, input);
  else await createResultChange(input);
}

// ── 比赛视频:每把成绩挂视频链接(逐把,index 对齐 attempts)。纯链接,不重算任何成绩。 ──
// 任何登录用户可提议(→ pending),管理员即时(→ approved)。与 recon 双向联动:
// 复盘已有 videoUrl 在弹窗里以封面展示;在弹窗里填的链接 → /recon/submit 预填。

/** 各把的有效视频(已批准)= 变更链最新 attempt_videos 的 new(逐把字符串,可多行)。 */
export function effectiveAttemptVideos(changes: ResultChange[] | undefined): string[] {
  const approved = (changes ?? []).filter(isApprovedChange);
  for (let i = approved.length - 1; i >= 0; i--) {
    const f = (approved[i].fields ?? []).find((x) => x.field === 'attempt_videos');
    if (f && Array.isArray(f.new)) return (f.new as unknown[]).map((v) => String(v ?? ''));
  }
  return [];
}

/** 各把的待审核视频(pending 提议,跨多条提议按 index 取并集,多行合并)。 */
export function pendingAttemptVideos(changes: ResultChange[] | undefined): string[] {
  const out: string[] = [];
  for (const c of changes ?? []) {
    if (c.status !== 'pending') continue;
    const f = (c.fields ?? []).find((x) => x.field === 'attempt_videos');
    if (!f || !Array.isArray(f.new)) continue;
    (f.new as unknown[]).forEach((v, i) => {
      const s = String(v ?? '').trim();
      if (!s) return;
      out[i] = out[i] ? `${out[i]}\n${s}` : s;
    });
  }
  return out;
}

/**
 * 给某一把成绩挂视频链接 → 记一条变更(fields 含 attempt_videos,逐把数组)。
 * 基底取当前已批准视频(保留他把),把第 index 把设为给定链接(空串=清除)。
 * propose=true(非管理员)始终新建 pending;否则折进既有 approved 记录。
 */
export async function recordAttemptVideos(p: {
  target: AttemptEditTarget;
  currentAttempts: number[];
  index: number;
  videoUrl: string;
  existingChain?: ResultChange[];
  note?: string | null;
  propose?: boolean;
}): Promise<void> {
  const { target, currentAttempts, index, videoUrl, existingChain, note } = p;
  const arr = effectiveAttemptVideos(existingChain).slice();
  while (arr.length < currentAttempts.length) arr.push('');
  arr[index] = videoUrl.trim();
  const existing = p.propose ? undefined : (existingChain ?? []).find(
    (c) => c.changeType === 'modified' && isApprovedChange(c)
      && (c.fields ?? []).some((f) => f.field === 'attempt_videos'),
  );
  const input: ResultChangeInput = {
    wcaId: target.wcaId,
    competitionId: target.competitionId,
    eventId: target.eventId,
    roundTypeId: target.roundTypeId,
    resultId: target.resultId ?? null,
    changeType: 'modified',
    fields: [{ field: 'attempt_videos', old: null, new: arr }],
    note: note ?? (existing?.note ?? null),
  };
  if (existing) await updateResultChange(existing.id, input);
  else await createResultChange(input);
}

/** WCA round_type_id 归一到 4 个轮次桶('1'/'2'/'3'/'f'),含 combined / cutoff 变体。 */
export function canonicalRound(id: string | null | undefined): '1' | '2' | '3' | 'f' | null {
  switch (id) {
    case '1': case 'b': case 'd': return '1';
    case '2': case 'e': return '2';
    case '3': case 'g': return '3';
    case 'f': case 'c': case 'h': return 'f';
    default: return null;
  }
}

/** 变更字段值 → 展示字符串。result-watch 页与选手页变更面板共用。 */
export function formatChangeFieldValue(field: string, value: unknown, eventId: string): string {
  if (field === 'best') return formatWcaResult(Number(value), eventId, 'single');
  if (field === 'average') return formatWcaResult(Number(value), eventId, 'average');
  if (field === 'attempts') {
    const arr = Array.isArray(value) ? (value as number[]) : [];
    if (arr.length === 0) return '—';
    return arr.map((v) => formatWcaResult(Number(v), eventId, 'single')).join('  ');
  }
  if (field === 'attempt_penalty') return Number(value) > 0 ? `+${Math.round(Number(value) / 100)}` : '—';
  if (field === 'attempt_penalties') {
    const arr = Array.isArray(value) ? (value as number[]) : [];
    const parts = arr.map((p, i) => (Number(p) > 0 ? `#${i + 1} ${formatChangeFieldValue('attempt_penalty', p, eventId)}` : null)).filter(Boolean);
    return parts.length ? parts.join('  ') : '—';
  }
  if (field === 'attempt_videos') {
    const arr = Array.isArray(value) ? (value as unknown[]) : [];
    const parts = arr
      .map((v, i) => (String(v ?? '').trim() ? `#${i + 1} ▶` : null))
      .filter(Boolean);
    return parts.length ? parts.join('  ') : '—';
  }
  if (field === 'pos') {
    const n = Number(value);
    return n > 0 ? `#${n}` : '—';
  }
  // 纪录标记:WR / CR / NR / … 或无
  if (field === 'regional_single_record' || field === 'regional_average_record') {
    return value ? String(value) : '—';
  }
  return String(value ?? '—');
}
