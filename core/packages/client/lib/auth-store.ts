/**
 * WCA OAuth (Implicit Grant) auth state — ported from packages/client-vite/src/stores/auth_store.ts.
 * No Capacitor branch here; web only. Redirect URI is window.location.origin + '/auth/callback'.
 */
'use client';

import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { wcaAuthorizationUrl } from './wca-authorization';
import { ADMIN_WCA_IDS, isAdminWcaId } from '@cuberoot/shared/admin';
import { ownerKey as computeOwnerKey } from '@cuberoot/shared/account';
import type { AvatarSource, ClawdAvatarPresetId } from '@cuberoot/shared/account-avatar';
import {
  decodeWebSessionUserEnvelope,
  type WebSessionUser,
} from '@cuberoot/shared/auth/web-session';
import { apiUrl } from './api-base';
import { sessionFetch } from './session-fetch';
import { clearWebSession, establishWebSession, getWebAccessToken, getWebSessionMarker, subscribeWebSession, WEB_SESSION_MARKER_KEY } from './web-session';
import { openInstalledAccount } from './installed-shell-navigation';
import { webSessionStorageKey } from './embedded-session-scope';
import { persistItem } from './safe-storage';
import { resolveAccountAvatar } from './account-avatar';
import { isConfirmedMiniProgramWebView, mayUseMiniProgramBridge, miniProgramTab, openMiniProgramWcaLink } from './miniprogram-bridge';

export { ADMIN_WCA_IDS };
export { safeNext } from './safe-next';

export interface WcaUser {
  /** 真实 WCA id;纯邮箱/手机账号为空串(用 uid 区分身份)。 */
  wcaId: string;
  name: string;
  avatar: string;
  avatarSource: AvatarSource;
  avatarPreset: ClawdAvatarPresetId | null;
  country: string;
  /** 内部账号 id(邮箱/手机账号必有;老的纯 WCA 会话可能没有,续签后补上)。 */
  uid?: number;
  /** 服务端账号角色；站主 WCA ID 仍由共享兜底名单保证。 */
  isAdmin: boolean;
}

interface AuthState {
  user: WcaUser | null;
}

interface AuthActions {
  /** 进入 /account 的账户设置 —— 全站 20 余处「需要登录」入口都走这里。复用唯一认证面板。 */
  login: () => void;
  /** 直接跳 WCA OAuth(登录页「用 WCA 登录」按钮用)。
   *  returnTo:授权完成后要落到的站内地址,省略则回当前页。新人引导里绑完 WCA 要直接把人
   *  送回 ?next= 的来处,而不是在账号页再停一站。 */
  loginWithWca: (returnTo?: string) => void | Promise<void>;
  logout: () => void;
  refresh: () => void;
}

const SESSION_KEY = 'wca_user';
const STATE_KEY = 'wca_oauth_state';
const RETURN_URL_KEY = 'wca_return_url';
const PREVIEW_KEY = 'cuberoot_role_preview';
export type TestRole = 'admin' | 'member' | 'user' | 'user-complete' | 'guest';
export type PreviewRole = TestRole | 'impersonation';
export interface RolePreview { id: string; role: PreviewRole; token: string; user: WcaUser | null }

export function getRolePreview(): RolePreview | null {
  if (typeof window === 'undefined') return null;
  try { return JSON.parse(sessionStorage.getItem(webSessionStorageKey(PREVIEW_KEY)) || 'null') as RolePreview | null; }
  catch { return null; }
}

export function canTestRoles(): boolean {
  if (typeof window === 'undefined') return false;
  try { return isAdminWcaId(JSON.parse(localStorage.getItem(webSessionStorageKey(SESSION_KEY)) || 'null')?.wcaId); }
  catch { return false; }
}

export async function startRolePreview(role: TestRole): Promise<void> {
  const marker = getWebSessionMarker();
  const current = getRolePreview();
  if (current) await revokeRolePreview(current.id);
  const response = await sessionFetch(apiUrl('/v1/auth/role-preview'), {
    method: 'POST', headers: { Authorization: `Bearer ${marker}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ role }),
  });
  if (!response.ok) throw new Error('Could not start role test.');
  const result = await response.json();
  if (!marker || getWebSessionMarker() !== marker) throw new Error('Session changed.');
  const user = result.user ? decodeWebSessionUserEnvelope({ user: result.user })?.user : null;
  if (typeof result.id !== 'string' || result.role !== role || typeof result.token !== 'string'
    || (role !== 'guest' && !user)) throw new Error('Invalid role test response.');
  const preview: RolePreview = {
    id: result.id, role, token: result.token,
    user: user ? { ...user, wcaId: user.wcaId ?? '', country: '' } : null,
  };
  sessionStorage.setItem(webSessionStorageKey(PREVIEW_KEY), JSON.stringify(preview));
  // Reload clears queries, open files and owner-scoped state from the previous identity.
  window.location.reload();
}

export async function startUserImpersonation(
  userId: number,
  reason: string,
  targetWindow: Pick<Window, 'sessionStorage'>,
): Promise<void> {
  const marker = getWebSessionMarker();
  const normalizedReason = reason.trim();
  if (!Number.isSafeInteger(userId) || userId <= 0) throw new Error('Invalid user id.');
  if (normalizedReason.length < 5 || normalizedReason.length > 200) throw new Error('Invalid viewing reason.');
  const response = await sessionFetch(apiUrl(`/v1/auth/admin/users/${userId}/impersonation`), {
    method: 'POST',
    headers: { Authorization: `Bearer ${marker}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason: normalizedReason }),
  });
  if (!response.ok) throw new Error('Could not start user viewing session.');
  const result = await response.json();
  if (!marker || getWebSessionMarker() !== marker) throw new Error('Session changed.');
  const user = result.user ? decodeWebSessionUserEnvelope({ user: result.user })?.user : null;
  if (typeof result.id !== 'string' || result.role !== 'impersonation' || typeof result.token !== 'string'
    || !user || !Number.isSafeInteger(user.uid)) throw new Error('Invalid user viewing response.');
  const preview: RolePreview = {
    id: result.id,
    role: 'impersonation',
    token: result.token,
    user: { ...user, wcaId: user.wcaId ?? '', country: '' },
  };
  try {
    targetWindow.sessionStorage.setItem(PREVIEW_KEY, JSON.stringify(preview));
  } catch {
    await revokeRolePreview(preview.id).catch(() => undefined);
    throw new Error('Could not store user viewing session.');
  }
  // Deliberately do not change the page-session cookie: cookies are shared by tabs.
  // The child tab reads this tab-scoped session before making authenticated API calls.
}

async function revokeRolePreview(id: string): Promise<void> {
  const response = await sessionFetch(apiUrl(`/v1/auth/role-preview/${encodeURIComponent(id)}`), {
    method: 'DELETE', headers: { Authorization: `Bearer ${getWebSessionMarker()}` },
  });
  if (!response.ok) throw new Error('Could not end role test. Please retry.');
}

export async function endRolePreview(): Promise<void> {
  const preview = getRolePreview();
  if (!preview) return;
  await revokeRolePreview(preview.id);
  if (getRolePreview()?.id !== preview.id) return;
  sessionStorage.removeItem(webSessionStorageKey(PREVIEW_KEY));
  window.location.reload();
}

function readUser(): WcaUser | null {
  if (typeof window === 'undefined') return null;
  const preview = getRolePreview();
  if (preview) return preview.user;
  if (!getWebSessionMarker()) return null;
  try {
    const raw = localStorage.getItem(webSessionStorageKey(SESSION_KEY));
    if (!raw) return null;
    const user = JSON.parse(raw) as WcaUser;
    const avatarSource = user.avatarSource ?? 'auto';
    const avatarPreset = user.avatarPreset ?? null;
    return {
      ...user,
      avatar: resolveAccountAvatar(user.avatar, avatarPreset, avatarSource).src,
      avatarSource,
      avatarPreset,
      isAdmin: user.isAdmin === true,
    };
  } catch {
    return null;
  }
}

/**
 * Persist an auth key, surviving a (near-)full localStorage. On a quota error
 * (common on iOS Safari when timer backups fill the ~5MB budget), evict
 * regenerable caches once and retry. Returns false if the value still couldn't
 * be stored (e.g. Safari private browsing, 0 quota).
 */
export const persistAuthItem = persistItem;

// 「去登录」是导航,不是开弹层 —— store 不在 React 树里拿不到 router,由 AuthRouteBridge
// (挂 app/layout.tsx)注册一次。没注册时退化成整页跳转:能用,只是丢 SPA 状态。
let navigate: ((href: string) => void) | null = null;
export function setAuthNavigate(fn: ((href: string) => void) | null): void {
  navigate = fn;
}

/**
 * 登录页 href 的 ?next= 部分:记住来处供登录后回跳。已经在账户设置时为空 —— 否则登录完
 * 又跳回登录页。给 <AppLink href={`/account${nextQuery(pathname)}`}> 和 loginHref 共用。
 *
 * 先把内部路径归一成对外形式:Pattern B 下英文是裸 URL,但 usePathname() 在英文路由上
 * 回的是 rewrite 后的 `/en/...`。直接拿它当 next,登录后会把人扔到非规范的 /en/*。
 */
export function nextQuery(path: string): string {
  const p = path === '/en' ? '/' : path.startsWith('/en/') ? path.slice(3) : path;
  const target = new URL(p, 'https://cuberoot.me');
  const accountSettings = /^(\/zh)?\/account\/?$/.test(target.pathname)
    || (/^(\/zh)?\/chat\/?$/.test(target.pathname) && target.searchParams.get('settings') === 'account');
  return accountSettings ? '' : `?next=${encodeURIComponent(p)}`;
}

/** 登录页完整地址(带 lang 前缀,Pattern B:英文裸路径,中文 /zh)。imperative 跳转用。 */
export function loginHref(): string {
  if (typeof window === 'undefined') return '/account';
  const path = window.location.pathname;
  const prefix = path === '/zh' || path.startsWith('/zh/') ? '/zh' : '';
  return `${prefix}/account` + nextQuery(path + window.location.search + window.location.hash);
}

/**
 * 校验 ?next= 回跳目标的兼容导出；实现集中在 safe-next.ts，供不依赖账号状态的代码复用。
 */
export const useAuthStore = create<AuthState & AuthActions>()((set) => ({
  user: readUser(),

  login: () => {
    if (typeof window === 'undefined') return;
    if (openInstalledAccount()) return;
    const href = loginHref();
    if (navigate) navigate(href);
    else window.location.assign(href);
  },

  loginWithWca: (returnTo?: string) => {
    if (typeof window === 'undefined') return;
    let intent = '';
    try { intent = sessionStorage.getItem('wca_oauth_intent') ?? ''; } catch { /* private mode */ }
    const startBrowserOAuth = () => {
      const state = crypto.randomUUID();
      if (intent === 'link') {
        const uid = getAuthUser()?.uid;
        if (!uid) throw new Error('account changed');
        sessionStorage.setItem('wca_link_uid', String(uid));
      } else sessionStorage.removeItem('wca_link_uid');
      sessionStorage.setItem(STATE_KEY, state);
      sessionStorage.setItem(RETURN_URL_KEY, returnTo || window.location.href);

      window.location.href = wcaAuthorizationUrl(state);
    };
    if (intent !== 'link' || !mayUseMiniProgramBridge()) return startBrowserOAuth();
    const marker = getSessionToken();
    return isConfirmedMiniProgramWebView().then(async confirmed => {
      try {
        if (!marker || getSessionToken() !== marker) throw new Error('account changed');
        if (!confirmed && !miniProgramTab()) return startBrowserOAuth();
        if (confirmed && await openMiniProgramWcaLink(marker)) {
          sessionStorage.removeItem('wca_oauth_intent');
          return;
        }
        throw new Error('WCA link unavailable');
      } catch (error) {
        sessionStorage.removeItem('wca_oauth_intent');
        throw error;
      }
    });
  },

  logout: () => {
    if (typeof window === 'undefined') return;
    if (getRolePreview()) { void endRolePreview(); return; }
    clearCurrentSession();
  },

  refresh: () => {
    set({ user: readUser() });
  },
}));

function clearCurrentSession(): void {
  try { localStorage.removeItem(webSessionStorageKey(SESSION_KEY)); } catch { /* unavailable storage */ }
  void clearWebSession().catch(() => undefined);
  useAuthStore.setState({ user: null });
}

/** A host logout ends both the displayed preview and the underlying website identity. */
export function clearInstalledFrameSession(): void {
  try { sessionStorage.removeItem(webSessionStorageKey(PREVIEW_KEY)); } catch { /* unavailable storage */ }
  clearCurrentSession();
}

/** The server owns persistent credentials; only user metadata and a marker are stored. */
function persistSessionUser(user: WebSessionUser | null): void {
  if (!user) {
    try { localStorage.removeItem(webSessionStorageKey(SESSION_KEY)); } catch { /* unavailable storage */ }
    useAuthStore.setState({ user: null });
    return;
  }
  const avatar = resolveAccountAvatar(user.avatar, user.avatarPreset, user.avatarSource);
  const wu: WcaUser = {
    wcaId: user.wcaId ?? '', name: user.name, avatar: avatar.src,
    avatarSource: user.avatarSource, avatarPreset: user.avatarPreset,
    country: '', uid: user.uid, isAdmin: user.isAdmin,
  };
  if (!persistAuthItem(webSessionStorageKey(SESSION_KEY), JSON.stringify(wu))) {
    try { localStorage.removeItem(webSessionStorageKey(SESSION_KEY)); } catch { /* avoid displaying the previous identity after reload */ }
  }
  const current = getAuthUser();
  // Consumers use reference identity to discard stale account reads. Keep
  // their in-flight work when restoration only confirms the cached profile.
  if (current && (Object.keys(wu) as (keyof WcaUser)[]).every(key => current[key] === wu[key])) return;
  useAuthStore.setState({ user: wu });
}

export async function applySession(token: string, _user: WebSessionUser, isCurrent?: () => boolean): Promise<boolean> {
  if (typeof window === 'undefined' || getRolePreview()) return false;
  try {
    await establishWebSession(token, isCurrent);
    return true;
  } catch { return false; }
}

// ── 新人「绑定 WCA」引导的待办标记 ──
// 注册成功那一刻打标,打开账户设置时消费掉(只引导一次)。存在的理由是三方登录那条路:
// 微信/QQ/支付宝的授权是整页跳走再回来的,回来时人已不在登录表单里,只能靠这个标记把引导接上。
// sessionStorage:关标签页即失效;手机唤起支付宝 App 时可能跨浏览器上下文而丢 —— 丢了就不
// 引导,账号页的「绑定 WCA」入口一直在,这一步从来不是必经环节。
const WCA_PROMPT_KEY = 'wca_link_prompt_at';
const WCA_PROMPT_TTL_MS = 10 * 60 * 1000; // 注册完先去逛了十分钟,再回账号页就别突然发问了
const POST_LOGIN_REDIRECT_KEY = 'post_login_redirect_at';

/** 记下「这个账号是刚注册的,还没绑 WCA」。 */
export function markWcaLinkPrompt(): void {
  if (typeof window === 'undefined') return;
  try { sessionStorage.setItem(WCA_PROMPT_KEY, String(Date.now())); } catch { /* 隐私模式忽略 */ }
}

/** 读一次并清除:是否该给这个新账号做 WCA 绑定引导。 */
export function takeWcaLinkPrompt(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = sessionStorage.getItem(WCA_PROMPT_KEY);
    sessionStorage.removeItem(WCA_PROMPT_KEY);
    return !!raw && Date.now() - Number(raw) < WCA_PROMPT_TTL_MS;
  } catch {
    return false;
  }
}

/** 记下「刚从外部 OAuth 登录回调回来」,让 /account?next=... 继续回跳来处。 */
export function markPostLoginRedirect(): void {
  if (typeof window === 'undefined') return;
  try { sessionStorage.setItem(POST_LOGIN_REDIRECT_KEY, String(Date.now())); } catch { /* 隐私模式忽略 */ }
}

/** 读一次并清除:是否刚完成外部登录并应按 ?next= 回跳。 */
export function takePostLoginRedirect(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = sessionStorage.getItem(POST_LOGIN_REDIRECT_KEY);
    sessionStorage.removeItem(POST_LOGIN_REDIRECT_KEY);
    return !!raw && Date.now() - Number(raw) < WCA_PROMPT_TTL_MS;
  } catch {
    return false;
  }
}

/** Primary session marker, or the tab-scoped temporary role-preview credential. */
export function getSessionToken(): string {
  if (typeof window === 'undefined') return '';
  const preview = getRolePreview();
  if (preview) return preview.token;
  return getWebSessionMarker();
}

export function isAuthStorageEvent(event: StorageEvent): boolean {
  return event.key === null || event.key === webSessionStorageKey(WEB_SESSION_MARKER_KEY)
    || event.key === webSessionStorageKey(SESSION_KEY);
}

if (typeof window !== 'undefined') {
  subscribeWebSession((user, scope) => {
    if (getRolePreview()) return;
    if (scope === 'document') useAuthStore.setState({ user: null });
    else persistSessionUser(user);
  });
  window.addEventListener('storage', (e) => {
    if (isAuthStorageEvent(e)) {
      useAuthStore.getState().refresh();
    }
  });
}

/** WCA assertions are exchanged in memory during OAuth and never persisted. */
export function getWcaToken(): string { return ''; }

export function getWcaId(): string {
  return useAuthStore.getState().user?.wcaId || '';
}

/**
 * 当前会话的「所有权键」——与服务端 requireAuth 的 ownerKey 完全同源:绑了 WCA = 真实
 * wca_id,纯邮箱/手机账号 = 合成 u<uid>,未登录 = ''。业务内容「是不是我的 / 能不能管」
 * 一律用它比对(非 WCA 用户 wcaId 为空,用 wcaId 会全判 false)。链接 /person、admin
 * 判定、WCA 选手页 isSelf 仍用 wcaId(那些语义就是真实 WCA id)。
 */
export function getOwnerKey(): string {
  const u = useAuthStore.getState().user;
  return computeOwnerKey(u?.uid, u?.wcaId);
}

export function isAdmin(): boolean {
  return hasAdminAccess(useAuthStore.getState().user);
}

// ── Hydration-safe 读取 ──
// store 在模块初始化时 user: readUser() 同步读 localStorage:server 端为 null,
// client 首帧已是真实登录态。任何「按登录态分叉渲染」的组件必须用下面两个 hook
// (而非裸 useAuthStore(s => s.user) / isAdmin()),否则 SSG 页 hydration 错配
// (server 渲染未登录分支,client 首帧渲染已登录分支)。
// Server snapshot protects hydration; later route mounts read the live user
// immediately instead of flashing the guest layout again.
const authUserSnapshot = () => useAuthStore.getState().user;
const authUserServerSnapshot = () => null;

const logoutListeners = new Set<() => void>();

/** Only commands from account UI can sign an installed App out. */
export function subscribeExplicitAuthLogout(listener: () => void): () => void {
  logoutListeners.add(listener);
  return () => { logoutListeners.delete(listener); };
}

/** Commands never read browser state during render; resolve the current action when invoked. */
export const authActions: AuthActions = {
  login: () => useAuthStore.getState().login(),
  loginWithWca: returnTo => useAuthStore.getState().loginWithWca(returnTo),
  logout: () => {
    const preview = getRolePreview();
    useAuthStore.getState().logout();
    if (!preview && typeof window !== 'undefined') for (const listener of logoutListeners) listener();
  },
  refresh: () => useAuthStore.getState().refresh(),
};

/** Imperative snapshot for event handlers and async identity checks. Render with useAuthUser. */
export function getAuthUser(): WcaUser | null {
  return authUserSnapshot();
}

/** Subscribe outside render, e.g. session bridges and owner-scoped caches. */
export function subscribeAuthUser(listener: (user: WcaUser | null, previous: WcaUser | null) => void): () => void {
  return useAuthStore.subscribe((state, previous) => listener(state.user, previous.user));
}

export function useAuthUser(): WcaUser | null {
  return useSyncExternalStore(useAuthStore.subscribe, authUserSnapshot, authUserServerSnapshot);
}

export function hasAdminAccess(user: Pick<WcaUser, 'wcaId' | 'isAdmin'> | null | undefined): boolean {
  return !!user && (user.isAdmin || isAdminWcaId(user.wcaId));
}

export function useIsAdmin(): boolean {
  return hasAdminAccess(useAuthUser());
}

/**
 * 用现有 JWT 拉取账号最新态。管理员升降级不改 JWT，因此刷新页面即可同步角色，
 * 不要求用户退出再登录；失败时保留当前会话。
 */
export async function refreshSessionUser(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (getRolePreview()) return;
  const token = getWebSessionMarker();
  if (!token) return;
  try {
    const response = await sessionFetch(apiUrl('/v1/auth/me'), {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!response.ok) return;
    const envelope = decodeWebSessionUserEnvelope(await response.json());
    if (envelope && getWebSessionMarker() === token) persistSessionUser(envelope.user);
  } catch {
    // 网络或后端暂不可用：保留已有登录态，下次页面加载再同步。
  }
}

/** Hydration-safe 版 getOwnerKey(SSG 页按登录态分叉渲染必用,理由同 useAuthUser)。 */
export function useOwnerKey(): string {
  const user = useAuthUser();
  return computeOwnerKey(user?.uid, user?.wcaId);
}

/** Startup migration/restore. Failures never fall back to a persisted bearer token. */
export async function ensureFreshToken(): Promise<void> {
  if (typeof window === 'undefined' || getRolePreview()) return;
  const marker = getWebSessionMarker();
  if (!marker) return;
  try { await getWebAccessToken(marker); } catch { /* allow a later network retry */ }
}
