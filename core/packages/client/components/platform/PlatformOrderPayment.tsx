'use client';

import { competitionRefundText, competitionRefundRestricted } from '@/components/competitions/competition-registration';
import { useCompetitionRefundTerms } from './useCompetitionRefundTerms';
import { useCopy } from '@/hooks/useCopy';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, LockKeyhole } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { isMiniProgramCommerceRestricted, openMiniProgramOrderPayment } from '@/lib/miniprogram-bridge';
import { isInWeChat } from '@/lib/wechat-share';
import { commerceMoney } from '@/lib/platform-commerce-format';
import { isPlatformPaymentAttemptResult, type PlatformActionId, type PlatformActionResult, type PlatformEntity, type PlatformPaymentAttemptResult } from '@/lib/platform-types';
import './platform-order-payment.css';

type Provider = 'wechat' | 'alipay';

export function PlatformOrderPayment({ entity, busy, runAction, message }: {
  entity: PlatformEntity;
  busy: string | null;
  runAction: (action: PlatformActionId, id?: string, payload?: Record<string, unknown>) => Promise<PlatformActionResult | undefined>;
  message?: string | null;
}) {
  const t = useT();
  const lang = useLang();
  const [environment, setEnvironment] = useState<{ embedded: boolean; mobile: boolean; wechat: boolean } | null>(null);
  const [selected, setSelected] = useState<Provider>('wechat');
  const [issuedPayment, setIssuedPayment] = useState<{
    order: PlatformEntity;
    attempt: PlatformPaymentAttemptResult;
  } | null>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');
  const { copied, copy } = useCopy({ persist: 'all' });
  const inFlight = useRef(false);
  useEffect(() => {
    let cancelled = false;
    void isMiniProgramCommerceRestricted().then(embedded => {
      if (!cancelled) setEnvironment({ embedded, mobile: /Android|iPhone|iPad|iPod/i.test(navigator.userAgent), wechat: isInWeChat() });
    });
    return () => { cancelled = true; };
  }, []);
  const data = entity.data ?? {};
  const channels = data.paymentChannels as Record<string, boolean> | undefined;
  const pending = (data.status ?? entity.status) === 'pending_payment' && Number(data.totalAmountMinor) > 0;
  const { competitionOrder: ticketOnly, policy, expired, includesBase } = useCompetitionRefundTerms(data.items, pending);
  const [accepted, setAccepted] = useState<string | null>(null);
  const saved = data.activePayment as PlatformActionResult | null | undefined;
  // An updated order snapshot can invalidate a QR code after a reserved seat expires.
  const active = issuedPayment?.order === entity ? issuedPayment.attempt
    : saved && isPlatformPaymentAttemptResult(saved) ? saved : null;
  const providers: Provider[] = !environment ? [] : environment.embedded
    ? ticketOnly && channels?.wechatMiniProgram === true ? ['wechat'] : []
    : [channels?.[environment.mobile ? 'wechatH5' : 'wechatNative'] === true ? 'wechat' : null,
      channels?.alipay === true ? 'alipay' : null].filter((value): value is Provider => value !== null);
  const provider = active?.provider ?? (providers.includes(selected) ? selected : providers[0]);
  const externalBrowser = !!environment?.mobile && environment.wechat && !environment.embedded;
  const amount = commerceMoney(data.totalAmountMinor, data.currency);
  // A copied link or a native checkout confirms the agreement on the destination page.
  const consentKey = policy && environment && !environment.embedded && !externalBrowser
    ? JSON.stringify([entity.id, data.totalAmountMinor, data.currency, policy, expired, includesBase]) : null;
  const needsConsent = consentKey !== null && accepted !== consentKey;

  async function start() {
    if (!pending || !provider || !environment || busy || inFlight.current || needsConsent) return;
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
      if (response.checkoutUrl) window.location.assign(response.checkoutUrl);
    } catch {
      setError(t('暂时无法打开支付，请重试。', 'Could not open checkout. Please try again.'));
    } finally { inFlight.current = false; setStarting(false); }
  }

  if (!pending) return null;
  return <section className="platform-order-payment" data-site-surface="panel" aria-label={t('订单付款', 'Order payment')}>
    <div className="platform-pay-total"><h2>{t('应付金额', 'Amount due')}</h2><strong>{amount}</strong></div>
    <div className="platform-pay-controls">
      {providers.length > 0 && <fieldset className="platform-pay-methods" disabled={starting || !!busy}>
        <legend>{t('支付方式', 'Payment method')}</legend>
        {providers.map(value => <label key={value} data-selected={value === provider}>
          <input className="platform-pay-method-input" type="radio" name="order-payment-provider" value={value} checked={value === provider}
            disabled={!!active && active.provider !== value} onChange={() => { setSelected(value); setError(''); }} />
          {value === 'wechat' ? t('微信支付', 'WeChat Pay') : t('支付宝', 'Alipay')}
        </label>)}
      </fieldset>}
      {!environment ? <p role="status">{t('正在加载支付方式…', 'Loading payment methods…')}</p>
        : !providers.length ? <p role="status">{environment.embedded && !ticketOnly
          ? t('请在浏览器打开此订单付款。', 'Open this order in your browser to pay.')
          : t('此订单暂时没有可用的支付方式，请稍后重试或联系我们。', 'Payment is currently unavailable for this order. Please try again later or contact us.')}</p> : null}
      {externalBrowser && providers.length > 0 && <p role="status">{t('请点微信右上角菜单，在浏览器打开后付款。', 'Use the top-right WeChat menu to open this page in your browser and pay.')}</p>}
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
      {providers.length > 0 && <button type="button" className="platform-pay-submit" disabled={starting || !!busy || needsConsent} onClick={() => { void start(); }}>
        {starting ? t('正在打开支付…', 'Opening checkout…') : externalBrowser
          ? copied ? t('链接已复制', 'Link copied') : t('复制订单链接', 'Copy order link')
          : active ? t(`继续支付 ${amount}`, `Continue payment ${amount}`) : t(`去支付 ${amount}`, `Pay ${amount}`)}
        <ArrowRight size={22} aria-hidden />
      </button>}
      {!externalBrowser && providers.length > 0 && <p className="platform-pay-security"><LockKeyhole size={14} aria-hidden />{t('由支付宝或微信安全收款', 'Secure checkout with Alipay or WeChat Pay')}</p>}
      {active && <p className="platform-pay-note">{t('继续原支付不会重复创建付款。', 'Continuing resumes the same payment.')}</p>}
      {active?.qrCodeDataUrl && (!policy || (consentKey !== null && !needsConsent)) && <div className="platform-pay-qr" role="status"><img src={active.qrCodeDataUrl} alt={t('微信支付二维码', 'WeChat payment QR code')} width={240} height={240} /><p>{t('微信扫一扫付款，支付后订单会自动更新。', 'Scan with WeChat to pay. Your order will update automatically.')}</p></div>}
      {error && <p className="platform-pay-error" role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
    </div>
  </section>;
}
