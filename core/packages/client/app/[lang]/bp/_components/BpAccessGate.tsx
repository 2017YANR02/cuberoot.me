'use client';

import { useEffect, useState } from 'react';
import { Lock } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import PageBackLink from '@/components/PageBackLink';
import { tr } from '@/i18n/tr';
import { nextQuery, useAuthUser, useIsAdmin } from '@/lib/auth-store';

export default function BpAccessGate({ children }: { children: React.ReactNode }) {
  const isAdmin = useIsAdmin();
  const user = useAuthUser();
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  // Avoid flashing internal business plan content before auth state hydrates.
  if (!mounted) {
    return <main className="bp-gate" aria-busy="true" />;
  }

  if (!isAdmin) {
    return (
      <main className="bp-gate">
        <div className="bp-gate-back"><PageBackLink fallback="/" /></div>
        <div className="bp-gate-body">
          <Lock size={28} strokeWidth={1.6} aria-hidden="true" />
          <h1>{tr({ zh: '仅限管理员访问', en: 'Administrators only' })}</h1>
          <p>{tr({
            zh: '商业计划书为内部资料，仅对管理员账号开放。',
            en: 'The business plan is an internal document available to administrator accounts only.',
          })}</p>
          {!user && (
            <AppLink href={`/account${nextQuery('/bp')}`} prefetch={false} className="bp-gate-signin">
              {tr({ zh: '管理员登录', en: 'Administrator sign in' })}
            </AppLink>
          )}
        </div>
      </main>
    );
  }

  return children;
}
