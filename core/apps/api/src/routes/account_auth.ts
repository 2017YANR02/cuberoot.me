import { OwnerDataConflictError } from '../utils/account_ownership.js';
import { createHash } from 'node:crypto';
import { DEFAULT_OPEN_PETS, type DeskPetEntry } from '@cuberoot/shared/deskpet';
import { registrationReport, membershipSummaryReport } from '../utils/admin_reports.js';
/**
 * 内部账号认证路由 —— 邮箱/手机验证码登录 + 多身份绑定(WCA / email / phone),挂在 /v1 下。
 *
 * 身份模型:内部 uid 为唯一账号;email/phone/wca 都是可绑定的 identity。requireAuth 已把
 *          uid + 真实 wcaId 从 JWT 解出,link/unlink 走当前登录用户的 uid。
 * 安全:验证码只存哈希(account.ts),6 位、10 分钟、5 次上限、60s 冷却;发/验都过 IP 限流。
 *      合并登录/注册为同一流程 → 天然免用户枚举(不泄露某邮箱是否已注册)。
 * 可选服务:email/sms 未配 env 时对应端点返 503(不崩),与 membership 同款降级。
 */
import { decodeSiteSettings, decodeSiteSettingsPatch, type SiteSettings } from '@cuberoot/shared/appearance';
import { parseTeacherSignature, type TeacherSignature } from '@cuberoot/shared/account';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import type { Context } from 'hono';
import { getAccountAvatarPreset, isClawdAvatarPreset } from '@cuberoot/shared/account-avatar';
import { ADMIN_WCA_IDS, isAdminWcaId } from '@cuberoot/shared/admin';
import {
  decodeMobileAuthRequest, MOBILE_AUTH_CALLBACK_SCHEMES,
  isMobileAuthCodeChallenge, isMobileAuthProvider,
  webSessionError,
  type WebSession,
} from '@cuberoot/shared/auth/web-session';
import { getIp } from '../utils/analytics_helpers.js';
import { query, sql } from '../db/connection.js';
import { AdminActivityRangeError, resolveAdminActivityRange } from '../utils/admin_activity.js';
import { checkRateLimit, requireAdmin } from '../utils/recon_helpers.js';
import { RateLimitError } from '../utils/rate_limit.js';
import { signSession, verifySession, hasFreshEmailGrant, hasFreshPhonePasswordResetGrant } from '../utils/session.js';
import { beginIdentityLogin, beginWechatPhoneIdentityLogin, resolveDouyinIdentity, completeIdentityChoice, IdentityChoiceError, issueIdentityLinkCode, previewIdentityLinkCode } from '../utils/identity_choice.js';
import { startAppLink, openAppLink, appLinkTarget, declineAppLink, verifyAppLink, manageAppLink, MissingWcaId } from '../utils/app_link.js';
import { captureAccountDevice } from '../utils/account_device.js';
import {
  issueCode, withVerifiedCode, loginWithIdentity, IdentityNotFoundError, addIdentity, removeIdentity, replaceCredentialIdentity,
  getIdentities, getUserById, findUserByIdentity, publicUser,
  normalizeEmail, isValidEmail, normalizePhone, isValidPhone, isValidPassword,
  normalizeDisplayName, isValidDisplayName, updateDisplayName,
  getAccountBasicProfile, updateAccountBasicProfile, normalizeWcaBasicProfile,
  isAccountGender, isValidBirthDate, normalizeCountryIso2, isValidCountryIso2,
  normalizeAccountRegionCode, isValidAccountRegionCode,
  normalizeAccountCityName, isValidAccountCityName, isValidAccountLocation,
  updateClawdAvatar, updateUploadedAvatar, resetAvatarToWca,
  loginWithPassword, setPassword, clearPassword, getPasswordHash, verifyPassword,
  ownerKey, primaryHandle,
  type Provider,
} from '../utils/account.js';
import { AccountHasMembershipContractError, AccountOwnsOrganizationError, deleteAccount } from '../utils/account_delete.js';
import { AccountMergeError, mergeAccounts, parseAccountMergeCode } from '../utils/account_merge.js';
import { consumeWechatWcaLink, issueWechatWcaLink } from '../utils/web_session_ticket.js';
import { emailConfigured } from '../utils/email.js';
import { EmailCodeActionError, issueEmailCode, loginWithEmailCode, bindEmailWithCode } from '../utils/email_code_auth.js';
import { smsConfigured } from '../utils/sms.js';
import { PhoneCodeActionError, issuePhoneCode, loginWithPhoneCode, resetPasswordWithPhoneCode, bindPhoneWithCode } from '../utils/phone_code_auth.js';
import { googleConfigured, googleClientId, googleRelayUrl, verifyGoogleAssertion } from '../utils/google.js';
import { AppleLoginError, appleAuthorize, appleCallbackUrl, appleConfigured, exchangeAppleCode, exchangeAppleNativeCode } from '../utils/apple_login.js';
import {
  socialLoginConfigured, socialAppId, nativeSocialClient, exchangeNativeSocialCode, socialAuthorizeUrl, exchangeSocialCode, verifySocialState,
  isSocialProvider, SOCIAL_PROVIDERS, type SocialProvider, type SocialUser,
} from '../utils/social_login.js';
import {
  exchangeWechatMiniProgramCode,
  exchangeWechatMiniProgramPhoneCode,
  generateWechatMiniProgramUrlLink,
  WechatMiniProgramError,
  wechatMiniProgramConfigured,
} from '../utils/wechat_miniprogram.js';
import {
  getDouyinMiniProgramCredentials,
  exchangeDouyinMiniProgramCode,
  DouyinMiniProgramError,
} from '../utils/douyin_miniprogram.js';
import { getDouyinAlliedId } from '../utils/douyin_allied_id.js';
import {
  consumeMobileSessionTicket,
  consumeWechatBrowserSession,
  consumeWebSessionTicket,
  approveWechatBrowserSession,
  issueMobileSessionTicket,
  issueWechatBrowserSession,
  issueWebSessionTicket,
  rejectWechatBrowserSession,
} from '../utils/web_session_ticket.js';
import { requireAppUserId } from '../utils/app_user_auth.js';
import { apiOrigin } from '../utils/api_origin.js';

export const accountAuthRoutes = new Hono();

// 语言(仅用于验证码邮件文案),从 Accept-Language 粗判。
function langOf(c: Context): 'zh' | 'en' {
  return (c.req.header('Accept-Language') ?? '').toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

/**
 * 本次会话是否「刚用邮箱验证码登录」(15 分钟窗口,见 session.ts)。
 * 凭此可免旧密码设 / 改 / 移除密码 —— 即业界的「忘记密码」重置路径。
 */
function emailGrant(c: Context): boolean {
  const h = c.req.header('Authorization');
  return h?.startsWith('Bearer ') ? hasFreshEmailGrant(h.slice(7)) : false;
}

/** 本次会话是否由「找回密码」用途的手机验证码签出。普通短信登录明确不算。 */
function phonePasswordResetGrant(c: Context): boolean {
  const h = c.req.header('Authorization');
  return h?.startsWith('Bearer ') ? hasFreshPhonePasswordResetGrant(h.slice(7)) : false;
}

function canResetPassword(c: Context): boolean {
  return emailGrant(c) || phonePasswordResetGrant(c);
}

function parsePhoneCodePurpose(value: unknown): 'login' | 'password_reset' | null {
  if (value == null || value === 'login') return 'login';
  return value === 'password_reset' ? value : null;
}

/** Keep auth contract endpoints on a stable error wire shape. */
function authRateLimitResponse(
  c: Context,
  options?: { bucket?: string; max?: number },
  subject = getIp(c),
): Response | null {
  try {
    checkRateLimit(subject, options);
    return null;
  } catch (error) {
    if (!(error instanceof Error) || error.message !== 'Rate limit exceeded') throw error;
    c.header('Retry-After', String(error instanceof RateLimitError ? error.retryAfterSeconds : 5));
    return c.json(webSessionError('RATE_LIMITED', error.message), 429);
  }
}

async function ticketApplicant(c: Context): Promise<{ uid: number } | { response: Response }> {
  try {
    return { uid: await requireAppUserId(c) };
  } catch (error) {
    if (error instanceof Error && error.message === 'Authentication required') {
      return { response: c.json(webSessionError('UNAUTHENTICATED', error.message), 401) };
    }
    if (error instanceof Error && error.message.includes('suspended')) {
      return { response: c.json(webSessionError('ACCOUNT_BLOCKED', error.message), 403) };
    }
    throw error;
  }
}

// ── 可用登录方式(供前端隐藏未配置的 tab;env 未配 email/sms 时对应值 false)──
accountAuthRoutes.get('/auth/providers', (c) => {
  c.header('Cache-Control', 'no-store');
  const localDevelopment = process.env.NODE_ENV === 'development' && process.env.CUBEROOT_LOCAL_DB === '1';
  // 国内三方(微信/QQ/支付宝):配了凭据才亮 appId(公开值),没配为 null → 前端隐藏入口。
  const social: Record<string, string | null> = {};
  for (const p of SOCIAL_PROVIDERS) social[p] = socialAppId(p);
  return c.json({
    email: localDevelopment || emailConfigured(), phone: smsConfigured(), wca: !localDevelopment, apple: appleConfigured(),
    googleClientId: googleClientId(), googleRelayUrl: googleRelayUrl(),
    social,
    nativeSocial: Object.fromEntries(['ios', 'android', 'huawei', 'harmony'].map(platform => [platform, {
      wechat: nativeSocialClient('wechat', platform)?.appId ?? null,
      douyin: nativeSocialClient('douyin', platform)?.appId ?? null,
    }])),
  });
});

function appleErrorResponse(c: Context, error: unknown): Response {
  if (error instanceof Error && error.name === 'BodyLimitError') throw error;
  const reason = error instanceof AppleLoginError ? error.code : 'unavailable';
  if (reason === 'not-configured') return c.json({ error: 'apple not configured' }, 503);
  if (reason === 'invalid-credential') return c.json({ error: 'invalid apple credential' }, 401);
  return c.json({ error: 'apple service unavailable; please retry' }, 502);
}

accountAuthRoutes.get('/auth/apple/authorize', async (c) => {
  c.header('Cache-Control', 'no-store');
  const rateLimited = authRateLimitResponse(c, { bucket: 'apple-authorize', max: 30 });
  if (rateLimited) return rateLimited;
  const intent = c.req.query('intent') ?? 'login';
  if (intent !== 'login' && intent !== 'link') return c.json({ error: 'invalid intent' }, 400);
  const accountId = intent === 'link' ? await requireAppUserId(c) : undefined;
  try { return c.json(appleAuthorize(intent, c.req.query('codeChallenge') ?? '', accountId)); }
  catch (error) { return appleErrorResponse(c, error); }
});

// Apple's form_post ends at the API. The existing website callback performs browser-state
// verification and resumes the canonical LoginForm/mobile PKCE handoff; never put JWTs in URLs.
accountAuthRoutes.post('/auth/apple/callback', bodyLimit({ maxSize: 16 * 1024 }), async (c) => {
  c.header('Cache-Control', 'no-store');
  c.header('Referrer-Policy', 'no-referrer');
  const rateLimited = authRateLimitResponse(c, { bucket: 'apple-callback', max: 30 });
  if (rateLimited) return rateLimited;
  if (!(c.req.header('Content-Type') ?? '').toLowerCase().startsWith('application/x-www-form-urlencoded')) {
    return c.json({ error: 'invalid apple callback' }, 400);
  }
  try {
    const fields = await c.req.parseBody();
    return c.redirect(appleCallbackUrl(fields), 303);
  } catch (error) { return appleErrorResponse(c, error); }
});

async function completeAppleLogin(c: Context, intent: 'login' | 'link'): Promise<Response> {
  c.header('Cache-Control', 'no-store');
  const rateLimited = authRateLimitResponse(c, { bucket: 'apple-exchange', max: 30 });
  if (rateLimited) return rateLimited;
  if (!appleConfigured()) return c.json({ error: 'apple not configured' }, 503);
  const uid = intent === 'link' ? await requireAppUserId(c) : null;
  const body = await c.req.json<{ code?: unknown; state?: unknown; codeVerifier?: unknown }>().catch((error: unknown) => {
    if (!(error instanceof SyntaxError)) throw error;
    return {} as { code?: unknown; state?: unknown; codeVerifier?: unknown };
  });
  if (!body || typeof body.code !== 'string' || typeof body.state !== 'string' || typeof body.codeVerifier !== 'string') {
    return c.json({ error: 'code, state and verifier required' }, 400);
  }
  let identity;
  try { identity = await exchangeAppleCode(body.code, body.state, intent, body.codeVerifier, uid ?? undefined); }
  catch (error) { return appleErrorResponse(c, error); }
  if (uid !== null) {
    if (await addIdentity(uid, 'apple', identity.sub, undefined, undefined, undefined, undefined, identity) === 'conflict') {
      return c.json({ error: 'apple account already linked to another account' }, 409);
    }
    return c.json({ ok: true, identities: await getIdentities(uid) });
  }
  const result = await beginIdentityLogin({ provider: 'apple', providerUid: identity.sub, profile: { name: '' }, appleCredential: identity });
  if ('pending' in result) return c.json(result, 409);
  const { user, isNew } = result;
  await captureAccountDevice(user.id, c.req.header('User-Agent'));
  const token = signSession({ uid: user.id, wcaId: user.wca_id, name: user.display_name });
  return c.json({ token, user: publicUser(user), isNew });
}
accountAuthRoutes.post('/auth/apple', bodyLimit({ maxSize: 4096 }), (c) => completeAppleLogin(c, 'login'));
accountAuthRoutes.post('/auth/link/apple', bodyLimit({ maxSize: 4096 }), (c) => completeAppleLogin(c, 'link'));
accountAuthRoutes.post('/auth/apple/native', bodyLimit({ maxSize: 16 * 1024 }), c => completeNativeApple(c, null));
accountAuthRoutes.post('/auth/link/apple/native', bodyLimit({ maxSize: 16 * 1024 }), async c =>
  completeNativeApple(c, await requireAppUserId(c)));

async function completeNativeApple(c: Context, uid: number | null) {
  c.header('Cache-Control', 'no-store');
  const rateLimited = authRateLimitResponse(c, { bucket: 'apple-exchange', max: 30 });
  if (rateLimited) return rateLimited;
  if (!appleConfigured()) return c.json({ error: 'apple not configured' }, 503);
  const body = await c.req.json<{ code?: unknown; identityToken?: unknown; nonce?: unknown; expectedUid?: unknown }>().catch((error: unknown) => {
    if (!(error instanceof SyntaxError)) throw error;
    return {} as { code?: unknown; identityToken?: unknown; nonce?: unknown; expectedUid?: unknown };
  });
  if (!body || typeof body.code !== 'string' || typeof body.identityToken !== 'string' || typeof body.nonce !== 'string') {
    return c.json({ error: 'code, identityToken and nonce required' }, 400);
  }
  if (uid !== null && body.expectedUid !== uid) return c.json({ error: 'account changed' }, 409);
  let identity;
  try { identity = await exchangeAppleNativeCode(body.code, body.identityToken, body.nonce); }
  catch (error) { return appleErrorResponse(c, error); }
  if (uid !== null) {
    const result = await addIdentity(uid, 'apple', identity.sub, undefined, undefined, undefined, undefined, identity);
    if (result !== 'ok') return c.json({ error: 'apple account already linked to another account' }, 409);
    return c.json({ ok: true });
  }
  const result = await beginIdentityLogin({ provider: 'apple', providerUid: identity.sub, profile: { name: '' }, appleCredential: identity });
  if ('pending' in result) return c.json(result, 409);
  const { user, isNew } = result;
  await captureAccountDevice(user.id, c.req.header('User-Agent'));
  const token = signSession({ uid: user.id, wcaId: user.wca_id, name: user.display_name });
  return c.json({ token, user: publicUser(user), isNew });
}

function identityChoiceErrorResponse(c: Context, error: unknown) {
  if (error instanceof OwnerDataConflictError) return c.json({ error: 'data_conflict' }, 409);
  if (!(error instanceof IdentityChoiceError)) {
    console.error('[auth] identity completion failed');
    return c.json({ error: 'account service unavailable; please retry' }, 503);
  }
  return c.json({ code: error.code, error: error.message }, error.code === 'INVALID_IDENTITY_TICKET' ? 401
    : error.code === 'INVALID_IDENTITY_LINK_CODE' ? 400 : 409);
}

// The browser side never reads or updates a website session. Only the initiating
// App can confirm a verified identity, using its original account and private claim.
accountAuthRoutes.post('/auth/app-link/:action', bodyLimit({ maxSize: 16 * 1024 }), async c => {
  c.header('Cache-Control', 'no-store');
  const action = c.req.param('action');
  const body = await c.req.json<Record<string, unknown>>().catch(() => null);
  if (!body || typeof body !== 'object') return c.json({ error: 'invalid request' }, 400);
  const field = (key: string) => typeof body[key] === 'string' ? body[key] : '';
  if (action === 'open' || action === 'target' || action === 'decline' || action === 'verify') {
    const limited = authRateLimitResponse(c, { bucket: 'app-link-browser', max: 90 });
    if (limited) return limited;
    try {
      const browser = field('browser');
      if (action === 'open') return c.json(await openAppLink(browser, field('codeChallenge')));
      if (action === 'target') return c.json(await appLinkTarget(field('state'), browser));
      if (action === 'decline') {
        await declineAppLink(field('state'), browser);
        return c.json({ ok: true });
      }
      return c.json(await verifyAppLink(browser, { state: field('state'), code: field('code'), codeVerifier: field('codeVerifier'),
        accessToken: field('accessToken'), assertion: field('assertion') }));
    } catch (error) {
      if (error instanceof MissingWcaId) return c.json(webSessionError('WCA_ID_REQUIRED', 'WCA ID required'), 400);
      return c.json({ error: 'invalid or expired authorization' }, 400);
    }
  }
  const applicant = await ticketApplicant(c);
  if ('response' in applicant) return applicant.response;
  const { uid } = applicant;
  if (body.expectedUid !== uid) return c.json({ error: 'account changed' }, 409);
  const limited = authRateLimitResponse(c, { bucket: 'app-link-' + (action === 'status' ? 'status' : 'manage'),
    max: action === 'status' ? 300 : 60 }, String(uid));
  if (limited) return limited;
  try {
    if (action === 'start' && isMobileAuthProvider(body.provider)) {
      return c.json(await startAppLink(uid, body.provider, field('returnScheme'), field('language'), body.autoReturn === true));
    }
    if (action === 'status' || action === 'confirm' || action === 'cancel') {
      return c.json(await manageAppLink(uid, field('claim'), action, field('receipt')));
    }
    return c.json({ error: 'invalid request' }, 400);
  } catch (error) { return identityChoiceErrorResponse(c, error); }
});

accountAuthRoutes.post('/auth/identity/link-code', bodyLimit({ maxSize: 4096 }), async (c) => {
  c.header('Cache-Control', 'no-store');
  const limited = authRateLimitResponse(c, { bucket: 'identity-link-code', max: 10 });
  if (limited) return limited;
  const bearer = c.req.header('Authorization');
  let uid: number | undefined;
  try { uid = bearer?.startsWith('Bearer ') ? verifySession(bearer.slice(7)).uid : undefined; }
  catch { return c.json({ error: 'Authentication required' }, 401); }
  if (!uid) return c.json({ error: 'Authentication required' }, 401);
  const body = await c.req.json<{ expectedUid?: unknown }>().catch(() => null);
  if (body?.expectedUid !== uid || await requireAppUserId(c) !== uid) return c.json({ error: 'account changed; sign in again', code: 'ACCOUNT_CHANGED' }, 409);
  try {
    const result = await issueIdentityLinkCode(uid);
    return 'error' in result ? c.json({ error: 'too frequent' }, 429) : c.json(result);
  } catch (error) { return identityChoiceErrorResponse(c, error); }
});

accountAuthRoutes.post('/auth/identity/link-code/preview', bodyLimit({ maxSize: 4096 }), async (c) => {
  c.header('Cache-Control', 'no-store');
  const limited = authRateLimitResponse(c, { bucket: 'identity-link-preview', max: 30 });
  if (limited) return limited;
  const body = await c.req.json<{ ticket?: unknown; linkCode?: unknown }>().catch(() => null);
  if (!body || typeof body.ticket !== 'string' || typeof body.linkCode !== 'string') return c.json({ error: 'invalid identity choice' }, 400);
  try { return c.json(await previewIdentityLinkCode(body.ticket, body.linkCode)); }
  catch (error) { return identityChoiceErrorResponse(c, error); }
});

accountAuthRoutes.post('/auth/identity/complete', bodyLimit({ maxSize: 4096 }), async (c) => {
  c.header('Cache-Control', 'no-store');
  const limited = authRateLimitResponse(c, { bucket: 'identity-complete', max: 30 });
  if (limited) return limited;
  const body = await c.req.json<{ ticket?: unknown; action?: unknown; expectedUid?: unknown; linkCode?: unknown }>().catch(() => null);
  if (!body || typeof body.ticket !== 'string' || (body.action !== 'create' && body.action !== 'link' && body.action !== 'link_with_code' && body.action !== 'link_verified_phone')) {
    return c.json({ error: 'invalid identity choice' }, 400);
  }
  let uid: number | undefined;
  if (body.action === 'link_verified_phone') {
    if (typeof body.expectedUid !== 'number' || !Number.isSafeInteger(body.expectedUid) || body.expectedUid <= 0) {
      return c.json({ error: 'invalid identity choice' }, 400);
    }
    uid = body.expectedUid;
  }
  if (body.action === 'link_with_code') {
    if (typeof body.linkCode !== 'string' || typeof body.expectedUid !== 'number' || !Number.isSafeInteger(body.expectedUid) || body.expectedUid <= 0) {
      return c.json({ error: 'invalid identity choice' }, 400);
    }
    uid = body.expectedUid;
  }
  if (body.action === 'link') {
    // This endpoint must never accept legacy raw WCA tokens as an existing-account grant.
    const bearer = c.req.header('Authorization');
    try { uid = bearer?.startsWith('Bearer ') ? verifySession(bearer.slice(7)).uid : undefined; }
    catch { return c.json({ error: 'Authentication required' }, 401); }
    if (!uid) return c.json({ error: 'Authentication required' }, 401);
    if (body.expectedUid !== uid || await requireAppUserId(c) !== uid) {
      return c.json({ error: 'account changed; sign in again', code: 'ACCOUNT_CHANGED' }, 409);
    }
  }
  try {
    const { user, isNew, amr } = body.action === 'link_with_code'
      ? await completeIdentityChoice(body.ticket, body.action, uid, body.linkCode as string)
      : await completeIdentityChoice(body.ticket, body.action, uid);
    await captureAccountDevice(user.id, c.req.header('User-Agent'));
    const token = signSession({ uid: user.id, wcaId: user.wca_id, name: user.display_name, ...(amr ? { amr } : {}) });
    return c.json({ token, user: publicUser(user), isNew });
  } catch (error) {
    return identityChoiceErrorResponse(c, error);
  }
});

// ── 国内三方授权页 URL(服务端下发,redirect_uri 固定,state 为服务端签名的自包含 token)──
// 绑定时将当前账号纳入 state 签名。回调从 URL 读回、服务端验签，不依赖浏览器 sessionStorage
// (手机唤起支付宝 App 授权后回调常落到另一浏览器上下文 → sessionStorage 会丢)。
accountAuthRoutes.get('/auth/social/authorize', async (c) => {
  c.header('Cache-Control', 'no-store');
  const provider = c.req.query('provider') ?? '';
  const intent = c.req.query('intent') ?? 'login';
  if (intent !== 'login' && intent !== 'link') return c.json({ error: 'invalid intent' }, 400);
  if (!isSocialProvider(provider)) return c.json({ error: 'invalid provider' }, 400);
  let accountId: number | undefined;
  if (intent === 'link') {
    const applicant = await ticketApplicant(c);
    if ('response' in applicant) return applicant.response;
    accountId = applicant.uid;
  }
  // Alipay can finish in an entirely separate browser. Sign only the allowlisted
  // PKCE challenge and callback selector, never a redirect URL or a credential.
  const mobile = provider === 'alipay' && intent === 'login'
    ? decodeMobileAuthRequest(c.req.query('mobile') ?? '') : null;
  const scheme = MOBILE_AUTH_CALLBACK_SCHEMES.findIndex(value => mobile?.callbackUrl === value + '://auth/callback');
  const handoff = mobile?.provider === 'alipay' && scheme >= 0
    ? [scheme, mobile.language, mobile.codeChallenge, mobile.state].join('~') : undefined;
  const url = socialAuthorizeUrl(provider, intent, accountId, handoff);
  if (!url) return c.json({ error: `${provider} not configured` }, 503);
  return c.json({ url });
});

// Resolve aliases and either log in or queue the whole verified proof in one transaction.
async function beginDouyinLogin(subject: string, allied: string | null | undefined, openid?: string,
  profile: { name: string; avatar?: string | null } = { name: '' }) {
  const keys = [...new Set([subject, allied, openid].filter((key): key is string => Boolean(key)))];
  if (keys.length === 1) return beginIdentityLogin({ provider: 'douyin', providerUid: subject, profile });
  return sql.begin(async tx => {
    await resolveDouyinIdentity(tx, keys);
    return beginIdentityLogin({ provider: 'douyin', providerUid: subject,
      profile: { ...profile, douyinAliases: keys.slice(1) },
    }, { transaction: tx });
  });
}

// ── 国内三方登录(浏览器回调拿到 code → 此处服务端换 code → 建/取账号)──
accountAuthRoutes.post('/auth/social/:provider', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const provider = c.req.param('provider');
  if (!isSocialProvider(provider)) return c.json({ error: 'invalid provider' }, 400);
  if (!socialLoginConfigured(provider)) return c.json({ error: `${provider} not configured` }, 503);
  const { code, state } = await c.req.json<{ code?: string; state?: string }>().catch(() => ({ code: undefined, state: undefined }));
  if (!code) return c.json({ error: 'code required' }, 400);
  if (verifySocialState(state ?? '', provider)?.intent !== 'login') return c.json({ error: `invalid ${provider} state` }, 400);
  let g: SocialUser;
  try {
    g = await exchangeSocialCode(provider, code);
  } catch {
    return c.json({ error: `invalid ${provider} code` }, 401);
  }
  return finishSocialLogin(c, provider, g);
});

accountAuthRoutes.post('/auth/native-social/:provider', bodyLimit({ maxSize: 4096 }), c => completeNativeSocial(c, null));
accountAuthRoutes.post('/auth/link/native-social/:provider', bodyLimit({ maxSize: 4096 }), async c =>
  completeNativeSocial(c, await requireAppUserId(c)));

async function completeNativeSocial(c: Context, uid: number | null) {
  c.header('Cache-Control', 'no-store');
  const limited = authRateLimitResponse(c);
  if (limited) return limited;
  const provider = c.req.param('provider');
  if (provider !== 'wechat' && provider !== 'douyin') return c.json({ error: 'invalid provider' }, 400);
  const body = await c.req.json<{ platform?: unknown; code?: unknown; expectedUid?: unknown }>().catch(() => null);
  if (!body || typeof body.platform !== 'string' || typeof body.code !== 'string' || !body.code || body.code.length > 1024) {
    return c.json({ error: 'invalid request' }, 400);
  }
  if (uid !== null && body.expectedUid !== uid) return c.json({ error: 'account changed' }, 409);
  if (!socialLoginConfigured(provider) || !nativeSocialClient(provider, body.platform)) {
    return c.json({ error: 'native client unavailable' }, 503);
  }
  const user = await exchangeNativeSocialCode(provider, body.platform, body.code).catch(() => null);
  if (!user) return c.json({ error: 'invalid ' + provider + ' code' }, 401);
  if (uid !== null) return linkSocialIdentity(c, uid, provider, user);
  return finishSocialLogin(c, provider, user);
}

async function finishSocialLogin(c: Context, provider: SocialProvider, g: SocialUser) {
  const profile = { name: g.name || '', avatar: g.avatar ?? null };
  let result;
  try {
    result = provider === 'douyin'
      ? await beginDouyinLogin(g.sub, g.alliedId, undefined, profile)
      : await beginIdentityLogin({ provider, providerUid: g.sub, profile });
  } catch (error) {
    if (error instanceof IdentityChoiceError) return identityChoiceErrorResponse(c, error);
    throw error;
  }
  if ('pending' in result) return c.json(result, 409);
  const { user, isNew } = result;
  await captureAccountDevice(user.id, c.req.header('User-Agent'));
  const token = signSession({ uid: user.id, wcaId: user.wca_id, name: user.display_name });
  return c.json({ token, user: publicUser(user), isNew });
}

// ── 微信小程序登录(wx.login code → code2Session → UnionID)──
// UnionID 缺失时绝不退回 openid:两者命名空间不同,回退会给同一个人创建第二个账号。
accountAuthRoutes.post('/auth/wechat/miniprogram', bodyLimit({ maxSize: 4096 }), async (c) => {
  c.header('Cache-Control', 'no-store');
  const rateLimited = authRateLimitResponse(c);
  if (rateLimited) return rateLimited;
  if (!wechatMiniProgramConfigured()) {
    return c.json(webSessionError('WECHAT_NOT_CONFIGURED', 'wechat miniprogram not configured'), 503);
  }
  const body = await c.req.json<{ code?: unknown; create?: unknown; phoneCode?: unknown }>()
    .catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return c.json(webSessionError('INVALID_REQUEST', 'invalid code'), 400);
  }
  const code = typeof body.code === 'string' ? body.code.trim() : '';
  if (!code || code.length > 512) {
    return c.json(webSessionError('INVALID_REQUEST', 'invalid code'), 400);
  }
  if (body.create !== undefined && typeof body.create !== 'boolean') {
    return c.json(webSessionError('INVALID_REQUEST', 'invalid login request'), 400);
  }
  const phoneCode = typeof body.phoneCode === 'string' ? body.phoneCode.trim() : '';
  if (body.phoneCode !== undefined && (!phoneCode || phoneCode.length > 512)) {
    return c.json(webSessionError('INVALID_REQUEST', 'invalid phone authorization code'), 400);
  }

  let wechatSession;
  try {
    wechatSession = await exchangeWechatMiniProgramCode(code);
  } catch (error) {
    if (error instanceof WechatMiniProgramError) {
      if (error.code === 'invalid-code') {
        return c.json(webSessionError('INVALID_WECHAT_CODE', 'invalid wechat code'), 401);
      }
      if (error.code === 'rate-limited') {
        return c.json(webSessionError('RATE_LIMITED', 'wechat login rate limited'), 429);
      }
      if (error.code === 'blocked-user') {
        return c.json(webSessionError('ACCOUNT_BLOCKED', 'wechat login blocked'), 403);
      }
    }
    console.error('[auth] wechat miniprogram exchange failed');
    return c.json(webSessionError('WECHAT_UNAVAILABLE', 'wechat service unavailable'), 502);
  }
  if (!wechatSession.unionid) {
    return c.json(webSessionError('WECHAT_UNIONID_REQUIRED', 'wechat unionid required'), 409);
  }
  const linkedUser = await findUserByIdentity('wechat', wechatSession.unionid);
  if (!linkedUser && !phoneCode) {
    return c.json(webSessionError(
      'WECHAT_PHONE_REQUIRED',
      'authorize a phone number to continue, or link an existing account',
    ), 409);
  }
  let result;
  if (phoneCode) {
    try {
      const phone = await exchangeWechatMiniProgramPhoneCode(phoneCode, wechatSession.openid);
      result = await beginWechatPhoneIdentityLogin(wechatSession.unionid, phone);
      if ('pending' in result) return c.json(result, 409);
    } catch (error) {
      if (error instanceof IdentityChoiceError) return identityChoiceErrorResponse(c, error);
      if (error instanceof WechatMiniProgramError) {
        if (error.code === 'invalid-phone-code') return c.json(webSessionError('INVALID_WECHAT_PHONE_CODE', 'phone authorization expired; please authorize again'), 401);
        if (error.code === 'unsupported-phone') return c.json(webSessionError('WECHAT_PHONE_UNSUPPORTED', 'use a mainland China phone number or link an existing account'), 400);
        if (error.code === 'rate-limited') return c.json(webSessionError('RATE_LIMITED', 'wechat phone authorization rate limited'), 429);
        if (error.code === 'blocked-user') return c.json(webSessionError('ACCOUNT_BLOCKED', 'wechat authorization blocked'), 403);
      }
      console.error('[auth] wechat phone authorization failed');
      return c.json(webSessionError('WECHAT_PHONE_UNAVAILABLE', 'wechat phone service unavailable'), 502);
    }
  } else result = { user: linkedUser!, isNew: false };
  const { user, isNew } = result;
  await captureAccountDevice(user.id, c.req.header('User-Agent'));
  const token = signSession({ uid: user.id, wcaId: user.wca_id, name: user.display_name });
  const session: WebSession = { token, user: publicUser(user) };
  return c.json({ ...session, isNew });
});

// ── iPhone Safari → 微信小程序确认 → 原 Safari 会话 ──
// 浏览器 ticket 与小程序 approval 是两把独立的 256-bit 单次密钥，数据库只存摘要。
accountAuthRoutes.post('/auth/wechat/browser-session/start', async (c) => {
  c.header('Cache-Control', 'no-store');
  const rateLimited = authRateLimitResponse(c, { bucket: 'wechat-browser-start', max: 15 });
  if (rateLimited) return rateLimited;
  if (!wechatMiniProgramConfigured()) {
    return c.json({ error: 'wechat miniprogram not configured' }, 503);
  }

  const body = await c.req.json<{ existingOnly?: unknown }>().catch(() => ({} as { existingOnly?: unknown }));
  if (body.existingOnly !== undefined && typeof body.existingOnly !== 'boolean') return c.json({ error: 'invalid login request' }, 400);
  const existingOnly = body.existingOnly === true;
  const pending = await issueWechatBrowserSession(existingOnly);
  try {
    const params = new URLSearchParams({ browserLogin: pending.approval });
    if (existingOnly) params.set('existingOnly', '1');
    const urlLink = await generateWechatMiniProgramUrlLink(
      params.toString(),
      Math.floor(Date.now() / 1000) + pending.expiresIn,
    );
    return c.json({ ticket: pending.ticket, urlLink, expiresIn: pending.expiresIn });
  } catch (error) {
    console.error('[auth] wechat URL Link generation failed:', error instanceof Error ? error.message : error);
    return c.json({ error: 'wechat service unavailable' }, 502);
  }
});

accountAuthRoutes.post('/auth/wechat/browser-session/approve', async (c) => {
  c.header('Cache-Control', 'no-store');
  const rateLimited = authRateLimitResponse(c, { bucket: 'wechat-browser-approve', max: 30 });
  if (rateLimited) return rateLimited;
  const applicant = await ticketApplicant(c);
  if ('response' in applicant) return applicant.response;
  const body = await c.req.json<{ approval?: unknown; approved?: unknown }>()
    .catch(() => ({ approval: undefined, approved: undefined }));
  const approval = typeof body.approval === 'string' ? body.approval.trim() : '';
  if (body.approved === false) {
    if (!await rejectWechatBrowserSession(approval)) {
      return c.json({ error: 'invalid or expired approval' }, 401);
    }
    return c.json({ ok: true });
  }
  if (!await approveWechatBrowserSession(approval, applicant.uid)) {
    return c.json({ error: 'invalid or expired approval' }, 401);
  }
  return c.json({ ok: true });
});

accountAuthRoutes.post('/auth/wechat/browser-session/exchange', async (c) => {
  c.header('Cache-Control', 'no-store');
  const rateLimited = authRateLimitResponse(c, { bucket: 'wechat-browser-exchange', max: 120 });
  if (rateLimited) return rateLimited;
  const body = await c.req.json<{ ticket?: unknown }>().catch(() => ({ ticket: undefined }));
  const ticket = typeof body.ticket === 'string' ? body.ticket.trim() : '';
  const result = await consumeWechatBrowserSession(ticket);
  if (result === 'pending') return c.json({ status: 'pending' }, 202);
  if (!result) return c.json({ error: 'invalid or expired ticket' }, 401);

  const user = await getUserById(result);
  if (!user) return c.json({ error: 'invalid or expired ticket' }, 401);
  await captureAccountDevice(user.id, c.req.header('User-Agent'));
  const token = signSession({ uid: user.id, wcaId: user.wca_id, name: user.display_name });
  const session: WebSession = { token, user: publicUser(user) };
  return c.json(session);
});

// ── 抖音小程序登录(tt.login code → code2Session → openid)──
accountAuthRoutes.post('/auth/douyin/miniprogram', async (c) => {
  c.header('Cache-Control', 'no-store');
  const rateLimited = authRateLimitResponse(c);
  if (rateLimited) return rateLimited;
  const body = await c.req.json<{ code?: unknown; appId?: unknown }>().catch(() => null);
  const appId = body?.appId;
  if (appId !== undefined && (typeof appId !== 'string' || !/^tt[\da-z]+$/i.test(appId) || appId.length > 64)) {
    return c.json(webSessionError('INVALID_REQUEST', 'invalid app id'), 400);
  }
  const credentials = getDouyinMiniProgramCredentials(appId);
  if (!credentials) {
    return c.json(webSessionError('DOUYIN_NOT_CONFIGURED', 'douyin miniprogram not configured'), 503);
  }
  const code = typeof body?.code === 'string' ? body.code.trim() : '';
  if (!code || code.length > 512) {
    return c.json(webSessionError('INVALID_REQUEST', 'invalid code'), 400);
  }

  try {
    const { openid: platformOpenId, unionid } = await exchangeDouyinMiniProgramCode(code, credentials);
    // Keep legacy IDs intact and scope new OpenIDs to their app within the DB column limit.
    const openid = credentials.legacy
      ? platformOpenId
      : `mini:${credentials.appId}:${createHash('sha256').update(platformOpenId).digest('hex')}`;
    let alliedId: string | null = null;
    try {
      alliedId = await getDouyinAlliedId(credentials, platformOpenId);
    } catch (error) {
      console.warn('[auth] douyin miniprogram allied id unavailable:', error instanceof Error ? error.message : 'unknown');
    }
    // Keep the original, app-scoped login path usable when the provider omits the other IDs.
    const result = await beginDouyinLogin(unionid || openid, alliedId, openid);
    if ('pending' in result) return c.json(result, 409);
    const { user, isNew } = result;
    await captureAccountDevice(user.id, c.req.header('User-Agent'));
    const token = signSession({ uid: user.id, wcaId: user.wca_id, name: user.display_name });
    const session: WebSession = { token, user: publicUser(user) };
    return c.json({ ...session, isNew });
  } catch (error) {
    if (error instanceof IdentityChoiceError) return identityChoiceErrorResponse(c, error);
    if (error instanceof DouyinMiniProgramError && error.code === 'invalid-code') {
      return c.json(webSessionError('INVALID_DOUYIN_CODE', 'invalid douyin code'), 401);
    }
    console.error('[auth] douyin miniprogram exchange failed:', error instanceof Error ? error.message : error);
    return c.json(webSessionError('DOUYIN_UNAVAILABLE', 'douyin service unavailable'), 502);
  }
});

// ── 小程序原生会话 → web-view 网站会话 ──
// 长期 JWT 只用于带 Authorization 申请 90 秒单次票据；票据经 URL fragment 交给网页，
// 服务端原子核销后重签常规会话。网页最终仍走现有 applySession/localStorage 契约。
accountAuthRoutes.post('/auth/web-session/ticket', async (c) => {
  c.header('Cache-Control', 'no-store');
  // Shared Wi-Fi must not share the small business-write quota. Authenticate
  // before charging the per-account allowance; keep an IP ceiling for abuse.
  const rateLimited = authRateLimitResponse(c, { bucket: 'web-session-ticket-ip', max: 600 });
  if (rateLimited) return rateLimited;
  const applicant = await ticketApplicant(c);
  if ('response' in applicant) return applicant.response;
  const accountLimited = authRateLimitResponse(c,
    { bucket: 'web-session-ticket-user', max: 60 }, String(applicant.uid));
  if (accountLimited) return accountLimited;
  return c.json(await issueWebSessionTicket(applicant.uid));
});

accountAuthRoutes.post('/auth/web-session/exchange', async (c) => {
  c.header('Cache-Control', 'no-store');
  // Redemption keeps its own ceiling, so issuing tickets cannot prevent them
  // from being used. The random, 90-second ticket remains single-use.
  const rateLimited = authRateLimitResponse(c, { bucket: 'web-session-exchange-ip', max: 600 });
  if (rateLimited) return rateLimited;
  const body = await c.req.json<{ ticket?: unknown }>().catch(() => ({ ticket: undefined }));
  const ticket = typeof body.ticket === 'string' ? body.ticket.trim() : '';
  const uid = await consumeWebSessionTicket(ticket);
  if (!uid) {
    return c.json(webSessionError('INVALID_WEB_SESSION_TICKET', 'invalid web session ticket'), 401);
  }

  const user = await getUserById(uid);
  if (!user) {
    return c.json(webSessionError('INVALID_WEB_SESSION_TICKET', 'invalid web session ticket'), 401);
  }
  await captureAccountDevice(user.id, c.req.header('User-Agent'));
  const token = signSession({ uid: user.id, wcaId: user.wca_id, name: user.display_name });
  const session: WebSession = { token, user: publicUser(user) };
  return c.json(session);
});

// ── 网站统一登录页 → Android / iOS 原生会话 ──
// 浏览器只拿 90 秒单次 ticket；原生 App 持有的 PKCE verifier 才能核销，长期 JWT
// 不进入 URL。Android/iOS 共用同一 Hono 契约与移动 React 客户端。
accountAuthRoutes.post('/auth/mobile-session/ticket', async (c) => {
  c.header('Cache-Control', 'no-store');
  const rateLimited = authRateLimitResponse(c);
  if (rateLimited) return rateLimited;
  const applicant = await ticketApplicant(c);
  if ('response' in applicant) return applicant.response;

  const body = await c.req.json<{ codeChallenge?: unknown; expectedUid?: unknown }>()
    .catch(() => ({ codeChallenge: undefined, expectedUid: undefined }));
  if (body?.expectedUid !== undefined && body.expectedUid !== applicant.uid) {
    return c.json(webSessionError('INVALID_REQUEST', 'account changed'), 409);
  }
  if (!isMobileAuthCodeChallenge(body?.codeChallenge)) {
    return c.json(webSessionError('INVALID_REQUEST', 'invalid code challenge'), 400);
  }
  return c.json(await issueMobileSessionTicket(applicant.uid, body.codeChallenge));
});

accountAuthRoutes.post('/auth/mobile-session/exchange', async (c) => {
  c.header('Cache-Control', 'no-store');
  const rateLimited = authRateLimitResponse(c);
  if (rateLimited) return rateLimited;
  const body = await c.req.json<{ ticket?: unknown; codeVerifier?: unknown }>()
    .catch(() => ({ ticket: undefined, codeVerifier: undefined }));
  const ticket = typeof body.ticket === 'string' ? body.ticket.trim() : '';
  const codeVerifier = typeof body.codeVerifier === 'string' ? body.codeVerifier.trim() : '';
  const uid = await consumeMobileSessionTicket(ticket, codeVerifier);
  if (!uid) {
    return c.json(webSessionError(
      'INVALID_MOBILE_SESSION_TICKET',
      'invalid mobile session ticket',
    ), 401);
  }

  const user = await getUserById(uid);
  if (!user) {
    return c.json(webSessionError(
      'INVALID_MOBILE_SESSION_TICKET',
      'invalid mobile session ticket',
    ), 401);
  }
  await captureAccountDevice(user.id, c.req.header('User-Agent'));
  const token = signSession({ uid: user.id, wcaId: user.wca_id, name: user.display_name });
  const session: WebSession = { token, user: publicUser(user) };
  return c.json(session);
});

// ── 国内三方绑定(登录态,把该身份加到当前账号)──
accountAuthRoutes.post('/auth/link/social/:provider', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const uid = await requireAppUserId(c);
  const provider = c.req.param('provider');
  if (!isSocialProvider(provider)) return c.json({ error: 'invalid provider' }, 400);
  if (!socialLoginConfigured(provider)) return c.json({ error: `${provider} not configured` }, 503);
  const { code, state } = await c.req.json<{ code?: string; state?: string }>().catch(() => ({ code: undefined, state: undefined }));
  if (!code) return c.json({ error: 'code required' }, 400);
  if (verifySocialState(state ?? '', provider, uid)?.intent !== 'link') return c.json({ error: `invalid ${provider} state` }, 400);
  let g: SocialUser;
  try {
    g = await exchangeSocialCode(provider, code);
  } catch {
    return c.json({ error: `invalid ${provider} code` }, 401);
  }
  return linkSocialIdentity(c, uid, provider, g);
});

async function linkSocialIdentity(c: Context, uid: number, provider: SocialProvider, g: SocialUser) {
  if (provider === 'douyin') {
    const keys = g.alliedId ? [g.sub, g.alliedId] : [g.sub];
    try {
      await sql.begin(tx => resolveDouyinIdentity(tx, keys, uid));
    } catch (error) {
      return identityChoiceErrorResponse(c, error);
    }
  } else {
    const r = await addIdentity(uid, provider, g.sub);
    if (r === 'conflict') return c.json({ error: `${provider} account already linked to another account` }, 409);
  }
  return c.json({ ok: true, identities: await getIdentities(uid) });
}

// ── 发码(登录/注册)──
accountAuthRoutes.post('/auth/email/send', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  if (!emailConfigured()) return c.json({ error: 'email not configured' }, 503);
  const { email } = await c.req.json<{ email?: string }>().catch(() => ({ email: undefined }));
  const norm = normalizeEmail(email ?? '');
  if (!isValidEmail(norm)) return c.json({ error: 'invalid email' }, 400);
  try {
    const issued = await issueEmailCode(norm, 'login', langOf(c));
    if ('error' in issued) return c.json({ error: 'too frequent' }, 429);
  } catch {
    console.error('[auth] email send failed');
    return c.json({ error: 'send failed' }, 502);
  }
  return c.json({ ok: true });
});

accountAuthRoutes.post('/auth/email/verify', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const body = await c.req.json<{ email?: unknown; code?: unknown; existingOnly?: unknown }>().catch(() => null);
  const email = body?.email;
  const code = body?.code;
  const existingOnly = body?.existingOnly;
  if (typeof email !== 'string' || typeof code !== 'string') return c.json({ error: 'invalid input' }, 400);
  if (existingOnly !== undefined && typeof existingOnly !== 'boolean') return c.json({ error: 'invalid input' }, 400);
  const norm = normalizeEmail(email ?? '');
  if (!isValidEmail(norm) || !/^\d{6}$/.test(code ?? '')) return c.json({ error: 'invalid input' }, 400);
  const checked = await loginWithEmailCode(norm, code, existingOnly === true).catch((error: unknown) => {
    if (error instanceof IdentityNotFoundError) return null;
    throw error;
  });
  if (!checked) return c.json({ error: 'account not found' }, 400);
  if (!checked.verified) return c.json({ error: 'wrong or expired code' }, 401);
  const result = checked.value;
  if ('pending' in result) return c.json(result, 409);
  const { user, isNew } = result;
  await captureAccountDevice(user.id, c.req.header('User-Agent'));
  // amr=email_code:本次会话已证明邮箱所有权 → 15 分钟内可免旧密码重设密码(忘记密码路径)。
  const token = signSession({ uid: user.id, wcaId: user.wca_id, name: user.display_name, amr: 'email_code' });
  return c.json({ token, user: publicUser(user), isNew });
});

accountAuthRoutes.post('/auth/phone/send', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  if (!smsConfigured()) return c.json({ error: 'sms not configured' }, 503);
  const { phone, purpose: rawPurpose } = await c.req.json<{ phone?: string; purpose?: unknown }>().catch(() => ({ phone: undefined, purpose: undefined }));
  const norm = normalizePhone(phone ?? '');
  const purpose = parsePhoneCodePurpose(rawPurpose);
  if (!isValidPhone(norm) || !purpose) return c.json({ error: 'invalid phone' }, 400);
  try {
    const issued = await issuePhoneCode(norm, purpose);
    if ('error' in issued) return c.json({ error: 'too frequent' }, 429);
  } catch (error) {
    if (!(error instanceof PhoneCodeActionError)) throw error;
    return c.json({ error: 'send failed' }, 502);
  }
  return c.json({ ok: true });
});

accountAuthRoutes.post('/auth/phone/verify', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const body = await c.req.json<{ phone?: unknown; code?: unknown; purpose?: unknown; existingOnly?: unknown }>().catch(() => null);
  const phone = body?.phone;
  const code = body?.code;
  const rawPurpose = body?.purpose;
  const existingOnly = body?.existingOnly;
  if (typeof phone !== 'string' || typeof code !== 'string') return c.json({ error: 'invalid input' }, 400);
  if (existingOnly !== undefined && typeof existingOnly !== 'boolean') return c.json({ error: 'invalid input' }, 400);
  const norm = normalizePhone(phone ?? '');
  const purpose = parsePhoneCodePurpose(rawPurpose);
  if (!isValidPhone(norm) || !purpose || !/^\d{6}$/.test(code ?? '')) return c.json({ error: 'invalid input' }, 400);
  if (purpose === 'password_reset') {
    const checked = await resetPasswordWithPhoneCode(norm, code as string).catch((error: unknown) => {
      if (error instanceof IdentityNotFoundError) return null;
      throw error;
    });
    if (!checked) return c.json({ error: 'phone not linked to an account' }, 404);
    if (!checked.verified) return c.json({ error: 'wrong or expired code' }, 401);
    const user = checked.value;
    await captureAccountDevice(user.id, c.req.header('User-Agent'));
    const token = signSession({ uid: user.id, wcaId: user.wca_id, name: user.display_name, amr: 'phone_password_reset' });
    return c.json({ token, user: publicUser(user) });
  }
  const checked = await loginWithPhoneCode(norm, code as string, existingOnly === true).catch((error: unknown) => {
    if (error instanceof IdentityNotFoundError) return null;
    throw error;
  });
  if (!checked) return c.json({ error: 'account not found' }, 400);
  if (!checked.verified) return c.json({ error: 'wrong or expired code' }, 401);
  const result = checked.value;
  if ('pending' in result) return c.json(result, 409);
  const { user, isNew } = result;
  await captureAccountDevice(user.id, c.req.header('User-Agent'));
  const token = signSession({ uid: user.id, wcaId: user.wca_id, name: user.display_name });
  return c.json({ token, user: publicUser(user), isNew });
});

// 两个入口共用账号密码。仅验证当前绑定的身份，不创建账号，也不授予验证码重置权限。
function passwordSignIn(provider: 'email' | 'phone') {
  return async (c: Context) => {
    c.header('Cache-Control', 'no-store');
    checkRateLimit(getIp(c));
    const body = await c.req.json<Record<string, unknown>>().catch(() => null);
    const identifier = body?.[provider];
    const password = body?.password;
    if (typeof identifier !== 'string' || typeof password !== 'string' || !password) return c.json({ error: 'invalid input' }, 400);
    const norm = provider === 'phone' ? normalizePhone(identifier) : normalizeEmail(identifier);
    if (provider === 'phone' ? !/^\+?[\d\s()-]+$/.test(identifier.trim()) || !isValidPhone(norm) : !isValidEmail(norm)) {
      return c.json({ error: 'invalid input' }, 400);
    }
    const user = await loginWithPassword(provider, norm, password);
    if (!user) return c.json({ error: provider === 'email' ? 'wrong email or password' : 'wrong phone or password' }, 401);
    await captureAccountDevice(user.id, c.req.header('User-Agent'));
    const token = signSession({ uid: user.id, wcaId: user.wca_id, name: user.display_name });
    return c.json({ token, user: publicUser(user) });
  };
}
accountAuthRoutes.post('/auth/email/password', passwordSignIn('email'));
accountAuthRoutes.post('/auth/phone/password', passwordSignIn('phone'));

// ── 设置 / 修改 / 重置密码(登录态)──
// 业界(GitHub / Figma / Notion)把这件事分成两条路,凭据要求不同:
//   修改(知道旧密码)  → 必须先验旧密码,防「会话被劫持者直接换密码」。
//   重置(忘了 / 没设) → 通过邮箱验证或专用短信找回验证后不问旧密码。
// 邮箱验证码或「找回密码」用途的手机验证码会话就是后者的凭据,故 grant 在手时跳过旧密码校验。
accountAuthRoutes.post('/auth/password/set', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const uid = await requireAppUserId(c);
  const { password, currentPassword } = await c.req.json<{ password?: string; currentPassword?: string }>().catch(() => ({ password: undefined, currentPassword: undefined }));
  if (!isValidPassword(password)) return c.json({ error: 'invalid password' }, 400);
  const existing = await getPasswordHash(uid);
  if (existing && !canResetPassword(c) && !(typeof currentPassword === 'string' && await verifyPassword(currentPassword, existing))) {
    return c.json({ error: 'wrong current password' }, 401);
  }
  await setPassword(uid, password);
  return c.json({ ok: true, hasPassword: true });
});

// ── 移除密码(退回纯验证码登录,同 Notion 的 Remove password)。短信找回不授权移除密码 ──
accountAuthRoutes.post('/auth/password/remove', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const uid = await requireAppUserId(c);
  const { currentPassword } = await c.req.json<{ currentPassword?: string }>().catch(() => ({ currentPassword: undefined }));
  const existing = await getPasswordHash(uid);
  if (!existing) return c.json({ ok: true, hasPassword: false }); // 幂等
  if (!emailGrant(c) && !(typeof currentPassword === 'string' && await verifyPassword(currentPassword, existing))) {
    return c.json({ error: 'wrong current password' }, 401);
  }
  await clearPassword(uid);
  return c.json({ ok: true, hasPassword: false });
});

// ── 绑定(登录态下给当前账号加身份)──
accountAuthRoutes.post('/auth/link/email/send', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  await requireAppUserId(c); // 必须登录
  if (!emailConfigured()) return c.json({ error: 'email not configured' }, 503);
  const { email } = await c.req.json<{ email?: string }>().catch(() => ({ email: undefined }));
  const norm = normalizeEmail(email ?? '');
  if (!isValidEmail(norm)) return c.json({ error: 'invalid email' }, 400);
  try {
    const issued = await issueEmailCode(norm, 'link', langOf(c));
    if ('error' in issued) return c.json({ error: 'too frequent' }, 429);
  } catch {
    console.error('[auth] email send failed');
    return c.json({ error: 'send failed' }, 502);
  }
  return c.json({ ok: true });
});

accountAuthRoutes.post('/auth/link/email/verify', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const uid = await requireAppUserId(c);
  const { email, code } = await c.req.json<{ email?: string; code?: string }>().catch(() => ({ email: undefined, code: undefined }));
  const norm = normalizeEmail(email ?? '');
  if (!isValidEmail(norm) || !/^\d{6}$/.test(code ?? '')) return c.json({ error: 'invalid input' }, 400);
  try {
    const checked = await bindEmailWithCode(uid, norm, code as string);
    if (!checked.verified) return c.json({ error: 'wrong or expired code' }, 401);
  } catch (error) {
    if (error instanceof EmailCodeActionError && error.code === 'has-email') return c.json({ error: 'account already has an email' }, 409);
    if (error instanceof EmailCodeActionError && error.code === 'conflict') return c.json({ error: 'email already linked to another account' }, 409);
    throw error;
  }
  return c.json({ ok: true, identities: await getIdentities(uid) });
});

/**
 * 换绑邮箱。发码复用 link/email/send(拿的是同一个 'link' 用途的码,新地址的所有权证明
 * 一模一样),只有落库这步不同:原地改那条 email 身份,不是新增一条。
 * 见 replaceCredentialIdentity —— 「先解绑再绑定」对只有邮箱的账号走不通。
 */
accountAuthRoutes.post('/auth/email/replace', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const uid = await requireAppUserId(c);
  const { email, code } = await c.req.json<{ email?: string; code?: string }>().catch(() => ({ email: undefined, code: undefined }));
  const norm = normalizeEmail(email ?? '');
  if (!isValidEmail(norm) || !/^\d{6}$/.test(code ?? '')) return c.json({ error: 'invalid input' }, 400);
  try {
    const checked = await bindEmailWithCode(uid, norm, code as string, true);
    if (!checked.verified) return c.json({ error: 'wrong or expired code' }, 401);
  } catch (error) {
    if (error instanceof EmailCodeActionError && error.code === 'conflict') return c.json({ error: 'email already linked to another account' }, 409);
    if (error instanceof EmailCodeActionError && error.code === 'none') return c.json({ error: 'no email to replace' }, 409);
    throw error;
  }
  return c.json({ ok: true, identities: await getIdentities(uid) });
});

/** 换绑手机号。与上面同构,理由同上(0103 起手机也是一个账号一条)。 */
accountAuthRoutes.post('/auth/phone/replace', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const uid = await requireAppUserId(c);
  const { phone, code } = await c.req.json<{ phone?: string; code?: string }>().catch(() => ({ phone: undefined, code: undefined }));
  const norm = normalizePhone(phone ?? '');
  if (!isValidPhone(norm) || !/^\d{6}$/.test(code ?? '')) return c.json({ error: 'invalid input' }, 400);
  try {
    const checked = await bindPhoneWithCode(uid, norm, code as string, true);
    if (!checked.verified) return c.json({ error: 'wrong or expired code' }, 401);
  } catch (error) {
    if (error instanceof PhoneCodeActionError && error.code === 'conflict') return c.json({ error: 'phone already linked to another account' }, 409);
    if (error instanceof PhoneCodeActionError && error.code === 'none') return c.json({ error: 'no phone to replace' }, 409);
    throw error;
  }
  return c.json({ ok: true, identities: await getIdentities(uid) });
});

accountAuthRoutes.post('/auth/link/phone/send', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  await requireAppUserId(c);
  if (!smsConfigured()) return c.json({ error: 'sms not configured' }, 503);
  const { phone } = await c.req.json<{ phone?: string }>().catch(() => ({ phone: undefined }));
  const norm = normalizePhone(phone ?? '');
  if (!isValidPhone(norm)) return c.json({ error: 'invalid phone' }, 400);
  try {
    const issued = await issuePhoneCode(norm, 'link');
    if ('error' in issued) return c.json({ error: 'too frequent' }, 429);
  } catch (error) {
    if (!(error instanceof PhoneCodeActionError)) throw error;
    return c.json({ error: 'send failed' }, 502);
  }
  return c.json({ ok: true });
});

accountAuthRoutes.post('/auth/link/phone/verify', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const uid = await requireAppUserId(c);
  const { phone, code } = await c.req.json<{ phone?: string; code?: string }>().catch(() => ({ phone: undefined, code: undefined }));
  const norm = normalizePhone(phone ?? '');
  if (!isValidPhone(norm) || !/^\d{6}$/.test(code ?? '')) return c.json({ error: 'invalid input' }, 400);
  try {
    const checked = await bindPhoneWithCode(uid, norm, code as string);
    if (!checked.verified) return c.json({ error: 'wrong or expired code' }, 401);
  } catch (error) {
    if (error instanceof PhoneCodeActionError && error.code === 'has-phone') return c.json({ error: 'account already has a phone' }, 409);
    if (error instanceof PhoneCodeActionError && error.code === 'conflict') return c.json({ error: 'phone already linked to another account' }, 409);
    throw error;
  }
  return c.json({ ok: true, identities: await getIdentities(uid) });
});

function wcaLinkConflict(error: unknown) {
  if (error instanceof OwnerDataConflictError) return 'data_conflict' as const;
  throw error;
}

// ── 绑定 WCA(登录态下,用 WCA access_token 验证并把 wca 身份加到当前账号)──
accountAuthRoutes.post('/auth/link/wca', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const uid = await requireAppUserId(c);
  const body = await c.req.json<{ accessToken?: string; expectedUid?: number }>().catch(() => null);
  if (body?.expectedUid !== undefined && body.expectedUid !== uid) return c.json({ error: 'account changed' }, 409);
  const accessToken = body?.accessToken;
  if (!accessToken) return c.json({ error: 'accessToken required' }, 400);
  let me: { wca_id?: string; name?: string; country_iso2?: string; gender?: unknown; avatar?: { url?: string } };
  try {
    const res = await fetch('https://www.worldcubeassociation.org/api/v0/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return c.json({ error: 'invalid WCA token' }, 401);
    const data = (await res.json()) as { me?: typeof me };
    me = data.me ?? {};
  } catch {
    return c.json({ error: 'WCA API unavailable' }, 502);
  }
  if (!me.wca_id) return c.json(webSessionError('WCA_ID_REQUIRED', 'This WCA account has no WCA ID. You can skip linking for now.'), 400);
  const verifiedName = me.name?.normalize('NFC').trim();
  if (!verifiedName) return c.json({ error: 'WCA profile has no verified name' }, 502);
  const countryIso2 = typeof me.country_iso2 === 'string'
    ? normalizeCountryIso2(me.country_iso2)
    : null;
  const verifiedCountryIso2 = countryIso2 && isValidCountryIso2(countryIso2) ? countryIso2 : null;
  const r = await addIdentity(
    uid,
    'wca',
    me.wca_id,
    me.wca_id,
    verifiedName,
    me.avatar?.url ?? null,
    verifiedCountryIso2,
    undefined, undefined, normalizeWcaBasicProfile(me),
  ).catch(wcaLinkConflict);
  if (r === 'data_conflict') return c.json({ error: r }, 409);
  if (r === 'conflict') return c.json({ error: 'WCA account already linked elsewhere' }, 409);
  // 同步 wca_users 缓存(供其它路径复用),与 /auth/exchange 一致。
  await query(
    `INSERT INTO wca_users (wca_id, name, avatar_url, access_token, token_expires_at)
     VALUES (?, ?, ?, ?, NOW() + INTERVAL '7200 seconds')
     ON CONFLICT (wca_id) DO UPDATE SET
       name = EXCLUDED.name, avatar_url = EXCLUDED.avatar_url,
       access_token = EXCLUDED.access_token, token_expires_at = EXCLUDED.token_expires_at,
       updated_at = NOW()`,
    [me.wca_id, me.name ?? '', me.avatar?.url ?? null, accessToken],
  );
  const user = await getUserById(uid);
  // 绑定后重签 token,让新的 wcaId 立即进入会话。
  const token = user ? signSession({ uid: user.id, wcaId: user.wca_id, name: user.display_name }) : undefined;
  return c.json({ ok: true, token, user: user ? publicUser(user) : undefined, identities: await getIdentities(uid) });
});

// 小程序账号设置里的 WCA 绑定:浏览器完成 OAuth,票据只负责绑定目标 CubeRoot 账号。
accountAuthRoutes.post('/auth/wechat/wca-link/start', async (c) => {
  c.header('Cache-Control', 'no-store');
  const uid = await requireAppUserId(c);
  const pending = await issueWechatWcaLink(uid);
  const siteOrigin = process.env.PUBLIC_SITE_ORIGIN || 'https://cuberoot.me';
  const url = `${siteOrigin}/auth/miniprogram/wca-link?ticket=${encodeURIComponent(pending.ticket)}`;
  return c.json({ ...pending, url });
});

accountAuthRoutes.post('/auth/wechat/wca-link/complete', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const body = await c.req.json<{ ticket?: unknown; accessToken?: unknown }>()
    .catch(() => ({ ticket: undefined, accessToken: undefined }));
  const ticket = typeof body.ticket === 'string' ? body.ticket.trim() : '';
  const accessToken = typeof body.accessToken === 'string' ? body.accessToken.trim() : '';
  if (!ticket || !accessToken) return c.json({ error: 'ticket and accessToken are required' }, 400);

  let me: { wca_id?: string; name?: string; country_iso2?: string; gender?: unknown; avatar?: { url?: string } };
  try {
    const res = await fetch('https://www.worldcubeassociation.org/api/v0/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return c.json({ error: 'invalid WCA token' }, 401);
    const data = (await res.json()) as { me?: typeof me };
    me = data.me ?? {};
  } catch {
    return c.json({ error: 'WCA API unavailable' }, 502);
  }
  if (!me.wca_id) return c.json(webSessionError('WCA_ID_REQUIRED', 'This WCA account has no WCA ID. You can skip linking for now.'), 400);
  const verifiedName = me.name?.normalize('NFC').trim();
  if (!verifiedName) return c.json({ error: 'WCA profile has no verified name' }, 502);
  const uid = await consumeWechatWcaLink(ticket);
  if (!uid) return c.json({ error: 'invalid or expired WCA link ticket' }, 401);
  const countryIso2 = typeof me.country_iso2 === 'string'
    ? normalizeCountryIso2(me.country_iso2)
    : null;
  const verifiedCountryIso2 = countryIso2 && isValidCountryIso2(countryIso2) ? countryIso2 : null;
  const result = await addIdentity(uid, 'wca', me.wca_id, me.wca_id, verifiedName, me.avatar?.url ?? null, verifiedCountryIso2, undefined, undefined, normalizeWcaBasicProfile(me)).catch(wcaLinkConflict);
  if (result === 'data_conflict') return c.json({ error: result }, 409);
  if (result === 'conflict') return c.json({ error: 'WCA account already linked elsewhere' }, 409);
  await query(
    `INSERT INTO wca_users (wca_id, name, avatar_url, access_token, token_expires_at)
     VALUES (?, ?, ?, ?, NOW() + INTERVAL '7200 seconds')
     ON CONFLICT (wca_id) DO UPDATE SET name = EXCLUDED.name, avatar_url = EXCLUDED.avatar_url,
       access_token = EXCLUDED.access_token, token_expires_at = EXCLUDED.token_expires_at, updated_at = NOW()`,
    [me.wca_id, me.name ?? '', me.avatar?.url ?? null, accessToken],
  );
  return c.json({ ok: true });
});

// ── Google(浏览器拿 access_token → 墙外 Vercel 中继验真并签断言 → 此处只验断言 HMAC)──
// 本服务器出网到 Google 被墙,故不自己回调 Google;中继地址/密钥见 utils/google.ts 顶注。
accountAuthRoutes.post('/auth/google', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  if (!googleConfigured()) return c.json({ error: 'google not configured' }, 503);
  const { assertion } = await c.req.json<{ assertion?: string }>().catch(() => ({ assertion: undefined }));
  if (!assertion) return c.json({ error: 'assertion required' }, 400);
  let g: { sub: string; email?: string; name?: string; picture?: string };
  try {
    g = verifyGoogleAssertion(assertion);
  } catch {
    return c.json({ error: 'invalid Google token' }, 401);
  }
  const result = await beginIdentityLogin({ provider: 'google', providerUid: g.sub, profile: {
    name: g.name || g.email?.split('@')[0] || '',
    avatar: g.picture ?? null,
  } });
  if ('pending' in result) return c.json(result, 409);
  const { user, isNew } = result;
  await captureAccountDevice(user.id, c.req.header('User-Agent'));
  const token = signSession({ uid: user.id, wcaId: user.wca_id, name: user.display_name });
  return c.json({ token, user: publicUser(user), isNew });
});

accountAuthRoutes.post('/auth/link/google', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const uid = await requireAppUserId(c);
  if (!googleConfigured()) return c.json({ error: 'google not configured' }, 503);
  const body = await c.req.json<{ assertion?: string; expectedUid?: number }>().catch(() => null);
  if (body?.expectedUid !== undefined && body.expectedUid !== uid) return c.json({ error: 'account changed' }, 409);
  const assertion = body?.assertion;
  if (!assertion) return c.json({ error: 'assertion required' }, 400);
  let g: { sub: string };
  try {
    g = verifyGoogleAssertion(assertion);
  } catch {
    return c.json({ error: 'invalid Google token' }, 401);
  }
  const r = await addIdentity(uid, 'google', g.sub);
  if (r === 'conflict') return c.json({ error: 'Google account already linked to another account' }, 409);
  return c.json({ ok: true, identities: await getIdentities(uid) });
});

// ── 解绑 ──
accountAuthRoutes.post('/auth/unlink', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const uid = await requireAppUserId(c);
  const { provider, providerUid } = await c.req.json<{ provider?: string; providerUid?: string }>().catch(() => ({ provider: undefined, providerUid: undefined }));
  const allowed: Provider[] = ['email', 'phone', 'wca', 'apple', 'google', 'wechat', 'douyin', 'alipay', 'qq'];
  if (!allowed.includes(provider as Provider)) return c.json({ error: 'invalid provider' }, 400);
  let r;
  // Douyin's OpenID/UnionID/AlliedID are aliases for one sign-in method. Unlink them together,
  // including requests sent by older clients that still pass a single providerUid.
  try { r = await removeIdentity(uid, provider as Provider, provider === 'douyin' ? undefined : providerUid); }
  catch (error) {
    if (error instanceof AppleLoginError) return appleErrorResponse(c, error);
    if (error instanceof OwnerDataConflictError) return c.json({ error: 'data_conflict' }, 409);
    throw error;
  }
  if (r === 'last') return c.json({ error: 'cannot unlink your only login method' }, 409);
  if (r === 'not_found') return c.json({ error: 'identity not found' }, 404);
  const user = await getUserById(uid);
  const token = user ? signSession({ uid: user.id, wcaId: user.wca_id, name: user.display_name }) : undefined;
  return c.json({ ok: true, token, user: user ? publicUser(user) : undefined, identities: await getIdentities(uid) });
});

accountAuthRoutes.get('/auth/site-settings', async (c) => {
  c.header('Cache-Control', 'no-store');
  const uid = await requireAppUserId(c);
  const [row] = await query<{ site_settings: SiteSettings | null }>(
    'SELECT site_settings FROM app_users WHERE id = ? AND merged_into_user_id IS NULL', [uid]);
  if (!row) return c.json({ error: 'Account changed' }, 409);
  return c.json({ uid, settings: row.site_settings });
});

accountAuthRoutes.post('/auth/site-settings', bodyLimit({ maxSize: 8192 }), async (c) => {
  c.header('Cache-Control', 'no-store');
  const uid = await requireAppUserId(c);
  const body = await c.req.json().catch(() => null);
  if (body?.expectedUid !== uid) return c.json({ error: 'Account changed' }, 409);
  const ids: unknown = body.dismissIds ?? [];
  if (!Array.isArray(ids) || ids.length > 100 || !ids.every(id => Number.isSafeInteger(id) && id > 0)) {
    return c.json({ error: 'Invalid notice IDs' }, 400);
  }
  const seed = decodeSiteSettings(body.seed);
  const patch = decodeSiteSettingsPatch(body.patch);
  if (!seed || !patch) return c.json({ error: 'Invalid site settings' }, 400);
  const [row] = await query<{ site_settings: SiteSettings }>(
    `UPDATE app_users SET site_settings = COALESCE(site_settings, ?::jsonb) || ?::jsonb
       || jsonb_build_object('dismissedHomeNotices',
          COALESCE(site_settings->'dismissedHomeNotices', '{}'::jsonb) || COALESCE((
            SELECT jsonb_object_agg(id::text, TRUE) FROM page_notices
            WHERE path = '/' AND (placement = 'home_featured' OR dismissible)
              AND id IN (SELECT key::bigint FROM jsonb_object_keys(?::jsonb) AS key)
          ), '{}'::jsonb))
     WHERE id = ? AND merged_into_user_id IS NULL RETURNING site_settings`, [seed, patch, Object.fromEntries(ids.map(id => [id, true])), uid]);
  if (!row) return c.json({ error: 'Account changed' }, 409);
  return c.json({ uid, settings: row.site_settings });
});

// ── 站内资料(展示名 + 头像 + 本人私密基本资料)──
accountAuthRoutes.get('/auth/profile', async (c) => {
  c.header('Cache-Control', 'no-store');
  const uid = await requireAppUserId(c);
  const profile = await getAccountBasicProfile(uid);
  if (!profile) return c.json({ error: 'account not found' }, 404);
  const [selection] = await query<{ deskpet_selection: string | null; teacher_signature_mode: TeacherSignature['mode']; teacher_signature_organization: string }>('SELECT deskpet_selection, teacher_signature_mode, teacher_signature_organization FROM app_users WHERE id = ?', [uid]);
  return c.json({ profile, deskPetSelection: selection?.deskpet_selection ?? null, teacherSignature: { mode: selection?.teacher_signature_mode ?? 'name', organization: selection?.teacher_signature_organization ?? '' } });
});

accountAuthRoutes.post('/auth/profile', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const uid = await requireAppUserId(c);
  const body: { name?: unknown; avatar?: unknown; basic?: unknown; deskPetSelection?: unknown; teacherSignature?: unknown; expectedUid?: unknown } = await c.req
    .json<{ name?: unknown; avatar?: unknown; basic?: unknown; deskPetSelection?: unknown; teacherSignature?: unknown; expectedUid?: unknown }>()
    .catch(() => ({}));
  const hasName = body.name !== undefined;
  const hasAvatar = body.avatar !== undefined;
  const hasBasic = body.basic !== undefined;
  const hasPet = body.deskPetSelection !== undefined;
  const hasSignature = body.teacherSignature !== undefined;
  if ([hasName, hasAvatar, hasBasic, hasPet, hasSignature].filter(Boolean).length !== 1) {
    return c.json({ error: 'provide exactly one profile field' }, 400);
  }

  if (hasSignature) {
    if (body.expectedUid !== uid) return c.json({ error: 'Account changed' }, 409);
    const signature = parseTeacherSignature(body.teacherSignature);
    if (!signature) return c.json({ error: 'Invalid teacher signature' }, 400);
    const rows = await query(
      `UPDATE app_users SET teacher_signature_mode = ?, teacher_signature_organization = ?
       WHERE id = ? AND merged_into_user_id IS NULL AND wca_id ~ '^[0-9]{4}[A-Z]{4}[0-9]{2}$' RETURNING id`,
      [signature.mode, signature.organization, uid],
    );
    if (!rows.length) return c.json({ error: 'WCA account required' }, 403);
    return c.json({ ok: true, teacherSignature: signature });
  }

  if (hasPet) {
    if (body.expectedUid !== uid) return c.json({ error: 'Account changed' }, 409);
    const id = body.deskPetSelection;
    if (typeof id !== 'string' || !/^[a-z][a-z0-9-]{0,79}$/.test(id)) return c.json({ error: 'Invalid pet' }, 400);
    // Store stable asset IDs, including admin preview assets not yet in the catalog.
    // This preference never grants access to locked or removed pets.
    const rows = await query('UPDATE app_users SET deskpet_selection = ? WHERE id = ? AND merged_into_user_id IS NULL RETURNING id', [id, uid]);
    if (!rows.length) return c.json({ error: 'Account changed' }, 409);
    return c.json({ ok: true });
  }

  if (hasBasic) {
    const basic = body.basic !== null && typeof body.basic === 'object'
      ? body.basic as Record<string, unknown>
      : null;
    const allowedKeys = new Set(['fullName', 'birthDate', 'gender', 'countryIso2', 'regionCode', 'cityName']);
    if (!basic
      || Object.keys(basic).some((key) => !allowedKeys.has(key))
      || !Object.hasOwn(basic, 'birthDate')
      || !Object.hasOwn(basic, 'gender')
      || !Object.hasOwn(basic, 'countryIso2')
      || !Object.hasOwn(basic, 'regionCode')
      || !Object.hasOwn(basic, 'cityName')) {
      return c.json({ error: 'invalid basic profile' }, 400);
    }

    const fullName = !Object.hasOwn(basic, 'fullName')
      ? undefined
      : basic.fullName === null
        ? null
        : typeof basic.fullName === 'string'
          ? normalizeDisplayName(basic.fullName) || null
          : basic.fullName;
    if (fullName !== undefined && fullName !== null && !isValidDisplayName(fullName)) {
      return c.json({ error: 'invalid full name' }, 400);
    }

    const todayIso = new Date().toISOString().slice(0, 10);
    const birthDate = basic.birthDate === null ? null : basic.birthDate;
    if (birthDate !== null && !isValidBirthDate(birthDate, todayIso)) {
      return c.json({ error: 'invalid birth date' }, 400);
    }
    const gender = basic.gender === null ? null : basic.gender;
    if (gender !== null && !isAccountGender(gender)) {
      return c.json({ error: 'invalid gender' }, 400);
    }
    const normalizedCountry = basic.countryIso2 === null
      ? null
      : typeof basic.countryIso2 === 'string'
        ? normalizeCountryIso2(basic.countryIso2)
        : basic.countryIso2;
    if (normalizedCountry !== null && !isValidCountryIso2(normalizedCountry)) {
      return c.json({ error: 'invalid country' }, 400);
    }
    const regionCode = basic.regionCode === null
      ? null
      : typeof basic.regionCode === 'string'
        ? normalizeAccountRegionCode(basic.regionCode)
        : basic.regionCode;
    if (regionCode !== null && !isValidAccountRegionCode(regionCode)) {
      return c.json({ error: 'invalid region' }, 400);
    }
    const cityName = basic.cityName === null
      ? null
      : typeof basic.cityName === 'string'
        ? normalizeAccountCityName(basic.cityName)
        : basic.cityName;
    if (cityName !== null && !isValidAccountCityName(cityName)) {
      return c.json({ error: 'invalid city' }, 400);
    }
    if (!isValidAccountLocation(normalizedCountry, regionCode, cityName)) {
      return c.json({ error: 'invalid location hierarchy' }, 400);
    }

    const profile = await updateAccountBasicProfile(uid, {
      fullName,
      birthDate,
      gender,
      countryIso2: normalizedCountry,
      regionCode,
      cityName,
    });
    if (!profile) return c.json({ error: 'account not found' }, 404);
    return c.json({ ok: true, profile });
  }

  let user = null;
  if (hasName) {
    if (typeof body.name !== 'string') return c.json({ error: 'invalid display name' }, 400);
    const name = normalizeDisplayName(body.name);
    if (!isValidDisplayName(name)) return c.json({ error: 'invalid display name' }, 400);
    user = await updateDisplayName(uid, name);
    if (!user) {
      const current = await getUserById(uid);
      if (!current) return c.json({ error: 'account not found' }, 404);
      return c.json({ error: 'WCA-linked accounts use their verified WCA name' }, 409);
    }
  } else {
    const avatar = body.avatar !== null && typeof body.avatar === 'object'
      ? body.avatar as Record<string, unknown>
      : null;
    if (!avatar || typeof avatar.kind !== 'string') return c.json({ error: 'invalid avatar choice' }, 400);

    if (avatar.kind === 'clawd') {
      if (!isClawdAvatarPreset(avatar.preset)) return c.json({ error: 'invalid Clawd avatar preset' }, 400);
      const petId = getAccountAvatarPreset(avatar.preset)!.petId;
      const [catalog] = await query<{ entries: DeskPetEntry[] }>('SELECT entries FROM deskpet_catalog WHERE id = 1');
      const pet = catalog?.entries.find(entry => entry.id === petId);
      if (!catalog || (pet ? pet.locked || pet.removed : !DEFAULT_OPEN_PETS.includes(petId))) {
        return c.json({ error: 'avatar character is not public' }, 403);
      }
      user = await updateClawdAvatar(uid, avatar.preset);
    } else if (avatar.kind === 'upload') {
      if (typeof avatar.imageId !== 'number'
        || !Number.isSafeInteger(avatar.imageId)
        || avatar.imageId <= 0) {
        return c.json({ error: 'invalid avatar image' }, 400);
      }
      const current = await getUserById(uid);
      if (!current) return c.json({ error: 'account not found' }, 404);
      const ownershipKey = ownerKey(current.id, current.wca_id);
      const avatarUrl = `${apiOrigin(c)}/v1/article/img/${avatar.imageId}`;
      user = await updateUploadedAvatar(uid, ownershipKey, avatar.imageId, avatarUrl);
      if (!user) return c.json({ error: 'avatar image is not owned by this account' }, 403);
    } else if (avatar.kind === 'wca') {
      user = await resetAvatarToWca(uid);
      if (!user) return c.json({ error: 'WCA account is not linked' }, 409);
    } else {
      return c.json({ error: 'invalid avatar choice' }, 400);
    }
  }

  if (!user) return c.json({ error: 'account not found' }, 404);
  const token = signSession({ uid: user.id, wcaId: user.wca_id, name: user.display_name });
  return c.json({ ok: true, token, user: publicUser(user) });
});

// ── 管理员编辑账号资料 ──
const ADMIN_USER_PROVIDERS = new Set([
  'all', 'password', 'none',
  'email', 'phone', 'wca', 'apple', 'google', 'wechat', 'douyin', 'alipay', 'qq',
]);
const ADMIN_USER_SORTS = new Set(['created', 'name', 'id']);

interface AdminUserListRow {
  id: number | string;
  display_name: string;
  avatar_url: string | null;
  wca_id: string | null;
  is_admin: boolean;
  birth_date: string | null;
  gender: string | null;
  country_iso2: string | null;
  region_code: string | null;
  city_name: string | null;
  created_at: string | Date;
  updated_at: string | Date;
  password_updated_at: string | Date | null;
  has_password: boolean;
  email_notify: boolean;
  lang: string | null;
  device_type: string | null;
  device_os_family: string | null;
  device_os_major: number | string | null;
  device_browser_family: string | null;
  device_browser_major: number | string | null;
  device_container: string | null;
  device_last_seen_at: string | Date | null;
  identities: Array<{
    provider: string;
    providerUid: string;
    verifiedAt: string | Date | null;
    createdAt: string | Date;
  }> | null;
}

/** 管理员账号总览:统计、注册与会员趋势、分页用户明细。敏感身份仅在管理员 no-store 响应中返回。 */
accountAuthRoutes.get('/auth/admin/users', async (c) => {
  c.header('Cache-Control', 'no-store');
  const actor = await requireAdmin(c);

  const rawPage = Number(c.req.query('page') ?? '1');
  const rawPageSize = Number(c.req.query('pageSize') ?? '25');
  if (!Number.isSafeInteger(rawPage) || rawPage < 1) return c.json({ error: 'invalid page' }, 400);
  if (!Number.isSafeInteger(rawPageSize) || rawPageSize < 1 || rawPageSize > 100) {
    return c.json({ error: 'invalid page size' }, 400);
  }
  const q = (c.req.query('q') ?? '').trim();
  if (q.length > 100) return c.json({ error: 'search query is too long' }, 400);
  const provider = (c.req.query('provider') ?? 'all').toLowerCase();
  if (!ADMIN_USER_PROVIDERS.has(provider)) return c.json({ error: 'invalid provider' }, 400);
  const sort = (c.req.query('sort') ?? 'created').toLowerCase();
  if (!ADMIN_USER_SORTS.has(sort)) return c.json({ error: 'invalid sort' }, 400);
  const direction = (c.req.query('direction') ?? 'desc').toLowerCase();
  if (direction !== 'asc' && direction !== 'desc') return c.json({ error: 'invalid sort direction' }, 400);
  let activityRange;
  try {
    activityRange = resolveAdminActivityRange(c.req.query('from'), c.req.query('to'));
  } catch (error) {
    if (error instanceof AdminActivityRangeError) return c.json({ error: error.message }, 400);
    throw error;
  }

  const filters: string[] = ['u.merged_into_user_id IS NULL'];
  const params: unknown[] = [];
  if (q) {
    const escaped = q.replace(/[\\%_]/g, '\\$&');
    filters.push(`(
      u.display_name ILIKE ? ESCAPE '\\'
      OR COALESCE(u.wca_id, '') ILIKE ? ESCAPE '\\'
      OR CAST(u.id AS TEXT) = ?
      OR EXISTS (
        SELECT 1 FROM auth_identities search_identity
        WHERE search_identity.user_id = u.id
          AND search_identity.provider_uid ILIKE ? ESCAPE '\\'
      )
    )`);
    params.push(`%${escaped}%`, `%${escaped}%`, q, `%${escaped}%`);
  }
  if (provider === 'password') {
    filters.push('u.password_hash IS NOT NULL');
  } else if (provider === 'none') {
    filters.push('u.password_hash IS NULL AND NOT EXISTS (SELECT 1 FROM auth_identities empty_identity WHERE empty_identity.user_id = u.id)');
  } else if (provider === 'wca') {
    filters.push('u.wca_id IS NOT NULL');
  } else if (provider !== 'all') {
    filters.push('EXISTS (SELECT 1 FROM auth_identities provider_identity WHERE provider_identity.user_id = u.id AND provider_identity.provider = ?)');
    params.push(provider);
  }
  const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
  const orderColumn = sort === 'name' ? 'LOWER(u.display_name)' : sort === 'id' ? 'u.id' : 'u.created_at';
  const orderDirection = direction === 'asc' ? 'ASC' : 'DESC';
  const offset = (rawPage - 1) * rawPageSize;

  const [summaryRows, dailyRows, membershipSummaryRows, membershipDailyRows, providerRows, countRows, users, administrators] = await Promise.all([
    query<{
      total_users: number | string;
      registered_today: number | string;
      registered_last_7_days: number | string;
      wca_users: number | string;
      password_users: number | string;
      completed_profiles: number | string;
      users_without_identity: number | string;
    }>(`SELECT
      COUNT(*) AS total_users,
      COUNT(*) FILTER (WHERE created_at >= date_trunc('day', NOW() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC') AS registered_today,
      COUNT(*) FILTER (WHERE created_at >= (date_trunc('day', NOW() AT TIME ZONE 'UTC') - INTERVAL '6 days') AT TIME ZONE 'UTC') AS registered_last_7_days,
      COUNT(*) FILTER (WHERE wca_id IS NOT NULL) AS wca_users,
      COUNT(*) FILTER (WHERE password_hash IS NOT NULL) AS password_users,
      COUNT(*) FILTER (WHERE birth_date IS NOT NULL AND gender IS NOT NULL AND country_iso2 IS NOT NULL) AS completed_profiles,
      COUNT(*) FILTER (WHERE password_hash IS NULL AND NOT EXISTS (
        SELECT 1 FROM auth_identities no_identity WHERE no_identity.user_id = app_users.id
      )) AS users_without_identity
      FROM app_users
      WHERE merged_into_user_id IS NULL`),
    registrationReport(query, activityRange),
    membershipSummaryReport(query),
    query<{
      day: string;
      personal: number | string;
      enterprise: number | string;
    }>(`WITH days AS (
      SELECT generate_series(?::date, ?::date, INTERVAL '1 day')::date AS day
    ), paid_firsts AS (
      SELECT
        wca_id,
        CASE
          WHEN LEFT(plan_slug, 11) = 'enterprise_' THEN 'enterprise'
          ELSE 'personal'
        END AS membership_kind,
        MIN(paid_at) AS joined_at
      FROM membership_orders
      WHERE status = 'paid' AND paid_at IS NOT NULL
      GROUP BY wca_id, membership_kind
    ), legacy_firsts AS (
      SELECT
        membership.wca_id,
        CASE
          WHEN LEFT(membership.plan_slug, 11) = 'enterprise_' THEN 'enterprise'
          ELSE 'personal'
        END AS membership_kind,
        membership.started_at AS joined_at
      FROM effective_memberships membership
      WHERE NOT EXISTS (
        SELECT 1
        FROM paid_firsts paid
        WHERE paid.wca_id = membership.wca_id
          AND paid.membership_kind = CASE
            WHEN LEFT(membership.plan_slug, 11) = 'enterprise_' THEN 'enterprise'
            ELSE 'personal'
          END
      )
    ), first_memberships AS (
      SELECT membership_kind, joined_at FROM paid_firsts
      UNION ALL
      SELECT membership_kind, joined_at FROM legacy_firsts
    )
    SELECT
      days.day,
      COUNT(*) FILTER (WHERE first_memberships.membership_kind = 'personal') AS personal,
      COUNT(*) FILTER (WHERE first_memberships.membership_kind = 'enterprise') AS enterprise
    FROM days
    LEFT JOIN first_memberships
      ON first_memberships.joined_at >= days.day AT TIME ZONE 'UTC'
      AND first_memberships.joined_at < (days.day + 1) AT TIME ZONE 'UTC'
    GROUP BY days.day
    ORDER BY days.day`, [activityRange.from, activityRange.to]),
    query<{ provider: string; count: number | string }>(
      'SELECT provider, COUNT(DISTINCT user_id) AS count FROM auth_identities GROUP BY provider ORDER BY provider',
    ),
    query<{ count: number | string }>(`SELECT COUNT(*) AS count FROM app_users u ${where}`, params),
    query<AdminUserListRow>(`SELECT
      u.id, u.display_name, u.avatar_url, u.wca_id, u.is_admin, u.birth_date, u.gender,
      COALESCE(u.country_iso2, wca_country.iso2) AS country_iso2,
      u.region_code, u.city_name, u.created_at, u.updated_at,
      u.password_updated_at, (u.password_hash IS NOT NULL) AS has_password, u.email_notify, u.lang,
      device.device_type, device.os_family AS device_os_family, device.os_major AS device_os_major,
      device.browser_family AS device_browser_family, device.browser_major AS device_browser_major,
      device.container AS device_container, device.last_seen_at AS device_last_seen_at,
      COALESCE(
        json_agg(json_build_object(
          'provider', identity.provider,
          'providerUid', identity.provider_uid,
          'verifiedAt', identity.verified_at,
          'createdAt', identity.created_at
        ) ORDER BY identity.created_at) FILTER (WHERE identity.id IS NOT NULL),
        '[]'::json
      ) AS identities
    FROM app_users u
    LEFT JOIN wca_persons wca_person ON wca_person.wca_id = u.wca_id
    LEFT JOIN wca_countries wca_country ON wca_country.id = wca_person.country_id
    LEFT JOIN auth_identities identity ON identity.user_id = u.id
    LEFT JOIN account_last_devices device ON device.user_id = u.id
    ${where}
    GROUP BY u.id, device.user_id, wca_country.iso2
    ORDER BY ${orderColumn} ${orderDirection}, u.id ${orderDirection}
    LIMIT ? OFFSET ?`, [...params, rawPageSize, offset]),
    query<Pick<AdminUserListRow, 'id' | 'display_name' | 'wca_id' | 'is_admin'>>(`
      SELECT id, display_name, wca_id, is_admin FROM app_users
      WHERE merged_into_user_id IS NULL AND (is_admin = TRUE OR wca_id = ANY(?::text[]))
      ORDER BY CASE WHEN wca_id = ANY(?::text[]) THEN 0 ELSE 1 END, LOWER(display_name), id
    `, [ADMIN_WCA_IDS, ADMIN_WCA_IDS]),
  ]);

  const summary = summaryRows[0];
  const membershipSummary = membershipSummaryRows[0];
  const registrations = dailyRows.map((row) => ({ date: row.day, count: Number(row.count) }));
  const providerCounts = new Map(
    providerRows.map((row) => [row.provider, Number(row.count)]),
  );
  providerCounts.set('wca', Number(summary?.wca_users ?? 0));
  return c.json({
    canManageAdmins: isAdminWcaId(actor.wcaId),
    canImpersonateUsers: isAdminWcaId(actor.wcaId),
    administrators: administrators.map((row) => ({
      id: Number(row.id),
      displayName: row.display_name,
      wcaId: row.wca_id,
      isAdmin: row.is_admin || isAdminWcaId(row.wca_id),
      isRootAdmin: isAdminWcaId(row.wca_id),
    })),
    summary: {
      totalUsers: Number(summary?.total_users ?? 0),
      registeredToday: Number(summary?.registered_today ?? 0),
      registeredLast7Days: Number(summary?.registered_last_7_days ?? 0),
      wcaUsers: Number(summary?.wca_users ?? 0),
      passwordUsers: Number(summary?.password_users ?? 0),
      completedProfiles: Number(summary?.completed_profiles ?? 0),
      usersWithoutIdentity: Number(summary?.users_without_identity ?? 0),
    },
    membershipSummary: {
      activePersonal: Number(membershipSummary?.active_personal ?? 0),
      activeEnterprise: Number(membershipSummary?.active_enterprise ?? 0),
    },
    activity: {
      from: activityRange.from,
      to: activityRange.to,
      timeZone: 'UTC',
      registrations,
      memberships: membershipDailyRows.map((row) => ({
        date: row.day,
        personal: Number(row.personal),
        enterprise: Number(row.enterprise),
      })),
    },
    daily: registrations,
    providerCounts: Array.from(providerCounts, ([providerName, count]) => ({
      provider: providerName,
      count,
    })).sort((a, b) => a.provider.localeCompare(b.provider)),
    users: users.map((row) => ({
      id: Number(row.id),
      displayName: row.display_name,
      avatarUrl: row.avatar_url,
      wcaId: row.wca_id,
      isAdmin: row.is_admin || isAdminWcaId(row.wca_id),
      isRootAdmin: isAdminWcaId(row.wca_id),
      birthDate: row.birth_date,
      gender: row.gender,
      countryIso2: row.country_iso2,
      regionCode: row.region_code,
      cityName: row.city_name,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      passwordUpdatedAt: row.password_updated_at,
      hasPassword: row.has_password,
      emailNotify: row.email_notify,
      lang: row.lang,
      lastDevice: row.device_type && row.device_os_family && row.device_browser_family && row.device_container && row.device_last_seen_at ? {
        deviceType: row.device_type,
        osFamily: row.device_os_family,
        osMajor: row.device_os_major === null ? null : Number(row.device_os_major),
        browserFamily: row.device_browser_family,
        browserMajor: row.device_browser_major === null ? null : Number(row.device_browser_major),
        container: row.device_container,
        lastSeenAt: row.device_last_seen_at,
      } : null,
      identities: row.identities ?? [],
    })),
    pagination: {
      page: rawPage,
      pageSize: rawPageSize,
      total: Number(countRows[0]?.count ?? 0),
    },
  });
});

/** 仅超级管理员可以设置或取消注册用户的管理员角色。超级管理员账号不可移除。 */
accountAuthRoutes.patch('/auth/admin/users/:userId/admin', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const actor = await requireAdmin(c);
  if (!isAdminWcaId(actor.wcaId)) {
    return c.json({ error: 'super administrator access required' }, 403);
  }

  const userId = Number(c.req.param('userId'));
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return c.json({ error: 'invalid user id' }, 400);
  }
  const body = await c.req.json<{ isAdmin?: unknown }>().catch((): { isAdmin?: unknown } => ({}));
  if (typeof body.isAdmin !== 'boolean') {
    return c.json({ error: 'isAdmin must be a boolean' }, 400);
  }

  const targets = await query<{ wca_id: string | null; is_admin: boolean }>(
    'SELECT wca_id, is_admin FROM app_users WHERE id = ?',
    [userId],
  );
  const target = targets[0];
  if (!target) return c.json({ error: 'account not found' }, 404);

  const isRootAdmin = isAdminWcaId(target.wca_id);
  if (isRootAdmin && !body.isAdmin) {
    return c.json({ error: 'root administrator cannot be removed' }, 409);
  }
  if (!isRootAdmin && target.is_admin !== body.isAdmin) {
    await query('UPDATE app_users SET is_admin = ? WHERE id = ?', [body.isAdmin, userId]);
  }

  return c.json({
    ok: true,
    isAdmin: isRootAdmin || body.isAdmin,
    isRootAdmin,
  });
});

accountAuthRoutes.post('/auth/admin/users/:userId/delete', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const actor = await requireAdmin(c);
  if (!isAdminWcaId(actor.wcaId)) return c.json({ error: 'super administrator access required' }, 403);
  const userId = Number(c.req.param('userId'));
  if (!Number.isSafeInteger(userId) || userId <= 0) return c.json({ error: 'invalid user id' }, 400);
  const body = await c.req.json<{ confirmUserId?: unknown }>().catch(() => null);
  if (body?.confirmUserId !== String(userId)) return c.json({ error: 'confirmation does not match' }, 400);
  const actorId = await requireAppUserId(c);
  if (actorId === userId) return c.json({ error: 'cannot delete own account here' }, 409);
  const target = await getUserById(userId);
  if (!target) return c.json({ error: 'account not found' }, 404);
  if (isAdminWcaId(target.wca_id)) return c.json({ error: 'root administrator cannot be removed' }, 409);
  try {
    await deleteAccount(userId, ownerKey(userId, target.wca_id));
  } catch (error) {
    if (error instanceof AccountOwnsOrganizationError || error instanceof AccountHasMembershipContractError || error instanceof OwnerDataConflictError) {
      return c.json({ error: error.message }, 409);
    }
    if (error instanceof AppleLoginError) return appleErrorResponse(c, error);
    throw error;
  }
  return c.json({ ok: true });
});

accountAuthRoutes.get('/auth/admin/users/:userId', async (c) => {
  c.header('Cache-Control', 'no-store');
  await requireAdmin(c);
  const userId = Number(c.req.param('userId'));
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return c.json({ error: 'invalid user id' }, 400);
  }
  const user = await getUserById(userId);
  if (!user) return c.json({ error: 'account not found' }, 404);
  return c.json({ user: publicUser(user) });
});

accountAuthRoutes.post('/auth/admin/users/:userId/profile', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  await requireAdmin(c);
  const userId = Number(c.req.param('userId'));
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return c.json({ error: 'invalid user id' }, 400);
  }
  const body = await c.req.json<{ name?: unknown }>().catch((): { name?: unknown } => ({}));
  if (typeof body.name !== 'string') return c.json({ error: 'invalid display name' }, 400);
  const name = normalizeDisplayName(body.name);
  if (!isValidDisplayName(name)) return c.json({ error: 'invalid display name' }, 400);

  const user = await updateDisplayName(userId, name);
  if (!user) {
    const current = await getUserById(userId);
    if (!current) return c.json({ error: 'account not found' }, 404);
    return c.json({ error: 'WCA-linked accounts use their verified WCA name' }, 409);
  }
  return c.json({ ok: true, user: publicUser(user) });
});

/**
 * ── 注销账号(立即生效,不可恢复)──
 *
 * 两道闸,缺一不可:
 *   ① 照抄主标识 —— 防手滑。会话已经证明「是本人」,这一步证明的是「不是点错了」,
 *      故比对的串要用户自己认得出(邮箱 / 手机 / WCA ID,见 shared 的 primaryHandle)。
 *   ② 设了密码的账号必须再输一次密码 —— localStorage 里的 token 有可能是被人拿走的,
 *      注销不可撤销,不能只凭一个会话就执行。**这里不认 amr=email_code 的 grant**:
 *      那个 grant 是为「忘了密码还能重设」开的口子,给不可逆操作放行等于把它变成后门。
 *      真忘了密码的人:先移除密码(那才是 grant 该管的事),再回来注销。
 */
accountAuthRoutes.post('/auth/account/delete', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const uid = await requireAppUserId(c);
  const { confirm, password } = await c.req.json<{ confirm?: string; password?: string }>().catch(() => ({ confirm: undefined, password: undefined }));
  const user = await getUserById(uid);
  if (!user) return c.json({ error: 'account not found' }, 404);

  const handle = primaryHandle(await getIdentities(uid), uid);
  // 邮箱按小写存、WCA ID 全大写,用户照抄时大小写常对不上 —— 比对前统一折叠,别为这个卡人。
  if (!handle || (confirm ?? '').trim().toLowerCase() !== handle.toLowerCase()) {
    return c.json({ error: 'confirmation does not match' }, 400);
  }

  const pwHash = await getPasswordHash(uid);
  if (pwHash && !(typeof password === 'string' && await verifyPassword(password, pwHash))) {
    return c.json({ error: 'wrong current password' }, 401);
  }

  // 业务表按归属键存(不是 uid),两个键都要传进去。
  try {
    await deleteAccount(uid, ownerKey(uid, user.wca_id));
  } catch (error) {
    if (error instanceof AccountOwnsOrganizationError || error instanceof AccountHasMembershipContractError || error instanceof OwnerDataConflictError) {
      return c.json({ error: error.message }, 409);
    }
    if (error instanceof AppleLoginError) return appleErrorResponse(c, error);
    throw error;
  }
  return c.json({ ok: true });
});

// 保留账号生成一次性合并码；待合并账号必须在自己的登录态里提交该码。
accountAuthRoutes.post('/auth/account/merge/code', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const uid = await requireAppUserId(c);
  const body = await c.req.json<{ expectedUid?: unknown }>().catch(() => null);
  if (body?.expectedUid !== uid) return c.json({ error: 'account changed; sign in again', code: 'ACCOUNT_CHANGED' }, 409);
  const result = await issueCode('merge', String(uid), 'account_merge');
  if ('error' in result) return c.json({ error: 'too frequent' }, 429);
  return c.json({ code: `${uid}-${result.code}`, expiresInSeconds: 600 });
});

accountAuthRoutes.post('/auth/account/merge', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const sourceUserId = await requireAppUserId(c);
  const body = await c.req.json<{ code?: unknown; expectedSourceUid?: unknown }>().catch(() => null);
  // The displayed source account is part of irreversible-merge consent, not just a UI hint.
  if (body?.expectedSourceUid !== sourceUserId) return c.json({ error: 'account changed; sign in again', code: 'ACCOUNT_CHANGED' }, 409);
  const parsed = parseAccountMergeCode(body.code);
  if (!parsed || parsed.targetUserId === sourceUserId) return c.json({ error: 'invalid merge code' }, 400);
  try {
    const checked = await withVerifiedCode('merge', String(parsed.targetUserId), 'account_merge', parsed.code,
      transaction => mergeAccounts(sourceUserId, parsed.targetUserId, transaction));
    if (!checked.verified) return c.json({ error: 'wrong or expired merge code' }, 400);
  } catch (error) {
    if (error instanceof AccountMergeError) return c.json({ error: error.code }, error.code === 'not_found' ? 404 : 409);
    throw error;
  }
  const user = await getUserById(parsed.targetUserId);
  if (!user) return c.json({ error: 'account not found' }, 404);
  return c.json({
    ok: true,
    token: signSession({ uid: user.id, wcaId: user.wca_id, name: user.display_name }),
    user: publicUser(user),
  });
});

// ── 我的身份列表(附是否已设密码,供账号面板显示「设置 / 修改密码」)──
// canResetPassword:邮箱或专用短信找回授权可改密，仅邮箱授权可免旧密码移除。
accountAuthRoutes.get('/auth/identities', async (c) => {
  c.header('Cache-Control', 'no-store');
  const uid = await requireAppUserId(c);
  const [identities, pwHash] = await Promise.all([getIdentities(uid), getPasswordHash(uid)]);
  return c.json({ identities, hasPassword: pwHash != null, canResetPassword: canResetPassword(c), canRemovePassword: emailGrant(c) });
});
