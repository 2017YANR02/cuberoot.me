'use client';

import { lazy, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Bell, BookOpen, Bookmark, CalendarCheck, CalendarDays, ChartNoAxesColumn, GraduationCap, LayoutDashboard, NotebookPen, QrCode, Target, Wallet } from '@app-foundation/icons/lucide';
import HomeworkNotice from '@/components/teaching/HomeworkNotice';
import BackHome from '@/components/BackHome';
import HomeNavigation from '@/components/HomeNavigation';
import LangToggle from '@/components/LangToggle';
import { readCurrentEntrySnapshot, subscribeEntryNavigation } from '@/lib/entry-navigation';
import PageBackLink from '@/components/PageBackLink';
import WorkspaceNavigationShell from '@/components/WorkspaceNavigationShell';
import AppLink from '@/components/AppLink';
import { CompactSelect } from '@/components/CompactSelect';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { nextQuery, useAuthUser, useIsAdmin } from '@/lib/auth-store';
import { platformCourseCheckoutHref, isPlatformCourseClassroom, isPlatformInstructorApplication, isPlatformInstructorCourseEditor, platformParentHref, PLATFORM_PUBLIC_NAV } from '@/lib/platform-routes';
import { PLATFORM_ADMIN_NAV, PLATFORM_SECTION_NAV, platformAdminNavigationState, platformNavigationState, platformPathname, platformSharedPathname, platformWorkspaceRoutes } from '@/lib/platform-navigation';
import { useInstructorNavigation } from './instructor-navigation';
import { PlatformRoleSwitch } from './PlatformRoleSwitch';
import { PlatformEntryRolesContext, PlatformNavigationContext, PlatformInstructorAccessRefreshContext, type EntryRoles } from '@/lib/platform-navigation-context';
import { PlatformAccountMenu } from './PlatformAccountMenu';
import { PlatformState } from './PlatformState';
import './platform.css';
import './platform-instructor.css';
import './platform-library.css';

const OrganizationStudio = lazy(() => import('./PlatformOrganizationStudio'));

// Sign-in may resume an explicit course checkout, but the navigation trail must never replay it.
function readPlatformLoginTarget() {
  const snapshot = readCurrentEntrySnapshot();
  if (snapshot && platformNavigationState(snapshot).definition?.area === 'organization') {
    // Resume a create dialog after signing in, without retaining the intent in back navigation.
    const create = new URLSearchParams(window.location.search).get('create');
    if (create === '1' || create === 'template') {
      const url = new URL(snapshot, window.location.origin);
      url.searchParams.set('create', create);
      return url.pathname + url.search + url.hash;
    }
  }
  if (snapshot && new URLSearchParams(window.location.search).get('checkout') === '1'
      && platformNavigationState(snapshot).definition?.id === 'course-detail') {
    const courseId = platformPathname(snapshot).split('/').at(-1)!;
    return (snapshot.startsWith('/zh/') ? '/zh' : '') + platformCourseCheckoutHref(decodeURIComponent(courseId));
  }
  return snapshot;
}

function PlatformLogin({ pathname }: { pathname: string }) {
  const t = useT();
  const current = useSyncExternalStore(subscribeEntryNavigation, readPlatformLoginTarget, () => null);
  const target = current && platformPathname(current) === platformPathname(pathname) ? current : pathname;
  return <AppLink className="btn-primary platform-header-login" href={`/account${nextQuery(target)}`} prefetch={false}>
    {t('登录', 'Sign in')}
  </AppLink>;
}

function HomeAvatar({ name, avatar }: { name: string; avatar: string }) {
  const [loaded, setLoaded] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // Cached images may have loaded or failed before React hydrated the header.
    if (image.current?.complete) setLoaded(image.current.naturalWidth > 0);
  }, []);
  return <span className="platform-home-avatar" aria-hidden>
    <span hidden={loaded}>{Array.from(name?.trim() || '?')[0]?.toUpperCase()}</span>
    {avatar && <img ref={image} src={avatar} alt="" hidden={!loaded} onLoad={event => setLoaded(event.currentTarget.naturalWidth > 0)} onError={() => setLoaded(false)} />}
  </span>;
}

const sectionIcons: Record<string, typeof BookOpen> = {
  overview: LayoutDashboard, learning: BookOpen, teaching: GraduationCap, operations: CalendarDays, commerce: Wallet, qr: QrCode,
  'account-courses': BookOpen, progress: ChartNoAxesColumn, skills: Target,
  'account-notes': NotebookPen, 'account-favorites': Bookmark, 'school-learning': CalendarCheck,
};
type SectionItem = { id: string; href: string; label: { zh: string; en: string } };

function PlatformSecondaryNav({ items, active, label, className = '', personal = false }: {
  items: readonly SectionItem[]; active?: string | null; label: string; className?: string; personal?: boolean;
}) {
  const t = useT();
  const lang = useLang();
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navRef.current;
    const selected = nav?.querySelector('[aria-current="page"]');
    if (!nav || !selected) return;
    const align = () => {
      if (nav.scrollWidth <= nav.clientWidth) return;
      const bounds = nav.getBoundingClientRect();
      const item = selected.getBoundingClientRect();
      if (item.left < bounds.left) nav.scrollLeft += item.left - bounds.left;
      else if (item.right > bounds.right) nav.scrollLeft += item.right - bounds.right;
    };
    align();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(align);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [active, items.length, lang]);
  if (!items.length) return null;
  const links = items.map(item => {
    const Icon = (personal || className === 'platform-admin-group-nav') && sectionIcons[item.id];
    return <AppLink key={item.id} href={item.href} prefetch={false} scroll={personal}
      aria-current={item.id === active ? 'page' : undefined}>
      {Icon && <Icon size={17} aria-hidden />}{t(item.label.zh, item.label.en)}
    </AppLink>;
  });
  return <nav ref={navRef} className={personal ? 'platform-workspace-nav' : `platform-context-nav ${className}`} aria-label={label}>
    {links}
  </nav>;
}

export function PlatformShell({ children, shared = false }: { children: ReactNode; shared?: boolean }) {
  const hasShell = useContext(PlatformNavigationContext);
  // Shared rewrites can retain the previous route layout while the destination loads.
  // The nearest existing frame owns chrome; retained layouts contribute content only.
  return hasShell ? children : <PlatformShellContent shared={shared}>{children}</PlatformShellContent>;
}

function PlatformShellContent({ children, shared }: { children: ReactNode; shared: boolean }) {
  const pathname = usePathname();
  const t = useT();
  const lang = useLang() === 'en' ? 'en' : 'zh';
  const user = useAuthUser();
  const isAdmin = useIsAdmin();
  const [accountOpen, setAccountOpen] = useState(false);
  const [verified, setInstructorAccess] = useState<{ owner: string; scope: string; active: boolean; application?: string; failed?: boolean } | null>(null);
  const [instructorRevision, setInstructorRevision] = useState(0);
  const refreshInstructorAccess = useCallback(() => {
    setInstructorAccess(null);
    setInstructorRevision(value => value + 1);
  }, []);
  const owner = user ? String(user.uid ?? user.wcaId) : '';
  const { primary, secondary, definition } = useMemo(() => platformNavigationState(pathname), [pathname]);
  const home = definition?.id === 'home';
  const library = primary === 'learning';
  const studioItems = useInstructorNavigation();
  const roleHome = home || definition?.id === 'teacher-apply' || definition?.id === 'organization-admission';
  useEffect(() => { setAccountOpen(false); }, [pathname, owner]);
  const admin = isAdmin ? platformAdminNavigationState(definition) : null;
  const instructorWorkspace = definition?.area === 'instructor' && !isPlatformInstructorApplication(definition.id);
  const instructorCourseEditor = isPlatformInstructorCourseEditor(definition?.id);
  const instructorStudio = instructorWorkspace && !instructorCourseEditor;
  const organizationWorkspace = definition?.area === 'organization';
  const orgPath = organizationWorkspace ? platformSharedPathname(pathname) : '';
  const orgSlug = orgPath.split('/')[2];
  const focusMode = isPlatformCourseClassroom(definition?.id) || instructorCourseEditor
    || definition?.id === 'teacher-apply-start' || definition?.id === 'admin-course';
  const privateWorkspace = definition?.area === 'admin' || organizationWorkspace;
  const workspaceParent = privateWorkspace
    ? platformParentHref(platformPathname(pathname).split('/').slice(2).filter(Boolean).map(decodeURIComponent))
    : '/';
  const workspaceFallback = workspaceParent === '/platform' ? '/' : workspaceParent;
  const checkInstructor = Boolean(owner) && (!focusMode || instructorWorkspace);
  const accessScope = home ? 'entry' : instructorWorkspace ? 'studio'
    : organizationWorkspace ? (orgSlug ? 'organization' : 'directory') : 'public';
  const instructorAccess = verified?.scope === accessScope ? verified : null;
  useEffect(() => {
    if (!checkInstructor) return;
    const controller = new AbortController();
    setInstructorAccess(null);
    void Promise.resolve().then(async () => {
      if (controller.signal.aborted) return;
      const { loadPlatformResource } = await import('@/lib/platform-gateway');
      if (controller.signal.aborted) return;
      return loadPlatformResource('instructor-application', { params: {}, signal: AbortSignal.any([controller.signal, AbortSignal.timeout(6000)]) });
    })
      .then(result => {
        if (!result || controller.signal.aborted) return;
        const item = result.items[0];
        const state = item?.data?.instructorStatus;
        setInstructorAccess({ owner, scope: accessScope, active: state === 'active',
          application: state === 'suspended' || state === 'archived' ? state : item?.status ?? undefined });
      })
      .catch(() => { if (!controller.signal.aborted) setInstructorAccess({ owner, scope: accessScope, active: false, failed: true }); });
    return () => controller.abort();
  }, [owner, checkInstructor, instructorRevision, accessScope]);
  const isInstructor = checkInstructor && instructorAccess?.owner === owner && instructorAccess.active;
  const [teachingRevision, setTeachingRevision] = useState(0);
  const [roles, setRoles] = useState<{ owner: string; scope: string; organization?: boolean; organizations?: EntryRoles['organizations']; learner?: boolean; learnerSelf?: boolean; timedOut: boolean } | null>(null);
  const checkRoles = !focusMode && Boolean(owner);
  const checkLearner = home || library;
  useEffect(() => {
    if (!owner) { setRoles(null); return; }
    if (!checkRoles) return;
    let current = true;
    // Staff and learner lookups are independent. A slow lookup must not hide a known role.
    let organization: boolean | undefined;
    let organizations: EntryRoles['organizations'];
    let learner: boolean | undefined = checkLearner ? undefined : false;
    let learnerSelf: boolean | undefined;
    let timedOut = false;
    const update = () => {
      if (!current) return;
      setRoles(previous => {
        const same = previous?.owner === owner && previous.scope === accessScope;
        return { owner, scope: accessScope, organization: organization ?? (same && !timedOut ? previous.organization : undefined),
          organizations: accessScope === 'directory' ? organizations : undefined,
          learner: learner ?? (same && !timedOut ? previous.learner : undefined),
          learnerSelf: learnerSelf ?? (same && !timedOut ? previous.learnerSelf : undefined), timedOut };
      });
    };
    const timeout = window.setTimeout(() => { timedOut = true; update(); }, 6000);
    const teaching = Promise.resolve().then(() => current ? import('@/lib/teaching-saas-api') : null);
    void Promise.allSettled([
      teaching.then(async api => {
        if (!current || !api) return;
        organizations = await api.listTeachingOrganizations();
        organization = organizations.some(item => item.status === 'active');
        update();
      }),
      teaching.then(async api => {
        if (!current || !api || !checkLearner) return;
        const contexts = await api.listTeachingLearningContexts();
        learner = contexts.length > 0;
        learnerSelf = contexts.some(context => context.relationships?.some(relation => relation.kind === 'student'));
        update();
      }),
    ]).then(() => {
      window.clearTimeout(timeout);
      if (organization === undefined || learner === undefined) { timedOut = true; update(); }
    });
    return () => { current = false; window.clearTimeout(timeout); };
  }, [owner, checkRoles, checkLearner, teachingRevision, accessScope]);
  const mine = roles?.owner === owner && roles.scope === accessScope ? roles : null;
  const waitingForRole = Boolean(owner && checkRoles && (mine?.organization === undefined || mine?.learner === undefined));
  const instructorFailed = instructorAccess?.owner === owner && instructorAccess.failed;
  const application = instructorAccess?.owner === owner && !isInstructor ? instructorAccess.application : undefined;
  const applicationLabel = application === 'pending' ? t('讲师申请进度', 'Instructor application status')
    : application === 'rejected' ? t('修改讲师申请', 'Revise instructor application')
    : application === 'withdrawn' || application === 'archived' ? t('重新申请讲师', 'Reapply to teach')
    : application === 'suspended' || application === 'approved' ? t('查看讲师身份', 'Instructor status') : undefined;
  const sections = admin?.group.items ?? (primary && primary !== 'organizations'
    ? PLATFORM_SECTION_NAV[primary].filter(item => user || item.id !== 'community-mine') : []);
  const workspaceRoutes = platformWorkspaceRoutes(definition, Boolean(user), isAdmin);
  const libraryLabel = t('我的学习', 'My learning');
  const libraryItems: SectionItem[] = workspaceRoutes.map(item => ({ id: item.id, href: `/platform/${item.pattern}`, label: item.title }));
  if (mine?.learner) libraryItems.push({ id: 'school-learning', href: '/learn', label: { zh: '机构学习', en: 'School learning' } });
  const workspaceNav = library && workspaceRoutes.length > 0 && <div className="platform-library-heading">
    <strong>{libraryLabel}</strong>
    <PlatformSecondaryNav personal active={secondary} label={libraryLabel}
      items={libraryItems} />
  </div>;
  const contextNav = <PlatformSecondaryNav items={sections} active={admin?.secondary ?? secondary}
    label={t('当前栏目功能', 'Current section navigation')} className={admin ? 'platform-admin-context-nav' : ''} />;
  const Content = shared ? 'div' : 'main';

  const instructorDenied = instructorWorkspace && Boolean(owner) && instructorAccess?.owner === owner && !isInstructor;
  const instructorChecking = instructorWorkspace && Boolean(owner) && instructorAccess?.owner !== owner;
  const guardedContent = instructorChecking ? <PlatformState kind="loading" />
    : instructorWorkspace && instructorFailed ? <PlatformState kind="error" title={t('无法确认讲师身份', 'Could not verify instructor status')} onRetry={refreshInstructorAccess}
        action={instructorCourseEditor ? { href: '/platform', label: t('学习空间', 'Learning home') } : undefined} />
    : instructorDenied ? <PlatformState kind="permission" message={t('当前账号没有有效讲师身份。', 'This account does not have an active instructor role.')} permissionHref="/platform/teachers/apply" permissionLabel={t('查看讲师身份', 'View instructor status')} /> : children;
  const entryRoles = useMemo<EntryRoles>(() => ({
    instructor: !owner ? 'none' : instructorAccess?.owner !== owner ? 'checking' : instructorFailed ? 'failed'
      : isInstructor ? 'active' : application === 'pending' ? 'pending' : 'none',
    organization: owner && checkRoles ? mine?.organization : false, organizations: mine?.organizations,
    learner: Boolean(mine?.learner), learnerSelf: mine?.learnerSelf,
    learnerFailed: !!mine?.timedOut && mine.learner === undefined,
    checking: waitingForRole && !mine?.timedOut, failed: waitingForRole && !!mine?.timedOut,
    retry: () => {
      if (instructorFailed) refreshInstructorAccess();
      if (waitingForRole) setTeachingRevision(value => value + 1);
    },
  }), [owner, instructorAccess, instructorFailed, isInstructor, application, mine, checkRoles, waitingForRole, refreshInstructorAccess]);
  const space = instructorStudio ? 'instructor' : organizationWorkspace ? 'organization'
    : definition?.area === 'admin' ? 'admin' : 'learning';
  const roleSwitch = <PlatformEntryRolesContext value={entryRoles}>
    <PlatformRoleSwitch key={owner + ':' + pathname} current={space} admin={isAdmin} />
  </PlatformEntryRolesContext>;
  const pageContent = <PlatformInstructorAccessRefreshContext value={refreshInstructorAccess}>
    <PlatformEntryRolesContext value={entryRoles}>{guardedContent}</PlatformEntryRolesContext>
  </PlatformInstructorAccessRefreshContext>;
  const brand = <BackHome homeOnly className="platform-masthead-brand" />;
  // These are siblings: only the logo returns to the main site, even with a recorded entry.
  const start = <>{brand}{roleSwitch}</>;
  const accountActions = <div className="home-navigation-actions platform-home-header-actions">
    {user ? <>
      <AppLink className="platform-home-icon platform-header-messages" href="/platform/notifications" aria-label={t('消息', 'Messages')} prefetch={false}><Bell aria-hidden /></AppLink>
      <CompactSelect key={owner} open={accountOpen} onOpenChange={setAccountOpen} unstyledTrigger className="platform-home-account"
        triggerClassName="platform-home-icon" popupClassName="platform-account-menu" align="end"
        ariaLabel={t('我的账号', 'My account')} label={<HomeAvatar key={user.avatar} name={user.name} avatar={user.avatar} />}
        items={[]} onChange={() => {}} panelContent={<PlatformAccountMenu name={user.name} applicationLabel={applicationLabel}
          close={() => setAccountOpen(false)} />} />
    </> : <PlatformLogin pathname={pathname} />}
  </div>;
  const explore = <nav aria-label={t('发现更多', 'Explore more')}>
    <AppLink href="/platform/paths" prefetch={false}>{t('学习路径', 'Learning paths')}</AppLink>
    <AppLink href="/platform/leaderboard" prefetch={false}>{t('学习榜', 'Learning leaderboard')}</AppLink>
    <AppLink href="/platform/news" prefetch={false}>{t('资讯', 'News')}</AppLink>
  </nav>;
  const header = <HomeNavigation className="platform-home-header" navigationLabel={t('学习导航', 'Learning navigation')}
    navigationKey={pathname} selected={primary} sections={PLATFORM_PUBLIC_NAV.map(({ id, href, label }) => ({
      id, title: label,
      href: id === 'learning' && !user ? '/account' + nextQuery((lang === 'zh' ? '/zh' : '') + href) : href,
    }))}
    brand={start} drawerBrand={brand} drawerActions={<div className="platform-drawer-links">
      {!user && <AppLink href="/platform/skills" prefetch={false}>{t('技术档案', 'Skills')}</AppLink>}
      {explore}
    </div>}
    actions={accountActions} />;
  const footer = <footer className="platform-home-more platform-shared-footer">
    {explore}
    <nav aria-label={t('入驻与帮助', 'Join and support')}>
      {!user && <>
        <AppLink href="/platform/membership" prefetch={false}>{t('会员权益', 'Course membership')}</AppLink>
        <AppLink href="/platform/account/invites" prefetch={false}>{t('兑换码', 'Redemption codes')}</AppLink>
        <LangToggle />
      </>}
      {(!user || (instructorAccess?.owner === owner && !isInstructor && !instructorFailed)) && <AppLink href="/platform/teachers/apply" prefetch={false}>
        {applicationLabel ?? t('讲师入驻', 'Teach on CubeRoot')}
      </AppLink>}
      {(!user || mine?.organization === false) && <AppLink href="/platform/organizations/join" prefetch={false}>{t('机构入驻', 'Register an organization')}</AppLink>}
      <AppLink href="/contact" prefetch={false}>{t('帮助与咨询', 'Help and contact')}</AppLink>
      <AppLink href="/platform/about" prefetch={false}>{t('关于魔方根', 'About CubeRoot')}</AppLink>
    </nav>
  </footer>;
  if (organizationWorkspace && orgSlug && owner) {
    const headerStart = <div className="platform-space-brand">{start}</div>;
    return <PlatformNavigationContext value={true}>
      <div className="platform-shell platform-organization-studio-shell">
        <Suspense fallback={<>
          <header className="platform-private-header" data-site-surface="heading">{headerStart}{accountActions}</header>
          <PlatformState kind="loading" />
        </>}>
          <OrganizationStudio key={owner + ':' + orgSlug} owner={owner} orgSlug={orgSlug} pathname={orgPath}
            headerStart={headerStart} headerAction={accountActions} parentHref={workspaceFallback}>
            {pageContent}
          </OrganizationStudio>
        </Suspense>
      </div>
    </PlatformNavigationContext>;
  }
  if (instructorStudio) {
    const accessKnown = instructorAccess?.owner === owner;
    return <PlatformNavigationContext value={true}><div className="platform-shell platform-instructor-studio-shell">
      <WorkspaceNavigationShell className="platform-instructor-studio" mainClassName="platform-main platform-instructor-studio-main" contentAs={Content}
        headerStart={<div className="platform-space-brand">{start}</div>} headerAction={accountActions} showNavigation={Boolean(owner) && accessKnown && Boolean(isInstructor)} items={isInstructor ? studioItems.map(item=>({...item,active:item.id===definition?.id})) : []}
        labels={{ navigation:t('讲师工作台导航','Instructor studio navigation'), show:t('展开侧栏','Expand sidebar'), hide:t('收起侧栏','Collapse sidebar'), openMobile:t('打开导航','Open navigation'), closeMobile:t('关闭导航','Close navigation') }}
        renderLink={props=><AppLink {...props} prefetch={false} scroll={false}/>}
      >{pageContent}</WorkspaceNavigationShell>
    </div></PlatformNavigationContext>;
  }

  return <PlatformNavigationContext value={true}>
    <div data-admin-workspace={!!admin && !focusMode || undefined} className={`platform-shell${shared ? ' platform-shell--shared' : ''}${home ? ' platform-home-shell' : ''}`}>
      {!focusMode && (privateWorkspace ? <header className="platform-private-header" data-site-surface="heading">
        <div className="platform-space-brand">{start}</div>
        {accountActions}
      </header> : header)}
      {privateWorkspace && !focusMode && workspaceFallback !== '/' && (!admin || admin.secondary !== definition?.id)
        && !(definition?.id === 'org-home' && user) && <div className="platform-workspace-return">
        <PageBackLink fallback={workspaceFallback} />
      </div>}
      {!roleHome && !focusMode && (admin ? <div className="platform-admin-sections">
        <PlatformSecondaryNav items={PLATFORM_ADMIN_NAV.map(group => ({ ...group, href: group.items[0].href }))}
          active={admin.group.id} label={t('管理功能区', 'Administration sections')} className="platform-admin-group-nav" />
        {contextNav}
      </div> : contextNav)}
      {!admin && !focusMode && workspaceNav}
      <Content className="platform-main" data-library={library || undefined} data-role-home={home ? 'student' : roleHome ? 'admission' : undefined} role={shared && definition?.kind !== 'canonical' ? 'main' : undefined}>
        {mine?.learnerSelf && (home || library) && <HomeworkNotice key={owner} />}
        {pageContent}
      </Content>
      {!focusMode && !privateWorkspace && footer}
    </div>
  </PlatformNavigationContext>;
}
