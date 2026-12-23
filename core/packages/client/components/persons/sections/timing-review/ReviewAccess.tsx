'use client';
import { useState } from 'react';
import { isWcaIdFormat } from '@cuberoot/shared/account';
import { authActions, getRolePreview, useAuthUser } from '@/lib/auth-store';
import { useT } from '@/hooks/useT';
import AppLink from '@/components/AppLink';
import './review.css';

export function useReviewAccount() {
  const user = useAuthUser();
  return user?.uid && isWcaIdFormat(user.wcaId) && !getRolePreview() ? user : null;
}

export default function ReviewAccess({ compact = false }: { compact?: boolean }) {
  const t = useT();
  const user = useAuthUser();
  const [failed, setFailed] = useState(false);
  if (user && getRolePreview()) return <p>{t('请退出角色测试后使用数帧。', 'Exit role preview to use frame counts.')}</p>;
  const path = typeof window === 'undefined' ? '/' : location.pathname + location.search + location.hash;
  function connect() {
    try {
      if (user?.uid) sessionStorage.setItem('wca_oauth_intent', 'link');
      else sessionStorage.removeItem('wca_oauth_intent');
      authActions.loginWithWca(location.pathname + location.search + location.hash);
    } catch { setFailed(true); }
  }
  return <div className={compact ? 'trv trv-public' : 'trv trv-access'}>
    {!compact && <strong>{t('数帧与自动报告', 'Frame counts and automatic reports')}</strong>}
    <span>{user?.uid ? t('绑定 WCA ID 后即可使用数帧和查看报告。', 'Link your WCA ID to count frames and view reports.')
      : t('登录并绑定 WCA ID 后即可使用数帧和查看报告。', 'Sign in and link your WCA ID to count frames and view reports.')}</span>
    <div className="trv-bar">
      <button type="button" className={compact ? 'btn-secondary' : 'btn-primary'} onClick={connect}>
        {user?.uid ? t('绑定 WCA ID', 'Link WCA ID') : t('用 WCA 登录', 'Sign in with WCA')}</button>
      {!user?.uid && !compact && <AppLink className="btn-secondary" href={'/account?next=' + encodeURIComponent(path)} prefetch={false}>
        {t('其他登录方式', 'Other sign-in options')}</AppLink>}
    </div>
    {failed && <span role="alert">{t('请允许浏览器存储后重试', 'Allow browser storage and try again.')}</span>}
  </div>;
}
