'use client';

import { useEffect, useState } from 'react';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { useCopy } from '@/hooks/useCopy';
import { useLang } from '@/i18n/tr';
import type { PlatformPaymentChannels } from '@/lib/platform-checkout';
import { isMiniProgramCommerceRestricted } from '@/lib/miniprogram-bridge';
import { isInWeChat } from '@/lib/wechat-share';
import './platform-order-payment.css';

type Provider = 'wechat' | 'alipay';

export function usePlatformPaymentMethods(channels?: PlatformPaymentChannels, competition = false, enabled = true) {
  const [environment, setEnvironment] = useState<{ embedded: boolean; mobile: boolean; wechat: boolean } | null>(null);
  const [selected, select] = useState<Provider>('wechat');
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    void isMiniProgramCommerceRestricted().catch(() => true).then(embedded => {
      if (!cancelled) setEnvironment({ embedded, mobile: /Android|iPhone|iPad|iPod/i.test(navigator.userAgent), wechat: isInWeChat() });
    });
    return () => { cancelled = true; };
  }, [enabled]);
  const providers: Provider[] = [];
  if (environment?.embedded) {
    if (competition && channels?.wechatMiniProgram === true) providers.push('wechat');
  } else if (environment) {
    if (channels?.[environment.mobile ? 'wechatH5' : 'wechatNative'] === true) providers.push('wechat');
    if (channels?.alipay === true) providers.push('alipay');
  }
  const externalBrowser = !!environment?.mobile && environment.wechat && !environment.embedded;
  const desktopOnly = !!environment?.mobile && !providers.length && channels?.wechatNative === true;
  const webAvailable = channels?.wechatNative === true || channels?.wechatH5 === true || channels?.alipay === true;
  return { webAvailable, providers, provider: providers.includes(selected) ? selected : providers[0], select, environment, externalBrowser, desktopOnly };
}

type Methods = ReturnType<typeof usePlatformPaymentMethods>;

export function PlatformPaymentMethods({ methods, locked, disabled, onSelect }: {
  methods: Methods; locked?: Provider; disabled: boolean; onSelect?: () => void;
}) {
  const t = useT();
  return <fieldset className="platform-pay-methods" disabled={disabled}>
    <legend>{t('支付方式', 'Payment method')}</legend>
    {methods.providers.map(value => <label key={value} data-selected={value === (locked ?? methods.provider)}>
      <input className="platform-pay-method-input" type="radio" name="order-payment-provider" value={value}
        checked={value === (locked ?? methods.provider)} disabled={!!locked && locked !== value}
        onChange={() => { methods.select(value); onSelect?.(); }} />
      {value === 'wechat' ? t('微信支付', 'WeChat Pay') : t('支付宝', 'Alipay')}
    </label>)}
  </fieldset>;
}

export function PlatformPaymentHelp({ methods, href, retry, order, resumeOn }: {
  methods: Methods; href: string; retry?: () => void; order?: boolean; resumeOn?: 'wap' | 'pc';
}) {
  const t = useT();
  const lang = useLang();
  const { copy, copied, feedback } = useCopy();
  const { environment, externalBrowser, desktopOnly } = methods;
  if (!environment) return <p role="status">{t('正在加载支付方式…', 'Loading payment methods…')}</p>;
  const openElsewhere = methods.webAvailable && (resumeOn || desktopOnly || environment.embedded || externalBrowser);
  return <div className="platform-payment-help">
    <p role="status">{openElsewhere && resumeOn === 'wap' ? t('这笔付款已在手机上发起，请用手机浏览器打开订单继续。', 'Open the order in a mobile browser to resume the original payment.')
      : openElsewhere && resumeOn === 'pc' ? t('请在电脑浏览器打开订单，继续原付款。', 'Open the order on a computer to resume payment.')
      : desktopOnly ? t('请在电脑浏览器打开链接，用微信扫码付款。', 'Open the link on a computer to scan with WeChat.')
      : openElsewhere && environment.embedded ? t('请在浏览器中打开链接，继续付款。', 'Open the link in a browser to continue.')
      : openElsewhere ? t('请点微信右上角菜单，选择「在浏览器打开」。', 'Use the top-right WeChat menu to open this page in your browser.')
      : order ? t('暂时无法收款，请稍后在这笔订单中重试。', 'Payment is unavailable. Try again later from this order.')
      : t('暂时无法收款，尚未创建订单。', 'Payment is unavailable. No order has been placed.')}</p>
    {openElsewhere ? <button type="button" className="platform-button platform-button-primary" onClick={() => {
      void copy(new URL((lang === 'zh' ? '/zh' : '') + href, window.location.origin).href);
    }}>{copied ? t('链接已复制', 'Link copied') : order ? t('复制订单链接', 'Copy order link') : t('复制结算链接', 'Copy checkout link')}</button>
      : retry && <button type="button" className="platform-button" onClick={retry}>{t('重新检查支付方式', 'Check payment methods again')}</button>}
    {feedback && !copied && <span role="alert">{t('复制失败，请手动复制浏览器地址。', 'Could not copy the link. Copy the address from your browser.')}</span>}
    {!openElsewhere && !order && <AppLink href="/platform/account/invites" prefetch={false}>{t('使用课程兑换码', 'Redeem a course code')}</AppLink>}
    <AppLink href="/contact" prefetch={false}>{t('联系我们', 'Contact us')}</AppLink>
  </div>;
}
