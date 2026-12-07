import { sessionFetch } from '@/lib/session-fetch';
// /v1/page-notices 客户端封装 — 每页顶部管理员通知条。
// 公共 GET 无认证;admin 写端点走 authHeaders(WCA OAuth Bearer / X-Admin-Key)。
import { apiUrl } from './api-base';
import { authHeaders, handleApi } from './admin-api';
import { tr } from '@/i18n/tr';

export type NoticeLevel = 'info' | 'warning' | 'maintenance';
export type NoticePlacement = 'page_top' | 'home_featured';

export const PAGE_NOTICE_EDITOR_EVENT = 'page-notice:open-editor';

export function openPageNoticeEditor(placement: NoticePlacement): void {
  window.dispatchEvent(new CustomEvent<NoticePlacement>(PAGE_NOTICE_EDITOR_EVENT, { detail: placement }));
}

export interface PageNotice {
  id: number;
  path: string;
  placement?: NoticePlacement; // 0169 前的后端未返回时按 page_top 兼容
  level: NoticeLevel;
  icon?: string;       // lucide 图标 key(空 = 按 level 回退);老后端可能不返回,故可选
  color?: string;      // 横幅颜色 key(空 = 按 level 回退);老后端可能不返回,故可选
  bodyEn: string;
  bodyZh: string;
  href?: string;
  enabled: boolean;
  dismissible: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
  updatedAt: string;
}

export interface PageNoticeInput {
  id?: number;
  path: string;
  placement: NoticePlacement;
  level: NoticeLevel;
  icon: string;
  color: string;
  bodyEn: string;
  bodyZh: string;
  href: string;
  enabled: boolean;
  dismissible: boolean;
  startsAt: string | null;
  endsAt: string | null;
}

async function featuredPost(placement: NoticePlacement | undefined, href: string | undefined) {
  if (placement !== 'home_featured' || !href) return undefined;
  const { regulationPostForHref } = await import('./regulation-posts');
  return regulationPostForHref(href);
}

async function currentNoticeContent(notice: PageNotice): Promise<PageNotice> {
  const href = notice.href?.replace(/^(\/(?:zh\/|en\/)?regulation\/)news(?=\/|[?#]|$)/, '$1post');
  const post = await featuredPost(notice.placement, href);
  // Stored bodies are compatibility snapshots, never the authority for article titles.
  if (post) return { ...notice, href, bodyZh: post.title.zh, bodyEn: post.title.en };
  return href === notice.href ? notice : { ...notice, href };
}

let pendingNotices: Promise<PageNotice[]> | null = null;

/** 仅合并进行中的公开请求;完成后仍使用原有浏览器缓存规则。 */
export function fetchPageNotices(): Promise<PageNotice[]> {
  if (!pendingNotices) {
    const request = sessionFetch(apiUrl('/v1/page-notices'), { cache: 'no-cache' })
      .then((r) => handleApi<PageNotice[]>(r))
      .then((rows) => Promise.all(rows.map(currentNoticeContent)))
      .finally(() => {
        if (pendingNotices === request) pendingNotices = null;
      });
    pendingNotices = request;
  }
  return pendingNotices;
}

/** 全部通知含 disabled(admin,行内编辑器预填用)。 */
export async function fetchAllPageNotices(): Promise<PageNotice[]> {
  const r = await sessionFetch(apiUrl('/v1/page-notices/manage'), { headers: authHeaders(false), cache: 'no-store' });
  return Promise.all((await handleApi<PageNotice[]>(r)).map(currentNoticeContent));
}

/** 按 path/placement upsert，首页焦点额外按 href 区分(admin)。 */
export async function savePageNotice(body: PageNoticeInput): Promise<PageNotice> {
  const post = await featuredPost(body.placement, body.href);
  if (post) body = { ...body, bodyZh: post.title.zh, bodyEn: post.title.en };
  const r = await sessionFetch(apiUrl(body.placement === 'home_featured' ? '/v1/page-notices/home-feature' : '/v1/page-notices'), {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(body),
  });
  if (body.placement === 'home_featured' && r.status === 404) {
    throw new Error(tr({ zh: '多条置顶服务尚未更新，请在后端发布后重试。', en: 'Multiple pins require the backend update. Please retry after deployment.' }));
  }
  const notice = await handleApi<PageNotice>(r);
  pendingNotices = null;
  return currentNoticeContent(notice);
}

export function homepagePostNotice(notices: PageNotice[], postId: string): PageNotice | undefined {
  const href = '/regulation/post/' + encodeURIComponent(postId);
  return notices.find(n => n.path === '/' && n.placement === 'home_featured'
    && pageKeyFromPathname(n.href ?? '') === href);
}

/** Pin this article without replacing other homepage features. */
export async function featureHomepagePost(post: { id: string; title: { zh: string; en: string } }): Promise<PageNotice> {
  const existing = homepagePostNotice(await fetchAllPageNotices(), post.id);
  return savePageNotice({
    ...(existing ? { id: existing.id } : {}),
    path: '/', placement: 'home_featured',
    level: existing?.level ?? 'info', icon: existing?.icon || 'megaphone', color: existing?.color || 'terracotta',
    bodyZh: post.title.zh, bodyEn: post.title.en,
    href: '/regulation/post/' + encodeURIComponent(post.id),
    enabled: true, dismissible: false, startsAt: null, endsAt: null,
  });
}

/** 删除(admin)。 */
export async function deletePageNotice(id: number): Promise<void> {
  const r = await sessionFetch(apiUrl(`/v1/page-notices/${id}`), { method: 'DELETE', headers: authHeaders(false) });
  await handleApi<{ ok: boolean }>(r);
  pendingNotices = null;
}

// ── 路径匹配(前端按当前 pathname 选出该显示哪些通知)──

/** 把浏览器 pathname 归一化成 lang 无关的页面 key(strip /zh 或 /en 前缀 + 去尾斜杠)。 */
export function pageKeyFromPathname(pathname: string): string {
  let p = pathname || '/';
  if (p === '/zh' || p === '/en') p = '/';
  else if (p.startsWith('/zh/')) p = p.slice(3);
  else if (p.startsWith('/en/')) p = p.slice(3);
  if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1);
  return p || '/';
}

/** 一条通知的 path 模式是否匹配某页面 key。支持精确 / `/foo/*` 前缀 / `/*` 全站。 */
export function noticeMatches(pattern: string, key: string): boolean {
  if (pattern === '/*') return true;
  if (pattern.endsWith('/*')) {
    const prefix = pattern.slice(0, -2); // '/recon/*' → '/recon'
    return key === prefix || key.startsWith(prefix + '/');
  }
  return pattern === key;
}

/** 特异度打分:精确 > 长前缀 > 短前缀 > 全站。用于同页多条通知排序(特异的靠前)。 */
export function noticeSpecificity(pattern: string): number {
  if (pattern === '/*') return 0;
  if (pattern.endsWith('/*')) return pattern.length; // 前缀:越长越特异
  return 1000 + pattern.length;                      // 精确永远压过前缀
}

/** 选出匹配当前 key 的通知,按特异度降序(最贴合本页的排最前)。 */
export function matchNotices(notices: PageNotice[], key: string): PageNotice[] {
  return notices
    .filter((n) => (n.placement ?? 'page_top') === 'page_top' && noticeMatches(n.path, key))
    .sort((a, b) => noticeSpecificity(b.path) - noticeSpecificity(a.path));
}

export function noticeTargetKind(href: string | undefined): 'internal' | 'external' | null {
  if (!href || /[\u0000-\u001f\u007f]/.test(href)) return null;
  if (/^\/(?![/\\])/.test(href)) return 'internal';
  if (!/^https?:\/\//i.test(href)) return null;
  try { return new URL(href).hostname ? 'external' : null; }
  catch { return null; }
}
