'use client';

/**
 * 会员管理面板(仅 admin 可见)。
 *  - 手动开通:搜 WCA 选手 → 选套餐 → 开通(给已打赏用户 / 在线支付未开通时用)。
 *  - 会员名单与撤销操作位于 /admin/users。
 *  - 套餐:改价格(元)/ 启用,免动 migration。
 */
import MoreToggle from '@/components/MoreToggle';
import { InfoTooltip } from '@/components/InfoTooltip/InfoTooltip';
import { useEffect, useMemo, useState } from 'react';
import { Plus, Check } from '@app-foundation/icons/lucide';
import { tr } from '@/i18n/tr';
import { WcaPersonPicker } from '@/components/WcaPersonPicker';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import BoolToggle from '@/components/BoolToggle';
import AppLink from '@/components/AppLink';
import { fetchAdminUser, type SessionUser } from '@/lib/account-api';
import { displayCuberName } from '@/lib/cuber-name-display';
import { fetchPersonCard, type WcaPersonLite } from '@/lib/wca-api';
import {
  adminGrant, adminUpdatePlan, adminRenewalReadiness,
  isAutoRenewPlanSlug, isLifetimePlan,
  type MembershipPlan,
  type RenewalReadiness,
} from '@/lib/membership-api';

const subscriptionPath = '/membership/subscription';

interface Props {
  plans: MembershipPlan[];
  isZh: boolean;
  onPlanUpdated: (plan: MembershipPlan) => void;
  onGranted: () => void;
  onViewRenewal: (plan: MembershipPlan) => void;
}

export default function AdminPanel({ plans, isZh, onPlanUpdated, onGranted, onViewRenewal }: Props) {
  const grantablePlans = useMemo(
    () => plans.filter((plan) => (plan.active !== false || isLifetimePlan(plan)) && !isAutoRenewPlanSlug(plan.slug)),
    [plans],
  );
  const salePlans = useMemo(
    () => plans.filter((plan) => !isLifetimePlan(plan)),
    [plans],
  );
  const [grantMode, setGrantMode] = useState<'wca' | 'uid'>('wca');
  const [picked, setPicked] = useState<WcaPersonLite | null>(null);
  const [avatar, setAvatar] = useState<string | null>(null);
  const [uidInput, setUidInput] = useState('');
  const [resolvedUser, setResolvedUser] = useState<SessionUser | null>(null);
  const [uidLookupState, setUidLookupState] = useState<'idle' | 'loading' | 'found' | 'not_found'>('idle');
  const [grantPlan, setGrantPlan] = useState(grantablePlans[0]?.slug ?? '');
  const [granting, setGranting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [priceDraft, setPriceDraft] = useState<Record<string, string>>({});
  const [planSaved, setPlanSaved] = useState<string | null>(null);
  const [planUpdating, setPlanUpdating] = useState<string | null>(null);
  const [readiness, setReadiness] = useState<RenewalReadiness | null>(null);
  const [readinessLoading, setReadinessLoading] = useState(true);
  const [readinessFailed, setReadinessFailed] = useState(false);
  const [readinessRevision, setReadinessRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setReadinessLoading(true);
    setReadinessFailed(false);
    setReadiness(null);
    void adminRenewalReadiness(controller.signal).then((result) => {
      if (!controller.signal.aborted) setReadiness(result);
    }).catch(() => {
      if (!controller.signal.aborted) setReadinessFailed(true);
    }).finally(() => {
      if (!controller.signal.aborted) setReadinessLoading(false);
    });
    return () => controller.abort();
  }, [readinessRevision]);

  useEffect(() => {
    if (!grantablePlans.some((plan) => plan.slug === grantPlan)) setGrantPlan(grantablePlans[0]?.slug ?? '');
  }, [grantablePlans, grantPlan]);

  useEffect(() => {
    if (grantMode !== 'uid') return;
    const trimmed = uidInput.trim();
    if (!/^[1-9]\d*$/.test(trimmed)) {
      setResolvedUser(null);
      setUidLookupState('idle');
      return;
    }
    const uid = Number(trimmed);
    if (!Number.isSafeInteger(uid) || uid <= 0) {
      setResolvedUser(null);
      setUidLookupState('idle');
      return;
    }
    let cancelled = false;
    setUidLookupState('loading');
    const timer = window.setTimeout(() => {
      void fetchAdminUser(uid)
        .then((user) => {
          if (cancelled) return;
          setResolvedUser(user);
          setUidLookupState('found');
        })
        .catch(() => {
          if (cancelled) return;
          setResolvedUser(null);
          setUidLookupState('not_found');
        });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [grantMode, uidInput]);

  function applyPlanUpdate(updatedPlan: MembershipPlan) {
    setPriceDraft((current) => ({ ...current, [updatedPlan.slug]: String(updatedPlan.priceCents / 100) }));
    onPlanUpdated(updatedPlan);
  }

  async function handlePick(c: WcaPersonLite | null) {
    setPicked(c);
    setAvatar(null);
    if (c) {
      const card = await fetchPersonCard(c.id);
      if (card?.avatar) setAvatar(card.avatar);
    }
  }

  const canGrant = grantMode === 'wca'
    ? Boolean(picked?.id && grantPlan)
    : Boolean(resolvedUser?.uid && grantPlan);

  async function grant() {
    if (!canGrant || !grantPlan) return;
    setGranting(true); setErr(null);
    try {
      if (grantMode === 'uid' && resolvedUser?.uid) {
        await adminGrant({ userId: resolvedUser.uid, plan: grantPlan });
        setUidInput('');
        setResolvedUser(null);
        setUidLookupState('idle');
      } else if (picked?.id) {
        await adminGrant({ wcaId: picked.id, plan: grantPlan, name: picked.name, avatarUrl: avatar });
        setPicked(null); setAvatar(null);
      }
      onGranted();
    } catch {
      setErr(tr({ zh: '开通未确认，请刷新会员列表核对状态。', en: 'Membership activation was not confirmed. Refresh the member list to check.' }));
    } finally {
      setGranting(false);
    }
  }

  async function savePlan(p: MembershipPlan) {
    const yuan = Number(priceDraft[p.slug] ?? p.priceCents / 100);
    if (!Number.isFinite(yuan) || yuan < 0) return;
    setPlanUpdating(p.slug);
    try {
      const updatedPlan = await adminUpdatePlan(p.slug, { priceCents: Math.round(yuan * 100) });
      applyPlanUpdate({ ...p, ...updatedPlan, active: updatedPlan.active ?? p.active ?? true });
      setPlanSaved(p.slug);
      window.setTimeout(() => setPlanSaved((s) => (s === p.slug ? null : s)), 1500);
    } catch {
      window.alert(tr({ zh: '价格保存失败，请刷新后重试。', en: 'Could not save the price. Refresh and try again.' }));
    } finally {
      setPlanUpdating((slug) => slug === p.slug ? null : slug);
    }
  }

  async function updateVisibility(p: MembershipPlan, active: boolean) {
    if (active && isAutoRenewPlanSlug(p.slug) && !(readiness?.releaseEnabled && readiness.debitEnabled && readiness.managementConfigured && readiness.syncEnabled)) return;
    setPlanUpdating(p.slug);
    try {
      const updatedPlan = await adminUpdatePlan(p.slug, { active });
      applyPlanUpdate({ ...p, ...updatedPlan, active });
    } catch {
      window.alert(tr({ zh: '套餐状态更新失败，请刷新后重试。', en: 'Could not update the plan. Refresh and try again.' }));
    } finally {
      setPlanUpdating((slug) => slug === p.slug ? null : slug);
    }
  }

  return (
    <section className="mem-admin">
      <div className="mem-admin-heading">
        <h2 className="mem-admin-title">{tr({ zh: '会员管理', en: 'Membership admin' })}
          <InfoTooltip iconSize={15} ariaLabel={tr({ zh: '会员管理说明', en: 'About membership administration' })} content={tr({ zh: '手动开通支持按 WCA 选手或 CubeRoot ID 开通（含个人永久免费会员）。价格修改需逐项保存；公开开关即时生效。', en: 'Grant membership by WCA cuber or CubeRoot ID, including complimentary personal lifetime Pro. Save each price change; visibility switches apply immediately.' })} />
        </h2>
        <AppLink href="/membership" prefetch={false}>{tr({ zh: '会员方案与权益', en: 'Membership plans and benefits' })}</AppLink>
      </div>
      {/* 手动开通 */}
      <div className="mem-admin-block">
        <div className="mem-admin-grant-mode">
          <LiquidGlassChips
            ariaLabel={tr({ zh: '开通对象类型', en: 'Grant target type' })}
            value={grantMode}
            items={[
              { value: 'wca', label: tr({ zh: 'WCA 选手', en: 'WCA cuber' }) },
              { value: 'uid', label: 'CubeRoot ID' },
            ]}
            onChange={(value) => {
              setGrantMode(value);
              setErr(null);
            }}
          />
        </div>
        <div className="mem-admin-grant">
          {grantMode === 'wca' ? (
            <WcaPersonPicker
              value={picked}
              onChange={(c) => void handlePick(c)}
              isZh={isZh}
              className="mem-admin-picker"
              placeholder={tr({ zh: '搜索 WCA 选手开通', en: 'Search a WCA cuber to grant' })}
            />
          ) : (
            <input
              type="text"
              inputMode="numeric"
              className="mem-admin-uid-input"
              value={uidInput}
              onChange={(e) => setUidInput(e.target.value.replace(/[^\d]/g, ''))}
              placeholder={tr({ zh: '输入 CubeRoot ID（如 214）', en: 'Enter CubeRoot ID (e.g. 214)' })}
              aria-label={tr({ zh: 'CubeRoot ID', en: 'CubeRoot ID' })}
            />
          )}
          <select value={grantPlan} onChange={(e) => setGrantPlan(e.target.value)} className="mem-admin-plansel">
            {grantablePlans.map((p) => <option key={p.slug} value={p.slug}>{tr({ zh: p.nameZh, en: p.nameEn })}</option>)}
          </select>
          <button className="mem-admin-grant-btn" onClick={() => void grant()} disabled={!canGrant || granting}>
            <Plus size={14} /> {granting ? '…' : tr({ zh: '开通', en: 'Grant' })}
          </button>
        </div>
        {grantMode === 'uid' && uidLookupState === 'loading' && (
          <p className="mem-admin-uid-preview" role="status">{tr({ zh: '正在查找账号…', en: 'Looking up account…' })}</p>
        )}
        {grantMode === 'uid' && uidLookupState === 'found' && resolvedUser && (
          <p className="mem-admin-uid-preview" role="status">
            {tr({ zh: '将开通给：', en: 'Will grant to: ' })}
            <strong>{resolvedUser.wcaId ? displayCuberName(resolvedUser.name, isZh) : (resolvedUser.name || `CubeRoot ID ${resolvedUser.uid}`)}</strong>
            {' '}
            <span>{[resolvedUser.uid ? `CubeRoot ID ${resolvedUser.uid}` : null, resolvedUser.wcaId].filter(Boolean).join(' / ')}</span>
          </p>
        )}
        {grantMode === 'uid' && uidLookupState === 'not_found' && (
          <p className="mem-pay-err" role="alert">{tr({ zh: '未找到该 CubeRoot ID 对应的账号。', en: 'No account found for this CubeRoot ID.' })}</p>
        )}
        {err && <div className="mem-pay-err">{err}</div>}
      </div>

      {/* 套餐价格 */}
      <div className="mem-admin-block">
        <h4 className="mem-admin-subtitle">{tr({ zh: '套餐价格（元）', en: 'Plan prices (yuan)' })}</h4>
        <div className="mem-admin-planrows">
          {salePlans.map((p) => (
            <div key={p.slug} className="mem-admin-planrow">
              <span className="mem-admin-planname">{tr({ zh: p.nameZh, en: p.nameEn })}</span>
              <input
                type="number" min="0" step="0.01"
                className="mem-admin-priceinput"
                aria-label={tr({ zh: '{name}价格（元）', en: '{name} price (yuan)' }).replace('{name}', tr({ zh: p.nameZh, en: p.nameEn }))}
                value={priceDraft[p.slug] ?? String(p.priceCents / 100)}
                onChange={(e) => setPriceDraft((d) => ({ ...d, [p.slug]: e.target.value }))}
              />
              <button className="mem-admin-plansave" onClick={() => void savePlan(p)} disabled={planUpdating === p.slug}>
                {planSaved === p.slug ? <Check size={13} /> : tr({ zh: '保存', en: 'Save'
              })}
              </button>
              <BoolToggle
                value={p.active !== false}
                onChange={(active) => void updateVisibility(p, active)}
                label={tr({ zh: '公开', en: 'Public' })}
                disabled={planUpdating === p.slug || (isAutoRenewPlanSlug(p.slug) && p.active === false && !(readiness?.releaseEnabled && readiness.debitEnabled && readiness.managementConfigured && readiness.syncEnabled))}
              />
            </div>
          ))}
        </div>
        <div className="mem-service-links">
          {plans.filter((plan) => isAutoRenewPlanSlug(plan.slug)).map((plan) => (
            <button key={plan.slug} type="button" className="mem-link-btn" onClick={() => onViewRenewal(plan)}>
              {tr({ zh: '查看 {name} 签约说明', en: 'View {name} authorization details' }).replace('{name}', tr({ zh: plan.nameZh, en: plan.nameEn }))}
            </button>
          ))}
        </div>
      </div>

      <details className="mem-admin-fold">
        <MoreToggle as="summary" id="mem-renewal-setup-title">{tr({ zh: '微信自动续费接入', en: 'WeChat auto-renewal setup' })}
          <span className="mem-admin-fold-status">{readinessLoading ? tr({ zh: '检查中', en: 'Checking' }) : readinessFailed ? tr({ zh: '读取失败', en: 'Unavailable' }) : tr({ zh: '查看配置', en: 'View configuration' })}</span>
        </MoreToggle>
      <section className="mem-admin-block mem-service-document" aria-labelledby="mem-renewal-setup-title">

        <div className="mem-admin-setup-tools">
          <InfoTooltip iconSize={15} ariaLabel={tr({ zh: '接入状态说明', en: 'About setup status' })} content={tr({ zh: '委托代扣还需模板审核、网站签约权限和交易联调。这里仅显示服务器配置，不代表实际签约、到账和取消已验收。', en: 'Recurring payments also require template approval, website authorization access, and transaction verification. These checks report server configuration, not verified authorization, payment, or cancellation.' })} />
        <button type="button" className="mem-admin-plansave" disabled={readinessLoading} onClick={() => setReadinessRevision((value) => value + 1)}>
          {readinessLoading ? tr({ zh: '检查配置中…', en: 'Checking configuration…' }) : tr({ zh: '重新检查配置', en: 'Check configuration again' })}
        </button>
        </div>
        {readinessFailed && <p role="alert">{tr({ zh: '无法读取接入状态，请重新检查。', en: 'Could not load setup status. Check again.' })}</p>}
        {readiness && <div role="status">
          <ul className="mem-admin-checks">
            {readiness.checks.map((check) => <li key={check.name}>
              {tr(({
                WECHAT_PAPAY_APPID: { zh: '代扣应用', en: 'Payment application' },
                WECHAT_PAPAY_MCHID: { zh: '代扣商户', en: 'Merchant account' },
                WECHAT_PAPAY_API_V2_KEY: { zh: '代扣签名密钥', en: 'Payment signing key' },
              } as Record<string, { zh: string; en: string }>)[check.name] ?? { zh: '其他配置', en: 'Other setting' })}：{check.status === 'present'
                ? tr({ zh: '已配置，格式检查通过', en: 'Present; format valid' })
                : check.status === 'missing' ? tr({ zh: '未配置', en: 'Missing' })
                  : tr({ zh: '格式不正确', en: 'Invalid format' })}
            </li>)}
            <li>{tr({ zh: '合约后台同步：', en: 'Background contract synchronization: ' })}{readiness.syncEnabled
              ? tr({ zh: '开关已开启', en: 'Switch enabled' }) : tr({ zh: '开关未开启', en: 'Switch disabled' })}</li>
            {readiness.templates?.map(template => <li key={template.slug}>
              {tr({ zh: '模板', en: 'Template' })} {template.templateId}：{template.approved
                ? tr({ zh: '已登记审核通过', en: 'Approval recorded' }) : tr({ zh: '等待审核通过', en: 'Awaiting approval' })}
            </li>)}
          </ul>
        </div>}
        <details>
        <MoreToggle as="summary">{tr({ zh: '接入步骤与配置地址', en: 'Integration steps and configuration URLs' })}</MoreToggle>
        <ol>
          <li>{tr({ zh: '商户平台 → 交易中心 → 高级业务 → 委托代扣模板管理：核对连续包月、连续包年模板的审核状态、模板 ID、金额、周期及扣费通知模式。“签约管理”用于查用户授权，不是申请模板的入口。', en: 'In the merchant portal, open Transaction Center → Advanced Business → Entrusted Payment Template Management. Check approval, template IDs, amounts, periods, and notification mode for monthly and annual plans. Contract Management searches customer authorizations; it does not create templates.' })}</li>
          <li>{tr({ zh: '确认网站获批的签约方式及其 AppID。H5 支付权限和 H5 纯签约权限不同；不能拿一次性付款二维码代替续费签约。', en: 'Confirm the approved website authorization method and its AppID. H5 payments and H5 contract authorization require different access; a one-time payment QR code cannot authorize renewals.' })}</li>
          <li>{tr({ zh: '在服务器安全配置中填写对应商户的代扣配置。APIv2 密钥只保存在服务器，不填入网页或聊天，也不复制普通支付的 APIv3 密钥代替。', en: 'Set the matching merchant configuration securely on the server. Keep the APIv2 key on the server, never in this page or chat. Do not substitute a regular payment APIv3 key.' })}</li>
          <li>{tr({ zh: '按获批通知模式接通签约、扣款、入账和对账，并验证拒绝签约、支付失败、重复通知、取消及退款，再开放连续套餐。签约成功本身不发放会员权益。', en: 'Integrate authorization, debits, fulfillment, and reconciliation for the approved notification mode. Verify declined authorization, payment failures, duplicate notifications, cancellation, and refunds before offering recurring plans. Authorization alone does not grant membership.' })}</li>
        </ol>
        <p>{tr({ zh: '现有合约通知接口（签约 / 解约结果，配置前核对正式部署）：', en: 'Existing contract notification endpoint (authorization / cancellation; verify deployment before configuring): ' })}<code>https://api.cuberoot.me/v1/membership/subscriptions/wechat/notify</code></p>
        <p>{tr({ zh: '网站退订入口：', en: 'Website cancellation page: ' })}<AppLink href={subscriptionPath} prefetch={false}>https://cuberoot.me{tr({ zh: '/zh', en: '' })}{subscriptionPath}</AppLink></p>
        <div className="mem-service-links">
          <a href="https://pay.wechatpay.cn/doc/v2/merchant/4011986709" target="_blank" rel="noopener noreferrer">{tr({ zh: '微信官方接入流程', en: 'Official WeChat integration guide' })}</a>
          <AppLink href="/membership/renewal-terms" prefetch={false}>{tr({ zh: '核对自动续费协议', en: 'Review renewal terms' })}</AppLink>
        </div>
        </details>
      </section>

      </details>
      <details className="mem-admin-fold">
        <MoreToggle as="summary">{tr({ zh: '未来权益规划', en: 'Planned benefits' })}</MoreToggle>
      <section className="mem-plan-sections" aria-labelledby="planned-benefits-title">
        <div>
          <h2 id="planned-benefits-title" className="mem-plan-section-title">
            {tr({ zh: '新增权益规划', en: 'Planned membership benefits' })}
          </h2>
          <p className="mem-sub">
            {tr({ zh: '以下为规划中的新增权益，暂不包含在当前购买的套餐内。具体开放时间、适用套餐、额度和服务范围将在上线前公布；现有价格与已包含权益不变。', en: 'These planned additions are not included in current purchases. Availability, eligible plans, allowances, and service scope will be announced before launch. Existing prices and included benefits remain unchanged.' })}
          </p>
        </div>
        <section aria-labelledby="planned-personal-title">
          <h3 id="planned-personal-title" className="mem-plan-section-title">{tr({ zh: '个人用户规划', en: 'Planned for individuals' })}</h3>
          <ul className="mem-plan-perks">
            <li>{tr({ zh: '训练分析报告：查看成绩趋势、稳定性与薄弱公式，了解下一步练什么。', en: 'Training reports: track performance trends, consistency, and weak algorithms to identify what to practice next.' })}</li>
            <li>{tr({ zh: '个性化训练计划：根据目标与每日可用时间，安排训练和复习。', en: 'Personalized practice plans: organize training and reviews around your goals and available time.' })}</li>
            <li>{tr({ zh: '高级公式管理：自建公式集、记录备注与掌握程度，针对薄弱项练习。', en: 'Advanced algorithm management: create sets, add notes, track mastery, and practice weak areas.' })}</li>
            <li>{tr({ zh: '复盘档案：集中保存视频、教练批注和改进建议，对比不同阶段的表现。', en: 'Solve review archive: keep videos, coach feedback, and improvement suggestions together to compare progress over time.' })}</li>
            <li>{tr({ zh: '会员专题课与集体答疑：围绕还原技巧、训练方法和比赛准备开展专题活动。', en: 'Member workshops and group Q&A: focused sessions on solving techniques, practice methods, and competition preparation.' })}</li>
            <li>{tr({ zh: '云端计算扩展：规划优先排队与更多计算任务额度，具体适用任务和上限另行公布，不减少现有求解权益。', en: 'Expanded cloud computing: planned priority queuing and additional task allowances, with eligible tasks and limits to be announced. Existing solving benefits will not be reduced.' })}</li>
          </ul>
        </section>
        <section aria-labelledby="planned-enterprise-title">
          <h3 id="planned-enterprise-title" className="mem-plan-section-title">{tr({ zh: '企业用户规划', en: 'Planned for organizations' })}</h3>
          <ul className="mem-plan-perks">
            <li>{tr({ zh: '班级与学员管理：分班、分配老师，集中查看学员训练情况。', en: 'Class and student management: organize classes, assign teachers, and review student practice in one place.' })}</li>
            <li>{tr({ zh: '布置作业与批改：下发公式训练、计时和视频任务，查看完成情况并反馈。', en: 'Assignments and feedback: assign algorithm practice, timed solves, and video tasks, then track completion and provide feedback.' })}</li>
            <li>{tr({ zh: '学员成长报告：整理阶段成绩和学习进度，便于向学员与家长反馈。', en: 'Student progress reports: summarize results and learning progress for students and parents.' })}</li>
            <li>{tr({ zh: '机构教学资料库：供老师共享机构自有或已获授权的教案、公式集和视频。', en: 'Teaching resource library: share lesson plans, algorithm sets, and videos owned or licensed by the organization.' })}</li>
            <li>{tr({ zh: '教师账号与权限：按角色分配管理范围，支持教学资料与学员交接。', en: 'Teacher accounts and permissions: assign role-based access and support handovers of teaching resources and students.' })}</li>
            <li>{tr({ zh: '机构品牌展示扩展：在现有机构主页基础上，扩展课程介绍与报告中的机构名称、Logo 展示。', en: 'Expanded organization branding: build on existing profile pages with course introductions and organization names and logos on reports.' })}</li>
            <li>{tr({ zh: '集中分配学习权益：由机构统一向学员分配课程或工具额度。', en: 'Centralized learning access: let organizations allocate course access or tool allowances to students.' })}</li>
            <li>{tr({ zh: '入驻指导：规划初始化设置、数据导入或教师培训，服务次数与范围另行公布。', en: 'Onboarding assistance: planned setup, data import, or teacher training, with session limits and scope to be announced.' })}</li>
          </ul>
          <p className="mem-sub">
            {tr({ zh: '教师账号数、学员数、存储空间、人工服务额度及课程定制范围尚待确定，不承诺无限使用或无限定制。', en: 'Teacher seats, student capacity, storage, human-service allowances, and course customization scope are not yet set. Unlimited usage or customization is not promised.' })}
          </p>
        </section>
      </section>

      </details>

    </section>
  );
}
