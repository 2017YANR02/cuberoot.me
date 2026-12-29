'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeftRight } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import PageBackLink from '@/components/PageBackLink';
import WorkspaceNavigationShell from '@/components/WorkspaceNavigationShell';
import { teachingErrorMessage, teachingRoleLabel } from '@/components/teaching/TeachingUi';
import { OrganizationChooser } from '@/components/teaching/OrganizationDirectory';
import { useT } from '@/hooks/useT';
import { subscribeToHashChanges } from '@/hooks/useHashHighlight';
import { useEntryRouter } from '@/hooks/useEntryRouter';
import { PlatformOrganizationContext } from '@/lib/platform-navigation-context';
import { platformSharedPathname } from '@/lib/platform-navigation';
import { getTeachingOrganization, TeachingApiError, type TeachingOrganizationAccess } from '@/lib/teaching-saas-api';
import { rememberOrganization, organizationHomeHref } from '@/lib/teaching/organization-entry';
import { useOrganizationNavigation } from './organization-navigation';
import { PlatformState } from './PlatformState';
import './platform-organization.css';

type Props = {
  owner: string;
  orgSlug: string;
  pathname: string;
  parentHref: string;
  headerStart: ReactNode;
  headerAction: ReactNode;
  children: ReactNode;
};

// Keyed by owner and slug in PlatformShell. Keep the navigation mounted across
// section changes and verify the membership again before showing each page.
export default function PlatformOrganizationStudio({ owner, orgSlug, pathname, parentHref, headerStart, headerAction, children }: Props) {
  const t = useT();
  const [access, setAccess] = useState<{ path: string; organization?: TeachingOrganizationAccess; error?: unknown }>();
  const [attempt, setAttempt] = useState(0);
  const [choosing, setChoosing] = useState(false);
  const workspace = useRef<HTMLDivElement>(null);
  const dirty = useRef(new Set<HTMLFormElement | HTMLInputElement | HTMLTextAreaElement>());
  const router = useEntryRouter();
  const base = organizationHomeHref(orgSlug);
  const active = access?.organization;
  const switchLabel = t('我的机构', 'My organizations');
  const role = active && teachingRoleLabel(active.role, t);
  const roleLabel = active?.status === 'archived' ? t(`${role}（已归档）`, `${role} (archived)`)
    : active && active.status !== 'active' ? t(`${role}（已停用）`, `${role} (suspended)`) : role;
  const switchTitle = active && `${switchLabel} ${active.name} ${roleLabel}`;
  const items = useOrganizationNavigation(active);
  // The student ledger has its own permission. Finance can inspect a package
  // without being granted access to the student's profile or conversations.
  const destination = (path: string) => {
    if (path !== base && !path.startsWith(base + '/')) return undefined;
    if (/^\/org\/[^/]+\/students\/[^/]+\/packages$/.test(path)) return items.find(item => item.id === 'packages');
    return items.find(item => item.href === path || (item.id !== 'home' && path.startsWith(item.href + '/')));
  };
  const current = destination(pathname);
  const fallback = destination(platformSharedPathname(parentHref)) ? parentHref
    : '/platform' + (current?.href ?? base);
  const sections = {
    overview: '', academic: t('教务', 'Academics'), teaching: t('教学', 'Teaching'), organization: t('机构', 'Organization'),
  };
  const headings = new Map(items.flatMap((item, index) => item.section !== items[index - 1]?.section
    ? [[item.href, sections[item.section]] as const] : []));

  useEffect(() => {
    setChoosing(false);
    dirty.current.clear();
    let alive = true;
    let version = 0;
    const check = async () => {
      const seq = ++version;
      try {
        const organization = await getTeachingOrganization(orgSlug);
        if (!alive || seq !== version) return;
        if (organization.slug !== orgSlug) {
          setAccess({ path: pathname, error: new TeachingApiError('PERMISSION_DENIED', 403, 'Organization mismatch') });
          return;
        }
        rememberOrganization(owner, organization);
        setAccess({ path: pathname, organization });
      } catch (error) {
        if (!alive || seq !== version) return;
        setAccess(previous => {
          // Do not discard an existing form on a transient background failure.
          if (previous?.path === pathname && previous.organization
              && !(error instanceof TeachingApiError && [401, 403, 404].includes(error.status))) return previous;
          return { path: pathname, error };
        });
      }
    };
    const recheck = () => { if (document.visibilityState === 'visible') void check(); };
    void check();
    document.addEventListener('visibilitychange', recheck);
    return () => { alive = false; document.removeEventListener('visibilitychange', recheck); };
  }, [owner, orgSlug, pathname, attempt]);

  const verification = items.find(item => item.id === 'verification')?.href;
  useEffect(() => {
    if (!verification || pathname !== base || access?.path !== pathname) return;
    const followLegacyLink = () => {
      if (window.location.hash !== '#enterprise-verification') return;
      const lang = window.location.pathname.startsWith('/zh/') ? '/zh' : '';
      router.replace(lang + verification);
    };
    followLegacyLink();
    return subscribeToHashChanges(followLegacyLink);
  }, [access?.path, base, pathname, router, verification]);
  const checkMembership = useCallback((list: TeachingOrganizationAccess[]) => {
    setAccess(previous => {
      const org = previous?.organization;
      if (!org) return previous;
      const membership = list.find(item => item.id === org.id && item.slug === org.slug);
      if (!membership) return { path: previous.path, error: new TeachingApiError('ORGANIZATION_NOT_FOUND', 404, 'Permission revoked') };
      return { path: previous.path, organization: membership };
    });
  }, []);

  const retry = () => { setAccess(undefined); setAttempt(n => n + 1); };
  const choose = () => setChoosing(true);
  // Controlled forms may save or discard without a native reset event. Ask their
  // current state at navigation time, and keep tracking ordinary forms by reset.
  const canLeave = () => (!workspace.current?.querySelector('[data-org-dirty="true"]')
    && ![...dirty.current].some(field => field.isConnected && (field instanceof HTMLFormElement || field.value)))
    || window.confirm(t('当前页面有尚未保存的填写内容。放弃修改并切换机构？',
      'This page has unsaved changes. Discard them and switch schools?'));
  const detail = pathname !== base && current?.href !== pathname;
  const failed = access?.path === pathname && access.error;
  const unavailable = failed instanceof TeachingApiError && [403, 404].includes(failed.status);
  return <WorkspaceNavigationShell className="platform-organization-studio" contentAs="div"
    mainClassName="platform-organization-main" headerAction={headerAction}
    headerStart={<>
      {headerStart}
      {active && <span className="org-header-identity">
        <strong title={active.name}>{active.name}</strong>
        <span>{roleLabel}</span>
      </span>}
    </>}
    labels={{
      navigation: t('机构导航', 'School navigation'),
      show: t('展开侧栏', 'Expand sidebar'), hide: t('收起侧栏', 'Collapse sidebar'),
      openMobile: t('打开导航', 'Open navigation'), closeMobile: t('关闭导航', 'Close navigation'),
    }}
    showNavigation={!!active}
    items={active ? [
      { id: 'switch', href: '/org', icon: <ArrowLeftRight size={18} aria-hidden />, label: active.name, badge: roleLabel },
      ...items.map(item => ({ ...item, active: item.id === current?.id })),
    ] : []}
    renderLink={props => props.href === '/org' && active
      ? <button type="button" className={`${props.className} org-switch-sidebar`} aria-haspopup="dialog"
          title={switchTitle} aria-label={switchTitle} onClick={() => { props.onClick?.(); choose(); }}>
          {props.children}
        </button>
      : <>
        {headings.get(props.href) && <span className="org-nav-label">{headings.get(props.href)}</span>}
        <AppLink {...props} prefetch={false} />
      </>}>
    {active && <button type="button" className="org-switch org-switch-compact"
        aria-label={switchTitle} aria-haspopup="dialog" onClick={choose}>
      <strong title={active.name}>{active.name}</strong>
      <span>{roleLabel}</span>
      <span className="org-switch-action">{switchLabel}<ArrowLeftRight size={15} aria-hidden /></span>
    </button>}
    {access?.path !== pathname ? <PlatformState kind="loading" />
      : active && !current ? <PlatformState kind="permission" permissionHref={base} permissionLabel={t('返回工作台', 'Back to workspace')}
          message={t('当前身份无权访问此页面。', 'Your role does not have access to this page.')} />
      : active ? <PlatformOrganizationContext value={active}>
        {detail && <PageBackLink className="org-detail-back" fallback={fallback}
          acceptEntry={href => !!destination(platformSharedPathname(href))} />}
        <div ref={workspace} className="org-workspace-content" key={[owner, active.id, active.role, active.status].join(':')}
          onChangeCapture={event => {
            const target = event.target;
            if (target instanceof HTMLInputElement && target.type === 'search') return;
            if (!(target instanceof HTMLElement) || target.closest('[role="search"],[role="dialog"],[data-org-dirty]')) return;
            const form = target.closest('form');
            if (form) dirty.current.add(form);
            else if (target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement && target.type === 'text') {
              if (target.value) dirty.current.add(target);
              else dirty.current.delete(target);
            }
          }}
          onResetCapture={event => { if (event.target instanceof HTMLFormElement) dirty.current.delete(event.target); }}>
          {children}
        </div>
      </PlatformOrganizationContext> : unavailable ? null : <main className="org-studio-error">
        <p role="alert">{teachingErrorMessage(failed, t)}</p>
        <div className="org-studio-actions">
          <button type="button" className="btn-secondary" onClick={retry}>{t('重试', 'Retry')}</button>
          <button type="button" className="btn-primary" onClick={choose}>{switchLabel}</button>
        </div>
      </main>}
    {(choosing || unavailable) && <OrganizationChooser organization={active} onClose={() => setChoosing(false)}
      canLeave={canLeave} onLoaded={checkMembership} inline={unavailable} />}
  </WorkspaceNavigationShell>;
}
