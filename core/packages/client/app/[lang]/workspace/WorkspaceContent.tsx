'use client';
import dynamic from 'next/dynamic';
import { notFound } from 'next/navigation';
import PageBackLink from '@/components/PageBackLink';
import { Suspense, useEffect } from 'react';
import { parseAsString, useQueryState, useQueryStates } from 'nuqs';
import { WorkspaceLoginFrame, ReportDetailPanel, ErrorNotice, useResource, useWorkspace, type StaffActor, type MemberDirectory } from '@app-foundation/workspace-ui';
import AppLink from '@/components/AppLink';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useT } from '@/hooks/useT';
import { useAuthUser, authActions } from '@/lib/auth-store';
import { useEmployeeWorkspaceDesktop } from '@/lib/dev-dashboard-frame';
import '@app-foundation/workspace-ui/workspace.css';
import '../dev/team/get-started.css';
import './workspace.css';
import Onboarding from '../dev/team/Onboarding';
import Offboarding from '../dev/team/Offboarding';
import Sop from '../dev/team/Sop';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import Checklists from './Checklists';
import Schedules from './Schedules';
import { WorkspaceButton as Button } from './WorkspaceControls';
import WorkspaceHost from './WorkspaceHost';
import WorkspaceMembers from './WorkspaceMembers';
import { WorkspaceRoleBadge, useWorkspaceRole, useWorkspaceRoleLabel } from './WorkspaceIdentity';
import { reportDevCommunicationReady, requestDevCommunicationLogin, useDevCommunicationAccountToolbar, useDevCommunicationSession, useDevGitSyncBridge } from './DevCommunicationSession';
import WorkspaceMine from './WorkspaceMine';

export { workspaceHref } from './WorkspaceHost';

const EmployeeHub = dynamic(() => import('./EmployeeHub'));
const ProjectTasks = dynamic(() => import('./ProjectTasks'));
const Contracts = dynamic(() => import('./Contracts'));
const WorkCalendar = dynamic(() => import('./WorkCalendar'));
const Communication = dynamic(() => import('./Communication'));

const sections=['hub','tasks','mine','communication','checklists','schedule','work-calendar','members','detail','onboarding','offboarding','sop'] as const;
function WorkspaceContent() {
  const t=useT();const user=useAuthUser();
  const [section] = useQueryState('section', parseAsString);
  const [devApp] = useQueryState('devApp', parseAsString);
  const nativeCommunication = section === 'communication' && devApp === '1';
  const restoring = useDevCommunicationSession(nativeCommunication, !!user);
  const login = () => {
    if (!nativeCommunication || !requestDevCommunicationLogin()) authActions.login();
  };
  if (restoring) return null;
  return user ? <SignedInWorkspace key={user.uid ?? user.wcaId} /> : <WorkspaceLoginFrame brand="CubeRoot"><h1>{section === 'communication' ? t('协作', 'Collaboration') : t('员工工作台','Employee workspace')}</h1><Button onClick={login}>{t('登录 CubeRoot','Sign in to CubeRoot')}</Button></WorkspaceLoginFrame>;
}
function SignedInWorkspace() {
  const user = useAuthUser();
  const employeeDesktop = useEmployeeWorkspaceDesktop();
  const { api } = useWorkspace();
  const t=useT();const [{section, view}, setPage] = useQueryStates({ section: parseAsString.withDefault('mine'), view: parseAsString });
  const [id]=useQueryState('id',parseAsString.withDefault(''));
  const [devApp] = useQueryState('devApp', parseAsString);
  const session=useResource<{actor:StaffActor;employee:StaffActor;directory:MemberDirectory}>('session');const actor=session.data?.actor;const employee=session.data?.employee;
  const workspaceRole = useWorkspaceRole(actor);
  const nativeCommunication = section === 'communication' && devApp === '1';
  useDevGitSyncBridge(nativeCommunication && !!actor, payload => api('git-activity-sync', payload));
  const accountName = user?.name?.trim() || actor?.name;
  const roleLabel = useWorkspaceRoleLabel(workspaceRole);
  const nativeAccountToolbar = useDevCommunicationAccountToolbar(nativeCommunication, accountName, roleLabel);
  useEffect(() => {
    if (nativeCommunication && session.error) reportDevCommunicationReady();
  }, [nativeCommunication, session.error]);
  const isSuperAdmin = actor?.kind === 'admin' && actor.canManageReports === true;
  const userId = actor?.kind === 'admin' ? actor.id : user?.uid;
  if (!(sections as readonly string[]).includes(section)) notFound();
  if (section === 'members' && actor && !isSuperAdmin) notFound();
  const items=[{key:'hub',label:t('员工工作台','Employee workspace')},{key:'tasks',label:t('项目任务','Project tasks')},{key:'mine',label:t('我的','Mine')},{key:'communication',label:t('协作','Collaboration')},{key:'checklists',label:t('清单','Checklists')},{key:'schedule',label:t('总排期','Schedule')},...(actor?.kind==='admin'?[{key:'work-calendar',label:t('日历','Calendar')}]:[]),...(isSuperAdmin?[{key:'members',label:t('成员','Members')}]:[])];
  const lifecycle = section === 'onboarding' || section === 'offboarding';
  const showContracts = section === 'onboarding' && view === 'contracts';
  const handbookItems = [{ key: 'onboarding', label: t('入/离职','Onboarding / Offboarding') }, { key: 'sop', label: t('开发规范','Development standards') }, { key: 'offboarding', label: t('入/离职','Onboarding / Offboarding') }];
  const handbook = handbookItems.some(item => item.key === section);
  return <main className={handbook ? 'staff-handbook-main' : nativeCommunication ? 'communication-native-main' : undefined} data-native-account-toolbar={nativeAccountToolbar ? '' : undefined}>
    {employeeDesktop && section === 'hub' ? <div className="workspace-desktop-account">
      <h1 className="sr-only">{t('员工工作台','Employee workspace')}</h1>
      <AppLink href="/account" prefetch={false}>{accountName || t('我的账号','My account')}</AppLink>
    </div> : nativeAccountToolbar ? <h1 className="sr-only">{t('协作', 'Collaboration')}</h1> : section === 'tasks' && actor ? null : <div className="staff-page-heading page-back-heading">
      {!nativeCommunication && <PageBackLink contextOnly />}<h1>{[...items,...handbookItems].find(i=>i.key===section)?.label??t('工作记录','Work report')}</h1>
      {nativeCommunication && workspaceRole && <div className="staff-header-actions communication-account">
        <WorkspaceRoleBadge role={workspaceRole} />
        <span className="communication-account-name">{accountName}</span>
        <Button variant="secondary" className="workspace-text-action" onClick={() => authActions.logout()}>{t('退出登录', 'Sign out')}</Button>
      </div>}
    </div>}
    {lifecycle && <div className="staff-actions workspace-toolbar">
      <LiquidGlassChips
        role="tablist"
        ariaLabel={t('入/离职', 'Onboarding / Offboarding')}
        value={showContracts ? 'contracts' : section}
        items={[
          { value: 'onboarding', label: t('入职', 'Onboarding') },
          { value: 'offboarding', label: t('离职', 'Offboarding') },
          { value: 'contracts', label: t('合同', 'Contracts') },
        ]}
        onChange={target => {
          void setPage({ section: target === 'contracts' ? 'onboarding' : target, view: target === 'contracts' ? 'contracts' : null });
        }}
      />
    </div>}
    {(!handbook || showContracts) && <ErrorNotice error={session.error} retry={session.reload} />}
    {!handbook&&session.error?.status===403&&<AppLink href="/admin/team?section=onboarding" prefetch={false}>{t('前往入职页','Go to onboarding')}</AppLink>}
    {session.error?.status===401&&<Button onClick={() => { if (section !== 'communication' || devApp !== '1' || !requestDevCommunicationLogin()) authActions.login(); }}>{t('重新登录','Sign in again')}</Button>}
    {(!handbook || showContracts)&&session.loading&&<p role="status"><LoadingIndicator>{t('正在加载…','Loading…')}</LoadingIndicator></p>}
    {handbook&&!showContracts&&<div className="staff-start staff-workspace-handbook">{section==='offboarding'?<Offboarding />:section==='sop'?<Sop canViewTeam={!!actor} />:<Onboarding />}</div>}
    {actor&&<>
      {section==='hub'&&<EmployeeHub actor={actor} />}
      {section==='tasks'&&<ProjectTasks />}
      {section==='mine'&&employee&&<WorkspaceMine
        actor={actor}
        employee={employee}
        workspaceRole={workspaceRole}
        userId={userId}
        wcaId={user?.wcaId}
      />}
      {section==='communication'&&employee&&<Communication administrator={actor.kind==='admin'} actor={employee} directory={session.data!.directory} onReady={nativeCommunication ? reportDevCommunicationReady : undefined} />}
      {showContracts && <Contracts />}
      {section==='checklists'&&<Checklists />}
      {section==='schedule'&&<Schedules actor={actor} />}
      {section==='work-calendar'&&(actor.kind==='admin'?<WorkCalendar />:<p>{t('需要管理员权限','Administrator access required')}</p>)}
      {section==='detail'&&id&&employee&&<ReportDetailPanel actor={employee} id={id} />}
      {section==='members'&&isSuperAdmin&&<WorkspaceMembers isSuperAdmin={isSuperAdmin} onSaved={session.reload} />}
    </>}
  </main>;
}
export default function WorkspacePage(){return <Suspense><WorkspaceHost><WorkspaceContent /></WorkspaceHost></Suspense>;}
