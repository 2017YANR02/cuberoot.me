'use client';

import './settings-typography.css';

import { useDialogMotion, useModalDismiss } from '@/hooks/useModalDismiss';
import { Info } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { tr } from '@/i18n/tr';
import { installedMembershipStore } from '@/lib/store-membership-bridge';
import './donate-modal.css';

interface Props {
  lang: 'zh' | 'en';
  onClose: () => void;
  embedded?: boolean;
}

const ICON_SIZE = 14;

export default function DonateModal({ lang, onClose: onClosed, embedded = false }: Props) {
  const { motionRef, close: onClose } = useDialogMotion(onClosed, { enabled: !embedded });
  const backdropProps = useModalDismiss(onClose);

  const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);
  if (installedMembershipStore()) return (
    <div ref={motionRef} className={embedded ? undefined : "donate-overlay"} {...(!embedded ? backdropProps : {})}>
      <section className="donate-modal settings-typography" data-af-glass-optics={embedded ? undefined : 'frosted'}>
        <AppLink href="/membership" onClick={onClose}>{t('前往 App 内订阅 Pro', 'View Pro plans in the app')}</AppLink>
        <button onClick={onClose}>{t('关闭', 'Close')}</button>
      </section>
    </div>
  );

  return (
    <div ref={motionRef} className={embedded ? undefined : "donate-overlay"} {...(!embedded ? backdropProps : {})} role={embedded ? undefined : "dialog"} aria-modal={embedded ? undefined : true}>
      <div className="donate-modal settings-typography" data-af-glass-optics={embedded ? undefined : 'frosted'}>
        <button className="donate-close" onClick={onClose} aria-label={t('关闭', 'Close')}>✕</button>
        <h2 className="donate-title">{t('谢谢你的支持 ♡', 'Thanks for your support ♡')}</h2>

        <div className="donate-qr-row">
          <figure className="donate-qr">
            <img src="/donate/alipay.webp" alt="Alipay QR" width={600} height={899}
              loading="eager" decoding="async" fetchPriority="high" />
          </figure>
          <figure className="donate-qr">
            <img src="/donate/wechat.webp" alt="WeChat Pay QR" width={600} height={814}
              loading="eager" decoding="async" fetchPriority="high" />
          </figure>
        </div>

        <div className="donate-qr-note">
          <Info size={ICON_SIZE} strokeWidth={1.8} aria-hidden="true" />
          <span>{t('支付时备注名字', 'Add your name in the payment note')}</span>
        </div>

        <div className="donate-credits">
          <AppLink href="/support" onClick={onClose}>{tr({ zh: '查看致谢名单 →', en: 'See supporters →' })}</AppLink>
          <AppLink href="/contact" onClick={onClose}>{t('联系我 →', 'Contact me →')}</AppLink>
        </div>
      </div>
    </div>
  );
}
