import { optionalSessionGet, sessionFetch } from '@/lib/session-fetch';
// /forum API client — typed fetch helpers for /v1/forum/*.
// Same shape as lib/recon-api.ts: API_BASE + authHeaders/handleApi.

import type { ClawdAvatarPresetId } from '@cuberoot/shared/account-avatar';
import { tr } from '@/i18n/tr';
import { API_ORIGIN } from './api-base';
import { authHeaders, handleApi } from './admin-api';

const API_BASE = API_ORIGIN + '/v1/forum';

export const REACTION_KINDS = ['like', 'love', 'haha', 'wow', 'sad'] as const;
export type ReactionKind = (typeof REACTION_KINDS)[number];
export const REACTION_EMOJI: Record<ReactionKind, string> = {
  like: '👍', love: '❤️', haha: '😄', wow: '😮', sad: '😢',
};

export interface ForumLastThread {
  aiGenerated?: boolean;
  aiDetected?: boolean;
  id: number;
  title: string;
  lastPostAt: string;
  lastPostAuthorId: string;
  lastPostAuthorName: string;
  lastPostAuthorUserId: number | null;
}

export interface ForumBoard {
  id: number;
  slug: string;
  nameEn: string;
  nameZh: string;
  descEn: string;
  descZh: string;
  icon: string;
  adminOnly: boolean;
}

export interface ForumSummary extends ForumBoard {
  threadCount: number;
  postCount: number;
  lastThread: ForumLastThread | null;
}

export interface ForumCategory {
  id: number;
  slug: string;
  nameEn: string;
  nameZh: string;
  forums: ForumSummary[];
}

export interface ForumStats {
  threads: number;
  posts: number;
  members: number;
  latestMemberName: string;
  latestMemberUserId: number | null;
}

export interface ForumIndexData {
  categories: ForumCategory[];
  stats: ForumStats;
}

/** 审核状态(0074):pending 仅作者与管理员可见,rejected 对他人等同删除。 */
export type ForumReviewStatus = 'approved' | 'pending' | 'rejected';

export interface ForumThread {
  aiGenerated?: boolean;
  aiDetected?: boolean;
  id: number;
  title: string;
  authorId: string;
  authorName: string;
  authorUserId: number | null;
  createdAt: string;
  replyCount: number;
  viewCount: number;
  lastPostAt: string;
  lastPostAuthorId: string;
  lastPostAuthorName: string;
  lastPostAuthorUserId: number | null;
  isPinned: boolean;
  isLocked: boolean;
  status: ForumReviewStatus;
  /** 全部楼层数(含软删/待审占位)——「跳到最后一页」按它算,不用 replyCount */
  postTotal: number;
}

export interface ForumRef {
  slug: string;
  nameEn: string;
  nameZh: string;
}

export interface ForumListData {
  forum: ForumBoard;
  category: ForumRef;
  pinned: ForumThread[];
  threads: ForumThread[];
  total: number;
  page: number;
  size: number;
}

export interface PostReaction {
  kind: ReactionKind;
  count: number;
  names: string[];
}

export interface ForumVideo {
  aiCheck?: import('./forum-media-check').MediaCheck;
  id: number;
  token: string;
  mime: string;
  sizeBytes: number;
  durationMs: number;
}

export interface ForumVideoDraft extends ForumVideo {
  fileName: string;
  previewUrl: string;
}

export interface ForumPost {
  aiGenerated?: boolean;
  aiDetected?: boolean;
  id: number;
  authorId: string;
  authorName: string;
  /** 待审/驳回楼层对非作者非管理员掩码为 ''(占位显示) */
  content: string;
  createdAt: string;
  editedAt: string | null;
  isDeleted: boolean;
  status: ForumReviewStatus;
  /** 驳回原因,仅本楼作者与管理员可见 */
  reviewNote: string | null;
  postNo: number;
  reactions: PostReaction[];
  videos: ForumVideo[];
}

export interface PostAuthor {
  forumBanned: boolean;
  name: string;
  avatarUrl: string | null;
  avatarPreset: ClawdAvatarPresetId | null;
  joinedAt: string | null;
  postCount: number;
  wcaId: string | null;
  userId: number | null;
  isAdmin: boolean;
}

export interface ThreadDetail {
  aiGenerated?: boolean;
  aiDetected?: boolean;
  id: number;
  forumId: number;
  title: string;
  authorId: string;
  authorName: string;
  createdAt: string;
  replyCount: number;
  viewCount: number;
  isPinned: boolean;
  isLocked: boolean;
  status: ForumReviewStatus;
  /** 驳回原因(仅作者/管理员能打开非公开主题,故拿到即可见) */
  reviewNote: string | null;
}

export interface ThreadPageData {
  thread: ThreadDetail;
  forum: ForumRef;
  category: ForumRef;
  posts: ForumPost[];
  authors: Record<string, PostAuthor>;
  myReactions: Record<string, ReactionKind>;
  total: number;
  page: number;
  size: number;
}

export interface LatestThread extends ForumThread {
  forumSlug: string;
  forumNameEn: string;
  forumNameZh: string;
}

export type ForumFeedSort = 'active' | 'latest';

export interface ForumFeedThread extends LatestThread {
  firstPostId: number;
  excerpt: string;
  imageUrls: string[];
  videos: ForumVideo[];
  reactions: PostReaction[];
  myReaction: ReactionKind | null;
  author: PostAuthor;
}

export interface ForumFeedData {
  threads: ForumFeedThread[];
  total: number;
  page: number;
  size: number;
  sort: ForumFeedSort;
}

export type ForumMineKind = 'threads' | 'replies';
export interface ForumMineThread extends ForumFeedThread {
  personalPost: { aiGenerated?: boolean; aiDetected?: boolean; id: number; postNo: number; status: ForumReviewStatus; canManage: boolean };
}
export interface ForumMineData {
  threads: ForumMineThread[];
  total: number;
  page: number;
  size: number;
  kind: ForumMineKind;
}

export interface SearchThread extends LatestThread {
  snippet: string | null;
  snippetAiGenerated?: boolean;
  snippetAiDetected?: boolean;
}

export interface SearchData {
  threads: SearchThread[];
  total: number;
  page: number;
  size: number;
}

function originForUrl(): string {
  return typeof window === 'undefined' ? 'http://localhost' : window.location.origin;
}

async function apiGet<T>(
  path: string,
  params: Record<string, string> = {},
  options: { viewer?: 'public' | 'optional'; signal?: AbortSignal } = {},
): Promise<T> {
  const url = new URL(`${API_BASE}${path}`, originForUrl());
  url.searchParams.set('v', '2');
  for (const [k, v] of Object.entries(params)) {
    if (v) url.searchParams.set(k, v);
  }
  const response = options.viewer === 'public'
    ? await fetch(url.toString(), { credentials: 'omit', signal: options.signal })
    : await (options.viewer === 'optional' ? optionalSessionGet : sessionFetch)(url.toString(), {
        headers: authHeaders(false), signal: options.signal,
      });
  return handleApi<T>(response);
}

async function apiSend<T>(method: string, path: string, body?: unknown): Promise<T> {
  return handleApi<T>(await sessionFetch(`${API_BASE}${path}`, {
    method,
    headers: authHeaders(body !== undefined),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })).catch((error: Error) => {
    if (error.message === 'FORUM_BANNED') {
      throw new Error(tr({ zh: '你的账号已被禁止在论坛发帖和评论。', en: 'Your account is banned from posting and commenting in the forum.' }));
    }
    throw error;
  });
}

export async function fetchForumIndex(): Promise<ForumIndexData> {
  return apiGet<ForumIndexData>('/index', {}, { viewer: 'public' });
}

export async function fetchForumList(
  slug: string, page: number, size: number, sort: 'activity' | 'created',
): Promise<ForumListData> {
  return apiGet<ForumListData>(`/f/${encodeURIComponent(slug)}`, {
    page: String(page), size: String(size), sort,
  }, { viewer: 'public' });
}

export async function fetchThread(id: number, page: number, size: number, signal?: AbortSignal): Promise<ThreadPageData> {
  return apiGet<ThreadPageData>(`/t/${id}`, { page: String(page), size: String(size) }, { viewer: 'optional', signal });
}

export async function fetchLatestThreads(limit: number): Promise<{ threads: LatestThread[] }> {
  return apiGet<{ threads: LatestThread[] }>('/latest', { limit: String(limit) }, { viewer: 'public' });
}

export async function fetchForumFeed(
  sort: ForumFeedSort, page: number, size: number, forum = '',
): Promise<ForumFeedData> {
  return apiGet<ForumFeedData>('/feed', { sort, page: String(page), size: String(size), ...(forum ? { forum } : {}) }, { viewer: 'optional' });
}

export function fetchForumMine(kind: ForumMineKind, page: number, size: number, signal?: AbortSignal): Promise<ForumMineData> {
  return apiGet('/mine', { kind, page: String(page), size: String(size) }, { signal });
}

export async function searchForum(q: string, page: number, size: number, signal?: AbortSignal): Promise<SearchData> {
  return apiGet<SearchData>('/search', { q, page: String(page), size: String(size) }, { viewer: 'public', signal });
}

export async function createThread(
  forumSlug: string, title: string, content: string, videoId?: number, aiGenerated = false,
): Promise<{ ok: boolean; id: number; status: ForumReviewStatus }> {
  return apiSend('POST', '/threads', { forumSlug, title, content, videoId, aiGenerated });
}

export async function uploadForumVideo(file: File): Promise<ForumVideo> {
  return handleApi<ForumVideo>(await sessionFetch(`${API_BASE}/video`, {
    method: 'POST',
    headers: authHeaders(false),
    body: file,
  }));
}

export async function deleteForumVideo(id: number): Promise<{ ok: boolean }> {
  return apiSend('DELETE', `/video/${id}`);
}

export async function fetchPendingVideo(token: string, signal: AbortSignal): Promise<Blob> {
  const response = await sessionFetch(forumVideoUrl(token), {
    headers: authHeaders(false), signal, cache: 'no-store',
  });
  if (!response.ok) throw new Error('Video unavailable');
  return response.blob();
}

export function forumVideoUrl(token: string): string {
  return `${API_BASE}/video/${encodeURIComponent(token)}?crMedia=1`;
}

export async function createPost(
  threadId: number, content: string, aiGenerated = false,
): Promise<{ ok: boolean; id: number; postNo: number; status: ForumReviewStatus }> {
  return apiSend('POST', '/posts', { threadId, content, aiGenerated });
}

export async function updatePost(id: number, content: string, aiGenerated?: boolean): Promise<{ ok: boolean; status: ForumReviewStatus }> {
  return apiSend('PATCH', `/posts/${id}`, { content, aiGenerated });
}

export async function deletePost(id: number): Promise<{ ok: boolean }> {
  return apiSend('DELETE', `/posts/${id}`);
}

export async function deleteThread(id: number): Promise<{ ok: boolean }> {
  return apiSend('DELETE', `/threads/${id}`);
}

export async function updateThread(
  id: number, patch: { aiGenerated?: boolean; title?: string; isPinned?: boolean; isLocked?: boolean },
): Promise<{ ok: boolean; status: ForumReviewStatus }> {
  return apiSend('PATCH', `/threads/${id}`, patch);
}

export async function reactToPost(
  id: number, kind: ReactionKind | null,
): Promise<{ ok: boolean; reactions: PostReaction[] }> {
  return apiSend('POST', `/posts/${id}/react`, { kind });
}

export async function trackThreadView(id: number): Promise<void> {
  // Fire-and-forget; failures are irrelevant to the reader.
  try {
    await sessionFetch(`${API_BASE}/t/${id}/view`, { method: 'POST' });
  } catch { /* ignore */ }
}

export interface ForumReport {
  postNo: number;
  aiGenerated?: boolean;
  aiDetected?: boolean;
  id: number;
  postId: number;
  threadId: number;
  threadTitle: string;
  postAuthorId: string;
  postAuthorName: string;
  postAuthorUserId: number | null;
  excerpt: string;
  reporterId: string;
  reporterName: string;
  reporterUserId: number | null;
  reason: string;
  createdAt: string;
  resolvedAt: string | null;
}

export async function reportPost(id: number, reason: string): Promise<{ ok: boolean }> {
  return apiSend('POST', `/posts/${id}/report`, { reason });
}

export async function fetchReports(all: boolean): Promise<{ reports: ForumReport[] }> {
  return apiGet<{ reports: ForumReport[] }>('/reports', all ? { all: '1', v: '3' } : { v: '3' });
}

export async function resolveReport(id: number): Promise<{ ok: boolean }> {
  return apiSend('POST', `/reports/${id}/resolve`);
}

// ── 审核队列(管理员)─────────────────────────────────────────────────────────
export interface ReviewItem {
  videos: ForumVideo[];
  aiGenerated?: boolean;
  aiDetected?: boolean;
  type: 'thread' | 'post';
  /** thread 时 = 主题 id;post 时 = 帖子 id */
  id: number;
  threadId: number;
  threadTitle: string;
  forumNameEn: string | null;
  forumNameZh: string | null;
  authorId: string;
  authorName: string;
  authorUserId: number | null;
  content: string;
  createdAt: string;
}

export async function fetchReviewQueue(): Promise<{ items: ReviewItem[] }> {
  return apiGet<{ items: ReviewItem[] }>('/review', { v: '3' });
}

export async function moderateReview(
  type: 'thread' | 'post', id: number, action: 'approve' | 'reject', reason?: string,
): Promise<{ ok: boolean }> {
  return apiSend('POST', `/review/${type}/${id}/${action}`, action === 'reject' ? { reason } : undefined);
}

export async function setForumBan(userId: number, banned: boolean): Promise<{ ok: boolean; banned: boolean }> {
  return apiSend('PUT', `/users/${userId}/ban`, { banned });
}
