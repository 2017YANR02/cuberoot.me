'use client';

import { useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Bell, BookOpen, LayoutDashboard, Search, Sparkles, UserRound, UsersRound, Wallet } from '@app-foundation/icons/lucide';
import { ClearButton } from '@/components/ClearButton';
import BackHome from '@/components/BackHome';
import HomeNavigation from '@/components/HomeNavigation';
import PageBackLink from '@/components/PageBackLink';
import WorkspaceNavigationShell from '@/components/WorkspaceNavigationShell';
import AppLink from '@/components/AppLink';
import dynamic from 'next/dynamic';
import { CompactSelect } from '@/components/CompactSelect';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { useAuthUser, useIsAdmin } from '@/lib/auth-store';
import { SEARCH_CARDS, isLandingSearchCardVisible } from '@/lib/landing-sections';
import { isPlatformCourseClassroom, isPlatformInstructorApplication, isPlatformInstructorCourseEditor, platformParentHref, PLATFORM_PUBLIC_NAV } from '@/lib/platform-routes';
import { PLATFORM_ADMIN_NAV, PLATFORM_SECTION_NAV, platformAdminNavigationState, platformNavigationState, platformPathname, platformWorkspaceRoutes } from '@/lib/platform-navigation';
import { PlatformNavigationContext, PlatformInstructorAccessRefreshContext } from '@/lib/platform-navigation-context';
import { PlatformAccountMenu } from './PlatformAccountMenu';
import { PlatformState } from './PlatformState';
import { canUseAssistant } from '@/lib/assistant-auth-continuation';
import { useInstalledGenerativeAiDisabled } from '@/lib/installed-content';
import { assistantOwner, assistantConversations } from '@/lib/assistant-conversations';
import { ensureAssistantConversation, useAssistantWorkspace } from '@/hooks/useAssistantWorkspace';
import { useModalBackdrop } from '@/hooks/useModalDismiss';
import './platform.css';
import './platform-instructor.css';

const AssistantConversationView = dynamic(() => import('@/components/AssistantConversationView'), { ssr: false });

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

function HomeAssistant({ close, lang, cards }: { close: () => void; lang: 'zh' | 'en'; cards: typeof SEARCH_CARDS }) {
  const t = useT();
  const user = useAuthUser();
  const owner = assistantOwner(user);
  const allowed = canUseAssistant(user);
  const state = useAssistantWorkspace(owner);
  const dialog = useRef<HTMLDialogElement>(null);
  const dismiss = useModalBackdrop(close);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => { element?.close(); };
  }, []);
  useEffect(() => {
    if (allowed) { assistantConversations.restorePinned(owner); ensureAssistantConversation(owner); }
  }, [allowed, owner]);
  const conversation = state.conversations.find(item => item.id === state.activeId);
  return <dialog ref={dialog} className="platform-home-assistant" data-site-surface="dialog" aria-labelledby="platform-home-assistant-title" onCancel={event => { event.preventDefault(); close(); }} {...dismiss}>
    <div className="platform-home-assistant-panel">
      <header><h2 id="platform-home-assistant-title">{t('魔方根 AI 助手', 'CubeRoot AI assistant')}</h2><ClearButton variant="standalone" className="platform-home-icon" onClick={close} ariaLabel={t('关闭助手', 'Close assistant')} /></header>
      {allowed ? <>
        <AppLink className="platform-home-secondary" href="/chat" onClick={close} prefetch={false}>{t('打开完整聊天', 'Open full chat')}</AppLink>
        {conversation && <AssistantConversationView owner={owner} conversation={conversation} active lang={lang} cards={cards} />}
      </> : <div className="platform-home-assistant-intro">
        <p>{t('查询魔方知识、分析成绩，获取个人训练建议。绑定 WCA 后可关联官方成绩。', 'Explore cubing knowledge, analyse results and get training suggestions. Link WCA to connect official results.')}</p>
        <AppLink className="platform-button platform-button-primary" href="/account" onClick={close} prefetch={false}>{t('登录账号', 'Sign in')}</AppLink>
      </div>}
    </div>
  </dialog>;
}

type SectionItem = { id: string; href: string; label: { zh: string; en: string } };

function PlatformSecondaryNav({ items, active, label, className = '', personal = false }: {
  items: readonly SectionItem[]; active?: string | null; label: string; className?: string; personal?: boolean;
}) {
  const t = useT();
  const lang = useLang();
  const focusCurrent = useCallback((panel: HTMLDivElement | null) => {
    if (!panel) return;
    const frame = requestAnimationFrame(() => panel.querySelector<HTMLElement>('[aria-current]')?.focus());
    return () => cancelAnimationFrame(frame);
  }, []);
  const navRef = useRef<HTMLElement>(null);
  const current = items.find(item => item.id === active);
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
  const links = (close?: () => void) => items.map(item =>
    <AppLink key={item.id} href={item.href} prefetch={false} scroll={false}
      onClick={close} aria-current={item.id === active ? 'page' : undefined}>{t(item.label.zh, item.label.en)}</AppLink>);
  return <nav ref={navRef} className={personal ? 'platform-workspace-nav' : `platform-context-nav ${className}`} aria-label={label}>
    {links()}
    {current && (personal || className) && <CompactSelect className="platform-workspace-switch" variant="plain" showArrow
      align="start" ariaLabel={personal ? t('切换个人空间栏目', 'Switch personal section') : label} label={t(current.label.zh, current.label.en)}
      valueText={t(current.label.zh, current.label.en)} items={[]} onChange={() => {}}
      panelContent={close => <div ref={focusCurrent} className="platform-account-content platform-workspace-links">{links(close)}</div>} />}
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
  const [assistantOpen, setAssistantOpen] = useState(false);
  const aiDisabled = useInstalledGenerativeAiDisabled();
  const [instructorAccess, setInstructorAccess] = useState<{ owner: string; active: boolean; pending: boolean; failed?: boolean } | null>(null);
  const [instructorRevision, setInstructorRevision] = useState(0);
  const refreshInstructorAccess = useCallback(() => {
    setInstructorAccess(null);
    setInstructorRevision(value => value + 1);
  }, []);
  const owner = user ? String(user.uid ?? user.wcaId) : '';
  const { primary, secondary, definition } = platformNavigationState(pathname);
  const home = definition?.id === 'home';
  useEffect(() => { setAssistantOpen(false); setAccountOpen(false); }, [pathname]);
  const admin = isAdmin ? platformAdminNavigationState(definition) : null;
  const instructorWorkspace = definition?.area === 'instructor' && !isPlatformInstructorApplication(definition.id);
  const instructorCourseEditor = isPlatformInstructorCourseEditor(definition?.id);
  const instructorStudio = instructorWorkspace && !instructorCourseEditor;
  const organizationWorkspace = definition?.area === 'organization';
  const focusMode = isPlatformCourseClassroom(definition?.id) || instructorCourseEditor
    || definition?.id === 'teacher-apply-start' || definition?.id === 'admin-course';
  const privateWorkspace = definition?.area === 'admin' || organizationWorkspace;
  const WorkspaceTitle = organizationWorkspace && !user ? 'h1' : 'strong';
  const workspaceParent = privateWorkspace
    ? platformParentHref(platformPathname(pathname).split('/').slice(2).filter(Boolean).map(decodeURIComponent))
    : '/';
  const workspaceFallback = workspaceParent === '/platform' ? '/' : workspaceParent;
  const checkInstructor = Boolean(owner);
  useEffect(() => {
    if (!checkInstructor) return;
    const controller = new AbortController();
    setInstructorAccess(null);
    void import('@/lib/platform-gateway').then(({ loadPlatformResource }) => controller.signal.aborted ? undefined : loadPlatformResource('instructor-application', { params: {}, signal: controller.signal }))
      .then(result => { if (result && !controller.signal.aborted) setInstructorAccess({ owner, active: result.items[0]?.data?.instructorStatus === 'active', pending: result.items[0]?.status === 'pending' }); })
      .catch(() => { if (!controller.signal.aborted) setInstructorAccess({ owner, active: false, pending: false, failed: true }); });
    return () => controller.abort();
  }, [owner, checkInstructor, instructorRevision]);
  const isInstructor = checkInstructor && instructorAccess?.owner === owner && instructorAccess.active;
  const [roles, setRoles] = useState<{ owner: string; organization: boolean; learner: boolean } | null>(null);
  const checkRoles = accountOpen || organizationWorkspace;
  useEffect(() => {
    if (!owner) { setRoles(null); return; }
    if (!checkRoles) return;
    let current = true;
    const teaching = import('@/lib/teaching-saas-api');
    void Promise.allSettled([
      teaching.then(api => api.listTeachingOrganizations()).then(items => items.some(item => item.status === 'active')),
      teaching.then(api => api.listTeachingLearningContexts()).then(items => items.length > 0),
    ]).then(results => {
      if (!current) return;
      const [organization, learner] = results.map(result => result.status === 'fulfilled' && result.value);
      setRoles({ owner, organization, learner });
    });
    return () => { current = false; };
  }, [owner, checkRoles]);
  const mine = roles?.owner === owner ? roles : null;
  const organization = Boolean(mine?.organization);
  const instructorFailed = instructorAccess?.owner === owner && instructorAccess.failed;
  const applicationLabel = instructorFailed ? t('查看讲师身份', 'View instructor status')
    : isInstructor ? t('讲师身份设置', 'Instructor account settings') : instructorAccess?.owner === owner && instructorAccess.pending
    ? t('查看讲师申请进度', 'Instructor application status') : t('成为讲师', 'Become an instructor');
  const sections = admin?.group.items ?? (primary && primary !== 'organizations'
    ? PLATFORM_SECTION_NAV[primary].filter(item => user || item.id !== 'community-mine') : []);
  const workspaceRoutes = platformWorkspaceRoutes(definition, Boolean(user), isAdmin);
  const activeWorkspace = definition?.id === 'order-detail' ? 'orders' : definition?.id;
  const workspaceNav = workspaceRoutes.length > 0 && <PlatformSecondaryNav personal active={activeWorkspace}
    label={t('工作台功能', 'Workspace sections')}
    items={workspaceRoutes.map(item => ({ id: item.id, href: `/platform/${item.pattern}`, label: item.title }))} />;
  const contextNav = <PlatformSecondaryNav items={sections} active={admin?.secondary ?? secondary}
    label={t('当前栏目功能', 'Current section navigation')} className={admin ? 'platform-admin-context-nav' : ''} />;
  const cards = useMemo(() => SEARCH_CARDS.filter(card => isLandingSearchCardVisible(card, isAdmin)), [isAdmin]);
  const Content = shared ? 'div' : 'main';

  const instructorDenied = instructorWorkspace && Boolean(owner) && instructorAccess?.owner === owner && !isInstructor;
  const instructorChecking = instructorWorkspace && Boolean(owner) && instructorAccess?.owner !== owner;
  const guardedContent = instructorChecking ? <PlatformState kind="loading" />
    : instructorWorkspace && instructorFailed ? <PlatformState kind="error" title={t('无法确认讲师身份', 'Could not verify instructor status')} onRetry={refreshInstructorAccess}
        action={instructorCourseEditor ? { href: '/platform', label: t('学习空间', 'Learning home') } : undefined} />
    : instructorDenied ? <PlatformState kind="permission" message={t('当前账号没有有效讲师身份。', 'This account does not have an active instructor role.')} permissionHref="/platform/teachers/apply" permissionLabel={t('查看讲师身份', 'View instructor status')} /> : children;
  const pageContent = <PlatformInstructorAccessRefreshContext value={refreshInstructorAccess}>{guardedContent}</PlatformInstructorAccessRefreshContext>;
  const showInstructorApplication = !isInstructor || isAdmin;
  const brand = <BackHome homeOnly className="platform-masthead-brand" />;
  const explore = <nav aria-label={t('发现更多', 'Explore more')}>
    <AppLink href="/platform/paths" prefetch={false}>{t('学习路径', 'Learning paths')}</AppLink>
    <AppLink href="/platform/leaderboard" prefetch={false}>{t('学习榜', 'Learning leaderboard')}</AppLink>
    <AppLink href="/platform/news" prefetch={false}>{t('资讯', 'News')}</AppLink>
  </nav>;
  const header = <HomeNavigation className="platform-home-header" navigationLabel={t('学习导航', 'Learning navigation')}
    navigationKey={pathname} selected={primary} sections={PLATFORM_PUBLIC_NAV.map(({ id, href, label }) => ({ id, href, title: label }))}
    brand={brand} drawerBrand={brand} drawerActions={<div className="platform-drawer-links">
      {user && <AppLink href="/platform/account/courses" prefetch={false}>{t('我的课程', 'My courses')}</AppLink>}
      <AppLink href="/platform/skills" prefetch={false}>{t('我的技术', 'My skills')}</AppLink>
      {explore}
    </div>}
    actions={<div className="home-navigation-actions platform-home-header-actions">
      <AppLink className="platform-home-icon" href="/search" aria-label={t('搜索', 'Search')} prefetch={false}><Search aria-hidden /></AppLink>
      {!aiDisabled && <button type="button" className="platform-home-icon platform-home-ai" aria-label={t('AI 助手', 'AI assistant')} aria-haspopup="dialog" onClick={() => setAssistantOpen(true)}><Sparkles aria-hidden /><span>{t('AI 助手', 'AI assistant')}</span></button>}
      {user && <AppLink className="platform-home-icon" href="/platform/notifications" aria-label={t('消息', 'Messages')} prefetch={false}><Bell aria-hidden /></AppLink>}
      <CompactSelect open={accountOpen} onOpenChange={setAccountOpen} unstyledTrigger className="platform-home-account" triggerClassName="platform-home-icon" popupClassName="platform-account-menu"
        ariaLabel={user ? t('我的账号', 'My account') : t('登录与账号', 'Sign in and account')} label={user ? <HomeAvatar key={user.avatar} name={user.name} avatar={user.avatar} /> : <UserRound aria-hidden />}
        items={[]} onChange={() => {}} panelContent={<PlatformAccountMenu key={owner} name={user?.name} signedIn={Boolean(user)}
          admin={isAdmin} instructor={Boolean(isInstructor)} organization={organization}
          learner={Boolean(mine?.learner)} applicationLabel={applicationLabel}
          close={() => setAccountOpen(false)} />} />
    </div>} />;
  const footer = <footer className="platform-home-more platform-shared-footer">
    {explore}
    <nav aria-label={t('入驻与帮助', 'Join and support')}>
      {showInstructorApplication && <AppLink href="/platform/teachers/apply" prefetch={false}>{applicationLabel}</AppLink>}
      <AppLink href="/platform/organizations/join" prefetch={false}>{t('机构入驻', 'Register an organization')}</AppLink>
      <AppLink href="/contact" prefetch={false}>{t('帮助与咨询', 'Help and contact')}</AppLink>
      <AppLink href="/platform/about" prefetch={false}>{t('关于魔方根', 'About CubeRoot')}</AppLink>
    </nav>
  </footer>;
  if (instructorStudio) {
    const studioItems = [
      { id: 'instructor', href: '/platform/instructor', label: t('概览','Overview'), icon: <LayoutDashboard size={19}/> },
      { id: 'instructor-courses', href: '/platform/instructor/courses', label: t('课程','Courses'), icon: <BookOpen size={19}/> },
      { id: 'instructor-students', href: '/platform/instructor/students', label: t('学员','Learners'), icon: <UsersRound size={19}/> },
      { id: 'instructor-earnings', href: '/platform/instructor/earnings', label: t('收入','Earnings'), icon: <Wallet size={19}/> },
      { id: 'instructor-profile', href: '/platform/instructor/profile', label: t('个人主页','Personal profile'), icon: <UserRound size={19}/> },
    ];
    const accessKnown = instructorAccess?.owner === owner;
    return <PlatformNavigationContext value={true}><div className="platform-shell platform-instructor-studio-shell">
      <WorkspaceNavigationShell className="platform-instructor-studio" mainClassName="platform-main platform-instructor-studio-main" contentAs={Content}
        showNavigation={Boolean(owner) && accessKnown && Boolean(isInstructor)} items={isInstructor ? studioItems.map(item=>({...item,active:item.id===definition?.id})) : []}
        labels={{ navigation:t('讲师工作台导航','Instructor studio navigation'), show:t('展开侧栏','Expand sidebar'), hide:t('收起侧栏','Collapse sidebar'), openMobile:t('打开导航','Open navigation'), closeMobile:t('关闭导航','Close navigation') }}
        renderLink={props=><AppLink {...props} prefetch={false} scroll={false}/>}
        account={user ? { name: user.name, roleLabel: isInstructor ? t('讲师', 'Instructor') : null } : undefined}
      >{pageContent}</WorkspaceNavigationShell>
    </div></PlatformNavigationContext>;
  }

  return <PlatformNavigationContext value={true}>
    <div className={`platform-shell${shared ? ' platform-shell--shared' : ''}${home ? ' platform-home-shell' : ''}`}>
      {!focusMode && (privateWorkspace ? <header className="platform-private-header" data-site-surface="heading">
        <PageBackLink fallback={workspaceFallback} />
        <WorkspaceTitle>{definition?.area === 'admin' ? t('平台管理', 'Platform administration') : t('机构工作台', 'Organization workspace')}</WorkspaceTitle>
      </header> : header)}
      {!focusMode && !privateWorkspace && assistantOpen && <HomeAssistant close={() => setAssistantOpen(false)} lang={lang} cards={cards} />}
      {!home && !focusMode && (admin ? <div className="platform-admin-sections">
        <PlatformSecondaryNav items={PLATFORM_ADMIN_NAV.map(group => ({ ...group, href: group.items[0].href }))}
          active={admin.group.id} label={t('管理功能区', 'Administration sections')} className="platform-admin-group-nav" />
        {contextNav}
      </div> : contextNav)}
      {!admin && !focusMode && workspaceNav}
      <Content className="platform-main" role={shared && definition?.kind !== 'canonical' ? 'main' : undefined}>
        {pageContent}
      </Content>
      {!focusMode && !privateWorkspace && footer}
    </div>
  </PlatformNavigationContext>;
}
