'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import BackHome from '@/components/BackHome';
import PageHeading from '@/components/PageHeading';
import { CreateSchoolDialog, OrganizationEntry, useOrganizationLink } from '@/components/teaching/OrganizationDirectory';

import { useCallback, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { Building2, ArrowRight, Plus } from '@app-foundation/icons/lucide';
import EnterpriseVerificationAdmin from './_components/EnterpriseVerificationAdmin';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { getSessionToken, loginHref, useAuthUser, hasAdminAccess } from '@/lib/auth-store';
import {
  listTeachingOrganizations,
  type TeachingOrganizationAccess,
} from '@/lib/teaching-saas-api';
import { MutationMessage, teachingErrorMessage, teachingRoleLabel } from './_components/OrgUi';
import { PlatformNavigationContext } from '@/lib/platform-navigation-context';
import { useQueryState, parseAsString } from 'nuqs';
import { usePathname } from 'next/navigation';
import { platformPathname } from '@/lib/platform-navigation';
import { subscribeEntryNavigation } from '@/lib/entry-navigation';
import { replaceHash } from '@/lib/url_hash';

export default function OrganizationsPage() {
  const user = useAuthUser();
  return <OrganizationsAccountPage key={user?.uid ?? user?.wcaId ?? 'guest'} user={user} />;
}

function OrganizationsAccountPage({ user }: { user: ReturnType<typeof useAuthUser> }) {
  const t = useT();
  const inPlatformShell = useContext(PlatformNavigationContext);
  const pathname = usePathname();
  const adminRoute = platformPathname(pathname) === '/platform/admin/organization-verification';
  const [view, setView] = useQueryState('view', parseAsString.withDefault(''));
  const [create, setCreate] = useQueryState('create', parseAsString);
  const hash = useSyncExternalStore(subscribeEntryNavigation, () => window.location.hash, () => '');
  const consumeRequest = useCallback(() => {
    if (hash === '#create-enterprise') replaceHash('');
    if (create === '1') void setCreate(null);
  }, [hash, create, setCreate]);
  const navigate = useOrganizationLink();
  const [mounted, setMounted] = useState(false);
  const [organizations, setOrganizations] = useState<TeachingOrganizationAccess[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try { setOrganizations(await listTeachingOrganizations()); }
    catch (reason) { setLoadError(teachingErrorMessage(reason, t)); }
    finally { setLoading(false); }
  }, [t]);

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    // Preserve the former management deep link while keeping the creation flow separate.
    if (mounted && inPlatformShell && hasAdminAccess(user) && !view && hash === '#enterprise-admin') void setView('admin');
  }, [mounted, inPlatformShell, user, view, setView, hash]);
  useEffect(() => {
    if (mounted && !inPlatformShell && user && getSessionToken()) void load();
    else if (mounted) setLoading(false);
  }, [load, mounted, user, inPlatformShell]);

  useEffect(() => {
    if (!mounted || !user || !getSessionToken() || inPlatformShell || view || loading || loadError) return;
    if (hash === '#create-enterprise' || create === '1') {
      setCreating(true);
      consumeRequest();
    }
  }, [mounted, user, inPlatformShell, view, loading, loadError, hash, create, consumeRequest]);

  if (!mounted) return <main className="org-page" aria-busy="true" />;
  if (!user || !getSessionToken()) {
    return (
      <main className={inPlatformShell ? 'org-page org-centered org-entry' : 'org-page org-centered'}>
        {inPlatformShell ? <h1>{t('机构工作台', 'Organization workspace')}</h1>
          : <PageHeading>{t('机构工作台', 'Organization workspace')}</PageHeading>}
        <p className="org-lead">{t('登录后可以添加学员、排课和布置训练。个人老师也可以使用。', 'Sign in to add students, schedule lessons and assign practice, on your own or with a team.')}</p>
        <AppLink className={inPlatformShell ? 'btn-primary org-primary-link' : 'org-primary-link'} href={loginHref()} prefetch={false}>{t('登录', 'Sign in')}</AppLink>
      </main>
    );
  }
  if (view === 'admin' || adminRoute || (inPlatformShell && !view && hasAdminAccess(user) && hash === '#enterprise-admin')) return <main className="org-page">
    <h1>{t('机构认证管理', 'Organization verification management')}</h1>
    {!adminRoute && <AppLink href="/org" className="org-secondary-button" prefetch={false}>{t('返回机构', 'Back to organizations')}</AppLink>}
    {hasAdminAccess(user) ? <EnterpriseVerificationAdmin /> : <p role="status">{t('无权访问此管理区。', 'You do not have access to this administration area.')}</p>}
  </main>;

  if (inPlatformShell) return <OrganizationEntry owner={String(user.uid ?? user.wcaId)}
    createRequested={hash === '#create-enterprise' || create === '1'} consumeRequest={consumeRequest} />;

  return (
    <main className="org-page org-directory">
      <header className="org-directory-header"><BackHome /><span className="org-feature-icon"><Building2 size={28} aria-hidden="true" /></span><div><h1>{t('我的机构', 'My organizations')}</h1></div></header>
      <p className="org-lead">{t('个人老师可以用自己的名字创建工作台，开始教学无需企业认证。', 'Independent teachers can use their own name. Enterprise verification is optional for teaching.')}</p>

      <section className="org-section">
        {loading ? <ClientLoadStatus /> : loadError ? <><MutationMessage message={loadError} error /><button type="button" className="org-secondary-button" onClick={() => void load()}>{t('重新加载机构列表', 'Retry')}</button></> : organizations.length === 0 ? (
          <p className="org-empty">{t('还没有机构，创建后就能添加第一位学员。', 'Create an organization to add your first student.')}</p>
        ) : (
          <div className="org-list">
            {organizations.map((organization) => (
              <AppLink className="org-tool-link org-enterprise-card" data-site-surface="panel" href={`/org/${organization.slug}`} key={organization.id} prefetch={false}>
                <span><strong>{organization.name}</strong><span className="org-enterprise-meta">{t('你的身份：', 'Your role: ')}{teachingRoleLabel(organization.role, t)}</span></span>
                <span className="org-enterprise-action">{t('进入工作台', 'Open workspace')}<ArrowRight size={18} aria-hidden="true" /></span>
              </AppLink>
            ))}
          </div>
        )}
      </section>

      {!loading && !loadError && <section id="create-enterprise" className="org-section">
        <button type="button" className={organizations.length ? 'btn-secondary' : 'btn-primary'}
          aria-haspopup="dialog" onClick={() => setCreating(true)}>
          <Plus size={18} aria-hidden />{organizations.length ? t('新增机构', 'Add organization') : t('创建机构', 'Create organization')}
        </button>
        {creating && <CreateSchoolDialog onCreated={school => {
          setOrganizations(items => [...items.filter(item => item.id !== school.id), school]);
          setCreating(false);
          navigate(school);
        }} onClose={() => setCreating(false)} />}
      </section>}

      {hasAdminAccess(user) && <EnterpriseVerificationAdmin />}
    </main>
  );
}
