/**
 * 国内三方登录(微信 / QQ / 支付宝 / 抖音)—— 标准 OAuth2「授权码」重定向流,服务端换 code。
 *
 * 与 Google 不同:本服务器出网到微信/QQ/支付宝 API 全部畅通(均为国内域),故**无需墙外中继**,
 * 直接服务端 code→access_token→userinfo。浏览器只负责跳授权页 + 把回调 code 送回来。
 *
 * 授权回调统一落到前端页 `${SITE_ORIGIN}/auth/social/callback`(需在各平台后台登记为回调域/地址),
 * 该页读出 code 后 POST 给后端 /v1/auth/social/:provider(登录)或 /v1/auth/link/social/:provider(绑定)。
 * 授权页 URL 也由服务端下发(GET /v1/auth/social/authorize),保证 redirect_uri 与换 code 时逐字一致。
 *
 * 每个 provider 的凭据齐全才算「已配置」(xxxLoginConfigured),否则前端隐藏入口、后端返 503,
 * 与 email/sms/google 同款降级。凭据来源见文件尾「环境变量」。
 */
import { createSign, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { buildAlipaySignContent, type SignParams } from '@cuberoot/shared/payment';
import { JWT_SECRET } from './session.js';
import { getDouyinAlliedId } from './douyin_allied_id.js';

export type SocialProvider = 'wechat' | 'qq' | 'alipay' | 'douyin';
export type SocialIntent = 'login' | 'link' | 'app_link';
export const SOCIAL_PROVIDERS: readonly SocialProvider[] = ['wechat', 'qq', 'alipay', 'douyin'];
export function isSocialProvider(x: string): x is SocialProvider {
  return (SOCIAL_PROVIDERS as readonly string[]).includes(x);
}

export interface SocialUser {
  sub: string;              // 稳定唯一标识(unionid / openid / alipay user_id)→ 存 auth_identities.provider_uid
  name?: string;
  avatar?: string;
  alliedId?: string;
}

// 授权回调统一落到这个前端页(各平台后台需把它的域名/地址登记为回调域)。
// 用 PUBLIC_SITE_ORIGIN(支付已在用)保证与前端跳转时的 origin 一致,免 www/apex 漂移。
const SITE_ORIGIN = (process.env.PUBLIC_SITE_ORIGIN || 'https://cuberoot.me').replace(/\/+$/, '');
const SOCIAL_REDIRECT = `${SITE_ORIGIN}/auth/social/callback`;
// 抖音网站应用后台按完整 URL 逐字匹配；当前备案地址包含末尾斜杠。
const DOUYIN_REDIRECT = `${SOCIAL_REDIRECT}/`;

// ── 微信开放平台「网站应用」扫码登录(需企业主体 + ¥300/年认证)──
const WECHAT_APP_ID = process.env.WECHAT_LOGIN_APP_ID || '';
const WECHAT_APP_SECRET = process.env.WECHAT_LOGIN_APP_SECRET || '';
export function wechatLoginConfigured(): boolean { return Boolean(WECHAT_APP_ID && WECHAT_APP_SECRET); }

// ── QQ 互联「网站应用」(个人开发者即可,需 ICP 备案域名)──
const QQ_APP_ID = process.env.QQ_APP_ID || '';
const QQ_APP_KEY = process.env.QQ_APP_KEY || '';
export function qqLoginConfigured(): boolean { return Boolean(QQ_APP_ID && QQ_APP_KEY); }

// ── 支付宝「用户信息授权」(复用支付那套应用 APPID + 应用私钥,公钥模式 RSA2)──
// 应用需在开放平台加签「获取会员信息 alipay.user.info.share」能力后才可用;为免能力未就绪就
// 亮出会报错的入口,单设 ALIPAY_LOGIN_ENABLED 显式开关(默认关),与支付的 env 解耦。
const ALIPAY_GATEWAY = process.env.ALIPAY_GATEWAY || 'https://openapi.alipay.com/gateway.do';
const ALIPAY_APP_ID = process.env.ALIPAY_APP_ID || '';
const ALIPAY_PRIVATE_KEY = normalizePem(process.env.ALIPAY_PRIVATE_KEY || '', 'PRIVATE KEY');
const ALIPAY_LOGIN_ON = process.env.ALIPAY_LOGIN_ENABLED === '1' || process.env.ALIPAY_LOGIN_ENABLED === 'true';
export function alipayLoginConfigured(): boolean { return Boolean(ALIPAY_LOGIN_ON && ALIPAY_APP_ID && ALIPAY_PRIVATE_KEY); }

// 抖音开放平台「网站应用」,与抖音小程序是两套独立凭据。
const DOUYIN_LOGIN_CLIENT_KEY = process.env.DOUYIN_LOGIN_CLIENT_KEY || '';
const DOUYIN_LOGIN_CLIENT_SECRET = process.env.DOUYIN_LOGIN_CLIENT_SECRET || '';
export function douyinLoginConfigured(): boolean {
  return Boolean(DOUYIN_LOGIN_CLIENT_KEY && DOUYIN_LOGIN_CLIENT_SECRET);
}

/** 某 provider 的公开 appId(供前端展示/兜底;未配返 null)。 */
export function socialAppId(provider: SocialProvider): string | null {
  if (provider === 'wechat') return wechatLoginConfigured() ? WECHAT_APP_ID : null;
  if (provider === 'qq') return qqLoginConfigured() ? QQ_APP_ID : null;
  if (provider === 'alipay') return alipayLoginConfigured() ? ALIPAY_APP_ID : null;
  return douyinLoginConfigured() ? DOUYIN_LOGIN_CLIENT_KEY : null;
}

export function socialLoginConfigured(provider: SocialProvider): boolean {
  if (provider === 'wechat') return wechatLoginConfigured();
  if (provider === 'qq') return qqLoginConfigured();
  if (provider === 'alipay') return alipayLoginConfigured();
  return douyinLoginConfigured();
}

// ── 自包含签名 state ──
// 格式 `<nonce>.<provider>.<intent>.<exp>.<sig>`(全 URL 安全字符,无点冲突)。回调只从 URL
// 读回、由服务端 HMAC 验签,**不依赖浏览器 sessionStorage** —— 手机唤起支付宝 App 授权后回调常
// 落到另一个浏览器上下文(系统浏览器 / App 内置浏览器),sessionStorage 会丢,故 CSRF 校验必须无状态。
// 国内三方的绑定签名同时覆盖发起账号，账号 ID 不写入 URL。
// 保持五段格式和微信 state ≤128 字符的限制。
const STATE_TTL_SEC = 600; // 10 分钟
function stateSig(payload: string, linkAccountId?: number): string {
  const message = linkAccountId === undefined ? payload : `account-link:${linkAccountId}:${payload}`;
  return createHmac('sha256', JWT_SECRET).update(message).digest('base64url').slice(0, 27);
}
export function signSocialState(provider: SocialProvider | 'apple', intent: SocialIntent, appleCodeChallenge?: string, accountId?: number, handoff?: string): string {
  let nonce = provider === 'apple' && appleCodeChallenge
    ? appleCodeChallenge : randomBytes(provider === 'apple' ? 32 : 16).toString('base64url');
  if (provider === 'alipay' && intent === 'login' && handoff) nonce += '~' + handoff;
  if (provider === 'apple' && intent === 'link' && accountId) nonce += `~${accountId}`;
  const exp = Math.floor(Date.now() / 1000) + STATE_TTL_SEC;
  const payload = `${nonce}.${provider}.${intent}.${exp}`;
  const linkAccountId = provider !== 'apple' && intent !== 'login' ? accountId : undefined;
  return `${payload}.${stateSig(payload, linkAccountId)}`;
}
/** 验签 state。国内三方的绑定还要求当前会话属于发起绑定的账号。 */
export function verifySocialState(state: string, expectProvider: SocialProvider | 'apple', linkAccountId?: number): { intent: SocialIntent } | null {
  if (typeof state !== 'string' || state.length > 512) return null;
  const parts = state.split('.');
  if (parts.length !== 5) return null;
  const [nonce, p, i, expStr, sig] = parts;
  if (p !== expectProvider || (i !== 'login' && i !== 'link' && i !== 'app_link')) return null;
  const accountBound = p !== 'apple' && i !== 'login';
  if (accountBound && linkAccountId === undefined) return null;
  const expected = stateSig(`${nonce}.${p}.${i}.${expStr}`, accountBound ? linkAccountId : undefined);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return null;
  return { intent: i };
}

/** 服务端下发的授权页 URL(内部生成签名 state,redirect_uri 与各平台后台配置逐字一致)。未配返 null。 */
export function socialAuthorizeUrl(provider: SocialProvider, intent: SocialIntent, accountId?: number, handoff?: string): string | null {
  if (!socialLoginConfigured(provider) || (intent !== 'login' && accountId === undefined)) return null;
  const redirect = encodeURIComponent(provider === 'douyin' ? DOUYIN_REDIRECT : SOCIAL_REDIRECT);
  const st = encodeURIComponent(signSocialState(provider, intent, undefined, accountId, handoff));
  if (provider === 'wechat') {
    // 网站应用扫码登录;#wechat_redirect 结尾为微信强制要求。
    return `https://open.weixin.qq.com/connect/qrconnect?appid=${WECHAT_APP_ID}&redirect_uri=${redirect}&response_type=code&scope=snsapi_login&state=${st}#wechat_redirect`;
  }
  if (provider === 'qq') {
    return `https://graph.qq.com/oauth2.0/authorize?response_type=code&client_id=${QQ_APP_ID}&redirect_uri=${redirect}&scope=get_user_info&state=${st}`;
  }
  if (provider === 'alipay') {
    return `https://openauth.alipay.com/oauth2/publicAppAuthorize.htm?app_id=${ALIPAY_APP_ID}&scope=auth_user&redirect_uri=${redirect}&state=${st}`;
  }
  return `https://open.douyin.com/platform/oauth/connect/?client_key=${encodeURIComponent(DOUYIN_LOGIN_CLIENT_KEY)}&response_type=code&scope=user_info&redirect_uri=${redirect}&state=${st}`;
}

/** Keep mobile credentials separate from website and Mini Program credentials. */
export function nativeSocialClient(provider: 'wechat' | 'douyin', platform: string) {
  if (!['ios', 'android', 'huawei', 'harmony'].includes(platform)) return null;
  if (provider === 'douyin' && platform === 'harmony') return null;
  const prefix = provider === 'wechat' ? 'WECHAT_MOBILE' : 'DOUYIN_MOBILE';
  const key = prefix + '_' + platform.toUpperCase();
  const appId = process.env[key + '_ID']?.trim();
  const secret = process.env[key + '_SECRET']?.trim();
  if (!appId || !secret || !/^[a-zA-Z0-9_-]{6,128}$/.test(appId)
    || appId === socialAppId(provider)) return null;
  return { appId, secret };
}

export async function exchangeNativeSocialCode(provider: 'wechat' | 'douyin', platform: string, code: string) {
  const client = nativeSocialClient(provider, platform);
  if (!client) throw new Error('native client unavailable');
  return provider === 'wechat' ? exchangeWechat(code, client.appId, client.secret) : exchangeDouyin(code, client);
}

export async function exchangeSocialCode(provider: SocialProvider, code: string): Promise<SocialUser> {
  if (provider === 'wechat') return exchangeWechat(code);
  if (provider === 'qq') return exchangeQq(code);
  if (provider === 'alipay') return exchangeAlipay(code);
  return exchangeDouyin(code);
}

// UnionID 只在同一超管账号范围内稳定；跨网站应用和小程序须另取同主体 AlliedID。
async function exchangeDouyin(code: string, mobile?: { appId: string; secret: string }): Promise<SocialUser> {
  const tokenBody = new URLSearchParams({
    client_key: mobile?.appId ?? DOUYIN_LOGIN_CLIENT_KEY,
    client_secret: mobile?.secret ?? DOUYIN_LOGIN_CLIENT_SECRET,
    code,
    grant_type: 'authorization_code',
  });
  const token = await postFormJson<{
    access_token?: string;
    open_id?: string;
    data?: { access_token?: string; open_id?: string };
  }>('https://open.douyin.com/oauth/access_token/', tokenBody);
  const accessToken = token.data?.access_token || token.access_token;
  const openId = token.data?.open_id || token.open_id;
  if (!accessToken || !openId) throw new Error('douyin token exchange failed');

  const info = await postFormJson<{
    data?: { union_id?: string; nickname?: string; avatar?: string };
    union_id?: string;
    nickname?: string;
    avatar?: string;
  }>('https://open.douyin.com/oauth/userinfo/', new URLSearchParams({ access_token: accessToken, open_id: openId }));
  const profile = info.data ?? info;
  if (!profile.union_id) throw new Error('douyin unionid required');
  let alliedId: string | null = null;
  try {
    alliedId = await getDouyinAlliedId(mobile ? { ...mobile, kind: 'mobile' } : 'website', openId);
  } catch {
    // AlliedID 能力尚未开通或临时不可用时，网站原有 UnionID 登录仍可用。
    console.warn('[auth] douyin allied id unavailable');
  }
  // A mobile client may have a different administrator and UnionID namespace.
  if (mobile && !alliedId) throw new Error('douyin mobile allied id required');
  return { sub: profile.union_id, name: profile.nickname || undefined, avatar: profile.avatar || undefined,
    ...(alliedId ? { alliedId } : {}) };
}

// ─────────────────────────── 微信 ───────────────────────────
async function exchangeWechat(code: string, appId = WECHAT_APP_ID, secret = WECHAT_APP_SECRET): Promise<SocialUser> {
  const tk = await getJson<{ access_token?: string; openid?: string; unionid?: string; errcode?: number }>(
    `https://api.weixin.qq.com/sns/oauth2/access_token?appid=${encodeURIComponent(appId)}&secret=${encodeURIComponent(secret)}&code=${encodeURIComponent(code)}&grant_type=authorization_code`,
  );
  if (!tk.access_token || !tk.openid) throw new Error('wechat token exchange failed');
  // 网站应用与小程序共用 provider='wechat',必须统一存 UnionID。回退 openid 会把同一人拆成两个账号。
  if (!tk.unionid) throw new Error('wechat unionid required');
  const sub = tk.unionid;
  let name: string | undefined, avatar: string | undefined;
  try {
    const info = await getJson<{ nickname?: string; headimgurl?: string }>(
      `https://api.weixin.qq.com/sns/userinfo?access_token=${tk.access_token}&openid=${tk.openid}`,
    );
    name = info.nickname || undefined;
    avatar = info.headimgurl || undefined;
  } catch { /* 资料可选,拿不到不阻塞登录 */ }
  return { sub, name, avatar };
}

// ─────────────────────────── QQ ───────────────────────────
async function exchangeQq(code: string): Promise<SocialUser> {
  const tk = await getJson<{ access_token?: string; error?: number }>(
    `https://graph.qq.com/oauth2.0/token?grant_type=authorization_code&client_id=${QQ_APP_ID}&client_secret=${QQ_APP_KEY}&code=${encodeURIComponent(code)}&redirect_uri=${encodeURIComponent(SOCIAL_REDIRECT)}&fmt=json`,
  );
  if (!tk.access_token) throw new Error('qq token exchange failed');
  const me = await getJson<{ openid?: string; unionid?: string }>(
    `https://graph.qq.com/oauth2.0/me?access_token=${tk.access_token}&fmt=json`,
  );
  if (!me.openid) throw new Error('qq openid failed');
  const sub = me.unionid || me.openid;
  let name: string | undefined, avatar: string | undefined;
  try {
    const info = await getJson<{ ret?: number; nickname?: string; figureurl_qq_2?: string; figureurl_qq_1?: string }>(
      `https://graph.qq.com/user/get_user_info?access_token=${tk.access_token}&oauth_consumer_key=${QQ_APP_ID}&openid=${me.openid}`,
    );
    if (info.ret === 0) {
      name = info.nickname || undefined;
      avatar = info.figureurl_qq_2 || info.figureurl_qq_1 || undefined;
    }
  } catch { /* 资料可选 */ }
  return { sub, name, avatar };
}

// ─────────────────────────── 支付宝 ───────────────────────────
async function exchangeAlipay(authCode: string): Promise<SocialUser> {
  const tokenResp = await alipayApi<{
    alipay_system_oauth_token_response?: { access_token?: string; user_id?: string };
    error_response?: { sub_msg?: string };
  }>('alipay.system.oauth.token', { grant_type: 'authorization_code', code: authCode });
  const t = tokenResp.alipay_system_oauth_token_response;
  if (!t?.user_id) throw new Error('alipay token exchange failed');
  const sub = t.user_id; // 支付宝 user_id 稳定唯一
  let name: string | undefined, avatar: string | undefined;
  if (t.access_token) {
    try {
      const infoResp = await alipayApi<{ alipay_user_info_share_response?: { nick_name?: string; avatar?: string } }>(
        'alipay.user.info.share', {}, t.access_token,
      );
      const info = infoResp.alipay_user_info_share_response;
      name = info?.nick_name || undefined;
      avatar = info?.avatar || undefined;
    } catch { /* 资料可选 */ }
  }
  return { sub, name, avatar };
}

/** 签名并调用支付宝网关(同 payment/alipay.ts 公钥模式;响应经 TLS 直连可信,不再验响应签名)。 */
async function alipayApi<T>(method: string, topLevel: Record<string, string>, authToken?: string): Promise<T> {
  const params: SignParams = {
    app_id: ALIPAY_APP_ID, method, format: 'JSON', charset: 'utf-8',
    sign_type: 'RSA2', timestamp: beijingTimestamp(), version: '1.0', ...topLevel,
  };
  if (authToken) params.auth_token = authToken;
  params.sign = createSign('RSA-SHA256')
    .update(buildAlipaySignContent(params, ['sign']), 'utf8')
    .sign(ALIPAY_PRIVATE_KEY, 'base64');
  const usp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) usp.set(k, String(v));
  const res = await fetch(ALIPAY_GATEWAY, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
    body: usp.toString(),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`alipay gateway ${res.status}`);
  return res.json() as Promise<T>;
}

// ─────────────────────────── 小工具 ───────────────────────────
async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`fetch ${res.status}`);
  // 微信 userinfo 声明 text/plain,QQ fmt=json 声明 text/html;都强解析为 JSON。
  const text = await res.text();
  return JSON.parse(text) as T;
}

async function postFormJson<T>(url: string, body: URLSearchParams): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`fetch ${res.status}`);
  return res.json() as Promise<T>;
}

// 与 payment/alipay.ts 同款(那边未导出,这里本地保留一份,避免耦合支付模块)。
function normalizePem(raw: string, type: 'PRIVATE KEY' | 'PUBLIC KEY'): string {
  const s = raw.trim();
  if (!s) return '';
  if (s.includes('-----BEGIN')) return s.replace(/\\n/g, '\n');
  const body = s.replace(/\s+/g, '').match(/.{1,64}/g)?.join('\n') ?? s;
  return `-----BEGIN ${type}-----\n${body}\n-----END ${type}-----`;
}

function beijingTimestamp(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00';
  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}:${get('second')}`;
}

/*
 * 环境变量(写 /root/core-api/.env 后 pm2 reload core-api --update-env 生效):
 *   微信:  WECHAT_LOGIN_APP_ID / WECHAT_LOGIN_APP_SECRET(微信开放平台「网站应用」,与微信支付 WECHAT_* 分开)
 *   QQ:    QQ_APP_ID / QQ_APP_KEY(QQ 互联「网站应用」APPID/APPKEY)
 *   支付宝: 复用 ALIPAY_APP_ID / ALIPAY_PRIVATE_KEY(支付那套),另需 ALIPAY_LOGIN_ENABLED=1 显式开启
 *   抖音:  DOUYIN_LOGIN_CLIENT_KEY / DOUYIN_LOGIN_CLIENT_SECRET(抖音开放平台「网站应用」)
 * 微信 / QQ / 支付宝回调: https://cuberoot.me/auth/social/callback(域名 cuberoot.me 已 ICP 备案)
 * 抖音网站应用回调:       https://cuberoot.me/auth/social/callback/(后台按完整 URL 逐字匹配)
 */
