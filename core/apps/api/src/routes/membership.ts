/**
 * /v1/membership — 会员订阅 (membership / subscription)。
 *
 * 身份沿用 WCA OAuth(wca_id),不建本站账号。按周期一次性付款(月/年/永久)+ 手动续费;
 * 自动代扣尚未接通,申请与上线门槛见 docs/compliance/wechat-autorenew-application.md。
 * 支付多 provider:官方支付宝 / 官方微信支付(有营业执照 + 备案)优先,虎皮椒聚合支付兜底;
 * 银行卡使用 Airwallex 托管收银台,中国银联卡和国际卡各自独立开关;
 * 异步 notify 验签后入账;都未配置时 admin 仍可手动开通。渠道可用性由 /plans 的 channels 暴露。
 *
 *   GET    /v1/membership/plans                 — 公开:在售套餐 + payEnabled + channels
 *   GET    /v1/membership/members               — 公开:选择在首页展示的有效会员
 *   GET    /v1/membership/profile/:wcaId        — 公开:有效会员的个人介绍
 *   GET    /v1/membership/me                    — 登录:本人会员状态
 *   PUT    /v1/membership/me/profile            — 登录:设置公开个人介绍
 *   PUT    /v1/membership/me/contact            — 登录:设置续费/找回联系方式
 *   POST   /v1/membership/orders                — 登录:对某套餐下单,返回支付链接/二维码
 *   GET    /v1/membership/orders/:no            — 登录(本人):查单(供前端轮询)
 *   POST   /v1/membership/notify/alipay         — 公开 webhook:官方支付宝异步回调入账
 *   POST   /v1/membership/notify/wechat         — 公开 webhook:官方微信支付 APIv3 回调入账
 *   POST   /v1/membership/notify/airwallex       — 公开 webhook:Airwallex HMAC 回调入账
 *   POST   /v1/membership/notify/xunhupay       — 公开 webhook:虎皮椒异步回调入账
 *   POST   /v1/membership/admin/grant           — admin:手动开通/续期
 *   GET    /v1/membership/admin/list            — admin:会员 + 最近订单 + 全部套餐
 *   DELETE /v1/membership/admin/member/:wcaId   — admin:撤销会员
 *   PUT    /v1/membership/admin/plans/:slug     — admin:改套餐(价格/启用/文案/perks)
 *
 * Schema 见 migrations/0046_membership.sql。签名算法见 @cuberoot/shared/payment。
 */
import { Hono } from 'hono';
import type { Context } from 'hono';
import { getIp } from '../utils/analytics_helpers.js';
import { renewalReleased, renewalPlanConfigured } from '../payment/membership-renewal-policy.js';
import { papayConfigured } from '../payment/wechat-papay.js';
import { createHash, randomUUID } from 'node:crypto';
import QRCode from 'qrcode';
import { query, withTransaction } from '../db/connection.js';
import { grantMembershipInTransaction, membershipPaymentEvidence, settleMembershipPayment, MEMBERSHIP_PERIOD_UNITS, type MembershipProvider } from '../payment/membership-settlement.js';
import { requireAuth, requireAdmin, checkRateLimit } from '../utils/recon_helpers.js';
import { canPurchaseEnterpriseMembership } from '../utils/enterprise_membership.js';
import { hasActiveMembership } from '../utils/membership.js';
import { notify } from '../utils/notify.js';
import { signXunhupay, verifyXunhupaySign, type SignParams } from '@cuberoot/shared/payment';
import { ADMIN_WCA_IDS, isAdminWcaId } from '@cuberoot/shared/admin';
import * as alipay from '../payment/alipay.js';
import * as wechat from '../payment/wechat.js';
import * as airwallex from '../payment/airwallex.js';
import { renewalServerReadiness } from '../payment/wechat-renewal-readiness.js';

export const membershipRoutes = new Hono();

// ── 配置(全部 env,缺则支付关闭,系统退化为「仅 admin 手动开通」)──
const XHP_GATEWAY = process.env.XUNHUPAY_GATEWAY || 'https://api.xunhupay.com/payment/do.html';
// notify_url / return_url 用的对外 origin(api 域;notify 必须 xunhupay 能访问到)。
const PUBLIC_API_ORIGIN = process.env.PUBLIC_API_ORIGIN || 'https://api.cuberoot.me';
const SITE_ORIGIN = process.env.PUBLIC_SITE_ORIGIN || 'https://cuberoot.me';

const md5 = (s: string) => createHash('md5').update(s, 'utf8').digest('hex');

// 虎皮椒渠道(微信/支付宝)是「账号(APPID)级」而非下单参数 —— 一个 APPID 对应一个渠道。
// 主 APPID 必填;若用户分别申请了微信、支付宝两个 APPID,可再填 WECHAT_/ALIPAY_ 覆盖,
// 下单时按 channel 选对应 creds,缺则回落主 APPID(单渠道账号即可两个按钮都走它)。
interface XhpCreds { appid: string; secret: string; }
const XHP_PRIMARY: XhpCreds = { appid: process.env.XUNHUPAY_APPID || '', secret: process.env.XUNHUPAY_APPSECRET || '' };
const XHP_WECHAT: XhpCreds | null = process.env.XUNHUPAY_WECHAT_APPID
  ? { appid: process.env.XUNHUPAY_WECHAT_APPID, secret: process.env.XUNHUPAY_WECHAT_APPSECRET || '' } : null;
const XHP_ALIPAY: XhpCreds | null = process.env.XUNHUPAY_ALIPAY_APPID
  ? { appid: process.env.XUNHUPAY_ALIPAY_APPID, secret: process.env.XUNHUPAY_ALIPAY_APPSECRET || '' } : null;

const xunhupayConfigured = () => Boolean(XHP_PRIMARY.appid && XHP_PRIMARY.secret);

// 一个渠道下单走哪个 provider:官方优先(支付宝 → alipay,微信按终端区分 Native/H5),
// 否则虎皮椒兜底,都没配则 null。
type PayChannel = 'alipay' | 'wechat' | 'card_cn' | 'card_global';
type Provider = 'alipay' | 'wechat' | 'xunhupay' | 'airwallex';
const AUTO_RENEW_PLAN_SLUGS = new Set(['monthly_auto_renew', 'yearly_auto_renew', 'enterprise_monthly_auto_renew']);
const ADMIN_ONLY_PLAN_SLUGS = new Set(['lifetime']);
const PAY_CHANNELS = new Set<PayChannel>(['alipay', 'wechat', 'card_cn', 'card_global']);
function providerForChannel(channel: PayChannel, clientType: 'pc' | 'wap'): Provider | null {
  if ((channel === 'card_cn' || channel === 'card_global') && airwallex.airwallexChannelEnabled(channel)) {
    return 'airwallex';
  }
  if (channel === 'alipay' && alipay.alipayConfigured()) return 'alipay';
  if (channel === 'wechat' && clientType === 'pc' && wechat.wechatConfigured()) return 'wechat';
  if (channel === 'wechat' && clientType === 'wap' && wechat.wechatH5Configured()) return 'wechat';
  if ((channel === 'alipay' || channel === 'wechat') && xunhupayConfigured()) return 'xunhupay';
  return null;
}
// 前端据此只显示可用渠道按钮。
function channelAvailability() {
  const alipayAvailable = providerForChannel('alipay', 'pc') != null;
  const wechatNative = providerForChannel('wechat', 'pc') != null;
  const wechatH5 = providerForChannel('wechat', 'wap') != null;
  return {
    alipay: alipayAvailable,
    wechat: wechatNative || wechatH5,
    wechatNative,
    wechatH5,
    cardCn: providerForChannel('card_cn', 'pc') != null,
    cardGlobal: providerForChannel('card_global', 'pc') != null,
  };
}
const paymentConfigured = () =>
  alipay.alipayConfigured()
  || wechat.wechatConfigured()
  || xunhupayConfigured()
  || airwallex.airwallexChannelEnabled('card_cn')
  || airwallex.airwallexChannelEnabled('card_global');

function credsFor(channel: string): XhpCreds {
  if (channel === 'wechat' && XHP_WECHAT?.appid) return XHP_WECHAT;
  if (channel === 'alipay' && XHP_ALIPAY?.appid) return XHP_ALIPAY;
  return XHP_PRIMARY;
}
// 回调验签只使用对应 appid 的 secret；未知商户拒绝，不回落到其他商户。
function secretForAppid(appid: string | undefined): string {
  for (const cr of [XHP_PRIMARY, XHP_WECHAT, XHP_ALIPAY]) {
    if (cr?.appid && cr.appid === appid) return cr.secret;
  }
  return ''; // Unknown app IDs must never fall back to another merchant's secret.
}

const PLAN_SLUG_RE = /^[a-z0-9_]{1,40}$/;
const WCA_ID_RE = /^[0-9]{4}[A-Z]{4}[0-9]{2}$/;
const ACCOUNT_OWNER_KEY_RE = /^u([1-9]\d*)$/i;
const POSITIVE_INT_RE = /^[1-9]\d*$/;
const CONTACT_KINDS = new Set(['email', 'wechat', 'qq', 'phone', 'other']);
const PROFILE_INTRO_MAX_LENGTH = 1000;
const PROFILE_IMAGE_MAX_COUNT = 8;

function normalizeMemberKey(raw: string): string {
  const trimmed = raw.trim();
  return ACCOUNT_OWNER_KEY_RE.test(trimmed) ? trimmed.toLowerCase() : trimmed.toUpperCase();
}

// 我方单号:M + base36 时间 + 8 位随机,定长 ≤ 30,纯 ascii。
function genOutTradeNo(): string {
  return `M${Date.now().toString(36)}${randomUUID().replace(/-/g, '').slice(0, 8)}`;
}

// ── 类型(只列用到的列)──
interface PlanRow {
  slug: string;
  name_zh: string;
  name_en: string;
  period: string;
  period_count: number;
  price_cents: number;
  currency: string;
  perks: unknown;
  active?: boolean;
  sort?: number;
}
interface OrderRow {
  out_trade_no: string;
  wca_id: string;
  name: string;
  plan_slug: string;
  amount_cents: number;
  currency: string;
  provider: string;
  provider_txn: string | null;
  pay_channel: string | null;
  status: string;
  created_at: Date;
  paid_at: Date | null;
}
interface MembershipRow {
  wca_id: string;
  vip_number: string | number | null;
  name: string;
  avatar_url: string | null;
  plan_slug: string;
  started_at: Date;
  expires_at: Date | null;
  source: string;
  last_order_no: string | null;
  contact: string | null;
  contact_kind: string | null;
  store_renewal_contact?: string | null;
  store_renewal_contact_kind?: string | null;
  note: string | null;
  public_intro?: string | null;
  public_intro_image_ids?: unknown;
  show_in_member_list?: boolean;
}

function formatVipId(value: string | number): string {
  return `VIP${String(value).padStart(6, '0')}`;
}

function profileImageIds(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value.filter((id): id is number => Number.isSafeInteger(id) && id > 0).slice(0, PROFILE_IMAGE_MAX_COUNT);
}

function planToJson(p: PlanRow) {
  return {
    slug: p.slug,
    nameZh: p.name_zh,
    nameEn: p.name_en,
    period: p.period,
    periodCount: Number(p.period_count),
    priceCents: Number(p.price_cents),
    currency: p.currency,
    perks: Array.isArray(p.perks) ? p.perks : [],
    active: p.active !== false,
    sort: Number(p.sort ?? 0),
  };
}

function isActive(expiresAt: Date | null): boolean {
  return expiresAt == null || new Date(expiresAt).getTime() > Date.now();
}

function membershipToJson(m: MembershipRow) {
  const store = m.source === 'apple' || m.source === 'google';
  return {
    wcaId: m.wca_id,
    vipId: m.vip_number == null ? undefined : formatVipId(m.vip_number),
    name: m.name,
    avatarUrl: m.avatar_url ?? undefined,
    planSlug: m.plan_slug,
    startedAt: m.started_at,
    expiresAt: m.expires_at, // null = 永久
    lifetime: m.expires_at == null,
    active: isActive(m.expires_at),
    source: m.source,
    contact: (store ? m.store_renewal_contact : m.contact) ?? undefined,
    contactKind: (store ? m.store_renewal_contact_kind : m.contact_kind) ?? undefined,
    profileIntro: m.public_intro ?? undefined,
    profileImageIds: profileImageIds(m.public_intro_image_ids),
    showInMemberList: m.show_in_member_list !== false,
  };
}

const PERIOD_UNIT = MEMBERSHIP_PERIOD_UNITS;

// Legacy orders have no immutable merchant snapshot. Match their channel against the current
// configured merchant; merchant rotation must reconcile pending orders before switching credentials.
function paymentMerchant(provider: string, channel: string | null): string {
  if (provider === 'alipay') return process.env.ALIPAY_APP_ID || '';
  if (provider === 'wechat') return process.env.WECHAT_MCHID || '';
  if (provider === 'airwallex') return airwallex.airwallexAccountId();
  if (provider === 'xunhupay') return credsFor(channel || '').appid;
  return '';
}

// ─────────────────────────── 公开:套餐 ───────────────────────────
membershipRoutes.get('/membership/plans', async (c) => {
  c.header('Cache-Control', 'no-store');
  const rows = await query<PlanRow>(
    `SELECT slug, name_zh, name_en, period, period_count, price_cents, currency, perks, active, sort
       FROM membership_plans WHERE active = TRUE ORDER BY sort, price_cents`,
  );
  // Display the two renewal prices without activating either plan for checkout.
  const renewalRows = await query<PlanRow>(
    `SELECT slug, name_zh, name_en, period, period_count, price_cents, currency, perks, active, sort
       FROM membership_plans WHERE slug IN ('monthly_auto_renew', 'yearly_auto_renew', 'enterprise_monthly_auto_renew') ORDER BY sort, price_cents`,
  );
  const renewalAvailable = renewalReleased() && papayConfigured()
    && process.env.WECHAT_PAPAY_DEBIT_ENABLED === 'true' && process.env.WECHAT_PAPAY_SYNC_ENABLED === 'true';
  return c.json({ plans: rows.filter(row => !['enterprise_yearly', 'enterprise_yearly_auto_renew'].includes(row.slug) && !ADMIN_ONLY_PLAN_SLUGS.has(row.slug) && row.period !== 'lifetime' && Number(row.price_cents) > 0 && (!AUTO_RENEW_PLAN_SLUGS.has(row.slug) || (renewalAvailable && renewalPlanConfigured(row.slug)))).map(planToJson), renewalPlans: renewalRows.map(planToJson),
    payEnabled: paymentConfigured(), channels: channelAvailability() });
});

// ─────────────────────────── 公开:首页会员名单 ───────────────────────────
membershipRoutes.get('/membership/members', async (c) => {
  c.header('Cache-Control', 'no-store');
  const rootAdminIds = ADMIN_WCA_IDS.map((id) => id.toUpperCase());
  const rootAdminClause = rootAdminIds.length
    ? `OR UPPER(u.wca_id) IN (${rootAdminIds.map(() => '?').join(', ')})`
    : '';
  const rows = await query<Pick<MembershipRow, 'wca_id' | 'vip_number' | 'name' | 'avatar_url' | 'plan_slug'>>(
    `SELECT COALESCE(m.wca_id, u.wca_id) AS wca_id,
            m.vip_number,
            COALESCE(m.name, NULLIF(BTRIM(u.display_name), ''), u.wca_id) AS name,
            COALESCE(m.avatar_url, u.avatar_url) AS avatar_url,
            COALESCE(m.plan_slug, 'admin') AS plan_slug
       FROM effective_memberships m
       FULL JOIN app_users u ON UPPER(COALESCE(u.wca_id, 'u' || u.id::text)) = UPPER(m.wca_id)
      WHERE COALESCE(u.show_in_member_list, TRUE) = TRUE
        AND (
          (m.wca_id IS NOT NULL AND (m.expires_at IS NULL OR m.expires_at > NOW()))
          OR u.is_admin = TRUE
          ${rootAdminClause}
        )
       ORDER BY COALESCE(m.started_at, u.created_at) DESC`,
    rootAdminIds,
  );
  return c.json({ members: rows.map((member) => ({
    wcaId: member.wca_id,
    vipId: member.vip_number == null ? undefined : formatVipId(member.vip_number),
    name: member.name,
    avatarUrl: member.avatar_url ?? undefined,
    planSlug: member.plan_slug,
  })) });
});

// ─────────────────────────── 公开:会员个人介绍 ───────────────────────────
membershipRoutes.get('/membership/profile/:wcaId', async (c) => {
  const wcaId = c.req.param('wcaId').trim().toUpperCase();
  if (!WCA_ID_RE.test(wcaId)) return c.json({ error: 'invalid WCA ID' }, 400);

  const rows = await query<{
    public_intro: string | null;
    public_intro_image_ids: unknown;
    is_admin: boolean;
    active_member: boolean;
  }>(
    `SELECT u.public_intro,
            COALESCE((SELECT jsonb_agg(i.id ORDER BY ids.ord)
              FROM jsonb_array_elements_text(u.public_intro_image_ids) WITH ORDINALITY ids(id, ord)
              JOIN article_image i ON i.id = ids.id::bigint
              WHERE i.gallery_status = 'public'
                AND UPPER(i.owner_wca_id) = UPPER(COALESCE(u.wca_id, 'u' || u.id::text))), '[]'::jsonb) AS public_intro_image_ids,
            u.is_admin,
            EXISTS (
              SELECT 1 FROM effective_memberships m
               WHERE UPPER(m.wca_id) = UPPER(u.wca_id)
                 AND (m.expires_at IS NULL OR m.expires_at > NOW())
            ) AS active_member
       FROM app_users u
       WHERE UPPER(u.wca_id) = ?
         AND (
           NULLIF(BTRIM(u.public_intro), '') IS NOT NULL
           OR JSONB_ARRAY_LENGTH(u.public_intro_image_ids) > 0
        )
      LIMIT 1`,
    [wcaId],
  );
  c.header('Cache-Control', 'no-store');
  const profile = rows[0];
  const visible = profile && (profile.active_member || profile.is_admin || isAdminWcaId(wcaId));
  return c.json({ profile: visible ? {
    intro: profile.public_intro ?? '',
    imageIds: profileImageIds(profile.public_intro_image_ids),
  } : null });
});

// ─────────────────────────── 登录:本人状态 ───────────────────────────
membershipRoutes.get('/membership/me', async (c) => {
  c.header('Cache-Control', 'no-store');
  const user = await requireAuth(c);
  const rows = await query<MembershipRow>(
    `SELECT m.*, u.public_intro, u.public_intro_image_ids, u.show_in_member_list,
            u.store_renewal_contact, u.store_renewal_contact_kind
       FROM effective_memberships m
       LEFT JOIN app_users u ON UPPER(COALESCE(u.wca_id, 'u' || u.id::text)) = UPPER(m.wca_id)
      WHERE m.wca_id = ?`,
    [user.wcaId],
  );
  const membership = rows[0] ? membershipToJson(rows[0]) : null;
  let profile = membership ? {
    profileIntro: membership.profileIntro ?? null,
    profileImageIds: membership.profileImageIds,
    showInMemberList: membership.showInMemberList,
  } : null;
  if (!profile && user.isAdmin) {
    const profiles = await query<{
      public_intro: string | null;
      public_intro_image_ids: unknown;
      show_in_member_list: boolean;
    }>(
      `SELECT public_intro, public_intro_image_ids, show_in_member_list
         FROM app_users WHERE UPPER(wca_id) = ? LIMIT 1`,
      [user.wcaId.toUpperCase()],
    );
    if (profiles[0]) profile = {
      profileIntro: profiles[0].public_intro,
      profileImageIds: profileImageIds(profiles[0].public_intro_image_ids),
      showInMemberList: profiles[0].show_in_member_list,
    };
  }
  return c.json({
    membership,
    isMember: user.isAdmin || user.membershipPreview === true || !!membership?.active,
    canPurchaseEnterprise: await canPurchaseEnterpriseMembership(user.wcaId),
    profile,
  });
});

// 设置公开个人介绍；内容保留在账号资料中，过期期间公开端自动隐藏。
membershipRoutes.put('/membership/me/profile', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const user = await requireAuth(c);
  if (!user.isAdmin && !(await hasActiveMembership(user.wcaId))) {
    return c.json({ error: 'active membership required' }, 403);
  }
  const body = await c.req.json<{ intro?: string | null; imageIds?: unknown; showInMemberList?: unknown }>();
  if (body.intro != null && typeof body.intro !== 'string') return c.json({ error: 'invalid profile intro' }, 400);
  if (body.showInMemberList != null && typeof body.showInMemberList !== 'boolean') return c.json({ error: 'invalid member list visibility' }, 400);
  const intro = body.intro?.trim() ?? '';
  if (intro.length > PROFILE_INTRO_MAX_LENGTH) return c.json({ error: 'profile intro too long' }, 400);

  if (!Array.isArray(body.imageIds)
    || body.imageIds.length > PROFILE_IMAGE_MAX_COUNT
    || body.imageIds.some((id) => !Number.isSafeInteger(id) || Number(id) <= 0)
    || new Set(body.imageIds).size !== body.imageIds.length) {
    return c.json({ error: 'invalid profile images' }, 400);
  }
  const imageIds = body.imageIds as number[];
  if (imageIds.length > 0) {
    const placeholders = imageIds.map(() => '?').join(', ');
    const images = await query<{ id: number | string }>(
      `SELECT id FROM article_image WHERE owner_wca_id = ? AND id IN (${placeholders})`,
      [user.wcaId, ...imageIds],
    );
    if (images.length !== imageIds.length) return c.json({ error: 'profile image not owned' }, 400);
  }

  const rows = await withTransaction(async q => {
    // Lock the profile before replacing its image list; removed images lose approval.
    await q(`SELECT id FROM app_users WHERE UPPER(COALESCE(wca_id, 'u' || id::text)) = ? FOR UPDATE`, [user.wcaId.toUpperCase()]);
    await q(`UPDATE article_image i SET gallery_status = 'private', gallery_requested_at = NULL,
      gallery_reviewed_at = NULL, gallery_reviewed_by = NULL
      WHERE UPPER(i.owner_wca_id) = ? AND i.gallery_status IS NOT NULL
        AND NOT (i.id = ANY(?::bigint[]))
        AND EXISTS (SELECT 1 FROM app_users u WHERE UPPER(COALESCE(u.wca_id, 'u' || u.id::text)) = ?
          AND u.public_intro_image_ids @> jsonb_build_array(i.id))`, [user.wcaId.toUpperCase(), imageIds, user.wcaId.toUpperCase()]);
    // New attachments (including legacy uploads) always start private; reusing an ID
    // cannot revive a previous approval or a request racing with its removal.
    await q(`UPDATE article_image i SET gallery_status = 'private', gallery_requested_at = NULL,
      gallery_reviewed_at = NULL, gallery_reviewed_by = NULL
      WHERE i.owner_wca_id = ? AND i.id = ANY(?::bigint[])
        AND (i.gallery_status IS NULL OR NOT EXISTS (SELECT 1 FROM app_users u
          WHERE UPPER(COALESCE(u.wca_id, 'u' || u.id::text)) = ?
            AND u.public_intro_image_ids @> jsonb_build_array(i.id)))`, [user.wcaId, imageIds, user.wcaId.toUpperCase()]);
    return q<{ public_intro: string | null; public_intro_image_ids: unknown; show_in_member_list: boolean }>(
      `UPDATE app_users u
         SET public_intro = ?, public_intro_image_ids = ?::jsonb,
              show_in_member_list = COALESCE(?::boolean, u.show_in_member_list)
         WHERE UPPER(COALESCE(u.wca_id, 'u' || u.id::text)) = ?
        RETURNING public_intro, public_intro_image_ids, show_in_member_list`,
      [intro || null, imageIds, body.showInMemberList ?? null, user.wcaId.toUpperCase()],
    );
  });
  if (!rows.length) return c.json({ error: 'active membership required' }, 403);
  return c.json({
    profileIntro: rows[0].public_intro,
    profileImageIds: profileImageIds(rows[0].public_intro_image_ids),
    showInMemberList: rows[0].show_in_member_list,
  });
});

// 设置续费/找回联系方式(仅已有会员可设)。
membershipRoutes.put('/membership/me/contact', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const user = await requireAuth(c);
  const b = await c.req.json<{ contact?: string | null; contactKind?: string | null; note?: string | null }>();

  const contact = b.contact != null && b.contact !== '' ? String(b.contact).trim().slice(0, 200) : null;
  let kind: string | null = null;
  if (b.contactKind != null && b.contactKind !== '') {
    kind = String(b.contactKind).trim().toLowerCase();
    if (!CONTACT_KINDS.has(kind)) return c.json({ error: 'invalid contactKind' }, 400);
  }
  const note = b.note != null && b.note !== '' ? String(b.note).slice(0, 500) : null;

  const rows = await query<MembershipRow>(
    // Save against the same effective grant as GET /me. A store subscription
    // can outlast a web purchase, or exist without any web purchase at all.
    `WITH member AS (
       SELECT m.*, u.id AS uid, u.public_intro, u.public_intro_image_ids, u.show_in_member_list
         FROM effective_memberships m
         JOIN app_users u ON UPPER(COALESCE(u.wca_id, 'u' || u.id::text)) = UPPER(m.wca_id)
        WHERE m.wca_id = ? AND (m.expires_at IS NULL OR m.expires_at > NOW())
     ), website AS (
       UPDATE memberships w SET contact = ?, contact_kind = ?, note = ?
         FROM member m
        WHERE w.wca_id = m.wca_id AND m.source NOT IN ('apple', 'google')
        RETURNING w.wca_id
     ), store AS (
       UPDATE app_users u SET store_renewal_contact = ?, store_renewal_contact_kind = ?
         FROM member m
        WHERE u.id = m.uid AND m.source IN ('apple', 'google')
        RETURNING u.id
     )
     SELECT * FROM member WHERE EXISTS (SELECT FROM website) OR EXISTS (SELECT FROM store)`,
    [user.wcaId, contact, kind, note, contact, kind],
  );
  if (!rows.length) return c.json({ error: 'no membership' }, 404);
  return c.json({ membership: { ...membershipToJson(rows[0]), contact: contact ?? undefined, contactKind: kind ?? undefined } });
});

// ─────────────────────────── 登录:下单 ───────────────────────────
membershipRoutes.post('/membership/orders', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c));
  const user = await requireAuth(c);
  const b = await c.req.json<{ plan?: string; channel?: string; clientType?: string; language?: string; checkoutContext?: string }>();

  const planSlug = String(b.plan || '');
  if (['enterprise_yearly', 'enterprise_yearly_auto_renew'].includes(planSlug)) return c.json({ error: 'plan no longer available' }, 400);
  if (ADMIN_ONLY_PLAN_SLUGS.has(planSlug)) return c.json({ error: 'plan is only granted by administrators' }, 400);
  if (!PLAN_SLUG_RE.test(planSlug)) return c.json({ error: 'invalid plan' }, 400);
  if (planSlug.startsWith('enterprise_') && !await canPurchaseEnterpriseMembership(user.wcaId)) {
    return c.json({ error: 'verified enterprise management access required' }, 403);
  }
  if (AUTO_RENEW_PLAN_SLUGS.has(planSlug)) {
    return c.json({ error: 'automatic renewal is not available' }, 503);
  }
  const plans = await query<PlanRow>('SELECT * FROM membership_plans WHERE slug = ? AND active = TRUE', [planSlug]);
  if (!plans.length) return c.json({ error: 'unknown plan' }, 400);
  const plan = plans[0];
  if (plan.period === 'lifetime' || Number(plan.price_cents) <= 0) {
    return c.json({ error: 'plan is only granted by administrators' }, 400);
  }

  // 永久会员重复购买无意义。
  const cur = await query<MembershipRow>('SELECT * FROM memberships WHERE wca_id = ?', [user.wcaId]);
  if (cur.length && cur[0].expires_at == null) {
    return c.json({ error: 'already lifetime member' }, 409);
  }

  const rawChannel = String(b.channel || '');
  if (!PAY_CHANNELS.has(rawChannel as PayChannel)) return c.json({ error: 'invalid channel' }, 400);
  const channel = rawChannel as PayChannel;
  const clientType: 'pc' | 'wap' = b.clientType === 'wap' ? 'wap' : 'pc';
  const language: 'zh' | 'en' = b.language === 'zh' ? 'zh' : 'en';
  const provider = providerForChannel(channel, clientType);
  const directApp = b.checkoutContext === 'android-direct';
  // Direct Android uses only the official mobile website cashiers, not card SDKs or QR fallbacks.
  if (directApp && (clientType !== 'wap' || !['alipay', 'wechat'].includes(channel) || provider !== channel)) {
    return c.json({ error: 'official mobile checkout is unavailable' }, 400);
  }
  if (!provider) {
    // 该渠道未配置(官方/虎皮椒都没开):不下单,提示走打赏 + 联系站长手动开通。
    return c.json({ error: 'payment not configured', payEnabled: false }, 503);
  }

  const outTradeNo = genOutTradeNo();
  await query(
    `INSERT INTO membership_orders (out_trade_no, wca_id, name, plan_slug, amount_cents, currency, provider, pay_channel, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
    [outTradeNo, user.wcaId, user.name, plan.slug, plan.price_cents, plan.currency, provider, channel],
  );

  try {
    const pay = await createPaymentOrder({ provider, channel, clientType, language, directApp, outTradeNo, plan, ip: getIp(c) });
    if (pay.hostedCheckout?.intentId) {
      await query(
        `UPDATE membership_orders SET provider_txn = ? WHERE out_trade_no = ? AND status = 'pending'`,
        [pay.hostedCheckout.intentId, outTradeNo],
      );
    }
    return c.json({ outTradeNo, channel, provider, ...pay });
  } catch (e) {
    await query(`UPDATE membership_orders SET status = 'failed' WHERE out_trade_no = ?`, [outTradeNo]);
    console.error(`[membership] create order (${provider}/${channel}) failed:`, e);
    return c.json({ error: 'failed to create payment order' }, 502);
  }
});

interface HostedCardCheckout {
  provider: 'airwallex';
  env: airwallex.AirwallexEnvironment;
  intentId: string;
  clientSecret: string;
  currency: string;
  successUrl: string;
  countryCode?: string;
  allowedCardNetworks: airwallex.AirwallexCardNetwork[];
}

// 按 provider 派发下单。返回 { url?, qrcode?, hostedCheckout? }:
//   - 支付宝官方:收银台 GET url(PC 新窗口打开 + 轮询,移动端直接跳转);
//   - 微信官方:PC 走 Native(code_url → 服务端生成二维码 PNG data-url),移动端走 H5(h5_url);
//   - 虎皮椒:收银台 url + 二维码图 url;
//   - Airwallex:只返回短期 PaymentIntent client secret,由前端 SDK 跳托管收银台。
async function createPaymentOrder(opts: {
  provider: Provider;
  channel: PayChannel;
  clientType: 'pc' | 'wap';
  language: 'zh' | 'en';
  directApp?: boolean;
  outTradeNo: string;
  plan: PlanRow;
  ip: string;
}): Promise<{ url?: string; qrcode?: string; hostedCheckout?: HostedCardCheckout }> {
  const title = `CubeRoot ${opts.plan.name_zh}`;
  const notifyBase = `${PUBLIC_API_ORIGIN}/v1/membership/notify`;
  const membershipPath = opts.language === 'zh' ? '/zh/membership' : '/membership';
  const returnUrl = opts.directApp ? `${SITE_ORIGIN}${membershipPath}/checkout?returned=1`
    : `${SITE_ORIGIN}${membershipPath}?paid=${opts.outTradeNo}`;

  if (opts.provider === 'alipay') {
    const url = alipay.createAlipayCheckoutUrl({
      outTradeNo: opts.outTradeNo,
      amountCents: opts.plan.price_cents,
      subject: title,
      clientType: opts.clientType,
      notifyUrl: `${notifyBase}/alipay`,
      returnUrl,
    });
    return { url };
  }

  if (opts.provider === 'wechat') {
    if (opts.clientType === 'wap') {
      const url = await wechat.createWechatH5({
        outTradeNo: opts.outTradeNo, amountCents: opts.plan.price_cents,
        description: title, notifyUrl: `${notifyBase}/wechat`, payerClientIp: opts.ip,
      });
      if (opts.directApp) {
        const checkout = new URL(url);
        checkout.searchParams.set('redirect_url', returnUrl);
        return { url: checkout.href };
      }
      return { url };
    }
    const codeUrl = await wechat.createWechatNative({
      outTradeNo: opts.outTradeNo, amountCents: opts.plan.price_cents,
      description: title, notifyUrl: `${notifyBase}/wechat`,
    });
    const qrcode = await QRCode.toDataURL(codeUrl, { margin: 1, width: 240 });
    return { qrcode };
  }

  if (opts.provider === 'airwallex') {
    if (opts.channel !== 'card_cn' && opts.channel !== 'card_global') {
      throw new Error('Airwallex requires a card channel');
    }
    const env = airwallex.airwallexEnvironment();
    if (!env) throw new Error('Airwallex environment is invalid');
    const intent = await airwallex.createAirwallexPaymentIntent({
      outTradeNo: opts.outTradeNo,
      amountCents: opts.plan.price_cents,
      currency: opts.plan.currency,
      returnUrl,
      channel: opts.channel,
    });
    return {
      hostedCheckout: {
        provider: 'airwallex',
        env,
        intentId: intent.id,
        clientSecret: intent.client_secret,
        currency: intent.currency,
        successUrl: returnUrl,
        countryCode: opts.channel === 'card_cn' ? 'CN' : undefined,
        allowedCardNetworks: airwallex.allowedCardNetworks(opts.channel),
      },
    };
  }

  if (opts.channel !== 'alipay' && opts.channel !== 'wechat') {
    throw new Error('Xunhupay requires Alipay or WeChat Pay');
  }
  return createXunhupayOrder({ outTradeNo: opts.outTradeNo, amountCents: opts.plan.price_cents, title, channel: opts.channel });
}

// 查单(本人):前端轮询;仍 pending 且商户已配置时主动向对应 provider 查一次补偿。
membershipRoutes.get('/membership/orders/:no', async (c) => {
  c.header('Cache-Control', 'no-store');
  const user = await requireAuth(c);
  const no = c.req.param('no');
  const rows = await query<OrderRow>('SELECT * FROM membership_orders WHERE out_trade_no = ?', [no]);
  if (!rows.length || rows[0].wca_id !== user.wcaId) return c.json({ error: 'not found' }, 404);
  let order = rows[0];

  if (order.status === 'pending' && order.pay_channel !== 'wechat_papay' && paymentConfigured()) {
    try {
      const remote = order.provider === 'alipay'
        ? await alipay.queryAlipayTrade(no)
        : order.provider === 'wechat'
          ? await wechat.queryWechatOrder(no)
          : order.provider === 'airwallex' && order.provider_txn
            ? airwallexResult(await airwallex.retrieveAirwallexPaymentIntent(order.provider_txn), order)
            : null; // Xunhupay query responses are not authenticated; only signed callbacks may settle them.
      if (remote?.paid) {
        await settlePaidOrder(order.provider as MembershipProvider, remote.raw, paymentMerchant(order.provider, order.pay_channel));
        const fresh = await query<OrderRow>('SELECT * FROM membership_orders WHERE out_trade_no = ?', [no]);
        if (fresh.length) order = fresh[0];
      }
    } catch (e) {
      console.error('[membership] active query failed:', e);
    }
  }
  return c.json({ status: order.status, planSlug: order.plan_slug, payChannel: order.pay_channel });
});

// ─────────────────────────── 公开 webhook:xunhupay 异步回调 ───────────────────────────
membershipRoutes.post('/membership/notify/xunhupay', async (c) => {
  c.header('Cache-Control', 'no-store');
  const params = await readNotifyParams(c);

  // 未配置商户 → 一律拒绝入账(防止空 secret 下被伪造请求白嫖会员)。
  if (!xunhupayConfigured()) {
    console.error('[membership] xunhupay notify received but not configured — rejecting');
    return c.text('fail');
  }
  const notifySecret = secretForAppid(params.appid ? String(params.appid) : undefined);
  if (!notifySecret || !verifyXunhupaySign(params, notifySecret, md5)) {
    console.error('[membership] xunhupay notify bad signature');
    return c.text('fail');
  }

  const outTradeNo = String(params.trade_order_id || '');
  const paid = String(params.status || '').toUpperCase() === 'OD';
  if (!outTradeNo) return c.text('fail');

  if (paid) {
    await settlePaidOrder('xunhupay', params, String(params.appid || ''));
  }
  // xunhupay 要求回 success 字面量,否则最多重试 6 次。
  return c.text('success');
});

// ─────────────── 公开 webhook:官方支付宝异步通知(form-encoded;RSA2 验签)───────────────
membershipRoutes.post('/membership/notify/alipay', async (c) => {
  c.header('Cache-Control', 'no-store');
  const params = await readNotifyParams(c);

  if (!alipay.alipayConfigured()) {
    console.error('[membership] alipay notify received but not configured — rejecting');
    return c.text('fail');
  }
  if (!alipay.verifyAlipayNotify(params)) {
    console.error('[membership] alipay notify bad signature');
    return c.text('fail');
  }

  const outTradeNo = String(params.out_trade_no || '');
  const status = String(params.trade_status || '').toUpperCase();
  const paid = status === 'TRADE_SUCCESS' || status === 'TRADE_FINISHED';
  if (!outTradeNo) return c.text('fail');

  if (paid) {
    await settlePaidOrder('alipay', params, paymentMerchant('alipay', 'alipay'));
  }
  // 支付宝要求回字面量 success,否则按策略重试。
  return c.text('success');
});

// ─────────────── 公开 webhook:官方微信支付 APIv3 回调(JSON;GCM 解密入账)───────────────
membershipRoutes.post('/membership/notify/wechat', async (c) => {
  c.header('Cache-Control', 'no-store');
  const rawBody = await c.req.text();

  if (!wechat.wechatConfigured()) {
    console.error('[membership] wechat notify received but not configured — rejecting');
    return c.json({ code: 'FAIL', message: 'not configured' }, 500);
  }
  const result = wechat.handleWechatCallback(rawBody, {
    serial: c.req.header('Wechatpay-Serial'),
    timestamp: c.req.header('Wechatpay-Timestamp'),
    nonce: c.req.header('Wechatpay-Nonce'),
    signature: c.req.header('Wechatpay-Signature'),
  });
  if (!result.ok) {
    console.error('[membership] wechat callback verify/decrypt failed');
    return c.json({ code: 'FAIL', message: 'verify failed' }, 401);
  }
  if (result.paid && result.outTradeNo) {
    await settlePaidOrder('wechat', result.raw, paymentMerchant('wechat', 'wechat'));
  }
  // 微信要求 2xx + {code:'SUCCESS'},否则会重试。
  return c.json({ code: 'SUCCESS' });
});

// ─────────────── 公开 webhook:Airwallex 托管银行卡支付(HMAC-SHA256)───────────────
membershipRoutes.post('/membership/notify/airwallex', async (c) => {
  c.header('Cache-Control', 'no-store');
  const rawBody = await c.req.text();
  const timestamp = c.req.header('x-timestamp') || '';
  const signature = c.req.header('x-signature') || '';

  if (!airwallex.verifyAirwallexWebhook(rawBody, timestamp, signature)) {
    console.error('[membership] airwallex webhook bad signature or stale timestamp');
    return c.json({ error: 'invalid signature' }, 401);
  }

  let event: airwallex.AirwallexWebhookEvent;
  try {
    event = JSON.parse(rawBody) as airwallex.AirwallexWebhookEvent;
  } catch {
    return c.json({ error: 'invalid JSON' }, 400);
  }
  if (event.account_id !== airwallex.airwallexAccountId()) {
    console.error('[membership] airwallex webhook account mismatch');
    return c.json({ error: 'account mismatch' }, 401);
  }
  if (event.name !== 'payment_intent.succeeded') return c.json({ ok: true });

  const intent = event.data?.object;
  if (!intent?.id || !intent.merchant_order_id) return c.json({ error: 'missing PaymentIntent' }, 400);
  if (!intent.merchant_order_id.startsWith('M')) return c.json({ ok: true });
  const rows = await query<OrderRow>(
    'SELECT * FROM membership_orders WHERE out_trade_no = ?',
    [intent.merchant_order_id],
  );
  const order = rows[0];
  if (!order) return c.json({ ok: true });
  if (order.provider !== 'airwallex' || !airwallexPaymentMatchesOrder(intent, order)) {
    console.error('[membership] airwallex webhook order mismatch');
    return c.json({ error: 'order mismatch' }, 409);
  }

  await settlePaidOrder('airwallex', airwallex.sanitizeAirwallexWebhook(event), airwallex.airwallexAccountId());
  return c.json({ ok: true });
});

function airwallexPaymentMatchesOrder(intent: airwallex.AirwallexPaymentIntent, order: OrderRow): boolean {
  if (
    typeof intent.status !== 'string'
    || typeof intent.merchant_order_id !== 'string'
    || typeof intent.currency !== 'string'
  ) return false;
  const amountCents = Math.round(Number(intent.amount) * 100);
  return intent.status.toUpperCase() === 'SUCCEEDED'
    && intent.merchant_order_id === order.out_trade_no
    && Number.isFinite(amountCents)
    && amountCents === Number(order.amount_cents)
    && intent.currency.toUpperCase() === order.currency.toUpperCase();
}

function airwallexResult(
  intent: airwallex.AirwallexPaymentIntent,
  order: OrderRow,
): { paid: boolean; txn?: string; raw: unknown } {
  return {
    paid: airwallexPaymentMatchesOrder(intent, order),
    txn: intent.id,
    raw: airwallex.sanitizeAirwallexWebhook({ name: 'active_query', account_id: airwallex.airwallexAccountId(), data: { object: intent } }),
  };
}

/** Verified provider evidence is matched and fulfilled in one transaction. */
async function settlePaidOrder(provider: MembershipProvider, raw: unknown, merchantId: string): Promise<void> {
  await settleMembershipPayment(membershipPaymentEvidence(provider, raw, merchantId), paymentMerchant);
}

// ─────────────────────────── admin ───────────────────────────
membershipRoutes.get('/membership/admin/renewal-readiness', async (c) => {
  c.header('Cache-Control', 'no-store');
  await requireAdmin(c);
  checkRateLimit(getIp(c), { bucket: 'membership-renewal-readiness', max: 20 });
  return c.json(renewalServerReadiness(process.env));
});

// 手动开通/续期(给已打赏用户、永久免费赠送或未配置商户时用；支持 WCA ID 或 CubeRoot ID)。
membershipRoutes.post('/membership/admin/grant', async (c) => {
  c.header('Cache-Control', 'no-store');
  await requireAdmin(c);
  const b = await c.req.json<{ wcaId?: string; userId?: number | string; plan?: string; name?: string; avatarUrl?: string | null }>();

  interface GrantTargetAccount { id: number | string; wca_id: string | null; display_name: string; avatar_url: string | null; }
  let wcaId = '';
  let resolvedAccount: GrantTargetAccount | null = null;
  const rawUserId = b.userId == null ? '' : String(b.userId).trim();
  if (rawUserId !== '') {
    if (!POSITIVE_INT_RE.test(rawUserId)) return c.json({ error: 'invalid userId' }, 400);
    const uid = Number(rawUserId);
    if (!Number.isSafeInteger(uid) || uid <= 0) return c.json({ error: 'invalid userId' }, 400);
    const accounts = await query<GrantTargetAccount>(
      'SELECT id, wca_id, display_name, avatar_url FROM app_users WHERE id = ? AND merged_into_user_id IS NULL LIMIT 1',
      [uid],
    );
    if (!accounts.length) return c.json({ error: 'user not found' }, 404);
    resolvedAccount = accounts[0];
    wcaId = resolvedAccount.wca_id || `u${resolvedAccount.id}`;
  } else {
    const rawKey = String(b.wcaId || '').trim();
    const accountMatch = ACCOUNT_OWNER_KEY_RE.exec(rawKey);
    if (accountMatch) {
      const uid = Number(accountMatch[1]);
      if (!Number.isSafeInteger(uid) || uid <= 0) return c.json({ error: 'invalid userId' }, 400);
      const accounts = await query<GrantTargetAccount>(
        'SELECT id, wca_id, display_name, avatar_url FROM app_users WHERE id = ? AND merged_into_user_id IS NULL LIMIT 1',
        [uid],
      );
      if (!accounts.length) return c.json({ error: 'user not found' }, 404);
      resolvedAccount = accounts[0];
      wcaId = resolvedAccount.wca_id || `u${resolvedAccount.id}`;
    } else {
      const upper = rawKey.toUpperCase();
      if (!WCA_ID_RE.test(upper)) return c.json({ error: 'invalid WCA ID' }, 400);
      wcaId = upper;
      const accounts = await query<GrantTargetAccount>(
        'SELECT id, wca_id, display_name, avatar_url FROM app_users WHERE UPPER(wca_id) = ? AND merged_into_user_id IS NULL LIMIT 1',
        [wcaId],
      );
      resolvedAccount = accounts[0] ?? null;
    }
  }

  const planSlug = String(b.plan || '');
  if (['enterprise_yearly', 'enterprise_yearly_auto_renew'].includes(planSlug)) return c.json({ error: 'plan no longer available' }, 400);
  if (!PLAN_SLUG_RE.test(planSlug)) return c.json({ error: 'invalid plan' }, 400);
  if (AUTO_RENEW_PLAN_SLUGS.has(planSlug)) return c.json({ error: 'automatic renewal is not available' }, 400);
  const plans = await query<PlanRow>('SELECT * FROM membership_plans WHERE slug = ?', [planSlug]);
  if (!plans.length) return c.json({ error: 'unknown plan' }, 400);

  const name = (b.name && b.name.trim()) || resolvedAccount?.display_name?.trim() || wcaId;
  const avatarUrl = b.avatarUrl !== undefined ? b.avatarUrl : (resolvedAccount?.avatar_url ?? null);
  const orderNo = genOutTradeNo();
  const m = await withTransaction(async (run) => {
    await run(
      `INSERT INTO membership_orders (out_trade_no, wca_id, name, plan_slug, amount_cents, currency, provider, status, paid_at)
       VALUES (?, ?, ?, ?, 0, 'CNY', 'manual', 'paid', NOW())`,
      [orderNo, wcaId, name, planSlug],
    );
    return grantMembershipInTransaction<MembershipRow>(run, {
      wcaId, name, avatarUrl, plan: plans[0], source: 'manual', orderNo,
    });
  });
  const grantedPlan = plans[0];
  const isLifetimeGrant = grantedPlan.period === 'lifetime';
  await notify({
    recipients: [wcaId],
    kind: 'membership_granted',
    actorKey: '',
    actorName: 'CubeRoot',
    title: isLifetimeGrant
      ? '你已获赠 Pro 个人永久会员（永久免费）'
      : `你的 ${grantedPlan.name_zh} 已开通`,
    excerpt: isLifetimeGrant
      ? '你的账号已开通 CubeRoot Pro 个人永久会员，永久免费享受全部个人版 Pro 权益，无需付费或续费。点击查看你的永久会员状态与权益。'
      : `你的账号已开通 ${grantedPlan.name_zh}（${grantedPlan.name_en}），点击查看会员有效期与权益。`,
    link: '/membership',
    dedupeKey: `membership:grant:${orderNo}`,
  }).catch((error) => {
    console.warn(`[membership] grant notification for ${wcaId} failed:`, error instanceof Error ? error.message : String(error));
  });
  return c.json({ membership: membershipToJson(m) });
});

// 会员 + 最近订单(简单分页)+ 全部套餐(含隐藏项,供管理员恢复显示)。
membershipRoutes.get('/membership/admin/list', async (c) => {
  c.header('Cache-Control', 'no-store');
  await requireAdmin(c);
  const members = await query<MembershipRow & {
    user_id: number | string | null;
    payment: {
      provider: string; payChannel: string | null; paidAt: string | null;
      amountCents: number; currency: string;
    } | null;
  }>(`
    SELECT m.*, u.id AS user_id, CASE WHEN o.out_trade_no IS NULL THEN NULL ELSE json_build_object(
      'provider', o.provider, 'payChannel', o.pay_channel, 'paidAt', o.paid_at,
      'amountCents', o.amount_cents, 'currency', o.currency
    ) END AS payment
    FROM memberships m
    LEFT JOIN app_users u ON UPPER(COALESCE(u.wca_id, 'u' || u.id::text)) = UPPER(m.wca_id)
      AND u.merged_into_user_id IS NULL
    LEFT JOIN membership_orders o ON o.out_trade_no = m.last_order_no
      AND o.wca_id = m.wca_id AND o.status = 'paid'
    ORDER BY m.started_at DESC LIMIT 500
  `);
  const orders = await query<OrderRow>(
    'SELECT out_trade_no, wca_id, name, plan_slug, amount_cents, provider, pay_channel, status, created_at, paid_at FROM membership_orders ORDER BY created_at DESC LIMIT 200',
  );
  const plans = await query<PlanRow>('SELECT * FROM membership_plans ORDER BY sort, price_cents');
  return c.json({
    members: members.map(member => ({
      ...membershipToJson(member),
      userId: member.user_id == null ? undefined : Number(member.user_id),
      payment: member.payment,
    })),
    plans: plans.map(planToJson),
    orders: orders.map((o) => ({
      outTradeNo: o.out_trade_no, wcaId: o.wca_id, name: o.name, planSlug: o.plan_slug,
      amountCents: Number(o.amount_cents), provider: o.provider, payChannel: o.pay_channel,
      status: o.status, createdAt: o.created_at, paidAt: o.paid_at,
    })),
  });
});

// 撤销只结束权益，保留记录和 VIP ID，再次开通时继续沿用。
membershipRoutes.delete('/membership/admin/member/:wcaId', async (c) => {
  c.header('Cache-Control', 'no-store');
  await requireAdmin(c);
  const wcaId = normalizeMemberKey(String(c.req.param('wcaId')));
  const revoked = await query<{ wca_id: string }>('UPDATE memberships SET expires_at = NOW() WHERE wca_id = ? RETURNING wca_id', [wcaId]);
  if (!revoked.length) return c.json({ error: 'not found' }, 404);
  return c.json({ ok: true });
});

// 改套餐(价格 / 启用 / 文案 / perks / 排序)。只更新传入字段。
membershipRoutes.put('/membership/admin/plans/:slug', async (c) => {
  c.header('Cache-Control', 'no-store');
  await requireAdmin(c);
  const slug = String(c.req.param('slug'));
  if (!PLAN_SLUG_RE.test(slug)) return c.json({ error: 'invalid slug' }, 400);
  const b = await c.req.json<{
    nameZh?: string; nameEn?: string; priceCents?: number; active?: boolean;
    sort?: number; perks?: unknown[]; period?: string; periodCount?: number;
  }>();

  const sets: string[] = [];
  const vals: unknown[] = [];
  const add = (col: string, v: unknown) => { sets.push(`${col} = ?`); vals.push(v); };
  if (b.nameZh != null) add('name_zh', String(b.nameZh).slice(0, 80));
  if (b.nameEn != null) add('name_en', String(b.nameEn).slice(0, 80));
  if (b.priceCents != null) {
    const n = Math.round(Number(b.priceCents));
    if (!Number.isFinite(n) || n < 0 || n > 100_000_00) return c.json({ error: 'invalid priceCents' }, 400);
    if (ADMIN_ONLY_PLAN_SLUGS.has(slug) && n !== 0) return c.json({ error: 'lifetime plan must remain free' }, 400);
    add('price_cents', n);
  }
  if (b.active != null) {
    if (b.active && ['enterprise_yearly', 'enterprise_yearly_auto_renew'].includes(slug)) return c.json({ error: 'plan no longer available' }, 400);
    if (b.active && ADMIN_ONLY_PLAN_SLUGS.has(slug)) return c.json({ error: 'lifetime plan is complimentary and cannot be publicly sold' }, 400);
    if (typeof b.active !== 'boolean') return c.json({ error: 'invalid active' }, 400);
    // Merchant approval and the explicit release switch are independent from plan visibility.
    if (b.active && AUTO_RENEW_PLAN_SLUGS.has(slug) && (!renewalPlanConfigured(slug) || !renewalReleased() || !papayConfigured()
      || process.env.WECHAT_PAPAY_DEBIT_ENABLED !== 'true' || process.env.WECHAT_PAPAY_SYNC_ENABLED !== 'true')) {
      return c.json({ error: 'automatic renewal is not available' }, 503);
    }
    add('active', b.active);
  }
  if (b.sort != null) add('sort', Math.round(Number(b.sort)) || 0);
  if (b.perks != null) add('perks', JSON.stringify(Array.isArray(b.perks) ? b.perks : []));
  if (b.period != null) {
    if (b.period !== 'lifetime' && !Object.hasOwn(PERIOD_UNIT, b.period)) return c.json({ error: 'invalid period' }, 400);
    add('period', b.period);
  }
  if (b.periodCount != null) add('period_count', Math.max(1, Math.round(Number(b.periodCount)) || 1));
  if (!sets.length) return c.json({ error: 'nothing to update' }, 400);

  vals.push(slug);
  const rows = await query<PlanRow>(
    `UPDATE membership_plans SET ${sets.join(', ')} WHERE slug = ? RETURNING *`,
    vals,
  );
  if (!rows.length) return c.json({ error: 'not found' }, 404);
  return c.json(planToJson(rows[0]));
});

// ───────────────────── 虎皮椒(xunhupay)provider ─────────────────────
// NOTE: 请求/响应字段名以官方文档为准(docs/product/payments/MEMBERSHIP.md 记录核对来源)。
//   total_fee 为「元」字符串(两位小数);time 为 unix 秒;notify_url 必须公网可达。
//   响应里取收银台 url 与二维码图 url_qrcode;notify 验签后回字面量 'success'。

function centsToYuan(cents: number): string {
  return (cents / 100).toFixed(2);
}

// xunhupay 用 `type=WAP` 走手机站收银台,缺省走 PC 扫码;支付宝/微信由商户在平台侧或 appid 区分。
// 这里下单时不强绑渠道(收银台让用户选),channel 仅作我方记录;若后续用分渠道 appid 再扩展。
async function postForm(url: string, params: SignParams): Promise<Record<string, unknown>> {
  const form = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) form.set(k, String(v));
  }
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`xunhupay HTTP ${res.status}`);
  return (await res.json()) as Record<string, unknown>;
}

async function createXunhupayOrder(opts: {
  outTradeNo: string;
  amountCents: number;
  title: string;
  channel: string;
}): Promise<{ url?: string; qrcode?: string }> {
  const creds = credsFor(opts.channel);
  const params: SignParams = {
    version: '1.1',
    appid: creds.appid,
    trade_order_id: opts.outTradeNo,
    total_fee: centsToYuan(opts.amountCents), // 元(yuan)字符串,非分
    title: opts.title,                        // ≤42 汉字,禁 % / emoji
    time: Math.floor(Date.now() / 1000),      // unix 秒
    notify_url: `${PUBLIC_API_ORIGIN}/v1/membership/notify/xunhupay`,
    return_url: `${SITE_ORIGIN}/membership?paid=${opts.outTradeNo}`,
    nonce_str: randomUUID().replace(/-/g, ''),
    plugins: 'cuberoot',
  };
  params.hash = signXunhupay(params, creds.secret, md5);

  const data = await postForm(XHP_GATEWAY, params);
  const errcode = Number(data.errcode);
  if (Number.isFinite(errcode) && errcode !== 0) {
    throw new Error(`xunhupay errcode ${errcode}: ${String(data.errmsg ?? '')}`);
  }
  // 响应本身带 hash 签名;TLS 已护传输,这里不硬校验(留意签名串尾 & 的版本歧义),仅取字段。
  return {
    url: typeof data.url === 'string' ? data.url : undefined,            // 手机端跳转(自动判微信/H5)
    qrcode: typeof data.url_qrcode === 'string' ? data.url_qrcode : undefined, // PC 扫码(5 分钟有效)
  };
}

// notify 体:xunhupay 走表单(application/x-www-form-urlencoded);兜底再并入 query。
async function readNotifyParams(c: Context): Promise<SignParams & { hash?: string }> {
  const out: Record<string, string> = {};
  try {
    const body = await c.req.parseBody();
    for (const [k, v] of Object.entries(body)) {
      if (typeof v === 'string') out[k] = v;
    }
  } catch {
    // 非表单 → 尝试 JSON。
    try {
      const j = (await c.req.json()) as Record<string, unknown>;
      for (const [k, v] of Object.entries(j)) out[k] = String(v);
    } catch { /* ignore */ }
  }
  const url = new URL(c.req.url);
  url.searchParams.forEach((v, k) => { if (!(k in out)) out[k] = v; });
  return out;
}
