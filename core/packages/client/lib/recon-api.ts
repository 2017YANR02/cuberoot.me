import { reconAttemptKey, uniqueRecons } from '@cuberoot/shared/recon-identity';
import type { EMPTY_RECON_SOLUTION_STATS } from '@cuberoot/shared/recon-completion';
import { optionalSessionGet, sessionFetch } from '@/lib/session-fetch';
// Full port of packages/client-vite/src/utils/recon_api.ts to client.
// Auth + write endpoints included.

import type {
  ReconSolve, ReconComment, EditHistoryItem, ReconAlternative,
} from '@cuberoot/shared';
import { API_ORIGIN, publicApiUrl } from './api-base';
import { getWcaId } from './auth-store';
import { authHeaders, handleApi } from './admin-api';

const API_BASE = API_ORIGIN + '/v1/recon';
export const RECON_VIDEO_MAX_BYTES = 200 * 1024 * 1024;

function originForUrl(): string {
  return typeof window === 'undefined' ? 'http://localhost' : window.location.origin;
}

async function apiGet<T>(
  path: string, params: Record<string, string> = {},
  { cache, viewer, signal }: { cache?: RequestCache; signal?: AbortSignal; viewer?: 'optional' | 'required' } = {},
): Promise<T> {
  const url = new URL(`${API_BASE}${path}`, originForUrl());
  url.searchParams.set('v', '2');
  for (const [k, v] of Object.entries(params)) {
    if (v) url.searchParams.set(k, v);
  }
  const response = viewer === undefined
    ? await fetch(url.toString(), { credentials: 'omit', cache, signal })
    : await (viewer === 'optional' ? optionalSessionGet : sessionFetch)(url.toString(), { headers: authHeaders(false), cache, signal });
  return handleReconResponse<T>(response);
}

async function handleReconResponse<T>(response: Response): Promise<T> {
  if (response.status === 409) {
    const conflict = await response.clone().json().catch(() => null);
    if (conflict?.sameAttempt && Number.isSafeInteger(conflict.existingId)) {
      throw Object.assign(new Error(conflict.error), { status: 409, existingId: conflict.existingId });
    }
  }
  try {
    return await handleApi<T>(response);
  } catch (error) {
    throw Object.assign(error instanceof Error ? error : new Error(String(error)), { status: response.status });
  }
}

async function apiPost<T>(path: string, body: unknown): Promise<T> {
  return handleReconResponse<T>(await sessionFetch(`${API_BASE}${path}`, {
    method: 'POST', headers: authHeaders(), body: JSON.stringify(body),
  }));
}

async function apiPut<T>(path: string, body: unknown): Promise<T> {
  return handleReconResponse<T>(await sessionFetch(`${API_BASE}${path}`, {
    method: 'PUT', headers: authHeaders(), body: JSON.stringify(body),
  }));
}

async function apiDelete<T>(path: string, body?: unknown): Promise<T> {
  return handleReconResponse<T>(await sessionFetch(`${API_BASE}${path}`, {
    method: 'DELETE', headers: authHeaders(body !== undefined),
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }));
}

// ── Recon CRUD ──

export async function listRecons(wcaId?: string): Promise<ReconSolve[]> {
  return apiGet<ReconSolve[]>('/list', wcaId ? { wcaId } : {}, { viewer: 'optional' }).then(uniqueRecons);
}

export async function listRelatedRecons({ personId, person, compWcaId, event }: Pick<ReconSolve, 'personId' | 'person' | 'compWcaId' | 'event'>): Promise<ReconSolve[]> {
  if (!event || !(personId || person || compWcaId)) return [];
  return apiGet<ReconSolve[]>('/list', {
    related: '1', event, wcaId: personId || '', person: personId ? '' : person || '', comp: compWcaId || '',
  }, { viewer: 'optional', cache: 'no-store' }).then(uniqueRecons);
}

// 某场比赛的全部 recon(/wca/comp 逐把成绩→复盘跳转用)。
// 服务端按 comp_wca_id 过滤;旧后端(尚未部署 comp 参数)会忽略它返回全量,
// 故客户端再防御性按 compWcaId 过滤,保证部署前后都只拿本场数据。
export async function listReconsByComp(compWcaId: string): Promise<ReconSolve[]> {
  const rows = await apiGet<ReconSolve[]>('/list', { comp: compWcaId }, { viewer: 'optional' });
  return uniqueRecons(rows.filter(r => r.compWcaId === compWcaId));
}

export async function getRecon(id: number): Promise<ReconSolve> {
  return apiGet<ReconSolve>(`/${id}`, {}, { viewer: 'optional', cache: 'no-store' });
}

// 同一打乱串的其它复盘(轻量,只回匹配行)。详情页「相同打乱的复盘」用,
// 替代旧的「拉全量 /list 再客户端过滤」。
export async function getSameScramble(id: number): Promise<ReconSolve[]> {
  return apiGet<ReconSolve[]>(`/${id}/same-scramble`, { v: '3' }, { cache: 'no-cache' });
}

// 个人复盘主页:某选手参与的全部 recon(作为选手 / 合作者 / 复盘者 / 添加者)。
// 返回字段含 addedBy/addedById(LIST_COLUMNS 没有,角色筛选用)。
// 端点未部署(dev 打 prod / 前后端部署错位)时降级:用全量列表按 选手/合作者/复盘者
// 过滤(added_by_id 不在 LIST_COLUMNS,降级模式下「添加者」角色暂缺)。
export async function listPersonRecons(wcaId: string): Promise<ReconSolve[]> {
  try {
    return await apiGet<ReconSolve[]>(`/person/${encodeURIComponent(wcaId)}`, {}, { viewer: 'optional' }).then(uniqueRecons);
  } catch {
    const all = await listRecons();
    return all.filter(s =>
      s.personId === wcaId
      || s.reconerId === wcaId
      || (s.coPersons?.some(c => c.id === wcaId) ?? false),
    );
  }
}

// 首页「今日复盘」: 最新一条。主用轻量 /latest 端点; 端点缺失/出错时回退到 /list 取首条
// (list 已按 id DESC 排序), 保证旧后端 / dev 代理也能渲染。
export async function getLatestRecon(): Promise<ReconSolve | null> {
  try {
    const r = await apiGet<ReconSolve | null>('/latest', {}, { cache: 'no-cache' });
    if (r && r.id) return r;
  } catch {
    // fall through to list fallback
  }
  const list = await apiGet<ReconSolve[]>('/list');
  return list.length > 0 ? list[0] : null;
}

// 首页「今日复盘」: 最新录入那天的全部 recon(最新在前)。端点缺失/出错时回退到 /latest 单条,
// 保证旧后端 / dev 代理也能渲染。
export async function getTodayRecons(): Promise<ReconSolve[]> {
  try {
    const r = await apiGet<ReconSolve[]>('/today', {}, { cache: 'no-cache' });
    if (Array.isArray(r) && r.length > 0) return r;
  } catch {
    // fall through to latest fallback
  }
  const latest = await getLatestRecon();
  return latest ? [latest] : [];
}

export async function getPinnedRecons(): Promise<ReconSolve[]> {
  return (await apiGet<ReconSolve[]>('/pinned')).slice(0, 1);
}

export async function setReconHomePin(id: number, pinned: boolean): Promise<{ ok: boolean }> {
  return apiPut<{ ok: boolean }>(`/${id}/home-pin`, { pinned });
}

export async function addRecon(solve: Partial<ReconSolve>): Promise<ReconSolve> {
  return apiPost<ReconSolve>('', solve);
}

// On edits an omitted key preserves the column. Explicit null clears it.
type ClearableField = 'rawTime' | 'average' | 'execTime' | 'memoTime' | 'solveNum' | keyof typeof EMPTY_RECON_SOLUTION_STATS;
type ReconEdit = Partial<Omit<ReconSolve, ClearableField>> & { [K in ClearableField]?: ReconSolve[K] | null };
export async function updateRecon(id: number, fields: ReconEdit): Promise<{ ok: boolean }> {
  return apiPut<{ ok: boolean }>(`/${id}`, fields);
}

export async function deleteRecon(id: number): Promise<{ ok: boolean }> {
  return apiDelete<{ ok: boolean }>(`/${id}`);
}

export async function uploadReconVideo(file: File): Promise<{ id: number; url: string }> {
  const headers = new Headers(authHeaders(false));
  headers.set('Content-Type', file.type || 'application/octet-stream');
  const result = await handleApi<{ id: number }>(await sessionFetch(`${API_BASE}/video`, {
    method: 'POST',
    headers,
    body: file,
  }));
  return {
    id: result.id,
    url: publicApiUrl(`/v1/recon/video/${result.id}`),
  };
}

// ── Alternatives ──

interface AltsResponse { alternatives: ReconAlternative[] }

export async function addAlternative(reconId: number, solution: string, solutionHtml?: string): Promise<ReconAlternative[]> {
  const r = await apiPost<AltsResponse>(`/${reconId}/alternatives`, { solution, solutionHtml });
  return r.alternatives;
}

type AlternativeVersion = Pick<ReconAlternative, 'solution' | 'solutionHtml' | 'addedById' | 'createdAt'>;

export async function updateAlternative(reconId: number, idx: number, solution: string, expected: AlternativeVersion, solutionHtml?: string): Promise<ReconAlternative[]> {
  const r = await apiPut<AltsResponse>(`/${reconId}/alternatives/${idx}`, { solution, solutionHtml, expected });
  return r.alternatives;
}

export async function deleteAlternative(reconId: number, idx: number, expected: AlternativeVersion): Promise<ReconAlternative[]> {
  const r = await apiDelete<AltsResponse>(`/${reconId}/alternatives/${idx}`, { expected });
  return r.alternatives;
}

// ── Edit overlay ──

export async function loadEdits(): Promise<Record<string, Record<string, unknown>>> {
  return apiGet('/edits', {}, { viewer: 'optional' });
}

export async function saveEdit(solveId: string, fields: Record<string, unknown>): Promise<{ ok: boolean }> {
  return apiPost('/save-edit', { solveId, fields });
}

export async function deleteEdit(solveId: string): Promise<{ ok: boolean }> {
  return apiDelete(`/edit/${solveId}`);
}

// ── Edit history ──

export async function saveEditHistory(
  solveId: string,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): Promise<{ ok: boolean }> {
  return apiPost('/save-history', {
    solveId,
    before,
    after,
    editedBy: getWcaId(),
  });
}

export async function getEditHistory(solveId: string): Promise<EditHistoryItem[]> {
  return apiGet<EditHistoryItem[]>('/history', { id: solveId }, { viewer: 'optional' });
}

// alias used by detail pages
export async function listEditHistory(reconId: number): Promise<EditHistoryItem[]> {
  return apiGet<EditHistoryItem[]>(`/${reconId}/edits`, {}, { viewer: 'required' });
}

// ── Comments ──

export interface CommentsResponse { comments: ReconComment[] }

export async function listComments(reconId: number): Promise<ReconComment[]> {
  return apiGet<ReconComment[]>('/comments', { reconId: String(reconId), v: '3' }, { viewer: 'optional' });
}

export async function setCommentVote(commentId: number, vote: 'like' | 'dislike' | null): Promise<Pick<ReconComment, 'likeCount' | 'myVote'>> {
  return apiPut(`/comments/${commentId}/vote`, { vote });
}

export async function addComment(reconId: number, content: string, parentId: number | null = null): Promise<{ ok: boolean; id: number }> {
  return apiPost('/comments', { reconId, content, parentId });
}

export async function updateComment(commentId: number, content: string): Promise<{ ok: boolean }> {
  return apiPut(`/comments/${commentId}`, { content });
}

export async function pinComment(commentId: number, pinned: boolean): Promise<{ ok: boolean }> {
  return apiPut(`/comments/${commentId}/pin`, { pinned });
}

export async function deleteComment(commentId: number): Promise<{ ok: boolean }> {
  return apiDelete(`/comments/${commentId}`);
}

// ── Duplicate detection ──

interface DuplicateResult { exists: boolean; id?: number; sameAttempt?: boolean }

export async function checkDuplicate(params: {
  official?: string;
  visibility?: string;
  recordType?: string;
  compWcaId?: string;
  round?: string;
  solveNum?: number;
  event?: string;
  person?: string;
  personId?: string;
  wcaScramble?: string;
  optimalScramble?: string;
  scramble?: string;
  excludeId?: number;
}, signal?: AbortSignal): Promise<DuplicateResult> {
  const queryParams: Record<string, string> = {};
  if (params.event) queryParams.event = params.event;
  if (params.personId) queryParams.personId = params.personId;
  if (params.person) queryParams.person = params.person;
  if (params.wcaScramble) queryParams.wcaScramble = params.wcaScramble;
  if (params.optimalScramble) queryParams.optimalScramble = params.optimalScramble;
  if (params.scramble) queryParams.scramble = params.scramble;
  if (params.excludeId) queryParams.excludeId = String(params.excludeId);
  for (const field of ['official', 'visibility', 'recordType', 'compWcaId', 'round', 'solveNum'] as const) {
    if (params[field]) queryParams[field] = String(params[field]);
  }
  const result = await apiGet<DuplicateResult>('/check-duplicate', queryParams, { viewer: 'optional', cache: 'no-store', signal });
  // Older API versions can report only a scramble match, with an arbitrary legacy ID.
  const key = reconAttemptKey(params);
  if (key && result.sameAttempt == null && (params.visibility ?? 'public') === 'public' && !signal?.aborted) {
    const rows = await listRecons(params.personId);
    const page = rows.find(r => (r.visibility ?? 'public') === 'public' && reconAttemptKey(r) === key);
    if (page && page.id !== params.excludeId) return { exists: true, id: page.id, sameAttempt: true };
  }
  return result;
}

// ── Person / comp search ──

interface SolverResult { name: string; iso2: string; wcaId: string }

export async function searchSolvers(query: string): Promise<SolverResult[]> {
  if (query.length < 2) return [];
  return apiGet<SolverResult[]>('/search-solvers', { q: query });
}

interface PersonRecord {
  person: string;
  person_id: string;
  person_country: string | null;
}

export async function listPersons(): Promise<PersonRecord[]> {
  return apiGet<PersonRecord[]>('/list-persons');
}

export async function getUserStats(wcaId: string): Promise<{ reconCount: number; addedCount: number }> {
  return apiGet('/user-stats', { wcaId }, { viewer: 'optional' });
}

// 某选手在某项目下过往复盘用过的方法 / 魔方(去重,最近一次在前)。
// /recon/submit 表单的 方法/魔方 下拉 + 默认值用。
export interface MethodCubeHistory { methods: string[]; cubes: string[] }

export async function fetchMethodCubeHistory(wcaId: string, event: string): Promise<MethodCubeHistory> {
  if (!wcaId || !event) return { methods: [], cubes: [] };
  try {
    return await apiGet<MethodCubeHistory>('/method-cube-history', { wcaId, event, v: '3' }, { cache: 'no-store' });
  } catch {
    return { methods: [], cubes: [] };
  }
}

// ── WCA proxy ──

export async function getWcaAttempts(
  compId: string,
  personId: string,
): Promise<Record<string, { a: number[] }>> {
  return apiGet('/wca-attempts', { compId, personId });
}

export async function getBiliCover(bvid: string): Promise<{ pic: string; title?: string }> {
  return apiGet('/bili-cover', { bvid, v: '3' });
}

// 抖音封面:传完整 douyin url(短链或长链),服务端解析 aweme_id 后取首帧封面。
export async function getDouyinCover(url: string): Promise<{ pic: string }> {
  return apiGet('/douyin-cover', { url });
}

export async function resolveShortUrl(url: string): Promise<{ url: string }> {
  return apiGet('/resolve-shorturl', { url });
}

export async function getFeaturedRecons(): Promise<ReconSolve[]> {
  return apiGet<ReconSolve[]>('/featured');
}

export async function setReconFeatured(id: number, featured: boolean): Promise<{ ok: boolean }> {
  return apiPut<{ ok: boolean }>(`/${id}/featured`, { featured });
}

/** Personal favorites, scoped by the authenticated account. */
export function getReconFavorites(): Promise<ReconSolve[]> {
  return apiGet('/favorites', {}, { viewer: 'required', cache: 'no-store' });
}
export function setReconFavorite(id: number, active: boolean): Promise<{ ok: boolean }> {
  return apiPut(`/${id}/favorite`, { active });
}
