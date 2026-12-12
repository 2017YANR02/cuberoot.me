'use client';

import { Suspense, useState, type ReactNode, type MouseEvent } from 'react';
import { usePathname } from 'next/navigation';
import { parseAsString, useQueryState } from 'nuqs';
import { Activity, BookOpen, CalendarDays, ClipboardList, FolderKanban, LayoutDashboard, MessagesSquare, ShieldCheck, UserRound, UserRoundPlus, Users, Workflow, Wrench } from '@app-foundation/icons/lucide';
import { isAdminWcaId } from '@cuberoot/shared/admin';
import '@app-foundation/workspace-ui/workspace.css';
import AppLink from '@/components/AppLink';
import WorkspaceNavigationShell from '@/components/WorkspaceNavigationShell';
import { useT } from '@/hooks/useT';
import { useAuthUser, useIsAdmin } from '@/lib/auth-store';
import { useDevDashboardFrame, useEmployeeWorkspaceDesktop } from '@/lib/dev-dashboard-frame';
import { isContractReaderPath } from '@/lib/contract-reader-route';
import { ADMIN_SECTION_LABELS } from '../admin/sections';
import { useWorkspaceRoleLabel, WorkspaceRoleContext, WorkspaceSidebarHrefs, type WorkspaceRole } from './WorkspaceIdentity';
import './workspace.css';
import '../admin/admin.css';

// CubeRoot Dev keeps Collaboration and Schedule in its native sidebar.
const desktopSidebarHrefs = new Set(['/admin/team?section=communication', '/admin/team?section=schedule']);

function Navigation({ children }: { children: ReactNode }) {
  const t = useT();
  const user = useAuthUser();
  const admin = useIsAdmin();
  const superAdmin = isAdminWcaId(user?.wcaId);
  const [workspaceRole, setWorkspaceRole] = useState<WorkspaceRole | null>(null);
  const pathname = usePathname().replace(/^\/(?:zh|en)(?=\/|$)/, '').replace(/\/$/, '');
  const [section] = useQueryState('section', parseAsString);
  const [devApp] = useQueryState('devApp', parseAsString);
  const [view] = useQueryState('view', parseAsString);
  const framed = useDevDashboardFrame();
  const employeeDesktop = useEmployeeWorkspaceDesktop();
  const hubChild = pathname === '/admin/team-room' || pathname === '/admin/share-pages' || pathname === '/admin/team' && section === 'tasks';
  const inAdmin = !hubChild && (pathname === '/admin' || pathname.startsWith('/admin/') && !pathname.startsWith('/admin/team'));
  const accountRole = superAdmin ? 'superadmin' : admin ? 'admin' : 'user';
  const roleLabel = useWorkspaceRoleLabel(inAdmin ? accountRole : workspaceRole ?? accountRole);
  if (pathname === '/admin/team' && section === 'communication' && devApp === '1') {
    return <div className="staff-workspace workspace-communication-native">{children}</div>;
  }
  if (framed || !user || isContractReaderPath(pathname)) return <>{children}</>;
  if (employeeDesktop) return <div className="staff-workspace workspace-desktop-content"><div className="staff-main">
    <WorkspaceSidebarHrefs.Provider value={desktopSidebarHrefs}>{children}</WorkspaceSidebarHrefs.Provider>
  </div></div>;

  const teamSection = hubChild ? 'hub' : section === 'offboarding' ? 'onboarding' : section ?? 'mine';
  const teamItems = [
    { id: 'hub', label: t('控制台', 'Console'), Icon: LayoutDashboard },
    { id: 'mine', label: t('我的', 'Mine'), Icon: UserRound },
    { id: 'communication', label: t('协作', 'Collaboration'), Icon: MessagesSquare },
    { id: 'checklists', label: t('清单', 'Checklists'), Icon: ClipboardList },
    { id: 'schedule', label: t('排期', 'Schedule'), Icon: FolderKanban },
    ...(admin ? [{ id: 'work-calendar', label: t('日历', 'Calendar'), Icon: CalendarDays }] : []),
    ...(superAdmin ? [{ id: 'members', label: t('成员', 'Members'), Icon: ShieldCheck }] : []),
    { id: 'onboarding', label: t('入/离职', 'Onboarding / Offboarding'), Icon: UserRoundPlus },
    { id: 'sop', label: t('开发规范', 'Development standards'), Icon: Workflow },
  ].map(({ id, label, Icon }) => ({ id, label, href: `/admin/team?section=${id}`, icon: <Icon size={18} aria-hidden />, active: !inAdmin && teamSection === id }));
  const adminItems = [
    { id: 'overview', label: t('总览', 'Overview'), Icon: LayoutDashboard, href: '/admin' },
    { id: 'analytics', label: t('产品使用', 'Product usage'), Icon: Activity, href: '/admin/product-analytics' },
    { id: 'users', label: t(...ADMIN_SECTION_LABELS.users), Icon: Users, href: '/admin/users' },
    { id: 'content', label: t('内容 / 社区', 'Content / Community'), Icon: BookOpen, href: '/admin?section=content' },
    { id: 'commerce', label: t('课程 / 商业', 'Courses / Commerce'), Icon: Activity, href: '/admin?section=commerce' },
    { id: 'system', label: t('磁盘', 'Disk'), Icon: Wrench, href: '/admin/disk' },
    { id: 'work', label: t('工作资料', 'Work resources'), Icon: FolderKanban, href: '/admin?section=system&view=workspace' },
    { id: 'monitoring', label: t('AI 聊天', 'AI chat'), Icon: Activity, href: '/admin?section=system&view=monitoring' },
    { id: 'tax', label: t('税务', 'Tax'), Icon: ShieldCheck, href: '/admin?section=system&view=tax' },
  ].map(({ id, label, Icon, href }) => {
    const selected = pathname === '/admin/product-analytics' ? 'analytics'
      : pathname === '/admin/users' ? 'users'
      : pathname === '/admin/interview' || pathname === '/admin/careers' ? 'work'
      : pathname === '/admin/disk' || pathname === '/admin/releases' ? 'system'
      : section === 'system' ? ({ workspace: 'work', monitoring: 'monitoring', tax: 'tax' }[view ?? ''] ?? 'system')
      : section ?? 'overview';
    return { id, label, href, icon: <Icon size={18} aria-hidden />, active: inAdmin && selected === id };
  });
  const onGroupClick = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const summary = target.closest('summary');
    const group = summary?.parentElement;
    if (!(group instanceof HTMLDetailsElement) || group.open || !group.matches('.af-nav-sidebar > div > .af-nav-group')) return;
    group.parentElement?.querySelectorAll<HTMLDetailsElement>(':scope > .af-nav-group[open]').forEach(other => {
      if (other !== group) other.open = false;
    });
  };
  return <div onClickCapture={onGroupClick}><WorkspaceNavigationShell className="staff-workspace cuberoot-workspace-navigation" mainClassName={`staff-main${inAdmin ? ' admin-navigation__content' : ''}`} contentAs="div"
    items={[]} groups={[
      { id: 'team', label: t('团队协作', 'Team collaboration'), icon: <Users size={18} aria-hidden />, items: teamItems, defaultOpen: !inAdmin },
      ...(admin ? [{ id: 'admin', label: t('网站管理', 'Site management'), icon: <ShieldCheck size={18} aria-hidden />, items: adminItems, defaultOpen: inAdmin }] : []),
    ]}
    labels={{ navigation: t('工作台导航', 'Workspace navigation'), show: t('显示侧边栏', 'Show sidebar'), hide: t('隐藏侧边栏', 'Hide sidebar'), openMobile: t('打开导航', 'Open navigation'), closeMobile: t('关闭导航', 'Close navigation') }}
    renderLink={props => <AppLink {...props} prefetch={false} />}
    account={{ name: user.name, roleLabel }}>
    {inAdmin ? <div className="admin-navigation__page" key={pathname === '/admin' ? `${pathname}:${section ?? 'overview'}:${section === 'system' ? view ?? 'tools' : ''}` : pathname}>{children}</div>
      : <WorkspaceRoleContext.Provider value={setWorkspaceRole}>
        <WorkspaceSidebarHrefs.Provider value={new Set(teamItems.map(item => item.href))}>
          {children}
        </WorkspaceSidebarHrefs.Provider>
      </WorkspaceRoleContext.Provider>}
  </WorkspaceNavigationShell></div>;
}

export default function WorkspaceNavigation({ children }: { children: ReactNode }) {
  return <Suspense fallback={children}><Navigation>{children}</Navigation></Suspense>;
}
