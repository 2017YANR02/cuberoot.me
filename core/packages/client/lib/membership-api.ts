import { optionalSessionGet, sessionFetch } from '@/lib/session-fetch';
/**
 * /v1/membership — 会员订阅 API。
 * server 实现 routes/membership.ts。公开 GET 套餐;其余走 WCA OAuth Bearer(authHeaders)。
 * 支付:支付宝、微信、虎皮椒或银行卡托管收银台异步入账,前端下单后轮询查单。
 */
import { API_ORIGIN, apiUrl } from './api-base';
import { authHeaders, handleApi } from './admin-api';
import { WCA_ID_REGEX } from '@cuberoot/shared/wca-person';

const BASE = API_ORIGIN + '/v1/membership';

export type MembershipPeriod = 'month' | 'year' | 'week' | 'day' | 'lifetime';

export const AUTO_RENEW_PLAN_SLUGS = ['monthly_auto_renew', 'yearly_auto_renew', 'enterprise_monthly_auto_renew'] as const;
const AUTO_RENEW_PLAN_SLUG_SET = new Set<string>(AUTO_RENEW_PLAN_SLUGS);

export function isAutoRenewPlanSlug(slug: string): boolean {
  return AUTO_RENEW_PLAN_SLUG_SET.has(slug);
}

export function isLifetimePlan(plan: Pick<MembershipPlan, 'slug' | 'period'>): boolean {
  return plan.period === 'lifetime' || plan.slug === 'lifetime';
}

export interface MembershipPlan {
  slug: string;
  nameZh: string;
  nameEn: string;
  period: MembershipPeriod;
  periodCount: number;
  priceCents: number;
  currency: string;
  perks: string[];
  /** 旧 API 响应可能暂缺；缺失按公开显示处理，兼容前后端滚动部署。 */
  active?: boolean;
  sort?: number;
}

/** 把管理员更新结果同步到公开套餐列表:隐藏则移除,恢复则按服务端顺序插回。 */
export function reconcileVisiblePlan(plans: MembershipPlan[], updated: MembershipPlan): MembershipPlan[] {
  const next = plans.filter((plan) => plan.slug !== updated.slug);
  if (updated.active !== false) next.push(updated);
  return next.sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0) || a.priceCents - b.priceCents);
}

export interface Membership {
  wcaId: string;
  vipId?: string;
  name: string;
  avatarUrl?: string;
  planSlug: string;
  startedAt: string;
  expiresAt: string | null; // null = 永久
  lifetime: boolean;
  active: boolean;
  source: string;
  contact?: string;
  contactKind?: string;
  profileIntro?: string;
  profileImageIds?: number[];
  showInMemberList?: boolean;
}

export interface MembershipSubscription {
  billingMethod?: 'debit' | 'checkout' | null;
  billingStatus?: 'prepared' | 'submitted' | 'paid' | 'failed' | 'cancelled' | null;
  id: string;
  planSlug: string;
  priceCents: number;
  currency: 'CNY';
  period: 'month' | 'year';
  periodCount: number;
  state: 'pending' | 'active' | 'terminated';
  cancellationRequested: boolean;
  verifiedAt: string | null;
  syncStatus: 'verified' | 'unavailable';
  createdAt: string;
}

export interface MembershipSubscriptions {
  subscriptions: MembershipSubscription[];
  managementAvailable: boolean;
}
export async function renewalAvailability(): Promise<{ available: boolean; plans?: Record<string, boolean>; pilot?: boolean; pilotPayment?: boolean; termsVersion: string; channel?: 'h5' | 'miniprogram' | 'payment'; paymentChannels?: { wechatNative: boolean; wechatH5: boolean } }> {
  return handleApi(await optionalSessionGet(apiUrl('/v1/membership/subscriptions/availability'), { headers: authHeaders(false), cache: 'no-store' }));
}
export async function createMembershipCheckout(planSlug: string, priceCents: number, termsVersion: string,
  clientType: 'pc' | 'wap', language: 'zh' | 'en'): Promise<OrderInfo> {
  return handleApi(await sessionFetch(apiUrl('/v1/membership/subscriptions/checkout'), {
    method: 'POST', headers: authHeaders(), cache: 'no-store',
    body: JSON.stringify({ planSlug, priceCents, termsVersion, agreed: true, clientType, language }),
  }));
}
export interface MembershipCheckoutStatus {
  status: string;
  paymentVerified: boolean;
  subscription: MembershipSubscription;
}
export async function getMembershipCheckoutStatus(orderNo: string): Promise<MembershipCheckoutStatus> {
  return handleApi(await sessionFetch(apiUrl(`/v1/membership/subscriptions/checkout/${encodeURIComponent(orderNo)}`), {
    headers: authHeaders(false), cache: 'no-store',
  }));
}
export async function createMembershipMiniLink(planSlug: string): Promise<{ urlLink: string; qrCodeDataUrl: string; expiresIn: number }> {
  return handleApi(await sessionFetch(apiUrl('/v1/membership/subscriptions/mini-link'), {
    method: 'POST', headers: authHeaders(), cache: 'no-store', body: JSON.stringify({ planSlug }),
  }));
}

export async function enrollMembershipSubscription(planSlug: string, priceCents: number, termsVersion: string): Promise<{ subscriptionId: string; redirectUrl: string }> {
  return handleApi(await sessionFetch(apiUrl('/v1/membership/subscriptions/enroll'), {
    method: 'POST', headers: authHeaders(), cache: 'no-store',
    body: JSON.stringify({ planSlug, priceCents, termsVersion, agreed: true }),
  }));
}

export async function listMySubscriptions(signal?: AbortSignal): Promise<MembershipSubscriptions> {
  return handleApi(await sessionFetch(apiUrl('/v1/membership/subscriptions'), {
    headers: authHeaders(false), cache: 'no-store', signal,
  }));
}

/** HTTP 202 is accepted, not completed; only a verified terminated state confirms cancellation. */
export async function cancelMySubscription(id: string, signal?: AbortSignal): Promise<{ subscription: MembershipSubscription }> {
  return handleApi(await sessionFetch(apiUrl(`/v1/membership/subscriptions/${encodeURIComponent(id)}/cancel`), {
    method: 'POST', headers: authHeaders(), body: JSON.stringify({ confirm: true }), cache: 'no-store', signal,
  }));
}

export interface PublicMember {
  wcaId: string;
  vipId?: string;
  name: string;
  avatarUrl?: string;
  planSlug: string;
}

export interface PublicMemberProfile {
  intro: string;
  imageIds: number[];
}

export interface EditableMemberProfile {
  profileIntro?: string | null;
  profileImageIds?: number[];
  showInMemberList?: boolean;
}

// 到期提醒阈值:到期前 N 天起视为「即将到期」。
export const EXPIRE_SOON_DAYS = 7;

export interface MembershipExpiry {
  lifetime: boolean;
  active: boolean;
  expired: boolean;        // 曾是会员、现已过期
  daysLeft: number | null; // null = 永久;可为负(已过期天数)
  expiringSoon: boolean;   // 生效中、非永久、剩余 ≤ EXPIRE_SOON_DAYS
}

/** 从会员状态算到期信息(纯函数,页/徽章/全局提醒共用)。无会员返回 null。 */
export function membershipExpiry(m: Membership | null): MembershipExpiry | null {
  if (!m) return null;
  if (m.lifetime) return { lifetime: true, active: m.active, expired: false, daysLeft: null, expiringSoon: false };
  const exp = m.expiresAt ? new Date(m.expiresAt).getTime() : 0;
  const daysLeft = Math.ceil((exp - Date.now()) / 86_400_000);
  return {
    lifetime: false,
    active: m.active,
    expired: !m.active,
    daysLeft,
    expiringSoon: m.active && daysLeft <= EXPIRE_SOON_DAYS,
  };
}

export interface OrderInfo {
  outTradeNo: string;
  channel: PaymentChannel;
  provider?: string; // 'alipay' | 'wechat' | 'xunhupay' | 'airwallex'
  url?: string;      // 收银台跳转链接(支付宝 / 微信 H5 / 虎皮椒手机端)
  qrcode?: string;   // 扫码图(微信 Native code_url 转 PNG / 虎皮椒二维码图)
  hostedCheckout?: HostedCardCheckout;
}

export type PaymentChannel = 'alipay' | 'wechat' | 'card_cn' | 'card_global';

export interface HostedCardCheckout {
  provider: 'airwallex';
  env: 'demo' | 'prod';
  intentId: string;
  clientSecret: string;
  currency: string;
  successUrl: string;
  countryCode?: string;
  allowedCardNetworks: Array<'visa' | 'mastercard' | 'maestro' | 'unionpay' | 'amex' | 'jcb' | 'diners' | 'discover'>;
}

// 渠道可用性:某渠道官方或虎皮椒任一配置了即 true,前端据此显隐按钮。
export interface PayChannels {
  alipay: boolean;
  wechat: boolean;
  wechatNative?: boolean;
  wechatH5?: boolean;
  cardCn?: boolean;
  cardGlobal?: boolean;
}

export interface AdminOrder {
  outTradeNo: string;
  wcaId: string;
  name: string;
  planSlug: string;
  amountCents: number;
  provider: string;
  payChannel: string | null;
  status: string;
  createdAt: string;
  paidAt: string | null;
}

export async function listPlans(): Promise<{ plans: MembershipPlan[]; renewalPlans?: MembershipPlan[]; payEnabled: boolean; channels?: PayChannels }> {
  return handleApi(await sessionFetch(`${BASE}/plans?v=4`));
}

export async function listPublicMembers(signal?: AbortSignal): Promise<PublicMember[]> {
  const result = await handleApi<{ members: PublicMember[] }>(await sessionFetch(`${BASE}/members`, { signal, cache: 'no-store' }));
  // 管理员可能没有 WCA ID;公开名单和图库均只链接有效的 WCA 个人页。
  return result.members.filter((member) => typeof member.wcaId === 'string' && WCA_ID_REGEX.test(member.wcaId));
}

/** Public opt-in and active status are enforced by the existing members endpoint.
 * Administrator access alone is not a purchased membership identity. */
export function publicMemberBadgeKind(member: Pick<PublicMember, 'planSlug'> | undefined): 'personalMember' | 'enterpriseMember' | null {
  const slug = member?.planSlug;
  if (!slug || slug === 'admin') return null;
  return slug.startsWith('enterprise_') ? 'enterpriseMember' : 'personalMember';
}

export async function getMyMembership(): Promise<{
  membership: Membership | null;
  canPurchaseEnterprise?: boolean;
  isMember?: boolean;
  profile?: EditableMemberProfile | null;
}> {
  return handleApi(await sessionFetch(`${BASE}/me`, { headers: authHeaders(false) }));
}

export async function getPublicMemberProfile(wcaId: string): Promise<PublicMemberProfile | null> {
  const result = await handleApi<{ profile: Partial<PublicMemberProfile> | null }>(
    await sessionFetch(`${BASE}/profile/${encodeURIComponent(wcaId)}?v=2`, { cache: 'no-store' }),
  );
  return result.profile ? {
    intro: typeof result.profile.intro === 'string' ? result.profile.intro : '',
    imageIds: Array.isArray(result.profile.imageIds) ? result.profile.imageIds : [],
  } : null;
}

export async function setMyProfileIntro(intro: string, imageIds: number[], showInMemberList: boolean): Promise<{
  profileIntro: string | null;
  profileImageIds: number[];
  showInMemberList: boolean;
}> {
  return handleApi(await sessionFetch(`${BASE}/me/profile`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify({ intro, imageIds, showInMemberList }),
  }));
}

export async function setMyContact(body: { contact: string | null; contactKind: string | null; note?: string | null }): Promise<{ membership: Membership }> {
  return handleApi(await sessionFetch(`${BASE}/me/contact`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify(body) }));
}

export async function createOrder(
  plan: string,
  channel: PaymentChannel,
  clientType: 'pc' | 'wap',
  language: 'zh' | 'en',
  checkoutContext?: 'android-direct',
): Promise<OrderInfo> {
  return handleApi(await sessionFetch(`${BASE}/orders`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ plan, channel, clientType, language, checkoutContext }),
  }));
}

export async function getOrderStatus(outTradeNo: string): Promise<{ status: string; planSlug: string; payChannel: string | null }> {
  return handleApi(await sessionFetch(`${BASE}/orders/${encodeURIComponent(outTradeNo)}`, { headers: authHeaders(false) }));
}

// ── admin ──
export async function adminGrant(body: { wcaId?: string; userId?: number; plan: string; name?: string; avatarUrl?: string | null }): Promise<{ membership: Membership }> {
  return handleApi(await sessionFetch(`${BASE}/admin/grant`, { method: 'POST', headers: authHeaders(), body: JSON.stringify(body) }));
}

export interface AdminMembership extends Membership {
  /** Resolved CubeRoot account ID when linked to an active app_users row. */
  userId?: number;
  /** Exact last granting order; undefined when connected to an older API. */
  payment?: {
    provider: string;
    payChannel: string | null;
    paidAt: string | null;
    amountCents: number;
    currency: string;
  } | null;
}

export async function adminList(): Promise<{ members: AdminMembership[]; plans?: MembershipPlan[]; orders: AdminOrder[] }> {
  return handleApi(await sessionFetch(`${BASE}/admin/list?v=2`, { headers: authHeaders(false) }));
}

export interface RenewalReadiness {
  releaseEnabled?: boolean;
  debitEnabled?: boolean;
  templates?: { slug: string; templateId: string; approved: boolean }[];
  scope: 'server_configuration_only';
  readyForProduction: false;
  managementConfigured: boolean;
  syncEnabled: boolean;
  checks: { name: string; status: 'present' | 'missing' | 'invalid' }[];
}

export async function adminRenewalReadiness(signal?: AbortSignal): Promise<RenewalReadiness> {
  return handleApi(await sessionFetch(apiUrl('/v1/membership/admin/renewal-readiness'), {
    headers: authHeaders(false), cache: 'no-store', signal,
  }));
}

export async function adminRevoke(wcaId: string): Promise<{ ok: boolean }> {
  return handleApi(await sessionFetch(`${BASE}/admin/member/${encodeURIComponent(wcaId)}`, { method: 'DELETE', headers: authHeaders(false) }));
}

export async function adminUpdatePlan(slug: string, body: Partial<{ nameZh: string; nameEn: string; priceCents: number; active: boolean; sort: number; perks: string[]; period: string; periodCount: number }>): Promise<MembershipPlan> {
  return handleApi(await sessionFetch(`${BASE}/admin/plans/${encodeURIComponent(slug)}`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify(body) }));
}
