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
  if (user && getRolePreview()) return <p>{t('请退出角色测试后编辑数帧记录。', 'Exit role preview to edit frame counts.')}</p>;
  const path = typeof window === 'undefined' ? '/' : location.pathname + location.search + location.hash;
  async function connect() {
    try {
      if (user?.uid) sessionStorage.setItem('wca_oauth_intent', 'link');
      else sessionStorage.removeItem('wca_oauth_intent');
      await authActions.loginWithWca(location.pathname + location.search + location.hash);
    } catch { setFailed(true); }
  }
  return <div className={compact ? 'trv trv-public' : 'trv trv-access'}>
    <span>{user?.uid ? t('绑定 WCA ID 后可新增或编辑自己的数帧记录。', 'Link your WCA ID to add or edit your own frame counts.')
      : t('登录并绑定 WCA ID 后可新增或编辑自己的数帧记录。', 'Sign in and link your WCA ID to add or edit your own frame counts.')}</span>
    <div className="trv-bar">
      <button type="button" className={compact ? 'btn-secondary' : 'btn-primary'} onClick={connect}>
        {user?.uid ? t('绑定 WCA ID', 'Link WCA ID') : t('用 WCA 登录', 'Sign in with WCA')}</button>
      {!user?.uid && !compact && <AppLink className="btn-secondary" href={'/account?next=' + encodeURIComponent(path)} prefetch={false}>
        {t('其他登录方式', 'Other sign-in options')}</AppLink>}
    </div>
    {failed && <span role="alert">{t('无法打开 WCA 授权，请检查网络和浏览器存储后重试。', 'Could not open WCA authorization. Check your connection and browser storage, then try again.')}</span>}
  </div>;
}
