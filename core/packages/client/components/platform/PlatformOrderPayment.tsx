'use client';

import { competitionRefundText, competitionRefundRestricted } from '@/components/competitions/competition-registration';
import { useCompetitionRefundTerms } from './useCompetitionRefundTerms';
import { useCopy } from '@/hooks/useCopy';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, LockKeyhole, BookOpen, CheckCircle2, Copy } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { rememberPlatformReceipt } from '@/lib/entry-navigation';
import { openMiniProgramOrderPayment } from '@/lib/miniprogram-bridge';
import AppLink from '@/components/AppLink';
import { platformCourseCheckoutHref, platformCourseLessonHref } from '@/lib/platform-routes';
import { PlatformPaymentHelp, PlatformPaymentMethods, usePlatformPaymentMethods } from './PlatformPaymentMethods';
import { commerceDateTime, commerceMoney, commerceRecord, commerceText } from '@/lib/platform-commerce-format';
import { isPlatformPaymentAttemptResult, type PlatformActionId, type PlatformActionResult, type PlatformEntity, type PlatformPaymentAttemptResult } from '@/lib/platform-types';

type PaymentProps = {
  entity: PlatformEntity;
  busy: string | null;
  runAction: (action: PlatformActionId, id?: string, payload?: Record<string, unknown>) => Promise<PlatformActionResult | undefined>;
  message?: string | null;
};

export function PlatformOrderPayment({ entity, busy, runAction, message, course }: PaymentProps & { course?: boolean }) {
  const t = useT();
  const lang = useLang();
  const [issuedPayment, setIssuedPayment] = useState<{
    order: PlatformEntity;
    attempt: PlatformPaymentAttemptResult;
  } | null>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');
  const { copied, copy } = useCopy({ persist: 'all' });
  const inFlight = useRef(false);
  const data = entity.data ?? {};
  const channels = data.paymentChannels as Record<string, boolean> | undefined;
  const pending = (data.status ?? entity.status) === 'pending_payment' && Number(data.totalAmountMinor) > 0;
  const { competitionOrder: ticketOnly, policy, expired, includesBase } = useCompetitionRefundTerms(data.items, pending);
  const [accepted, setAccepted] = useState<string | null>(null);
  const saved = data.activePayment as PlatformActionResult | null | undefined;
  // An updated order snapshot can invalidate a QR code after a reserved seat expires.
  const active = issuedPayment?.order === entity ? issuedPayment.attempt
    : saved && isPlatformPaymentAttemptResult(saved) ? saved : null;
  const methods = usePlatformPaymentMethods(channels, ticketOnly);
  const { providers, environment, externalBrowser } = methods;
  const provider = active?.provider ?? methods.provider;
  const showQr = !!active?.qrCodeDataUrl && course;
  const resumeOn = active?.clientType === 'wap' && !environment?.mobile ? 'wap'
    : active?.clientType === 'pc' && environment?.mobile ? 'pc' : undefined;
  const unavailable = course && (resumeOn || externalBrowser || !providers.length || !!active && !providers.includes(active.provider));
  const amount = commerceMoney(data.totalAmountMinor, data.currency);
  // A copied link or a native checkout confirms the agreement on the destination page.
  const consentKey = policy && environment && !environment.embedded && !externalBrowser
    ? JSON.stringify([entity.id, data.totalAmountMinor, data.currency, policy, expired, includesBase]) : null;
  const needsConsent = consentKey !== null && accepted !== consentKey;

  async function start() {
    if (data.paymentReviewRequired === true || data.courseAlreadyPurchased === true || !pending || unavailable || !provider || !environment || busy || inFlight.current || needsConsent) return;
    const deadlineChanged = () => consentKey && policy && expired !== competitionRefundRestricted(policy, Date.now());
    if (deadlineChanged()) { setAccepted(null); return; }
    if (externalBrowser) {
      const url = new URL(`${lang === 'zh' ? '/zh' : ''}/platform/orders/${encodeURIComponent(entity.id)}`, window.location.origin);
      const ok = await copy(url.href);
      setError(ok ? '' : t('复制失败，请使用右上角菜单在浏览器中打开。', 'Could not copy the link. Open this page in your browser from the top-right menu.'));
      return;
    }
    inFlight.current = true;
    setStarting(true); setError('');
    try {
      if (environment.embedded) {
        if (!await openMiniProgramOrderPayment(entity.id)) setError(t('无法打开小程序支付，请在浏览器打开此订单。', 'Native checkout is unavailable. Open this order in your browser.'));
        return;
      }
      const clientType = active?.clientType === 'pc' || active?.clientType === 'wap'
        ? active.clientType : environment.mobile ? 'wap' : 'pc';
      const response = await runAction('start-payment', entity.id, { provider, clientType, lang });
      if (!response || !isPlatformPaymentAttemptResult(response)) return;
      setIssuedPayment({ order: entity, attempt: response });
      if (deadlineChanged()) { setAccepted(null); return; }
      if (response.checkoutUrl) {
        rememberPlatformReceipt(data.orderNumber, lang);
        window.location.assign(response.checkoutUrl);
      }
    } catch {
      setError(t('暂时无法打开支付，请重试。', 'Could not open checkout. Please try again.'));
    } finally { inFlight.current = false; setStarting(false); }
  }

  if (data.paymentReviewRequired === true) return <div className="platform-payment-help">
    <p role="status">{t('付款正在核对，请勿重复支付。', 'Your payment is under review. Do not pay again.')}</p>
    <AppLink href="/contact" prefetch={false}>{t('联系我们', 'Contact us')}</AppLink>
  </div>;
  if (pending && data.courseAlreadyPurchased === true) return <div className="platform-payment-help">
    <p role="status">{t('订单中有已购买的课程，无需重复付款。', 'You have already purchased a course in this order. Do not pay again.')}</p>
    <AppLink href="/platform/account/courses" prefetch={false}>{t('我的课程', 'My courses')}</AppLink>
  </div>;
  if (!pending) return null;
  return <section className="platform-order-payment" data-site-surface={course ? undefined : 'panel'} aria-label={t('订单付款', 'Order payment')}>
    {!course && <div className="platform-pay-total"><h2>{t('应付金额', 'Amount due')}</h2><strong>{amount}</strong></div>}
    <div className="platform-pay-controls">
      {!showQr && !unavailable && providers.length > 0 && <PlatformPaymentMethods methods={methods} locked={active?.provider}
        disabled={starting || !!busy} onSelect={() => setError('')} />}
      {unavailable && !showQr && <PlatformPaymentHelp methods={methods} resumeOn={resumeOn} href={`/platform/orders/${encodeURIComponent(entity.id)}`} order />}
      {course ? null : !environment ? <p role="status">{t('正在加载支付方式…', 'Loading payment methods…')}</p>
        : !providers.length ? <p role="status">{environment.embedded && !ticketOnly
          ? t('请在浏览器打开此订单付款。', 'Open this order in your browser to pay.')
          : t('此订单暂时没有可用的支付方式，请稍后重试或联系我们。', 'Payment is currently unavailable for this order. Please try again later or contact us.')}</p> : null}
      {!course && externalBrowser && providers.length > 0 && <p role="status">{t('请点微信右上角菜单，在浏览器打开后付款。', 'Use the top-right WeChat menu to open this page in your browser and pay.')}</p>}
      {policy && <section className="platform-pay-policy" aria-label={t('退款规则', 'Refund policy')}>
        <h3>{t('退款规则', 'Refund policy')}</h3>
        <p>{competitionRefundText(policy, t)}</p>
        {expired ? <p className="platform-pay-error" role="status">{t('退款申请已截止，付款后无法申请退款。', 'The refund deadline has passed. You cannot request a refund after paying.')}</p>
          : <>
            {Array.isArray(data.items) && data.items.length > 1 && <p>{t('仅支持整单退款，不能单独退其中一项。', 'Refunds apply to the entire order. Individual events cannot be refunded separately.')}</p>}
            {includesBase && <p>{t('退基础报名费前，须先处理付费增报订单。未使用的免费增报会一并取消。', 'Resolve paid additions before refunding the base fee. Unused free additions will be cancelled too.')}</p>}
          </>}
        {consentKey && providers.length > 0 && <label>
          {/* allow-checkbox: Confirmation applies to this competition payment only. */}
          <input type="checkbox" className="platform-pay-policy-checkbox" checked={!needsConsent} disabled={starting || !!busy}
            onChange={event => setAccepted(event.target.checked ? consentKey : null)} />
          {t('我已阅读并同意退款规则', 'I have read and agree to the refund policy')}
        </label>}
      </section>}
      {!showQr && !unavailable && providers.length > 0 && <button type="button" className="platform-pay-submit" disabled={starting || !!busy || needsConsent} onClick={() => { void start(); }}>
        {starting ? t('正在打开支付…', 'Opening checkout…') : externalBrowser
          ? copied ? t('链接已复制', 'Link copied') : t('复制订单链接', 'Copy order link')
          : active ? t(`继续支付 ${amount}`, `Continue payment ${amount}`) : t(`去支付 ${amount}`, `Pay ${amount}`)}
        <ArrowRight size={22} aria-hidden />
      </button>}
      {!course && !externalBrowser && providers.length > 0 && <p className="platform-pay-security"><LockKeyhole size={14} aria-hidden />{t('由支付宝或微信安全收款', 'Secure checkout with Alipay or WeChat Pay')}</p>}
      {!showQr && active && <p className="platform-pay-note">{t('继续原支付不会重复创建付款。', 'Continuing resumes the same payment.')}</p>}
      {active?.qrCodeDataUrl && (!policy || (consentKey !== null && !needsConsent)) && <div className="platform-pay-qr" role="status"><img src={active.qrCodeDataUrl} alt={t('微信支付二维码', 'WeChat payment QR code')} width={240} height={240} /><p>{t('微信扫一扫付款，支付后订单会自动更新。', 'Scan with WeChat to pay. Your order will update automatically.')}</p></div>}
      {error && <p className="platform-pay-error" role="alert">{error}</p>}
      {!course && message && <p role="alert">{message}</p>}
    </div>
  </section>;
}

export function PlatformCourseOrder({ item, stale, refresh, back, ...props }: PaymentProps & {
  item: Record<string, unknown>; stale: boolean; refresh: () => Promise<boolean>; back?: ReactNode;
}) {
  const t = useT();
  const { entity, busy } = props;
  const { copy, copied, feedback } = useCopy();
  const paymentNoticeId = useId();
  const [checking, setChecking] = useState(false);
  const [checked, setChecked] = useState(false);
  const data = entity.data ?? {};
  const snapshot = commerceRecord(item.snapshot);
  const title = commerceText(snapshot, 'title', t) || t('课程', 'Course');
  const courseId = String(item.courseId || snapshot.id || '');
  const courseHref = courseId ? `/platform/courses/${encodeURIComponent(courseId)}` : '/platform/account/courses';
  const orderNumber = String(data.orderNumber || entity.id);
  const status = data.status ?? entity.status;
  const paid = status === 'paid' || status === 'fulfilled';
  const review = data.paymentReviewRequired === true;
  const owned = data.courseAlreadyPurchased === true && !review;
  const pending = status === 'pending_payment' && !review && !owned;
  const deadline = Date.parse(String(data.paymentExpiresAt));
  const [elapsed, setElapsed] = useState(false);
  useEffect(() => {
    if (!pending || !Number.isFinite(deadline)) return;
    const remaining = deadline - Date.now();
    setElapsed(remaining <= 0);
    if (remaining <= 0) return;
    const timer = window.setTimeout(() => setElapsed(true), Math.min(remaining, 2_147_483_647));
    return () => window.clearTimeout(timer);
  }, [pending, deadline]);
  const expired = status === 'expired' || (pending && elapsed);
  const closed = expired || status === 'cancelled';
  const state = review ? t('付款核对中', 'Payment under review') : owned ? t('已通过其他订单购买', 'Purchased in another order') : paid ? t('课程已开通', 'Course unlocked') : expired ? t('付款已超时', 'Payment window expired')
    : pending ? t('等待付款', 'Awaiting payment') : status === 'cancelled' ? t('订单已取消', 'Order cancelled')
    : status === 'refunded' ? t('已退款', 'Refunded') : t('订单详情', 'Order details');
  const amount = commerceMoney(data.totalAmountMinor, data.currency);
  const check = async () => {
    setChecking(true);
    setChecked(await refresh());
    setChecking(false);
  };
  return <>
    <header className="platform-course-receipt">
      <div className="page-heading">
        {back}
        <span className="platform-order-course-name"><BookOpen size={18} aria-hidden />
          <AppLink href={courseHref} prefetch={false}>{title}</AppLink>
        </span>
      </div>
      <div className="platform-order-balance">
        <h1 aria-live="polite">{paid && <CheckCircle2 size={23} aria-hidden />}{state}</h1>
        <strong>{amount}</strong>
      </div>
      {pending && !expired && Number.isFinite(deadline) && <p>{t('付款截止', 'Pay by')} <time dateTime={String(data.paymentExpiresAt)}>{commerceDateTime(data.paymentExpiresAt)}</time></p>}
    </header>
    {props.message && (pending || owned) && <p className="platform-pay-error" role="alert">{props.message}</p>}
    {(review || (closed && data.paymentAttempted === true)) && <div className="platform-payment-help">
      <p id={paymentNoticeId} role="status">{review ? t('已收到付款记录，请勿再次付款。请提供订单号，联系我们核对。', 'We have a payment record. Do not pay again. Contact us with your order number.')
        : t('仅在确认未扣款后重新下单。若已扣款，请提供订单号，联系我们核对。', 'Only reorder if you’re sure you weren’t charged. If you were charged, contact us with your order number.')}</p>
      <AppLink href="/contact" prefetch={false}>{t('联系我们', 'Contact us')}</AppLink>
    </div>}
    {pending && !expired && <PlatformOrderPayment {...props} course />}
    {pending && <div className="platform-payment-check">
      <button type="button" className="platform-button" disabled={!!busy || checking} onClick={() => void check()}>
        {checking ? t('正在查询…', 'Checking…') : data.activePayment || data.paymentAttempted || expired ? t('我已付款，查询结果', 'Check my payment status') : t('刷新订单', 'Refresh order')}
      </button>
      {(stale || checked) && <p role="status">{stale ? t('未能更新订单。已付款请勿重复支付。', 'Could not refresh the order. If you have paid, do not pay again.')
        : t('尚未收到付款确认，已付款请勿重复支付。', 'Payment has not been confirmed yet. If you have paid, do not pay again.')}</p>}
    </div>}
    {(paid || owned) && <AppLink className="platform-button platform-button-primary" prefetch={false}
      href={paid && courseId && typeof item.learningLessonId === 'string' && item.learningLessonId ? platformCourseLessonHref(courseId, item.learningLessonId) : courseHref}>
      {paid && item.learningLessonId ? t('开始学习', 'Start learning') : t('查看课程', 'View course')}<ArrowRight aria-hidden />
    </AppLink>}
    {closed && !review && !owned && courseId && <AppLink className="platform-button platform-button-primary" prefetch={false}
      aria-describedby={data.paymentAttempted === true ? paymentNoticeId : undefined} href={platformCourseCheckoutHref(courseId)}>
      {t('重新结算', 'Return to checkout')}
    </AppLink>}
    <dl className="platform-course-order-meta">
      <div><dt>{t('订单号', 'Order number')}</dt><dd><button type="button" className="platform-text-button"
        aria-label={t(`复制订单号 ${orderNumber}`, `Copy order number ${orderNumber}`)} onClick={() => void copy(orderNumber)}>
        {orderNumber}<Copy size={14} aria-hidden /></button>
        {feedback && <span role="status">{copied ? t('已复制', 'Copied') : t('复制失败', 'Copy failed')}</span>}</dd></div>
      {data.createdAt != null && <div><dt>{t('下单时间', 'Ordered')}</dt><dd>{commerceDateTime(data.createdAt)}</dd></div>}
      {paid && data.paidAt != null && <div><dt>{t('付款时间', 'Paid')}</dt><dd>{commerceDateTime(data.paidAt)}</dd></div>}
      {Number(data.discountAmountMinor) > 0 && <div><dt>{t('优惠', 'Discount')}</dt><dd>−{commerceMoney(data.discountAmountMinor, data.currency)}</dd></div>}
    </dl>
  </>;
}
