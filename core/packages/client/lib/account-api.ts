'use client';

import { embeddedSessionHeader } from './embedded-session-scope';
import { decodeSiteSettings, type SiteSettings } from '@cuberoot/shared/appearance';
import type { TeacherSignature } from '@cuberoot/shared/account';

import { sessionFetch } from '@/lib/session-fetch';
// 内部账号 API 客户端(邮箱/手机验证码登录 + 绑定/解绑)。全走 apiUrl(),别硬编码 origin。
import { apiUrl } from './api-base';
import { getSessionToken } from './auth-store';
import { authHeaders, handleApi } from './admin-api';
import type { WebSession, WebSessionUser } from '@cuberoot/shared/auth/web-session';
import { decodeWebSession } from '@cuberoot/shared/auth/web-session';
import type { ClawdAvatarPresetId } from '@cuberoot/shared/account-avatar';
import type { AccountBasicProfile } from '@cuberoot/shared/account';
import { tr } from '@/i18n/tr';
import { accountChoiceError, existingAccountRequired, getIdentityChoice } from './identity-choice';

export type SessionUser = WebSessionUser;
export interface SessionResp extends WebSession {
  /** 这次是「注册」而非「登录」(登录/注册合流,只有服务端知道账号是不是刚建的)。
   *  新人才做「有 WCA ID 吗」的引导 —— 老用户每次登录都被问一遍会很烦。 */
  isNew?: boolean;
}
export interface Identity {
  provider: string;
  providerUid: string;
  createdAt: string;
}

// Bound both headers and body reads. Never automatically retry account mutations:
// a lost response does not imply the server rolled the operation back.
async function authJson<T>(path: string, init: RequestInit = {}): Promise<{ response: Response; data: T }> {
  const controller = new AbortController();
  let timedOut = false;
  const cancel = () => controller.abort();
  const timeout = setTimeout(() => { timedOut = true; cancel(); }, 12_000);
  init.signal?.addEventListener('abort', cancel, { once: true });
  if (init.signal?.aborted) cancel();
  let onAbort: (() => void) | undefined;
  try {
    controller.signal.throwIfAborted();
    const aborted = new Promise<never>((_, reject) => {
      onAbort = () => reject(new DOMException('Request canceled', 'AbortError'));
      controller.signal.addEventListener('abort', onAbort, { once: true });
    });
    return await Promise.race([
      (async () => {
        const response = await sessionFetch(path.startsWith('/api/') ? path : apiUrl(path), { ...init, signal: controller.signal });
        const data = await response.json().catch(() => ({})) as T;
        controller.signal.throwIfAborted();
        return { response, data };
      })(),
      aborted,
    ]);
  } catch (error) {
    if (timedOut) throw new Error(tr({
      zh: '请求超时。请检查网络和账号状态后重试。',
      en: 'Request timed out. Check your connection and account status before retrying.',
    }));
    if (controller.signal.aborted) throw new DOMException('Request canceled', 'AbortError');
    throw error;
  } finally {
    clearTimeout(timeout);
    if (onAbort) controller.signal.removeEventListener('abort', onAbort);
    init.signal?.removeEventListener('abort', cancel);
  }
}

async function post<T>(path: string, body: unknown, auth = false, signal?: AbortSignal): Promise<T> {
  const existingIdentity = existingAccountRequired() ? getIdentityChoice()?.ticket : undefined;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (path.startsWith('/api/')) Object.assign(headers, embeddedSessionHeader());
  if (auth) {
    const tok = getSessionToken();
    if (tok) headers.Authorization = `Bearer ${tok}`;
  }
  const { response: res, data } = await authJson<Record<string, unknown>>(path, { method: 'POST', headers, body: JSON.stringify(body), signal });
  if (existingIdentity && (getIdentityChoice()?.ticket !== existingIdentity || !existingAccountRequired())) {
    throw new DOMException('Account choice canceled', 'AbortError');
  }
  if (!res.ok) {
    if (data.code === 'WCA_ID_REQUIRED') throw new Error(tr({
      zh: path === '/v1/auth/link/wca' ? '此 WCA 账号尚未关联 WCA ID，可以暂时跳过绑定。' : '此 WCA 账号尚未关联 WCA ID，请返回账号页面，使用其他方式登录。',
      en: path === '/v1/auth/link/wca' ? 'This WCA account has no WCA ID. You can skip linking for now.' : 'This WCA account has no WCA ID. Return to the account page and use another sign-in method.',
    }));
    throw accountChoiceError(res.status, data) ?? new Error((data.error as string) || `HTTP ${res.status}`);
  }
  return data as T;
}

// 登录/注册(合并流程)
export const sendEmailCode = (email: string) => post<{ ok: true }>('/v1/auth/email/send', { email });
export const verifyEmailCode = (email: string, code: string, options: { existingOnly?: boolean; signal?: AbortSignal } = {}) => postCanonicalSession('/v1/auth/email/verify', { email, code, ...(options.existingOnly || existingAccountRequired() ? { existingOnly: true } : {}) }, false, options.signal);
// 账号密码登录不依赖邮件或短信投递。
export const loginPassword = (username: string, password: string, signal?: AbortSignal, channel: 'email' | 'phone' = 'email') =>
  postCanonicalSession(`/v1/auth/${channel}/password`, { [channel]: username, password }, false, signal);
// 设置 / 修改 / 重置密码(登录态)。改密要 currentPassword;刚验证邮箱,或通过专用短信找回流程时可免旧密码。
export const setPassword = (password: string, currentPassword?: string) =>
  post<{ ok: true; hasPassword: true }>('/v1/auth/password/set', { password, currentPassword }, true);
// 移除密码,退回纯验证码登录(同 Notion 的 Remove password)。凭据要求同上。
export const removePassword = (currentPassword?: string) =>
  post<{ ok: true; hasPassword: false }>('/v1/auth/password/remove', { currentPassword }, true);
/**
 * 注销账号(立即生效,不可恢复)。confirm 要与账号主标识一致(shared 的 primaryHandle:
 * 邮箱 > 手机 > WCA ID),设了密码的账号还要一并交当前密码 —— 两道闸都在服务端复核。
 */
export const deleteAccount = (confirm: string, password?: string) =>
  post<{ ok: true }>('/v1/auth/account/delete', { confirm, password }, true);
export const issueAccountMergeCode = (expectedUid: number) =>
  post<{ code: string; expiresInSeconds: number }>('/v1/auth/account/merge/code', { expectedUid }, true);
export const issueIdentityLinkCode = (expectedUid: number, signal?: AbortSignal) =>
  post<{ linkCode: string; expiresInSeconds: number }>('/v1/auth/identity/link-code', { expectedUid }, true, signal);
export const mergeAccount = (code: string, expectedSourceUid: number) =>
  post<{ ok: true; token: string; user: SessionUser }>('/v1/auth/account/merge', { code, expectedSourceUid }, true);
// 修改站内用户名后同时换发带新名字的 JWT,供本机登录态原子刷新。
export const updateDisplayName = (name: string) =>
  post<{ ok: true; token: string; user: SessionUser }>('/v1/auth/profile', { name }, true);
export async function fetchTeacherSignature(signal?: AbortSignal): Promise<TeacherSignature> {
  const { response, data } = await authJson<{ teacherSignature?: TeacherSignature }>('/v1/auth/profile?v=4', {
    headers: authHeaders(false), cache: 'no-store', signal,
  });
  if (!response.ok || !data.teacherSignature) throw new Error('Teacher signature unavailable');
  return data.teacherSignature;
}
export const updateTeacherSignature = (teacherSignature: TeacherSignature, expectedUid: number) =>
  post<{ ok: true; teacherSignature: TeacherSignature }>('/v1/auth/profile', { teacherSignature, expectedUid }, true);

export async function fetchAccountDeskPetSelection(signal?: AbortSignal): Promise<string | null> {
  const { response, data } = await authJson<{ deskPetSelection?: string | null }>('/v1/auth/profile?v=3', {
    headers: authHeaders(false), cache: 'no-store', signal,
  });
  if (!response.ok || !Object.hasOwn(data, 'deskPetSelection')) throw new Error('Account preference unavailable');
  return data.deskPetSelection ?? null;
}
export const updateAccountDeskPetSelection = (deskPetSelection: string, expectedUid: number, signal?: AbortSignal) =>
  post<{ ok: true }>('/v1/auth/profile', { deskPetSelection, expectedUid }, true, signal);

export async function fetchAccountBasicProfile(signal?: AbortSignal): Promise<AccountBasicProfile> {
  const response = await sessionFetch(apiUrl('/v1/auth/profile?v=2'), {
    headers: { Authorization: `Bearer ${getSessionToken()}` },
    signal,
    cache: 'no-store',
  });
  const data = (await response.json().catch(() => ({}))) as {
    profile?: AccountBasicProfile;
    error?: string;
  };
  if (!response.ok || !data.profile) throw Object.assign(new Error(data.error || `HTTP ${response.status}`), {status:response.status});
  return data.profile;
}
export const updateAccountBasicProfile = (
  basic: Pick<AccountBasicProfile, 'fullName' | 'birthDate' | 'gender' | 'countryIso2' | 'regionCode' | 'cityName'>,
) => post<{ ok: true; profile: AccountBasicProfile }>('/v1/auth/profile', { basic }, true);
export async function fetchAdminUser(userId: number): Promise<SessionUser> {
  const response = await sessionFetch(apiUrl(`/v1/auth/admin/users/${userId}`), {
    headers: authHeaders(false),
    cache: 'no-store',
  });
  return (await handleApi<{ user: SessionUser }>(response)).user;
}
export interface AdminUserIdentity {
  provider: string;
  providerUid: string;
  verifiedAt: string | null;
  createdAt: string;
}
export interface AdminUserRecord {
  id: number;
  displayName: string;
  avatarUrl: string | null;
  wcaId: string | null;
  isAdmin: boolean;
  isRootAdmin: boolean;
  birthDate: string | null;
  gender: string | null;
  countryIso2: string | null;
  regionCode: string | null;
  cityName: string | null;
  createdAt: string;
  updatedAt: string;
  passwordUpdatedAt: string | null;
  hasPassword: boolean;
  emailNotify: boolean;
  lang: string | null;
  lastDevice: {
    deviceType: 'phone' | 'tablet' | 'desktop' | 'other';
    osFamily: 'android' | 'ios' | 'windows' | 'macos' | 'linux' | 'other';
    osMajor: number | null;
    browserFamily: 'chrome' | 'edge' | 'firefox' | 'safari' | 'wechat' | 'webview' | 'other';
    browserMajor: number | null;
    container: 'wechat' | 'webview' | 'browser';
    lastSeenAt: string;
  } | null;
  identities: AdminUserIdentity[];
}
export type AdminAdministrator = Pick<AdminUserRecord, 'id' | 'displayName' | 'wcaId' | 'isAdmin' | 'isRootAdmin'>;
export interface AdminUsersResponse {
  canManageAdmins: boolean;
  canImpersonateUsers: boolean;
  administrators?: AdminAdministrator[];
  summary: {
    totalUsers: number;
    registeredToday: number;
    registeredLast7Days: number;
    wcaUsers: number;
    passwordUsers: number;
    completedProfiles: number;
    usersWithoutIdentity: number;
  };
  membershipSummary?: {
    activePersonal: number;
    activeEnterprise: number;
  };
  activity?: {
    from: string;
    to: string;
    timeZone: 'UTC';
    registrations: Array<{ date: string; count: number }>;
    memberships: Array<{ date: string; personal: number; enterprise: number }>;
  };
  daily: Array<{ date: string; count: number }>;
  providerCounts: Array<{ provider: string; count: number }>;
  users: AdminUserRecord[];
  pagination: { page: number; pageSize: number; total: number };
}
export async function fetchAdminUsers(params: {
  q?: string;
  provider?: string;
  page?: number;
  pageSize?: number;
  sort?: string;
  direction?: 'asc' | 'desc';
  from?: string;
  to?: string;
}): Promise<AdminUsersResponse> {
  const search = new URLSearchParams();
  search.set('v', '2');
  if (params.q) search.set('q', params.q);
  if (params.provider && params.provider !== 'all') search.set('provider', params.provider);
  if (params.page && params.page !== 1) search.set('page', String(params.page));
  if (params.pageSize) search.set('pageSize', String(params.pageSize));
  if (params.sort) search.set('sort', params.sort);
  if (params.direction) search.set('direction', params.direction);
  if (params.from) search.set('from', params.from);
  if (params.to) search.set('to', params.to);
  const response = await sessionFetch(apiUrl(`/v1/auth/admin/users?${search}`), {
    headers: authHeaders(false),
    cache: 'no-store',
  });
  return handleApi<AdminUsersResponse>(response);
}
export async function deleteAdminUser(userId: number, confirmUserId: string): Promise<void> {
  const response = await sessionFetch(apiUrl(`/v1/auth/admin/users/${userId}/delete`), {
    method: 'POST',
    headers: authHeaders(true),
    body: JSON.stringify({ confirmUserId }),
  });
  await handleApi<{ ok: true }>(response);
}

export async function updateAdminDisplayName(userId: number, name: string): Promise<SessionUser> {
  const response = await sessionFetch(apiUrl(`/v1/auth/admin/users/${userId}/profile`), {
    method: 'POST',
    headers: authHeaders(true),
    body: JSON.stringify({ name }),
  });
  return (await handleApi<{ ok: true; user: SessionUser }>(response)).user;
}
export async function updateAdminRole(
  userId: number,
  isAdmin: boolean,
): Promise<{ isAdmin: boolean; isRootAdmin: boolean }> {
  const response = await sessionFetch(apiUrl(`/v1/auth/admin/users/${userId}/admin`), {
    method: 'PATCH',
    headers: authHeaders(true),
    body: JSON.stringify({ isAdmin }),
  });
  return handleApi<{ ok: true; isAdmin: boolean; isRootAdmin: boolean }>(response);
}
export type AvatarChoice =
  | { kind: 'clawd'; preset: ClawdAvatarPresetId }
  | { kind: 'upload'; imageId: number }
  | { kind: 'wca' };
export const updateAvatar = (avatar: AvatarChoice) =>
  post<{ ok: true; token: string; user: SessionUser }>('/v1/auth/profile', { avatar }, true);
export const sendPhoneCode = (phone: string) => post<{ ok: true }>('/v1/auth/phone/send', { phone });
export const verifyPhoneCode = (phone: string, code: string, options: { signal?: AbortSignal } = {}) => postCanonicalSession('/v1/auth/phone/verify', { phone, code, ...(existingAccountRequired() ? { existingOnly: true } : {}) }, false, options.signal);
export const sendPhonePasswordResetCode = (phone: string) =>
  post<{ ok: true }>('/v1/auth/phone/send', { phone, purpose: 'password_reset' });
export const verifyPhonePasswordResetCode = (phone: string, code: string, signal?: AbortSignal) =>
  postCanonicalSession('/v1/auth/phone/verify', { phone, code, purpose: 'password_reset' }, false, signal);

// 绑定(登录态)
export const linkEmailSend = (email: string) => post<{ ok: true }>('/v1/auth/link/email/send', { email }, true);
export const linkEmailVerify = (email: string, code: string) => post<{ ok: true; identities: Identity[] }>('/v1/auth/link/email/verify', { email, code }, true);
// 换绑邮箱:发码复用 linkEmailSend(同一个 'link' 用途的码),只有最后一步落库不同 ——
// 原地改那条 email 身份。一个账号只能一个邮箱,而唯一的登录方式又不许解绑,所以「先解绑
// 再绑定」对只有邮箱的账号是死路。
export const replaceEmailVerify = (email: string, code: string) => post<{ ok: true; identities: Identity[] }>('/v1/auth/email/replace', { email, code }, true);
export const linkPhoneSend = (phone: string) => post<{ ok: true }>('/v1/auth/link/phone/send', { phone }, true);
export const linkPhoneVerify = (phone: string, code: string) => post<{ ok: true; identities: Identity[] }>('/v1/auth/link/phone/verify', { phone, code }, true);
// 换绑手机号:同 replaceEmailVerify,理由一样(0103 起手机也是一个账号一条)。
export const replacePhoneVerify = (phone: string, code: string) => post<{ ok: true; identities: Identity[] }>('/v1/auth/phone/replace', { phone, code }, true);
export const linkWca = (accessToken: string, signal?: AbortSignal, expectedUid?: number) => post<{ ok: true; token?: string; user?: SessionUser; identities: Identity[] }>('/v1/auth/link/wca', { accessToken, expectedUid }, true, signal);
export const unlinkIdentity = (provider: string, providerUid?: string) => post<{ ok: true; token?: string; user?: SessionUser; identities: Identity[] }>('/v1/auth/unlink', { provider, providerUid }, true);

// Google(浏览器经墙外中继换来的断言 → 后端离线验签;登录/绑定各一条,同 email/phone 的两段式)
export const loginGoogle = (assertion: string, signal?: AbortSignal) => postCanonicalSession('/v1/auth/google', { assertion }, false, signal);
async function postCanonicalSession(path: string, body: unknown, auth = false, signal?: AbortSignal): Promise<SessionResp> {
  const response = await post<SessionResp>(path, body, auth, signal);
  return canonicalSessionResponse(response);
}
function canonicalSessionResponse(response: SessionResp): SessionResp {
  const session = decodeWebSession(response);
  if (!session) throw new Error('invalid account session');
  return { ...session, ...(typeof response.isNew === 'boolean' ? { isNew: response.isNew } : {}) };
}
export const loginWca = (accessToken: string, signal?: AbortSignal) => postCanonicalSession('/v1/auth/exchange', { accessToken }, false, signal);
export const completeIdentityChoice = (ticket: string, action: 'create' | 'link', expectedUid?: number, signal?: AbortSignal, acceptedPolicies?: true) =>
  postCanonicalSession('/api/identity-choice', { operation: 'complete', ticket, action, acceptedPolicies, ...(expectedUid === undefined ? {} : { expectedUid }) }, action === 'link', signal);
export const linkGoogle = (assertion: string, expectedUid?: number) => post<{ ok: true; identities: Identity[] }>('/v1/auth/link/google', { assertion, expectedUid }, true);

// 国内三方(微信/QQ/支付宝/抖音):授权码重定向流。浏览器跳授权页 → 回调拿 code → 交后端换身份。
export type SocialProvider = 'wechat' | 'qq' | 'alipay' | 'douyin';
export const SOCIAL_PROVIDERS: readonly SocialProvider[] = ['wechat', 'qq', 'alipay', 'douyin'];
export type RedirectAuthProvider = SocialProvider | 'apple';
export const REDIRECT_AUTH_PROVIDERS: readonly RedirectAuthProvider[] = ['apple', ...SOCIAL_PROVIDERS];
// 服务端验签 state；Apple 额外验证只在 POST body 传递的浏览器 PKCE verifier。
export const loginSocial = (provider: RedirectAuthProvider, code: string, state: string, codeVerifier?: string, signal?: AbortSignal) => postCanonicalSession(provider === 'apple' ? '/v1/auth/apple' : `/v1/auth/social/${provider}`, { code, state, ...(provider === 'apple' ? { codeVerifier } : {}) }, false, signal);
export const linkSocial = (provider: RedirectAuthProvider, code: string, state: string, codeVerifier?: string, signal?: AbortSignal) => post<{ ok: true; identities: Identity[] }>(provider === 'apple' ? '/v1/auth/link/apple' : `/v1/auth/link/social/${provider}`, { code, state, ...(provider === 'apple' ? { codeVerifier } : {}) }, true, signal);
/** 服务端下发的授权页 URL(redirect_uri + 签名 state 均由服务端固定,保证与换 code 时一致)。 */
export async function fetchSocialAuthorization(provider: RedirectAuthProvider, intent: 'login' | 'link', codeChallenge?: string, signal?: AbortSignal, mobile?: string): Promise<{ url: string; siteOrigin?: string }> {
  const path = provider === 'apple' ? `/v1/auth/apple/authorize?intent=${intent}&codeChallenge=${encodeURIComponent(codeChallenge ?? '')}` : `/v1/auth/social/authorize?provider=${provider}&intent=${intent}${mobile ? '&mobile=' + encodeURIComponent(mobile) : ''}`;
  const { response: res, data } = await authJson<{ url?: string; siteOrigin?: string; error?: string }>(path, {
    cache: 'no-store',
    signal,
    ...(intent === 'link' ? { headers: authHeaders(false) } : {}),
  });
  if (!res.ok || !data.url) throw new Error(data.error || `HTTP ${res.status}`);
  return { url: data.url, siteOrigin: data.siteOrigin };
}

export interface WechatBrowserLoginStart {
  expiresIn: number;
  ticket: string;
  urlLink: string;
}

export const startWechatBrowserLogin = () => post<WechatBrowserLoginStart>(
  '/v1/auth/wechat/browser-session/start',
  existingAccountRequired() ? { existingOnly: true } : {},
);

export async function exchangeWechatBrowserLogin(ticket: string): Promise<SessionResp | null> {
  const res = await sessionFetch(apiUrl('/v1/auth/wechat/browser-session/exchange'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ticket }),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (res.status === 202 && data.status === 'pending') return null;
  if (!res.ok) throw new Error((data.error as string) || `HTTP ${res.status}`);
  return canonicalSessionResponse(data as unknown as SessionResp);
}

export interface AuthProviders {
  email: boolean; phone: boolean; wca: boolean;
  apple: boolean;
  googleClientId: string | null; googleRelayUrl: string | null;
  social: Record<SocialProvider, string | null>;
}
let providersCache: AuthProviders | null = null;
let providersRequest: Promise<AuthProviders> | null = null;
/** 服务端已配置的登录方式(env 未配 email/sms/google 则对应关闭)。成功结果进模块缓存;
 *  拿不到就乐观全开 email/phone/wca(退化成旧行为:点未配的方式走 503 + 友好文案),
 *  但 google 拿不到 clientId/relayUrl 就是 null(没有它俩发不起弹窗/验不了真,不能乐观)。 */
const NO_SOCIAL: Record<SocialProvider, string | null> = { wechat: null, qq: null, alipay: null, douyin: null };
function normSocial(raw: unknown): Record<SocialProvider, string | null> {
  const s = (raw ?? {}) as Record<string, unknown>;
  const out = { ...NO_SOCIAL };
  for (const p of SOCIAL_PROVIDERS) out[p] = typeof s[p] === 'string' && s[p] ? (s[p] as string) : null;
  return out;
}
export async function fetchAuthProviders(): Promise<AuthProviders> {
  if (providersCache) return providersCache;
  providersRequest ??= loadAuthProviders().finally(() => { providersRequest = null; });
  return providersRequest;
}

async function loadAuthProviders(): Promise<AuthProviders> {
  try {
    const { response: res, data: d } = await authJson<Partial<AuthProviders>>('/v1/auth/providers');
    // Never cache a malformed success as a configuration with no login methods.
    if (res.ok && d && (typeof d.email === 'boolean' || typeof d.phone === 'boolean'
      || typeof d.wca === 'boolean' || typeof d.apple === 'boolean')) {
      providersCache = { email: d.email !== false, phone: d.phone !== false, wca: d.wca !== false, apple: d.apple === true, googleClientId: d.googleClientId ?? null, googleRelayUrl: d.googleRelayUrl ?? null, social: normSocial(d.social) };
      return providersCache;
    }
  } catch { /* ignore */ }
  return { email: true, phone: true, wca: true, apple: false, googleClientId: null, googleRelayUrl: null, social: { ...NO_SOCIAL } };
}

/** canResetPassword:邮箱或专用短信找回授权可改密，仅邮箱授权可免旧密码移除。 */
export async function fetchIdentities(): Promise<{ identities: Identity[]; hasPassword: boolean; canResetPassword: boolean; canRemovePassword: boolean }> {
  const { response: res, data } = await authJson<{ identities?: Identity[]; hasPassword?: boolean; canResetPassword?: boolean; canRemovePassword?: boolean }>('/v1/auth/identities', {
    headers: { Authorization: `Bearer ${getSessionToken()}` },
    cache: 'no-store',
  });
  if (!res.ok || !Array.isArray(data.identities)) throw new Error(tr({ zh: '无法读取账号信息，请重试或重新登录。', en: 'Could not load account details. Retry or sign in again.' }));
  return { identities: data.identities, hasPassword: !!data.hasPassword, canResetPassword: !!data.canResetPassword, canRemovePassword: !!data.canRemovePassword };
}

export async function syncSiteSettings(uid: number, signal: AbortSignal,
  update?: { seed: SiteSettings; patch: Partial<SiteSettings>; dismissIds?: number[] }): Promise<(SiteSettings & {
    dismissedHomeNotices?: Record<string, true>;
  }) | null> {
  const { response, data } = await authJson<{ uid?: number; settings?: unknown }>('/v1/auth/site-settings', {
    method: update ? 'POST' : 'GET', headers: authHeaders(Boolean(update)), signal, cache: 'no-store',
    body: update ? JSON.stringify({ expectedUid: uid, ...update }) : undefined,
  });
  if (!response.ok || data.uid !== uid) throw new Error('Account settings unavailable');
  if (data.settings === null && !update) return null;
  const settings = decodeSiteSettings(data.settings);
  if (!settings) throw new Error('Invalid account settings');
  const confirmed = (data.settings as { dismissedHomeNotices?: Record<string, true> }).dismissedHomeNotices;
  return confirmed ? { ...settings, dismissedHomeNotices: confirmed } : settings;
}
