'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import PageBackLink from '@/components/PageBackLink';
import { useContext, useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Building2, ChevronRight } from '@app-foundation/icons/lucide';
import { hasTeachingPermission, type TeachingPermission } from '@cuberoot/shared/teaching';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { getSessionToken, loginHref, useAuthUser } from '@/lib/auth-store';
import { getTeachingOrganization, type TeachingOrganizationAccess } from '@/lib/teaching-saas-api';
import { teachingErrorMessage, teachingRoleLabel } from './OrgUi';
import { platformSharedPathname } from '@/lib/platform-navigation';
import { PlatformNavigationContext, PlatformOrganizationContext } from '@/lib/platform-navigation-context';

export function OrgSectionTitle({ children }: { children: ReactNode }) {
  return useContext(PlatformNavigationContext)
    ? <h1 className="org-section-title">{children}</h1>
    : <h2>{children}</h2>;
}

type OrgLink = { section: 'overview' | 'students' | 'academic' | 'practice' | 'organization'; href: string; label: string; permission?: TeachingPermission };

interface Props {
  orgSlug: string;
  children: (organization: TeachingOrganizationAccess) => ReactNode;
}

export default function OrgWorkspace(props: Props) {
  const user = useAuthUser();
  const hosted = useContext(PlatformOrganizationContext);
  const platform = useContext(PlatformNavigationContext);
  if (hosted) {
    // A route transition can briefly keep the previous page under the new shell.
    if (!user || hosted.slug !== props.orgSlug) return null;
    return <main className="org-page" data-workspace>
      <div className="org-content">{props.children(hosted)}</div>
    </main>;
  }
  if (platform && user) return <main className="org-page" aria-busy="true" />;
  return <OrgAccountWorkspace key={`${user?.uid ?? user?.wcaId ?? 'guest'}:${props.orgSlug}`} {...props} user={user} />;
}

function OrgAccountWorkspace({ orgSlug, children, user }: Props & { user: ReturnType<typeof useAuthUser> }) {
  const t = useT();
  const inPlatformShell = useContext(PlatformNavigationContext);
  const pathname = platformSharedPathname(usePathname());
  const [mounted, setMounted] = useState(false);
  const [attempt, retry] = useState(0);
  const [organization, setOrganization] = useState<TeachingOrganizationAccess | null>(null);
  const [error, setError] = useState('');

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    if (!mounted || !user || !getSessionToken()) return;
    let cancelled = false;
    setError('');
    void getTeachingOrganization(orgSlug).then((value) => {
      if (!cancelled) setOrganization(value);
    }).catch((reason: unknown) => {
      if (!cancelled) setError(teachingErrorMessage(reason, t));
    });
    return () => { cancelled = true; };
  }, [attempt, mounted, orgSlug, t, user]);

  if (!mounted) return <main className="org-page" aria-busy="true" />;
  if (!user || !getSessionToken()) {
    return (
      <main className="org-page org-centered">
        <h1>{inPlatformShell ? t('机构工作台', 'Organization workspace') : t('教学管理', 'Teaching')}</h1>
        <p>{t('登录后才能进入机构工作区。', 'Sign in to open an organization workspace.')}</p>
        <AppLink className="org-primary-link" href={loginHref()} prefetch={false}>{t('登录', 'Sign in')}</AppLink>
      </main>
    );
  }
  if (error) return <main className="org-page org-centered">
    <p role="alert">{error}</p>
    <button className="btn-primary" type="button" onClick={() => { setError(''); retry(n => n + 1); }}>{t('重试', 'Retry')}</button>
    {(!inPlatformShell || pathname === `/org/${orgSlug}`) && <PageBackLink fallback="/org" prefetch={false} />}
  </main>;
  if (!organization) return <ClientLoadStatus label={{ zh: '正在加载机构…', en: 'Loading organization…' }} />;

  const links: OrgLink[] = [
    { section: 'overview', href: `/org/${organization.slug}`, label: t('概览', 'Overview') },
    { section: 'organization', href: `/org/${organization.slug}/members`, label: t('成员', 'Members'), permission: 'member:read' },
    { section: 'academic', href: `/org/${organization.slug}/campuses`, label: t('校区', 'Campuses'), permission: 'campus:read' },
    { section: 'academic', href: `/org/${organization.slug}/classes`, label: t('班级', 'Classes'), permission: 'group:read' },
    { section: 'students', href: `/org/${organization.slug}/students`, label: t('学员', 'Students'), permission: 'student:read' },
    { section: 'academic', href: `/org/${organization.slug}/packages`, label: t('课包', 'Packages'), permission: 'package:read' },
    { section: 'academic', href: `/org/${organization.slug}/sessions`, label: t('课次', 'Lessons'), permission: 'session:read' },
    { section: 'practice', href: `/org/${organization.slug}/training`, label: t('训练', 'Training'), permission: 'training:assignment:read' },
    { section: 'practice', href: `/org/${organization.slug}/reports`, label: t('周报', 'Reports'), permission: 'report:read' },
    { section: 'organization', href: `/org/${organization.slug}/operations`, label: t('经营', 'Operations'), permission: 'operations:read' },
    { section: 'organization', href: `/org/${organization.slug}/audit`, label: t('审计', 'Audit'), permission: 'audit:read' },
  ];
  const visibleLinks = links.filter(link => !link.permission || hasTeachingPermission(organization.role, link.permission));
  const current = visibleLinks.find(link => pathname === link.href ||
    (link.section !== 'overview' && pathname.startsWith(link.href + '/')));
  return (
    <main className="org-page">
      <header className="org-header org-workspace-header">
        <AppLink className="org-eyebrow org-breadcrumb" href="/org" prefetch={false}><Building2 size={16} aria-hidden="true" />{t('我的机构', 'My organizations')}<ChevronRight size={14} aria-hidden="true" /></AppLink>
        <div className="org-heading-row">
          <h1>{organization.name}</h1>
          <span className="org-role">{teachingRoleLabel(organization.role, t)}</span>
        </div>
      </header>
      <nav className="org-nav" aria-label={t('机构导航', 'Organization navigation')}>
        {visibleLinks.map((link) => (
          <AppLink key={link.href} href={link.href} aria-current={current === link ? 'page' : undefined} prefetch={false}>{link.label}</AppLink>
        ))}
      </nav>
      <div className="org-content">{children(organization)}</div>
    </main>
  );
}
