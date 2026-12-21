'use client';

import { useEffect, useRef } from 'react';
import { GraduationCap, KeyRound, MapPin, ShieldCheck, ShoppingBag, Ticket, UserRound } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import LangToggle from '@/components/LangToggle';
import { useT } from '@/hooks/useT';

interface Props {
  name: string;
  applicationLabel?: string;
  close: () => void;
}

export function PlatformAccountMenu({ name, applicationLabel, close }: Props) {
  const t = useT();
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => panel.current?.querySelector('a')?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, []);
  const link = (href: string, label: string, Icon: typeof UserRound) =>
    <AppLink href={href} prefetch={false} onNavigate={close}><Icon size={17} aria-hidden />{label}</AppLink>;
  return <div className="platform-account-content" ref={panel}>
    {name && <strong className="platform-home-account-name">{name}</strong>}
    <div className="platform-account-primary">
      {link('/account', t('个人资料与设置', 'Profile and settings'), UserRound)}
      {link('/platform/orders', t('我的订单', 'My orders'), ShoppingBag)}
      {link('/platform/account/membership', t('会员权益', 'Course membership'), Ticket)}
      {link('/platform/account/invites', t('兑换码', 'Redemption codes'), KeyRound)}
      {link('/platform/account/shipping', t('收货地址', 'Shipping addresses'), MapPin)}
      {link('/platform/account/privacy', t('隐私设置', 'Privacy settings'), ShieldCheck)}
      {applicationLabel && link('/platform/teachers/apply', applicationLabel, GraduationCap)}
    </div>
    <div className="platform-account-preferences"><LangToggle variant="row" showLabel /></div>
  </div>;
}
