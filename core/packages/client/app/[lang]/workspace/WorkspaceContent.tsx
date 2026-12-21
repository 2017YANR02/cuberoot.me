'use client';
import { ClientLoadStatus } from '@/components/StartupStatus';
import dynamic from 'next/dynamic';
import { notFound } from 'next/navigation';
import PageBackLink from '@/components/PageBackLink';
import { Suspense, useEffect, useSyncExternalStore } from 'react';
import { parseAsString, useQueryState, useQueryStates } from 'nuqs';
import { WorkspaceLoginFrame, ReportDetailPanel, ErrorNotice, useResource, useWorkspace, type StaffActor, type MemberDirectory } from '@app-foundation/workspace-ui';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { useSignOutConfirmation } from '@cuberoot/app-ui/account-forms';
import { useAuthUser, authActions } from '@/lib/auth-store';
import { useEmployeeWorkspaceDesktop } from '@/lib/dev-dashboard-frame';
import '@app-foundation/workspace-ui/workspace.css';
import '../dev/team/get-started.css';
import { workspaceSection } from './workspace-section';
import './workspace.css';
import Sop from '../dev/team/Sop';
import Checklists from './Checklists';
import Schedules from './Schedules';
import { WorkspaceButton as Button } from './WorkspaceControls';
import WorkspaceHost from './WorkspaceHost';
import WorkspaceMembers from './WorkspaceMembers';
import { isWorkspaceSuperAdmin, WorkspaceRoleBadge, useWorkspaceRole, useWorkspaceRoleLabel } from './WorkspaceIdentity';
import { clearDevAccountToolbar, reportDevCommunicationReady, requestDevCommunicationLogin, useDevCommunicationAccountToolbar, useDevCommunicationSession, useDevGitSyncBridge } from './DevCommunicationSession';
import WorkspaceMine from './WorkspaceMine';

export { workspaceHref } from './WorkspaceHost';

const EmployeeHub = dynamic(() => import('./EmployeeHub'));
const ProjectTasks = dynamic(() => import('./ProjectTasks'));
const PendingReviews = dynamic(() => import('./PendingReviews'));
const Contracts = dynamic(() => import('./Contracts'));
const WorkCalendar = dynamic(() => import('./WorkCalendar'));
const Meetings = dynamic(() => import('./Meetings'));
const Communication = dynamic(() => import('./Communication'));

const sections=['hub','tasks','reviews','mine','meetings','communication','checklists','schedule','work-calendar','members','detail','contracts','sop'] as const;
const subscribeHydrated = () => () => {};
function WorkspaceContent() {
  const t=useT();const user=useAuthUser();
  const hydrated = useSyncExternalStore(subscribeHydrated, () => true, () => false);
  const employeeDesktop = useEmployeeWorkspaceDesktop();
  const [section] = useQueryState('section', parseAsString);
  const [devApp] = useQueryState('devApp', parseAsString);
  const nativeCommunication = section === 'communication' && devApp === '1';
  const nativeSession = nativeCommunication || employeeDesktop;
  const restoring = useDevCommunicationSession(nativeSession, !!user);
  useEffect(() => {
    if (employeeDesktop && !user) clearDevAccountToolbar(true);
  }, [employeeDesktop, user]);
  const login = () => {
    if (!nativeCommunication || !requestDevCommunicationLogin()) authActions.login();
  };
  if (!hydrated || restoring) return null;
  return user ? <SignedInWorkspace key={user.uid ?? user.wcaId} /> : <WorkspaceLoginFrame brand="CubeRoot"><h1>{section === 'communication' ? t('协作', 'Collaboration') : t('控制台','Console')}</h1><Button onClick={login}>{t('登录 CubeRoot','Sign in to CubeRoot')}</Button></WorkspaceLoginFrame>;
}
function SignedInWorkspace() {
  const user = useAuthUser();
  const employeeDesktop = useEmployeeWorkspaceDesktop();
  const { api } = useWorkspace();
  const t = useT();
  const { requestSignOut, signOutDialog } = useSignOutConfirmation(t, user?.uid ?? user?.wcaId, authActions.logout);
  const [page] = useQueryStates({ section: parseAsString, view: parseAsString });
  const section = workspaceSection(page.section, page.view);
  const [id]=useQueryState('id',parseAsString.withDefault(''));
  const [devApp] = useQueryState('devApp', parseAsString);
  const session=useResource<{actor:StaffActor;employee:StaffActor;directory:MemberDirectory}>('session');const actor=session.data?.actor;const employee=session.data?.employee;
  const workspaceRole = useWorkspaceRole(actor);
  const nativeCommunication = section === 'communication' && devApp === '1';
  useDevGitSyncBridge(nativeCommunication && !!actor, payload => api('git-activity-sync', payload));
  const accountName = user?.name?.trim() || actor?.name;
  const roleLabel = useWorkspaceRoleLabel(workspaceRole);
  const nativeAccountToolbar = useDevCommunicationAccountToolbar(nativeCommunication || employeeDesktop, accountName, roleLabel);
  useEffect(() => {
    if ((nativeCommunication || employeeDesktop) && session.error) reportDevCommunicationReady();
  }, [nativeCommunication, employeeDesktop, session.error]);
  const isSuperAdmin = isWorkspaceSuperAdmin(actor);
  const userId = actor?.kind === 'admin' ? actor.id : user?.uid;
  if (!(sections as readonly string[]).includes(section)) notFound();
  if (section === 'members' && actor && !isSuperAdmin) notFound();
  const items=[{key:'contracts',label:t('合同','Contracts')},{key:'sop',label:t('开发规范','Development standards')},{key:'hub',label:t('控制台','Console')},{key:'tasks',label:t('项目任务','Project tasks')},{key:'reviews',label:t('待办审核','Pending reviews')},{key:'mine',label:t('我的','Mine')},{key:'meetings',label:t('会议纪要','Meeting minutes')},{key:'communication',label:t('协作','Collaboration')},{key:'checklists',label:t('清单','Checklists')},{key:'schedule',label:t('总排期','Schedule')},...(actor?.kind==='admin'?[{key:'work-calendar',label:t('日历','Calendar')}]:[]),...(isSuperAdmin?[{key:'members',label:t('成员','Members')}]:[])];
  const handbook = section === 'sop';
  useEffect(() => {
    if (!employeeDesktop) return;
    if (handbook) { reportDevCommunicationReady(); return; }
    if (actor && section !== 'hub' && section !== 'communication') reportDevCommunicationReady();
  }, [employeeDesktop, handbook, actor, section]);
  return <main className={handbook ? 'staff-handbook-main' : nativeCommunication ? 'communication-native-main' : undefined} data-native-account-toolbar={nativeAccountToolbar ? '' : undefined}>
    {signOutDialog}
    {employeeDesktop && section === 'hub' ? (nativeAccountToolbar ? <h1 className="sr-only">{t('控制台','Console')}</h1> : <div className="workspace-desktop-account">
      <h1 className="sr-only">{t('控制台','Console')}</h1>
      <AppLink href="/account" prefetch={false}>{accountName || t('我的账号','My account')}</AppLink>
    </div>) : nativeCommunication && nativeAccountToolbar ? <h1 className="sr-only">{t('协作', 'Collaboration')}</h1> : section === 'tasks' && actor ? null : <div className="staff-page-heading page-back-heading">
      {!nativeCommunication && <PageBackLink contextOnly />}<h1>{items.find(i=>i.key===section)?.label??t('工作记录','Work report')}</h1>
      {nativeCommunication && workspaceRole && <div className="staff-header-actions communication-account">
        <WorkspaceRoleBadge role={workspaceRole} />
        <span className="communication-account-name">{accountName}</span>
        <Button variant="secondary" className="workspace-text-action" onClick={requestSignOut}>{t('退出登录', 'Sign out')}</Button>
      </div>}
    </div>}
    {!handbook && <ErrorNotice error={session.error} retry={session.reload} />}
    {!handbook&&session.error?.status===403&&<AppLink href="/admin/team?section=sop&standard=onboarding" prefetch={false}>{t('前往入职页','Go to onboarding')}</AppLink>}
    {session.error?.status===401&&<Button onClick={() => { if (section !== 'communication' || devApp !== '1' || !requestDevCommunicationLogin()) authActions.login(); }}>{t('重新登录','Sign in again')}</Button>}
    {!handbook&&session.loading&&<ClientLoadStatus />}
    {handbook&&<div className="staff-start staff-workspace-handbook"><Sop canViewTeam={!!actor} /></div>}
    {actor&&<>
      {section==='hub'&&<EmployeeHub actor={actor} onReady={employeeDesktop ? reportDevCommunicationReady : undefined} />}
      {section==='tasks'&&<ProjectTasks canManageOwn={isSuperAdmin} />}
      {section==='reviews'&&<PendingReviews actor={actor} />}
      {section==='mine'&&employee&&<WorkspaceMine
        actor={actor}
        employee={employee}
        workspaceRole={workspaceRole}
        userId={userId}
        wcaId={user?.wcaId}
      />}
      {section==='meetings'&&employee&&<Meetings self={employee.id} directory={session.data!.directory} />}
      {section==='communication'&&employee&&<Communication administrator={actor.kind==='admin'} actor={employee} directory={session.data!.directory} onReady={nativeCommunication ? reportDevCommunicationReady : undefined} />}
      {section === 'contracts' && <Contracts />}
      {section==='checklists'&&<Checklists />}
      {section==='schedule'&&<Schedules actor={actor} />}
      {section==='work-calendar'&&(actor.kind==='admin'?<WorkCalendar />:<p>{t('需要管理员权限','Administrator access required')}</p>)}
      {section==='detail'&&id&&employee&&<ReportDetailPanel actor={employee} id={id} />}
      {section==='members'&&isSuperAdmin&&<WorkspaceMembers isSuperAdmin={isSuperAdmin} onSaved={session.reload} />}
    </>}
  </main>;
}
export default function WorkspacePage(){return <Suspense><WorkspaceHost><WorkspaceContent /></WorkspaceHost></Suspense>;}
