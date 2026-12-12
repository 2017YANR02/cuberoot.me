'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { PasswordInput, rememberBrowserPassword } from '@/components/PasswordInput';
import { useT } from '@/hooks/useT';
import { applySession, useAuthUser } from '@/lib/auth-store';
import { loginPassword } from '@/lib/account-api';
import './local-workspace-login.css';

export default function LocalWorkspaceLogin({children}:{children:ReactNode}) {
  const t=useT();
  const user=useAuthUser();
  const [interactive,setInteractive]=useState(false);
  useEffect(()=>setInteractive(true),[]);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const submitting=useRef(false);
  if(user) return children;
  return <main className="local-workspace-login">
    <h1>{t('登录本机工作台','Sign in to the local workspace')}</h1>
    <p>{t('这个工作台的数据保存在这台电脑上。可用本机管理员或员工账号登录。','This workspace stores its data on this computer. Sign in with its local owner or employee account.')}</p>
    {interactive && <form method="post" onSubmit={async event=>{
      event.preventDefault();
      if(submitting.current)return;
      const fields = new FormData(event.currentTarget);
      const account = String(fields.get('username') ?? '').trim();
      const currentPassword = String(fields.get('password') ?? '');
      submitting.current=true;setBusy(true);setError('');
      try {
        const session=await loginPassword(account,currentPassword);
        if(!await applySession(session.token,session.user)) throw Error('session');
        void rememberBrowserPassword(account,currentPassword);
      } catch {
        setError(t('登录失败，请检查本机账号、密码及本地服务。','Sign-in failed. Check your local account, password and service.'));
      } finally {submitting.current=false;setBusy(false);}
    }}>
      <label>{t('本机账号','Local account')}
        <input className="local-workspace-field" type="email" name="username" autoComplete="username" list="employee-local-accounts" defaultValue="owner@workspace.test" required disabled={busy}/>
      </label>
      <datalist id="employee-local-accounts"><option value="owner@workspace.test"/><option value="employee@workspace.test"/></datalist>
      <label>{t('密码','Password')}<PasswordInput className="local-workspace-field" name="password" autoComplete="current-password" required
        disabled={busy}/></label>
      <p>{t('首次登录的密码保存在本仓库 .password.md 的「本机员工工作台」一节。','Initial passwords are in the local workspace section of this checkout’s .password.md file.')}</p>
      <button className="local-workspace-submit" type="submit" disabled={busy}>{busy?t('正在登录…','Signing in…'):t('登录','Sign in')}</button>
      {error && <p role="alert">{error}</p>}
    </form>}
  </main>;
}
