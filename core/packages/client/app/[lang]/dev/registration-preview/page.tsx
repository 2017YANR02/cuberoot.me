'use client';

import { useState } from 'react';
import { accountChoiceCopy } from '@cuberoot/app-ui/account-forms';
import { notFound } from 'next/navigation';
import AppLink from '@/components/AppLink';
import RegistrationConsent from '@/components/account/RegistrationConsent';
import { useT } from '@/hooks/useT';
import DevTopbar from '../_shared/DevTopbar';
import '@cuberoot/app-ui/account-forms.css';
import '@/components/auth-panel.css';
import '@/components/account/account.css';

export default function RegistrationPreview() {
  const t = useT();
  const [created, setCreated] = useState(false);
  if (process.env.NODE_ENV !== 'development') notFound();
  return <>
  <DevTopbar standalone fallback="/dev/auth" />
  <main className="account-page"><div className="auth-flow">
    {created ? <>
      <h2 className="auth-title">{t('模拟注册成功', 'Mock registration complete')}</h2>
      <button className="auth-textbtn" onClick={() => setCreated(false)}>{t('重新预览', 'Restart preview')}</button>
    </> : <>
      <h2 className="auth-title">{t('你有 CubeRoot 账号吗？', 'Do you have a CubeRoot account?')}</h2>
      <p className="auth-hint">{accountChoiceCopy('email', t).keepAccount}</p>
      <RegistrationConsent busy={false} onCreate={() => setCreated(true)} />
      <AppLink className="auth-textbtn" href="/account">{t('登录已有账号', 'Sign in to an existing account')}</AppLink>
      <AppLink className="auth-textbtn" href="/account">{t('取消', 'Cancel')}</AppLink>
    </>}
  </div></main>
  </>;
}
