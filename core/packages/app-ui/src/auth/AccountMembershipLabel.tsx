import { Crown } from 'lucide-react';
import type { AccountTranslate } from './credential-forms';
import './membership-badge.css';

export type AccountMembership = { active: boolean; lifetime: boolean };

export function MembershipBadge({ lifetime, size = 13, className, t, full = false }: {
  lifetime?: boolean;
  size?: number;
  className?: string;
  t: AccountTranslate;
  full?: boolean;
}) {
  const label = lifetime ? t('永久会员', 'Lifetime member') : t('Pro 会员', 'Pro member');
  return (
    <span className={`membership-badge${lifetime ? ' is-lifetime' : ''}${className ? ' ' + className : ''}`}
      title={full ? undefined : label}>
      <Crown size={size} fill={full ? 'currentColor' : 'none'} aria-hidden="true" />
      {full ? label : lifetime ? t('永久会员', 'Lifetime') : 'Pro'}
    </span>
  );
}

/** Only a confirmed membership represents Pro. Admin and preview access are separate. */
export function AccountMembershipLabel({ membership, t }: {
  membership: AccountMembership | null | undefined;
  t: AccountTranslate;
}) {
  if (membership?.active === true) {
    return <MembershipBadge full size={16} lifetime={membership.lifetime === true} className="account-pro-badge" t={t} />;
  }
  const known = membership === null || membership?.active === false;
  return (
    <span className={known ? 'account-pro-action' : 'account-pro-info'}>
      <Crown size={17} aria-hidden="true" />
      {!known ? t('会员中心', 'Membership') : membership ? t('续费 Pro', 'Renew Pro') : t('订阅 Pro', 'Subscribe to Pro')}
    </span>
  );
}
