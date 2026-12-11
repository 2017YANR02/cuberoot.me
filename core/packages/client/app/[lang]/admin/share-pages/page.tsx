'use client';
import { SharePages } from '@app-foundation/employee-workspace/share-pages';
import '@app-foundation/employee-workspace/share-pages.css';
import { shareOrigin, type ShareChange, type SharePage } from '@app-foundation/employee-workspace/share-contract';
import { useT } from '@/hooks/useT';
import { authActions, useAuthUser } from '@/lib/auth-store';
import { authHeaders, handleApi } from '@/lib/admin-api';
import { apiUrl } from '@/lib/api-base';
import { sessionFetch } from '@/lib/session-fetch';

const endpoint = '/v1/workspace/share-pages';
const origins = {
  cuberoot: shareOrigin('https://cuberoot.me', process.env.NODE_ENV !== 'production' ? process.env.NEXT_PUBLIC_SHARE_LOCAL_CUBE_WEB : undefined),
  mira: shareOrigin('https://mira.fans', process.env.NODE_ENV !== 'production' ? process.env.NEXT_PUBLIC_SHARE_LOCAL_MIRA_WEB : undefined),
};
const list = async () => handleApi<{pages: SharePage[]}>(await sessionFetch(apiUrl(endpoint), { headers: authHeaders(false), cache: 'no-store' }));
const save = async (change: ShareChange) => handleApi(await sessionFetch(apiUrl(endpoint), { method: 'POST', headers: authHeaders(), body: JSON.stringify(change) }));

export default function SharePagesPage() {
  const t = useT();
  const user = useAuthUser();
  if (!user) return <section className="employee-share-pages"><h1>{t('HTML 分享页', 'HTML pages')}</h1>
    <button onClick={() => authActions.login()}>{t('登录工作台', 'Sign in to the workspace')}</button></section>;
  return <SharePages key={user.uid ?? user.wcaId} site="cuberoot" origins={origins} list={list} save={save} t={t} />;
}
